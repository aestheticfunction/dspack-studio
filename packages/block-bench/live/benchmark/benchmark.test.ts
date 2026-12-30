/**
 * The benchmark's controls, on a synthetic Worker in this process: no network, no model, no cost. The scope is closed,
 * a paid run needs every permission it names, every stop stops, a resume neither pays twice nor drops a failed build,
 * and nothing synthetic reads as a result.
 */
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MODELS, PILOT_HOST, PURPOSES } from "../../../../apps/composer/worker/pilot/config.mjs";
import { loadReference, type LoadedReference } from "../references";
import { main, parseArgs } from "./cli";
import { ARMS, BUILDS_PER_REPETITION, REPETITIONS, SPACING_MS, STAGES, TASKS, TOTAL_CEILING_USD } from "./plan";
import { readEvidence, runArm, stageDir } from "./run";
import { stubWorker } from "./stub";
import { renderSummary, summarize } from "./summary";

type Json = Record<string, any>;
let astryx: LoadedReference;
let dir: string;
let n = 0;
const fresh = () => join(dir, `run-${++n}`);
beforeAll(async () => {
  astryx = await loadReference("astryx");
  dir = mkdtempSync(join(tmpdir(), "h7-benchmark-"));
}, 60_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const quiet = { log: () => undefined, spacingMs: 0, sleep: async () => undefined };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const run = (root: string, fetchImpl: typeof fetch, more: Json = {}) =>
  runArm({ stage: "a", arm: "H1", root, repetitions: 1, baseUrl: "https://stub.test", fetchImpl, synthetic: true, reference: astryx, ...quiet, ...more });
/** The stub, with the n-th request (from 0) answered otherwise. */
const stub = (override: (n: number) => Response | undefined = () => undefined, model = ARMS.H1.model) => {
  let sent = 0;
  const inner = stubWorker({ reference: astryx, model });
  return { fetchImpl: (async (url: string, init: RequestInit) => override(sent++) ?? inner(url, init)) as typeof fetch, sent: () => sent };
};
const usage = { inputTokens: 40, outputTokens: 9 };
/** The stub names its model as the provider does. */
const SERVED = "claude-haiku-5-5";
const failedAfterACall = () => reply(502, { error: "provider-unavailable", cause: "provider", message: "x", usage, calls: [{ ...usage, model: SERVED, outcome: "ok", durationMs: 1 }] });
const buildsOf = (root: string, stage: "a" | "b" = "a"): Json[] => readEvidence(stageDir(root, stage)).filter((l: Json) => l.kind === "build");
const BUILDS = BUILDS_PER_REPETITION;

describe("the closed scope", () => {
  it("is the plan's arms, stages, tasks and repetitions, on the Worker's own models and ceilings", () => {
    expect(Object.entries(ARMS).map(([id, a]) => [id, a.model])).toEqual([["H0", "anthropic/claude-haiku-4.5"], ["H1", "anthropic/claude-haiku-5.5"], ["H2", "anthropic/claude-sonnet-5.6"]]);
    expect([STAGES.a.reference, ...STAGES.a.arms]).toEqual(["astryx", "H0", "H1", "H2"]);
    expect([STAGES.b.reference, ...STAGES.b.arms]).toEqual(["shadcn-v3", "H0", "H1"]);
    expect([STAGES.a.ceilingUsd, STAGES.b.ceilingUsd, TOTAL_CEILING_USD]).toEqual([10, 9, 19]);
    for (const stage of ["a", "b"] as const) for (const arm of STAGES[stage].arms) expect((PURPOSES as Json)[`benchmark-${stage}`].models).toContain(ARMS[arm].model);
    expect(TASKS.map((t) => [t.id, "corpusN" in t ? t.corpusN : t.of])).toEqual([["S1", 3], ["S2", 7], ["S3", 8], ["S4", 10], ["S5", 9], ["R1", "S1"], ["R2", "S2"], ["R3", "S3"], ["J1", 5]]);
    expect([REPETITIONS, BUILDS]).toEqual([5, 13]);
    expect((2 * 60_000) / SPACING_MS).toBeLessThanOrEqual(18);
  });

  it("the command line takes no other stage, arm, model, prompt or repetition count", () => {
    expect(parseArgs(["--stage", "a"])).toMatchObject({ stage: "a", mode: "plan", repetitions: 5 });
    expect(parseArgs(["--stage", "b", "--stub", "--repetitions", "2"])).toMatchObject({ mode: "stub", repetitions: 2 });
    expect(() => parseArgs(["--stage", "c"])).toThrow(/a or b/);
    expect(() => parseArgs(["--stage", "b", "--arm", "H2"])).toThrow(/stage b runs H0, H1/);
    expect(() => parseArgs(["--stage", "a", "--repetitions", "6"])).toThrow(/1 to 5/);
    expect(() => parseArgs(["--stage", "a", "--model", "x"])).toThrow(/unknown option/);
    expect(() => parseArgs(["--stage", "a", "--stub", "--paid"])).toThrow(/one of/);
  });

  it("with no flag, prints its counts and bounds and sends nothing", async () => {
    const lines: string[] = [];
    const never = (async () => { throw new Error("sent"); }) as unknown as typeof fetch;
    expect(await main(["--stage", "a"], { env: {}, fetchImpl: never, log: (l: string) => lines.push(l) })).toBe(0);
    const text = lines.join("\n");
    expect(text).toContain("195 builds");
    expect(text).toContain("65 builds");
    expect(text).toContain("ceiling 10.00 USD");
    expect(text).toMatch(/nothing (was|is) sent/i);
  });
});

describe("a paid run", () => {
  const TOKEN = "header.payload.signature-of-a-test";
  const authorization = (value: unknown) => {
    const file = join(dir, `authorization-${++n}.json`);
    writeFileSync(file, JSON.stringify(value));
    return file;
  };
  const allowed = () => authorization({ stage: "a", ceilingUsd: 10, record: "a test" });
  const paid = async (args: string[], env: Json, fetchImpl: typeof fetch) => {
    const lines: string[] = [];
    const code = await main(["--stage", "a", "--arm", "H1", "--paid", "--out", fresh(), "--repetitions", "1", ...args], { env, fetchImpl, log: (l: string) => lines.push(l), sleep: async () => undefined, spacingMs: 0 });
    return { code, text: lines.join("\n") };
  };
  /** The pilot, as this harness meets it: Access in front, then /api/models for the caller. */
  const pilot = (model = ARMS.H1.model, tokens: string[] = []) => {
    const inner = stubWorker({ reference: astryx, model });
    const urls: string[] = [];
    const fetchImpl = (async (url: string, init: RequestInit = {}) => {
      urls.push(url);
      const token = new Headers(init.headers).get("cf-access-token");
      if (token) tokens.push(token);
      if (token !== TOKEN) return new Response("", { status: 302, headers: { location: "https://login.test" } });
      if (url.endsWith("/api/models")) return reply(200, { models: ["scripted", "hosted-ai"], hosted: { available: true, model, label: "x", until: "2026-12-31T00:00:00Z" } });
      return inner(url, init);
    }) as typeof fetch;
    return { fetchImpl, urls, tokens };
  };

  it.each([
    ["no authorization", () => [], { PILOT_ACCESS_TOKEN: TOKEN }, /--authorization/],
    ["an authorization of another stage", () => ["--authorization", authorization({ stage: "b", ceilingUsd: 9, record: "x" })], { PILOT_ACCESS_TOKEN: TOKEN }, /names stage b/],
    ["an authorization above the ceiling", () => ["--authorization", authorization({ stage: "a", ceilingUsd: 12, record: "x" })], { PILOT_ACCESS_TOKEN: TOKEN }, /10/],
    ["an authorization that names no record", () => ["--authorization", authorization({ stage: "a", ceilingUsd: 10 })], { PILOT_ACCESS_TOKEN: TOKEN }, /record/],
    ["no token", () => ["--authorization", allowed()], {}, /PILOT_ACCESS_TOKEN/],
    ["another host", () => ["--authorization", allowed(), "--base", "https://composer.aesthetic-function.com"], { PILOT_ACCESS_TOKEN: TOKEN }, new RegExp(PILOT_HOST)],
    ["plain http", () => ["--authorization", allowed(), "--base", `http://${PILOT_HOST}`], { PILOT_ACCESS_TOKEN: TOKEN }, new RegExp(PILOT_HOST)],
  ])("is refused with %s, and nothing is sent", async (_name, args, env, why) => {
    const { fetchImpl, urls } = pilot();
    const { code, text } = await paid(args(), env, fetchImpl);
    expect(code).toBe(2);
    expect(text).toMatch(why);
    expect(urls).toEqual([]);
  });

  it("needs one arm: a Worker session has one model", async () => {
    expect(() => parseArgs(["--stage", "a", "--paid"])).toThrow(/--arm/);
  });

  it("sends no request that can spend when the open session is for another model", async () => {
    const { fetchImpl, urls } = pilot(ARMS.H0.model);
    const { code, text } = await paid(["--authorization", allowed()], { PILOT_ACCESS_TOKEN: TOKEN }, fetchImpl);
    expect(code).toBe(2);
    expect(text).toContain(ARMS.H0.model);
    expect(urls.some((u) => u.endsWith("/api/propose"))).toBe(false);
  });

  it("with everything, runs on the pilot's host alone, and its token is in no file and no line", async () => {
    const out = fresh();
    const { fetchImpl, urls, tokens } = pilot();
    const { code, text } = await paid(["--authorization", allowed(), "--out", out], { PILOT_ACCESS_TOKEN: TOKEN }, fetchImpl);
    expect(code).toBe(0);
    expect(new Set(urls.map((u) => new URL(u).host))).toEqual(new Set([PILOT_HOST]));
    expect(tokens.length).toBeGreaterThan(BUILDS);
    const written = readdirSync(stageDir(out, "a")).map((f) => readFileSync(join(stageDir(out, "a"), f), "utf8")).join("\n");
    expect(written).toContain('"kind":"build"');
    expect(`${written}\n${text}`).not.toContain(TOKEN);
  }, 60_000);
});

describe("one arm on the stub", () => {
  it("records every build with its attempts, repairs, emission, calls, model and cost, and its ledger holds the same total", async () => {
    const root = fresh();
    const result = await run(root, stub().fetchImpl);
    expect(result.stopped).toBeUndefined();
    const builds = buildsOf(root);
    expect(builds.map((b) => b.build)).toEqual([...["S1", "S2", "S3", "S4", "S5", "R1", "R2", "R3"].map((t) => `H1/1/${t}`), ...[1, 2, 3, 4, 5].map((s) => `H1/1/J1.${s}`)]);
    const of = (task: string) => builds.find((b) => b.build === `H1/1/${task}`)!;
    // The confirmation's first attempt breaks the destructive-action rule: which rule, and what the repair was told.
    expect(of("S3")).toMatchObject({ outcome: "passed", attempts: [{ attempt: 1, passed: false, failures: [{ gate: "S3", rule: "rule.destructive-requires-alertdialog" }], repair: expect.stringContaining("rule.destructive-requires-alertdialog") }, { attempt: 2, passed: true }] });
    expect(of("S5")).toMatchObject({ outcome: "declined", valid: false, missingCapability: expect.any(String) });
    // One answer was not JSON: the Worker's own retry, so three calls in two requests.
    expect(of("S2").record.calls.map((c: Json) => c.outcome)).toEqual(["ok", "unusable-output", "ok"]);
    for (const b of builds.filter((x) => x.outcome === "passed")) expect(b).toMatchObject({ valid: true, emission: { versions: [{ version: "0.9.1", passed: true }, { version: "1.0", passed: true }] }, emission10: { passed: true, instancesGated: true } });
    expect(new Set(builds.flatMap((b) => b.record.calls.map((c: Json) => c.model)))).toEqual(new Set([SERVED]));
    const spent = readEvidence(stageDir(root, "a")).reduce((a: number, l: Json) => a + (l.usd ?? 0), 0);
    expect(spent).toBeCloseTo(result.usd, 9);
    expect(result.usd).toBeGreaterThan(0);
  }, 60_000);

  it("a finished arm sends nothing more", async () => {
    const root = fresh();
    await run(root, stub().fetchImpl);
    const again = stub();
    expect((await run(root, again.fetchImpl)).ran).toEqual([]);
    expect(again.sent()).toBe(0);
    expect(buildsOf(root)).toHaveLength(BUILDS);
  }, 60_000);

  it("a run cannot change its repetitions, or turn from synthetic to paid", async () => {
    const root = fresh();
    await run(root, stub(() => reply(403, { error: "session-closed", message: "x", calls: [] })).fetchImpl);
    await expect(run(root, stub().fetchImpl, { repetitions: 2 })).rejects.toThrow(/repetitions/);
    await expect(run(root, stub().fetchImpl, { synthetic: false })).rejects.toThrow(/synthetic/);
  });
});

describe("what stops a run", () => {
  const other = (more: Json) => reply(200, { json: { intent: "scheduling" }, raw: "{}", usage, ...more });
  it.each([
    ["a served model other than the one configured", () => other({ model: ARMS.H0.model, calls: [{ ...usage, model: ARMS.H0.model, outcome: "ok", durationMs: 1 }] }), "model-family"],
    ["missing usage", () => other({ usage: null, model: ARMS.H1.model, calls: [{ inputTokens: null, outputTokens: null, model: ARMS.H1.model, outcome: "ok", durationMs: 1 }] }), "usage-missing"],
  ])("%s: the build is counted as cut off, at its bound, and is not run again", async (_name, answer, reason) => {
    const root = fresh();
    // The second build's planning call.
    const first = stub((i) => (i === 2 ? answer() : undefined));
    const stopped = await run(root, first.fetchImpl);
    expect(stopped.stopped).toMatchObject({ reason });
    expect(first.sent()).toBe(3);
    expect(buildsOf(root).map((b) => [b.build, b.outcome])).toEqual([["H1/1/S1", "passed"], ["H1/1/S2", "interrupted"]]);
    expect(buildsOf(root)[1]!.usd).toBeGreaterThan(0.01);
    const resumed = await run(root, stub().fetchImpl);
    expect(resumed.stopped).toBeUndefined();
    // S2 stays failed, so its refinement has nothing to change; every other build is there once.
    expect(buildsOf(root).map((b) => b.build)).toHaveLength(BUILDS);
    expect(buildsOf(root).find((b) => b.build === "H1/1/S2")!.outcome).toBe("interrupted");
    expect(buildsOf(root).find((b) => b.build === "H1/1/R2")!.outcome).toBe("not-reached");
  }, 60_000);

  it.each(["paused", "session-budget", "pilot-budget", "session-expired", "revoked"])("%s in the middle of a build: what it had spent is kept, and the build is not paid for twice", async (code) => {
    const root = fresh();
    const status = code === "paused" ? 503 : 403;
    const first = stub((i) => (i === 3 ? reply(status, { error: code, message: "x", calls: [] }) : undefined));
    const result = await run(root, first.fetchImpl);
    expect(result.stopped).toMatchObject({ reason: code });
    expect(first.sent()).toBe(4);
    expect(buildsOf(root).at(-1)).toMatchObject({ build: "H1/1/S2", outcome: "interrupted", stop: code });
  });

  it("a refusal before a build has spent anything leaves it to be run", async () => {
    const root = fresh();
    await run(root, stub((i) => (i === 2 ? reply(403, { error: "session-expired", message: "x", calls: [] }) : undefined)).fetchImpl);
    expect(buildsOf(root).map((b) => b.build)).toEqual(["H1/1/S1"]);
    await run(root, stub().fetchImpl);
    expect(buildsOf(root).filter((b) => b.outcome === "interrupted")).toEqual([]);
    expect(buildsOf(root)).toHaveLength(BUILDS);
  }, 60_000);

  it("its ceiling: nothing is sent that could pass it", async () => {
    const root = fresh();
    const result = await run(root, stub().fetchImpl, { capUsd: 0.03 });
    expect(result.stopped).toMatchObject({ reason: "ceiling" });
    expect(result.usd).toBeLessThanOrEqual(0.03);
    expect(buildsOf(root).length).toBeLessThan(BUILDS);
    await expect(run(fresh(), stub().fetchImpl, { capUsd: 11 })).rejects.toThrow(/10/);
  });

  it("both stages' ceiling: what the other stage has committed counts", async () => {
    const root = fresh();
    mkdirSync(stageDir(root, "b"), { recursive: true });
    writeFileSync(join(stageDir(root, "b"), "requests.jsonl"), `${JSON.stringify({ at: "x", request: "b#1", usd: TOTAL_CEILING_USD - 0.01 })}\n`);
    const s = stub();
    expect((await run(root, s.fetchImpl)).stopped).toMatchObject({ reason: "ceiling" });
    expect(s.sent()).toBe(0);
  });

  it("three provider failures in a row", async () => {
    const root = fresh();
    const s = stub((i) => (i >= 2 ? failedAfterACall() : undefined));
    expect((await run(root, s.fetchImpl)).stopped).toMatchObject({ reason: "provider-failures" });
    expect(s.sent()).toBe(5);
    // Each failed build is in the evidence.
    expect(buildsOf(root).filter((b) => !b.valid).length).toBeGreaterThanOrEqual(2);
  });

  it("a STOP file, before the next request", async () => {
    const root = fresh();
    const s = stub((i) => {
      if (i === 1) writeFileSync(join(stageDir(root, "a"), "STOP"), "");
      return undefined;
    });
    expect((await run(root, s.fetchImpl)).stopped).toMatchObject({ reason: "operator" });
    expect(s.sent()).toBe(2);
  });
});

describe("a resume after a kill", () => {
  it("counts a request that was never answered at its bound, and its build as cut off", async () => {
    const root = fresh();
    await run(root, stub((i) => (i === 2 ? reply(403, { error: "session-expired", message: "x", calls: [] }) : undefined)).fetchImpl);
    const stage = stageDir(root, "a");
    const before = (await run(root, stub(() => reply(403, { error: "session-expired", message: "x", calls: [] })).fetchImpl)).usd;
    // As a killed process leaves it: the build begun, its request on the ledger, and nothing after.
    appendFileSync(join(stage, "builds.jsonl"), `${JSON.stringify({ kind: "started", build: "H1/1/S2", at: "x", nanos: Math.round(before * 1e9) })}\n`);
    appendFileSync(join(stage, "requests.jsonl"), `${JSON.stringify({ at: "x", request: "killed#1", usd: 0.04 })}\n`);
    const result = await run(root, stub().fetchImpl);
    expect(result.stopped).toBeUndefined();
    expect(buildsOf(root).filter((b) => b.build === "H1/1/S2")).toEqual([expect.objectContaining({ outcome: "interrupted", usd: 0.04 })]);
  }, 60_000);

  it("keeps the journey it had planned, and runs only the steps that are missing", async () => {
    const root = fresh();
    const whole = stub();
    await run(fresh(), whole.fetchImpl);
    // Stop three requests before the end: inside the journey.
    await run(root, stub((i) => (i >= whole.sent() - 3 ? reply(403, { error: "session-expired", message: "x", calls: [] }) : undefined)).fetchImpl);
    const planned = readEvidence(stageDir(root, "a")).filter((l: Json) => l.kind === "journey");
    expect(planned).toHaveLength(1);
    await run(root, stub().fetchImpl);
    expect(readEvidence(stageDir(root, "a")).filter((l: Json) => l.kind === "journey")).toEqual(planned);
    expect(buildsOf(root).filter((b) => b.build.includes("J1"))).toHaveLength(5);
  }, 60_000);
});

describe("the summary", () => {
  /** Hand-made evidence for one arm: five repetitions, every number chosen. */
  const arm = (id: "H0" | "H1" | "H2", how: { invalid?: number; s5?: "declined" | "passed"; usd: number; ms: number }) => {
    const model = ARMS[id].model;
    let failures = how.invalid ?? 0;
    const lines: any[] = [];
    for (let r = 1; r <= 5; r++) {
      const push = (task: string, outcome?: string) => {
        const failed = outcome === undefined && failures-- > 0;
        const passed = outcome === undefined ? !failed : outcome === "passed";
        lines.push({
          kind: "build", build: `${id}/${r}/${task}`, arm: id, repetition: r, task: task.split(".")[0], outcome: outcome ?? (failed ? "failed-lint-exhausted" : "passed"), valid: passed, usd: how.usd,
          attempts: failed ? [1, 2, 3].map((attempt) => ({ attempt, passed: false, failures: [{ gate: "S3", rule: "rule.x", path: "$.root", message: "m" }] })) : passed ? [{ attempt: 1, passed: true, failures: [] }] : [],
          ...(outcome === "declined" ? { missingCapability: "progress" } : {}),
          ...(passed ? { emission: { versions: [{ version: "0.9.1", passed: true }, { version: "1.0", passed: true }] }, emission10: { passed: true } } : {}),
          record: { calls: [{ source: "provider", inputTokens: 1000, outputTokens: 100, model, outcome: "ok", durationMs: how.ms / 2, operation: "generate" }], timings: { totalMs: how.ms, execution: { totalMs: how.ms } } },
        });
      };
      for (const t of ["S1", "S2", "S3", "S4"]) push(t);
      push("S5", how.s5 ?? "declined");
      for (const t of ["R1", "R2", "R3"]) push(t);
      lines.push({ kind: "journey", build: `${id}/${r}/J1`, arm: id, repetition: r, flow: { steps: [1, 2, 3, 4, 5].map(() => ({})) }, usd: 0, calls: [] });
      for (const s of [1, 2, 3, 4, 5]) push(`J1.${s}`);
    }
    return lines;
  };
  const verdicts = (lines: any[], id: "H1" | "H2") => {
    const s = summarize("a", { repetitions: 5, synthetic: false }, lines);
    return Object.fromEntries(s.decisions.find((d: Json) => d.arm === id)!.rules.map((r: Json) => [r.rule, r.verdict]));
  };

  it("holds each candidate to its own column, and leaves usefulness to the owner", () => {
    const lines = [...arm("H0", { usd: 0.04, ms: 9000 }), ...arm("H1", { usd: 0.01, ms: 9000, invalid: 3 }), ...arm("H2", { usd: 0.3, ms: 31_000, invalid: 1, s5: "passed" })];
    expect(verdicts(lines, "H1")).toEqual({ valid: "met", useful: "needs the owner's rating", gap: "met", cost: "met", time: "met", integrity: "met" });
    // Below the baseline, built what does not exist, over five times the cost, and slow.
    expect(verdicts(lines, "H2")).toEqual({ valid: "not met", useful: "needs the owner's rating", gap: "not met", cost: "not met", time: "not met", integrity: "met" });
  });

  it("a candidate more than ten points below, or under 85%, does not meet the valid rule", () => {
    expect(verdicts([...arm("H0", { usd: 0.04, ms: 9000 }), ...arm("H1", { usd: 0.01, ms: 9000, invalid: 7 })], "H1").valid).toBe("not met");
    expect(verdicts([...arm("H0", { usd: 0.04, ms: 9000, invalid: 9 }), ...arm("H1", { usd: 0.01, ms: 9000, invalid: 9 })], "H1").valid).toBe("met");
    expect(verdicts([...arm("H0", { usd: 0.04, ms: 9000, invalid: 12 }), ...arm("H1", { usd: 0.01, ms: 9000, invalid: 12 })], "H1").valid).toBe("not met");
  });

  it("counts first failures by rule, failed builds in the rate, and all the arm spent in the cost of a valid build", () => {
    const s = summarize("a", { repetitions: 5, synthetic: false }, arm("H1", { usd: 0.01, ms: 9000, invalid: 6 }));
    const h1 = s.arms.find((a: Json) => a.arm === "H1")!;
    expect(h1.valid).toMatchObject({ of: 60, first: 54, afterOneRepair: 0, afterTwoRepairs: 0, not: 6, rate: 0.9 });
    expect(h1.firstFailures).toEqual([{ gate: "S3", rule: "rule.x", builds: 6 }]);
    expect(h1.usd.spent).toBeCloseTo(0.65, 9);
    expect(h1.usd.perValidBuild).toBeCloseTo(0.65 / 54, 9);
    expect(h1.gap).toMatchObject({ declined: 5, of: 5 });
    expect(h1.time.validMs).toEqual({ median: 9000, p90: 9000 });
  });

  it("decides nothing for a stage that is incomplete or shorter than the plan", () => {
    const short = [...arm("H0", { usd: 0.04, ms: 9000 }), ...arm("H1", { usd: 0.01, ms: 9000 }).slice(0, -1)];
    const s = summarize("a", { repetitions: 5, synthetic: false }, short);
    expect(s.decisions.find((d: Json) => d.arm === "H1")).toMatchObject({ decided: false, why: expect.stringContaining("incomplete") });
    expect(summarize("a", { repetitions: 2, synthetic: false }, short).decisions[0]).toMatchObject({ decided: false, why: expect.stringContaining("five repetitions") });
  });

  it("marks a synthetic run everywhere it could be read, and decides nothing from it", async () => {
    const lines: string[] = [];
    const root = fresh();
    const never = (async () => { throw new Error("sent"); }) as unknown as typeof fetch;
    expect(await main(["--stage", "a", "--stub", "--repetitions", "1", "--out", root], { env: {}, fetchImpl: never, log: (l: string) => lines.push(l) })).toBe(0);
    const stage = stageDir(root, "a");
    expect(new Set(buildsOf(root).map((b) => b.synthetic))).toEqual(new Set([true]));
    expect(buildsOf(root)).toHaveLength(3 * BUILDS);
    const summary = JSON.parse(readFileSync(join(stage, "summary.json"), "utf8")) as Json;
    expect(summary.synthetic).toBe(true);
    expect(summary.decisions.every((d: Json) => d.decided === false && /synthetic/.test(d.why))).toBe(true);
    for (const text of [readFileSync(join(stage, "SUMMARY.md"), "utf8"), lines.join("\n")]) expect(text).toContain("SYNTHETIC: NOT A RESULT");
    expect(renderSummary(summary as never)).not.toMatch(/\| met \|/);
    expect(existsSync(join(stage, "requests.jsonl"))).toBe(true);
    expect(Object.keys(MODELS)).toHaveLength(3);
  }, 120_000);
});
