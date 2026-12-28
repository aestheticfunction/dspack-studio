/** The pure parts: what a call can cost, what an answer proves, when the switch is on, and what a refusal says (H-2 to H-5). */
import { describe, expect, it } from "vitest";
import { HAIKU, HOUR, answer, pure } from "./harness.mjs";

const { BASELINE, GATEWAYS, MODELS, PURPOSES, REFUSALS, billed, boundNanos, hostedTarget, hostedWindow, inputBound, loggedNanos, priceNanos } = await pure();
const HAIKU55 = "anthropic/claude-haiku-5.5";
const SONNET = "anthropic/claude-sonnet-5.6";
const usd = (nanos) => nanos / 1e9;
const input = (system, ...contents) => ({ system, messages: contents.map((content) => ({ role: "user", content })) });

describe("what a call can cost", () => {
  it("prices: the providers' list prices with 5% on credits, for each listed model", () => {
    expect(usd(priceNanos(HAIKU, 1e6, 1e6))).toBeCloseTo((1 + 5) * 1.05, 9);
    expect(usd(priceNanos(SONNET, 1e6, 1e6))).toBeCloseTo((2 + 10) * 1.05, 9);
    expect(usd(priceNanos(HAIKU55, 1e5, 1e6))).toBeCloseTo((0.01 + 0.5) * 1.05, 9);
  });

  it("prices: Haiku 5.5 costs five times as much, input and output, one token past its price step, and the bound sees the step coming", () => {
    expect(priceNanos(HAIKU55, 100_001, 1000)).toBe(100_001 * 525 + 1000 * 2625);
    expect(boundNanos(HAIKU55, 100_001) / boundNanos(HAIKU55, 100_000)).toBeCloseTo(5, 3);
  });

  it("bound: every byte the model reads is at most a token, with framing for the call and each message", () => {
    expect(inputBound(HAIKU, input("abc", "déf"))).toBeGreaterThanOrEqual(3 + 4 + 1000);
    const many = inputBound(HAIKU, input("", ...Array(1000).fill("")));
    expect(many - inputBound(HAIKU, input(""))).toBeGreaterThanOrEqual(4 * 1000);
    // One character that becomes eighteen when a tokenizer normalizes it.
    expect(inputBound(HAIKU, input("\uFDFA".repeat(100))) - inputBound(HAIKU, input(""))).toBeGreaterThanOrEqual(new TextEncoder().encode("\uFDFA".normalize("NFKC")).length * 100);
  });

  it("bound: never past the context window, and none for a model not listed or for anything but text", () => {
    expect(inputBound(HAIKU, input("x".repeat(500_000)))).toBe(MODELS[HAIKU].contextTokens);
    expect(inputBound(SONNET, input("x".repeat(500_000)))).toBeGreaterThan(500_000);
    expect(inputBound("anthropic/claude-opus-5.6", input("x"))).toBeUndefined();
    expect(inputBound("toString", input("x"))).toBeUndefined();
    for (const message of [{ role: "user", content: [{ type: "text", text: "x" }] }, { role: "system", content: "x" }, { role: "user", content: "x", cache_control: {} }, null]) expect(inputBound(HAIKU, { system: "s", messages: [message] })).toBeUndefined();
  });

  it("bound: thinking is output, and is inside the max_tokens reserved for", () => {
    for (const id of Object.keys(MODELS)) expect(boundNanos(id, 1000)).toBe(priceNanos(id, 1000, MODELS[id].maxOutputTokens));
    expect(MODELS[HAIKU55].maxOutputTokens).toBeGreaterThan(MODELS[HAIKU].maxOutputTokens);
    expect(billed(HAIKU55, 5000, { model: "claude-haiku-5-5", usage: { input_tokens: 4000, output_tokens: 16_384, output_tokens_details: { thinking_tokens: 12_000 } } })).toEqual({ inputTokens: 4000, outputTokens: 16_384, served: "claude-haiku-5-5" });
    expect(billed(HAIKU55, 5000, { model: "claude-haiku-5-5", usage: { input_tokens: 4000, output_tokens: 16_385 } })).toMatchObject({ hold: "over-bound" });
  });
});

describe("what an answer proves", () => {
  it.each([
    ["usage-missing", { usage: undefined }],
    ["usage-missing", { usage: { input_tokens: 10 } }],
    ["usage-missing", { usage: { input_tokens: 10.5, output_tokens: 1 } }],
    ["usage-missing", { usage: { input_tokens: "10", output_tokens: 1 } }],
    ["usage-missing", { usage: { input_tokens: 0, output_tokens: 1 } }],
    ["model-not-named", { model: "" }],
    ["other-model", { model: "claude-haiku-4-5-fast" }],
    ["other-model", { model: "anthropic/claude-haiku-5.5" }],
    ["over-bound", { usage: { input_tokens: 5001, output_tokens: 1 } }],
    ["other-billing", { usage: { input_tokens: 10, output_tokens: 1, cache_read_input_tokens: 5 } }],
    ["other-billing", { usage: { input_tokens: 10, output_tokens: 1, server_tool_use: { web_search_requests: 1 } } }],
    ["other-billing", { usage: { input_tokens: 10, output_tokens: 1, service_tier: "priority" } }],
    ["other-billing", { usage: { input_tokens: 10, output_tokens: 1, inference_geo: "us" } }],
  ])("%s: %o", (hold, over) => {
    expect(billed(HAIKU, 5000, answer(over)).hold).toBe(hold);
  });

  it("a plain, complete report settles, with the zeroes a provider writes beside it", () => {
    const usage = { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0 }, service_tier: "standard", inference_geo: "not_available" };
    expect(billed(HAIKU, 5000, answer({ usage }))).toEqual({ inputTokens: 1000, outputTokens: 500, served: "claude-haiku-4-5-20251001" });
    expect(billed(HAIKU, 5000, null).hold).toBe("model-not-named");
  });

  it("the gateway's list price, with the fee, is the ledger's figure to within a rounding", () => {
    expect(Math.abs(loggedNanos((1000 * 1 + 500 * 5) / 1e6) - priceNanos(HAIKU, 1000, 500))).toBeLessThanOrEqual(1);
  });
});

describe("what configuration may choose", () => {
  const now = Date.parse("2027-01-10T10:00:00Z");
  const on = (HOSTED_AI_UNTIL, HOSTED_AI = "on") => hostedWindow({ HOSTED_AI, HOSTED_AI_UNTIL }, now);
  it("the switch: on only with an exact UTC end time, ahead, by at most three hours", () => {
    expect(on("2027-01-10T13:00:00Z")).toEqual({ open: true, until: now + 3 * HOUR });
    for (const [until, reason] of [["2027-01-10T13:00:01Z", "too-long"], ["2027-01-10T10:00:00Z", "ended"], ["2026-12-01T10:00:00Z", "ended"], ["", "no-end-time"], [undefined, "no-end-time"], ["2027-01-10T11:00:00", "no-end-time"], ["2027-01-10T11:00:00+00:00", "no-end-time"], ["2027-02-31T11:00:00Z", "no-end-time"], [" 2027-01-10T11:00:00Z", "no-end-time"], [now + HOUR, "no-end-time"]]) expect(on(until), String(until)).toEqual({ open: false, reason });
    for (const value of [undefined, "", "off", "ON", "true", " on", true]) expect(hostedWindow({ HOSTED_AI: value, HOSTED_AI_UNTIL: "2027-01-10T11:00:00Z" }, now)).toEqual({ open: false, reason: "switch-off" });
  });

  it("the model and the gateway: only from the closed lists, and never the shared gateway", () => {
    expect(hostedTarget({ HOSTED_MODEL: HAIKU, HOSTED_GATEWAY: "composer-pilot-a" })).toEqual({ model: HAIKU, gateway: "composer-pilot-a" });
    for (const env of [{}, { HOSTED_MODEL: HAIKU }, { HOSTED_MODEL: HAIKU, HOSTED_GATEWAY: "ds-ai-gateway" }, { HOSTED_MODEL: "anthropic/claude-opus-5.6", HOSTED_GATEWAY: "composer-pilot-a" }, { HOSTED_MODEL: "constructor", HOSTED_GATEWAY: "composer-pilot-a" }]) expect(hostedTarget(env)).toBeUndefined();
    expect([BASELINE, Object.keys(MODELS), GATEWAYS]).toEqual([HAIKU, [HAIKU, HAIKU55, SONNET], ["composer-pilot-a"]]);
  });

  it("the budgets are the owner's (D-5, D-8), and a pilot session can use the baseline only (D-6)", () => {
    expect(PURPOSES.pilot).toEqual({ session: 4e9, participant: 8e9, day: 8e9, total: 30e9, models: [HAIKU], operatorOnly: false, people: 5, days: 21 });
    expect([PURPOSES["benchmark-a"].total, PURPOSES["benchmark-b"].total].map(usd)).toEqual([10, 9]);
    expect(PURPOSES["benchmark-b"].models).toEqual([HAIKU, HAIKU55]);
  });

  it("H-5: each refusal has its own words", () => {
    const messages = Object.values(REFUSALS).map((r) => r.message);
    expect(new Set(messages).size).toBe(messages.length);
    for (const [code, { status, message }] of Object.entries(REFUSALS)) expect([code, status >= 400, message.length > 30]).toEqual([code, true, true]);
  });
});
