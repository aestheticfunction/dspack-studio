/**
 * V3.1 and V3.2: the toolbar's one status and its one primary action, derived by one function.
 *
 * Before V3 the version bar's sentence, the primary action beside it and each version's standing in the picker were
 * worked out in three places inside the workspace. They are the same facts said three ways, so they are derived here,
 * from plain facts about a version, and the workspace only maps the primary action's id to what it does. The words are
 * D1.1a's and D1.3a's, unchanged: this module moves them, it does not rewrite them.
 *
 * Connected to a test authority (the local build only), the authority's answer is the status (D1.1b, N15): it is
 * passed in as `authority` and returned as it is, so nothing on this device is said beside it.
 */

export type Protocol = "0.9.1" | "1.0";
export const PROTOCOLS: readonly Protocol[] = ["0.9.1", "1.0"];

/** Where an approval for one A2UI version came from: with the sample, or recorded by a person on this device. */
export type ApprovalSource = "sample" | "device";

/** What is known about one version, whatever is on screen. */
export interface VersionFacts {
  status: "draft" | "approved";
  /** Where the version came from: with the sample, or made on this device. */
  origin: "sample" | "device";
  /** Its approval is withdrawn on this device. */
  withdrawn: boolean;
  /** Where it is approved, for each A2UI version it is approved for; an A2UI version that is absent is not approved. */
  approvals: Partial<Record<Protocol, ApprovalSource>>;
  /** It asks for a private value without masking it (R22): agents are never offered it. */
  asksPrivate: boolean;
  /**
   * A6.1 (G1, decision A6-D2): present for a version in an own project, never the Sample's. There the definition's
   * status says only that its content is final; an approval is only what this device's authority records.
   * `approvalsRead` is false when that record could not be read: then no approval is claimed, and none is denied.
   */
  own?: { approvalsRead: boolean };
}

export type StandingKind = "draft" | "sample" | "device" | "withdrawn" | "not-here" | "private" | "unknown";

/** A6.1 (G1): an own project's finalized version that this device's authority has no approval for. */
export const FINALIZED_NOT_APPROVED = "Finalized · not approved on this device";
/** A6.1 (G1): an own project's finalized version, when this device's approvals could not be read. */
export const FINALIZED_UNREADABLE = "Finalized · approvals on this device can’t be read";

/** A version's standing: `short` for a list or a menu row, `first` for the status sentence's first clause. */
export interface Standing {
  kind: StandingKind;
  short: string;
  first: string;
}

/** Where a version stands for the A2UI version in use. A sample approval and a device approval are never one. */
export function standingOf(v: VersionFacts, protocol: Protocol): Standing {
  // V4.0 (C2, the V1–V3 review): a draft says only that it is a draft. Where the work is kept ("This device only", the
  // Sample) is the application bar's to say, once per screen; an approval keeps its qualifier, which is a real claim
  // about how far it reaches. Connected, the authority's own sentence is said instead (it contrasts the device with
  // the authority).
  if (v.status !== "approved") return { kind: "draft", short: "Draft", first: "Draft" };
  // A6.1 (G1): an own project's approvals that could not be read are unknown, not absent, and not withdrawn (a
  // fail-closed withdrawal in this tab follows from the failed read, not from a person's decision).
  if (v.own && !v.own.approvalsRead) {
    if (v.asksPrivate) return { kind: "private", short: "Asks for a private value", first: FINALIZED_UNREADABLE };
    return { kind: "unknown", short: "Approvals can’t be read", first: FINALIZED_UNREADABLE };
  }
  if (v.withdrawn) return { kind: "withdrawn", short: "Approval withdrawn", first: "Approval withdrawn on this device" };
  const source = v.approvals[protocol];
  if (!source) {
    const other = PROTOCOLS.find((line) => line !== protocol && v.approvals[line]);
    // A6.1 (G1): in an own project, with no approval recorded here for any A2UI version, the content is final and nothing
    // more: never "Approved on this device" from the definition's status alone.
    if (v.own && !other) {
      if (v.asksPrivate) return { kind: "private", short: "Asks for a private value", first: FINALIZED_NOT_APPROVED };
      return { kind: "not-here", short: FINALIZED_NOT_APPROVED, first: FINALIZED_NOT_APPROVED };
    }
    const was = other
      ? `${v.approvals[other] === "sample" ? "Approved in the sample" : "Approved on this device"} for A2UI ${other}`
      : v.origin === "device"
        ? "Approved on this device"
        : "Approved in the sample";
    // A private value keeps a version from agents in every A2UI version, so it is the clause that stays: the
    // historical refusal is visible whichever version is previewed (D1.1a acceptance).
    if (v.asksPrivate) return { kind: "private", short: "Asks for a private value", first: was };
    return { kind: "not-here", short: `Not approved for A2UI ${protocol}`, first: `${was} · not for A2UI ${protocol}` };
  }
  const approved = source === "sample" ? "Approved in the sample" : `Approved on this device for A2UI ${protocol}`;
  if (v.asksPrivate) return { kind: "private", short: "Asks for a private value", first: approved };
  return { kind: source, short: source === "sample" ? "Approved in the sample" : "Approved on this device", first: approved };
}

/** A draft's checks on this device, as they stand now. */
export interface DraftFacts {
  /** Its checks are running. */
  checking: boolean;
  /** It has been checked at least once. */
  checked: boolean;
  /** The last check is of the draft as it is now. */
  current: boolean;
  /** The last check passed: every example behaves as declared, under the design system's rules. */
  passed: boolean;
  /** The examples that do not behave as declared, in the last check. */
  failing: number;
  /** Parts promoted from a block that still need a person's decision (D1.3a). */
  unresolved: number;
  /** What a person must still declare before it can be approved: inputs, actions or transitions (A2, B1). */
  left: boolean;
}

export type ChecksState = "checking" | "unchecked" | "pass" | "fail";

/** The draft's checks in one word, or null for an approved version. */
export function checksStateOf(draft: DraftFacts | null): ChecksState | null {
  if (!draft) return null;
  return draft.checking ? "checking" : !draft.current ? "unchecked" : draft.passed ? "pass" : "fail";
}

/** The one next step for the version on screen. `quiet` for a step that is offered, not urged. */
export interface Primary {
  id: string;
  label: string;
  tone?: "quiet";
}

export interface StatusInput {
  version: VersionFacts;
  protocol: Protocol;
  /** The draft's checks; null for an approved version. */
  draft: DraftFacts | null;
  /** The composition already has a draft: no second one is offered. */
  hasDraft: boolean;
  /** The rules on screen are the design system's own, not a try-out (D0). */
  governed: boolean;
  /** Agents can't use this approved version for this A2UI version, and approval for it is the only reason. */
  protocolOnly: boolean;
  /** Connected: the authority's status and action, which are said instead (D1.1b). */
  authority?: { kind: string; sentence: string; primary: Primary | null };
}

export interface VersionStatus {
  /** The standing's kind, or the authority's. */
  kind: string;
  checks: ChecksState | null;
  /** At most two clauses: where the version stands, then its checks (a draft) or why agents can't use it. */
  sentence: string;
  primary: Primary | null;
}

/** A draft's checks as the status sentence's second clause: "checking…", "not checked", "1 example fails", … */
export function checksClauseOf(draft: DraftFacts): string {
  const checks = checksStateOf(draft);
  return checks === "checking"
    ? "checking…"
    : checks === "unchecked"
      ? draft.checked
        ? "changed since its last check"
        : "not checked"
      : checks === "fail"
        ? draft.failing === 1
          ? "1 example fails"
          : `${draft.failing} examples fail`
        : "checks pass";
}

/** The toolbar's status and primary action. "No primary action" is a real state (decision 69). */
export function versionStatus(input: StatusInput): VersionStatus {
  const checks = input.version.status === "draft" ? checksStateOf(input.draft) : null;
  if (input.authority) return { kind: input.authority.kind, checks, sentence: input.authority.sentence, primary: input.authority.primary };
  const standing = standingOf(input.version, input.protocol);
  const clause = input.version.status === "draft" ? (input.draft ? checksClauseOf(input.draft) : null) : standing.kind === "private" ? "asks for a private value" : null;
  return { kind: standing.kind, checks, sentence: [standing.first, clause].filter(Boolean).join(" · "), primary: primaryOf(input, standing, checks) };
}

function primaryOf(input: StatusInput, standing: Standing, checks: ChecksState | null): Primary | null {
  if (!input.governed) return null;
  const d = input.draft;
  if (input.version.status === "draft") {
    if (d && d.unresolved > 0) return { id: "draft-resolve", label: `Resolve from the block (${d.unresolved})` };
    if (checks === "checking") return null;
    if (checks === "unchecked") return { id: "draft-run-checks", label: "Run checks" };
    if (checks === "fail") return { id: "draft-show-fails", label: "Show what fails" };
    if (d?.left) return { id: "draft-show-left", label: "Show what’s left" };
    return { id: "draft-approve", label: `Approve for A2UI ${input.protocol}…` };
  }
  if (standing.kind === "withdrawn") return { id: "primary-restore", label: "Restore approval…" };
  if (standing.kind === "not-here" && input.protocolOnly) return { id: "primary-approve-protocol", label: `Approve for A2UI ${input.protocol}…` };
  if (!input.hasDraft) return { id: "create-draft", label: "Create draft", tone: "quiet" };
  return null;
}
