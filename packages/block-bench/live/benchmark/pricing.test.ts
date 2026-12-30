/**
 * What the harness holds a reply of the pilot Worker to: the Worker's own prices and bounds for the model chosen, its
 * refusals, and the calls it holds. No network and no model.
 */
import { describe, expect, it } from "vitest";
import { boundNanos, inputBound, priceNanos } from "../../../../apps/composer/worker/pilot/cost.mjs";
import { MODELS } from "../../../../apps/composer/worker/pilot/config.mjs";
import { REFUSALS } from "../../../../apps/composer/worker/pilot/refusals.mjs";
import { guidedSystem } from "../../../../apps/composer/worker/propose.mjs";
import { createCallRecorder, type ModelCallRecord } from "@dspack-studio/composer-core";
import { absoluteUsd, HAIKU_45, reportedUsd, REQUEST_USD_BOUND, toNanos, worstCaseUsd } from "../cost";
import { RunHalted } from "../integrity";
import { createPacer, UnboundedReply } from "../pacing";
import { openPilotLedger, readPilotLedger } from "../pilot/ledger";
import { createHostedProvider } from "../providers/hosted";
import { createMeter, HarnessError } from "../providers/types";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PILOT_REFUSALS, pilotPricing, pilotProvider, SessionRefused } from "./pricing";

const HAIKU_4 = "anthropic/claude-haiku-4.5";
const HAIKU_5 = "anthropic/claude-haiku-5.5";
const SONNET = "anthropic/claude-sonnet-5.6";
const request = (bytes = 100) => ({ system: "s".repeat(bytes), messages: [{ role: "user" as const, content: "goal" }], jsonSchema: { type: "object" } });
const boundOf = (model: string, r: ReturnType<typeof request>) => inputBound(model, { system: guidedSystem(r.system, r.jsonSchema), messages: r.messages })!;
const call = (inputTokens: number | undefined, outputTokens: number | undefined, model?: string, outcome: ModelCallRecord["outcome"] = "ok"): ModelCallRecord => ({ operation: "generate", source: "provider", outcome, ...(inputTokens !== undefined ? { inputTokens } : {}), ...(outputTokens !== undefined ? { outputTokens } : {}), ...(model ? { model } : {}) });

describe("the default prices are today's", () => {
  it("is Claude Haiku 4.5 as every recorded run priced it", () => {
    const r = request();
    expect(HAIKU_45.model).toBe(HAIKU_4);
    expect(HAIKU_45.worstCaseUsd(r, 2)).toBe(worstCaseUsd(r, 2));
    expect(HAIKU_45.headroomUsd(0.01)).toBe(REQUEST_USD_BOUND);
    expect([HAIKU_45.unverifiedUsd(0.01, 1, true), HAIKU_45.unverifiedUsd(0.01, 1, false)]).toEqual([absoluteUsd(1), REQUEST_USD_BOUND]);
    expect(HAIKU_45.reportedUsd([call(1000, 200)])).toBe(reportedUsd([call(1000, 200)]));
  });
});

describe("the pilot's prices are the pilot Worker's", () => {
  it.each(Object.keys(MODELS))("%s: a request is priced at both its calls' bounds, and admitted on that", (model) => {
    const r = request(50_000);
    const pricing = pilotPricing(model);
    expect(toNanos(pricing.worstCaseUsd(r, 2))).toBe(2 * boundNanos(model, boundOf(model, r)));
    expect(pricing.headroomUsd(0.25)).toBe(0.25);
    expect(pricing.unverifiedUsd(0.25, 2, false)).toBe(0.25);
  });

  it("takes no model that is not on the Worker's list", () => {
    expect(() => pilotPricing("anthropic/claude-opus-5.6")).toThrow(/not on the pilot Worker's list/);
  });

  it("prices Haiku 5.5 on each side of its step, call by call", () => {
    const pricing = pilotPricing(HAIKU_5);
    expect(toNanos(pricing.reportedUsd([call(100_000, 10, HAIKU_5)]))).toBe(100_000 * 105 + 10 * 525);
    expect(toNanos(pricing.reportedUsd([call(100_001, 10, HAIKU_5)]))).toBe(100_001 * 525 + 10 * 2625);
    // Two calls below the step are never priced as one call above it.
    expect(toNanos(pricing.reportedUsd([call(60_000, 10, HAIKU_5), call(60_000, 10, HAIKU_5)]))).toBe(2 * priceNanos(HAIKU_5, 60_000, 10));
    // A prompt whose bytes could pass the step is reserved past it.
    const long = request(120_000);
    expect(boundOf(HAIKU_5, long)).toBeGreaterThan(100_000);
    expect(toNanos(pricing.worstCaseUsd(long, 1))).toBe(boundOf(HAIKU_5, long) * 525 + 16_384 * 2625);
  });

  it("counts thinking inside the output: up to the max_tokens sent is priced as output, and one token more is past the bound", () => {
    const pricing = pilotPricing(SONNET);
    const r = request();
    expect(pricing.withinReservation(r, call(50, 16_384, SONNET))).toBe(true);
    expect(toNanos(pricing.reportedUsd([call(50, 16_384, SONNET)]))).toBe(50 * 2100 + 16_384 * 10_500);
    expect(pricing.withinReservation(r, call(50, 16_385, SONNET))).toBe(false);
    expect(pricing.pastModelLimits(call(50, 16_385, SONNET))).toBe(true);
    // Haiku 4.5 is sent less room.
    expect(pilotPricing(HAIKU_4).withinReservation(r, call(50, 8193, HAIKU_4))).toBe(false);
  });

  it("proves nothing from another model, a missing figure, a zero, or an input past the bound", () => {
    const pricing = pilotPricing(HAIKU_5);
    const r = request();
    expect(pricing.withinReservation(r, call(50, 5, "claude-haiku-5-5-20261101"))).toBe(true);
    expect(pricing.withinReservation(r, call(50, 5, HAIKU_4))).toBe(false);
    expect(pricing.withinReservation(r, call(50, undefined, HAIKU_5))).toBe(false);
    expect(pricing.withinReservation(r, call(50, 0, HAIKU_5))).toBe(false);
    expect(pricing.withinReservation(r, call(boundOf(HAIKU_5, r) + 1, 5, HAIKU_5))).toBe(false);
  });

  it("gives no price to a request nothing bounds", () => {
    const r = { ...request(), messages: [{ role: "user" as const, content: [{ type: "image" }] as never }] };
    expect(() => pilotPricing(HAIKU_4).worstCaseUsd(r, 2)).toThrow(UnboundedReply);
  });
});

it("knows every refusal the pilot Worker adds, with its status", () => {
  expect(PILOT_REFUSALS).toEqual(Object.fromEntries(Object.entries(REFUSALS as Record<string, { status: number }>).map(([code, { status }]) => [code, status])));
});

describe("a reply of the pilot Worker", () => {
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const good = (model = HAIKU_5) => reply(200, { json: { a: 1 }, raw: "{}", model, usage: { inputTokens: 40, outputTokens: 9 }, calls: [{ inputTokens: 40, outputTokens: 9, model, outcome: "ok", durationMs: 1 }] });
  const refused = (code: string, calls: unknown[] = []) => reply(PILOT_REFUSALS[code]!, { error: code, message: code, calls, usage: calls.length ? { inputTokens: 40, outputTokens: 9 } : null });
  const spentCall = { inputTokens: 40, outputTokens: 9, model: HAIKU_5, outcome: "unusable-output", durationMs: 1 };

  async function send(replies: Array<() => Response>, model = HAIKU_5) {
    const file = join(mkdtempSync(join(tmpdir(), "h7-")), "requests.jsonl");
    let posted = 0;
    const pacer = createPacer({ maxRequests: 50, spacingMs: 0, backoffMs: [0, 0], sleep: async () => undefined });
    pacer.ledger = openPilotLedger(file, { cap: 50, capUsd: 5 }, "t", { unsettled: 0, unpriced: 5 });
    let served: string | undefined;
    pacer.served = { get id() { return served; }, record: (id) => { served = id; } };
    const provider = pilotProvider({ baseUrl: "https://pilot.test", model, pacer, fetchImpl: (async () => replies[Math.min(posted++, replies.length - 1)]!()) as typeof fetch });
    const recorder = createCallRecorder();
    const outcome = await provider.surfaceAdapter({ recorder, meter: createMeter(), refinement: false }).generate(request()).then((value: unknown) => ({ value }), (error: unknown) => ({ error }));
    return { ...(outcome as { value?: unknown; error?: any }), posted, calls: recorder.calls, nanos: readPilotLedger(file, { unsettled: 0, unpriced: 5 }).nanos };
  }
  const priced = 2 * boundNanos(HAIKU_5, boundOf(HAIKU_5, request()));

  it("from the model asked for, inside its bound, costs what it reported", async () => {
    const { value, nanos } = await send([() => good()]);
    expect(value).toBeDefined();
    expect(nanos).toBe(priceNanos(HAIKU_5, 40, 9));
  });

  it.each(Object.keys(REFUSALS as object).filter((c) => c !== "rate-limited"))("%s, before any call: nothing is charged, nothing is tried again, and the run stops", async (code) => {
    const { error, posted, nanos } = await send([() => refused(code)]);
    expect(error).toBeInstanceOf(SessionRefused);
    expect(error.code).toBe(code);
    expect([posted, nanos]).toEqual([1, 0]);
  });

  it("a refusal of the parse retry keeps the first call's cost, and stops the run", async () => {
    const { error, nanos, calls } = await send([() => refused("session-budget", [spentCall])]);
    expect(error).toBeInstanceOf(SessionRefused);
    expect(nanos).toBe(priceNanos(HAIKU_5, 40, 9));
    expect(calls).toHaveLength(1);
  });

  it("the Worker's own rate limit is waited out, and stops the run when it lasts", async () => {
    expect(await send([() => refused("rate-limited"), () => good()])).toMatchObject({ posted: 2, nanos: priceNanos(HAIKU_5, 40, 9) });
    const { error, posted, nanos } = await send([() => refused("rate-limited")]);
    expect(error).toBeInstanceOf(SessionRefused);
    expect([posted, nanos]).toEqual([3, 0]);
  });

  it("a busy gateway is not taken to be free: its call is held at the bound and the run stops", async () => {
    const busy = () => reply(503, { error: "busy", message: "busy", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 1 }] });
    const { error, posted, nanos } = await send([busy]);
    expect(error).toBeInstanceOf(RunHalted);
    expect(posted).toBe(1);
    expect(nanos).toBe(priced);
  });

  it("the model's own refusal is an ordinary failed answer with its one call", async () => {
    const declined = () => reply(502, { error: "declined", cause: "unusable-output", message: "declined", usage: { inputTokens: 40, outputTokens: 9 }, calls: [spentCall] });
    const { error, nanos } = await send([declined]);
    expect(error).toBeInstanceOf(HarnessError);
    expect(error).not.toBeInstanceOf(SessionRefused);
    expect(error.kind).toBe("output");
    expect(nanos).toBe(priceNanos(HAIKU_5, 40, 9));
  });

  it.each([
    ["another model", () => good(HAIKU_4), "model-family"],
    ["no usage", () => reply(200, { json: {}, raw: "{}", model: HAIKU_5, usage: null, calls: [{ inputTokens: null, outputTokens: null, model: HAIKU_5, outcome: "ok", durationMs: 1 }] }), "usage-missing"],
  ])("%s stops the run, charged at the request's bound", async (_name, answer, condition) => {
    const { error, nanos } = await send([answer]);
    expect(error).toBeInstanceOf(RunHalted);
    expect(error.condition).toBe(condition);
    expect(error.message).not.toContain("not Claude Haiku 4.5 (");
    expect(nanos).toBe(priced);
  });

  it("without the pilot's prices and refusals, the provider is today's: another model stops it and a pilot refusal is unverified", async () => {
    const pacer = createPacer({ maxRequests: 5, spacingMs: 0, backoffMs: [], sleep: async () => undefined });
    const adjusted: number[] = [];
    pacer.ledger = { cap: 5, sent: 0, capUsd: 50, usd: 0, record: () => undefined, adjust: (usd) => void adjusted.push(usd) };
    const provider = createHostedProvider({ baseUrl: "https://example.test", pacer, fetchImpl: (async () => refused("session-budget")) as typeof fetch });
    await expect(provider.surfaceAdapter({ recorder: createCallRecorder(), meter: createMeter(), refinement: false }).generate(request())).rejects.toBeInstanceOf(HarnessError);
    expect(adjusted[0]).toBeGreaterThan(0);
  });
});
