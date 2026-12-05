/**
 * The connected workspace's model (D1.1b): what the authority said, joined with what this device holds, and the one
 * status sentence and primary action that follow. Pure; every authority state here is drawn from an authority answer
 * (PUBLICATION.md §1, rule 1), never derived from the device.
 *
 * Five small state machines joined by keys, not one line (PUBLICATION.md §4):
 *   - content: a draft on the device; final on the device and not sent; stored on the authority (PD14 identity);
 *   - checks: here (the device's) and the authority's, per A2UI version, kept in this session only;
 *   - approval: per version and A2UI version, as the authority's state reads;
 *   - publication: per version, A2UI version and agent group, as records;
 *   - what agents get: observed at a moment, with one test key (PD19's five levels).
 *
 * Version identity (PD14): a version is its composition id, its number and the hash of its final form. A device item
 * and a stored version are the same version only when all three agree; the same id and number with other content is a
 * conflict, shown as one and never merged. A draft's hash is never compared with a stored one.
 */
import { CONFIRMATION_SENTENCES, confirmationSentence, stepSentence, taskSentence } from "./codes";

type Json = Record<string, any>;

export type Protocol = "0.9.1" | "1.0";
export const PROTOCOLS: readonly Protocol[] = ["0.9.1", "1.0"];

// ---- The authority's answers, as the runner forwards them --------------------------------------------------

export interface RunnerSession {
  instance: string;
  personGeneration: number;
  person: { id: string; name: string };
  roles: string[];
  seededAt: string;
  groups: Array<{ slug: string; keys: Array<{ kind: KeyKind; label: string; scopes: string[] }> }>;
}

export type KeyKind = "full" | "find-only";

export interface StoredDefinition {
  composition: string;
  version: number;
  definitionSha256: string;
  definition: Json;
}

export type ApprovalState = "approved" | "withdrawn" | "needs-recheck" | "voided" | "none";
export interface ProtocolStanding {
  state: ApprovalState;
  approvalId?: string;
  generation?: number;
}
export interface AuthorityState {
  generation: number;
  sequence: number;
  definitions: Array<{ composition: string; version: number; definitionSha256: string; protocols: Record<Protocol, ProtocolStanding> }>;
  withdrawals: Array<{ withdrawalId: string; composition: string; version: number; definitionSha256: string; generation: number; reasonCode: string; restoredGeneration: number | null }>;
}

export interface PublicationRecord {
  publicationId: string;
  composition: string;
  version: number;
  definitionSha256: string;
  protocolVersion: Protocol;
  approvalId: string;
  approvalGeneration: number;
  audienceId: string;
  seq: number;
  state: "live" | "revoked" | "void";
  revokeReason: "revoked" | "withdrawn" | "toolchain" | null;
}
export interface Publications {
  generation: number;
  sequence: number;
  audiences: Array<{ audienceId: string; slug: string }>;
  publications: PublicationRecord[];
}

/** An agent route's answer as the runner relays it: the HTTP status and the authority's envelope. */
export interface AgentAnswer {
  status: number;
  ok: boolean;
  result?: Json;
  refusal?: { code: string };
}
export interface Observation {
  source: "local-test-authority";
  askedAt: string;
  protocolVersion: Protocol;
  group: string;
  key: { kind: KeyKind; label: string; scopes: string[] };
  compositions: AgentAnswer;
  tasks: Array<{ task: string; title: string | null; answer: AgentAnswer }>;
}

// ---- Content: where this version is (PD14) -----------------------------------------------------------------

export type Place =
  /** A draft (made on this device, or one the sample came with). `stored`: the authority already stores a version under this number (other content). */
  | { kind: "draft"; stored: boolean; from: "sample" | "device" }
  /** Final on this device and not on the authority: from the sample, or made final here. */
  | { kind: "not-sent"; from: "sample" | "device" }
  /** Final on this device; the authority stores different content under this number. Never merged. */
  | { kind: "conflict"; theirs: string; mine: string }
  /** On the authority with exactly this content. `here`: the device holds it too (or was given it by the authority). */
  | { kind: "stored"; sha: string; here: boolean }
  /** The authority has not been read yet. */
  | { kind: "unknown" };

export function placeOf(def: { id: string; version: number; status: string }, deviceSha: string | undefined, origin: "packaged" | "device" | undefined, stored: readonly StoredDefinition[] | null): Place {
  const theirs = stored?.find((d) => d.composition === def.id && d.version === def.version);
  if (def.status !== "approved") return { kind: "draft", stored: !!theirs, from: origin === "device" ? "device" : "sample" };
  if (!stored) return { kind: "unknown" };
  if (!theirs) return { kind: "not-sent", from: origin === "device" ? "device" : "sample" };
  if (deviceSha !== undefined && theirs.definitionSha256 !== deviceSha) return { kind: "conflict", theirs: theirs.definitionSha256, mine: deviceSha };
  return { kind: "stored", sha: theirs.definitionSha256, here: origin !== undefined };
}

/** The authority's highest stored number for a composition: a connected draft is numbered above it (PD14). */
export const highestStored = (stored: readonly StoredDefinition[] | null, id: string) => Math.max(0, ...(stored ?? []).filter((d) => d.composition === id).map((d) => d.version));

// ---- Approval and publication, as the authority's state reads ---------------------------------------------

export function approvalOf(state: AuthorityState | null, id: string, version: number, sha: string, p: Protocol): ProtocolStanding | null {
  const d = state?.definitions.find((x) => x.composition === id && x.version === version && x.definitionSha256 === sha);
  return d ? (d.protocols[p] ?? { state: "none" }) : null;
}

/** The withdrawals that stand now for a version: what a restoration must name (compare-and-set). */
export const openWithdrawals = (state: AuthorityState | null, id: string, version: number) => (state?.withdrawals ?? []).filter((w) => w.composition === id && w.version === version && w.restoredGeneration === null);

export function recordsOf(pubs: Publications | null, id: string, version: number, sha: string): PublicationRecord[] {
  return (pubs?.publications ?? []).filter((r) => r.composition === id && r.version === version && r.definitionSha256 === sha);
}

export const slugOf = (pubs: Publications | null, audienceId: string) => pubs?.audiences.find((a) => a.audienceId === audienceId)?.slug ?? null;

/** A record's end, in the designer's words (PUBLICATION.md §3). */
export function recordText(r: PublicationRecord): string {
  if (r.state === "live") return "live";
  if (r.revokeReason === "revoked") return "ended by a person";
  if (r.revokeReason === "withdrawn") return "ended when its approval was withdrawn";
  if (r.revokeReason === "toolchain") return "ended by a rules change";
  return "no longer stands: its approval changed";
}

/** The live publication set, as a fingerprint: an observation asked under another set is from before a change. */
export const liveKey = (pubs: Publications | null) =>
  (pubs?.publications ?? [])
    .filter((r) => r.state === "live")
    .map((r) => r.publicationId)
    .sort()
    .join(",");

// ---- What agents get: the five levels (PD19) ----------------------------------------------------------------

export interface TaskLevel {
  task: string;
  title: string;
  /** The step this composition can fill, and what the authority selected for it. */
  step: { id: string; title: string } | null;
  selected: { version: number; definitionSha256: string } | null;
  selectedThis: boolean;
  /** Level 4: every step has exactly one usable screen. */
  ready: boolean;
  /** Level 5: also a reviewed confirmation step, this key may start and act, no rules change under way. */
  executable: boolean;
  /** The designer sentence for the first thing that stops it (a step's, or the task's), when something does. */
  why: string | null;
  code: string | null;
  confirmation: { state: string; text: string } | null;
  /** The answer could not be had for this task (refused for this key, or lost). */
  refused: string | null;
}

export interface Levels {
  /** Level 1, a record: live publications of this exact version in this A2UI version to this group. */
  published: PublicationRecord[];
  /** Level 2: this exact version is listed to the group now (null when discovery refused this key). */
  offered: boolean | null;
  /** Every version of this composition discovery listed (an older exact version stays usable by an agent that names it). */
  offeredVersions: number[];
  discoveryRefused: string | null;
  /** Levels 3 to 5, for each task that has a step this composition can fill. */
  tasks: TaskLevel[];
}

const stepNames = (step: Json, names: (id: string) => string | undefined) => (typeof step.composition === "string" ? names(step.composition) : undefined);

function mentions(step: Json, id: string): boolean {
  if (step.composition === id) return true;
  if (step.reference?.composition === id) return true;
  return Array.isArray(step.candidates) && step.candidates.some((c: Json) => c?.reference?.composition === id);
}

export function levelsOf(o: Observation, def: { id: string; version: number }, sha: string | null, pubs: Publications | null, names: (id: string) => string | undefined): Levels {
  const audienceId = pubs?.audiences.find((a) => a.slug === o.group)?.audienceId;
  const published = sha && audienceId ? recordsOf(pubs, def.id, def.version, sha).filter((r) => r.state === "live" && r.protocolVersion === o.protocolVersion && r.audienceId === audienceId) : [];
  const listed: Json[] = o.compositions.ok ? ((o.compositions.result?.compositions as Json[] | undefined) ?? []) : [];
  const mine = listed.filter((c) => c.reference?.composition === def.id);
  const offered = o.compositions.ok ? mine.some((c) => c.reference.version === def.version && (!sha || c.reference.definitionSha256 === sha)) : null;
  const tasks: TaskLevel[] = [];
  for (const t of o.tasks) {
    const title = t.title ?? t.task;
    if (!t.answer.ok) {
      tasks.push({ task: t.task, title, step: null, selected: null, selectedThis: false, ready: false, executable: false, why: null, code: t.answer.refusal?.code ?? null, confirmation: null, refused: t.answer.refusal?.code ?? "no answer" });
      continue;
    }
    const r = t.answer.result as Json;
    const steps: Json[] = r.steps ?? [];
    const step = steps.find((s) => mentions(s, def.id));
    if (!step) continue;
    const selected = step.ok && step.reference?.composition === def.id ? { version: step.reference.version as number, definitionSha256: step.reference.definitionSha256 as string } : null;
    const failed = steps.find((s) => !s.ok);
    const ref = r.consequential?.reference as Json | null;
    const ctx = { name: ref ? names(ref.composition) : undefined, version: ref?.version as number | undefined };
    const why = !r.ready
      ? failed
        ? stepSentence(failed.code, { title: failed.title, composition: stepNames(failed, names), protocol: o.protocolVersion })
        : r.code
          ? taskSentence(r.code, ctx)
          : null
      : !r.executable && r.code
        ? taskSentence(r.code, ctx)
        : null;
    const state = r.consequential?.confirmation as string | undefined;
    tasks.push({
      task: t.task,
      title,
      step: { id: step.step, title: step.title },
      selected,
      selectedThis: !!selected && selected.version === def.version && (!sha || selected.definitionSha256 === sha),
      ready: r.ready === true,
      executable: r.executable === true,
      why,
      code: r.code ?? null,
      // Only what the authority answered; "unresolved" is not a review status (R29), and is said as a missing screen.
      confirmation: state && Object.hasOwn(CONFIRMATION_SENTENCES, state) ? { state, text: confirmationSentence(state, ctx) } : null,
      refused: null,
    });
  }
  return { published, offered, offeredVersions: [...new Set(mine.map((c) => c.reference.version as number))].sort((a, b) => a - b), discoveryRefused: o.compositions.ok ? null : (o.compositions.refusal?.code ?? "no answer"), tasks };
}

// ---- The status sentence and the one primary action (critique §6.3) ---------------------------------------

/** The primary actions the connected workspace can offer. The draft's own checks keep the device's actions. */
export type PrimaryKind =
  | "device"
  | "send"
  | "send-next"
  | "start-next"
  | "run-authority-checks"
  | "approve"
  | "copy-approval-request"
  | "publish"
  | "ask"
  | "open-newer"
  | "stop-publishing"
  | "restore"
  | "check-again"
  | "check-now"
  | "try-again"
  | "reload";

/** What happened to a write this page sent, for one version: kept in this session only. */
export type Pending =
  | { kind: "uncertain"; action: "send" | "validate" | "approve" | "withdraw" | "restore" | "publish" | "stop-publishing"; protocol?: Protocol; at: string }
  | { kind: "partial"; protocol: Protocol; at: string };

export interface ValidationRecord {
  validationId: string;
  ok: boolean;
  at: string;
}

export interface StatusInput {
  def: { id: string; version: number; status: string };
  place: Place;
  protocol: Protocol;
  /** The device's own clause for a draft ("checks pass here", "2 examples fail"), and its own next step. */
  draftClause: string | null;
  draftReady: boolean;
  /** The version asks for a private value (masked or not): never sent, never offered (R22). */
  asksPrivate: boolean;
  roles: readonly string[];
  /** The last answers, or null before the first. `stale`: the latest read went unanswered. */
  authority: AuthorityState | null;
  publications: Publications | null;
  stale: { since: string | null } | null;
  sessionChanged: boolean;
  pending: Pending | null;
  validation: ValidationRecord | null;
  /** The newest observation for a group this version is published to, in this A2UI version, with its levels. */
  observed: { o: Observation; levels: Levels; current: boolean } | null;
  /** The newer version of this composition the observation says agents get instead, if the Library has it. */
  newer: number | null;
  /** The number a successor would take: above every version here and on the authority (PD14). */
  next: number;
  names: (id: string) => string | undefined;
}

export interface Status {
  kind: string;
  sentence: string;
  primary: { kind: PrimaryKind; label: string } | null;
}

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
export const timeOf = hhmm;

const ACTION_NOUN: Record<Extract<Pending, { kind: "uncertain" }>["action"], string> = {
  send: "Sending",
  validate: "The authority’s checks",
  approve: "Approval",
  withdraw: "Withdrawal",
  restore: "Restoration",
  publish: "Publication",
  "stop-publishing": "Stop publishing",
};

export function statusOf(s: StatusInput): Status {
  const v = s.def.version;
  if (s.sessionChanged) return { kind: "session-changed", sentence: "The demonstration changed · reload to continue", primary: { kind: "reload", label: "Reload" } };
  if (s.pending?.kind === "uncertain") return { kind: "uncertain", sentence: `${ACTION_NOUN[s.pending.action]} sent · outcome not known`, primary: { kind: "check-now", label: "Check now" } };
  const place = s.place;
  if (place.kind === "draft") {
    const draft = place.from === "device" ? "Draft on this device" : "Draft in the sample";
    if (s.asksPrivate) return { kind: "private", sentence: `${draft} · asks for a private value`, primary: { kind: "device", label: "" } };
    const clause = s.draftClause ?? "not checked";
    if (place.stored) return { kind: "draft", sentence: `${draft} · a different v${v} is on the authority`, primary: s.draftReady ? { kind: "send-next", label: `Send as v${s.next}…` } : { kind: "device", label: "" } };
    if (!s.draftReady) return { kind: "draft", sentence: `${draft} · ${clause}`, primary: { kind: "device", label: "" } };
    if (s.stale) return { kind: "draft", sentence: `${draft} · ${clause}`, primary: { kind: "try-again", label: "Try again" } };
    return { kind: "draft", sentence: `${draft} · ${clause}`, primary: { kind: "send", label: "Send for approval…" } };
  }
  if (s.stale) return { kind: "stale", sentence: s.stale.since ? `Can’t reach the authority · showing what it said at ${hhmm(s.stale.since)}` : "Can’t reach the authority · nothing to show yet", primary: { kind: "try-again", label: "Try again" } };
  if (place.kind === "unknown") return { kind: "loading", sentence: "Asking the authority…", primary: null };
  if (place.kind === "not-sent") {
    const where = place.from === "sample" ? "In the sample" : "Final on this device";
    if (s.asksPrivate) return { kind: "private", sentence: `${where} · asks for a private value`, primary: null };
    return { kind: "not-sent", sentence: `${where} · not sent`, primary: { kind: "send", label: "Send for approval…" } };
  }
  if (place.kind === "conflict") return { kind: "conflict", sentence: `Final on this device · a different v${v} is on the authority`, primary: { kind: "send-next", label: `Send as v${s.next}…` } };
  // Stored on the authority with exactly this content.
  if (s.pending?.kind === "partial" && s.pending.protocol === s.protocol) return { kind: "partial", sentence: "On the authority · its checks did not run", primary: { kind: "run-authority-checks", label: "Run the authority’s checks" } };
  const a = approvalOf(s.authority, s.def.id, v, place.sha, s.protocol) ?? { state: "none" as const };
  if (a.state === "withdrawn") return { kind: "withdrawn", sentence: "Approval withdrawn · no agent gets it", primary: { kind: "restore", label: "Restore approval…" } };
  if (a.state === "needs-recheck") return { kind: "needs-recheck", sentence: "Rules changed · approval needs checking again", primary: { kind: "check-again", label: "Check and approve again…" } };
  if (a.state !== "approved") {
    if (s.validation && !s.validation.ok) return { kind: "checks-fail", sentence: "On the authority · its checks fail", primary: { kind: "start-next", label: `Start v${s.next} from v${v}` } };
    const other = PROTOCOLS.find((p) => p !== s.protocol && approvalOf(s.authority, s.def.id, v, place.sha, p)?.state === "approved");
    const sentence = other ? `Approved for A2UI ${other} · not for A2UI ${s.protocol}` : "On the authority · not approved";
    const approver = s.roles.includes("approver");
    return { kind: "not-approved", sentence, primary: approver ? { kind: "approve", label: `Approve for A2UI ${s.protocol}…` } : { kind: "copy-approval-request", label: "Copy approval request" } };
  }
  const live = recordsOf(s.publications, s.def.id, v, place.sha).filter((r) => r.state === "live" && r.protocolVersion === s.protocol);
  if (live.length === 0) return { kind: "approved", sentence: `Approved for A2UI ${s.protocol} · not published`, primary: s.roles.includes("publisher") ? { kind: "publish", label: "Publish…" } : null };
  const groups = [...new Set(live.map((r) => slugOf(s.publications, r.audienceId) ?? "a group"))];
  const to = `Published to ${groups.join(" and ")}`;
  if (!s.observed || !s.observed.current) return { kind: "published", sentence: to, primary: { kind: "ask", label: "See what agents get" } };
  const { levels } = s.observed;
  const newer = levels.tasks.find((t) => t.selected && t.selected.version > v);
  if (newer && s.newer !== null) return { kind: "superseded", sentence: `Published · agents get v${newer.selected!.version} instead`, primary: { kind: "open-newer", label: `Open v${newer.selected!.version}` } };
  if (newer) return { kind: "superseded", sentence: `Published · agents get v${newer.selected!.version} instead`, primary: null };
  const stopped = levels.tasks.find((t) => t.selectedThis && !t.executable);
  if (stopped) return { kind: "not-eligible", sentence: `Published · agents are told they can’t run ${stopped.title}`, primary: s.roles.includes("publisher") ? { kind: "stop-publishing", label: `Stop publishing v${v}` } : null };
  if (levels.offered) return { kind: "live", sentence: `${to} · agents get this version`, primary: null };
  return { kind: "published", sentence: `${to} · agents aren’t offered it`, primary: null };
}

/** The approval request an author copies for an approver (the handoff, critique §5.2 item 5): exact, and nothing more. */
export function approvalRequest(o: { name: string; id: string; version: number; sha: string; protocol: Protocol; from: string }): string {
  return [
    `Please approve ${o.name} v${o.version} for A2UI ${o.protocol}, on the local test authority (synthetic).`,
    `Composition: ${o.id}`,
    `Version: ${o.version}`,
    `Exact content (SHA-256): ${o.sha}`,
    `Asked by: ${o.from} (test person)`,
  ].join("\n");
}

/** The request for engineering's review of a confirmation step (PUBLICATION.md §3): text only; Composer reviews nothing. */
export function engineeringRequest(o: { name: string; id: string; version: number; sha: string }): string {
  return [
    `Please review the confirmation step of ${o.name} v${o.version} for the reviewed list.`,
    `Composition: ${o.id}`,
    `Version: ${o.version}`,
    `Exact content (SHA-256): ${o.sha}`,
    "Composer can’t review it, and approval doesn’t cover it.",
  ].join("\n");
}
