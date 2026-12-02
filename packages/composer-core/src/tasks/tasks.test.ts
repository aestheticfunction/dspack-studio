/**
 * S2a: the tasks module in composer-core, on its own (docs/repositioning/s2a/README.md). Its behaviour is pinned by the
 * experimental workspace's journeys, recorded before the move (task-journeys.test.ts), and its existing tests, which
 * import it through the workspace's re-exports. Here: it works without the workspace, and reaches into nothing.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contractOf, ESTIMATE_TASK, evaluateCompletion, HOTEL_TASK, matchGoal, TRACE_SCHEMA, validateContract, validatePlan } from "./index";

const DIR = new URL("./", import.meta.url);
const sources = readdirSync(DIR).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));

describe("S2a: tasks in composer-core", () => {
  it("the two reference tasks are valid contracts, matched by their own phrases, with the same machine-readable form", () => {
    const tasks = [HOTEL_TASK, ESTIMATE_TASK];
    expect(tasks.map((t) => validateContract(t, tasks))).toEqual([[], []]);
    expect(matchGoal("Reserve a hotel in Lisbon", tasks)).toMatchObject({ ok: true, task: { id: "reserve-hotel" }, remainder: "in Lisbon" });
    expect(matchGoal("Convert an estimate to a project", tasks)).toMatchObject({ ok: true, task: { id: "convert-estimate" } });
    expect(matchGoal("Book a flight", tasks)).toMatchObject({ ok: false });
    expect(tasks.map((t) => contractOf(t).schema)).toEqual(["composer.task-contract/1", "composer.task-contract/1"]);
    expect(TRACE_SCHEMA).toBe("composer.playground-trace/2");
  });

  it("completeness reads only the records it is given, and a proposal that leaves the contract is refused", () => {
    expect(evaluateCompletion(HOTEL_TASK, { session: "s", records: [{ n: 1, kind: "request", text: "Reserve a hotel" }] }, { ended: null })).toMatchObject({ schema: "composer.task-completeness/1", status: "not-started" });
    const e = { step: "search", action: "search", values: {}, payload: {} };
    expect(validatePlan(HOTEL_TASK, e, { next: { step: "nowhere", data: {} } }, { consequential: false }, new Set())).toBe("it proposes an undeclared step “nowhere”");
    expect(validatePlan(HOTEL_TASK, e, { next: { step: "results", data: { memberNumber: "x" } } }, { consequential: false }, new Set(["memberNumber"]))).toBe("it would show or record the private input “memberNumber”");
  });

  it("reaches into nothing: no app, browser API, storage, network, clock read or model; only this package's own modules", () => {
    expect(sources.sort()).toEqual(["catalog.ts", "completeness.ts", "contract.ts", "estimate.ts", "hotel.ts", "index.ts", "planning.ts", "records.ts"]);
    for (const f of sources) {
      const code = readFileSync(new URL(f, DIR), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      const imports = [...code.matchAll(/^(?:import|export)\s[^;]*?from\s+"([^"]+)"/gm)].map((m) => m[1]!);
      for (const i of imports) expect([f, i, /^\.\/[a-z-]+$|^\.\.\/compositions\/host$/.test(i)]).toEqual([f, i, true]);
      // Identifiers only: a message may say "require" or "document" in words.
      const identifiers = code.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/`(?:[^`\\]|\\.)*`/g, "``");
      for (const word of ["localStorage", "sessionStorage", "indexedDB", "window", "document", "fetch", "XMLHttpRequest", "WebSocket", "Date.now", "Math.random", "process", "require", "crypto"]) expect([f, word, new RegExp(`\\b${word.replace(".", "\\.")}\\b`).test(identifiers)]).toEqual([f, word, false]);
    }
  });
});
