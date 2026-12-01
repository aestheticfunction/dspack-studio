/**
 * S2a: the task modules moved to composer-core; the workspace's files only re-export them. One task engine: every name
 * the workspace gives is the very object composer-core holds, and the workspace keeps only the Planner interface, the
 * scripted planner and the Playground session.
 */
import * as core from "@dspack-studio/composer-core/tasks";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as completeness from "./completeness";
import * as discovery from "./discovery";
import * as planner from "./planner";
import * as session from "./session";
import * as contract from "./task-contract";
import * as estimate from "./task-estimate";
import * as hotel from "./task-hotel";

describe("S2a: the workspace re-exports composer-core's task modules, and defines none of them again", () => {
  it("every runtime name is composer-core's own object", () => {
    const moved: Array<[string, Record<string, unknown>, string[]]> = [
      ["task-contract", contract, ["contractOf", "matchGoal", "selectFor", "stepFor", "unmet", "validateContract"]],
      ["planner", planner, ["defaultConditions", "validatePlan", "validateSelection"]],
      ["task-hotel", hotel, ["defaultQuery", "FIXTURES", "HOTEL_TASK", "reserveOutcome", "searchHotels", "unacceptable", "withSelection"]],
      ["task-estimate", estimate, ["defaultProject", "ESTIMATE_TASK", "ESTIMATES", "EXISTING_PROJECTS"]],
      ["completeness", completeness, ["evaluateCompletion"]],
      ["session", session, ["TRACE_SCHEMA"]],
      ["discovery", discovery, ["DISCOVERY_SCHEMA"]],
    ];
    for (const [file, mod, names] of moved) for (const n of names) expect([file, n, mod[n] !== undefined && mod[n] === (core as Record<string, unknown>)[n]]).toEqual([file, n, true]);
    // The workspace keeps the planner interface's one implementation, which reads the moved task behaviour.
    expect(Object.keys(planner).sort()).toEqual(["defaultConditions", "scriptedPlanner", "validatePlan", "validateSelection"]);
  });

  it("no moved file defines anything of its own", () => {
    for (const f of ["task-contract.ts", "task-hotel.ts", "task-estimate.ts", "completeness.ts"]) {
      const code = readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").trim();
      expect([f, /^export \{[^}]*\} from "@dspack-studio\/composer-core\/tasks";$/.test(code)]).toEqual([f, true]);
    }
  });
});
