/**
 * The records of a task run (S2a): the trace a session keeps, as structured, redacted data. Moved from the
 * experimental workspace's session.ts, which re-exports them. Completeness (completeness.ts) is judged from these
 * records alone.
 */
import type { ActionEvent, Outcome } from "../compositions/host";
import type { CompositionReference, EligibilityReason } from "./catalog";
import type { Candidate, Tone } from "./contract";

type Json = Record<string, any>;

export type Verdict = "matches" | "does-not-match" | "none-declared" | "refused" | "not-evaluated";

export interface TransitionEvaluation {
  verdict: Verdict;
  /** The action whose intent is compared, and where it was pressed. */
  action: string;
  from: { composition: string; state: string };
  intended: string[];
  observed: { composition: string; state: string } | null;
  text: string;
}

/**
 * The records of a run, in order. The shapes are those of composer.playground-trace/1; fields added since are
 * optional (additive), so an earlier reader still reads them.
 */
export type SessionRecord = { n: number } & (
  | { kind: "request"; text: string; remainder?: string }
  | { kind: "agent"; text: string; tone?: Tone }
  | {
      kind: "discovered";
      step: string;
      title: string;
      chosen: CompositionReference | null;
      why: string[];
      refused?: string;
      considered: number;
      generation: number;
      /** Designer diagnostics only: versions discovery excluded, and why. Never given to the agent. */
      excluded: Array<{ reference: CompositionReference; reasons: EligibilityReason[] }>;
      /** (v2) How the step selects: a named composition, or by declared capability; each eligible candidate, and why it met the step or not. */
      mode?: "fixed" | "capability";
      candidates?: Candidate[];
    }
  | { kind: "surface"; reference: CompositionReference; title: string; state: string; stateTitle: string; surfaceId: string; cause: "start" | "transition" | "preview" | "retry"; transition?: TransitionEvaluation; components: number; shownWhen: string; messages: Json[]; step?: string; cleared?: boolean }
  | { kind: "refused-surface"; reference: CompositionReference; title: string; stage: string; reason: string; plain: string; transition?: TransitionEvaluation; rule?: string }
  | { kind: "action"; reference: CompositionReference; label: string | null; event: ActionEvent; accepted: boolean; code?: string; reason?: string; fields?: Record<string, string>; consequential: boolean; key?: string; summary?: string; diagnostic?: boolean }
  | { kind: "tool"; tool: string; input: Json; summary: string; ok: boolean; output?: Json; synthetic?: boolean }
  | { kind: "commitment"; key: string; action: string; reference: CompositionReference; status: Outcome; note: string; refused?: { code: string; reason: string }; diagnostic?: boolean }
  | { kind: "authorization"; reference: CompositionReference; title: string; text: string; reasons?: EligibilityReason[] }
  /** (v2) Task-level events: a precondition that did not hold, a cancellation, a planner proposal the session refused. */
  | { kind: "task"; event: "precondition" | "cancelled" | "proposal-refused"; text: string; id?: string }
);

/** The trace's version. v2 is v1 plus the "task" record kind and optional fields; no v1 field changed meaning. */
export const TRACE_SCHEMA = "composer.playground-trace/2";
