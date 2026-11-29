/**
 * The Playground's deterministic simulated agent (experimental, local and synthetic): the declared tasks, and the
 * scripted planner that runs them.
 *
 * - task-contract.ts: what a task must accomplish (contracts, validation, matching, declaration-based selection);
 * - planner.ts: the planner interface, the scripted planner, and the session's validation of its proposals;
 * - task-hotel.ts, task-estimate.ts: the two reference tasks, with their fixtures and scripted behaviour;
 * - completeness.ts: whether a run accomplished its task, from its trace.
 *
 * It is not a model and interprets no free language: a request starts a task only if it begins with one of the task's
 * declared phrases (decision J1).
 */
import { matchGoal as match, stepFor, validateContract, type GoalMatch } from "./task-contract";
import type { ScriptedTask } from "./planner";
import { HOTEL_TASK } from "./task-hotel";
import { ESTIMATE_TASK } from "./task-estimate";

export * from "./task-contract";
export * from "./planner";
export { HOTEL_TASK, FIXTURES, searchHotels, reserveOutcome, withSelection, unacceptable, defaultQuery, type Hotel, type Query } from "./task-hotel";
export { ESTIMATE_TASK, ESTIMATES, EXISTING_PROJECTS, defaultProject, type Estimate } from "./task-estimate";

/** Every declared task, in the order a designer meets them. */
export const TASKS: ScriptedTask[] = [HOTEL_TASK, ESTIMATE_TASK];

/** A request, matched against the declared tasks only. */
export const matchGoal = (text: string, tasks: ScriptedTask[] = TASKS): GoalMatch<ScriptedTask> => match(text, tasks);

/** The task that uses a composition, if any. */
export const taskFor = (composition: string, tasks: ScriptedTask[] = TASKS) => tasks.find((t) => stepFor(t, composition) !== null) ?? null;

/** Every declared task's contract issues (empty when all are valid). */
export const contractIssues = (tasks: ScriptedTask[] = TASKS) => tasks.flatMap((t) => validateContract(t, tasks).map((i) => `${t.id}: ${i}`));
