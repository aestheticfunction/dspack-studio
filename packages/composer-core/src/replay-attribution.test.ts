/**
 * A1, condition C-A1-1 (docs/repositioning/d1-publication/a1-review/REVIEW.md, section 2): a replay is named after
 * its example only when the kept screen differs from it by nothing but what scripted refinement writes.
 *
 * Scripted refinement writes in exactly one place: the end of the surface's first text node (" (refined)", then
 * " (refined N)"), or, only when the surface has no text node, the top-level `id`. Before this correction the replay
 * comparison ignored a marker-shaped ending on every string, so a screen a designer changed elsewhere could still be
 * named after the example, and the next Keep recorded the example as its source.
 *
 * Every earlier replay test used a surface with a single string, which is why that passed. These use several.
 * Written before the correction, against #186 at 14af99f.
 */
import { describe, expect, it } from "vitest";
import { acceptedExampleEntry, findProbableReplays, scriptedReplaySource } from "./build";
import { EXAMPLE_SOURCE, examplesForModel } from "./example-source";

type Any = Record<string, any>;
const SYSTEM = { name: "S", version: "1.0.0" };
const INTENT = "compare-plans";

/** A sample with three strings, a variant, a component id and a component name. */
const surface = (): Any => ({
  dspackSurface: "0.1",
  system: "S",
  intent: INTENT,
  root: {
    component: "card",
    id: "plan",
    children: [
      { component: "heading", text: "Choose a plan" },
      { component: "badge", variant: "secondary", text: "Popular" },
      { component: "button", id: "go", label: "Continue", text: "Continue" },
    ],
  },
});
const kids = (s: Any) => s.root.children as Any[];
const edit = (s: Any, f: (s: Any) => void): Any => {
  const c = structuredClone(s);
  f(c);
  return c;
};
/** What n scripted refinements write on this fixture: the heading, its first text. */
const marked = (n: number, from: Any = surface()): Any =>
  n === 0 ? structuredClone(from) : edit(from, (s) => (kids(s)[0].text = `${kids(s)[0].text}${n === 1 ? " (refined)" : ` (refined ${n})`}`));

const sample = (s: Any = surface()): Any => ({ id: "ex.plan", intent: INTENT, name: "Plan comparison", prompt: "Compare the plans", surface: s });
const record = (id = "ex.plan", name = "Plan comparison", kind = "example-replay"): Any => ({ kind, example: { id, name }, system: SYSTEM });
const kept = (id: string, s: Any, source: Any | null = record(), extra: Any = {}): Any => ({
  id,
  intent: INTENT,
  name: "Plan comparison (demo replay)",
  prompt: "Compare the plans",
  surface: s,
  ...(source ? { [EXAMPLE_SOURCE]: source } : {}),
  ...extra,
});
const legacy = (id: string, s: Any): Any =>
  kept(id, s, null, { description: "Saved from a demo replay of ex.plan. It was not generated from a request." });

/** Which entry is played, and which it is named after. */
const named = (examples: Any[]) => {
  const source = scriptedReplaySource(examples as never, INTENT);
  return source && { played: String(source.example.id), after: source.id };
};
const AFTER_SAMPLE = (played: string) => ({ played, after: "ex.plan" });
const AS_ITSELF = (played: string) => ({ played, after: played });

describe("C-A1-1: genuine scripted generations keep their sample's name", () => {
  it("one, two and three generations, and a second generation whose record names the first kept screen", () => {
    expect(named([sample(), kept("ex.chat-1", marked(1))])).toEqual(AFTER_SAMPLE("ex.chat-1"));
    expect(named([sample(), kept("ex.chat-1", marked(1)), kept("ex.chat-2", marked(2))])).toEqual(AFTER_SAMPLE("ex.chat-2"));
    expect(named([sample(), kept("ex.chat-1", marked(1)), kept("ex.chat-2", marked(2)), kept("ex.chat-3", marked(3))])).toEqual(AFTER_SAMPLE("ex.chat-3"));
    expect(
      named([sample(), kept("ex.chat-1", marked(1)), kept("ex.chat-2", marked(2), record("ex.chat-1", "Plan comparison (demo replay)"))]),
    ).toEqual(AFTER_SAMPLE("ex.chat-2"));
  });

  it("an unchanged legacy entry, and a kept replay whose keys are in another order", () => {
    expect(named([sample(), legacy("ex.chat-1", marked(1))])).toEqual(AFTER_SAMPLE("ex.chat-1"));
    const reordered = (() => {
      const s = marked(1);
      return { root: s.root, intent: s.intent, system: s.system, dspackSurface: s.dspackSurface };
    })();
    expect(named([sample(), kept("ex.chat-1", reordered)])).toEqual(AFTER_SAMPLE("ex.chat-1"));
  });

  it("a surface with no text: the top-level id scripted refinement sets, over two generations", () => {
    const bare = (): Any => ({ dspackSurface: "0.1", system: "S", intent: INTENT, root: { component: "divider", id: "line" } });
    expect(named([sample(bare()), kept("ex.chat-1", { ...bare(), id: "refined" })])).toEqual(AFTER_SAMPLE("ex.chat-1"));
    expect(
      named([sample(bare()), kept("ex.chat-1", { ...bare(), id: "refined" }), kept("ex.chat-2", { ...bare(), id: "refined 2" })]),
    ).toEqual(AFTER_SAMPLE("ex.chat-2"));
  });

  it("a sample whose own string already ends like the marker keeps that string as it is", () => {
    const oily = edit(surface(), (s) => (kids(s)[1].text = "Olive oil (refined)"));
    expect(named([sample(oily), kept("ex.chat-1", marked(1, oily))])).toEqual(AFTER_SAMPLE("ex.chat-1"));
  });
});

describe("C-A1-1: a marker-shaped change anywhere but the first text is a designer's change", () => {
  it("a later text: the second, the third, every one, and with no scripted marker at all", () => {
    for (const change of [
      (s: Any) => (kids(s)[2].text = "Continue (refined)"),
      (s: Any) => (kids(s)[2].text = "Continue (refined 3)"),
      (s: Any) => (kids(s)[1].text = "Popular (refined)"),
      (s: Any) => kids(s).forEach((k, i) => i > 0 && (k.text = `${k.text} (refined 2)`)),
    ]) {
      expect(named([sample(), kept("ex.chat-1", edit(marked(1), change))])).toEqual(AS_ITSELF("ex.chat-1"));
    }
    expect(named([sample(), kept("ex.chat-1", edit(surface(), (s) => (kids(s)[2].text = "Continue (refined)")))])).toEqual(AS_ITSELF("ex.chat-1"));
  });

  it("a property: a label, a variant, a component's id, a component's name", () => {
    for (const change of [
      (s: Any) => (kids(s)[2].label = "Continue (refined)"),
      (s: Any) => (kids(s)[1].variant = "secondary (refined)"),
      (s: Any) => (kids(s)[2].id = "go (refined 2)"),
      (s: Any) => (kids(s)[2].component = "button (refined)"),
    ]) {
      expect(named([sample(), kept("ex.chat-1", edit(marked(1), change))])).toEqual(AS_ITSELF("ex.chat-1"));
    }
  });

  it("a top-level id of the marker's form on a surface that has text", () => {
    expect(named([sample(), kept("ex.chat-1", { ...marked(1), id: "refined" })])).toEqual(AS_ITSELF("ex.chat-1"));
    expect(named([sample(), kept("ex.chat-1", { ...marked(1), id: "refined 4" })])).toEqual(AS_ITSELF("ex.chat-1"));
  });

  it("a sample's own marker-shaped string, removed or renumbered by the designer", () => {
    const oily = edit(surface(), (s) => (kids(s)[1].text = "Olive oil (refined)"));
    expect(named([sample(oily), kept("ex.chat-1", edit(marked(1, oily), (s) => (kids(s)[1].text = "Olive oil")))])).toEqual(AS_ITSELF("ex.chat-1"));
    expect(named([sample(oily), kept("ex.chat-1", edit(marked(1, oily), (s) => (kids(s)[1].text = "Olive oil (refined 2)")))])).toEqual(
      AS_ITSELF("ex.chat-1"),
    );
  });

  it("a source example that changed by a marker-shaped ending only", () => {
    const changedSample = sample(edit(surface(), (s) => (kids(s)[2].text = "Continue (refined)")));
    expect(named([changedSample, kept("ex.chat-1", marked(1))])).toEqual(AS_ITSELF("ex.chat-1"));
  });

  it("a legacy entry edited by a marker-shaped ending", () => {
    expect(named([sample(), legacy("ex.chat-1", edit(marked(1), (s) => (kids(s)[2].text = "Continue (refined)")))])).toEqual(AS_ITSELF("ex.chat-1"));
  });

  it("when the walk finds a different first text than the one scripted refinement marked, the screen is named as itself", () => {
    // Two texts under sibling keys: reordering them makes the unmarked one first, so nothing is ignored.
    const two = (): Any => ({ intent: INTENT, root: { a: { text: "A" }, b: { text: "B" } } });
    const markedThenReordered = { intent: INTENT, root: { b: { text: "B" }, a: { text: "A (refined)" } } };
    expect(named([sample(two()), kept("ex.chat-1", markedThenReordered)])).toEqual(AS_ITSELF("ex.chat-1"));
  });
});

describe("C-A1-1: the next Keep records what the replay was named after", () => {
  it("a changed screen's next Keep records that screen, not the sample, and genuine generations never stack the suffix", () => {
    const changed = kept("ex.chat-1", edit(marked(1), (s) => (kids(s)[2].text = "Continue (refined)")));
    const root = scriptedReplaySource([sample(), changed] as never, INTENT)!;
    const next = acceptedExampleEntry({
      id: "ex.chat-2",
      intent: INTENT,
      thread: [{ prompt: "a", applied: false }, { prompt: "b", applied: false }],
      surface: marked(2),
      root,
      system: SYSTEM,
    }) as Any;
    expect(next[EXAMPLE_SOURCE].example.id).toBe("ex.chat-1");

    const g1 = kept("ex.chat-1", marked(1));
    const first = scriptedReplaySource([sample(), g1] as never, INTENT)!;
    const g2 = acceptedExampleEntry({ id: "ex.chat-2", intent: INTENT, thread: [{ prompt: "a", applied: false }, { prompt: "b", applied: false }], surface: marked(2), root: first, system: SYSTEM }) as Any;
    expect(g2.name).toBe("Plan comparison (demo replay)");
    expect(g2[EXAMPLE_SOURCE].example.id).toBe("ex.plan");
  });
});

describe("C-A1-1: the documented limit, at the one place scripted refinement writes", () => {
  it("a marker removed, renumbered or typed on the first text cannot be told from scripted refinement", () => {
    // Accepted by the owner: these surfaces are exactly what scripted refinement produces from the sample.
    expect(named([sample(), kept("ex.chat-1", surface())])).toEqual(AFTER_SAMPLE("ex.chat-1"));
    expect(named([sample(), kept("ex.chat-1", edit(surface(), (s) => (kids(s)[0].text = "Choose a plan (refined 7)")))])).toEqual(AFTER_SAMPLE("ex.chat-1"));
  });
});

describe("C-A1-1: model context stays exact", () => {
  it("a copy whose first text gained the marker is still sent to the model; an unchanged copy is not", () => {
    const S = sample();
    const copy = kept("ex.chat-1", surface(), record("ex.plan", "Plan comparison", "example-copy"));
    const markedCopy = kept("ex.chat-2", marked(1), record("ex.plan", "Plan comparison", "example-copy"));
    expect(examplesForModel([S, copy] as never).map((e: Any) => e.id)).toEqual(["ex.plan"]);
    expect(examplesForModel([S, markedCopy] as never).map((e: Any) => e.id)).toEqual(["ex.plan", "ex.chat-2"]);
  });
});

describe("C-A1-1: findProbableReplays uses the same narrowed comparison", () => {
  it("still flags a scripted refinement, and no longer treats a marker-shaped edit elsewhere as one", () => {
    const refinedReplay = { id: "ex.chat-1", intent: INTENT, prompt: "unrelated words", surface: marked(2) };
    expect(findProbableReplays([sample(), refinedReplay] as never, ["ex.plan"])).toEqual([{ id: "ex.chat-1", source: "ex.plan", kind: "probable-replay" }]);
    const elsewhere = { id: "ex.chat-1", intent: INTENT, prompt: "unrelated words", surface: edit(marked(1), (s) => (kids(s)[2].text = "Continue (refined)")) };
    expect(findProbableReplays([sample(), elsewhere] as never, ["ex.plan"])).toEqual([]);
  });
});
