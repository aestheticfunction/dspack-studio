/**
 * A1: structured provenance for screens made from examples
 * (docs/repositioning/d1-publication/functional/STRUCTURED-PROVENANCE.md, section 6; A1.md).
 *
 * The numbers in the test names are the scope's tests. Each was written before the implementation, against `main` at
 * e3160cf, where every one of them fails: the module did not exist, and the replay and model-context rules below did
 * not hold.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  EXAMPLE_SOURCE,
  exampleCopyEntry,
  exampleSourceOf,
  exampleSourceProblems,
  examplesForModel,
  sourceSystemOf,
} from "./example-source";
import { acceptedExampleEntry, existingExampleFor, findProbableReplays, scriptedReplaySource } from "./build";

type Entry = { id: string; intent?: string; name?: string; prompt?: string; description?: string; surface?: unknown; [key: string]: unknown };

const SYSTEM = { name: "shadcn/ui", version: "3.2.0" };
const surface = (text: string, extra: Record<string, unknown> = {}) => ({ dspackSurface: "0.1", system: "shadcn/ui", intent: "i", root: { component: "card", text, ...extra } });
const E: Entry = { id: "ex.expense", intent: "i", name: "Expense report", prompt: "an expense form", description: "What the example shows.", surface: surface("Expenses") };
const OTHER: Entry = { id: "ex.other", intent: "j", name: "Other", prompt: "something else", surface: surface("Other") };

const copyOf = (source: Entry, id: string, changes: Partial<Entry> = {}): Entry => ({
  ...exampleCopyEntry({ id, intent: String(source.intent), name: `${source.name} 2`, surface: structuredClone(source.surface), example: { id: source.id, name: String(source.name), ...(source.prompt ? { prompt: source.prompt } : {}) }, system: SYSTEM }),
  ...changes,
});
const replayOf = (source: Entry, id: string, changes: Partial<Entry> = {}): Entry => ({
  ...acceptedExampleEntry({ id, intent: String(source.intent), thread: [{ prompt: "typed words", applied: false }], surface: structuredClone(source.surface), root: { id: source.id, name: String(source.name), ...(source.prompt ? { prompt: source.prompt } : {}) }, system: SYSTEM }),
  ...changes,
});
/** A copy or kept replay made before A1: the same fields, with the sentence in its description and no record. */
const legacyOf = (source: Entry, id: string, changes: Partial<Entry> = {}): Entry => ({
  id,
  intent: String(source.intent),
  name: `${source.name} (demo replay)`,
  prompt: String(source.prompt),
  description: `Saved from a demo replay of ${source.id}. It was not generated from a request.`,
  surface: structuredClone(source.surface),
  ...changes,
});

/* --------------------------------------------- the field --------------------------------------------- */

describe("A1 test 14: x-source is strict on write", () => {
  const good = { kind: "example-copy", example: { id: "ex.expense", name: "Expense report" }, system: { name: "shadcn/ui", version: "3.2.0" } };

  it("accepts the two kinds, with or without the design system's version", () => {
    expect(exampleSourceProblems(good)).toEqual([]);
    expect(exampleSourceProblems({ ...good, kind: "example-replay" })).toEqual([]);
    expect(exampleSourceProblems({ ...good, system: { name: "shadcn/ui" } })).toEqual([]);
  });

  it.each([
    ["not an object", "copy"],
    ["a list", [good]],
    ["null", null],
    ["an unknown kind", { ...good, kind: "example-refined" }],
    ["no kind", { example: good.example, system: good.system }],
    ["an extra key", { ...good, approved: true }],
    ["an extra key on the example", { ...good, example: { ...good.example, digest: "abc" } }],
    ["an extra key on the design system", { ...good, system: { ...good.system, url: "https://example.com" } }],
    ["no example", { kind: good.kind, system: good.system }],
    ["an empty example id", { ...good, example: { id: "", name: "Expense report" } }],
    ["a blank example name", { ...good, example: { id: "ex.expense", name: "   " } }],
    ["a number for a name", { ...good, example: { id: "ex.expense", name: 7 } }],
    ["no design-system name", { ...good, system: { version: "3.2.0" } }],
    ["an empty version", { ...good, system: { name: "shadcn/ui", version: "" } }],
    ["a number for a version", { ...good, system: { name: "shadcn/ui", version: 3 } }],
    ["an over-long string", { ...good, example: { id: "ex.expense", name: "x".repeat(201) } }],
  ])("refuses %s", (_what, value) => {
    expect(exampleSourceProblems(value).length).toBeGreaterThan(0);
  });
});

describe("A1 tests 11 and 14: x-source is tolerant on read, and the legacy sentence still reads", () => {
  const record = { kind: "example-replay", example: { id: "ex.expense", name: "Expense report" }, system: SYSTEM };

  it("reads a well-formed record", () => {
    expect(exampleSourceOf({ id: "ex.chat-1", [EXAMPLE_SOURCE]: record })).toEqual({ structured: true, ...record });
  });

  it("ignores keys it does not know, so a later version can add one", () => {
    expect(exampleSourceOf({ id: "ex.chat-1", [EXAMPLE_SOURCE]: { ...record, later: 1, example: { ...record.example, more: true } } })).toEqual({ structured: true, ...record });
  });

  it("treats a malformed record as absent, falling back to the legacy sentence when there is one", () => {
    const sentence = "Saved from a demo replay of ex.expense. It was not generated from a request.";
    expect(exampleSourceOf({ id: "ex.chat-1", [EXAMPLE_SOURCE]: { kind: "nonsense" } })).toBeNull();
    expect(exampleSourceOf({ id: "ex.chat-1", [EXAMPLE_SOURCE]: "https://example.com/x" })).toBeNull();
    expect(exampleSourceOf({ id: "ex.chat-1", description: sentence, [EXAMPLE_SOURCE]: { kind: "example-copy" } })).toEqual({ structured: false, kind: "unknown", example: { id: "ex.expense" } });
  });

  it("reads a legacy record (the sentence only) as a source of unknown kind, named by id only", () => {
    expect(exampleSourceOf(legacyOf(E, "ex.chat-1"))).toEqual({ structured: false, kind: "unknown", example: { id: "ex.expense" } });
  });

  it("prefers the record to the sentence, and finds nothing in an ordinary entry", () => {
    expect(exampleSourceOf({ ...legacyOf(E, "ex.chat-1"), [EXAMPLE_SOURCE]: record })).toEqual({ structured: true, ...record });
    expect(exampleSourceOf(E)).toBeNull();
    expect(exampleSourceOf({ id: "ex.chat-1", description: "Refined by a model from the demo sample ex.expense." })).toBeNull();
  });

  it("names the design system from a contract's own name and version", () => {
    expect(sourceSystemOf({ name: "shadcn/ui", version: "3.2.0" })).toEqual({ name: "shadcn/ui", version: "3.2.0" });
    expect(sourceSystemOf({ name: "Acme UI" })).toEqual({ name: "Acme UI" });
    expect(sourceSystemOf({ name: "Acme UI", version: "" })).toEqual({ name: "Acme UI" });
    expect(sourceSystemOf({ version: "1.0.0" })).toBeNull();
    expect(sourceSystemOf(null)).toBeNull();
  });
});

/* --------------------------------------------- writers --------------------------------------------- */

describe("A1 tests 1 and 12: the two writers that record a source", () => {
  it("1: Make it my screen records an example copy, with the example's id and name and the design system, and no description", () => {
    const copy = exampleCopyEntry({ id: "ex.chat-1", intent: "i", name: "Team expenses", surface: E.surface, example: { id: E.id, name: "Expense report", prompt: "an expense form" }, system: SYSTEM });
    expect(copy).toEqual({
      id: "ex.chat-1",
      intent: "i",
      name: "Team expenses",
      prompt: "an expense form",
      surface: E.surface,
      [EXAMPLE_SOURCE]: { kind: "example-copy", example: { id: "ex.expense", name: "Expense report" }, system: { name: "shadcn/ui", version: "3.2.0" } },
    });
    expect("description" in copy).toBe(false);
    expect(exampleSourceProblems(copy[EXAMPLE_SOURCE])).toEqual([]);
    // An example with no prompt is paired with its name, as before.
    expect(exampleCopyEntry({ id: "ex.chat-2", intent: "i", name: "N", surface: {}, example: { id: "ex.bare", name: "Bare" }, system: SYSTEM }).prompt).toBe("Bare");
  });

  it("12: keeping a demo replay records an example replay of its root, and no longer writes the sentence (SP-3)", () => {
    const kept = replayOf(E, "ex.chat-1");
    expect(kept.description).toBeUndefined();
    expect(kept[EXAMPLE_SOURCE]).toEqual({ kind: "example-replay", example: { id: "ex.expense", name: "Expense report" }, system: SYSTEM });
    expect(kept.name).toBe("Expense report (demo replay)");
    expect(kept.prompt).toBe("an expense form");
    expect(JSON.stringify(kept)).not.toContain("typed words");
    // A root with no name is recorded under its id.
    const bare = acceptedExampleEntry({ id: "ex.chat-2", intent: "i", thread: [{ prompt: "w", applied: false }], surface: {}, root: { id: "ex.bare" }, system: SYSTEM });
    expect(bare[EXAMPLE_SOURCE]).toEqual({ kind: "example-replay", example: { id: "ex.bare", name: "ex.bare" }, system: SYSTEM });
  });

  it("SP-5: a model's refinement of a replay records no source, and keeps its sentence", () => {
    const refined = acceptedExampleEntry({ id: "ex.chat-1", intent: "i", thread: [{ prompt: "w", applied: false }, { prompt: "shorter", applied: true }], surface: surface("Changed"), root: { id: E.id, name: "Expense report", prompt: "an expense form" }, system: SYSTEM });
    expect(refined[EXAMPLE_SOURCE]).toBeUndefined();
    expect(refined.description).toBe("Refined by a model from the demo sample ex.expense. The request typed before that sample was not applied.");
    expect(exampleSourceOf(refined)).toBeNull();
  });

  it("a request a model applied records no source", () => {
    const made = acceptedExampleEntry({ id: "ex.chat-1", intent: "i", thread: [{ prompt: "a form", applied: true }], surface: surface("Made"), system: SYSTEM });
    expect(made[EXAMPLE_SOURCE]).toBeUndefined();
    expect(exampleSourceOf(made)).toBeNull();
  });

  it("a replay of a block's example call, of no known root, or in a contract with no name keeps today's sentence and records nothing", () => {
    const block = acceptedExampleEntry({ id: "ex.chat-1", intent: "i", thread: [{ prompt: "w", applied: false }], surface: {}, root: { id: "block:records-table", name: "The records-table block's example" }, system: SYSTEM });
    expect(block[EXAMPLE_SOURCE]).toBeUndefined();
    expect(block.description).toBe("Saved from a demo replay of block:records-table. It was not generated from a request.");
    const rootless = acceptedExampleEntry({ id: "ex.chat-2", intent: "i", thread: [{ prompt: "w", applied: false }], surface: {}, system: SYSTEM });
    expect(rootless[EXAMPLE_SOURCE]).toBeUndefined();
    expect(rootless.description).toBe("Saved from a demo replay of an earlier surface. It was not generated from a request.");
    const unnamed = acceptedExampleEntry({ id: "ex.chat-3", intent: "i", thread: [{ prompt: "w", applied: false }], surface: {}, root: { id: E.id, name: "Expense report" }, system: null });
    expect(unnamed[EXAMPLE_SOURCE]).toBeUndefined();
    expect(unnamed.description).toBe("Saved from a demo replay of ex.expense. It was not generated from a request.");
  });
});

/* ------------------------------- problem 5, and every route to it ------------------------------- */

describe("A1 test 7: a replay never plays a changed screen under its source's name", () => {
  const play = (examples: Entry[], intent = "i") => {
    const source = scriptedReplaySource(examples, intent);
    return source && { id: source.id, name: source.name, played: source.example.id };
  };

  it("an example copy is never what a replay plays (SP-4), changed or not", () => {
    expect(play([E, copyOf(E, "ex.chat-1")])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.expense" });
    expect(play([E, copyOf(E, "ex.chat-1", { surface: surface("My expenses") })])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.expense" });
    // A purpose whose only screens are copies has nothing to replay.
    expect(play([OTHER, copyOf(E, "ex.chat-1")])).toBeNull();
  });

  it("an unchanged kept replay plays under its example's name, as before", () => {
    expect(play([E, replayOf(E, "ex.chat-1")])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-1" });
  });

  it("a changed kept replay plays under its own name, never its example's", () => {
    expect(play([E, replayOf(E, "ex.chat-1", { surface: surface("My expenses") })])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-1" });
  });

  it("a changed legacy entry plays under its own name; an unchanged one, under its example's, as before", () => {
    expect(play([E, legacyOf(E, "ex.chat-1", { surface: surface("My expenses") })])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-1" });
    expect(play([E, legacyOf(E, "ex.chat-1")])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-1" });
  });

  it("an ordinary duplicate, with no source, plays under its own name", () => {
    const duplicate: Entry = { id: "ex.expense-2", intent: "i", name: "Expense report (copy)", prompt: "an expense form", surface: structuredClone(E.surface) };
    expect(play([E, duplicate])).toEqual({ id: "ex.expense-2", name: "Expense report (copy)", played: "ex.expense-2" });
  });

  it("the scripted marker a replay is kept with is not a change; a designer's change beside it is", () => {
    // Build keeps a replay only after a scripted "refinement", which marks the first text (" (refined)", then
    // " (refined 2)" and so on). That marker alone leaves the replay named after its example, as before A1.
    const marked = replayOf(E, "ex.chat-1", { surface: surface("Expenses (refined)") });
    expect(play([E, marked])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-1" });
    const markedTwice = replayOf(E, "ex.chat-1", { surface: surface("Expenses (refined 2)") });
    expect(play([E, markedTwice])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-1" });
    const changed = replayOf(E, "ex.chat-1", { surface: surface("My expenses (refined)") });
    expect(play([E, changed])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-1" });
  });

  it("marked generations, kept one after another, name the example and never stack the suffix", () => {
    const g1 = replayOf(E, "ex.chat-1", { surface: surface("Expenses (refined)") });
    const first = scriptedReplaySource([E, g1], "i")!;
    const g2 = acceptedExampleEntry({ id: "ex.chat-2", intent: "i", thread: [{ prompt: "w", applied: false }, { prompt: "x", applied: false }], surface: surface("Expenses (refined 2)"), root: first, system: SYSTEM });
    expect(g2.name).toBe("Expense report (demo replay)");
    expect(g2[EXAMPLE_SOURCE]).toEqual({ kind: "example-replay", example: { id: "ex.expense", name: "Expense report" }, system: SYSTEM });
    expect(play([E, g1, g2])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-2" });
  });

  it("a renamed source is named as it is now; a removed one is not named at all", () => {
    expect(play([{ ...E, name: "Claims" }, replayOf(E, "ex.chat-1")])).toEqual({ id: "ex.expense", name: "Claims", played: "ex.chat-1" });
    expect(play([OTHER, replayOf(E, "ex.chat-1")])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-1" });
    expect(play([OTHER, legacyOf(E, "ex.chat-1")])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-1" });
  });

  it("over several generations, a source is followed only while the surface is the one played", () => {
    // Unchanged all the way back: the example is named.
    const r1 = replayOf(E, "ex.chat-1");
    const r2 = acceptedExampleEntry({ id: "ex.chat-2", intent: "i", thread: [{ prompt: "w", applied: false }], surface: structuredClone(E.surface), root: { id: r1.id, name: String(r1.name) }, system: SYSTEM });
    expect(play([E, r1, r2])).toEqual({ id: "ex.expense", name: "Expense report", played: "ex.chat-2" });
    // A changed middle generation stops the walk there: the screen named is the one whose surface is played.
    const changed = surface("My expenses");
    const m1 = replayOf(E, "ex.chat-1", { surface: changed });
    const m2 = acceptedExampleEntry({ id: "ex.chat-2", intent: "i", thread: [{ prompt: "w", applied: false }], surface: structuredClone(changed), root: { id: m1.id, name: String(m1.name) }, system: SYSTEM });
    expect(play([E, m1, m2])).toEqual({ id: "ex.chat-1", name: "Expense report (demo replay)", played: "ex.chat-2" });
    // A cycle cannot loop.
    const a = replayOf(E, "ex.chat-5", { [EXAMPLE_SOURCE]: { kind: "example-replay", example: { id: "ex.chat-6", name: "B" }, system: SYSTEM } });
    const b = replayOf(E, "ex.chat-6", { [EXAMPLE_SOURCE]: { kind: "example-replay", example: { id: "ex.chat-5", name: "A" }, system: SYSTEM } });
    expect(play([a, b])?.played).toBe("ex.chat-6");
  });

  it("another purpose's copy never plays", () => {
    expect(play([E, OTHER, copyOf(OTHER, "ex.chat-1")], "j")).toEqual({ id: "ex.other", name: "Other", played: "ex.other" });
  });
});

describe("A1 tests 8 and 9: the replay lookups ignore a deliberate copy (SP-4)", () => {
  it("8: existingExampleFor never answers with a copy", () => {
    const copy = copyOf(E, "ex.chat-1");
    expect(existingExampleFor([copy], "i", E.surface)).toBeNull();
    expect(existingExampleFor([E, copy], "i", E.surface)?.id).toBe("ex.expense");
    // A kept replay and an ordinary entry still count, as before.
    expect(existingExampleFor([replayOf(E, "ex.chat-2")], "i", E.surface)?.id).toBe("ex.chat-2");
  });

  it("9: findProbableReplays never reports a copy, and reports a structured kept replay as labelled", () => {
    const base = [E.id];
    expect(findProbableReplays([E, copyOf(E, "ex.chat-1")], base)).toEqual([]);
    expect(findProbableReplays([E, replayOf(E, "ex.chat-2")], base)).toEqual([{ id: "ex.chat-2", source: "ex.expense", kind: "labelled-replay" }]);
    expect(findProbableReplays([E, legacyOf(E, "ex.chat-3")], base)).toEqual([{ id: "ex.chat-3", source: "ex.expense", kind: "labelled-replay" }]);
  });
});

/* ------------------------------------------- model context ------------------------------------------- */

describe("A1 test 10: examplesForModel leaves out only what would repeat a pair the model already receives", () => {
  const ids = (list: Entry[]) => examplesForModel(list).map((e) => e.id);

  it("zero, one and two unchanged copies give the model the same examples", () => {
    const none = [E, OTHER];
    expect(examplesForModel(none)).toEqual(none);
    expect(examplesForModel([...none, copyOf(E, "ex.chat-1")])).toEqual(none);
    expect(examplesForModel([...none, copyOf(E, "ex.chat-1"), copyOf(E, "ex.chat-2")])).toEqual(none);
  });

  it("leaves out an unchanged kept replay and an unchanged legacy entry too", () => {
    expect(ids([E, replayOf(E, "ex.chat-1"), legacyOf(E, "ex.chat-2")])).toEqual(["ex.expense"]);
  });

  it("sends a changed copy, a copy with other words, and a copy whose source is missing or for another purpose", () => {
    expect(ids([E, copyOf(E, "ex.chat-1", { surface: surface("My expenses") })])).toEqual(["ex.expense", "ex.chat-1"]);
    expect(ids([E, copyOf(E, "ex.chat-1", { prompt: "a form to claim travel costs" })])).toEqual(["ex.expense", "ex.chat-1"]);
    expect(ids([OTHER, copyOf(E, "ex.chat-1")])).toEqual(["ex.other", "ex.chat-1"]);
    expect(ids([E, copyOf(E, "ex.chat-1", { intent: "j" })])).toEqual(["ex.expense", "ex.chat-1"]);
  });

  it("compares what the model reads: prompt, else description, else id; and the surface as JSON, whatever its key order", () => {
    const noPrompt: Entry = { id: "ex.np", intent: "i", description: "Shown when nothing loads.", surface: surface("Nothing") };
    const copy = copyOf(noPrompt, "ex.chat-1");
    // A copy of an example with no prompt is paired with the example's name, which is not what the example sends.
    expect(ids([noPrompt, copy])).toEqual(["ex.np", "ex.chat-1"]);
    const same = { ...copy, prompt: undefined, description: "Shown when nothing loads." } as Entry;
    delete same.prompt;
    expect(ids([noPrompt, same])).toEqual(["ex.np"]);
    const reordered = { ...copyOf(E, "ex.chat-2"), surface: { root: { text: "Expenses", component: "card" }, intent: "i", system: "shadcn/ui", dspackSurface: "0.1" } };
    expect(ids([E, reordered])).toEqual(["ex.expense"]);
    const marked = copyOf(E, "ex.chat-3", { surface: surface("Expenses (refined)") });
    expect(ids([E, marked])).toEqual(["ex.expense", "ex.chat-3"]);
  });

  it("keeps the order of what it sends, and never leaves out an ordinary duplicate", () => {
    const duplicate: Entry = { id: "ex.dup", intent: "i", name: "Expense report (copy)", prompt: "an expense form", surface: structuredClone(E.surface) };
    expect(ids([copyOf(E, "ex.chat-1"), OTHER, E, duplicate])).toEqual(["ex.other", "ex.expense", "ex.dup"]);
  });

  it("keeps one of a group whose sources point only at each other", () => {
    const a = copyOf(E, "ex.chat-5", { [EXAMPLE_SOURCE]: { kind: "example-copy", example: { id: "ex.chat-6", name: "B" }, system: SYSTEM } });
    const b = copyOf(E, "ex.chat-6", { [EXAMPLE_SOURCE]: { kind: "example-copy", example: { id: "ex.chat-5", name: "A" }, system: SYSTEM } });
    expect(ids([a, b])).toEqual(["ex.chat-5"]);
  });

  it("leaves a list without sources exactly as it was, and accepts none", () => {
    const shadcn = JSON.parse(readFileSync(fileURLToPath(new URL("../../../apps/composer/shadcn-v3-project/shadcn-ui.dspack.json", import.meta.url)), "utf8")) as { examples: Entry[] };
    expect(examplesForModel(shadcn.examples)).toEqual(shadcn.examples);
    expect(examplesForModel(undefined)).toEqual([]);
  });
});

/* ------------------------------------- independence from approval ------------------------------------- */

describe("A1 test 13: nothing about approval, eligibility, discovery, checks or publication reads a source", () => {
  it("no module under compositions, authority, discovery, tasks or prepared mentions x-source or the provenance module", async () => {
    const { readdirSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const root = fileURLToPath(new URL(".", import.meta.url));
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.ts$/.test(name) && !/\.test\.ts$/.test(name)) {
          const text = readFileSync(path, "utf8");
          if (text.includes("x-source") || text.includes("example-source") || /exampleSourceOf|examplesForModel/.test(text)) offenders.push(path.slice(root.length));
        }
      }
    };
    for (const dir of ["compositions", "authority", "discovery", "tasks", "prepared"]) walk(join(root, dir));
    expect(offenders).toEqual([]);
  });
});
