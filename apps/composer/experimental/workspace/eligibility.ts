/**
 * Agent eligibility (safeguards R4): the one gate that says whether an agent may use a version, once agents
 * exist. Discovery, when it is built, reads this and nothing else.
 *
 * Eligibility is not publication. It is evaluated every time it is asked and never stored, so a later
 * withdrawal, rule change or safety rule applies at once. A version is eligible only if all of these hold:
 * - it is an exact approved version (approved versions are immutable);
 * - this device can keep authorization safely (the authority is available);
 * - it is not withdrawn, AND this tab's authorization of it is not stale: an approval obtained before its latest
 *   withdrawal never counts, even after the version is restored (both conditions, never either);
 * - a person approved it for the A2UI version in use (authority.ts protocolApproval). A check passing at that
 *   version is evidence, never an approval: an approval at 0.9.1 does not authorize its 1.0 representation, and
 *   the other way round;
 * - its latest check passed for exactly this definition under the current contract, profile and toolchain;
 * - it meets the current sensitive-data rules: every private field is masked, and every field drawn as a
 *   password is private;
 * - nothing is unresolved from a block it was promoted from;
 * - every intended next state is reached by an example.
 *
 * A historical approval never exempts a version. The packaged Hotel search v1 stays byte-identical and usable
 * in the Library's synthetic preview, but it is ineligible while its private field is unmasked (decision 53).
 */
import { evaluateEligibility, type EligibilityFinding } from "@dspack-studio/composer-core/authority";
import type { CompositionDefinition, Governor, Host } from "@dspack-studio/composer-core/compositions";
import { browserPackagedApproval, type Authority, type AuthorityRecord, type ProtocolApproval } from "./authority";
import { safetyIssueText } from "./interaction";
import type { VersionCheck } from "./runtime";

// A finding in a designer's words: in composer-core since S2a (catalog.ts), unchanged.
import type { EligibilityReason } from "@dspack-studio/composer-core/tasks";
export type { EligibilityReason } from "@dspack-studio/composer-core/tasks";

export interface Eligibility {
  eligible: boolean;
  /** The headline a designer reads. */
  headline: string;
  reasons: EligibilityReason[];
  /** For technical inspection only. */
  technical: { compositionSha256: string; authorityGeneration: number; approvalGeneration: number | null; withdrawalGeneration: number | null; messageVersion: string; protocolApproval: string | null };
  /** The human approval for the A2UI version in use, as it stands now (null for a draft). */
  protocol: ProtocolApproval | null;
}

/**
 * The rules are composer-core's (evaluateEligibility, S1a), evaluated with this browser's packaged approval; this
 * function gives each finding the words a designer reads on this device.
 */
export async function agentEligibility(input: {
  definition: CompositionDefinition;
  host: Host | undefined;
  check: VersionCheck | undefined;
  governor: Governor;
  authority: Authority;
  record: AuthorityRecord;
  approvalGeneration: number | undefined;
  promotionBlockers: string[];
  /** Where the version comes from: only a packaged definition carries the packaged approval. */
  origin: "packaged" | "device";
  /**
   * A6.1 (G1): an own project's version. Where this device's approvals can't be read there, the words never say that a
   * person has not approved it, or that it was withdrawn and restored: the read failed, and the authority reason says so.
   * The finding stays (it is not eligible either way); only what it is said to mean changes. The Sample is unchanged.
   */
  own?: boolean;
}): Promise<Eligibility> {
  const evaluation = await evaluateEligibility({ ...input, packagedApproval: browserPackagedApproval(input.origin) });
  const unread = !!input.own && !input.authority.available;
  const reasons = evaluation.findings
    // Fail closed, a project's hosts were withdrawn because the record could not be read, not by a person: that is
    // the authority reason, said once, never "withdrawn and restored since this tab checked it".
    .filter((f) => !(unread && (f.kind === "stale" || f.kind === "withdrawn")))
    .map((f): EligibilityReason => ({ kind: f.kind, text: unread && f.kind === "protocol" ? `Whether a person approved it for A2UI ${f.messageVersion} can’t be told: this device’s approvals can’t be read.` : textOf(f) }));
  const isSafety = reasons.some((r) => r.kind === "safety");
  // R22 (D1.1a): a private value is never offered to agents, masked or not (the authority answers
  // private-input-unsupported for both), so the words never teach hiding the field as the way to agents.
  const isPrivate = evaluation.findings.some((f) => f.kind === "safety" && f.issue.code === "private-unmasked");
  const headline = reasons.length === 0 ? "They can use this version. Not published: no agent outside this page can find it." : isPrivate ? "Not usable by agents: it asks for a private value." : isSafety ? "Needs a safety update before agents can use it." : input.definition.status !== "approved" ? "Not eligible for agents: it is a draft." : "Not eligible for agents.";
  return { eligible: evaluation.eligible, headline, reasons, technical: evaluation.technical, protocol: evaluation.protocol };
}

/** "memberNumber" -> "member number". */
const privateWords = (name: string) => name.replace(/[_.-]+/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().trim();

function textOf(f: EligibilityFinding): string {
  switch (f.kind) {
    case "status":
      return "Only an approved version can be used by agents; this is a draft.";
    case "authority":
      return `This browser cannot keep authorization safely (${f.reason}), so nothing is eligible here.`;
    case "withdrawn":
      return "Its approval is withdrawn on this device.";
    case "stale":
      return f.why === "unheld" ? "This tab holds no approval of it. Run its checks here." : "It was withdrawn and restored since this tab checked it. Run its checks here.";
    case "checks":
      return "Its checks have not passed under the current rules, profile and toolchain.";
    case "safety":
      // A private value (R22): what agents are told, not a fix. Masking the field is a device approval rule; it is
      // never the way to agents, which are not offered screens that ask for a private value.
      if (f.issue.code === "private-unmasked") return `It asks for a private value (${privateWords(f.issue.input)}). Agents can't be offered screens that do.`;
      // The designer's words for the issue, without the fix it names (the inspector offers that).
      return safetyIssueText(f.issue).replace(/ (Mask|Make|Declare) [^.]*before this version can be approved\.$/, "");
    case "promotion":
      return f.blocker;
    case "intent":
      return `${f.issue}.`;
    case "protocol":
      return f.why === "voided" ? `Its approval for A2UI ${f.messageVersion} ended when it was withdrawn. A person must approve it for A2UI ${f.messageVersion} again.` : `A person has not approved it for A2UI ${f.messageVersion}. Passing checks at ${f.messageVersion} does not approve it.`;
  }
}
