/**
 * The host's acceptance rules as pure functions (S2a; docs/repositioning/s2a/README.md, S0 section 9).
 *
 * judgeAction and judgeSettle hold the checks the governed host runs when an action arrives and when an outcome is
 * reported, in the host's order. They read only what the caller passes and return a code with structured detail:
 * - they own no authorization state;
 * - they write nothing, invoke no tool, execute nothing and create no commitment;
 * - they read no browser storage and no process-wide state.
 * The host (host.ts) calls them, keeps its own state, journal and log, and builds its existing reason strings from
 * the detail. A server authority calls the same functions with the state it reads in its own transaction (S2b).
 *
 * A favourable judgment is not authorization (N8, decision 144). "Accepted" means only that the rules found nothing to
 * refuse in the state the caller supplied. Whether that state is true is the caller's responsibility:
 * - the local host supplies its own state, as it always has;
 * - a server must supply its own verified, transactionally current records. These are the publication and its
 *   derived standing, the approval and its generation, the toolchain epoch, the credential and its scope, the session
 *   and the issued surface, and the commitments and duplicate operations. It must never supply a value a client sent,
 *   and never one read from a browser-local store or a runtime approval cache.
 * In particular `approval` below is the pins of an approval the caller has itself verified. These functions never see
 * an approval object, so the host's process-wide record of which approvals recheck issued (host.ts) cannot become an
 * input to them, let alone server authority.
 *
 * Structured detail names only what the definition declares or the caller issued: declared input and payload names,
 * declared limits, issued surface ids and keys, statuses. It never carries a value or a field name a client sent. The
 * host's reason strings, which do quote what the client sent (an unknown action name, unexpected keys, a mismatched
 * value), are built by the host from the detail and the event it holds.
 */
import type { BoundAction } from "./bindings";
import type { ActionEvent, Outcome } from "./host";
import { samePins, type Pins } from "./instantiate";
import type { CompositionDefinition, InputSpec } from "./schema";

// ---- Inputs --------------------------------------------------------------------------------------------------------

/** Why a carried value fails its declared input. */
export type InputIssueCode = "not-text" | "too-long" | "required" | "too-short" | "not-a-date" | "not-a-real-date" | "not-a-whole-number" | "out-of-range";

/** One carried value's issue: the declared input's name, the code and the declared limit it broke. Never the value. */
export type InputIssue =
  | { input: string; code: "not-text" | "required" | "not-a-date" | "not-a-real-date" | "not-a-whole-number" }
  | { input: string; code: "too-long"; maxLength: number }
  | { input: string; code: "too-short"; minLength: number }
  | { input: string; code: "out-of-range"; minimum?: number; maximum?: number };

/** A typed input value read the way its spec declares: the issue, or null when valid (the code-returning form of inputValueIssue). */
export function inputIssue(spec: InputSpec, value: unknown): InputIssue | null {
  const input = spec.name;
  if (typeof value !== "string") return { input, code: "not-text" };
  if (value.length > spec.maxLength) return { input, code: "too-long", maxLength: spec.maxLength };
  if (value.trim() === "") return spec.required ? { input, code: "required" } : null;
  if (spec.minLength !== undefined && value.trim().length < spec.minLength) return { input, code: "too-short", minLength: spec.minLength };
  if (spec.kind === "date") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!m) return { input, code: "not-a-date" };
    const d = new Date(`${value.trim()}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value.trim()) return { input, code: "not-a-real-date" };
  }
  if (spec.kind === "integer") {
    if (!/^\d+$/.test(value.trim())) return { input, code: "not-a-whole-number" };
    const n = Number(value.trim());
    if (n < (spec.minimum ?? -Infinity) || n > (spec.maximum ?? Infinity)) return { input, code: "out-of-range", ...(spec.minimum !== undefined ? { minimum: spec.minimum } : {}), ...(spec.maximum !== undefined ? { maximum: spec.maximum } : {}) };
  }
  return null;
}

// ---- Actions -------------------------------------------------------------------------------------------------------

/** The idempotency key of a consequential action: stable for a surface, an action and its component. */
export function idempotencyKey(surfaceId: string, action: string, componentId: string): string {
  return `${surfaceId}/${action}/${componentId}`;
}

/** The surface the caller issued and shows now, as data. */
export interface IssuedSurface {
  readonly surfaceId: string;
  readonly composition: string;
  /** The pins it was governed under when it was issued. */
  readonly pins: Pins;
  /** The actions it was issued with, each bound to its component. */
  readonly actions: readonly BoundAction[];
}

/** What the governed definition of the surface's composition declares. */
export type GovernedDefinition = Pick<CompositionDefinition, "id" | "version" | "actions" | "inputs">;

/** A commitment as the rules read it. */
export interface CommitmentFacts {
  readonly key: string;
  readonly composition: string;
  readonly action: string;
  readonly componentId: string;
  readonly status: Outcome;
}

/** Everything else judgeAction reads, supplied by the caller (see the N8 note above). */
export interface ActionState {
  /** The definition governed for the surface's composition. */
  readonly definition: GovernedDefinition;
  /** The commitment the surface accepted, while it is shown: a surface accepts one consequential action. */
  readonly open: CommitmentFacts | null;
  /** The composition's approval is withdrawn. */
  readonly withdrawn: boolean;
  /** The surface was shown before the composition's latest withdrawal; a restoration never makes it actionable again. */
  readonly shownBeforeWithdrawal: boolean;
  /** The pins of the approval the caller holds for the composition, verified by the caller; null when it holds none. */
  readonly approval: Pins | null;
  /** The pins the composition is governed under now: the current contract, profile, toolchain and A2UI version. */
  readonly governed: Pins;
  /** Every commitment the caller knows of, so that a second open one of the same action is refused. */
  readonly commitments: readonly CommitmentFacts[];
}

/** Why an action is refused. Declared names, issued ids and statuses only. */
export type ActionRefusal =
  | { code: "stale"; current: string | null }
  | { code: "duplicate"; reason: "accepted-here"; surfaceId: string; key: string; status: Outcome }
  | { code: "locked"; surfaceId: string; action: string; key: string; status: Outcome }
  | { code: "withdrawn"; reason: "withdrawn"; composition: string; version: number; surfaceId: string }
  | { code: "withdrawn"; reason: "shown-before-withdrawal"; surfaceId: string }
  | { code: "needs-recheck"; reason: "approval"; composition: string }
  | { code: "needs-recheck"; reason: "surface-pins"; composition: string; surfaceId: string }
  | { code: "needs-confirmation"; states: readonly string[] }
  | { code: "unauthorized" }
  | { code: "payload-mismatch"; reason: "unexpected-keys"; allowed: readonly string[] }
  | { code: "payload-mismatch"; reason: "payload-value"; key: string; expected: string | number | boolean }
  | { code: "invalid-input"; issues: readonly InputIssue[] }
  | { code: "duplicate"; reason: "earlier-open"; action: string; key: string; status: Outcome };

export type ActionJudgment =
  | {
      accepted: true;
      action: BoundAction;
      /** The carried values, trimmed: for this action only, never to be recorded (sensitive ones included). */
      values: Record<string, string>;
      /** The declared inputs whose values were read. */
      inputsRead: readonly string[];
      /** For a consequential action: the key its commitment takes. The caller decides whether it can record one. */
      commitment: { key: string } | null;
    }
  | { accepted: false; refusal: ActionRefusal; inputsRead: readonly string[] };

const refused = (refusal: ActionRefusal, inputsRead: readonly string[] = []): ActionJudgment => ({ accepted: false, refusal, inputsRead });

/**
 * Judge an action event against the surface the caller issued and the state it supplies, in the host's order:
 * stale, duplicate or locked, withdrawn, needs-recheck, needs-confirmation, unauthorized, payload-mismatch,
 * invalid-input, then (consequential only) an earlier open commitment of the same action. `state` may be null only
 * when no surface is issued.
 */
export function judgeAction(surface: IssuedSurface | null, state: ActionState | null, event: ActionEvent): ActionJudgment {
  if (!surface || event.surfaceId !== surface.surfaceId) return refused({ code: "stale", current: surface ? surface.surfaceId : null });
  if (!state) throw new Error("judgeAction: an issued surface needs its state");
  const { open, definition: c } = state;
  if (c.id !== surface.composition) throw new Error("judgeAction: the definition is not the surface's composition");
  if (open) {
    if (event.name === open.action && event.sourceComponentId === open.componentId) return refused({ code: "duplicate", reason: "accepted-here", surfaceId: surface.surfaceId, key: open.key, status: open.status });
    return refused({ code: "locked", surfaceId: surface.surfaceId, action: open.action, key: open.key, status: open.status });
  }
  if (state.withdrawn) return refused({ code: "withdrawn", reason: "withdrawn", composition: c.id, version: c.version, surfaceId: surface.surfaceId });
  if (state.shownBeforeWithdrawal) return refused({ code: "withdrawn", reason: "shown-before-withdrawal", surfaceId: surface.surfaceId });
  if (!state.approval || !samePins(state.approval, state.governed)) return refused({ code: "needs-recheck", reason: "approval", composition: c.id });
  // The surface itself must have been governed under the current approval's pins (R1A-REVIEW H1): a re-approval under
  // changed rules does not make a surface emitted under the old ones executable again.
  if (!samePins(state.approval, surface.pins)) return refused({ code: "needs-recheck", reason: "surface-pins", composition: c.id, surfaceId: surface.surfaceId });
  const bound = surface.actions.find((a) => a.name === event.name && a.componentId === event.sourceComponentId);
  const declared = c.actions.find((a) => a.name === event.name);
  if (!bound && declared?.consequential) return refused({ code: "needs-confirmation", states: [...declared.states] });
  if (!bound) return refused({ code: "unauthorized" });
  const context = event.context ?? {};
  const allowed = [...Object.keys(bound.payload), ...bound.carries];
  if (Object.keys(context).some((k) => !allowed.includes(k))) return refused({ code: "payload-mismatch", reason: "unexpected-keys", allowed });
  for (const [k, v] of Object.entries(bound.payload)) {
    if (context[k] !== v) return refused({ code: "payload-mismatch", reason: "payload-value", key: k, expected: v });
  }
  const values: Record<string, string> = {};
  const issues: InputIssue[] = [];
  for (const name of bound.carries) {
    const spec = c.inputs.find((i) => i.name === name)!;
    const issue = inputIssue(spec, context[name]);
    if (issue) issues.push(issue);
    else values[name] = String(context[name]).trim();
  }
  const inputsRead = [...bound.carries];
  if (issues.length > 0) return refused({ code: "invalid-input", issues }, inputsRead);
  if (!bound.consequential) return { accepted: true, action: bound, values, inputsRead, commitment: null };
  // An earlier commitment of the same action, still pending or unknown (on another surface, or re-attached after a
  // reload), is never followed by a second one: it must be settled by its key first (R3).
  const earlier = state.commitments.find((h) => h.composition === c.id && h.action === bound.name && (h.status === "pending" || h.status === "unknown"));
  if (earlier) return refused({ code: "duplicate", reason: "earlier-open", action: bound.name, key: earlier.key, status: earlier.status }, inputsRead);
  return { accepted: true, action: bound, values, inputsRead, commitment: { key: idempotencyKey(surface.surfaceId, bound.name, bound.componentId) } };
}

// ---- Outcomes ------------------------------------------------------------------------------------------------------

/** The outcomes a commitment may move to from each status (a final outcome never changes). */
export const OUTCOME_NEXT: Readonly<Record<Outcome, readonly Outcome[]>> = Object.freeze({
  pending: Object.freeze(["succeeded", "failed", "unknown"] as const),
  unknown: Object.freeze(["succeeded", "failed", "unknown"] as const),
  succeeded: Object.freeze(["succeeded"] as const),
  failed: Object.freeze(["failed"] as const),
});

/** The outcomes a report may name. */
const REPORTABLE: readonly unknown[] = ["succeeded", "failed", "unknown"];

export type SettleRefusal = { code: "unknown-key" } | { code: "invalid-outcome" } | { code: "conflict"; status: Outcome };

export type SettleJudgment = { ok: true; status: Outcome; changes: boolean } | { ok: false; refusal: SettleRefusal };

/**
 * Judge a reported outcome for a commitment, in the host's order: unknown key, invalid outcome, then a move a final
 * outcome does not allow. `commitment` is the one the caller found for the key, or null. The same outcome again is
 * accepted and changes nothing.
 */
export function judgeSettle(commitment: { readonly status: Outcome } | null, outcome: unknown): SettleJudgment {
  if (!commitment) return { ok: false, refusal: { code: "unknown-key" } };
  if (!REPORTABLE.includes(outcome)) return { ok: false, refusal: { code: "invalid-outcome" } };
  const next = outcome as Outcome;
  if (!OUTCOME_NEXT[commitment.status].includes(next)) return { ok: false, refusal: { code: "conflict", status: commitment.status } };
  return { ok: true, status: next, changes: commitment.status !== next };
}
