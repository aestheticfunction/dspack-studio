/**
 * C-A1-1: one walk for where scripted refinement writes its marker, shared by the browser's scripted adapter
 * (apps/composer/app/hosted-build.ts), the agent's (apps/agent/src/project.ts) and the replay comparison (build.ts).
 * Before the correction each adapter carried its own copy of `firstTextNode`, and the comparison used neither.
 * Written before the correction, against #186 at 14af99f, where this module does not exist.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { firstTextNode, markScriptedRefinement, withoutScriptedMarker } from "./scripted-marker";

const surface = () => ({ root: { component: "card", children: [{ text: "Choose a plan" }, { text: "Continue" }] } });

describe("C-A1-1: where scripted refinement writes", () => {
  it("finds the first text depth-first, in the surface's own key order", () => {
    expect(firstTextNode(surface())?.text).toBe("Choose a plan");
    expect(firstTextNode({ root: { b: { text: "B" }, a: { text: "A" } } })?.text).toBe("B");
    expect(firstTextNode({ root: { component: "divider" } })).toBeNull();
  });

  it("marks the first text monotonically, and nothing else", () => {
    const s = surface();
    markScriptedRefinement(s);
    expect(s.root.children.map((c) => c.text)).toEqual(["Choose a plan (refined)", "Continue"]);
    markScriptedRefinement(s);
    markScriptedRefinement(s);
    expect(s.root.children.map((c) => c.text)).toEqual(["Choose a plan (refined 3)", "Continue"]);
  });

  it("N-1: numbers refinements the same way when the first text holds a line break", () => {
    // The targeted review of 0256a79 (N-1): each adapter's own walk, before C-A1-1, did not see a marker after a line
    // break, so a second refinement gave "… (refined) (refined)". The shared walk numbers it, and removes it the same way.
    const s = { root: { children: [{ text: "Status\nAll systems" }, { text: "Continue" }] } };
    markScriptedRefinement(s);
    markScriptedRefinement(s);
    expect(s.root.children.map((c) => c.text)).toEqual(["Status\nAll systems (refined 2)", "Continue"]);
    markScriptedRefinement(s);
    expect(s.root.children[0].text).toBe("Status\nAll systems (refined 3)");
    expect(withoutScriptedMarker(s)).toEqual({ root: { children: [{ text: "Status\nAll systems" }, { text: "Continue" }] } });
  });

  it("marks the top-level id only when the surface has no text", () => {
    const bare: Record<string, unknown> = { id: "orig", root: { component: "divider" } };
    markScriptedRefinement(bare);
    expect(bare.id).toBe("refined");
    markScriptedRefinement(bare);
    expect(bare.id).toBe("refined 2");
  });

  it("removes the marker only there, and never changes what it is given", () => {
    const s = { id: "refined", root: { children: [{ text: "A (refined 2)" }, { text: "B (refined)" }] } };
    const before = JSON.stringify(s);
    const out = withoutScriptedMarker(s) as typeof s;
    expect(JSON.stringify(s)).toBe(before);
    expect(out).toEqual({ id: "refined", root: { children: [{ text: "A" }, { text: "B (refined)" }] } });
    expect(withoutScriptedMarker({ id: "refined 4", root: { component: "divider" } })).toEqual({ root: { component: "divider" } });
    expect(withoutScriptedMarker({ id: "mine", root: { component: "divider" } })).toEqual({ id: "mine", root: { component: "divider" } });
  });

  it("is the only implementation: neither scripted adapter carries its own walk", () => {
    const repo = (p: string) => readFileSync(fileURLToPath(new URL(`../../../${p}`, import.meta.url)), "utf8");
    for (const file of ["apps/composer/app/hosted-build.ts", "apps/agent/src/project.ts"]) {
      const text = repo(file);
      expect(text, file).not.toMatch(/function firstTextNode/);
      expect(text, file).not.toMatch(/\\\(refined\(\?: \(\\d\+\)\)\?\\\)/);
      expect(text, file).toMatch(/markScriptedRefinement/);
    }
  });
});
