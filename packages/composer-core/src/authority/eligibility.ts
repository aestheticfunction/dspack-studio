/**
 * Agent eligibility's rules (S1a): the one gate that says whether an agent may use a version. Moved here from the
 * experimental workspace (apps/composer/experimental/workspace/eligibility.ts, which turns these findings into the
 * designer's words), so that every authority evaluates the same conditions in the same order. The findings are
 * codes and declared names, never text a caller supplied.
 *
 * Eligibility is not publication. It is evaluated whenever it is asked and never stored, so a later withdrawal,
 * rule change or safety rule applies at once. A version is eligible only if all of these hold, and each failure is
 * one finding, in this order:
 * - it is an exact approved version (approved versions are immutable);                                  `status`
 * - the authority can keep authorization safely;                                                        `authority`
 * - it is not withdrawn, and the caller's authorization of it is not stale: an approval obtained before its
 *   latest withdrawal never counts, even after the version is restored;                          `withdrawn`, `stale`
 * - its latest check passed for exactly this definition under the current contract, profile and toolchain; `checks`
 * - it meets the sensitive-data rules (safety.ts);                                                        `safety`
 * - nothing is unresolved from a block it was promoted from;                                           `promotion`
 * - every intended next state is reached by an example;                                                   `intent`
 * - a person approved it for the A2UI version in use (record.ts protocolApproval), last, because a person
 *   can approve it only once everything above is resolved.                                              `protocol`
 *
 * A historical approval never exempts a version. A packaged approval counts only where the caller passes it.
 */
import type { A2uiLine } from "@dspack-studio/a2ui-versions";
import type { Governor } from "../compositions/governance";
import type { Approval } from "../compositions/host";
import { compositionPins, pinsFor, samePins } from "../compositions/instantiate";
import type { CompositionDefinition } from "../compositions/schema";
import { transitionIssues } from "../compositions/transitions";
import { approvalStanding, protocolApproval, type AuthorityRecord, type PackagedApproval, type ProtocolApproval } from "./record";
import { safetyIssues, type SafetyIssue } from "./safety";

export type EligibilityFinding =
  | { kind: "status" }
  | { kind: "authority"; reason: string | undefined }
  | { kind: "withdrawn" }
  /** "unheld": the caller holds no approval of it; "restored": its approval predates a withdrawal, or its host still refuses it. */
  | { kind: "stale"; why: "unheld" | "restored" }
  | { kind: "checks" }
  | { kind: "safety"; issue: SafetyIssue }
  | { kind: "promotion"; blocker: string }
  | { kind: "intent"; issue: string }
  | { kind: "protocol"; why: "voided" | "none"; messageVersion: A2uiLine };

export interface EligibilityEvaluation {
  eligible: boolean;
  findings: EligibilityFinding[];
  /** For technical inspection only. */
  technical: { compositionSha256: string; authorityGeneration: number; approvalGeneration: number | null; withdrawalGeneration: number | null; messageVersion: string; protocolApproval: string | null };
  /** The human approval for the A2UI version in use, as it stands now (null for a draft). */
  protocol: ProtocolApproval | null;
}

export async function evaluateEligibility(input: {
  definition: CompositionDefinition;
  /** The caller's governed host for this version, if it holds one: a host that still refuses it makes it stale. */
  host: { isWithdrawn(composition: string): boolean } | undefined;
  /** The caller's latest check of it under the governor. */
  check: { definition: CompositionDefinition; approval: Approval | null } | undefined;
  governor: Governor;
  authority: { available: boolean; reason?: string };
  record: AuthorityRecord;
  /** The generation at which the caller obtained its approval of it, if it holds one. */
  approvalGeneration: number | undefined;
  promotionBlockers: string[];
  /** The packaged approval this caller counts for this definition, or null (record.ts PackagedApproval). */
  packagedApproval: PackagedApproval;
}): Promise<EligibilityEvaluation> {
  const { definition: c, host, check, governor, authority, record, approvalGeneration } = input;
  const sha = (await compositionPins(c)).compositionSha256;
  const findings: EligibilityFinding[] = [];
  if (c.status !== "approved") findings.push({ kind: "status" });
  if (!authority.available) findings.push({ kind: "authority", reason: authority.reason });
  // Withdrawal and staleness concern approvals; a draft has none, and says so above.
  if (c.status === "approved") {
    const standing = approvalStanding(record, c, sha, approvalGeneration ?? -1);
    if (standing === "withdrawn") findings.push({ kind: "withdrawn" });
    // Without an approval generation the caller holds no approval of it: never current (fail closed).
    else if (approvalGeneration === undefined) findings.push({ kind: "stale", why: "unheld" });
    // Not withdrawn in the record, but the caller's approval predates a withdrawal (or its host still refuses it).
    else if (standing === "stale" || host?.isWithdrawn(c.id)) findings.push({ kind: "stale", why: "restored" });
  }
  const v = governor.messageVersion;
  const protocol = c.status === "approved" ? protocolApproval(record, c, sha, v, input.packagedApproval) : null;
  const current = !!check?.approval && check.definition === c && samePins(check.approval.pins, await pinsFor(governor, c));
  if (c.status === "approved" && !current) findings.push({ kind: "checks" });
  for (const issue of safetyIssues(c)) findings.push({ kind: "safety", issue });
  for (const blocker of input.promotionBlockers) findings.push({ kind: "promotion", blocker });
  for (const issue of transitionIssues(c)) findings.push({ kind: "intent", issue });
  if (protocol && !protocol.approved && protocol.why !== "withdrawn") findings.push({ kind: "protocol", why: protocol.why, messageVersion: v });
  const w = record.withdrawn.find((x) => x.composition === c.id && x.version === c.version && x.compositionSha256 === sha);
  return {
    eligible: findings.length === 0,
    findings,
    technical: { compositionSha256: sha, authorityGeneration: record.generation, approvalGeneration: approvalGeneration ?? null, withdrawalGeneration: w?.generation ?? null, messageVersion: v, protocolApproval: protocol?.approved ? protocol.id : null },
    protocol,
  };
}
