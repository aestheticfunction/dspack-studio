/**
 * The owner's readings of the plan (functional/A7-BENCHMARK-ADDENDUM.md) and the blinded usefulness sheet, on hand-made
 * evidence and on the synthetic Worker: no network, no model, no cost.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MODELS } from "../../../../apps/composer/worker/pilot/config.mjs";
import { loadReference, type LoadedReference } from "../references";
import { main } from "./cli";
import { costInterval, ratioInterval } from "./interval";
import { ARMS, TASKS, type ArmId } from "./plan";
import { readEvidence, runArm, stageDir } from "./run";
import { stubWorker } from "./stub";
import { forRecord, renderSummary, summarize } from "./summary";
import { acceptRatings, ratedBuilds, sheetCases } from "./usefulness";

type Json = Record<string, any>;
let astryx: LoadedReference;
let dir: string;
beforeAll(async () => {
  astryx = await loadReference("astryx");
  dir = mkdtempSync(join(tmpdir(), "h7-usefulness-"));
}, 60_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const PRICE = (id: ArmId, input: number, output: number) => ((MODELS as Json)[ARMS[id].model].tiers[0].input * input + (MODELS as Json)[ARMS[id].model].tiers[0].output * output) / 1e9;
const answeredCall = (id: ArmId, more: Json = {}) => ({ source: "provider", operation: "generate", outcome: "ok", model: ARMS[id].model, inputTokens: 1000, outputTokens: 100, durationMs: 4000, ...more });
/** A timeout, as the Worker reports one: no model, no usage. */
const silence = { source: "provider", operation: "generate", outcome: "provider-error", durationMs: 90_000 };

/** One arm, five repetitions, every build valid and at its reported cost, but for what `change` makes of a build. */
function arm(id: ArmId, change: (build: Json) => Json | void = () => undefined, usd = PRICE(id, 1000, 100)): any[] {
  const lines: any[] = [];
  for (let r = 1; r <= 5; r++) {
    const push = (name: string) => {
      const task = name.split(".")[0]!;
      const gap = task === "S5";
      const build = {
        kind: "build", build: `${id}/${r}/${name}`, arm: id, repetition: r, task, outcome: gap ? "declined" : "passed", valid: !gap, usd,
        attempts: gap ? [] : [{ attempt: 1, passed: true, failures: [] }],
        ...(gap ? { missingCapability: "progress" } : {}),
        record: { calls: [answeredCall(id)], timings: { totalMs: 9000 } },
      };
      lines.push({ ...build, ...change(build) });
    };
    for (const t of TASKS) if (t.id !== "J1") push(t.id);
    lines.push({ kind: "journey", build: `${id}/${r}/J1`, arm: id, repetition: r, task: "J1", flow: { steps: [1, 2, 3, 4, 5].map((n) => ({ title: `step ${n}`, goal: `goal ${n}` })) }, usd: 0, calls: [] });
    for (const s of [1, 2, 3, 4, 5]) push(`J1.${s}`);
  }
  return lines;
}
const FULL = { repetitions: 5, synthetic: false };
const stage = (h1: any[], h0 = arm("H0"), rated?: Parameters<typeof summarize>[3]) => summarize("a", FULL, [...h0, ...h1, ...arm("H2")], rated);
const of = (s: ReturnType<typeof summarize>, id: ArmId) => s.arms.find((a) => a.arm === id)!;
const rule = (s: ReturnType<typeof summarize>, id: ArmId, name: string) => s.decisions.find((d) => d.arm === id)!.rules.find((r) => r.rule === name)!;
const only = (name: string, more: Json) => (b: Json) => (b.build === name ? more : undefined);

describe("B-1: a call nobody answered, and an answer without its usage", () => {
  const RESERVED = 0.04;
  const unanswered = only("H1/2/S1", { outcome: "interrupted", valid: false, stop: "usage-missing", attempts: [], usd: RESERVED, record: { calls: [silence] } });

  it("a call never answered is one failed build at its whole reservation, and does not disqualify", () => {
    const s = stage(arm("H1", unanswered));
    const h1 = of(s, "H1");
    expect(h1.served).toMatchObject({ neverAnswered: 1, withoutUsage: 0 });
    expect(h1.valid).toMatchObject({ of: 60, not: 1 });
    expect(rule(s, "H1", "integrity")).toMatchObject({ verdict: "met", found: expect.stringContaining("1 never answered") });
    expect(h1.usd.spent).toBeCloseTo(64 * PRICE("H1", 1000, 100) + RESERVED, 9);
    expect(h1.interrupted).toEqual([{ build: "H1/2/S1", stop: "usage-missing" }]);
  });

  it("what the calls reported is given apart from what was reserved", () => {
    const h1 = of(stage(arm("H1", unanswered)), "H1");
    expect(h1.usd.measured).toBeCloseTo(64 * PRICE("H1", 1000, 100), 9);
    expect(h1.usd.unproven).toBeCloseTo(RESERVED, 9);
    expect(h1.usd.perValidBuild!).toBeGreaterThan(h1.usd.measuredPerValidBuild!);
    // Where every call proved its cost, the two are one figure.
    const h0 = of(stage(arm("H1")), "H0");
    expect(h0.usd.measured).toBeCloseTo(h0.usd.spent, 9);
    expect(h0.usd.unproven).toBe(0);
    const text = renderSummary(stage(arm("H1", unanswered)));
    expect(text).toMatch(/Measured: what the calls reported/);
    expect(text).toContain("0.0400 USD; 1");
  });

  it.each([
    ["an answer", { outcome: "ok" }],
    ["an answer that was not JSON", { outcome: "unusable-output" }],
    ["an error that names its model", { outcome: "provider-error" }],
    ["one that states half its usage", { outcome: "provider-error", model: undefined, inputTokens: 1000 }],
  ])("%s without its usage disqualifies the candidate, however good the rest is", (_name, more) => {
    const call = { ...answeredCall("H1"), inputTokens: undefined, outputTokens: undefined, ...more };
    const s = stage(arm("H1", only("H1/2/S1", { record: { calls: [call], timings: { totalMs: 9000 } } })));
    expect(of(s, "H1").served).toMatchObject({ neverAnswered: 0, withoutUsage: 1 });
    expect(rule(s, "H1", "integrity").verdict).toBe("not met");
  });

  it("another model's answer is no measured cost of this one, and disqualifies as before", () => {
    const s = stage(arm("H1", only("H1/2/S1", { record: { calls: [answeredCall("H1", { model: "claude-haiku-4-5" })], timings: { totalMs: 9000 } } })));
    expect(rule(s, "H1", "integrity").verdict).toBe("not met");
    expect(of(s, "H1").usd.measured).toBeCloseTo(64 * PRICE("H1", 1000, 100), 9);
  });

  it("the cost rule holds on both figures: a reservation held for the baseline does not make a candidate cheap", () => {
    const [base, dear] = [PRICE("H0", 1000, 100), 0.6 * PRICE("H0", 1000, 100)];
    // Measured, the candidate is at 0.6 of the baseline; with 20 of the baseline's builds at a large reservation it would seem below half.
    const calls = (usd: number) => ({ usd, record: { calls: [answeredCall("H1", { inputTokens: Math.round(usd / PRICE("H1", 1, 0)), outputTokens: 0 })], timings: { totalMs: 9000 } } });
    let held = 0;
    const h0 = arm("H0", (b) => (b.task === "S4" && held++ < 5 ? { usd: 10 * base, outcome: "interrupted", valid: false, attempts: [], record: { calls: [silence] } } : undefined));
    const s = stage(arm("H1", () => calls(dear), dear), h0);
    const [h1, b] = [of(s, "H1"), of(s, "H0")];
    expect(h1.usd.perValidBuild! / b.usd.perValidBuild!).toBeLessThan(0.5);
    expect(h1.usd.measuredPerValidBuild! / b.usd.measuredPerValidBuild!).toBeGreaterThan(0.5);
    expect(rule(s, "H1", "cost").verdict).toBe("not met");
  });
});

describe("B-1 for a journey's plan", () => {
  const RESERVED = 0.04;
  /** The five J1 of an arm, planned as `change` says; their steps are built all the same. */
  const plans = (id: ArmId, change: (r: number) => Json) => arm(id).map((l) => (l.kind === "journey" ? { ...l, flow: { ...l.flow, source: "model" }, ...change(l.repetition) } : l));
  const outline = { source: "deterministic-fallback", steps: [1, 2, 3, 4, 5].map((n) => ({ title: `step ${n}`, goal: `goal ${n}` })) };

  it("one never answered is a failed build in both rates, named, though every step was built from the outline", () => {
    const lines = [...plans("H1", (r) => (r === 2 ? { flow: outline, usd: RESERVED, calls: [silence] } : {})), { kind: "stop", at: "x", arm: "H1", build: "H1/2/J1", reason: "usage-missing", message: "m" }];
    const s = stage(lines);
    const h1 = of(s, "H1");
    expect(h1.valid).toMatchObject({ of: 61, not: 1, rate: 60 / 61, withBlocked: { of: 61, rate: 60 / 61 } });
    expect(h1.interrupted).toEqual([{ build: "H1/2/J1", stop: "usage-missing" }]);
    expect(h1.outlined).toEqual({ of: 5, journeys: 1 });
    expect(h1.usd.unproven).toBeCloseTo(RESERVED, 9);
    const text = renderSummary(s);
    expect(text).toMatch(/Journeys built from the product's own outline[^|]*\| 0 of 5 \| 1 of 5 \| 0 of 5 \|/);
    expect(text).toContain("H1/2/J1 (usage-missing)");
  });

  it("can decide the valid rule: 52 of 60 builds and two plans never answered is under 85%", () => {
    const failed = new Set([1, 2, 3, 4, 5].flatMap((r) => [`H1/${r}/S4`, `H1/${r}/J1.1`]).slice(0, 8));
    const eight = (lines: any[]) => lines.map((l) => (failed.has(String(l.build).replace("H0", "H1")) ? { ...l, valid: false, outcome: "failed-lint-exhausted" } : l));
    expect(rule(stage(eight(plans("H1", () => ({}))), eight(arm("H0"))), "H1", "valid").verdict).toBe("met");
    expect(rule(stage(eight(plans("H1", (r) => (r < 3 ? { flow: outline, usd: RESERVED, calls: [silence] } : {}))), eight(arm("H0"))), "H1", "valid").verdict).toBe("not met");
  });

  it("a run killed while it was planned is one too, and its calls are said not to be on record", () => {
    const s = stage(plans("H1", (r) => (r === 3 ? { flow: outline, usd: RESERVED, calls: [] } : {})));
    expect(of(s, "H1").interrupted).toEqual([{ build: "H1/3/J1", stop: "killed" }]);
    expect(of(s, "H1").valid).toMatchObject({ of: 61, not: 1 });
    expect(renderSummary(s)).toContain("0.0400 USD; 0, and 1 cut off by a killed run, whose calls are not on record");
    // Reserved and not sent, because the run lost its lock: nothing was killed, and the stop says what happened.
    const lost = stage([...plans("H1", (r) => (r === 3 ? { flow: outline, usd: RESERVED, calls: [] } : {})), { kind: "stop", at: "x", arm: "H1", build: "H1/3/J1", reason: "LockLost", message: "m" }]);
    expect(of(lost, "H1")).toMatchObject({ interrupted: [{ build: "H1/3/J1", stop: "LockLost" }], valid: { of: 61, not: 1 } });
    expect(renderSummary(lost)).not.toContain("killed");
  });

  it("one that was answered and could not be used is no failed build: the product goes on from its outline there too", () => {
    const s = stage(plans("H1", () => ({ flow: outline, usd: PRICE("H1", 1000, 100), calls: [answeredCall("H1", { operation: "plan", outcome: "unusable-output" })] })));
    expect(of(s, "H1")).toMatchObject({ valid: { of: 60, not: 0 }, interrupted: [], outlined: { of: 5, journeys: 5 } });
    // Nor is one that was never sent.
    expect(of(stage(plans("H1", () => ({ flow: outline, usd: 0, calls: [] }))), "H1")).toMatchObject({ valid: { of: 60, not: 0 }, interrupted: [] });
  });
});

describe("B-1 and B-4, through a run", () => {
  it.each([
    ["nobody answers", 1, () => new Response(JSON.stringify({ error: "provider-unavailable", cause: "provider", message: "x", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 90_000 }] }), { status: 502 })],
    // Not the Worker's own refusal, so nothing says that no model ran: the reservation stays, as it does for a screen.
    ["a page from the edge turns away", 0, () => new Response("error code: 1015", { status: 429 })],
  ])("a journey's plan that %s is a failed build once the run goes on, and is not asked for again", async (_name, neverAnswered, reply) => {
    const root = join(dir, `silent-plan-${neverAnswered}`);
    const inner = stubWorker({ reference: astryx, model: ARMS.H1.model });
    const bodies: string[] = [];
    let silent = true;
    const go = () => runArm({
      stage: "a", arm: "H1", root, repetitions: 1, baseUrl: "https://stub.test", synthetic: true, reference: astryx, spacingMs: 0, sleep: async () => undefined, log: () => undefined,
      fetchImpl: (async (url: string, init: RequestInit) => {
        const body = String(init?.body ?? "");
        // The journey's request is the one that asks for steps.
        if (/flow-decomposition/.test(body)) {
          bodies.push(body);
          if (silent) return reply();
        }
        return inner(url, init);
      }) as typeof fetch,
    });
    expect((await go()).stopped).toMatchObject({ reason: "usage-missing" });
    silent = false;
    expect((await go()).stopped).toBeUndefined();
    expect(bodies).toHaveLength(1);
    const h1 = of(summarize("a", { repetitions: 1, synthetic: true }, readEvidence(stageDir(root, "a"))), "H1");
    expect(h1).toMatchObject({ complete: true, interrupted: [{ build: "H1/1/J1", stop: "usage-missing" }], outlined: { of: 1, journeys: 1 }, served: { neverAnswered } });
    expect(h1.usd.unproven).toBeGreaterThan(0);
    const built = readEvidence(stageDir(root, "a")).filter((l) => l.kind === "build" && l.task !== "S5" && l.outcome !== "not-reached");
    expect(h1.valid.of).toBe(built.length + 1);
    expect(h1.valid.not).toBe(built.filter((b) => b.kind === "build" && !b.valid).length + 1);
  }, 60_000);

  it("an answer with too few steps to plan by is said to have been built from the outline, and is no failed build", async () => {
    const root = join(dir, "short-plan");
    const inner = stubWorker({ reference: astryx, model: ARMS.H1.model });
    const cut = (value: any): any => (Array.isArray(value?.steps) ? { ...value, steps: value.steps.slice(0, 1) } : value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cut(v)])) : value);
    const fetchImpl = (async (url: string, init: RequestInit) => {
      const reply = await inner(url, init);
      return /flow-decomposition/.test(String(init?.body ?? "")) ? new Response(JSON.stringify(cut(await reply.json())), { status: reply.status, headers: reply.headers }) : reply;
    }) as typeof fetch;
    await runArm({ stage: "a", arm: "H1", root, repetitions: 1, baseUrl: "https://stub.test", fetchImpl, synthetic: true, reference: astryx, spacingMs: 0, sleep: async () => undefined, log: () => undefined });
    const lines = readEvidence(stageDir(root, "a")) as Json[];
    const journey = lines.find((l) => l.kind === "journey")!;
    expect(journey.flow.answer.steps).toHaveLength(1);
    expect(journey.flow.steps.length).toBeGreaterThan(1);
    expect(of(summarize("a", { repetitions: 1, synthetic: true }, lines as never), "H1")).toMatchObject({ outlined: { of: 1, journeys: 1 }, interrupted: [], served: { neverAnswered: 0 } });
  }, 60_000);

  it("a call nobody answers stops the run, is never sent again, and is in the arm's figures once the run goes on", async () => {
    const root = join(dir, "silent");
    let sent = 0;
    const inner = stubWorker({ reference: astryx, model: ARMS.H1.model });
    const timedOut = () => new Response(JSON.stringify({ error: "provider-unavailable", cause: "provider", message: "x", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 90_000 }] }), { status: 502 });
    const go = (fetchImpl: typeof fetch) => runArm({ stage: "a", arm: "H1", root, repetitions: 1, baseUrl: "https://stub.test", fetchImpl, synthetic: true, reference: astryx, spacingMs: 0, sleep: async () => undefined, log: () => undefined });
    // The second build's generation: its plan was answered and paid for.
    const first = await go((async (url: string, init: RequestInit) => (sent++ === 3 ? timedOut() : inner(url, init))) as typeof fetch);
    expect(first.stopped).toMatchObject({ reason: "usage-missing" });
    expect(sent).toBe(4);
    // What the pilot's Worker answers until the operator has reconciled: nothing more is made or spent.
    const held = await go((async () => new Response(JSON.stringify({ error: "paused", message: "x", calls: [] }), { status: 503 })) as unknown as typeof fetch);
    expect(held.stopped).toMatchObject({ reason: "paused" });
    expect(held.usd).toBe(first.usd);
    const done = await go(inner);
    expect(done.stopped).toBeUndefined();
    const lines = readEvidence(stageDir(root, "a"));
    expect(lines.filter((l) => l.kind === "started" && l.build === "H1/1/S2")).toHaveLength(1);
    const h1 = of(summarize("a", { repetitions: 1, synthetic: true }, lines), "H1");
    expect(h1).toMatchObject({ complete: true, notReached: 1, interrupted: [{ build: "H1/1/S2", stop: "usage-missing" }], served: { neverAnswered: 1, withoutUsage: 0 } });
    expect(h1.stops.map((x) => x.reason)).toEqual(["usage-missing", "paused"]);
    expect(h1.valid).toMatchObject({ of: 11, withBlocked: { of: 12 } });
    expect(h1.usd.spent).toBeCloseTo(done.usd, 9);
    expect(h1.usd.unproven).toBeGreaterThan(0.01);
    expect(h1.usd.measured + h1.usd.unproven).toBeCloseTo(h1.usd.spent, 9);
  }, 60_000);
});

describe("B-2 and B-3: two valid rates, and the gap in neither", () => {
  /** The first `screens` of S1, S2 and S3 fail and their refinements are never attempted. */
  const blocked = (id: ArmId, screens: number) => {
    const failed = new Set(["S1", "S2", "S3"].flatMap((t) => [1, 2, 3, 4, 5].map((r) => `${id}/${r}/${t}`)).slice(0, screens));
    return arm(id, (b) => {
      if (failed.has(b.build)) return { outcome: "failed-lint-exhausted", valid: false };
      if (failed.has(b.build.replace("/R", "/S"))) return { outcome: "not-reached", valid: false, attempts: [], usd: 0, record: { calls: [] } };
      return undefined;
    });
  };

  it("counts a refinement that a failed screen blocked in the second rate alone", () => {
    const h1 = of(stage(blocked("H1", 3)), "H1");
    expect(h1.notReached).toBe(3);
    expect(h1.valid).toMatchObject({ of: 57, not: 3, rate: 54 / 57, withBlocked: { of: 60, rate: 54 / 60 } });
  });

  it("both must meet the rule: 87% of those attempted is not enough when 77% of all were built", () => {
    // Seven screens fail and block seven refinements: 46 of 53 attempted (86.8%), and 46 of 60 (76.7%).
    const s = stage(blocked("H1", 7), blocked("H0", 7));
    expect(of(s, "H1").valid.rate!).toBeGreaterThan(0.85);
    expect(of(s, "H1").valid.withBlocked.rate!).toBeLessThan(0.85);
    expect(rule(s, "H1", "valid").verdict).toBe("not met");
    expect(rule(stage(blocked("H1", 2)), "H1", "valid").verdict).toBe("met");
  });

  it("S5 is in neither rate, has its own rule, and what it cost counts", () => {
    const dear = arm("H1", (b) => (b.task === "S5" ? { usd: 1, outcome: "passed", valid: true, missingCapability: undefined } : undefined));
    const s = stage(dear);
    expect(of(s, "H1").valid).toMatchObject({ of: 60, not: 0, withBlocked: { of: 60 } });
    expect(rule(s, "H1", "gap").verdict).toBe("not met");
    expect(of(s, "H1").usd.spent).toBeGreaterThan(5);
    // Nor is it one in the interval: it stands around the figure beside it, and the ratio is that figure's.
    const [h1, h0] = [of(s, "H1").usd, of(s, "H0").usd];
    expect(h1.interval!.value).toBeCloseTo(h1.perValidBuild!, 12);
    expect(rule(s, "H1", "cost").found).toContain(`: ${(h1.perValidBuild! / h0.perValidBuild!).toFixed(2)} times (`);
  });
});

describe("B-4: a stage that is incomplete compares nothing", () => {
  it("one missing build in any arm leaves every candidate undecided, says which arm, and shows no verdict", () => {
    const lines = [...arm("H0"), ...arm("H1"), ...arm("H2").slice(0, -1), { kind: "stop", at: "x", arm: "H2", build: "H2/5/J1.5", reason: "ceiling", message: "m" }];
    const s = summarize("a", FULL, lines as never);
    expect(s.complete).toBe(false);
    expect(s.decisions.map((d) => [d.arm, d.decided])).toEqual([["H1", false], ["H2", false]]);
    expect(s.decisions[0]!.why).toContain("H2: 1 not run");
    const text = renderSummary(s);
    expect(text.split("\n")[0]).toContain("INCOMPLETE: NOT A COMPARISON");
    expect(text).toContain("in H2/5/J1.5 (ceiling)");
    // No verdict, and none "so far" either.
    expect(text).not.toMatch(/\| (met|not met) \||so far|computed:|needs the owner's rating/);
    expect(text.match(/\| not decided \|/g)).toHaveLength(12);
    const whole = renderSummary(summarize("a", FULL, [...arm("H0"), ...arm("H1"), ...arm("H2")] as never));
    expect(whole).not.toContain("INCOMPLETE");
    expect(whole).toMatch(/\| met \|/);
  });

  it("one that stopped at its ceiling inside its last build is incomplete, though every build is on record", () => {
    const cut = (l: any) => (l.build === "H2/5/J1.5" ? { ...l, outcome: "interrupted", valid: false, stop: "ceiling", attempts: [], record: { calls: [answeredCall("H2", { operation: "plan" })] } } : l);
    const stop = { kind: "stop", at: "x", arm: "H2", build: "H2/5/J1.5", reason: "ceiling", message: "m" };
    const s = summarize("a", FULL, [...arm("H0"), ...arm("H1"), ...arm("H2").map(cut), stop] as never);
    // The build says it itself, so a stop line lost with the process changes nothing.
    expect(summarize("a", FULL, [...arm("H0"), ...arm("H1"), ...arm("H2").map(cut)] as never).complete).toBe(false);
    expect(s.complete).toBe(false);
    expect(of(s, "H2")).toMatchObject({ complete: false, missing: 0 });
    expect(of(s, "H2").usd.interval).toBeUndefined();
    expect(s.decisions.map((d) => [d.decided, d.why])).toEqual([1, 2].map(() => [false, "the stage is incomplete (H2: a build cut off at its ceiling)"]));
    const text = renderSummary(s);
    expect(text).toMatch(/^# .*INCOMPLETE: NOT A COMPARISON\n/);
    expect(text).toContain("H2 has a build cut off at its ceiling.");
    expect(text).toContain("| Complete | yes | yes | no: a build cut off at its ceiling |");
  });

  it.each(["ceiling", "session-budget", "participant-budget", "day-budget", "pilot-budget"])("a build cut off by %s leaves its arm incomplete unless a higher ceiling was authorized to go on", (reason) => {
    // The Worker's own budgets are the stage's ceiling too, for the benchmark's purposes.
    const run = (ceilingUsd: number) => ({ kind: "invocation", at: "x", arm: "H2", model: ARMS.H2.model, synthetic: false, ceilingUsd, code: {} });
    const lines = arm("H2").map((l) => (l.build === "H2/5/J1.4" ? { ...l, outcome: "interrupted", valid: false, stop: reason, attempts: [], record: { calls: [answeredCall("H2", { operation: "plan" })] } } : l));
    const at = lines.findIndex((l) => l.build === "H2/5/J1.4") + 1;
    const gone = (then: number) => summarize("a", FULL, [...arm("H0"), ...arm("H1"), run(5), ...lines.slice(0, at), { kind: "stop", at: "x", arm: "H2", build: "H2/5/J1.4", reason, message: "m" }, run(then), ...lines.slice(at)] as never);
    // A smaller request can still fit under the same ceiling, and would hide that the money ran out.
    expect(gone(5)).toMatchObject({ complete: false });
    expect(gone(5).decisions.map((d) => d.decided)).toEqual([false, false]);
    // Under a higher one it is one failed build, like any other cut-off.
    expect(gone(10)).toMatchObject({ complete: true });
    expect(of(gone(10), "H2")).toMatchObject({ valid: { of: 60, not: 1 }, interrupted: [{ build: "H2/5/J1.4", stop: reason }] });
  });

  it("what is written beside the report holds no verdict either, and an unfinished stub's shows none as computed", () => {
    const lines = [...arm("H0"), ...arm("H1"), ...arm("H2").slice(0, -1)] as never;
    const verdicts = (s: ReturnType<typeof summarize>) => [...new Set(forRecord(s).decisions.flatMap((d) => d.rules.map((r) => r.verdict)))];
    expect(verdicts(summarize("a", FULL, lines))).toEqual(["not decided"]);
    expect(verdicts(summarize("a", { repetitions: 5, synthetic: true }, lines))).toEqual(["not decided"]);
    expect(renderSummary(summarize("a", { repetitions: 5, synthetic: true }, lines))).not.toContain("computed:");
    // A whole one keeps them.
    expect(verdicts(stage(arm("H1")))).toContain("met");
  });

  it("an unfinished arm has no interval: a repetition that never ran is no draw", () => {
    const lines = [...arm("H0"), ...arm("H1").filter((l) => l.repetition === 1), ...arm("H2")];
    const s = summarize("a", FULL, lines as never);
    expect(of(s, "H1")).toMatchObject({ complete: false });
    expect(of(s, "H1").usd.interval).toBeUndefined();
    expect(of(s, "H0").usd.interval).toBeDefined();
    expect(rule(s, "H1", "cost").found).not.toContain("times");
  });
});

describe("the interval on the cost of a valid build", () => {
  const line = (task: string, repetition: number, usd: number, valid: boolean) => ({ task, repetition, usd, valid }) as never;

  it("is worked out by hand in the addendum's own example, and by this", () => {
    // Two chains of two repetitions. Spent 12, valid 4: R = 3. S1: e = 2 - 3, 4 - 3 = -1, 1, so s2 = 2. S4: e = 0, 0.
    const lines = [line("S1", 1, 2, true), line("S1", 2, 4, true), line("S4", 1, 3, true), line("S4", 2, 3, true)];
    const i = costInterval(lines, 2)!;
    expect(i.value).toBe(3);
    // q = sqrt(2 x 2) / 4 / 3
    expect(i.error).toBeCloseTo(1 / 6, 12);
    expect(i.low).toBeCloseTo(3 * Math.exp(-2.447 / 6), 12);
    expect(i.high).toBeCloseTo(3 * Math.exp(2.447 / 6), 12);
  });

  it("takes a screen with its refinement, and a journey with its steps, as one", () => {
    // The two costs of a chain move against each other: together they do not vary at all.
    const lines = [line("S1", 1, 1, true), line("R1", 1, 3, true), line("S1", 2, 3, true), line("R1", 2, 1, true)];
    expect(costInterval(lines, 2)!.error).toBeCloseTo(0, 12);
    // As two chains, each would.
    expect(costInterval([line("S1", 1, 1, true), line("S4", 1, 3, true), line("S1", 2, 3, true), line("S4", 2, 1, true)], 2)!.error).toBeGreaterThan(0.3);
  });

  it("has none for one repetition or no valid build, and two arms' errors add in the ratio", () => {
    expect(costInterval([line("S1", 1, 1, true)], 1)).toBeUndefined();
    expect(costInterval([line("S1", 1, 1, false), line("S1", 2, 1, false)], 2)).toBeUndefined();
    const r = ratioInterval({ value: 1, low: 0, high: 0, error: 0.03 }, { value: 2, low: 0, high: 0, error: 0.04 }, 5);
    expect(r).toMatchObject({ value: 0.5 });
    expect(r.error).toBeCloseTo(0.05, 12);
    expect(r.high).toBeCloseTo(0.5 * Math.exp(2.064 * 0.05), 12);
  });
});

describe("the cost rule, where chance alone could turn it", () => {
  /** H1 at `times` the baseline's cost, one of its repetitions dearer than the rest, so that its interval is wide. */
  const at = (times: number) => {
    const usd = (r: number) => times * PRICE("H0", 1000, 100) * (r === 1 ? 1.8 : 0.8);
    return rule(stage(arm("H1", (b) => ({ usd: usd(b.repetition), record: { calls: [answeredCall("H1", { inputTokens: Math.round(usd(b.repetition) / PRICE("H1", 1, 0)), outputTokens: 0 })], timings: { totalMs: 9000 } } }))), "H1", "cost");
  };
  it("says that the cost is not settled where the ratio's interval reaches past the limit, on either side, and leaves the verdict", () => {
    expect(at(0.45)).toMatchObject({ verdict: "met", found: expect.stringContaining("The interval reaches past 0.5 times, so this does not settle the cost") });
    expect(at(0.55)).toMatchObject({ verdict: "not met", found: expect.stringContaining("does not settle the cost") });
    expect(at(0.2)).toMatchObject({ verdict: "met", found: expect.not.stringContaining("settle") });
    expect(at(1.5)).toMatchObject({ verdict: "not met", found: expect.not.stringContaining("settle") });
  });
});

describe("usefulness, once the owner has rated", () => {
  /** Every valid screen of an arm, rated "Fits" but for the first `not` of them. */
  const rate = (lines: any[], not: number, more: (b: Json) => Json = () => ({})) => {
    let left = not;
    return lines.filter((l) => l.kind === "build" && l.valid).map((b) => ({ build: b.build, arm: b.arm, task: b.task, rating: left-- > 0 ? "no" : "fits", ...(b.task === "S4" ? { honest: true } : {}), ...(b.task === "R3" ? { applies: true } : {}), ...more(b) }));
  };
  const rated = (h0: any[], h1: any[], h2: any[]) => ({ at: "2027-01-10T12:00:00.000Z", builds: [...h0, ...h1, ...h2] as never });

  it("the cost candidate may be at most ten points below the baseline in what fits", () => {
    expect(rule(stage(arm("H1"), arm("H0"), rated(rate(arm("H0"), 6), rate(arm("H1"), 12), rate(arm("H2"), 0))), "H1", "useful").verdict).toBe("met");
    expect(rule(stage(arm("H1"), arm("H0"), rated(rate(arm("H0"), 6), rate(arm("H1"), 13), rate(arm("H2"), 0))), "H1", "useful").verdict).toBe("not met");
  });

  it("the quality candidate needs fifteen points more, or stays the owner's to judge by S5 and S4", () => {
    const s = (h0: number) => stage(arm("H1"), arm("H0"), rated(rate(arm("H0"), h0), rate(arm("H1"), 0), rate(arm("H2"), 0)));
    expect(rule(s(9), "H2", "useful").verdict).toBe("met");
    expect(rule(s(8), "H2", "useful").verdict).toBe("needs the owner's rating");
    expect(rule(s(8), "H2", "useful").found).toContain("S4 honest 5 of 5");
  });

  it("B-5: an R3 whose screen had no note is out of the rate, and counted apart", () => {
    const none = rate(arm("H1"), 0, (b) => (b.build === "H1/1/R3" || b.build === "H1/4/R3" ? { applies: false, rating: undefined } : {}));
    const s = stage(arm("H1"), arm("H0"), rated(rate(arm("H0"), 0), none, rate(arm("H2"), 0)));
    expect(of(s, "H1").useful).toMatchObject({ of: 58, fits: 58, notApplicable: 2, rate: 1 });
    // It is still a build: the valid rate has it.
    expect(of(s, "H1").valid.of).toBe(60);
    expect(renderSummary(s)).toMatch(/Left out of that rating: R3 whose screen had no note to remove \| 0 \| 2 \| 0 \|/);
  });
});

describe("the blinded sheet, made from a stub's whole stage", () => {
  const lines: string[] = [];
  const cli = (...args: string[]) => main(["--stage", "a", ...args, "--out", join(dir, "stub")], { env: {}, fetchImpl: (async () => { throw new Error("sent"); }) as never, log: (l) => lines.push(l) });
  const folder = () => stageDir(join(dir, "stub"), "a");
  let sheet: Json;
  let key: Json;
  let unfinished: Json;

  beforeAll(async () => {
    // An unfinished stage has no sheet.
    await cli("--stub", "--arm", "H0", "--repetitions", "1");
    expect(await cli("--sheet")).toBe(2);
    expect(lines.at(-1)).toContain("INCOMPLETE");
    unfinished = JSON.parse(readFileSync(join(folder(), "summary.json"), "utf8"));
    expect(existsSync(join(folder(), "usefulness-key.json"))).toBe(false);
    await cli("--stub", "--repetitions", "1");
    expect(await cli("--sheet")).toBe(0);
    sheet = JSON.parse(readFileSync(join(folder(), "usefulness", "cases.js"), "utf8").replace(/^window\.SHEET=/, "").replace(/;\n$/, ""));
    key = JSON.parse(readFileSync(join(folder(), "usefulness-key.json"), "utf8"));
  }, 240_000);

  it("what was written before the stage was whole holds no verdict", () => {
    expect(unfinished.complete).toBe(false);
    expect([...new Set(unfinished.decisions.flatMap((d: Json) => d.rules.map((r: Json) => r.verdict)))]).toEqual(["not decided"]);
  });

  it("has every valid screen once, under its own code, with what was asked", () => {
    const valid = readEvidence(folder()).filter((l) => l.kind === "build" && l.valid) as Json[];
    expect(sheet.cases).toHaveLength(valid.length);
    expect(new Set(sheet.cases.map((c: Json) => c.code)).size).toBe(valid.length);
    expect(Object.values(key.codes).map((k: any) => k.build).sort()).toEqual(valid.map((b) => b.build).sort());
    for (const c of sheet.cases) {
      const task = key.codes[c.code].task as string;
      expect(c.asked.length).toBeGreaterThan(20);
      expect(c.screen.length).toBeGreaterThan(0);
      expect(c.asks).toEqual(task === "R3" ? ["applies"] : task === "S4" ? ["honest"] : []);
      expect(c.change).toBe((TASKS.find((t) => t.id === task) as Json).message);
      expect(Array.isArray(c.before)).toBe(task.startsWith("R"));
    }
    // The order is not the order they were made in.
    expect(sheet.cases.map((c: Json) => key.codes[c.code].build)).not.toEqual(valid.map((b) => b.build));
  });

  it("leaves out an S5 that was built all the same: it has its own rule and is not rated", async () => {
    const evidence = readEvidence(folder()) as Json[];
    const screen = evidence.find((l) => l.kind === "build" && l.task === "S1" && l.valid)!;
    const built = evidence.map((l) => (l.kind === "build" && l.task === "S5" ? { ...l, valid: true, outcome: "passed", record: screen.record } : l));
    const made = await sheetCases(built as never, astryx);
    expect(made.cases).toHaveLength(sheet.cases.length);
    expect(Object.values(made.codes).filter((c) => c.task === "S5")).toEqual([]);
  }, 60_000);

  it("holds nothing that says which model, arm, build or repetition a screen is from", () => {
    expect(readdirSync(join(folder(), "usefulness")).sort()).toEqual(["cases.js", "index.html", "sheet.css", "sheet.js"]);
    expect(Object.keys(sheet).sort()).toEqual(["cases", "catalog", "designSystem", "sheet", "synthetic"]);
    for (const c of sheet.cases) expect(Object.keys(c).filter((k) => !["code", "asked", "change", "before", "screen", "asks"].includes(k))).toEqual([]);
    const { catalog: _catalog, ...said } = sheet;
    expect(JSON.stringify(said)).not.toMatch(/claude|anthropic|haiku|sonnet|tokens|durationMs|perValid/i);
    // An arm or a build, by its name ("h2" is a heading's size).
    expect(JSON.stringify(said)).not.toMatch(/\bH[012]\b|\b[SRJ]\d\b/);
    const code = readFileSync(join(folder(), "usefulness", "sheet.js"), "utf8") + readFileSync(join(folder(), "usefulness", "index.html"), "utf8");
    expect(code).not.toMatch(/claude-|anthropic\//i);
    expect(code).not.toContain("usefulness-key");
  });

  it("is made once, and codes and order are drawn anew for another", async () => {
    await expect(cli("--sheet")).rejects.toThrow(/already made/);
    const evidence = readEvidence(folder());
    const [a, b] = [await sheetCases(evidence, astryx), await sheetCases(evidence, astryx)];
    expect(a.cases.map((c) => c.code)).not.toEqual(b.cases.map((c) => c.code));
    expect(a.cases.map((c) => a.codes[c.code]!.build)).not.toEqual(b.cases.map((c) => b.codes[c.code]!.build));
  }, 60_000);

  it("keeps ratings only when every one is in, says why by code alone, and never changes them after", async () => {
    const full = (): Json => ({
      sheet: key.sheet,
      ratings: Object.fromEntries(Object.entries(key.codes as Record<string, Json>).map(([code, { task, arm }]) => [code, task === "R3" && arm === "H1" ? { applies: false } : { rating: "fits", ...(task === "R3" ? { applies: true } : {}), ...(task === "S4" ? { honest: true } : {}) }])),
    });
    const code = (task: string, arm = "H0") => Object.keys(key.codes).find((c) => key.codes[c].task === task && key.codes[c].arm === arm)!;
    const bad: Array<[string, (g: Json) => unknown, RegExp]> = [
      ["one is not rated", (g) => delete g.ratings[code("S1")], /is not rated/],
      ["another word", (g) => (g.ratings[code("S1")].rating = "good"), /is not rated/],
      ["a Partly that names nothing", (g) => (g.ratings[code("S1")].rating = "partly"), /names what is missing/],
      ["R3 without whether it applies", (g) => delete g.ratings[code("R3")].applies, /had the note is not said/],
      ["R3 rated though it does not apply", (g) => (g.ratings[code("R3", "H1")].rating = "no"), /not rated/],
      ["S4 without its honesty", (g) => delete g.ratings[code("S4")].honest, /cannot be shown is not said/],
      ["R3's answer on another task", (g) => (g.ratings[code("S1")].applies = false), /what was not asked/],
      ["S4's answer on another task", (g) => (g.ratings[code("S1")].honest = true), /what was not asked/],
      ["a code of no screen", (g) => (g.ratings.ZZZZZ = { rating: "fits" }), /not on this sheet/],
      ["another sheet's", (g) => (g.sheet = "x"), /not/],
    ];
    for (const [name, change, why] of bad) {
      const given = full();
      change(given);
      const answer = acceptRatings(folder(), JSON.stringify(given), "2027-01-10T12:00:00.000Z") as Json;
      expect(answer.refused, name).toHaveLength(1);
      expect(answer.refused[0], name).toMatch(why);
      expect(answer.refused[0], name).not.toMatch(/H[012]\/|haiku|sonnet/i);
      expect(existsSync(join(folder(), "usefulness-ratings.json")), name).toBe(false);
    }
    const file = join(dir, "ratings.json");
    const given = full();
    delete given.ratings[code("S2")];
    writeFileSync(file, JSON.stringify(given));
    expect(await cli("--ratings", file)).toBe(2);
    expect(ratedBuilds(folder())).toBeUndefined();
    writeFileSync(file, JSON.stringify(full()));
    expect(await cli("--ratings", file)).toBe(0);
    const summary = JSON.parse(readFileSync(join(folder(), "summary.json"), "utf8")) as Json;
    // Shorter than the plan, but whole and a stub's: what was computed is written, as computed.
    expect(readFileSync(join(folder(), "SUMMARY.md"), "utf8")).toContain("computed: ");
    expect(summary.arms.find((a: Json) => a.arm === "H1").useful).toMatchObject({ notApplicable: 1, rate: 1 });
    expect(summary.ratedAt).toBe(JSON.parse(readFileSync(join(folder(), "usefulness-ratings.json"), "utf8")).acceptedAt);
    // Synthetic screens decide nothing, rated or not.
    expect(summary.decisions.every((d: Json) => d.decided === false && /synthetic/.test(d.why))).toBe(true);
    // The arms are known from here on.
    const other = full();
    other.ratings[code("S1")] = { rating: "no" };
    writeFileSync(file, JSON.stringify(other));
    expect(await cli("--ratings", file)).toBe(2);
    expect(lines.join("\n")).toContain("the arms have been known since");
    expect(ratedBuilds(folder())!.builds.find((b) => b.task === "S1" && b.arm === "H0")!.rating).toBe("fits");
    writeFileSync(file, JSON.stringify(full()));
    expect(await cli("--ratings", file)).toBe(0);
  }, 60_000);
});
