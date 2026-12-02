/**
 * Planning (S2a): what a planner reads and proposes, the declared behaviour of a scripted task, and the session's
 * independent validation of a planner's proposals. Moved from the experimental workspace's planner.ts, which keeps the
 * Planner interface and the scripted planner and re-exports these.
 *
 * A planner proposes; the session decides. A planner is never an authority. The session validates every proposal
 * against the contract and the catalog (validateSelection, validatePlan), and the governed host still decides what is
 * shown and accepted. A planner never approves, never decides eligibility, never accepts an action and never decides
 * completion (completeness.ts reads the trace).
 */
import type { AgentCatalog, CompositionReference } from "./catalog";
import { unmet, type Selection, type TaskContract, type Tone } from "./contract";

type Json = Record<string, any>;

/** The test conditions in force, by condition group id. */
export type Conditions = Record<string, string>;

/** An accepted action, as a planner reads it: the step it was on, values it may use (never a private one). */
export interface TaskEvent {
  step: string;
  action: string;
  values: Record<string, string>;
  payload: Record<string, string | number | boolean>;
}

/** What a synthetic tool did, as recorded in the trace. `output` is structured evidence, never a private value. */
export interface ToolRecord {
  name: string;
  input: Json;
  output?: Json;
  summary: string;
  ok: boolean;
}

/** A proposed next interaction. The session validates it and applies it through discovery and the host. */
export interface Plan {
  tool?: ToolRecord;
  /** The next screen to show, from data the tool returned. Its state is chosen by the pipeline, never here. */
  next?: { step: string; data: Json };
  say?: { text: string; tone?: Tone };
  refused?: (r: { stage: string; rule?: string }) => { text: string; tone?: Tone };
  /** A consequential action: the outcome the simulated tool reports for its commitment. */
  commit?: { outcome: "succeeded" | "failed" | "unknown" | "pending" };
  /** A business precondition did not hold (recorded; the task does not proceed past it). */
  precondition?: { id: string; text: string };
  /** The person cancelled the task before its commitment. */
  cancel?: { text: string };
}

/** What a task starts with at a step. Prerequisites made up for an entry midway are synthetic, and recorded so. */
export interface EntryPlan {
  data: Json;
  say: string;
  prerequisites?: ToolRecord[];
}

/** A task's deterministic behaviour: read only by the scripted planner. */
export interface ScriptedBehaviour {
  entry(step: string, memory: Json, today: Date): EntryPlan | null;
  respond(e: TaskEvent, memory: Json, conditions: Conditions, today: Date): Plan;
  outcome(memory: Json): { title: string; lines: string[] };
  retry(memory: Json): { step: string; data: Json } | null;
  resume(step: string, state: string, memory: Json): Json;
}

/** A declared task with its scripted behaviour. */
export type ScriptedTask = TaskContract & ScriptedBehaviour;

/** The default conditions of a task: the first option of each group. */
export const defaultConditions = (task: TaskContract): Conditions => Object.fromEntries(task.conditions.map((g) => [g.id, g.options[0]!.id]));

// ---- Validation of proposals (the session's side) ------------------------------------------------------------

/**
 * A planner's choice of version, checked independently: it must be in the agent catalog exactly as described, it
 * must meet the step by the same declaration check, a fixed step must get its named composition, and a pinned run
 * its pinned version. Returns why not, or null.
 */
export function validateSelection(task: TaskContract, step: string, catalog: AgentCatalog, s: Selection, pinned?: CompositionReference): string | null {
  if (!s.ok) return null;
  const req = task.steps[step];
  if (!req) return `the task declares no step “${step}”`;
  const d = catalog.compositions.find((x) => x.reference.composition === s.chosen.reference.composition && x.reference.version === s.chosen.reference.version && x.reference.definitionSha256 === s.chosen.reference.definitionSha256);
  if (!d) return `${s.chosen.reference.composition} v${s.chosen.reference.version} is not an exact version agents can use now`;
  const missing = unmet(d, req);
  if (missing.length) return `${d.reference.composition} v${d.reference.version} does not meet the step: ${missing.join("; ")}`;
  if (req.select === "fixed" && d.reference.composition !== req.composition) return `the step names ${req.composition}, not ${d.reference.composition}`;
  if (pinned && (pinned.composition !== d.reference.composition || pinned.version !== d.reference.version || pinned.definitionSha256 !== d.reference.definitionSha256)) return `the run was started on ${pinned.composition} v${pinned.version}; no other version is used in its place`;
  return null;
}

/** Keys anywhere in a structure (for the private-value check on proposed data). */
function keysOf(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) keysOf(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
    out.add(k);
    keysOf(x, out);
  }
  return out;
}

/**
 * A proposed next interaction, checked against the contract before anything is applied: a declared next step, a
 * declared tool, a commitment only for the accepted consequential action, a cancellation only from a declared cancel
 * action, and no private input's name in any data it proposes to show or record.
 */
export function validatePlan(task: TaskContract, e: TaskEvent, plan: Plan, accepted: { consequential: boolean }, privateNames: Set<string>): string | null {
  if (plan.next && !task.steps[plan.next.step]) return `it proposes an undeclared step “${plan.next.step}”`;
  if (plan.next && (typeof plan.next.data !== "object" || plan.next.data === null || Array.isArray(plan.next.data))) return "its next data is not an object";
  if (plan.tool && !task.tools.some((t) => t.name === plan.tool!.name)) return `it reports an undeclared tool “${plan.tool.name}”`;
  if (plan.commit && !(accepted.consequential && e.action === task.consequential.action)) return "it proposes an outcome for an action that is not the accepted consequential action";
  if (accepted.consequential && !plan.commit) return "an accepted consequential action needs a proposed outcome";
  if (plan.cancel && !task.recovery.cancel.includes(e.action)) return `“${e.action}” is not a declared way to cancel this task`;
  for (const k of keysOf([plan.next?.data, plan.tool?.input, plan.tool?.output])) if (privateNames.has(k)) return `it would show or record the private input “${k}”`;
  return null;
}
