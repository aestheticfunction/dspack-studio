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
  /** Every step the authority says has no usable screen, each with its own sentence (D1.2), in the task's order. */
  blocking: Blocking[];
  code: string | null;
  confirmation: { state: string; text: string } | null;
  /** Always null here: a task the authority would not answer is counted in `unanswered` (D1.2). */
  refused: string | null;
}

/** A step with no usable screen, as the authority's answer names it, in the closed code's words. */
export interface Blocking {
  step: string;
  title: string;
  code: string;
  sentence: string;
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
  /**
   * Task checks the authority would not answer for this key (D1.2). A refusal carries no steps, so whether the task
   * involves this composition is not known: these are counted, never listed as this version's tasks.
   */
  unanswered: Array<{ task: string; title: string; code: string }>;
}

const stepNames = (step: Json, names: (id: string) => string | undefined) => (typeof step.composition === "string" ? names(step.composition) : undefined);

/** Every failed step of a task's answer, each in the closed code's words (an unknown code gets the generic sentence). */
function blockingOf(steps: readonly Json[], protocol: Protocol, names: (id: string) => string | undefined): Blocking[] {
  return steps
    .filter((s) => !s.ok)
    .map((s) => {
      const code = typeof s.code === "string" ? s.code : "";
      return { step: String(s.step), title: String(s.title ?? s.step), code, sentence: stepSentence(code, { title: String(s.title ?? s.step), composition: stepNames(s, names), protocol }) };
    });
}

function mentions(step: Json, id: string): boolean {
  if (step.composition === id) return true;
  if (step.reference?.composition === id) return true;
  return Array.isArray(step.candidates) && step.candidates.some((c: Json) => c?.reference?.composition === id);
}

export function levelsOf(o: Observation, def: { id: string; version: number }, sha: string | null, pubs: Publications | null, names: (id: string) => string | undefined): Levels {
  const audienceId = pubs?.audiences.find((a) => a.slug === o.group)?.audienceId;
  const published = sha && audienceId ? recordsOf(pubs, def.id, def.version, sha).filter((r) => r.state === "live" && r.protocolVersion === o.protocolVersion && r.audienceId === audienceId) : [];
  const listed: Json[] = o.compositions.ok ? ((o.compositions.result?.compositions as Json[] | undefined) ?? []) : [];
  // B4: discovery lists each exact version with the A2UI version it is offered in; only those for the A2UI version
  // asked count. Without the stored content hash nothing is called this exact version.
  const mine = listed.filter((c) => c.reference?.composition === def.id && c.protocolVersion === o.protocolVersion);
  const offered = o.compositions.ok ? !!sha && mine.some((c) => c.reference.version === def.version && c.reference.definitionSha256 === sha) : null;
  const tasks: TaskLevel[] = [];
  const unanswered: Levels["unanswered"] = [];
  for (const t of o.tasks) {
    const title = t.title ?? t.task;
    if (!t.answer.ok) {
      unanswered.push({ task: t.task, title, code: t.answer.refusal?.code ?? "no answer" });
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
      selectedThis: !!selected && !!sha && selected.version === def.version && selected.definitionSha256 === sha,
      ready: r.ready === true,
      executable: r.executable === true,
      why,
      blocking: blockingOf(steps, o.protocolVersion, names),
      code: r.code ?? null,
      // Only what the authority answered; "unresolved" is not a review status (R29), and is said as a missing screen.
      confirmation: state && Object.hasOwn(CONFIRMATION_SENTENCES, state) ? { state, text: confirmationSentence(state, ctx) } : null,
      refused: null,
    });
  }
  return { published, offered, offeredVersions: [...new Set(mine.map((c) => c.reference.version as number))].sort((a, b) => a - b), discoveryRefused: o.compositions.ok ? null : (o.compositions.refusal?.code ?? "no answer"), tasks, unanswered };
}

// ---- What a group's agents get, per agent group, A2UI version and test key (D1.2) ----------------------------

/** One answer's identity: the agent group, the test key that asked and the A2UI version it asked in. */
export interface Identity {
  group: string;
  key: KeyKind;
  protocol: Protocol;
}
export const identityKey = (i: Identity) => `${i.group}|${i.key}|${i.protocol}`;

/** The latest ask for one identity, in this page: being asked, answered, no answer, or refused by the runner. */
export interface Ask extends Identity {
  at: string;
  result: "asking" | "answered" | "lost" | "refused";
  code?: string;
}

/** The answer held for exactly this identity; never another group's, key's or A2UI version's. */
export function identityOf<O extends Observation>(held: readonly O[], i: Identity): O | null {
  return held.find((o) => o.group === i.group && o.key.kind === i.key && o.protocolVersion === i.protocol) ?? null;
}

export type Freshness =
  | { kind: "not-asked" }
  | { kind: "loading" }
  | { kind: "current" }
  /** Asked before the latest change to the publication records. */
  | { kind: "old" }
  /** No answer arrived (to this ask, or to the latest reads): what is held is from before. */
  | { kind: "disconnected"; at?: string }
  | { kind: "refused"; code: string }
  /** The runner or the authority couldn't answer now: no refusal of this key. */
  | { kind: "unavailable"; code: string }
  /** The demonstration was reset, or the test person changed: nothing held is this session's. */
  | { kind: "session-changed" };

const UNAVAILABLE = new Set(["runner-unavailable", "authority-unavailable"]);

/** How far to trust what is held for one identity (PD20, per identity): the latest ask first, then the answer itself. */
export function freshnessOf(s: { identity: Identity; observation: (Observation & { liveKey: string }) | null; ask: Ask | null; liveKey: string; stale: boolean; sessionChanged: boolean }): Freshness {
  if (s.sessionChanged) return { kind: "session-changed" };
  if (s.ask?.result === "asking") return { kind: "loading" };
  if (s.ask?.result === "lost") return { kind: "disconnected", at: s.ask.at };
  if (s.ask?.result === "refused") {
    const code = s.ask.code ?? "no answer";
    return UNAVAILABLE.has(code) ? { kind: "unavailable", code } : { kind: "refused", code };
  }
  if (!s.observation) return { kind: "not-asked" };
  if (s.stale) return { kind: "disconnected" };
  if (!s.observation.compositions.ok) {
    const code = s.observation.compositions.refusal?.code ?? "no answer";
    return UNAVAILABLE.has(code) ? { kind: "unavailable", code } : { kind: "refused", code };
  }
  return s.observation.liveKey === s.liveKey ? { kind: "current" } : { kind: "old" };
}

export interface Reference {
  composition: string;
  version: number;
  definitionSha256: string;
}

export interface GroupStep {
  step: string;
  title: string;
  /** The composition the step names, when it names one. */
  composition: string | null;
  ok: boolean;
  /** Level 3: the exact version the authority selected for this step, for this group, key and A2UI version. */
  selected: Reference | null;
  /** The closed code's sentence, when the step has no usable screen. */
  sentence: string | null;
}

export interface GroupTask {
  task: string;
  title: string;
  /** Level 4: every step has exactly one usable screen, for this group in this A2UI version. */
  ready: boolean;
  /** Level 5: eligible to run for the key that asked. Never a promise that a run succeeds. */
  executable: boolean;
  code: string | null;
  steps: GroupStep[];
  /** Every step with no usable screen, as the authority listed them. */
  blocking: Blocking[];
  /** Screens in place and not eligible for this key: the authority's first stop reason, in its code's words. */
  eligibility: string | null;
  /** The confirmation step, as the authority answered for the version it selected. */
  confirmation: { state: string; text: string; reference: Reference } | null;
  /** The authority would not answer this task for this key: its code, and no levels. */
  refused: string | null;
}

export interface GroupRecord {
  publicationId: string;
  composition: string;
  name: string;
  version: number;
  definitionSha256: string;
  protocol: Protocol;
  state: "live" | "ended";
  text: string;
}

export interface GroupView {
  identity: Identity;
  /** The test key's facts, as the runner reported them: its label and what it may do. */
  credential: Observation["key"];
  askedAt: string;
  /** Level 2: every exact version discovery listed to this group for the A2UI version asked (null when refused). */
  offered: Array<{ composition: string; name: string; versions: Reference[] }> | null;
  offeredRefused: string | null;
  tasks: GroupTask[];
  /** Level 1: this group's publication records, in every A2UI version, as the records read. Live first. */
  records: GroupRecord[];
}

const refOf = (r: Json): Reference => ({ composition: r.composition as string, version: r.version as number, definitionSha256: r.definitionSha256 as string });

/** One group's answer for one key and A2UI version, with the group's records beside it: the five levels kept apart. */
export function groupViewOf(o: Observation, pubs: Publications | null, names: (id: string) => string | undefined): GroupView {
  const p = o.protocolVersion;
  const nameOf = (c: string) => names(c) ?? c;
  let offered: GroupView["offered"] = null;
  if (o.compositions.ok) {
    const byComposition = new Map<string, Reference[]>();
    for (const c of (o.compositions.result?.compositions as Json[] | undefined) ?? []) {
      // B4: only what is offered in the A2UI version asked counts as offered.
      if (c.protocolVersion !== p || typeof c.reference?.composition !== "string") continue;
      const list = byComposition.get(c.reference.composition) ?? [];
      list.push(refOf(c.reference));
      byComposition.set(c.reference.composition, list);
    }
    offered = [...byComposition.entries()]
      .map(([composition, versions]) => ({ composition, name: nameOf(composition), versions: versions.sort((a, b) => a.version - b.version) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  const tasks: GroupTask[] = o.tasks.map((t) => {
    const title = t.title ?? t.task;
    if (!t.answer.ok) {
      const code = t.answer.refusal?.code ?? "no answer";
      return { task: t.task, title, ready: false, executable: false, code, steps: [], blocking: [], eligibility: null, confirmation: null, refused: code };
    }
    const r = t.answer.result as Json;
    const raw: Json[] = r.steps ?? [];
    const blocking = blockingOf(raw, p, names);
    const steps: GroupStep[] = raw.map((s) => ({
      step: String(s.step),
      title: String(s.title ?? s.step),
      composition: typeof s.composition === "string" ? s.composition : null,
      ok: s.ok === true,
      selected: s.ok && s.reference ? refOf(s.reference) : null,
      sentence: s.ok ? null : (blocking.find((b) => b.step === String(s.step))?.sentence ?? null),
    }));
    const ref = (r.consequential?.reference as Json | null) ?? null;
    const ctx = { name: ref ? names(ref.composition) : undefined, version: ref?.version as number | undefined };
    const ready = r.ready === true;
    const executable = r.executable === true;
    const state = r.consequential?.confirmation as string | undefined;
    // "unresolved" is a missing screen, already listed among the blocking steps; only a review status is shown here.
    const confirmation = ref && (state === "reviewed" || state === "missing") ? { state, text: confirmationSentence(state, ctx), reference: refOf(ref) } : null;
    return { task: t.task, title, ready, executable, code: (r.code as string | undefined) ?? null, steps, blocking, eligibility: ready && !executable && typeof r.code === "string" ? taskSentence(r.code, ctx) : null, confirmation, refused: null };
  });
  const audienceId = pubs?.audiences.find((a) => a.slug === o.group)?.audienceId;
  const records: GroupRecord[] = (pubs?.publications ?? [])
    .filter((r) => audienceId !== undefined && r.audienceId === audienceId)
    .map((r) => ({ publicationId: r.publicationId, composition: r.composition, name: nameOf(r.composition), version: r.version, definitionSha256: r.definitionSha256, protocol: r.protocolVersion, state: r.state === "live" ? ("live" as const) : ("ended" as const), text: recordText(r) }))
    .sort((a, b) => (a.state === b.state ? 0 : a.state === "live" ? -1 : 1) || a.name.localeCompare(b.name) || a.version - b.version || a.protocol.localeCompare(b.protocol));
  return { identity: { group: o.group, key: o.key.kind, protocol: p }, credential: { ...o.key, scopes: [...o.key.scopes] }, askedAt: o.askedAt, offered, offeredRefused: o.compositions.ok ? null : (o.compositions.refusal?.code ?? "no answer"), tasks, records };
}

/**
 * Publish what you tested (D1.2, a concept only): before publishing a version to a group, what another group's agents
 * were told about exactly this version in this A2UI version, in this page. Observed only: it says what a key was told,
 * never that anything ran or was confirmed, and the intended group may answer differently. No record is kept.
 */
export function observedElsewhere(held: ReadonlyArray<Observation & { liveKey: string }>, target: { id: string; version: number; sha: string }, group: string, protocol: Protocol, currentLiveKey: string): Array<{ group: string; label: string; askedAt: string; current: boolean; tasks: Array<{ title: string; ready: boolean; executable: boolean }> }> {
  const out: ReturnType<typeof observedElsewhere> = [];
  for (const o of held) {
    if (o.group === group || o.protocolVersion !== protocol) continue;
    const tasks: Array<{ title: string; ready: boolean; executable: boolean }> = [];
    for (const t of o.tasks) {
      if (!t.answer.ok) continue;
      const r = t.answer.result as Json;
      const exact = ((r.steps as Json[] | undefined) ?? []).some((s) => s.ok && s.reference?.composition === target.id && s.reference.version === target.version && s.reference.definitionSha256 === target.sha);
      if (exact) tasks.push({ title: t.title ?? t.task, ready: r.ready === true, executable: r.executable === true });
    }
    if (tasks.length) out.push({ group: o.group, label: o.key.label, askedAt: o.askedAt, current: o.liveKey === currentLiveKey, tasks });
  }
  return out;
}

/**
 * Whether this device holds exactly a version an agent was offered or selected: its number with this content hash,
 * final. Navigation opens only that version; another content under the number, or no such number, is said, and the
 * latest is never opened instead.
 */
export function holdingOf(target: Reference, device: { status: string; sha?: string } | null): "exact" | "other-content" | "absent" {
  if (!device) return "absent";
  return device.status === "approved" && device.sha === target.definitionSha256 ? "exact" : "other-content";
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

/**
 * A write this page sent for one version whose answer never arrived (B1, B2): what it named, exactly, so that Check now
 * reads that and nothing else, and the demonstration and person it was sent under, so that it is never read under
 * another. Kept for this tab only (connection.ts).
 */
export interface Uncertain {
  kind: "uncertain";
  action: "send" | "validate" | "approve" | "withdraw" | "restore" | "publish" | "stop-publishing";
  at: string;
  /** The exact version: composition, number and content hash. */
  target: { id: string; version: number; sha: string };
  /** The A2UI version it named (for Send, the one its checks were asked for). */
  protocol?: Protocol;
  /** Publish and Stop publishing: the agent group it named. */
  audience?: { id: string; slug: string };
  /** Stop publishing: the exact publication record it named. */
  publicationId?: string;
  session: { instance: string; personGeneration: number };
  /** Read back from this tab's session storage after the page reloaded. */
  restored?: boolean;
}

/** What happened to a write this page sent, for one version: kept in this tab only. */
export type Pending = Uncertain | { kind: "partial"; protocol: Protocol; at: string };

/** The write, in words: "publishing v4 to concierge-staging for A2UI 0.9.1". */
export function pendingWhat(p: Uncertain): string {
  const v = p.target.version;
  const to = p.audience ? ` to ${p.audience.slug}` : "";
  const a2ui = p.protocol ? ` for A2UI ${p.protocol}` : "";
  switch (p.action) {
    case "send":
      return `sending v${v} for approval`;
    case "validate":
      return `asking for the authority’s checks of v${v}${a2ui}`;
    case "approve":
      return `approving v${v}${a2ui}`;
    case "withdraw":
      return `withdrawing v${v}’s approval`;
    case "restore":
      return `restoring v${v}’s approval${a2ui}`;
    case "publish":
      return `publishing v${v}${to}${a2ui}`;
    case "stop-publishing":
      return `stopping the publication of v${v}${to}${a2ui}`;
  }
}
export const capitalized = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
  /** The definition declares a private input, masked or not (B3): it is never sent, and agents are never offered it. */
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
  /** `record`: the one publication a Stop publishing action ends, the one its sentence names (B1). */
  primary: { kind: PrimaryKind; label: string; record?: PublicationRecord } | null;
}

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
export const timeOf = hhmm;

/** An unresolved write, in the status sentence: what it was, with its own A2UI version and group (N15). */
function uncertainSentence(p: Uncertain): string {
  const to = p.audience ? ` to ${p.audience.slug}` : "";
  const a2ui = p.protocol ? ` for A2UI ${p.protocol}` : "";
  const what = {
    send: "Sent for approval",
    validate: `The authority’s checks${a2ui} asked for`,
    approve: `Approval${a2ui} sent`,
    withdraw: "Withdrawal sent",
    restore: `Restoration${a2ui} sent`,
    publish: `Publication${to}${a2ui} sent`,
    "stop-publishing": `Stop publishing${to}${a2ui} sent`,
  }[p.action];
  return `${what} · outcome not known`;
}

export function statusOf(s: StatusInput): Status {
  const v = s.def.version;
  if (s.sessionChanged) return { kind: "session-changed", sentence: "The demonstration changed · reload to continue", primary: { kind: "reload", label: "Reload" } };
  if (s.pending?.kind === "uncertain") return { kind: "uncertain", sentence: uncertainSentence(s.pending), primary: { kind: "check-now", label: "Check now" } };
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
  if (place.kind === "conflict") return { kind: "conflict", sentence: `Final on this device · a different v${v} is on the authority`, primary: s.asksPrivate ? null : { kind: "send-next", label: `Send as v${s.next}…` } };
  // Stored on the authority with exactly this content.
  if (s.pending?.kind === "partial" && s.pending.protocol === s.protocol) return { kind: "partial", sentence: "On the authority · no result of its checks here", primary: { kind: "run-authority-checks", label: "Run the authority’s checks" } };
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
  // B3: a stored definition that declares a private input keeps its records' words, and is never said to reach agents.
  const privately = s.asksPrivate ? " · asks for a private value" : "";
  if (live.length === 0) return { kind: "approved", sentence: `Approved for A2UI ${s.protocol} · not published${privately}`, primary: s.roles.includes("publisher") && !s.asksPrivate ? { kind: "publish", label: "Publish…" } : null };
  const groups = [...new Set(live.map((r) => slugOf(s.publications, r.audienceId) ?? "a group"))];
  const to = `Published to ${groups.join(" and ")}`;
  if (s.asksPrivate) return { kind: "published", sentence: `${to} · agents aren’t offered it: it asks for a private value`, primary: null };
  // With more than one group live, every clause about agents names the group it was asked about (B1).
  const there = (g: string) => (groups.length > 1 ? `in ${g}, agents` : "agents there");
  if (!s.observed || !s.observed.current) return { kind: "published", sentence: to, primary: { kind: "ask", label: groups.length > 1 ? `See what agents get in ${groups[0]}` : "See what agents get" } };
  const { o, levels } = s.observed;
  const newer = levels.tasks.find((t) => t.selected && t.selected.version > v);
  const instead = newer ? (groups.length > 1 ? `${to} · in ${o.group}, agents get v${newer.selected!.version} instead` : `Published · agents get v${newer.selected!.version} instead`) : "";
  if (newer && s.newer !== null) return { kind: "superseded", sentence: instead, primary: { kind: "open-newer", label: `Open v${newer.selected!.version}` } };
  if (newer) return { kind: "superseded", sentence: instead, primary: null };
  const stopped = levels.tasks.find((t) => t.selectedThis && !t.executable);
  if (stopped) {
    // Stop publishing ends the publication to the group the sentence names, and only when that is one record.
    const audienceId = s.publications?.audiences.find((a) => a.slug === o.group)?.audienceId;
    const mine = live.filter((r) => r.audienceId === audienceId);
    const stop = s.roles.includes("publisher") && mine.length === 1 ? { kind: "stop-publishing" as const, label: `Stop publishing v${v} to ${o.group}…`, record: mine[0]! } : null;
    return { kind: "not-eligible", sentence: `${to} · ${there(o.group)} are told they can’t run ${stopped.title}`, primary: stop };
  }
  if (levels.offered) return { kind: "live", sentence: groups.length > 1 ? `${to} · in ${o.group}, agents get this version` : `${to} · agents get this version`, primary: null };
  return { kind: "published", sentence: groups.length > 1 ? `${to} · in ${o.group}, agents aren’t offered it` : `${to} · agents aren’t offered it`, primary: null };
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
