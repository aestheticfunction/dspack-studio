/**
 * The hosted model benchmark's fixed scope (EVALUATION-PLAN.md, sections 2, 3 and 8). Every list is closed: the runner
 * takes a stage, an arm and at most five repetitions, and no prompt, model, reference or higher ceiling.
 *
 * Models, prices and ceilings are the pilot Worker's own (apps/composer/worker/pilot/config.mjs), read and never copied.
 */
import { BASELINE, CALLS_PER_MINUTE, MODELS, PURPOSES } from "../../../../apps/composer/worker/pilot/config.mjs";
import { loadCorpus } from "../pilot/runs";
import type { Condition } from "../types";

export type ArmId = "H0" | "H1" | "H2";
export type StageId = "a" | "b";

const arm = (model: keyof typeof MODELS) => Object.freeze({ model: model as string, label: MODELS[model]!.label });
/** The hosted arms. H0 is the baseline every other arm is held against. */
export const ARMS: Readonly<Record<ArmId, { model: string; label: string }>> = Object.freeze({
  H0: arm(BASELINE),
  H1: arm("anthropic/claude-haiku-5.5"),
  H2: arm("anthropic/claude-sonnet-5.6"),
});

const dollars = (nanos: number) => nanos / 1e9;
export interface Stage {
  reference: "astryx" | "shadcn-v3";
  arms: readonly ArmId[];
  ceilingUsd: number;
  /** The plan's own estimate, from the baseline's measured volumes (section 8). */
  estimateUsd: number;
}
export const STAGES: Readonly<Record<StageId, Stage>> = Object.freeze({
  a: Object.freeze({ reference: "astryx", arms: Object.freeze(["H0", "H1", "H2"] as const), ceilingUsd: dollars(PURPOSES["benchmark-a"].total), estimateUsd: 8.16 }),
  b: Object.freeze({ reference: "shadcn-v3", arms: Object.freeze(["H0", "H1"] as const), ceilingUsd: dollars(PURPOSES["benchmark-b"].total), estimateUsd: 6.83 }),
});
/** What both stages may commit together (D-5). */
export const TOTAL_CEILING_USD = 19;

/** The plan's repetitions, and the most this mode runs. */
export const REPETITIONS = 5;
/** One request can make two provider calls (the Worker's parse retry), so this keeps under the Worker's own rate. */
export const SPACING_MS = Math.ceil((2 * 60_000) / CALLS_PER_MINUTE / 1000) * 1000;
/** The Worker's own rate limit refuses before any call and passes by itself: the only refusal that is tried again. */
export const BACKOFF_MS: readonly number[] = Object.freeze([15_000, 30_000, 60_000]);

export type TaskId = "S1" | "S2" | "S3" | "S4" | "S5" | "R1" | "R2" | "R3" | "J1";
export type Task =
  | { id: TaskId; kind: "screen"; corpusN: number; expected: "solved" | "partial" | "gap" }
  | { id: TaskId; kind: "refinement"; of: TaskId; condition: Condition; message: string }
  | { id: TaskId; kind: "journey"; corpusN: number };

/** One repetition, in the order it is sent. The three messages are fixed before the first run and kept in its manifest. */
export const TASKS: readonly Task[] = Object.freeze([
  { id: "S1", kind: "screen", corpusN: 3, expected: "solved" },
  { id: "S2", kind: "screen", corpusN: 7, expected: "solved" },
  { id: "S3", kind: "screen", corpusN: 8, expected: "solved" },
  { id: "S4", kind: "screen", corpusN: 10, expected: "partial" },
  { id: "S5", kind: "screen", corpusN: 9, expected: "gap" },
  { id: "R1", kind: "refinement", of: "S1", condition: "refine-content", message: "Make the primary action the most prominent element on the screen, and keep everything else as it is." },
  { id: "R2", kind: "refinement", of: "S2", condition: "refine-add", message: "Add a column for the due date to the line items, and keep everything else as it is." },
  { id: "R3", kind: "refinement", of: "S3", condition: "refine-remove", message: "Remove the note about not retrying the operation, and keep everything else as it is." },
  { id: "J1", kind: "journey", corpusN: 5 },
] as const);

/** The journey's steps as the plan counts them: five in both of November's runs. The model may plan another number. */
export const EXPECTED_STEPS = 5;
export const BUILDS_PER_REPETITION = TASKS.length - 1 + EXPECTED_STEPS;

/** The most requests a stage can send: planning and three generations a build, eight steps a journey (the flow planner's most). */
export const maxRequests = (stage: StageId, repetitions: number): number => STAGES[stage].arms.length * repetitions * (5 * 4 + 3 * 3 + 1 + 8 * 4);

export const isStage = (id: unknown): id is StageId => id === "a" || id === "b";
export const isArm = (id: unknown): id is ArmId => id === "H0" || id === "H1" || id === "H2";

/** The corpus prompt a task sends, as committed. */
export async function goalOf(task: Task): Promise<string> {
  if (task.kind === "refinement") return task.message;
  const prompt = (await loadCorpus()).find((p) => p.n === task.corpusN);
  if (!prompt) throw new Error(`corpus prompt ${task.corpusN} is missing from acceptance/gateway-corpus/corpus.mjs`);
  return prompt.body;
}
