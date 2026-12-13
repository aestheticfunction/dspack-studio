/**
 * A3 (docs/repositioning/d1-publication/functional/A3.md): a composition made from a Build screen is nothing the
 * authority issues a consequential surface for. Converting declares a screen's AlertDialog as a consequential action
 * and adds no reviewed confirmation contract (src/confirmation-contracts.ts), so the authority's own lookup finds none
 * for it under any task, and the registry is exactly what it was. No Worker runtime: the engine runs in Node.
 *
 * This file adds a test only. Nothing under src/ is changed by A3.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import contractDoc from "@dspack-studio/contracts/astryx.dspack.json";
import { convertScreen } from "@dspack-studio/composer-core/compositions";
import { CONFIRMATION_CONTRACTS, contractFor } from "../src/confirmation-contracts";
import { parseCandidate, type Engine } from "../src/engine";
import { SERVER_TASKS } from "../src/tasks";
import { realEngine } from "./core";

type Json = Record<string, any>;

let engine: Engine;
beforeAll(async () => {
  engine = await realEngine();
});

/** A kept screen with a destructive confirmation whose parts have ids, in Astryx's own words. */
const screen = {
  id: "ex.delete-project",
  name: "Delete project",
  intent: "destructive-action",
  description: "A destructive action behind a confirmation.",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "destructive-action",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Danger zone" },
        { component: "button", id: "ask-delete", props: { label: "Delete project", variant: "destructive" } },
        { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "This action cannot be undone.", actionLabel: "Delete project", cancelLabel: "Cancel", actionVariant: "destructive" } },
      ],
    },
  },
};
const converted = () => {
  const r = convertScreen(screen, { contract: contractDoc as Json, taken: [], rules: { ok: true }, block: null, sends: [{ component: "Button", action: "ask_delete" }, { component: "AlertDialog", action: "confirm_delete" }], wireframed: [], undrawn: [] });
  if (!r.made) throw new Error("the fixture screen was refused");
  return r.definition;
};

describe("A3: a converted composition and the confirmation registry", () => {
  it("the conversion declares the confirmation as consequential, and the authority's parser reads it as any candidate", async () => {
    const definition = converted();
    expect(definition.actions.filter((a) => a.consequential)).toEqual([{ name: "confirm_delete", node: "confirm-delete", states: ["destructive-action"], consequential: true }]);
    const parsed = await parseCandidate(engine, "0.2", definition);
    expect(parsed.ok).toBe(true);
  });

  it("no task has a reviewed confirmation contract for it, as a draft or if it were approved: its consequential surface is never issued", async () => {
    for (const status of ["draft", "approved"] as const) {
      const parsed = await parseCandidate(engine, "0.2", { ...converted(), status });
      if (!parsed.ok) throw new Error("not a valid candidate");
      for (const task of Object.values(SERVER_TASKS)) {
        // Every way a caller could name it: the task's own action name, or the converted action's.
        for (const action of [task.operation.action, "confirm_delete"]) {
          const found = contractFor({ task: { id: task.contract.id, version: task.contract.version, action }, composition: parsed.definition.id, version: parsed.definition.version, definitionSha256: parsed.sha256, actions: parsed.definition.actions, state: parsed.definition.states[0]!.id });
          expect(found).toBeNull();
        }
      }
      // And no entry names its definition by hash, composition or version.
      expect(CONFIRMATION_CONTRACTS.some((c) => c.definitionSha256 === parsed.sha256 || c.composition === parsed.definition.id)).toBe(false);
    }
  });

  it("the registry is the four reviewed entries it was, by value and in source", () => {
    expect(CONFIRMATION_CONTRACTS.map((c) => c.id)).toEqual(["reserve-hotel/1:hotel-results/3", "reserve-hotel/1:hotel-results/4", "convert-estimate/1:conversion-review/2", "convert-estimate/1:conversion-review/3"]);
    const source = readFileSync(join(new URL("..", import.meta.url).pathname, "src/confirmation-contracts.ts"), "utf8");
    // The source as it is on main at afe90c1 (F2 merged): A3 does not touch it.
    expect(createHash("sha256").update(source).digest("hex")).toBe("5cc20bd25aa6a7191a60551a4a2cf4ff33037361eea956dae4a94d908bc18835");
  });
});
