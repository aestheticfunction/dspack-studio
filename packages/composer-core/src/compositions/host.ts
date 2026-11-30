/**
 * Compositions (R1a spike): the host side of an instance's life.
 *
 * The host shows one instance at a time per session and replaces it, never
 * patches it. It is the only party that sees what the person typed, where
 * focus was and which surface is current, so it carries those across a
 * replacement and it decides whether an action is accepted
 * (docs/blocks/HOST-ACTIONS.md: the host checks the surface on every action).
 *
 * Accepted only when every check passes, in this order:
 *   stale            the action's surface is not the current instance;
 *   duplicate        the surface already accepted this consequential action
 *                    (the refusal names its idempotency key);
 *   locked           the surface accepted a consequential action and has not
 *                    been replaced since (R1A-REVIEW M3, decision D3);
 *   withdrawn        a person withdrew the composition's approval on this host
 *                    (withdraw); only a check issued after the withdrawal,
 *                    given through restore, authorizes it again, and only for
 *                    surfaces shown after the restoration: a surface shown
 *                    before the withdrawal is never actionable again;
 *   needs-recheck    the approval's pins no longer match the contract,
 *                    profile, toolchain or composition being governed, or the
 *                    surface itself was governed under other pins;
 *   needs-confirmation  a consequential action from a surface that is not
 *                    its confirmation state;
 *   unauthorized     no declared action of this instance has that name on
 *                    that component;
 *   payload-mismatch the context is not exactly the instance's literal
 *                    payload plus the inputs it carries;
 *   invalid-input    a carried input value fails its declared type;
 *   wrong-version    (actMessage) the renderer-to-agent message is not in the
 *                    A2UI line of the surface it names, or declares an
 *                    unsupported version;
 *   malformed        (actMessage) the message is not one action envelope, or
 *                    carries a field no issued surface produces (see
 *                    ACTION_FIELDS).
 *
 * A session is one A2UI version (P2b). Its instances are emitted in the
 * governor's message version, an approval names the version it was checked
 * in (Pins.messageVersion), and approve() refuses one checked at another
 * version (or under other rules or another toolchain) before it can replace a
 * valid approval. A surface is never replaced by one of another version: that
 * would mix versions in one stream (show refuses it as mixed-version). A
 * renderer-generated action reaches the host either as the action (act) or as
 * the renderer's own renderer-to-agent message (actMessage), which must be
 * written in the surface's own line: a 0.9 action message is never accepted
 * from a 1.0 surface, or the other way round. The 0.9.1 line has two envelope
 * spellings, "v0.9" and "v0.9.1" (@dspack-studio/a2ui-versions); either is
 * that line.
 *
 * A refusal changes nothing on screen: the current instance stays, and the
 * refusal is recorded with its reason. An invalid-input refusal still keeps
 * the values typed, where they are not sensitive, so the next state of the
 * same composition can show them again (R1A-REVIEW M4).
 *
 * The consequential lifecycle. Accepting a consequential action opens a
 * commitment: a stable idempotency key and an outcome that starts pending.
 *
 *   pending  -> succeeded | failed | unknown
 *   unknown  -> succeeded | failed            (by reconciling the same key)
 *
 * From acceptance until a replacement is shown, the surface accepts nothing.
 * While the outcome is pending or unknown, no replacement is shown either:
 * the person stays on the surface where they committed, and nothing they
 * press dispatches again. Only a known outcome opens the way to the next
 * surface. A failed outcome is the one case where a new attempt is safe, and
 * a new attempt is a new surface with a new key.
 *
 * What the host guarantees, and what it cannot:
 *   - it accepts a consequential action at most once per surface, returns
 *     the same key for any repeat, and opens no second attempt while an
 *     earlier one is pending or unknown;
 *   - it never executes anything. The tool that performs the transaction
 *     must treat the key as an idempotency key, and the agent must report
 *     the outcome (settle) and, after an unknown one, ask the tool by that key
 *     rather than call it again under a new one.
 *
 * Sensitive inputs (decision D5): the value reaches the caller in the
 * accepted action that carries it (ActResult.values) and nowhere else. The
 * host keeps no sensitive value, never carries one into a replacement, and
 * redact() gives the form of an action event that may be recorded.
 */
import type { BoundAction } from "./bindings";
import { a2uiDialect } from "@aestheticfunction/dspack-emit";
import { lineOfEnvelope, sameLine } from "@dspack-studio/a2ui-versions";
import { deepFreeze, type Governor } from "./governance";
import {
  checkSessionId,
  compositionPins,
  createSessionId,
  instantiate,
  pinsFor,
  pinsWith,
  samePins,
  surfaceIdFor,
  type CompositionPins,
  type Instance,
  type InstantiateResult,
  type Pins,
} from "./instantiate";
import type { CompositionDefinition, InputSpec } from "./schema";

type Json = Record<string, any>;

export interface ScenarioResult {
  id: string;
  expect: "ok" | "refused";
  outcome: "ok" | "refused";
  /** The scenario behaved as declared: accepted, or refused by the rule or stage it names (R1A-REVIEW L3). */
  matches: boolean;
  refusedBy?: string;
  /** For a refusal: the stage, and every rule that refused it. */
  stage?: string;
  rules?: string[];
  reason?: string;
}

/** Issued only by recheck, frozen, and accepted by a host only as issued (R1A-REVIEW L4). */
export interface Approval {
  readonly pins: Pins;
  readonly scenarios: readonly ScenarioResult[];
}

const issued = new WeakSet<object>();
/**
 * When each approval was issued, in issue order. A withdrawal records the latest issue at that moment, so an
 * approval issued before it (a stale authorization someone kept) can never restore what was withdrawn.
 */
const issuedAt = new WeakMap<object, number>();
let issueSeq = 0;

/** Re-run every declared scenario. An approval exists only if each behaves as declared. */
export async function recheck(governor: Governor, c: CompositionDefinition): Promise<{ ok: boolean; approval?: Approval; scenarios: ScenarioResult[] }> {
  const scenarios: ScenarioResult[] = [];
  const session = createSessionId();
  for (const [i, s] of c.scenarios.entries()) {
    const r = await instantiate(governor, c, { surfaceId: surfaceIdFor(c.id, session, i + 1), data: s.data, state: s.state });
    if (r.ok) {
      scenarios.push({ id: s.id, expect: s.expect, outcome: "ok", matches: s.expect === "ok" });
      continue;
    }
    const rules = [...new Set((r.failures ?? []).map((f) => f.rule).filter((x): x is string => typeof x === "string"))];
    const named = !!s.refusedBy && (rules.includes(s.refusedBy) || r.stage === s.refusedBy);
    scenarios.push({ id: s.id, expect: s.expect, outcome: "refused", matches: s.expect === "refused" && named, ...(s.refusedBy ? { refusedBy: s.refusedBy } : {}), stage: r.stage, rules, reason: r.reason });
  }
  const ok = scenarios.length > 0 && scenarios.every((s) => s.matches);
  if (!ok) return { ok, scenarios };
  const approval: Approval = deepFreeze({ pins: await pinsFor(governor, c), scenarios: structuredClone(scenarios) });
  issued.add(approval);
  issuedAt.set(approval, ++issueSeq);
  return { ok, approval, scenarios };
}

export { samePins } from "./instantiate";

/** A typed input value read the way its spec declares. Returns a reason, or null when valid. Never echoes the value. */
export function inputValueIssue(spec: InputSpec, value: unknown): string | null {
  if (typeof value !== "string") return `${spec.name} is not text`;
  if (value.length > spec.maxLength) return `${spec.name} is longer than ${spec.maxLength} characters`;
  if (value.trim() === "") return spec.required ? `${spec.name} is required` : null;
  if (spec.minLength !== undefined && value.trim().length < spec.minLength) return `${spec.name} needs at least ${spec.minLength} characters`;
  if (spec.kind === "date") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!m) return `${spec.name} is not a date in the form YYYY-MM-DD`;
    const d = new Date(`${value.trim()}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value.trim()) return `${spec.name} is not a real date`;
  }
  if (spec.kind === "integer") {
    if (!/^\d+$/.test(value.trim())) return `${spec.name} is not a whole number`;
    const n = Number(value.trim());
    if (n < (spec.minimum ?? -Infinity) || n > (spec.maximum ?? Infinity)) return `${spec.name} must be between ${spec.minimum} and ${spec.maximum}`;
  }
  return null;
}

export interface ActionEvent {
  name: string;
  surfaceId: string;
  sourceComponentId: string;
  context: Json;
  timestamp?: string;
}

/** What replaces a sensitive value in anything recorded. */
export const REDACTED = "[sensitive]";

/**
 * The recordable form of an action event (decision D5): every context value of an input the composition
 * declares sensitive is replaced. The event itself is not modified; it is what the agent uses, once.
 */
export function redactEvent(event: ActionEvent, owner: { inputs: ReadonlyArray<{ name: string; sensitive?: boolean }> }): ActionEvent {
  const sensitive = new Set(owner.inputs.filter((i) => i.sensitive).map((i) => i.name));
  const context = Object.fromEntries(Object.entries(event.context ?? {}).map(([k, v]) => [k, sensitive.has(k) ? REDACTED : v]));
  return { ...event, context };
}

/** The idempotency key of a consequential action: stable for a surface, an action and its component. */
export function idempotencyKey(surfaceId: string, action: string, componentId: string): string {
  return `${surfaceId}/${action}/${componentId}`;
}

export type Outcome = "pending" | "succeeded" | "failed" | "unknown";

/** A consequential action the host accepted, and what is known of its outcome. */
export interface Commitment {
  readonly key: string;
  readonly surfaceId: string;
  readonly composition: string;
  /** The exact version and definition it was accepted under (safeguards R3). */
  readonly version: number;
  readonly compositionSha256: string;
  /** The order in which the approval it was accepted under was issued (0 for a commitment re-attached after a reload). */
  readonly approvalIssue: number;
  /**
   * The A2UI line of the surface it was accepted from (absent for one re-attached after a reload, whose journal
   * record names none). A record of fact only: duplicate prevention never reads it, so a consequential action
   * accepted at one protocol version is never accepted again at another.
   */
  readonly messageVersion?: string;
  /** Re-attached from a journal after a reload: it can be queried and settled, never dispatched again. */
  readonly reattached?: boolean;
  readonly action: string;
  readonly componentId: string;
  /** Literal only: a consequential action carries no input (R1A-REVIEW M6). */
  readonly payload: Readonly<Record<string, string | number | boolean>>;
  readonly status: Outcome;
  readonly history: ReadonlyArray<{ status: Outcome; at: number }>;
}

export type ActCode = "stale" | "duplicate" | "locked" | "withdrawn" | "needs-recheck" | "needs-confirmation" | "unauthorized" | "payload-mismatch" | "invalid-input" | "unrecorded" | "wrong-version" | "malformed";

/**
 * Where a host keeps its commitments beyond its own memory (safeguards R3). Only metadata: never a payload, a
 * typed value or anything the tool returned. Both calls are synchronous and return false when nothing was kept;
 * the host then does not accept (or does not report as settled) what it could not record.
 */
export interface CommitmentJournal {
  /**
   * True: kept. False: not kept. `{ duplicate }`: the journal already holds this key, or an open commitment of the
   * same action for the same definition that another host accepted (another tab).
   */
  accept(c: Commitment): boolean | { duplicate: string };
  /**
   * True: kept. False: not kept. "conflict": the journal already holds an outcome this one may not follow (a
   * terminal outcome is never overwritten, whichever host reports it).
   */
  settle(key: string, status: Outcome): boolean | "conflict";
}

/** A commitment as a journal keeps it, given back to a new host after a reload. */
export interface PersistedCommitment {
  key: string;
  composition: string;
  version: number;
  compositionSha256: string;
  action: string;
  componentId: string;
  status: Outcome;
}

export type ActResult =
  | {
      accepted: true;
      action: BoundAction;
      /** The carried values, trimmed, sensitive ones included: for this action only. Never record them; see redact. */
      values: Record<string, string>;
      instance: Instance;
      /** Present when the action is consequential: its key and its pending outcome. */
      commitment?: Commitment;
    }
  | { accepted: false; code: ActCode; reason: string; fields?: Record<string, string>; key?: string };

export type SettleResult = { ok: true; commitment: Commitment } | { ok: false; code: "unknown-key" | "conflict" | "invalid-outcome" | "unrecorded"; reason: string };

export type ApproveResult = { approved: true } | { approved: false; reason: string };

export type WithdrawResult = { withdrawn: true } | { withdrawn: false; reason: string };

export type IncludeResult = { included: true } | { included: false; reason: string };

export type FocusHint = { kind: "component"; componentId: string } | { kind: "heading"; componentId: string | null };

export type ShowResult =
  | {
      ok: true;
      instance: Instance;
      /** What the renderer receives: deleteSurface for the previous instance, then the creation batch. */
      batch: Json[];
      /** Inputs whose earlier non-empty value the new instance shows again. */
      carried: string[];
      dropped: Array<{ name: string; reason: string }>;
      focus: FocusHint;
      announcement: string;
    }
  | {
      ok: false;
      refusal: Extract<InstantiateResult, { ok: false }> | { stage: "needs-recheck"; reason: string } | { stage: "withdrawn"; reason: string } | { stage: "outcome-pending"; reason: string; key: string } | { stage: "mixed-version"; reason: string };
      kept: Instance | null;
    };

export interface HostLogEntry {
  at: number;
  kind: "show" | "refused-show" | "accepted" | "refused" | "approved" | "refused-approval" | "withdrawn" | "restored" | "settled" | "refused-settle";
  surfaceId?: string;
  name?: string;
  code?: string;
  reason?: string;
  /** The idempotency key, for a consequential action and its outcomes. */
  key?: string;
}

export interface Host {
  readonly session: string;
  current(): Instance | null;
  log(): HostLogEntry[];
  /** The commitment on the current surface, while it is shown. */
  commitment(): Commitment | null;
  /** Every commitment this host opened, oldest first. */
  commitments(): Commitment[];
  /**
   * Govern one more composition in this session: an agent resolved it after the session began (the Playground's
   * second screen). It is unapproved until approve() is given its check, like any other. The same exact
   * definition again is a no-op; another version or definition under an id already governed is refused, so a
   * session never swaps the definition behind a surface. Commitments a journal kept for exactly this definition
   * are re-attached settle-only, as at creation.
   */
  include(composition: CompositionDefinition, pending?: PersistedCommitment[]): Promise<IncludeResult>;
  /** Replace the governor (a contract, rule or toolchain change). Approvals are judged against its pins at once. */
  setGovernor(governor: Governor): void;
  /** Accepts only an approval recheck issued, for that composition. Refused while its approval is withdrawn. */
  approve(compositionId: string, approval: Approval): ApproveResult;
  /**
   * A person withdraws the composition's approval: nothing new is shown from it and nothing on a surface already
   * shown is accepted. The definition is not touched. Withdrawal is not supersession: it names this composition
   * as governed here, and no other version is authorized in its place.
   */
  withdraw(compositionId: string): WithdrawResult;
  /** Whether the composition's approval is withdrawn on this host. */
  isWithdrawn(compositionId: string): boolean;
  /** A person restores a withdrawn approval, with an approval recheck issued after the withdrawal. */
  restore(compositionId: string, approval: Approval): ApproveResult;
  show(compositionId: string, input: { parameters?: Json; data?: Json; state?: string; focused?: string | null }): Promise<ShowResult>;
  act(event: ActionEvent): ActResult;
  /**
   * The same as act, for the renderer's own renderer-to-agent message (`{version, action}`, as `@a2ui/web_core`
   * writes it). Refused unless it is exactly one action envelope in the A2UI version of the current surface.
   */
  actMessage(message: unknown): ActResult;
  /** Report what is known of a commitment's outcome. */
  settle(key: string, outcome: Outcome): SettleResult;
  /** The recordable form of an action event: sensitive values of any composition this host governs replaced. */
  redact(event: ActionEvent): ActionEvent;
}

const NEXT: Record<Outcome, readonly Outcome[]> = {
  pending: ["succeeded", "failed", "unknown"],
  unknown: ["succeeded", "failed", "unknown"],
  succeeded: ["succeeded"],
  failed: ["failed"],
};

/**
 * A host for one session. The session id is generated (createSessionId) unless one is supplied, and a
 * supplied one is validated. The host governs its own frozen snapshot of each composition, hashed once here,
 * so every pin comparison is synchronous (R1A-REVIEW L4).
 */
export async function createHost(options: { session?: string; governor: Governor; compositions: CompositionDefinition[]; journal?: CommitmentJournal; pending?: PersistedCommitment[] }): Promise<Host> {
  const session = options.session === undefined ? createSessionId() : checkSessionId(options.session);
  let governor = options.governor;
  const compositions = new Map<string, CompositionDefinition>();
  for (const c of options.compositions) {
    if (compositions.has(c.id)) throw new Error(`createHost: composition '${c.id}' is given twice`);
    compositions.set(c.id, deepFreeze(structuredClone(c)));
  }
  const own = new Map<string, CompositionPins>();
  for (const c of compositions.values()) own.set(c.id, await compositionPins(c));
  const sensitiveNames = { inputs: [...compositions.values()].flatMap((c) => c.inputs.filter((i) => i.sensitive)) };
  const governedSensitive = () => {
    sensitiveNames.inputs = [...compositions.values()].flatMap((c) => c.inputs.filter((i) => i.sensitive));
  };

  const approvals = new Map<string, Approval>();
  /** Withdrawn compositions, with the latest issue at the moment of withdrawal. */
  const withdrawals = new Map<string, number>();
  /**
   * How many times each composition's approval has been withdrawn on this host, and the count each surface was
   * shown under. A surface shown before a withdrawal is never actionable again, even once a person restores the
   * approval: restoration authorizes fresh surfaces only.
   */
  const withdrawnTimes = new Map<string, number>();
  const shownUnder = new WeakMap<Instance, number>();
  let counter = 0;
  let current: Instance | null = null;
  /** The latest non-sensitive values typed on the current surface: what a replacement can carry. */
  let entered: Record<string, string> = {};
  /** The commitment on the current surface. Cleared only by a replacement. */
  let open: Commitment | null = null;
  const history: Commitment[] = [];
  const log: HostLogEntry[] = [];
  let seq = 0;
  const journal = options.journal;
  // Commitments a journal kept for exactly the definitions this host governs (R3): re-attached settle-only.
  const reattach = (pending: PersistedCommitment[]) => {
    for (const p of pending) {
      const c = compositions.get(p.composition);
      if (!c || c.version !== p.version || own.get(c.id)!.compositionSha256 !== p.compositionSha256 || history.some((h) => h.key === p.key)) continue;
      history.push(deepFreeze({ key: p.key, surfaceId: "", composition: p.composition, version: p.version, compositionSha256: p.compositionSha256, approvalIssue: 0, reattached: true, action: p.action, componentId: p.componentId, payload: {}, status: p.status, history: [{ status: p.status, at: ++seq }] }));
    }
  };
  reattach(options.pending ?? []);

  /** Why an approval cannot authorize this host's composition under its current governor, or null when it can. */
  const pinsMismatch = (approval: Approval, id: string): string | null => {
    const want = pinsWith(governor, own.get(id)!);
    if (samePins(approval.pins, want)) return null;
    if (approval.pins.messageVersion !== want.messageVersion) {
      return `the check was made at A2UI ${String(approval.pins.messageVersion)}; this host governs A2UI ${want.messageVersion}, and an approval never authorizes another protocol version`;
    }
    if (approval.pins.compositionSha256 !== want.compositionSha256 || approval.pins.interactionSha256 !== want.interactionSha256) {
      return "the check was made of another definition than the one this host governs; check this definition";
    }
    return "the check was made against other rules or another toolchain; run it again";
  };
  const approvalCurrent = (id: string) => {
    const approval = approvals.get(id);
    return !!approval && samePins(approval.pins, pinsWith(governor, own.get(id)!));
  };
  const blocking = () => !!open && (open.status === "pending" || open.status === "unknown");

  let queue: Promise<unknown> = Promise.resolve();

  const host: Host = {
    session,
    current: () => current,
    log: () => log.map((e) => ({ ...e })),
    commitment: () => open,
    commitments: () => [...history],
    async include(composition, pending = []) {
      const frozen = deepFreeze(structuredClone(composition));
      const pins = await compositionPins(frozen);
      const was = compositions.get(frozen.id);
      if (was) {
        if (was.version === frozen.version && own.get(frozen.id)!.compositionSha256 === pins.compositionSha256) return { included: true };
        return { included: false, reason: `this session already governs ${frozen.id} v${was.version}; it never uses another version or definition in its place` };
      }
      compositions.set(frozen.id, frozen);
      own.set(frozen.id, pins);
      governedSensitive();
      reattach(pending);
      return { included: true };
    },
    setGovernor(next) {
      governor = next;
    },
    approve(compositionId, approval) {
      const refuse = (reason: string): ApproveResult => {
        log.push({ at: ++seq, kind: "refused-approval", name: compositionId, reason });
        return { approved: false, reason };
      };
      if (!compositions.has(compositionId)) return refuse(`unknown composition '${compositionId}'`);
      if (!approval || typeof approval !== "object" || !issued.has(approval)) return refuse("an approval is accepted only as recheck issued it");
      if (approval.pins.composition !== compositionId) return refuse(`the approval is for '${approval.pins.composition}', not '${compositionId}'`);
      const governed = compositions.get(compositionId)!;
      if (approval.pins.version !== governed.version) return refuse(`the approval is for v${approval.pins.version} of '${compositionId}'; this host governs v${governed.version}`);
      if (withdrawals.has(compositionId)) return refuse(`the approval of '${compositionId}' was withdrawn; only restore, with a check issued after the withdrawal, authorizes it again`);
      // Judged before it can replace anything (P2b review N4): a check made at another A2UI version, or under
      // other rules or another toolchain, never displaces the approval this host holds.
      const mismatch = pinsMismatch(approval, compositionId);
      if (mismatch) return refuse(mismatch);
      approvals.set(compositionId, approval);
      log.push({ at: ++seq, kind: "approved", name: compositionId });
      return { approved: true };
    },
    withdraw(compositionId) {
      if (!compositions.has(compositionId)) return { withdrawn: false, reason: `unknown composition '${compositionId}'` };
      approvals.delete(compositionId);
      withdrawals.set(compositionId, issueSeq);
      withdrawnTimes.set(compositionId, (withdrawnTimes.get(compositionId) ?? 0) + 1);
      log.push({ at: ++seq, kind: "withdrawn", name: compositionId });
      return { withdrawn: true };
    },
    isWithdrawn: (compositionId) => withdrawals.has(compositionId),
    restore(compositionId, approval) {
      const refuse = (reason: string): ApproveResult => {
        log.push({ at: ++seq, kind: "refused-approval", name: compositionId, reason });
        return { approved: false, reason };
      };
      if (!withdrawals.has(compositionId)) return refuse(`the approval of '${compositionId}' is not withdrawn`);
      if (!approval || typeof approval !== "object" || !issued.has(approval)) return refuse("an approval is accepted only as recheck issued it");
      if ((issuedAt.get(approval) ?? 0) <= withdrawals.get(compositionId)!) return refuse("this check was issued before the withdrawal; restoring needs a new check");
      if (approval.pins.composition !== compositionId) return refuse(`the approval is for '${approval.pins.composition}', not '${compositionId}'`);
      if (approval.pins.version !== compositions.get(compositionId)!.version) return refuse(`the approval is for v${approval.pins.version} of '${compositionId}'; this host governs v${compositions.get(compositionId)!.version}`);
      const mismatch = pinsMismatch(approval, compositionId);
      if (mismatch) return refuse(mismatch);
      withdrawals.delete(compositionId);
      approvals.set(compositionId, approval);
      log.push({ at: ++seq, kind: "restored", name: compositionId });
      return { approved: true };
    },
    show(compositionId, input) {
      // Replacements run one at a time (R1A-REVIEW M1): each reads the surface before it only after the previous
      // replacement has landed, so every batch deletes the surface actually shown and none is orphaned.
      const run = queue.then(() => showNow(compositionId, input));
      queue = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
    act(event) {
      return actNow(event);
    },
    actMessage(message) {
      const parsed = actionOfMessage(message, current);
      if (!parsed.ok) {
        log.push({ at: ++seq, kind: "refused", surfaceId: parsed.surfaceId, name: parsed.name, code: parsed.code, reason: parsed.reason });
        return { accepted: false, code: parsed.code, reason: parsed.reason };
      }
      return actNow(parsed.event);
    },
    settle(key, outcome) {
      const refuse = (code: "unknown-key" | "conflict" | "invalid-outcome" | "unrecorded", reason: string): SettleResult => {
        log.push({ at: ++seq, kind: "refused-settle", code, reason, ...(typeof key === "string" ? { key } : {}) });
        return { ok: false, code, reason };
      };
      const i = history.findIndex((c) => c.key === key);
      if (i === -1) return refuse("unknown-key", "no commitment has that key");
      if (!["succeeded", "failed", "unknown"].includes(outcome)) return refuse("invalid-outcome", `'${String(outcome)}' is not an outcome a commitment can move to`);
      const was = history[i]!;
      if (!NEXT[was.status].includes(outcome)) return refuse("conflict", `the outcome is already ${was.status}, which is final`);
      if (was.status === outcome) return { ok: true, commitment: was };
      if (journal) {
        const kept = journal.settle(key, outcome);
        if (kept === "conflict") return refuse("conflict", `the outcome already kept for '${key}' is final or does not allow ${outcome}; it is not overwritten`);
        if (!kept) return refuse("unrecorded", `the outcome could not be recorded, so '${key}' is still ${was.status}`);
      }
      const next: Commitment = deepFreeze({ ...was, status: outcome, history: [...was.history, { status: outcome, at: ++seq }] });
      history[i] = next;
      if (open?.key === key) open = next;
      log.push({ at: seq, kind: "settled", surfaceId: next.surfaceId, name: next.action, code: outcome, key });
      return { ok: true, commitment: next };
    },
    redact(event) {
      return redactEvent(event, sensitiveNames);
    },
  };

  async function showNow(compositionId: string, input: Parameters<Host["show"]>[1]): Promise<ShowResult> {
    const c = compositions.get(compositionId);
    if (!c) throw new Error(`unknown composition '${compositionId}'`);
    if (blocking()) {
      const reason = `the outcome of '${open!.action}' (${open!.key}) is ${open!.status}; nothing replaces its surface until it is known`;
      log.push({ at: ++seq, kind: "refused-show", code: "outcome-pending", reason, key: open!.key });
      return { ok: false, refusal: { stage: "outcome-pending", reason, key: open!.key }, kept: current };
    }
    if (withdrawals.has(c.id)) {
      const reason = `the approval of ${c.id} v${c.version} was withdrawn; nothing is shown from it until a person restores it`;
      log.push({ at: ++seq, kind: "refused-show", code: "withdrawn", reason });
      return { ok: false, refusal: { stage: "withdrawn", reason }, kept: current };
    }
    if (!approvalCurrent(c.id)) {
      const reason = approvals.has(c.id)
        ? `${c.id} was approved against other rules, another toolchain or another version; it needs a re-check before anything runs`
        : `${c.id} has no approval`;
      log.push({ at: ++seq, kind: "refused-show", code: "needs-recheck", reason });
      return { ok: false, refusal: { stage: "needs-recheck", reason }, kept: current };
    }
    // One version per session: a surface is never replaced by one of another A2UI version (P2b).
    const envelope = a2uiDialect(governor.messageVersion).envelope;
    const shownIn = current ? envelopeOf(current) : undefined;
    if (current && !sameLine(shownIn, envelope)) {
      const reason = `this session shows A2UI ${lineOfEnvelope(shownIn) ?? String(shownIn)} surfaces; a ${governor.messageVersion} surface in their place would mix versions in one stream. Start a new session for ${governor.messageVersion}`;
      log.push({ at: ++seq, kind: "refused-show", code: "mixed-version", reason });
      return { ok: false, refusal: { stage: "mixed-version", reason }, kept: current };
    }
    // Carry entered values to a new instance of the same composition, where name and type still match.
    const previous = current;
    const carried: string[] = [];
    const dropped: Array<{ name: string; reason: string }> = [];
    const inputValues: Record<string, string> = {};
    if (previous && previous.composition === c.id) {
      for (const spec of c.inputs) {
        if (spec.sensitive) {
          if (previous.inputs.some((i) => i.name === spec.name)) dropped.push({ name: spec.name, reason: "sensitive: never carried" });
          continue;
        }
        if (!Object.hasOwn(entered, spec.name)) continue;
        const value = entered[spec.name];
        const issue = typeof value === "string" && value.length <= spec.maxLength ? null : inputValueIssue(spec, value);
        if (issue) dropped.push({ name: spec.name, reason: issue });
        else if (value !== "") {
          inputValues[spec.name] = value!;
          carried.push(spec.name);
        }
      }
    }
    const surfaceId = surfaceIdFor(c.id, session, ++counter);
    const r = await instantiate(governor, c, { surfaceId, parameters: input.parameters, data: input.data, state: input.state, inputValues });
    if (!r.ok) {
      log.push({ at: ++seq, kind: "refused-show", code: r.stage, reason: r.reason });
      return { ok: false, refusal: r, kept: current };
    }
    const instance = r.instance;
    // The deletion is written in the protocol version of the surface it deletes.
    const batch = deepFreeze([...(previous ? [{ version: (previous.messages[0] as { version?: string } | undefined)?.version ?? "v0.9", deleteSurface: { surfaceId: previous.surfaceId } }] : []), ...instance.messages]);
    current = instance;
    shownUnder.set(instance, withdrawnTimes.get(c.id) ?? 0);
    entered = { ...instance.inputValues };
    open = null;
    log.push({ at: ++seq, kind: "show", surfaceId });
    const focus = focusAfter(previous, instance, input.focused ?? null);
    const announcement = previous && previous.composition === c.id
      ? `Updated: ${describe(instance)}`
      : `Showing ${describe(instance)}`;
    return { ok: true, instance, batch, carried: carried.filter((n) => instance.inputs.some((i) => i.name === n)), dropped, focus, announcement };
  }

  function actNow(event: ActionEvent): ActResult {
    const refuse = (code: ActCode, reason: string, extra: { fields?: Record<string, string>; key?: string } = {}): ActResult => {
      log.push({ at: ++seq, kind: "refused", surfaceId: event.surfaceId, name: event.name, code, reason, ...(extra.key ? { key: extra.key } : {}) });
      return { accepted: false, code, reason, ...extra };
    };
    if (!current || event.surfaceId !== current.surfaceId) return refuse("stale", `surface '${event.surfaceId}' is not the current instance${current ? ` ('${current.surfaceId}')` : ""}`);
    if (open) {
      if (event.name === open.action && event.sourceComponentId === open.componentId) {
        return refuse("duplicate", `'${event.name}' was already accepted on surface '${current.surfaceId}' (key ${open.key}, ${open.status}); it is not dispatched again`, { key: open.key });
      }
      return refuse("locked", `surface '${current.surfaceId}' accepted '${open.action}' (${open.status}); it accepts nothing more until it is replaced`, { key: open.key });
    }
    const c = compositions.get(current.composition)!;
    if (withdrawals.has(c.id)) return refuse("withdrawn", `the approval of ${c.id} v${c.version} was withdrawn after surface '${current.surfaceId}' was shown; nothing on it runs`);
    if ((shownUnder.get(current) ?? 0) !== (withdrawnTimes.get(c.id) ?? 0)) {
      return refuse("withdrawn", `surface '${current.surfaceId}' was shown before its approval was withdrawn; restoring the approval does not make it actionable again. Show a fresh surface`);
    }
    if (!approvalCurrent(c.id)) return refuse("needs-recheck", `${c.id} needs a re-check against the current rules and toolchain`);
    // The surface itself must have been governed under the current approval's pins (R1A-REVIEW H1): a
    // re-approval under changed rules does not make a surface emitted under the old ones executable again.
    if (!samePins(approvals.get(c.id)!.pins, current.pins)) {
      return refuse("needs-recheck", `surface '${current.surfaceId}' was governed under other rules or another version than ${c.id}'s current approval; it must be replaced before anything on it runs`);
    }
    const bound = current.actions.find((a) => a.name === event.name && a.componentId === event.sourceComponentId);
    const declared = c.actions.find((a) => a.name === event.name);
    if (!bound && declared?.consequential) return refuse("needs-confirmation", `'${event.name}' is consequential and is accepted only from its confirmation step (${declared.states.join(", ")})`);
    if (!bound) return refuse("unauthorized", `no declared action '${event.name}' on component '${event.sourceComponentId}' of this instance`);
    const context = event.context ?? {};
    const expected = new Set([...Object.keys(bound.payload), ...bound.carries]);
    const extra = Object.keys(context).filter((k) => !expected.has(k));
    if (extra.length > 0) return refuse("payload-mismatch", `unexpected context key(s): ${extra.join(", ")}`);
    for (const [k, v] of Object.entries(bound.payload)) {
      if (context[k] !== v) return refuse("payload-mismatch", `context '${k}' is ${JSON.stringify(context[k])}, but this button's payload is ${JSON.stringify(v)}`);
    }
    const values: Record<string, string> = {};
    const fields: Record<string, string> = {};
    for (const name of bound.carries) {
      const spec = c.inputs.find((i) => i.name === name)!;
      const issue = inputValueIssue(spec, context[name]);
      if (issue) fields[name] = issue;
      else values[name] = String(context[name]).trim();
      // What the person typed stays available to the next state, valid or not, unless it is sensitive or no
      // field could hold it (R1A-REVIEW M4).
      if (!spec.sensitive && typeof context[name] === "string" && context[name].length <= spec.maxLength) entered[name] = context[name];
    }
    if (Object.keys(fields).length > 0) return refuse("invalid-input", Object.values(fields).join("; "), { fields });
    if (!bound.consequential) {
      log.push({ at: ++seq, kind: "accepted", surfaceId: event.surfaceId, name: event.name });
      return { accepted: true, action: bound, values, instance: current };
    }
    // An earlier commitment of the same action, still pending or unknown (on another surface, or re-attached after
    // a reload), is never followed by a second one: it must be settled by its key first (R3).
    const earlier = history.find((h) => h.composition === c.id && h.action === bound.name && (h.status === "pending" || h.status === "unknown"));
    if (earlier) return refuse("duplicate", `an earlier '${bound.name}' (${earlier.key}) is still ${earlier.status}; it is not dispatched again, and a new one waits until it is settled`, { key: earlier.key });
    const key = idempotencyKey(current.surfaceId, bound.name, bound.componentId);
    const commitment: Commitment = deepFreeze({ key, surfaceId: current.surfaceId, composition: c.id, version: c.version, compositionSha256: own.get(c.id)!.compositionSha256, approvalIssue: issuedAt.get(approvals.get(c.id)!) ?? 0, messageVersion: governor.messageVersion, action: bound.name, componentId: bound.componentId, payload: { ...bound.payload }, status: "pending" as const, history: [{ status: "pending" as const, at: ++seq }] });
    // Kept before it is accepted: what cannot be recorded is not represented as accepted (R3).
    if (journal) {
      const kept = journal.accept(commitment);
      if (kept !== true && kept) return refuse("duplicate", `an earlier '${bound.name}' (${kept.duplicate}) is already kept as open on this device; it is not dispatched again, and a new one waits until it is settled`, { key: kept.duplicate });
      if (!kept) return refuse("unrecorded", `'${bound.name}' could not be recorded on this device, so it was not accepted; nothing was dispatched`);
    }
    open = commitment;
    history.push(commitment);
    log.push({ at: seq, kind: "accepted", surfaceId: event.surfaceId, name: event.name, key });
    return { accepted: true, action: bound, values, instance: current, commitment };
  }

  return host;
}

/** The envelope `version` an instance's messages are written in. */
function envelopeOf(instance: Instance): string | undefined {
  const v = (instance.messages[0] as { version?: unknown } | undefined)?.version;
  return typeof v === "string" ? v : undefined;
}

/**
 * The action fields the host accepts (P2b review N6). The specification's action object also allows `userMessage`
 * and `metadata` (and `catalogId`); `@a2ui/web_core` writes them only when a surface's action names them. No
 * surface Composer issues does, so a message carrying either did not come from an issued surface as issued, and is
 * refused as malformed, naming the field and never its value. `catalogId` is accepted only as the current surface's
 * own catalog. Nothing else of the message is read, kept or passed on: the event handed to act has exactly name,
 * surfaceId, sourceComponentId, timestamp and context.
 */
export const ACTION_FIELDS: readonly string[] = Object.freeze(["name", "surfaceId", "sourceComponentId", "timestamp", "context", "catalogId"]);
const ACTION_KEYS = new Set(ACTION_FIELDS);

/** The catalog an instance's surface was created with. */
function catalogOf(instance: Instance): string | undefined {
  for (const m of instance.messages) {
    const id = (m as { createSurface?: { catalogId?: unknown } }).createSurface?.catalogId;
    if (typeof id === "string") return id;
  }
  return undefined;
}

/**
 * The action event a renderer-to-agent message carries, when it is exactly one action envelope written in the A2UI
 * line of the current surface (P2b). `@a2ui/web_core` writes `{version: "1.0", action}` for a 1.0 surface and
 * `{version: "v0.9", action}` (or "v0.9.1") for a 0.9.1 one; the host accepts either spelling of the surface's line.
 */
export function actionOfMessage(message: unknown, current: Instance | null):
  | { ok: true; event: ActionEvent }
  | { ok: false; code: "wrong-version" | "malformed"; reason: string; surfaceId?: string; name?: string } {
  if (!message || typeof message !== "object" || Array.isArray(message)) return { ok: false, code: "malformed", reason: "the message is not an object" };
  const m = message as Record<string, unknown>;
  const keys = Object.keys(m);
  const a = m.action as Record<string, unknown> | undefined;
  const named = a && typeof a === "object" && !Array.isArray(a) ? { surfaceId: typeof a.surfaceId === "string" ? a.surfaceId : undefined, name: typeof a.name === "string" ? a.name : undefined } : {};
  if (m.version === undefined) return { ok: false, code: "wrong-version", reason: "the message declares no A2UI version", ...named };
  if (typeof m.version !== "string" || !lineOfEnvelope(m.version)) return { ok: false, code: "wrong-version", reason: `the message declares A2UI version ${JSON.stringify(m.version)}, which is not supported`, ...named };
  if (keys.length !== 2 || !("action" in m)) return { ok: false, code: "malformed", reason: `a renderer-to-agent action message has exactly version and action; this one has ${keys.join(", ")}`, ...named };
  if (!a || typeof a !== "object" || Array.isArray(a)) return { ok: false, code: "malformed", reason: "action is not an object" };
  const extra = Object.keys(a).filter((k) => !ACTION_KEYS.has(k));
  if (extra.length > 0) return { ok: false, code: "malformed", reason: `unexpected action field(s): ${extra.map((k) => JSON.stringify(k)).join(", ")}; no issued surface produces them, and their values are not read`, ...named };
  for (const k of ["name", "surfaceId", "sourceComponentId", "timestamp"] as const) {
    if (typeof a[k] !== "string") return { ok: false, code: "malformed", reason: `action.${k} is not a string`, ...named };
  }
  if (!a.context || typeof a.context !== "object" || Array.isArray(a.context)) return { ok: false, code: "malformed", reason: "action.context is not an object", ...named };
  if ("catalogId" in a) {
    if (typeof a.catalogId !== "string") return { ok: false, code: "malformed", reason: "action.catalogId is not a string", ...named };
    if (current && a.surfaceId === current.surfaceId && a.catalogId !== catalogOf(current)) {
      return { ok: false, code: "malformed", reason: `action.catalogId is not the catalog surface '${current.surfaceId}' was created with`, ...named };
    }
  }
  const shown = current ? envelopeOf(current) : undefined;
  if (current && a.surfaceId === current.surfaceId && !sameLine(m.version, shown)) {
    return { ok: false, code: "wrong-version", reason: `surface '${current.surfaceId}' is A2UI ${lineOfEnvelope(shown) ?? String(shown)}; an action message in ${JSON.stringify(m.version)} is not accepted from it`, ...named };
  }
  return { ok: true, event: { name: a.name as string, surfaceId: a.surfaceId as string, sourceComponentId: a.sourceComponentId as string, context: a.context as Json, timestamp: a.timestamp as string } };
}

function describe(instance: Instance): string {
  return `${instance.composition} (${instance.state})`;
}

/** Focus after a replacement (R0-REVIEW 3.2). */
export function focusAfter(previous: Instance | null, next: Instance, focused: string | null): FocusHint {
  const components = new Map<string, Json>();
  for (const m of next.messages) for (const comp of m.updateComponents?.components ?? []) components.set(String(comp.id), comp);
  const heading = [...components.values()].find((x) => x.component === "Text")?.id ?? null;
  if (!previous || previous.composition !== next.composition || !focused) return { kind: "heading", componentId: heading };
  const was = previous.actions.find((a) => a.componentId === focused);
  if (was?.item) {
    const same = next.actions.find((a) => a.name === was.name && JSON.stringify(a.payload) === JSON.stringify(was.payload));
    return same ? { kind: "component", componentId: same.componentId } : { kind: "heading", componentId: heading };
  }
  return components.has(focused) ? { kind: "component", componentId: focused } : { kind: "heading", componentId: heading };
}
