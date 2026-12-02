/**
 * The planner interface (experimental, local and synthetic).
 *
 * A planner proposes; the session decides. A planner is given only what an agent may have: the task contract, the
 * agent catalog (eligible exact versions, never excluded ones or their reasons) and the task's own memory, which
 * never holds a private value. It can:
 * - say what a step requires (from the contract);
 * - consider the eligible candidates for a step and explain why each meets it or not;
 * - propose an exact approved version for a step, or refuse when none fits;
 * - propose the next interaction after an accepted action: a synthetic tool's answer, the next screen's data, what
 *   the agent says, a commitment's outcome, a cancellation.
 *
 * It is never an authority. The session validates every proposal against the contract and the catalog
 * (validateSelection, validatePlan; in composer-core since S2a, with the types a planner reads and proposes, and
 * re-exported here), and the governed host still decides what is shown and accepted. A planner never
 * approves, never decides eligibility, never accepts an action and never decides completion (completeness.ts reads
 * the trace).
 *
 * The scripted planner is the one implementation here: it reads each task's deterministic behaviour. A model-backed
 * planner, later, would implement the same interface and be validated the same way.
 */
import type { AgentCatalog, CompositionReference } from "./discovery";
import { selectFor, type EntryPlan, type Conditions, type Plan, type ScriptedTask, type Selection, type StepRequirement, type TaskContract, type TaskEvent } from "@dspack-studio/composer-core/tasks";

type Json = Record<string, any>;

export { defaultConditions, validatePlan, validateSelection, type Conditions, type EntryPlan, type Plan, type ScriptedBehaviour, type ScriptedTask, type TaskEvent, type ToolRecord } from "@dspack-studio/composer-core/tasks";

export interface Planner {
  readonly kind: string;
  requirements(task: TaskContract, step: string): StepRequirement;
  select(task: TaskContract, step: string, catalog: AgentCatalog, pinned?: CompositionReference): Selection;
  entry(task: ScriptedTask, step: string, memory: Json, today: Date): EntryPlan | null;
  respond(task: ScriptedTask, e: TaskEvent, memory: Json, conditions: Conditions, today: Date): Plan;
  outcome(task: ScriptedTask, memory: Json): { title: string; lines: string[] };
  retry(task: ScriptedTask, memory: Json): { step: string; data: Json } | null;
  resume(task: ScriptedTask, step: string, state: string, memory: Json): Json;
}

/** The deterministic, scripted planner: the task's declared behaviour, and declaration-matching selection. */
export const scriptedPlanner: Planner = {
  kind: "scripted",
  requirements: (task, step) => task.steps[step]!,
  select: (task, step, catalog, pinned) => selectFor(catalog, task.steps[step]!, task.steps[step]!.title, pinned),
  entry: (task, step, memory, today) => task.entry(step, memory, today),
  respond: (task, e, memory, conditions, today) => task.respond(e, memory, conditions, today),
  outcome: (task, memory) => task.outcome(memory),
  retry: (task, memory) => task.retry(memory),
  resume: (task, step, state, memory) => task.resume(step, state, memory),
};
