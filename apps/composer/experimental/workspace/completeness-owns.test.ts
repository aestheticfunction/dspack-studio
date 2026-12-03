/**
 * S2b: exact correlation of a run's own commitments (docs/repositioning/s2b/DESIGN.md, section 7).
 *
 * `evaluateCompletion` recognises this run's commitments by a predicate. Without one, a key is this run's when it
 * contains the session id, as the Playground has always done; the S2a journey golden pins that every recorded run still
 * evaluates exactly as before. A server passes `owns`: an exact test against the commitments it holds for the session,
 * so no key's spelling is relied on. These traces are the recorded successful conversion, with its keys respelled.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evaluateCompletion } from "./completeness";
import { ESTIMATE_TASK, HOTEL_TASK } from "./simulator";
import type { SessionRecord } from "./session";

const GOLDEN = new URL("./task-journeys.golden.json", import.meta.url);
const golden = JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, any>;
const ENDED = "Project created (simulated).";
const recorded = () => structuredClone(golden["estimate-succeeds"].trace.records) as SessionRecord[];
/** The keys respelled wherever the trace carries one: actions, commitments, and the adapter call's idempotency key. */
const respell = (records: SessionRecord[], spell: (key: string) => string) =>
  records.map((r) => {
    if ((r.kind === "action" || r.kind === "commitment") && (r as { key?: string }).key) return { ...r, key: spell((r as { key: string }).key) };
    const input = r.kind === "tool" ? (r as { input?: Record<string, unknown> }).input : undefined;
    if (input && typeof input.idempotencyKey === "string") return { ...r, input: { ...input, idempotencyKey: spell(input.idempotencyKey) } };
    return r;
  }) as SessionRecord[];
const keysOf = (records: SessionRecord[]) => new Set(records.flatMap((r) => ((r.kind === "action" || r.kind === "commitment") && (r as { key?: string }).key ? [(r as { key: string }).key] : [])));

describe("S2b: evaluateCompletion with an exact ownership test", () => {
  it("without the option, every recorded journey evaluates exactly as recorded", () => {
    for (const [id, journey] of Object.entries(golden)) {
      if (!journey.completeness) continue;
      const task = journey.trace.task === "convert-estimate" ? ESTIMATE_TASK : HOTEL_TASK;
      const records = journey.trace.records as SessionRecord[];
      expect(evaluateCompletion(task, { session: "<session>", records }, { ended: journey.ended }), id).toEqual(journey.completeness);
      // The substring test, passed explicitly, is the same rule.
      expect(evaluateCompletion(task, { session: "<session>", records }, { ended: journey.ended }, { owns: (k) => k.includes("<session>") }), id).toEqual(journey.completeness);
    }
  });

  it("with server keys that do not contain the session id, the exact test completes the run and the substring test does not", () => {
    const records = respell(recorded(), (k) => k.replace("conversion-review-<session>-4", "c-7f3a9e"));
    const owned = keysOf(records);
    const exact = evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: ENDED }, { owns: (k) => owned.has(k) });
    const substring = evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: ENDED });
    expect(exact).toEqual(golden["estimate-succeeds"].completeness);
    expect(substring.status).not.toBe("completed");
  });

  it("a key that contains the session id but is not owned never counts, and its settlement is noted as another run's", () => {
    const records = recorded();
    const result = evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: ENDED }, { owns: () => false });
    expect(result.status).not.toBe("completed");
    expect(result.requirements.find((q) => q.id === "created")?.met).toBe(false);
    expect(result.notes.some((n) => n.includes("accepted in an earlier run"))).toBe(true);
  });

  it("ownership is exact: a key that merely extends an owned one is not owned", () => {
    const records = respell(recorded(), (k) => k.replace("conversion-review-<session>-4", "c-7f3a9e"));
    const owned = new Set([...keysOf(records)].map((k) => k + "x"));
    const result = evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: ENDED }, { owns: (k) => owned.has(k) });
    expect(result.status).not.toBe("completed");
  });
});

describe("S2b B2: evaluateCompletion with a server's admissibility test", () => {
  it("passed and true for every key, every recorded journey evaluates exactly as recorded", () => {
    for (const [id, journey] of Object.entries(golden)) {
      if (!journey.completeness) continue;
      const task = journey.trace.task === "convert-estimate" ? ESTIMATE_TASK : HOTEL_TASK;
      const records = journey.trace.records as SessionRecord[];
      expect(evaluateCompletion(task, { session: "<session>", records }, { ended: journey.ended }, { admissible: () => true }), id).toEqual(journey.completeness);
    }
  });

  it("a succeeded commitment that did not execute what was confirmed is never evidence of completion", () => {
    const records = recorded();
    const result = evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records }, { ended: ENDED }, { admissible: () => false });
    expect(result.status).not.toBe("completed");
    const created = result.requirements.find((q) => q.id === "created")!;
    expect(created.met).toBe(false);
    expect(created.rejected.some((x) => x.why === "what it executed does not match what was confirmed")).toBe(true);
  });

  it("is asked only about succeeded commitments, and only by key", () => {
    const asked: string[] = [];
    evaluateCompletion(ESTIMATE_TASK, { session: "<session>", records: recorded() }, { ended: ENDED }, { admissible: (k) => (asked.push(k), true) });
    const succeeded = recorded().filter((r) => r.kind === "commitment" && (r as { status?: string }).status === "succeeded").map((r) => (r as { key: string }).key);
    expect(asked.length).toBeGreaterThan(0);
    expect(new Set(asked)).toEqual(new Set(succeeded));
  });
});
