/**
 * The reviewed confirmation contracts (src/confirmation-contracts.ts), as source: what each entry pins, that it pins the
 * reviewed definition exactly, and that matching refuses every near miss. No Worker runtime: the engine runs in Node.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { CONFIRMATION_CONTRACTS, contractFor, type ConfirmationContract, type ContractQuery } from "../src/confirmation-contracts";
import { canonical } from "../src/confirmation";
import { parseCandidate, type Engine } from "../src/engine";
import { taskFor } from "../src/tasks";
import { realEngine } from "./core";
import { conversionReviewV2, hotelResultsV3 } from "./candidates";

type Json = Record<string, any>;

/** The reviewed builders: the definition each contract was reviewed as. */
const REVIEWED: Record<string, (version: number) => Json> = { "hotel-results": hotelResultsV3, "conversion-review": conversionReviewV2 };

let engine: Engine;
const parsed = new Map<string, Json>();
beforeAll(async () => {
  engine = await realEngine();
  for (const c of CONFIRMATION_CONTRACTS) {
    const p = await parseCandidate(engine, (sidecar as Json).compositionsSidecar, REVIEWED[c.composition]!(c.version));
    if (!p.ok) throw new Error(`${c.id}: not a valid candidate`);
    parsed.set(c.id, { sha256: p.sha256, definition: p.definition });
  }
});

const query = (c: ConfirmationContract, over: Partial<ContractQuery> = {}): ContractQuery => {
  const task = taskFor(c.task.id, c.task.version)!;
  return { task: { id: task.contract.id, version: task.contract.version, action: task.operation.action }, composition: c.composition, version: c.version, definitionSha256: c.definitionSha256, actions: parsed.get(c.id)!.definition.actions, state: c.state, ...over };
};

/** Every binding a template or payload reads: `$prop` paths. Any other binding form is refused, so a new one is reviewed. */
function reads(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => reads(x, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v as Json)) {
      if (k === "$prop") out.push(String(x));
      else if (k.startsWith("$") && k !== "$concat") throw new Error(`binding form ${k} is not covered by this review`);
      else reads(x, out);
    }
  }
  return out;
}

describe("the registry", () => {
  it("holds exactly the two candidates and the one further version of each that the cross-version tests need", () => {
    expect(CONFIRMATION_CONTRACTS.map((c) => c.id)).toEqual(["reserve-hotel/1:hotel-results/3", "reserve-hotel/1:hotel-results/4", "convert-estimate/1:conversion-review/2", "convert-estimate/1:conversion-review/3"]);
    expect(new Set(CONFIRMATION_CONTRACTS.map((c) => `${c.task.id}/${c.composition}/${c.version}`)).size).toBe(CONFIRMATION_CONTRACTS.length);
    expect(Object.isFrozen(CONFIRMATION_CONTRACTS)).toBe(true);
    for (const c of CONFIRMATION_CONTRACTS) {
      expect(Object.isFrozen(c) && Object.isFrozen(c.action) && Object.isFrozen(c.material)).toBe(true);
      expect(() => (c.material as string[]).push("selection")).toThrow();
    }
  });

  it("pins each reviewed definition by the server's own hash of it, and its consequential action exactly as declared", () => {
    for (const c of CONFIRMATION_CONTRACTS) {
      const p = parsed.get(c.id)!;
      expect(c.definitionSha256, c.id).toBe(p.sha256);
      const declared = (p.definition.actions as Json[]).filter((a) => a.consequential);
      expect(declared, c.id).toHaveLength(1);
      expect(canonical(declared[0]), c.id).toBe(canonical(c.action));
      // The task's own operation is that action.
      expect(taskFor(c.task.id, c.task.version)?.operation.action, c.id).toBe(c.action.name);
    }
  });

  it("the reviewed confirmation template, its guard and the action's payload read only the server-owned material data", () => {
    for (const c of CONFIRMATION_CONTRACTS) {
      const d = parsed.get(c.id)!.definition;
      const state = (d.states as Json[]).find((s) => s.id === c.state)!;
      const paths = [...reads(state.template), ...reads(c.action.payload)];
      expect(paths.length, c.id).toBeGreaterThan(0);
      for (const path of paths) expect(c.material, `${c.id}: ${path}`).toContain(path.split(".")[0]);
      if (state.guard && "present" in state.guard) expect(c.material).toContain(state.guard.present);
      // The context data is declared, and is never material.
      for (const k of c.context) {
        expect((d.data as Json[]).some((x) => x.name === k), `${c.id}: ${k}`).toBe(true);
        expect(c.material).not.toContain(k);
      }
      // Each declared datum the template could read and the agent could set is either material or context, or unused.
      for (const x of d.data as Json[]) if (!c.material.includes(x.name) && !c.context.includes(x.name)) expect(paths.some((p) => p.split(".")[0] === x.name), `${c.id}: ${x.name}`).toBe(false);
    }
  });

  it("matches only the exact task, definition, state and action declaration", () => {
    for (const c of CONFIRMATION_CONTRACTS) {
      expect(contractFor(query(c))).toBe(c);
      const near: Array<[string, Partial<ContractQuery>]> = [
        ["no task", { task: null }],
        ["another task version", { task: { ...query(c).task!, version: 2 } }],
        ["another task", { task: { id: c.task.id === "reserve-hotel" ? "convert-estimate" : "reserve-hotel", version: 1, action: query(c).task!.action } }],
        ["another definition hash", { definitionSha256: "0".repeat(64) }],
        ["another version, same hash", { version: c.version + 100 }],
        ["another composition", { composition: "hotel-search" }],
        ["another state", { state: "ready" }],
        ["the action under another name", { task: { ...query(c).task!, action: "book" } }],
      ];
      for (const [what, over] of near) expect(contractFor(query(c, over)), `${c.id}: ${what}`).toBeNull();
    }
  });

  it("a consequential action declared otherwise than reviewed is refused, even under a hash the registry names", () => {
    const c = CONFIRMATION_CONTRACTS[0]!;
    const actions = parsed.get(c.id)!.definition.actions as Array<Json & { name: string }>;
    const changed: Array<[string, ContractQuery["actions"]]> = [
      ["payload bound to the agent's selection", actions.map((a) => (a.consequential ? { ...a, payload: { hotelId: { $prop: "selection.id" } } } : a))],
      ["available in another state too", actions.map((a) => (a.consequential ? { ...a, states: ["confirm", "ready"] } : a))],
      ["a second consequential action", [...actions, { name: "reserve-later", node: "back", states: ["confirm"], payload: {}, consequential: true }]],
      ["no longer consequential", actions.map((a) => (a.consequential ? { ...a, consequential: false } : a))],
    ];
    for (const [what, a] of changed) expect(contractFor(query(c, { actions: a })), what).toBeNull();
    // And a registry whose entry names the right hash but another declaration matches nothing.
    const doctored = [{ ...c, action: { ...c.action, payload: { hotelId: { $prop: "selection.id" } } } }];
    expect(contractFor(query(c), doctored)).toBeNull();
  });

  it("the follow-up reviewer's variants file here is the preserved one, unchanged", () => {
    const here = readFileSync(join(__dirname, "../probes/variants.ts"));
    const preserved = readFileSync(join(__dirname, "../../../docs/repositioning/s2b/follow-up/probes/variants.ts"));
    const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
    expect(sha(here)).toBe("e7e45b69de595c86ad0f15064786d8794619d2a636c74f24743df109f7bc9ad2");
    expect(sha(preserved)).toBe(sha(here));
  });
});
