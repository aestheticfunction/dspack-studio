/**
 * V6c: the Design system destination's model, against the two packaged design systems as they are today. Every number
 * here is read from the project (its contract, its emit report and the workspace's registry); the expectations are what
 * those say now, so a change to the catalog, the profile or the registry shows up here first.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shownValueWords, type ValueEntry } from "@dspack-studio/shadcn-form-renderers";
import { lintOneSurface, browserEmit } from "../../app/validation";
import { wireframedNames } from "../workspace/registries";
import { specimenKey, specimenOf, specimensOf } from "./specimen";
import {
  behaviourOf,
  categoriesOf,
  compositionUses,
  componentEntries,
  countsOf,
  emittedTreatments,
  everyScreenRules,
  exampleNode,
  intentsOf,
  rulesFor,
  specimenCandidates,
  variantsOf,
} from "./model";

/** The renderer's words for a control it only shows (C5b): shadcn/ui's value-entry controls; nothing for any other. */
const shownFor = (a: string) => (["Select", "Checkbox", "Switch", "RadioGroup", "Textarea"].includes(a) ? shownValueWords(a as ValueEntry) : undefined);
const root = new URL("../../../../packages/contracts/", import.meta.url);
const load = (name: string) => JSON.parse(readFileSync(new URL(name, root), "utf8")) as Record<string, unknown>;
const project = (system: "shadcn" | "astryx") => {
  const contract = load(system === "shadcn" ? "shadcn-v3.dspack.json" : "astryx.dspack.json");
  const profile = load(system === "shadcn" ? "shadcn-v3.profile.json" : "astryx.profile.json");
  const emit = browserEmit(contract, profile, []);
  const entries = componentEntries(contract, emit.report, new Set(wireframedNames(system, emit.catalog)));
  return { contract, profile, emit, entries };
};

describe("V6c: component states, from the project", () => {
  it("shadcn/ui: 34 components, 17 drawn, 5 through their contents, 8 wireframes, 4 gaps", () => {
    const { contract, entries } = project("shadcn");
    expect(entries).toHaveLength(Object.keys(contract.components as object).length);
    expect(countsOf(entries)).toEqual({ all: 34, drawn: 17, contents: 5, wireframe: 8, gap: 4, unverified: 0 });
    const by = (s: string) => entries.filter((e) => e.state === s).map((e) => e.id);
    expect(by("gap")).toEqual(["tooltip", "accordion", "breadcrumb", "pagination"]);
    expect(by("contents")).toEqual(["field", "field-set", "field-group", "form", "scroll-area"]);
    expect(by("wireframe")).toEqual(["dropdown-menu", "popover", "sheet", "avatar", "aspect-ratio", "tabs", "progress", "sonner"]);
    // A gap's reason is the profile's own sentence, without the component's name before it.
    const tooltip = entries.find((e) => e.id === "tooltip")!;
    expect(tooltip.reason).toMatch(/^Hover\/focus-revealed label; A2UI names no hover or visibility event/);
    expect(tooltip.a2ui).toBeNull();
    expect(entries.find((e) => e.id === "input")!.a2ui).toBe("TextField");
  });

  it("Astryx: 12 components, 11 drawn and one gap", () => {
    const { entries } = project("astryx");
    expect(countsOf(entries)).toEqual({ all: 12, drawn: 11, contents: 0, wireframe: 0, gap: 1, unverified: 0 });
    expect(entries.filter((e) => e.state === "gap").map((e) => e.id)).toEqual(["dropdown-menu"]);
  });

  it("without an emit report nothing is read as drawn, and nothing as a gap: every component is unverified", () => {
    const { contract } = project("shadcn");
    const entries = componentEntries(contract, null, new Set());
    expect(countsOf(entries)).toEqual({ all: 34, drawn: 0, contents: 0, wireframe: 0, gap: 0, unverified: 34 });
    expect(entries.every((e) => e.state === "unverified" && e.a2ui === null && /has not been emitted/.test(e.reason ?? ""))).toBe(true);
  });

  it("a component the emitter does not report is unverified, not a gap; one emitted as an unknown component is too", () => {
    const { contract, emit } = project("shadcn");
    const report = JSON.parse(JSON.stringify(emit.report)) as { coverage: { entries: Array<{ id: string; detail?: string }> } };
    report.coverage.entries = report.coverage.entries.filter((e) => e.id !== "button");
    const odd = report.coverage.entries.find((e) => e.id === "card")!;
    odd.detail = "emitted somehow";
    const entries = componentEntries(contract, report, new Set());
    const button = entries.find((e) => e.id === "button")!;
    expect(button.state).toBe("unverified");
    expect(button.reason).toMatch(/does not report/);
    const card = entries.find((e) => e.id === "card")!;
    expect(card.state).toBe("unverified");
    expect(card.reason).toBe("emitted somehow");
    // The declared gaps are still gaps: only what the emitter cannot be read on becomes unverified.
    expect(countsOf(entries)).toMatchObject({ gap: 4, unverified: 2 });
  });

  it("categories are the catalog's own, in its order, with Other only for components it gives none", () => {
    const shadcn = project("shadcn");
    expect(categoriesOf(shadcn.contract, shadcn.entries).map((c) => c.name)).toEqual(["Interactive", "Overlay", "Form", "Layout", "Content", "Feedback", "Navigation", "Other"]);
    expect(shadcn.entries.filter((e) => e.categories.includes("other")).map((e) => e.id)).toEqual(["card", "badge", "table", "label"]);
    const astryx = project("astryx");
    expect(categoriesOf(astryx.contract, astryx.entries).map((c) => c.name)).not.toContain("Other");
  });
});

describe("V6c: specimens", () => {
  it("a specimen comes from the first worked example that uses it, or is the bare component where none does", () => {
    const { contract } = project("shadcn");
    expect(exampleNode(contract, "button")?.component).toBe("button");
    const aspect = specimenCandidates(contract, "aspect-ratio");
    expect(aspect).toHaveLength(1);
    expect(aspect[0]!.example).toBeNull();
    expect(aspect[0]!.root).toEqual({ component: "aspect-ratio" });
    // An input's own subtree, then what holds it in the example, up to the example's root.
    const input = specimenCandidates(contract, "input");
    expect(input[0]!.root.component).toBe("input");
    expect(input[1]!.at).toEqual([expect.any(Number)]);
  });

  it("a candidate that holds another overlay, drawn open over the component, comes after every other", () => {
    const { contract } = project("shadcn");
    const overlays = new Set(Object.entries((contract as { components: Record<string, { categories?: string[] }> }).components).filter(([, c]) => c.categories?.includes("overlay")).map(([id]) => id));
    const holds = (n: { component: string; children?: unknown[] }, self: boolean): boolean =>
      (!self && overlays.has(n.component)) || (n.children ?? []).some((c) => holds(c as { component: string; children?: unknown[] }, false));
    const card = specimenCandidates(contract, "card");
    // The candidates are the same, in a stable order: those clear of overlays first.
    const clear = card.slice(0, -1).map((c) => !holds(c.root as never, c.at.length === 0));
    expect(clear.indexOf(false) === -1 || clear.slice(clear.indexOf(false)).every((x) => !x)).toBe(true);
    expect(clear[0]).toBe(true);
    // An overlay's own subtree is not "covered" by itself.
    expect(specimenCandidates(contract, "dialog")[0]!.root.component).toBe("dialog");
  });

  it("every specimen passes the emission gates and the rules for every screen, or says why it is not drawn", () => {
    for (const system of ["shadcn", "astryx"] as const) {
      const { contract, profile, entries } = project(system);
      const all = specimensOf(contract, profile, entries.map((e) => ({ id: e.id })));
      for (const e of entries) {
        const s = all.get(specimenKey({ id: e.id }))!;
        if (e.state === "gap") expect(s.ok, `${system} ${e.id}`).toBe(false);
        if (s.ok) {
          expect(lintOneSurface("x", s.surface, { ...contract, rules: (contract.rules as Array<Record<string, unknown>>).filter((r) => !r.appliesTo) }).filter((f) => f.severity === "error"), `${system} ${e.id}`).toEqual([]);
          expect(browserEmit(contract, profile, [{ name: "x", surface: s.surface }]).surfaces[0]?.error, `${system} ${e.id}`).toBeUndefined();
        }
      }
    }
    // Every specimen of both systems is emitted and re-checked here, twice over: about five seconds on an idle machine.
  }, 60_000);

  it("Sonner has no specimen: the rules for every screen forbid a toaster in a surface, and the refusal names that rule", () => {
    const { contract, profile, entries } = project("shadcn");
    const s = specimenOf(contract, profile, "sonner");
    expect(s.ok).toBe(false);
    expect(!s.ok && s.why).toMatch(/rules/);
    expect(!s.ok && s.detail).toMatch(/sonner/i);
    // Representable (a wireframe), refused by a rule: two different facts, both kept.
    expect(entries.find((e) => e.id === "sonner")!.state).toBe("wireframe");
    expect(!s.ok && s.kind).toBe("rule");
    expect(!s.ok && s.rule).toBe("rule.no-toaster-in-surface");
  });

  it("a refused specimen says no specimen is shown, never that a component it can draw is not drawn", () => {
    for (const system of ["shadcn", "astryx"] as const) {
      const { contract, profile, entries } = project(system);
      const all = specimensOf(contract, profile, entries.map((e) => ({ id: e.id })));
      for (const e of entries) {
        const s = all.get(specimenKey({ id: e.id }))!;
        if (s.ok || e.state === "gap") continue;
        expect(s.why, `${system} ${e.id}`).not.toMatch(/not drawn/i);
        expect(s.why, `${system} ${e.id}`).toMatch(/no specimen is shown/);
      }
    }
    // Astryx Dialog: drawn natively, but no worked example uses it and the bare component fails the catalog's checks.
    const astryx = project("astryx");
    const dialog = specimenOf(astryx.contract, astryx.profile, "dialog");
    expect(astryx.entries.find((e) => e.id === "dialog")!.state).toBe("drawn");
    expect(!dialog.ok && dialog.kind).toBe("checks");
    expect(!dialog.ok && dialog.why).toMatch(/No worked example uses it/);
  }, 60_000);

  it("an input is drawn with the field that names it, as its example has it", () => {
    const { contract, profile } = project("shadcn");
    const s = specimenOf(contract, profile, "input");
    expect(s.ok).toBe(true);
    expect(s.ok && s.candidate.root.component).not.toBe("input");
  });

  // F2: the catalog used to carry the six as three (default | destructive, outline, secondary | ghost, link).
  it("shadcn/ui's Button: six source variants are six treatments to the catalog (F2)", () => {
    const { contract, profile } = project("shadcn");
    const values = variantsOf(contract, "button").map((v) => v.value);
    expect(values).toEqual(["default", "destructive", "outline", "secondary", "ghost", "link"]);
    const all = specimensOf(contract, profile, values.map((variant) => ({ id: "button", variant })));
    const groups = emittedTreatments(values, (v) => {
      const s = all.get(specimenKey({ id: "button", variant: v }))!;
      return s.ok ? s.drawn.emitted.messages : null;
    });
    expect(groups.map((g) => g.variants)).toEqual([["default"], ["destructive"], ["outline"], ["secondary"], ["ghost"], ["link"]]);
  });

  it("Astryx's Button: four variants, each carried to the catalog apart", () => {
    const { contract, profile } = project("astryx");
    const values = variantsOf(contract, "button").map((v) => v.value);
    expect(values).toEqual(["primary", "secondary", "ghost", "destructive"]);
    const all = specimensOf(contract, profile, values.map((variant) => ({ id: "button", variant })));
    const groups = emittedTreatments(values, (v) => {
      const s = all.get(specimenKey({ id: "button", variant: v }))!;
      return s.ok ? s.drawn.emitted.messages : null;
    });
    expect(groups.map((g) => g.variants)).toEqual([["primary"], ["secondary"], ["ghost"], ["destructive"]]);
  });
});

describe("V6c: rules and behaviour", () => {
  it("rules that apply to a component are those that name it or its parts, or select one of its categories", () => {
    const { contract } = project("shadcn");
    const ids = rulesFor(contract, "alert-dialog").map((r) => r.id);
    expect(ids).toContain("rule.destructive-requires-alertdialog");
    expect(ids).toContain("rule.alertdialog-requires-cancel");
    expect(rulesFor(contract, "tooltip").map((r) => r.id)).toEqual(expect.arrayContaining(["rule.tooltip-content-is-text", "rule.tooltip-trigger-carries-own-label"]));
  });

  it("intents carry their rules; rules no intent limits apply to every screen", () => {
    const { contract } = project("shadcn");
    const intents = intentsOf(contract);
    expect(intents.map((i) => i.id)[0]).toBe("destructive-action");
    expect(intents.find((i) => i.id === "destructive-action")!.rules.length).toBeGreaterThan(0);
    expect(everyScreenRules(contract).map((r) => r.id)).toContain("rule.no-toaster-in-surface");
  });

  it("behaviour: a field collects where a composition can take typed input from it, and otherwise can be typed into and no more (PA-3)", () => {
    // Astryx's text-input is the one component typed input can be declared on (composer-core, compositions/load.ts); shadcn/ui's is `input`.
    const [astryx, shadcn] = [project("astryx"), project("shadcn")];
    expect(behaviourOf(astryx.emit.catalog, "TextField", undefined, "text-input")).toEqual({ kind: "collects", words: "Collects a value: what is entered is bound to the screen’s data." });
    expect(behaviourOf(shadcn.emit.catalog, "TextField", shownFor("TextField"), "input")).toEqual({
      kind: "typed",
      words: "Can be typed into where it is drawn. What is typed is not collected or sent: a text field from this design system cannot take typed input in a composition yet.",
    });
    // No other drawn component of shadcn/ui is said to collect.
    const collects = shadcn.entries.filter((e) => e.state === "drawn" && behaviourOf(shadcn.emit.catalog, e.a2ui, shownFor(e.a2ui ?? ""), e.id)?.kind === "collects");
    expect(collects.map((e) => e.id)).toEqual([]);
  });

  it("behaviour: a button sends, a native form control is shown not operable, a badge presents", () => {
    const { emit } = project("shadcn");
    expect(behaviourOf(emit.catalog, "Button", shownFor("Button"))?.kind).toBe("sends");
    expect(behaviourOf(emit.catalog, "Checkbox", shownFor("Checkbox"))?.kind).toBe("shown");
    expect(behaviourOf(emit.catalog, "Badge", shownFor("Badge"))?.kind).toBe("presents");
    expect(behaviourOf(emit.catalog, null, undefined)).toBeNull();
  });

  it("behaviour: a selectable card whose selection is only delivered (no binding, no action) shows that state, and collects nothing", () => {
    const { emit } = project("astryx");
    const b = behaviourOf(emit.catalog, "SelectableCard", undefined);
    expect(b?.kind).toBe("shown");
    expect(b?.words).toBe("Shows whether it is selected, as the screen’s data says; choosing it here collects nothing.");
    // A plain boolean that is not a selection state does not count: a badge still presents.
    expect(behaviourOf(emit.catalog, "Badge", undefined)?.kind).toBe("presents");
  });

  it("finds a component in a composition's states, inside loops and conditions too", () => {
    const def = {
      states: [
        { id: "a", template: { component: "card", children: [{ $each: "/items", as: "i", children: [{ component: "badge" }] }] } },
        { id: "b", template: { component: "card", children: [{ $if: "/x", children: [], else: [{ component: "button" }] }] } },
      ],
    };
    expect(compositionUses(def, "badge")).toBe(true);
    expect(compositionUses(def, "button")).toBe(true);
    expect(compositionUses(def, "table")).toBe(false);
    expect(compositionUses({}, "card")).toBe(false);
  });
});
