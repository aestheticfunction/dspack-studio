/**
 * V4: the Compositions gallery draws a thumbnail only where the canvas would draw the same version, and says why
 * nothing is drawn everywhere else (gallery.ts; C5.md, rules 5 to 8).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { instantiate, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { wireframeFallbackNames } from "../../app/registries";
import type { WorkspaceContext } from "./context";
import { blankComposition } from "./new-composition";
import { bindingFor, governorFor, validated } from "./runtime";
import { applyInsert } from "./template-editing";
import { cardPlan, cardVersion, componentsIn, thumbNote, wireframeLabel } from "./gallery";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

const project: WorkspaceContext = { kind: "project", id: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c09", name: "Gallery", referenceId: "shadcn" };

const version = (status: "approved" | "draft", expects: Array<"ok" | "refused">) =>
  ({ id: "c", version: 1, status, scenarios: expects.map((expect, i) => ({ id: `s${i}`, expect, data: {} })) }) as unknown as CompositionDefinition;

describe("the Compositions gallery (V4)", () => {
  it("stands for the version the Compositions list names: the approved one, else the newest", () => {
    const approved = version("approved", ["ok"]);
    const draft = { ...version("draft", ["ok"]), version: 2 } as CompositionDefinition;
    expect(cardVersion({ approved, versions: [draft, approved] })).toBe(approved);
    expect(cardVersion({ approved: null, versions: [draft] })).toBe(draft);
  });

  it("draws nothing from a withdrawn approval or a version whose checks fail, and says why", () => {
    const withdrawn = cardPlan(version("approved", ["ok"]), { withdrawn: true, checksPass: true });
    expect(withdrawn).toMatchObject({ draw: false, state: "withdrawn", scenario: null });
    expect(thumbNote(withdrawn.state)).toBe("Not shown: its approval is withdrawn on this device.");
    const failing = cardPlan(version("approved", ["ok"]), { withdrawn: false, checksPass: false });
    expect(failing).toMatchObject({ draw: false, state: "needs-check" });
    expect(thumbNote(failing.state)).toBe("Not shown until its checks pass.");
    expect(thumbNote("refused")).toBe("Not shown: the design rules refuse its example.");
  });

  it("draws the first example expected to be shown, never one declared as refused", () => {
    const plan = cardPlan(version("approved", ["refused", "ok", "ok"]), { withdrawn: false, checksPass: true });
    expect(plan).toMatchObject({ draw: true, state: "loading" });
    expect(plan.scenario?.id).toBe("s1");
    expect(cardPlan(version("draft", ["refused"]), { withdrawn: false, checksPass: undefined })).toMatchObject({ draw: false, state: "no-example" });
    expect(thumbNote("shown")).toBeNull();
  });

  it("draws a draft as the canvas previews it, whatever its checks say", () => {
    expect(cardPlan(version("draft", ["ok"]), { withdrawn: false, checksPass: false })).toMatchObject({ draw: true, state: "loading" });
  });

  it("says when the canvas draws part of a composition as a wireframe, read from the instance and the canvas's registry", async () => {
    const binding = bindingFor(project);
    const governor = await governorFor("none", undefined, undefined, binding);
    const catalog = governor.catalog("0.9.1");
    const fallback = new Set(wireframeFallbackNames("shadcn", catalog));
    const drawnOf = async (def: CompositionDefinition) => {
      const v = await validated(def, binding);
      if (!v.ok) throw new Error(v.issues.join("; "));
      const r = await instantiate(governor, v.definition, { surfaceId: "c-gallery-1", data: v.definition.scenarios[0]!.data as never });
      if (!r.ok) throw new Error(r.reason);
      return componentsIn(r.instance.messages);
    };
    const blank = blankComposition(binding, { name: "Digest", purpose: "preference-settings" }, []);
    const plain = await drawnOf(blank);
    expect(plain.length).toBeGreaterThan(0);
    expect(wireframeLabel(plain, fallback)).toBeNull();

    const withSwitch = structuredClone(blank);
    const r = applyInsert(withSwitch, { stateId: "start", at: { key: "start@1", position: "inside" }, component: "shadcn-switch", label: "Email me a summary" }, "shadcn");
    if (!r.ok) throw new Error(r.reason);
    const drawn = await drawnOf(withSwitch);
    expect(drawn).toContain("Switch");
    expect(wireframeLabel(drawn, fallback)).toBe("Partly a wireframe");
    expect(wireframeLabel(["Switch"], fallback)).toBe("Drawn as a wireframe");
  });

  it("reads component names from both A2UI versions' messages", () => {
    const v09 = [{ version: "v0.9", updateComponents: { surfaceId: "s", components: [{ id: "a", component: "Card" }, { id: "b", component: "Text" }] } }];
    const v10 = [{ version: "v1.0", updateComponents: { surfaceId: "s", components: [{ id: "a", component: "Switch" }, { id: "b", component: "Card" }] } }];
    expect(componentsIn(v09)).toEqual(["Card", "Text"]);
    expect(componentsIn(v10)).toEqual(["Card", "Switch"]);
    expect(componentsIn([])).toEqual([]);
  });
});
