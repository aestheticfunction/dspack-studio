/**
 * One arm of one stage (EVALUATION-PLAN.md): every repetition of the tasks, on one model, in order. A Worker session has
 * one model, so an arm is an invocation; a stage's arms share one directory, one ledger and one ceiling.
 *
 * Reused, not re-implemented: arms.ts's production build, pilot.ts's watched provider (the STOP file, three provider
 * failures in a row), the pilot's ledger, the hosted provider with the pilot Worker's prices and refusals (pricing.ts),
 * and evaluate.ts's directory lock and prior.
 *
 * builds.jsonl holds, in order: `started` before a build's first request, then `build` or `journey` with everything
 * measured, `invocation` and `stop`. A build that had spent anything when the run stopped or was killed is written as
 * `interrupted`: it counts as not valid and is never sent again. One that had spent nothing is run again.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runPipeline } from "@aestheticfunction/dspack-gen";
import { buildFlowPlanRequest, createCallRecorder, flowPlanDeterministic, reconcileFlowPlan, type CallRecorder, type ModelCallRecord } from "@dspack-studio/composer-core";
import type { GenerateRequest } from "@dspack-studio/composer-core/blocks";
import { boundNanos } from "../../../../apps/composer/worker/pilot/cost.mjs";
import { MODELS } from "../../../../apps/composer/worker/pilot/config.mjs";
import type { CellOutput } from "../arms";
import { toNanos } from "../cost";
import { lockRun, priorFromRecord, readLog } from "../evaluate";
import { versionResults, type GatedEvidence, type VersionResult } from "../gated";
import { codeIdentity } from "../identity";
import { RunHalted } from "../integrity";
import { createPacer, LockLost, PacingCapReached, RunStop } from "../pacing";
import { openPilotLedger, readPilotLedger, type UnsettledUsd } from "../pilot/ledger";
import { createMonitor, PilotStop } from "../pilot/monitor";
import { build, watched } from "../pilot/pilot";
import { createMeter, type Provider } from "../providers/types";
import { loadReference, type LoadedReference } from "../references";
import type { RunRecord } from "../types";
import { ARMS, BACKOFF_MS, goalOf, maxRequests, REPETITIONS, SPACING_MS, STAGES, TASKS, TOTAL_CEILING_USD, type ArmId, type StageId, type Task, type TaskId } from "./plan";
import { pilotProvider, SessionRefused } from "./pricing";

/** A request a killed process left unsettled counts at the bound it was reserved at, and one with no readable price at the most any can be. */
const UNSETTLED: UnsettledUsd = { unsettled: 0, unpriced: Math.max(...Object.entries(MODELS).map(([id, m]) => 2 * boundNanos(id, m.contextTokens))) / 1e9 };

export const stageDir = (root: string, stage: StageId): string => join(root, `stage-${stage}`);
const BUILDS = "builds.jsonl";
const LEDGER = "requests.jsonl";

export interface FlowStep {
  title: string;
  goal: string;
  intent: string;
}
interface Unit {
  build: string;
  arm: ArmId;
  repetition: number;
  task: TaskId;
  step?: number;
}
/** What a build came to: the pipeline's own outcomes, `declined`, `planning-failure`, `interrupted` (cut off after it had spent), or `not-reached` (a refinement of nothing). */
export interface BuildLine extends Unit {
  kind: "build";
  at: string;
  synthetic: boolean;
  outcome: string;
  /** Passed the gates and was emitted to both A2UI versions with every check passing (the plan's level 3). */
  valid: boolean;
  /** Why it was cut off. */
  stop?: string;
  missingCapability?: string;
  /** The planner's answer, as it gave it. */
  planned?: unknown;
  attempts: GatedEvidence["attempts"];
  emission?: GatedEvidence["emission"];
  /** The accepted surface emitted again as 1.0 messages, checked as instances of 1.0's catalog: the pipeline's own emission is 0.9.1's. */
  emission10?: VersionResult;
  /** What the ledger committed for it: reported usage where proven, the bound where not. */
  usd: number;
  record: Pick<RunRecord, "calls"> & Partial<RunRecord>;
}
export interface JourneyLine extends Unit {
  kind: "journey";
  at: string;
  synthetic: boolean;
  flow: { source: "model" | "deterministic-fallback"; name: string; steps: FlowStep[]; answer?: unknown; error?: string };
  calls: ModelCallRecord[];
  usd: number;
}
export type EvidenceLine =
  | { kind: "invocation"; at: string; arm: ArmId; model: string; synthetic: boolean; ceilingUsd: number; authorization?: string; code: unknown }
  | ({ kind: "started"; at: string; nanos: number } & Partial<Unit> & { build: string })
  | BuildLine
  | JourneyLine
  | { kind: "stop"; at: string; arm: ArmId; build?: string; reason: string; message: string };

export interface Manifest {
  stage: StageId;
  reference: string;
  repetitions: number;
  synthetic: boolean;
  tasks: readonly Task[];
  servedModels: Partial<Record<ArmId, string>>;
}

export interface ArmOptions {
  stage: StageId;
  arm: ArmId;
  /** Both stages' directory; each stage has its own under it. */
  root: string;
  repetitions?: number;
  baseUrl: string;
  fetchImpl: typeof fetch;
  /** Answers are a stub's: every line says so, and the directory can never hold a paid run. */
  synthetic: boolean;
  /** Lower than the stage's ceiling, never higher. */
  capUsd?: number;
  /** Where the owner's authorization is recorded (paid runs). */
  authorization?: string;
  spacingMs?: number;
  sleep?: (ms: number) => Promise<void>;
  log?: (line: string) => void;
  /** For tests: the stage's reference, loaded once. */
  reference?: LoadedReference;
}
export interface ArmResult {
  ran: string[];
  stopped?: { reason: string; message: string };
  /** Committed by the whole stage, every arm and invocation. */
  usd: number;
  requests: number;
}

export function readEvidence(dir: string): EvidenceLine[] {
  const file = join(dir, BUILDS);
  return existsSync(file) ? readLog<EvidenceLine>(file).records : [];
}
export const readManifest = (dir: string): Manifest | undefined => (existsSync(join(dir, "manifest.json")) ? (JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as Manifest) : undefined);

/** The accepted surface in A2UI 1.0's own form, through the same emitter and gates. */
async function emittedAs10(record: RunRecord, reference: LoadedReference): Promise<VersionResult | undefined> {
  const surface = record.surface;
  const { report } = await runPipeline({
    contract: reference.contract as never,
    intent: (surface as { intent: string }).intent,
    prompt: "",
    adapter: { id: "accepted-surface", generate: async () => ({ json: surface, raw: JSON.stringify(surface), model: "none" }) },
    maxRepairs: 0,
    emitProfile: reference.profile,
    a2uiMessageVersion: "1.0",
  });
  return versionResults(report).find((v) => v.version === "1.0");
}

/** Keeps what a build's calls were and what its planner answered, so that a build cut off still has them. */
interface Seen {
  calls: ModelCallRecord[];
  planned?: unknown;
}
function witnessed(provider: Provider, seen: Seen): Provider {
  const both = (recorder: CallRecorder): CallRecorder => ({
    calls: recorder.calls,
    record(call) {
      recorder.record(call);
      seen.calls.push({ ...call });
    },
  });
  return {
    ...provider,
    async plan(request, opts) {
      seen.planned = await provider.plan(request, { ...opts, recorder: both(opts.recorder) });
      return seen.planned;
    },
    surfaceAdapter: (opts) => provider.surfaceAdapter({ ...opts, recorder: both(opts.recorder) }),
  };
}

const reasonOf = (error: RunStop): string => {
  if (error instanceof SessionRefused) return error.code;
  if (error instanceof PilotStop) return error.reason;
  if (error instanceof RunHalted) return error.condition;
  if (error instanceof PacingCapReached) return "ceiling";
  return error.name;
};

export async function runArm(options: ArmOptions): Promise<ArmResult> {
  const { stage, arm, synthetic } = options;
  const scope = STAGES[stage];
  const repetitions = options.repetitions ?? REPETITIONS;
  if (!scope.arms.includes(arm)) throw new Error(`stage ${stage} runs ${scope.arms.join(", ")}, not ${arm}`);
  if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > REPETITIONS) throw new Error(`repetitions are 1 to ${REPETITIONS}`);
  const capUsd = options.capUsd ?? scope.ceilingUsd;
  if (!(capUsd > 0) || toNanos(capUsd) > toNanos(scope.ceilingUsd)) throw new Error(`stage ${stage}'s ceiling is ${scope.ceilingUsd} USD; ${capUsd} was given`);
  const dir = stageDir(options.root, stage);
  mkdirSync(dir, { recursive: true });
  const lock = lockRun(dir);
  try {
    return await runLocked({ ...options, repetitions }, dir, capUsd, () => lock.held(), lock.file);
  } finally {
    lock.release();
  }

  async function runLocked(o: ArmOptions & { repetitions: number }, dir: string, capUsd: number, held: () => boolean, lockFile: string): Promise<ArmResult> {
    const log = o.log ?? ((line: string) => console.log(line));
    const now = () => new Date().toISOString();
    const manifestFile = join(dir, "manifest.json");
    const asked: Manifest = { stage, reference: scope.reference, repetitions: o.repetitions, synthetic, tasks: TASKS, servedModels: {} };
    const manifest = readManifest(dir) ?? asked;
    for (const key of ["stage", "reference", "repetitions", "synthetic", "tasks"] as const) {
      if (JSON.stringify(manifest[key]) !== JSON.stringify(asked[key])) throw new Error(`${dir} holds a run with other ${key} (${JSON.stringify(manifest[key]).slice(0, 80)}): the plan does not change after its first call, so this needs a directory of its own`);
    }
    const save = () => writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    save();
    const { records: lines, complete } = readLog<EvidenceLine>(join(dir, BUILDS));
    // A last line a killed process cut off is dropped: its build is still open, and is settled below from the ledger.
    if (!complete) writeFileSync(join(dir, BUILDS), lines.map((l) => `${JSON.stringify(l)}\n`).join(""));
    const write = (line: EvidenceLine) => {
      appendFileSync(join(dir, BUILDS), `${JSON.stringify(line)}\n`);
      lines.push(line);
    };

    const other = readPilotLedger(join(stageDir(o.root, stage === "a" ? "b" : "a"), LEDGER), UNSETTLED).nanos / 1e9;
    const ledger = openPilotLedger(join(dir, LEDGER), { cap: maxRequests(stage, o.repetitions), capUsd: Math.min(capUsd, TOTAL_CEILING_USD - other) }, `${arm}-${now()}`, UNSETTLED);
    const nanos = () => ledger.nanos!;
    // Sent only while this invocation still holds the directory, checked once its line is on the disk (evaluate.ts).
    const record = ledger.record.bind(ledger);
    ledger.record = (usd) => {
      record(usd);
      if (!held()) throw new LockLost(lockFile);
    };

    const reference = o.reference ?? (await loadReference(scope.reference));
    const goals = new Map<TaskId, string>();
    for (const task of TASKS) goals.set(task.id, await goalOf(task));

    const written = (build: string) => lines.some((l) => (l.kind === "build" || l.kind === "journey") && l.build === build);
    const interrupted = (unit: Unit, usd: number, stop: string, seen: Seen = { calls: [] }): void =>
      write({ kind: "build", ...unit, at: now(), synthetic, outcome: "interrupted", valid: false, stop, attempts: [], ...(seen.planned !== undefined ? { planned: seen.planned } : {}), usd, record: { calls: seen.calls } });
    const journey = (unit: Unit, flow: JourneyLine["flow"], usd: number, calls: ModelCallRecord[] = []): JourneyLine => {
      const line: JourneyLine = { kind: "journey", ...unit, at: now(), synthetic, flow, calls, usd };
      write(line);
      return line;
    };
    /** What the app does when nobody can use the model's plan of a journey: the deterministic outline. */
    const outline = (error: string): JourneyLine["flow"] => {
      const flow = flowPlanDeterministic(goals.get("J1")!, reference.contract);
      return { source: "deterministic-fallback", name: flow.name, steps: flow.steps, error };
    };
    // What a killed process left open, in any arm: it spent whatever the ledger has gained since it began.
    const open = lines.filter((l): l is Extract<EvidenceLine, { kind: "started" }> => l.kind === "started").at(-1);
    if (open && !written(open.build) && nanos() > open.nanos) {
      const [unit, usd] = [unitOf(open.build), (nanos() - open.nanos) / 1e9];
      if (unit.task === "J1" && unit.step === undefined) journey(unit, outline("the run was killed while the journey was planned"), usd);
      else interrupted(unit, usd, "killed");
    }

    const units = plannedUnits(arm, o.repetitions);
    const finished = () => units.every((u) => written(u.build) && (u.task !== "J1" || stepsOf(lines, u.build).every((_, i) => written(`${u.build}.${i + 1}`))));
    const ran: string[] = [];
    const result = (stopped?: ArmResult["stopped"]): ArmResult => ({ ran, ...(stopped ? { stopped } : {}), usd: nanos() / 1e9, requests: ledger.sent });
    if (finished()) {
      log(`${arm} on stage ${stage} has every build on record: nothing is sent.`);
      return result();
    }
    write({ kind: "invocation", at: now(), arm, model: ARMS[arm].model, synthetic, ceilingUsd: ledger.capUsd!, ...(o.authorization ? { authorization: o.authorization } : {}), code: codeIdentity() });

    const pacer = createPacer({ maxRequests: Number.MAX_SAFE_INTEGER, spacingMs: o.spacingMs ?? SPACING_MS, backoffMs: BACKOFF_MS, ...(o.sleep ? { sleep: o.sleep } : {}) });
    pacer.ledger = ledger;
    pacer.served = {
      get id() {
        return manifest.servedModels[arm];
      },
      record(id) {
        manifest.servedModels[arm] = id;
        save();
      },
    };
    const provider = pilotProvider({ baseUrl: o.baseUrl, model: ARMS[arm].model, pacer, fetchImpl: o.fetchImpl });
    const monitor = createMonitor();
    const stopFile = join(dir, "STOP");
    let current: string | undefined;

    /** Runs one build unless it is on the record, and records what it came to, cut off included. */
    async function one(unit: Unit, goal: string, how: { intent?: string; task?: Extract<Task, { kind: "refinement" }> } = {}): Promise<void> {
      if (written(unit.build)) return;
      current = unit.build;
      const prior = how.task ? priorOf(unit, how.task) : undefined;
      if (how.task && !prior) {
        write({ kind: "build", ...unit, at: now(), synthetic, outcome: "not-reached", valid: false, attempts: [], usd: 0, record: { calls: [] } });
        return;
      }
      const before = nanos();
      write({ kind: "started", ...unit, at: now(), nanos: before });
      const seen: Seen = { calls: [] };
      let built: CellOutput;
      try {
        built = await build(watched(witnessed(provider, seen), monitor, how.intent !== undefined ? { intent: how.intent } : {}, stopFile), reference, unit.build, goal, how.task ? { condition: how.task.condition, instruction: how.task.message, prior } : { declines: true });
      } catch (error) {
        if (error instanceof RunStop && nanos() > before) interrupted(unit, (nanos() - before) / 1e9, reasonOf(error), seen);
        throw error;
      }
      const { record, gated } = built;
      const emission10 = record.passed ? await emittedAs10(record, reference) : undefined;
      const valid = record.passed && gated!.emission!.versions.every((v) => v.passed) && emission10?.passed === true;
      write({
        kind: "build",
        ...unit,
        at: now(),
        synthetic,
        outcome: record.outcome ?? "",
        valid,
        ...(record.plan?.missingCapability ? { missingCapability: record.plan.missingCapability } : {}),
        ...(seen.planned !== undefined ? { planned: seen.planned } : {}),
        attempts: gated?.attempts ?? [],
        ...(gated?.emission ? { emission: gated.emission } : {}),
        ...(emission10 ? { emission10 } : {}),
        usd: (nanos() - before) / 1e9,
        record,
      });
      ran.push(unit.build);
      log(`${unit.build}: ${record.outcome}${record.attempts > 1 ? ` after ${record.attempts} attempts` : ""}; stage total ${(nanos() / 1e9).toFixed(4)} USD over ${ledger.sent} requests`);
    }

    function priorOf(unit: Unit, task: Extract<Task, { kind: "refinement" }>) {
      const of = lines.find((l): l is BuildLine => l.kind === "build" && l.build === `${arm}/${unit.repetition}/${task.of}`);
      return of?.valid ? priorFromRecord(of.record as RunRecord, goals.get(task.of)!) : undefined;
    }

    /** The journey's plan, once; a resume keeps the steps it has. */
    async function journeyOf(unit: Unit, goal: string): Promise<JourneyLine> {
      const known = lines.find((l): l is JourneyLine => l.kind === "journey" && l.build === unit.build);
      if (known) return known;
      current = unit.build;
      const before = nanos();
      write({ kind: "started", ...unit, at: now(), nanos: before });
      const recorder = createCallRecorder();
      try {
        const answer = await watched(provider, monitor, {}, stopFile).plan(buildFlowPlanRequest(goal, reference.contract) as GenerateRequest, { recorder, meter: createMeter() });
        const flow = reconcileFlowPlan(answer, reference.contract, goal);
        // An answer with fewer than two usable steps comes back as the same outline, and says so.
        return journey(unit, { source: flow.source === "model" ? "model" : "deterministic-fallback", name: flow.name, steps: flow.steps, answer }, (nanos() - before) / 1e9, [...recorder.calls]);
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        const settled = !(error instanceof RunStop) || nanos() > before ? journey(unit, outline(why), (nanos() - before) / 1e9, [...recorder.calls]) : undefined;
        if (error instanceof RunStop) throw error;
        return settled!;
      }
    }

    try {
      for (const unit of units) {
        const task = TASKS.find((t) => t.id === unit.task)!;
        const goal = goals.get(task.id)!;
        if (task.kind === "screen") await one(unit, goal);
        // A refinement's cell keeps the goal it builds on; its message is the instruction.
        else if (task.kind === "refinement") await one(unit, goals.get(task.of)!, { task });
        else {
          const { flow } = await journeyOf(unit, goal);
          for (const [i, step] of flow.steps.entries()) await one({ ...unit, build: `${unit.build}.${i + 1}`, step: i + 1 }, step.goal.trim() || step.title, { intent: step.intent });
        }
        if (nanos() > toNanos(ledger.capUsd!)) throw new PacingCapReached(ledger.capUsd!, "usd");
      }
    } catch (error) {
      if (!(error instanceof RunStop)) throw error;
      const reason = reasonOf(error);
      const message = reason === "ceiling" ? `the ceiling of ${ledger.capUsd!.toFixed(2)} USD cannot cover the bound of the next request; the stage is reported incomplete` : error.message;
      write({ kind: "stop", at: now(), arm, ...(current ? { build: current } : {}), reason, message });
      log(`STOPPED in ${current ?? arm} (${reason}): ${message}`);
      return result({ reason, message });
    }
    return result();
  }
}

/** Every unit of an arm, in order; a journey's steps are known once it is planned. */
export const plannedUnits = (arm: ArmId, repetitions: number): Unit[] =>
  Array.from({ length: repetitions }, (_, i) => TASKS.map((t) => ({ build: `${arm}/${i + 1}/${t.id}`, arm, repetition: i + 1, task: t.id }))).flat();

export const stepsOf = (lines: readonly EvidenceLine[], journey: string): FlowStep[] => lines.find((l): l is JourneyLine => l.kind === "journey" && l.build === journey)?.flow.steps ?? [];

/** `H1/2/J1.3`, read back. */
function unitOf(build: string): Unit {
  const [arm, repetition, rest] = build.split("/") as [ArmId, string, string];
  const [task, step] = rest.split(".") as [TaskId, string | undefined];
  return { build, arm, repetition: Number(repetition), task, ...(step ? { step: Number(step) } : {}) };
}
