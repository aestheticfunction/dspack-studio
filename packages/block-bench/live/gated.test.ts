/**
 * Why each attempt failed, and what the next one was told: the evidence LIVE-PILOT-REPORT.md section 8 makes a
 * condition of any further paid evaluation. The real pipeline, linter and emitter; scripted answers.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { runCell, exampleFor, type CellInput } from "./arms";
import { readCorpus } from "./corpus";
import { classifyHarnessError, makeHarnessError, type Provider } from "./providers/types";
import { loadReference, type LoadedReference } from "./references";

type Json = Record<string, any>;
let astryx: LoadedReference;
let good: Json;
beforeAll(async () => {
  astryx = await loadReference("astryx");
  good = exampleFor(astryx, "destructive-action") as Json;
}, 60_000);

/** Answers each generation request from a list, and keeps the requests. */
function answering(surfaces: unknown[], plan: Json = {}) {
  const requests: Array<{ messages: Array<{ role: string; content: string }> }> = [];
  const provider: Provider = {
    id: "test",
    descriptor: "test",
    kind: "hosted",
    plansWithModel: true,
    plan: async () => ({ intent: "destructive-action", restated: "x", feasible: true, reason: "x", ...plan }),
    surfaceAdapter: () => ({
      id: "test",
      async generate(request) {
        requests.push(request as never);
        const json = surfaces[Math.min(requests.length, surfaces.length) - 1];
        return { json, raw: JSON.stringify(json), model: "test" };
      },
    }),
    blockAdapter: () => ({ id: "test", generate: async () => Promise.reject(new Error("no blocks here")) }),
    classify: classifyHarnessError,
    makeError: makeHarnessError("test"),
  };
  return { provider, requests };
}
const cell = (provider: Provider, more: Partial<CellInput> = {}) =>
  runCell({ reference: astryx, provider, arm: "production", condition: "fresh", prompt: { id: "t", goal: "confirm a deletion", block: null, intent: {}, parity: { labels: [] }, expectedIntent: "" }, corpus: readCorpus(), ...more });
const unknownComponent = () => ({ ...good, root: { ...good.root, children: [...good.root.children, { component: "nope" }] } });
const noDialog = () => ({ ...good, root: { component: "card" } });
const noRoot = () => ({ ...good, root: undefined });

describe("the evidence of each gated attempt", () => {
  it("names each failed gate, its rule or error and where, and the exact message the next attempt was given", async () => {
    const { provider, requests } = answering([unknownComponent(), noDialog(), good]);
    const { record, gated } = await cell(provider);
    expect(record).toMatchObject({ passed: true, attempts: 3 });
    expect(gated!.attempts.map((a) => [a.attempt, a.passed])).toEqual([[1, false], [2, false], [3, true]]);
    expect(gated!.attempts[0]!.failures).toEqual([{ gate: "S2", path: "$.root.children[4]", message: expect.stringContaining("'nope' is not a component") }]);
    expect(gated!.attempts[1]!.failures).toEqual([{ gate: "S3", rule: "rule.destructive-requires-alertdialog", path: "$.root", component: "surface", message: expect.stringContaining("alert-dialog") }]);
    expect(gated!.attempts[2]!.failures).toEqual([]);
    // The message is the one that was sent, not one like it.
    expect(gated!.attempts[0]!.repair).toBe(requests[1]!.messages.at(-1)!.content);
    expect(gated!.attempts[1]!.repair).toBe(requests[2]!.messages.at(-1)!.content);
    expect(gated!.attempts[2]).not.toHaveProperty("repair");
  });

  it("keeps every attempt of a build that never passed: the last one was given no message", async () => {
    const { provider } = answering([noRoot()]);
    const { record, gated } = await cell(provider);
    expect(record).toMatchObject({ passed: false, attempts: 3 });
    expect(gated!.attempts).toHaveLength(3);
    expect(gated!.attempts.every((a) => a.failures[0]!.gate === "S1" && a.failures[0]!.path === "(root)")).toBe(true);
    expect(gated!.attempts.map((a) => a.repair !== undefined)).toEqual([true, true, false]);
    expect(gated!.emission).toBeUndefined();
  });

  it("gives each A2UI version's result on its own, and says whose messages were gated", async () => {
    const { gated } = await cell(answering([good]).provider);
    expect(gated!.emission!.versions.map((v) => [v.version, v.passed, v.instancesGated])).toEqual([["0.9.1", true, true], ["1.0", true, false]]);
  });

  it("stays beside the record: the Phase 1B log keeps no repair text", async () => {
    const { record, gated } = await cell(answering([noDialog(), good]).provider);
    expect(gated!.attempts[0]!.repair).toContain("rule.destructive-requires-alertdialog");
    expect(JSON.stringify(record)).not.toContain("rule.destructive-requires-alertdialog");
  });
});

describe("what the benchmark asks of a cell, and nothing else does", () => {
  const gap = { feasible: false, missingCapability: "an indeterminate progress indicator" };

  it("a plan that names a missing capability ends the build before generation, as the app ends it", async () => {
    const { provider, requests } = answering([good], gap);
    const { record } = await cell(provider, { declines: true });
    expect(record).toMatchObject({ outcome: "declined", passed: false, attempts: 0, plan: { missingCapability: "an indeterminate progress indicator" } });
    expect(requests).toHaveLength(0);
  });

  it("without it, a cell generates whatever the plan says, as every recorded run did", async () => {
    const { provider, requests } = answering([good], gap);
    const { record } = await cell(provider);
    expect(record.passed).toBe(true);
    expect(record.plan).not.toHaveProperty("missingCapability");
    expect(requests).toHaveLength(1);
  });

  it("a refinement can carry its own fixed message in place of the corpus's", async () => {
    const first = await cell(answering([good]).provider);
    const { provider, requests } = answering([good]);
    await cell(provider, { condition: "refine-content", prior: first.prior!, instruction: "Make the primary action larger." });
    expect(requests[0]!.messages.at(-1)!.content).toBe("Make the primary action larger.");
    expect(requests[0]!.messages.at(-2)!.content).toContain("alert-dialog");
  });
});
