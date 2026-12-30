/**
 * The hosted model benchmark's command line (docs/repositioning/d1-publication/a7-model-access-assessment/EVALUATION-PLAN.md).
 *
 *   benchmark --stage a|b [--arm H0]          prints what would run, with counts and cost bounds; sends nothing
 *   benchmark --stage a|b --stub [--arm H0]   the whole stage against a synthetic Worker in this process; free
 *   benchmark --stage a|b --summary           the summary again, from the evidence
 *   benchmark --stage a|b --sheet             the blinded usefulness sheet of a finished stage, made once (usefulness.ts)
 *   benchmark --stage a|b --ratings FILE      keeps the sheet's finished ratings, once, and then makes the summary
 *   benchmark --stage a|b --arm H0 --paid --authorization FILE
 *
 * A paid run needs all of: --paid; the owner's authorization, a JSON file { "stage", "ceilingUsd", "record" } that names
 * the stage, a ceiling no higher than the stage's, and where the owner gave it; the pilot's own host; and the operator's
 * Access token in PILOT_ACCESS_TOKEN, which is sent as cf-access-token and never written or printed. One arm at a time:
 * a session on the pilot Worker has one model, and the operator opens one for each.
 *
 * --sheet and --ratings read live/runs/benchmark, or --out DIR.
 *
 * Also: --repetitions 1 to 5 (default 5, the plan's), --out DIR (default live/runs/benchmark, live/runs/benchmark-stub),
 * and a file named STOP in the stage's directory, which stops the run before its next request. A stopped run is resumed
 * by the same command. Exit: 0 done, 1 an error, 2 refused before anything that can spend was sent, 3 stopped.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runPipeline } from "@aestheticfunction/dspack-gen";
import { buildFlowPlanRequest, buildPlanRequest, flowPlanDeterministic, planDeterministic, refinementConversation } from "@dspack-studio/composer-core";
import type { GenerateRequest } from "@dspack-studio/composer-core/blocks";
import { PILOT_HOST } from "../../../../apps/composer/worker/pilot/config.mjs";
import { exampleFor } from "../arms";
import type { Priced } from "../cost";
import { loadReference, type LoadedReference } from "../references";
import { ARMS, BUILDS_PER_REPETITION, EXPECTED_STEPS, goalOf, isArm, isStage, REPETITIONS, SPACING_MS, STAGES, TASKS, TOTAL_CEILING_USD, type ArmId, type StageId } from "./plan";
import { pilotPricing } from "./pricing";
import { readEvidence, readManifest, runArm, stageDir } from "./run";
import { stubWorker } from "./stub";
import { forRecord, INCOMPLETE, renderSummary, summarize, SYNTHETIC } from "./summary";
import { acceptRatings, ratedBuilds, writeSheet } from "./usefulness";

export const PILOT_BASE = `https://${PILOT_HOST}`;
const RUNS = fileURLToPath(new URL("../runs/", import.meta.url));

export interface ParsedArgs {
  stage: StageId;
  mode: "plan" | "stub" | "summary" | "sheet" | "ratings" | "paid";
  arm?: ArmId;
  repetitions: number;
  out?: string;
  base: string;
  authorization?: string;
  ratings?: string;
}

export function parseArgs(argv: readonly string[]): ParsedArgs {
  const args = argv.filter((a) => a !== "--");
  const values = new Map<string, string>();
  const modes: ParsedArgs["mode"][] = [];
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]!;
    if (["--stub", "--paid", "--summary", "--sheet"].includes(flag)) modes.push(flag.slice(2) as ParsedArgs["mode"]);
    else if (["--stage", "--arm", "--repetitions", "--out", "--base", "--authorization", "--ratings"].includes(flag)) {
      const value = args[++i];
      if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value`);
      values.set(flag, value);
      if (flag === "--ratings") modes.push("ratings");
    } else throw new Error(`unknown option ${flag}: the benchmark's tasks, models, references and ceilings are fixed`);
  }
  if (modes.length > 1) throw new Error("give one of --stub, --summary, --sheet, --ratings and --paid");
  const stage = values.get("--stage");
  if (!isStage(stage)) throw new Error("--stage is a or b");
  const arm = values.get("--arm");
  if (arm !== undefined && !(isArm(arm) && STAGES[stage].arms.includes(arm))) throw new Error(`stage ${stage} runs ${STAGES[stage].arms.join(", ")}; --arm was ${arm}`);
  const repetitions = Number(values.get("--repetitions") ?? REPETITIONS);
  if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > REPETITIONS) throw new Error(`--repetitions is 1 to ${REPETITIONS}`);
  const mode = modes[0] ?? "plan";
  if (mode === "paid" && arm === undefined) throw new Error("--paid needs --arm: a session on the pilot Worker has one model");
  const [out, authorization, ratings] = [values.get("--out"), values.get("--authorization"), values.get("--ratings")];
  return { stage, mode, repetitions, base: values.get("--base") ?? PILOT_BASE, ...(arm !== undefined ? { arm: arm as ArmId } : {}), ...(out ? { out } : {}), ...(authorization ? { authorization } : {}), ...(ratings ? { ratings } : {}) };
}

/** Everything a paid run needs, or every reason it is refused. Reads nothing from the network. */
export function permission(args: ParsedArgs, env: NodeJS.ProcessEnv): { token: string; capUsd: number; record: string } | { refused: string[] } {
  const refused: string[] = [];
  const ceiling = STAGES[args.stage].ceilingUsd;
  let given: { stage?: unknown; ceilingUsd?: unknown; record?: unknown } = {};
  if (!args.authorization) refused.push("no owner's authorization: give --authorization FILE, holding { stage, ceilingUsd, record }");
  else {
    try {
      given = (JSON.parse(readFileSync(args.authorization, "utf8")) ?? {}) as typeof given;
    } catch {
      refused.push(`the authorization ${args.authorization} cannot be read as JSON`);
    }
    if (given.stage !== args.stage) refused.push(`the authorization names stage ${String(given.stage)}, not ${args.stage}`);
    if (typeof given.ceilingUsd !== "number" || !(given.ceilingUsd > 0) || given.ceilingUsd > ceiling) refused.push(`the authorization must name a ceilingUsd above 0 and at most ${ceiling}`);
    if (typeof given.record !== "string" || !given.record.trim()) refused.push("the authorization must say where the owner gave it (record)");
  }
  if (args.base !== PILOT_BASE) refused.push(`a paid run goes to ${PILOT_BASE} and nowhere else`);
  const token = env.PILOT_ACCESS_TOKEN?.trim() ?? "";
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) refused.push("no Access token in PILOT_ACCESS_TOKEN");
  return refused.length > 0 ? { refused } : { token, capUsd: given.ceilingUsd as number, record: (given.record as string).trim() };
}

/** Adds the operator's token, and follows no redirect: Access answers a token it refuses with one. */
const signedIn = (fetchImpl: typeof fetch, token: string): typeof fetch =>
  ((url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set("cf-access-token", token);
    return fetchImpl(url, { ...init, headers, redirect: "manual" });
  }) as typeof fetch;

/** Checked before any request that can spend: the pilot is closed without the token, and open with it for this arm's model. */
async function checkPilot(base: string, model: string, fetchImpl: typeof fetch, signed: typeof fetch): Promise<string | undefined> {
  const ask = async (f: typeof fetch) => {
    const res = await f(`${base}/api/models`, { redirect: "manual" });
    const body = (await res.json().catch(() => undefined)) as { hosted?: { available?: boolean; model?: string; error?: string } } | undefined;
    return { status: res.status, hosted: body?.hosted };
  };
  try {
    const open = await ask(fetchImpl);
    if (open.status === 200) return "the pilot answers without signing in, so it is not restricted";
    const { status, hosted } = await ask(signed);
    if (!hosted) return `the pilot did not admit the token (status ${status})`;
    if (hosted.available !== true) return `no session is open for this operator (${hosted.error ?? "no reason given"})`;
    if (hosted.model !== model) return `the open session is for ${hosted.model}, not ${model}`;
    return undefined;
  } catch (error) {
    return `the pilot could not be reached (${error instanceof Error ? error.message : String(error)})`;
  }
}

/** The generation request a goal opens with, as the pipeline compiles it; a refinement also carries the screen it changes, here the context's example. */
async function opening(reference: LoadedReference, intent: string, goal: string, of?: string): Promise<GenerateRequest> {
  let request: GenerateRequest | undefined;
  await runPipeline({
    contract: reference.contract as never,
    intent,
    prompt: goal,
    maxRepairs: 0,
    emitProfile: reference.profile,
    ...(of !== undefined ? { conversation: refinementConversation(of, exampleFor(reference, intent) as Record<string, unknown>) } : {}),
    adapter: { id: "capture", generate: async (r) => ((request = r as GenerateRequest), Promise.reject(new Error("captured"))) },
  }).catch(() => undefined);
  if (!request) throw new Error(`no generation request for ${intent}`);
  return request;
}

/** What would run, and the most its opening requests can cost. Planned by the deterministic planner; no model is asked. */
export async function describePlan(args: ParsedArgs): Promise<string[]> {
  const stage = STAGES[args.stage];
  const arms = args.arm ? [args.arm] : stage.arms;
  const reference = await loadReference(stage.reference);
  const requests: Priced[] = [];
  const screen = async (goal: string, intent = planDeterministic(goal, reference.contract).intent) => void requests.push(buildPlanRequest(goal, reference.contract) as GenerateRequest, await opening(reference, intent, goal));
  for (const task of TASKS) {
    const goal = await goalOf(task);
    if (task.kind === "screen") await screen(goal);
    else if (task.kind === "refinement") {
      const of = await goalOf(TASKS.find((t) => t.id === task.of)!);
      requests.push(await opening(reference, planDeterministic(of, reference.contract).intent, goal, of));
    } else {
      requests.push(buildFlowPlanRequest(goal, reference.contract) as GenerateRequest);
      for (const step of flowPlanDeterministic(goal, reference.contract).steps) await screen(step.goal, step.intent);
    }
  }
  const each = args.repetitions * BUILDS_PER_REPETITION;
  return [
    `Stage ${args.stage.toUpperCase()}: ${stage.reference}, ${arms.join(", ")}; ${args.repetitions} repetitions, ${arms.length * each} builds (${BUILDS_PER_REPETITION} a repetition, the journey counted at ${EXPECTED_STEPS} steps)`,
    `ceiling ${stage.ceilingUsd.toFixed(2)} USD for the stage, ${TOTAL_CEILING_USD.toFixed(2)} for both; the plan's estimate for the whole stage is ${stage.estimateUsd.toFixed(2)}`,
    ...arms.map((arm) => {
      const pricing = pilotPricing(ARMS[arm].model);
      const bounds = requests.map((r) => pricing.worstCaseUsd(r, 2));
      const sum = bounds.reduce((a, b) => a + b, 0);
      return `  ${arm} ${ARMS[arm].label} (${ARMS[arm].model}): ${each} builds, ${args.repetitions * requests.length} requests before any repair; one request reserves at most ${Math.max(...bounds).toFixed(3)} USD, all of them ${(args.repetitions * sum).toFixed(2)}`;
    }),
    "A reservation is a bound, not an estimate: every byte a token, all the output room used, and the Worker's retry. It is settled at the reported usage before the next request, so the ceiling is held against what was spent plus one bound. Repairs (two a build at most) add requests and never pass the ceiling.",
    ...TASKS.map((t) => `  ${t.id} ${t.kind}${t.kind === "refinement" ? ` of ${t.of}: "${t.message}"` : `, corpus prompt ${t.corpusN}${t.kind === "screen" ? `, expected ${t.expected}` : ""}`}`),
    `Requests are ${SPACING_MS / 1000} s apart.`,
    "Nothing was sent. --stub runs this against a synthetic Worker; a paid run needs --paid and the owner's authorization.",
  ];
}

export interface Deps {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  log?: (line: string) => void;
  sleep?: (ms: number) => Promise<void>;
  spacingMs?: number;
}

export async function main(argv: readonly string[], deps: Deps = {}): Promise<number> {
  const args = parseArgs(argv);
  const log = deps.log ?? ((line: string) => console.log(line));
  const fetchImpl = deps.fetchImpl ?? fetch;
  if (args.mode === "plan") {
    for (const line of await describePlan(args)) log(line);
    return 0;
  }
  const root = args.out ?? join(RUNS, args.mode === "stub" ? "benchmark-stub" : "benchmark");
  const dir = stageDir(root, args.stage);
  const summary = () => {
    const manifest = readManifest(dir);
    if (!manifest) throw new Error(`${dir} holds no run`);
    const made = summarize(args.stage, manifest, readEvidence(dir), ratedBuilds(dir));
    writeFileSync(join(dir, "summary.json"), `${JSON.stringify(forRecord(made), null, 2)}\n`);
    const text = renderSummary(made);
    writeFileSync(join(dir, "SUMMARY.md"), text);
    return text;
  };
  if (args.mode === "summary") {
    log(summary());
    return 0;
  }

  if (args.mode === "sheet") {
    const manifest = readManifest(dir);
    if (!manifest) throw new Error(`${dir} holds no run`);
    const lines = readEvidence(dir);
    if (!summarize(args.stage, manifest, lines).complete) {
      log(`${INCOMPLETE}. The sheet is made once, when every arm of the stage is finished.`);
      return 2;
    }
    const { index, cases } = await writeSheet(dir, await loadReference(STAGES[args.stage].reference), lines, manifest.synthetic);
    log(`${cases} screens to rate: open ${index} in a browser. Until the ratings are kept, open nothing else in ${dir}: the rest names the arms.`);
    return 0;
  }
  if (args.mode === "ratings") {
    const kept = acceptRatings(dir, readFileSync(args.ratings!, "utf8"), new Date().toISOString());
    if ("refused" in kept) {
      for (const reason of kept.refused) log(`refused: ${reason}`);
      log("No rating was kept, and no code was matched to an arm.");
      return 2;
    }
    log(`${kept.accepted} ratings are kept.`);
    log(summary());
    return 0;
  }

  if (args.mode === "stub") {
    log(`${SYNTHETIC}. A stub in this process answers; no model, no network, no cost.`);
    const reference = await loadReference(STAGES[args.stage].reference);
    let stopped = false;
    for (const arm of args.arm ? [args.arm] : STAGES[args.stage].arms) {
      const result = await runArm({ stage: args.stage, arm, root, repetitions: args.repetitions, baseUrl: "https://stub.invalid", fetchImpl: stubWorker({ reference, model: ARMS[arm].model }), synthetic: true, spacingMs: 0, sleep: async () => undefined, log, reference });
      stopped ||= result.stopped !== undefined;
    }
    log(summary());
    return stopped ? 3 : 0;
  }

  const allowed = permission(args, deps.env ?? process.env);
  const refuse = (reasons: string[]) => {
    for (const reason of reasons) log(`refused: ${reason}`);
    log("Nothing that can spend was sent.");
    return 2;
  };
  if ("refused" in allowed) return refuse(allowed.refused);
  if (existsSync(join(dir, "STOP"))) return refuse([`${join(dir, "STOP")} exists; delete it to go on`]);
  const signed = signedIn(fetchImpl, allowed.token);
  const model = ARMS[args.arm!].model;
  const closed = await checkPilot(args.base, model, fetchImpl, signed);
  if (closed) return refuse([closed]);
  const result = await runArm({
    stage: args.stage,
    arm: args.arm!,
    root,
    repetitions: args.repetitions,
    baseUrl: args.base,
    fetchImpl: signed,
    synthetic: false,
    capUsd: allowed.capUsd,
    authorization: allowed.record,
    log,
    ...(deps.sleep ? { sleep: deps.sleep } : {}),
    ...(deps.spacingMs !== undefined ? { spacingMs: deps.spacingMs } : {}),
  });
  log(`stage ${args.stage}: ${result.usd.toFixed(4)} USD committed over ${result.requests} requests, unproven calls at their bound`);
  log(summary());
  return result.stopped ? 3 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    },
  );
}
