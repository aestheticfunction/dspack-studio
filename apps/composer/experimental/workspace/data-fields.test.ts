/**
 * A4: data fields a designer declares on a draft, and binding what a draft shows to them
 * (docs/repositioning/d1-publication/functional/A4.md; ROADMAP.md section 2.3).
 *
 * Everything here runs the workspace's own path: a screen kept in Build is converted and stored as A3 does it, each
 * change is one edit through `editDraft` (composer-core's `editComposition`, then the packaged loader), each draft is
 * re-checked by the governed pipeline (`checkVersion`), and what is drawn is read from the emitted messages. Both design
 * systems and both A2UI versions. Nothing is mocked.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  compositionPins,
  declareDataField,
  flattenStructure,
  instantiate,
  optionalValueUses,
  pinsFor,
  removeDataField,
  repeatElement,
  structureOf,
  unresolvedReferences,
  versionKey,
  type CompositionDefinition,
  type Governor,
  type StructureNode,
} from "@dspack-studio/composer-core/compositions";
import { describeComposition } from "@dspack-studio/composer-core/discovery";
import { exampleSourceOf } from "@dspack-studio/composer-core";
import { browserEmit } from "../../app/validation";
import astryxContract from "../../astryx-project/astryx.dspack.json";
import { installedToolchain } from "../../lib/toolchain.mjs";
import shadcnContract from "../../shadcn-v3-project/shadcn-ui.dspack.json";
import { approveVersion, checkIsCurrent, createDraft, discardDraftVersion, editDraft, emptyData, exampleIssues } from "./authoring";
import { SAMPLE_CONTEXT, scopedStore, type WorkspaceContext } from "./context";
import { conversionNeeds, conversionOf, conversionRecord, planConversion, storeConversion, type ConversionPlan, type ConvertibleScreen } from "./conversion";
import { fieldLabel, fieldNameFrom, kindLabel, missingValueSaid, removalRefusal, usesInWords } from "./data-fields";
import { applyActionChange, newAction } from "./interaction";
import { blankComposition, createComposition } from "./new-composition";
import { wireframedNames } from "./registries";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary } from "./runtime";
import { readRecord, writeRecord, type KeyValueStore } from "./storage";
import { applyContent, applyInsert, assignId, contentProblem, fieldsInScope, fromParts, moveNode, numericPaths, optionalNote, removeNode, renameId, textFields, toParts } from "./template-editing";
import { emptyHistory, plan, record, restoreTracked } from "./undo-history";

type Json = Record<string, any>;
type System = "astryx" | "shadcn";
type Version = "0.9.1" | "1.0";
const VERSIONS: Version[] = ["0.9.1", "1.0"];

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

type Memory = KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void };
function memory(): Memory {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const PROJECT = { shadcn: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c41", astryx: "7a1d9c3a-0b5e-4b8a-9f2c-1e7d4a5b6c42" } as const;
const ctx = (system: System): WorkspaceContext => ({ kind: "project", id: PROJECT[system], name: "A4", referenceId: system });
const CONTRACT = { astryx: astryxContract as unknown as Json, shadcn: shadcnContract as unknown as Json };
const AT = new Date("2026-12-13T09:00:00.000Z");

function screenOf(system: System, entry: Json): ConvertibleScreen {
  const binding = bindingFor(ctx(system));
  const result = browserEmit(binding.contract, binding.profile, [{ name: entry.id, surface: entry.surface }]);
  const s = result.surfaces[0]!;
  return {
    id: entry.id,
    name: entry.name ?? entry.id,
    intent: entry.intent,
    ...(typeof entry.prompt === "string" ? { prompt: entry.prompt } : {}),
    ...(typeof entry.description === "string" ? { description: entry.description } : {}),
    surface: entry.surface,
    reference: false,
    source: exampleSourceOf(entry),
    drawn: { ok: true, emitted: { messages: s.messages!, catalog: result.catalog } },
    wireframed: new Set(wireframedNames(system, result.catalog)),
  };
}
const packaged = (system: System, id: string) => screenOf(system, structuredClone((CONTRACT[system].examples as Json[]).find((e) => e.id === id)!));

const governors = new Map<string, Promise<Governor>>();
const governor = (system: System, version: Version = "0.9.1") => {
  const k = `${system}@${version}`;
  if (!governors.has(k)) governors.set(k, governorFor("none", undefined, version, bindingFor(ctx(system))));
  return governors.get(k)!;
};
const made = (p: ConversionPlan) => {
  if (p.outcome !== "made") throw new Error(`not made: ${JSON.stringify(p)}`);
  return p;
};

/** A workspace with one stored draft, edited as the Library edits it. */
interface Bench {
  system: System;
  base: Memory;
  store: KeyValueStore;
  g: Governor;
  id: string;
  version: number;
  loaded: LoadedLibrary;
  wire: ReadonlySet<string>;
  screen?: ConvertibleScreen;
}
const draftOf = (b: Bench) => b.loaded.library.get(b.id, b.version)!;

/** A screen kept in Build, converted and stored as A3 does it. */
async function converted(system: System, example: string, version: Version = "0.9.1"): Promise<Bench> {
  const base = memory();
  const store = scopedStore(base, ctx(system))!;
  const binding = bindingFor(ctx(system));
  const g = await governor(system, version);
  const screen = packaged(system, example);
  const loaded = await loadLibrary(store, { world: "sample", binding });
  const p = made(await planConversion({ screen, binding, governor: g, taken: [], block: null }));
  const stored = await storeConversion(loaded, p.definition, await conversionRecord(p.definition, screen, PROJECT[system], AT), store);
  if (!stored.ok) throw new Error(stored.reason);
  return { system, base, store, g, id: p.definition.id, version: 1, loaded: stored.loaded, wire: screen.wireframed, screen };
}

/** A blank composition, made and stored as "New composition" does it. */
async function blank(system: System, purpose: string, version: Version = "0.9.1"): Promise<Bench> {
  const base = memory();
  const store = scopedStore(base, ctx(system))!;
  const binding = bindingFor(ctx(system));
  const g = await governor(system, version);
  const loaded = await loadLibrary(store, { world: "sample", binding });
  const def = blankComposition(binding, { name: "Account notices", purpose }, []);
  const r = await createComposition(loaded, def, store);
  if (!r.ok) throw new Error(r.reason);
  return { system, base, store, g, id: r.id, version: 1, loaded: r.loaded, wire: new Set() };
}

type Op = (d: CompositionDefinition) => { ok: true } | { ok: false; reason: string } | void;
/**
 * One edit, as the Library runs it: tried on a copy first, so a refusal is said and nothing is written; then applied
 * through editDraft, where the loader has the last word. Returns the refusal, or null.
 */
async function edit(b: Bench, op: Op): Promise<string | null> {
  const dry = op(structuredClone(draftOf(b)));
  if (dry && !dry.ok) return dry.reason;
  const r = await editDraft(b.loaded, b.id, b.version, (d) => void op(d), b.store);
  if (!r.ok) return r.reason;
  b.loaded = r.loaded;
  return null;
}

const nodes = (d: CompositionDefinition, state = d.states[0]!.id) => flattenStructure(structureOf(d.states.find((s) => s.id === state)!));
const find = (d: CompositionDefinition, found: (n: StructureNode) => boolean): StructureNode => {
  const n = nodes(d).find(found);
  if (!n) throw new Error("no such element");
  return n;
};
const showing = (text: string) => (n: StructureNode) => n.text === text || n.props?.label === text || n.props?.title === text;

/** Bind what an element shows, as the content editor's Apply does: checked first, then one edit. */
async function setContent(b: Bench, key: string, field: string, value: unknown): Promise<string | null> {
  const d = draftOf(b);
  const change = { stateId: d.states[0]!.id, key, field, value };
  const problem = contentProblem(d, CONTRACT[b.system], change);
  if (problem) return problem;
  return edit(b, (x) => applyContent(x, change));
}

/** What the governed pipeline draws for one example's data, as text. */
async function drawn(b: Bench, data?: Json): Promise<string> {
  const d = draftOf(b);
  const r = await instantiate(b.g, d, { surfaceId: `${d.id}-a4-1`, data: data ?? (d.scenarios[0]!.data as Json) });
  if (!r.ok) throw new Error(`${r.stage}: ${r.reason}`);
  return JSON.stringify(r.instance.messages);
}
const needs = (b: Bench) => {
  const n = conversionNeeds(b.g, draftOf(b), b.wire);
  if (!n) throw new Error("no list");
  return n;
};

const NO_DATA = "Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing.";
const unshown = (name: string) => `The data field “${fieldLabel(name)}” is not shown anywhere yet. Select the text it should fill and choose it under “What it shows”, or remove the field.`;

// Each design system's own screen, and a fixed text on it the template editor can set.
const SUBJECTS: Array<{ system: System; example: string; literal: string; field: string }> = [
  { system: "astryx", example: "ex.signup-basic", literal: "Create your account", field: "text" },
  { system: "shadcn", example: "ex.support-ticket-queue", literal: "Urgent", field: "text" },
];

describe("A3 to A4: a kept screen's fixed text bound to a declared data field", () => {
  for (const s of SUBJECTS)
    for (const version of VERSIONS) {
      it(`${s.system}, A2UI ${version}: declare, bind, and the example's value is what is drawn`, async () => {
        const b = await converted(s.system, s.example, version);
        const original = structuredClone(draftOf(b));
        expect(original.data).toEqual([]);
        expect(needs(b).authoring[0]).toBe(NO_DATA);
        expect(await drawn(b)).toContain(s.literal);

        // Declare: the field, with its example value, in one validated edit.
        expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back, Ada"))).toBeNull();
        const declared = draftOf(b);
        expect(declared.data).toEqual([{ name: "headline", type: "string", required: true, minLength: 1, maxLength: 80 }]);
        expect(declared.scenarios.map((x) => x.data)).toEqual(original.scenarios.map(() => ({ headline: "Welcome back, Ada" })));
        // It is in the template editor's existing field list, and the example form's fields are the declared data.
        const target = find(declared, showing(s.literal));
        expect(fieldsInScope(declared, target).map((f) => f.path)).toContain("headline");
        for (const x of declared.scenarios) expect(exampleIssues(declared, x, CONTRACT[s.system])).toEqual([]);
        expect(emptyData(declared.data as Json[])).toEqual({ headline: "" });
        // Collected input and what actions send are another thing: untouched by declaring data.
        expect(declared.inputs).toEqual(original.inputs);
        expect(declared.actions).toEqual(original.actions);
        expect(declared.states).toEqual(original.states);

        // Bind: the existing reference to a field, set by the existing content edit.
        expect(await setContent(b, target.key, s.field, fromParts([{ kind: "field", path: "headline" }]))).toBeNull();
        const bound = draftOf(b);
        const expected = structuredClone(declared.states);
        const slot = flattenStructure(structureOf(bound.states[0]!)).find((n) => n.key === target.key)!;
        expect(slot.text).toEqual({ $prop: "headline" });
        // Only that element's text changed: its component, id, props, place and everything else are as kept.
        expect(JSON.stringify(bound.states).replace('{"$prop":"headline"}', JSON.stringify(s.literal))).toBe(JSON.stringify(expected));
        expect(bound.actions).toEqual(original.actions);
        expect(unresolvedReferences(bound)).toEqual([]);

        // The draft's checks run as before, and what is drawn is the example's value.
        const check = await checkVersion(b.g, bound, b.store);
        expect(check.approval, JSON.stringify(check.scenarios)).not.toBeNull();
        const first = await drawn(b);
        expect(first).toContain("Welcome back, Ada");
        expect(first).not.toContain(JSON.stringify(s.literal));

        // Change the example: the same template draws the new value.
        expect(await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, headline: "Good morning, Grace" }))).toBeNull();
        expect(draftOf(b).states).toEqual(bound.states);
        const second = await drawn(b);
        expect(second).toContain("Good morning, Grace");
        expect(second).not.toContain("Welcome back, Ada");
        // Unbinding puts fixed text back through the same edit.
        expect(await setContent(b, target.key, s.field, s.literal)).toBeNull();
        expect(draftOf(b).states).toEqual(original.states);
      });
    }

  it("two fields are declared and bound independently, and binding one clears nothing else in the list", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    const typed = "No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.";
    expect(needs(b).authoring).toContain(typed);
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "invitedBy", kind: "text", required: true }, "Grace Hopper"))).toBeNull();
    // Declaring is not binding: each declared field is named until something shows it, and the first line is gone.
    let n = needs(b);
    expect(n.authoring).not.toContain(NO_DATA);
    expect(n.authoring).toContain(unshown("headline"));
    expect(n.authoring).toContain(unshown("invitedBy"));
    expect(n.authoring).toContain(typed);

    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    n = needs(b);
    expect(n.authoring).not.toContain(unshown("headline"));
    expect(n.authoring).toContain(unshown("invitedBy"));
    // What A3 lists about typed fields and actions is still there: one field bound resolves that field only.
    expect(n.authoring).toContain(typed);

    expect(await setContent(b, "#intro", "text", fromParts([{ kind: "text", value: "Invited by " }, { kind: "field", path: "invitedBy" }, { kind: "text", value: "." }]))).toBeNull();
    n = needs(b);
    expect(n.authoring.filter((l) => l.startsWith("The data field"))).toEqual([]);
    expect(n.authoring).toContain(typed);
    const out = await drawn(b, { headline: "Welcome back", invitedBy: "Grace Hopper" });
    expect(out).toContain("Welcome back");
    expect(out).toContain("Invited by Grace Hopper.");
    // Text left as it was kept is simply fixed: nothing in the list asks for it to be bound.
    expect(n.authoring.some((l) => /Every text is fixed/.test(l))).toBe(false);
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
  });
});

describe("numbers, and true or false", () => {
  it("a number shown as text is written with the template language's own joining, and drawn as its digits", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number", required: true, minimum: 0, maximum: 500 }, 42))).toBeNull();
    const d = draftOf(b);
    const title = find(d, (n) => n.id === "title");
    const fields = fieldsInScope(d, title);
    expect(fields.find((f) => f.path === "seats")).toMatchObject({ type: "integer" });
    // A number alone: joined, because a text slot takes a string (the design system's own rule refuses a bare number).
    const alone = fromParts([{ kind: "field", path: "seats" }], numericPaths(fields));
    expect(alone).toEqual({ $concat: [{ $prop: "seats" }] });
    expect(toParts(alone)).toEqual([{ kind: "field", path: "seats" }]);
    expect(fromParts([{ kind: "field", path: "seats" }, { kind: "text", value: " seats left" }], numericPaths(fields))).toEqual({ $concat: [{ $prop: "seats" }, " seats left"] });
    expect(await setContent(b, "#title", "text", alone)).toBeNull();
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
    expect(await drawn(b)).toContain('"42"');
    expect(await drawn(b, { seats: 7 })).toContain('"7"');
    // Out of its declared range: refused at the data stage by the validation every instance runs.
    const r = await instantiate(b.g, draftOf(b), { surfaceId: "signup-a4-2", data: { seats: 501 } });
    expect(r).toMatchObject({ ok: false, stage: "data" });
  });

  it("a true-or-false field is declared and kept in examples, but is not offered as text, and binding it to text is refused", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "invited", kind: "boolean", required: true }, true))).toBeNull();
    const d = draftOf(b);
    expect(d.data).toEqual([{ name: "invited", type: "boolean", required: true }]);
    expect(d.scenarios[0]!.data).toEqual({ invited: true });
    const title = find(d, (n) => n.id === "title");
    expect(fieldsInScope(d, title).map((f) => f.path)).toContain("invited");
    expect(textFields(fieldsInScope(d, title)).map((f) => f.path)).not.toContain("invited");
    const before = JSON.stringify(d);
    expect(await setContent(b, "#title", "text", { $prop: "invited" })).toMatch(/true or false/);
    expect(JSON.stringify(draftOf(b))).toBe(before);
    expect(needs(b).authoring).toContain("The data field “Invited” is true or false, and nothing uses it yet. Text cannot show it; an action can send it, under “When pressed”.");
    // An action can send it (the existing payload), and it is then in use.
    expect(await edit(b, (x) => void (x.actions[0]!.payload = { invited: { $prop: "invited" } }))).toBeNull();
    expect(needs(b).authoring.some((l) => l.includes("“Invited”"))).toBe(false);
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
  });
});

describe("the words a designer reads", () => {
  it("a field's name is made from what the designer calls it, in the schema's own form", () => {
    expect(fieldNameFrom("Customer name")).toBe("customerName");
    expect(fieldNameFrom("  total due (USD) ")).toBe("totalDueUsd");
    expect(fieldNameFrom("customerName")).toBe("customerName");
    expect(fieldNameFrom("Order #")).toBe("order");
    expect(fieldNameFrom("2nd line")).toBe("field2ndLine");
    expect(fieldNameFrom("  ")).toBe("");
  });

  it("each declared shape has one plain name, and the value language's other shapes keep theirs", () => {
    expect(kindLabel({ name: "a", type: "string", maxLength: 80 })).toBe("Text");
    expect(kindLabel({ name: "a", type: "integer", minimum: 0, maximum: 9 })).toBe("Number");
    expect(kindLabel({ name: "a", type: "boolean" })).toBe("True or false");
    expect(kindLabel({ name: "a", type: "array", maxItems: 3, items: { type: "object", props: [{ name: "label", type: "string", maxLength: 9 }] } })).toBe("List of items");
    expect(kindLabel({ name: "a", type: "object", props: [{ name: "id", type: "string", maxLength: 9 }] })).toBe("Group of values");
    expect(kindLabel({ name: "a", type: "array", maxItems: 3, items: { type: "string", maxLength: 9 } })).toBe("List of values");
  });
});

describe("removing a data field", () => {
  it("a field something shows is refused, naming what shows it and where to change it; the draft and its examples are untouched", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    expect(await setContent(b, "#submit", "label", fromParts([{ kind: "text", value: "Join " }, { kind: "field", path: "headline" }]))).toBeNull();
    const stored = new Map(b.base.data);
    const before = JSON.stringify(draftOf(b));
    const refusal = await edit(b, (d) => removeDataField(d, "headline"));
    expect(refusal).toContain("“headline” is still used");
    const said = removalRefusal(draftOf(b), "headline")!;
    expect(said).toContain("“Headline” is still used, so it was not removed.");
    expect(said).toContain("the text of the text “title”");
    expect(said).toContain("the label of the button “submit”");
    expect(said).toContain("Select each one and choose other text under “What it shows”");
    expect(usesInWords(draftOf(b), "headline")).toEqual(["the text of the text “title”", "the label of the button “submit”"]);
    expect(JSON.stringify(draftOf(b))).toBe(before);
    expect(new Map(b.base.data)).toEqual(stored);
    // Unbind both, and it goes: the declaration and its value in every example, in one edit.
    expect(await setContent(b, "#title", "text", "Create your account")).toBeNull();
    expect(removalRefusal(draftOf(b), "headline")).toContain("the label of the button “submit”");
    expect(await setContent(b, "#submit", "label", "Create account")).toBeNull();
    expect(removalRefusal(draftOf(b), "headline")).toBeNull();
    expect(await edit(b, (d) => removeDataField(d, "headline"))).toBeNull();
    expect(draftOf(b).data).toEqual([]);
    expect(draftOf(b).scenarios.every((x) => !("headline" in x.data))).toBe(true);
    // It is what is stored: a reload reads the same draft.
    const again = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(JSON.stringify(again.library.get(b.id, 1))).toBe(JSON.stringify(draftOf(b)));
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
  });

  it("an edit may not leave a new reference naming nothing: undo cannot bring back a binding to a field since removed", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    let history = emptyHistory();
    const tracked = async (op: Op, what: string) => {
      const before = draftOf(b);
      const refused = await edit(b, op);
      if (!refused) history = record(history, before, draftOf(b), what);
      return refused;
    };
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    const change = (value: unknown) => ({ stateId: draftOf(b).states[0]!.id, key: "#title", field: "text", value });
    expect(await tracked((d) => applyContent(d, change({ $prop: "headline" })), "Text change")).toBeNull();
    // Undo and redo work on a binding like on any element edit.
    let p = plan(history, draftOf(b), "undo");
    expect(p.ok).toBe(true);
    expect(await tracked((d) => applyContent(d, change("Create your account")), "Text change")).toBeNull();
    expect(await edit(b, (d) => removeDataField(d, "headline"))).toBeNull();
    // Undo now would put back { $prop: "headline" }, which names nothing: refused, and nothing changes.
    p = plan(history, draftOf(b), "undo");
    expect(p.ok).toBe(true);
    const before = JSON.stringify(draftOf(b));
    const stored = new Map(b.base.data);
    const refused = await edit(b, (d) => void (p.ok && restoreTracked(d, p.target)));
    expect(refused).toMatch(/“headline”.*not a data field of this composition/);
    expect(JSON.stringify(draftOf(b))).toBe(before);
    expect(new Map(b.base.data)).toEqual(stored);
    // Written directly, the same reference is refused the same way; fixed text is not.
    expect(await edit(b, (d) => applyContent(d, change({ $prop: "nothing" })))).toMatch(/“nothing”.*not a data field/);
    expect(await edit(b, (d) => applyContent(d, change("Welcome")))).toBeNull();
  });

  it("a draft that already holds a reference naming nothing is not held to it by other edits, and the list names it", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    // Put there outside the editor (an older draft, or a hand-written one): the loader accepts it, as it always has.
    const stale = structuredClone(draftOf(b));
    (stale.states[0]!.template.children![1] as Json).text = { $prop: "tagline" };
    expect(writeRecord("drafts", { drafts: [stale] }, b.store).ok).toBe(true);
    b.loaded = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(unresolvedReferences(draftOf(b)).map((r) => r.path)).toEqual(["tagline"]);
    expect(await setContent(b, "#title", "text", "Join us")).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome"))).toBeNull();
    expect(conversionNeeds(b.g, draftOf(b), b.wire)?.authoring ?? []).toContain("The text of the text “intro” reads “tagline”, which this draft does not declare, so nothing is shown there. Add the data field, or choose other text for it.");
  });
});

describe("repeating a row for each item of a list", () => {
  for (const version of VERSIONS) {
    it(`astryx, A2UI ${version}: a kept screen's badge is repeated for a declared list and bound to each item's fields`, async () => {
      const b = await converted("astryx", "ex.support-ticket-triage", version);
      expect(await edit(b, (d) => declareDataField(d, { name: "statuses", kind: "list", items: [{ name: "label", kind: "text" }, { name: "count", kind: "number" }] }, [{ label: "urgent", count: 2 }]))).toBeNull();
      expect(needs(b).authoring).toContain("The list “Statuses” does not repeat anything yet. Select one row, choose “Repeat for each item”, then choose the item’s fields for the row’s text.");
      const before = structuredClone(draftOf(b));
      const state = before.states[0]!.id;
      expect(await edit(b, (d) => repeatElement(d, state, "#badge-urgent", "statuses"))).toBeNull();
      // The badge is as it was, inside the existing repeat; its item's fields are now in the field list.
      const badge = find(draftOf(b), (n) => n.id === "badge-urgent");
      expect(badge.within).toEqual([{ each: "statuses", as: "status" }]);
      expect(badge.props).toEqual(find(before, (n) => n.id === "badge-urgent").props);
      expect(fieldsInScope(draftOf(b), badge).map((f) => f.path)).toEqual(expect.arrayContaining(["status.label", "status.count"]));
      // Outside the repeat, the item's fields are not offered, and binding one there is refused.
      const title = find(draftOf(b), (n) => n.id === "title");
      expect(fieldsInScope(draftOf(b), title).map((f) => f.path)).not.toContain("status.label");
      expect(await setContent(b, "#title", "text", { $prop: "status.label" })).toMatch(/not a declared field|not a field this element can show/);
      expect(needs(b).authoring).toContain("Nothing reads “Label” and “Count” of each item of “Statuses” yet. Choose them for text inside the repeated row, or leave them if they are not meant to be shown.");
      const label = fromParts([{ kind: "field", path: "status.count" }, { kind: "text", value: " " }, { kind: "field", path: "status.label" }], numericPaths(fieldsInScope(draftOf(b), badge)));
      expect(await setContent(b, "#badge-urgent", "label", label)).toBeNull();
      expect(needs(b).authoring.some((l) => l.includes("“Statuses”"))).toBe(false);
      // The rows written one by one that the list now supplies are removed by the existing Remove.
      expect(await edit(b, (d) => removeNode(d, state, "#badge-waiting"))).toBeNull();
      expect(await edit(b, (d) => removeNode(d, state, "#badge-replied"))).toBeNull();

      const several = [{ label: "urgent", count: 2 }, { label: "waiting", count: 3 }, { label: "replied", count: 4 }];
      for (const list of [[], [several[0]], several]) {
        const out = await drawn(b, { statuses: list });
        for (const item of several) expect(out.includes(`${item.count} ${item.label}`)).toBe(list.includes(item));
      }
      // Invalid item data is refused by the same validation; the draft's checks pass with its example.
      expect(await instantiate(b.g, draftOf(b), { surfaceId: "triage-a4-9", data: { statuses: [{ label: "", count: "two" }] } })).toMatchObject({ ok: false, stage: "data" });
      expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
      // The list is in use: it cannot be removed while the repeat reads it.
      expect(removalRefusal(draftOf(b), "statuses")).toContain("a repeat");
      expect(await edit(b, (d) => removeDataField(d, "statuses"))).toContain("still used");
    });

    it(`shadcn/ui, A2UI ${version}: an alert is repeated for a declared list and its title and text bound to each item`, async () => {
      const b = await blank("shadcn", "status-feedback", version);
      const state = draftOf(b).states[0]!.id;
      const content = find(draftOf(b), (n) => n.component === "card-content");
      expect(await edit(b, (d) => applyInsert(d, { stateId: state, at: { key: content.key, position: "inside" }, component: "alert", label: "Saved on this device only" }, "shadcn"))).toBeNull();
      expect(await edit(b, (d) => declareDataField(d, { name: "notices", kind: "list", items: [{ name: "title", kind: "text" }, { name: "detail", kind: "text", maxLength: 160 }] }, [{ title: "Card expires soon", detail: "Update it before 1 March." }]))).toBeNull();
      const alert = find(draftOf(b), (n) => n.component === "alert");
      expect(await edit(b, (d) => repeatElement(d, state, alert.key, "notices"))).toBeNull();
      const repeated = find(draftOf(b), (n) => n.component === "alert");
      expect(repeated.within).toEqual([{ each: "notices", as: "notice" }]);
      const titleKey = find(draftOf(b), (n) => n.component === "alert-title").key;
      const textKey = find(draftOf(b), (n) => n.component === "alert-description").key;
      expect(await setContent(b, titleKey, "text", { $prop: "notice.title" })).toBeNull();
      expect(await setContent(b, textKey, "text", { $prop: "notice.detail" })).toBeNull();
      expect(unresolvedReferences(draftOf(b))).toEqual([]);
      const several = [
        { title: "Card expires soon", detail: "Update it before 1 March." },
        { title: "Two seats unused", detail: "Remove them to lower the bill." },
        { title: "Invoice ready", detail: "February is ready to download." },
      ];
      for (const list of [[several[0]], several]) {
        const out = await drawn(b, { title: "Account notices", notices: list });
        for (const item of several) expect(out.includes(item.title) && out.includes(item.detail)).toBe(list.includes(item));
      }
      expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
    });
  }

  it("a row whose button has a declared action is not repeated behind the designer's back: refused, and said as not supported yet", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "plans", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Basic" }]))).toBeNull();
    const state = draftOf(b).states[0]!.id;
    const before = JSON.stringify(draftOf(b));
    // A4 review S1: no action declaration can be removed apart from its element, so no such step is offered.
    const refusal = await edit(b, (d) => repeatElement(d, state, "#submit", "plans"));
    expect(refusal).toBe("this element is a button (“Create account”) with a declared action. Repeating elements with declared actions is not supported here yet");
    expect(refusal).not.toMatch(/declaration first|declare the action again|remove that action/);
    expect(await edit(b, (d) => repeatElement(d, state, "#name-input", "plans"))).toMatch(/typed field/);
    expect(JSON.stringify(draftOf(b))).toBe(before);
    // The action's identity and declaration are exactly as they were.
    expect(draftOf(b).actions).toEqual(JSON.parse(before).actions);
  });
});

describe("what is left to author, read from the draft (A3.md section 20.7)", () => {
  it("rows written one by one are read from the template: said with what can be done, and gone once a list supplies them", async () => {
    const b = await converted("shadcn", "ex.support-ticket-queue");
    // shadcn/ui's table cells hold their words as text the template editor does not set: said, never promised.
    const fixedRows = "Rows drawn one by one: 3 table rows. A row can be repeated for each item of a List data field, but the words of its table cells cannot be chosen from data in Compositions yet, so every repeated row would show the same words there.";
    expect(needs(b).authoring).toContain(fixedRows);
    expect(needs(b).authoring.some((l) => /cannot be given data fields yet/.test(l))).toBe(false);
    const a = await converted("astryx", "ex.support-ticket-triage");
    expect(needs(a).authoring).toContain("Rows written into a value: 3 rows in a table. They are that part’s own value, and cannot be repeated for each item of a list yet.");
    // Rows the editor can bind: three alerts written one by one.
    const c = await blank("shadcn", "status-feedback");
    const state = draftOf(c).states[0]!.id;
    const content = find(draftOf(c), (n) => n.component === "card-content");
    for (const label of ["One", "Two", "Three"]) expect(await edit(c, (d) => applyInsert(d, { stateId: state, at: { key: content.key, position: "inside" }, component: "alert", label }, "shadcn"))).toBeNull();
    const rows = "Rows drawn one by one: 3 alerts. To draw one for each item of a list instead, add a List data field, select one row and choose “Repeat for each item”, then remove the other rows.";
    const list = () => conversionNeeds(c.g, draftOf(c), c.wire);
    // A blank composition was not made from a screen; the same reading is used when one asks for it.
    expect(list()!.authoring).toContain(rows);
    expect(await edit(c, (d) => declareDataField(d, { name: "notices", kind: "list", items: [{ name: "title", kind: "text" }] }, [{ title: "One" }]))).toBeNull();
    const first = nodes(draftOf(c)).filter((n) => n.component === "alert")[0]!;
    expect(await edit(c, (d) => repeatElement(d, state, first.key, "notices"))).toBeNull();
    // Two rows are still written one by one beside the repeat: still said, until they are removed.
    expect(list()!.authoring).toContain(rows.replace("3 alerts", "2 alerts"));
    for (let i = 0; i < 2; i++) {
      const literal = nodes(draftOf(c)).filter((n) => n.component === "alert" && n.within.length === 0)[0]!;
      expect(await edit(c, (d) => removeNode(d, state, literal.key))).toBeNull();
    }
    expect(list()!.authoring.some((l) => l.startsWith("Rows drawn one by one"))).toBe(false);
  });

  it("an example whose values no longer fit the declared fields is said under checks and approval, not as authoring", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true, maxLength: 20 }, "Welcome back"))).toBeNull();
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    expect(needs(b).approval).toEqual([]);
    // The example form lets a value be cleared: the definition still loads, and its example no longer fits.
    expect(await edit(b, (d) => void (d.scenarios[0]!.data = {}))).toBeNull();
    const n = needs(b);
    expect(n.approval).toContain("The example “As kept from Build” does not fit the data fields: Headline: is required. Set its values in Examples; its checks cannot pass until they fit.");
    expect(n.authoring.some((l) => l.includes("does not fit"))).toBe(false);
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).toBeNull();
    expect(await edit(b, (d) => void (d.scenarios[0]!.data = { headline: "A headline that is far too long for it" }))).toBeNull();
    expect(needs(b).approval).toContain("The example “As kept from Build” does not fit the data fields: Headline: is longer than 20 characters. Set its values in Examples; its checks cannot pass until they fit.");
  });

  it("a draft with more than one state still has its data fields read, in every state, and says what the list no longer covers", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "notice", kind: "text" }))).toBeNull();
    // A second state, as the States editor adds one: shown when "notice" is present, and showing it.
    expect(
      await edit(b, (d) => {
        const first = d.states[0]!;
        d.states.unshift({ id: "with-notice", purpose: first.purpose, guard: { present: "notice" }, template: structuredClone(first.template) });
        (d.states[0]!.template.children![1] as Json).text = { $prop: "notice" };
      }),
    ).toBeNull();
    const n = needs(b);
    // "notice" is read by the other state (its guard and its text); "headline" by none.
    expect(n.authoring).toEqual([unshown("headline")]);
    expect(n.coverage).toEqual(["This draft has 2 states. Its data fields are read in all of them. Its actions and typed fields are not listed here once a draft has more than one state: see “What actions do” and “What a person can type”, and its Checks tab."]);
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    expect(needs(b).authoring).toEqual([]);
  });

  it("C1: a typed field carried by an action that two parts send is still named as not sent", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    const typed = "No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.";
    expect(await edit(b, (d) => void (d.actions[0]!.carries = d.inputs.map((i) => i.name)))).toBeNull();
    // Carried by the one part that sends the action: nothing is said about typed values.
    expect(needs(b).authoring).not.toContain(typed);
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
    // A second part that sends the same action. The emitter names a button without an id "button", so the declared
    // button is given that id (its action follows, as a rename does), and a button without an id is put beside it.
    expect(await edit(b, (d) => renameId(d, "submit", "button"))).toBeNull();
    expect(draftOf(b).actions[0]).toMatchObject({ name: "button", node: "button", carries: draftOf(b).inputs.map((i) => i.name) });
    expect(needs(b).authoring).not.toContain(typed);
    expect(await edit(b, (d) => void d.states[0]!.template.children!.push({ component: "button", props: { label: "Create account", variant: "secondary" } }))).toBeNull();
    const check = await checkVersion(b.g, draftOf(b), b.store);
    expect(check.approval).toBeNull();
    // The reviewer's own case (a3-corrections-review, probe 3, S1.14d): the governed check refuses the draft.
    expect(check.scenarios[0]!.reason).toMatch(/expected exactly one dispatching component, found 2|the emitter renamed declared node 'button'/);
    // The governed attachment binds an action's carried fields only when exactly one part sends it: so nothing is sent.
    const n = needs(b);
    expect(n.authoring).toContain(typed);
    expect(n.authoring).toContain("Two buttons send the same action, “Create account”. Keep one, or give the other its own id.");
  });
});

describe("governance: drafts only, the same checks, and approval that never carries over", () => {
  it("an approved version is never changed; a new draft from it takes the field, and needs its own check and approval", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    const check = await checkVersion(b.g, draftOf(b), b.store);
    const approved = await approveVersion(b.loaded, b.g, b.id, 1, check, b.store);
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;
    b.loaded = approved.loaded;
    const v1 = JSON.stringify(b.loaded.library.get(b.id, 1));
    const v1Sha = (await compositionPins(b.loaded.library.get(b.id, 1)!)).compositionSha256;
    expect(JSON.parse(v1).status).toBe("approved");
    // The approved version cannot be given a field, bound, or have one removed.
    for (const op of [(d: CompositionDefinition) => declareDataField(d, { name: "tagline", kind: "text" }), (d: CompositionDefinition) => removeDataField(d, "headline")]) {
      const r = await editDraft(b.loaded, b.id, 1, (d) => void op(d), b.store);
      expect(r).toMatchObject({ ok: false, reason: expect.stringContaining("only a draft can be edited") });
    }
    // The existing way on: a new draft from the approved version.
    const next = await createDraft(b.loaded, b.id, b.store, 1);
    expect(next.ok).toBe(true);
    if (!next.ok) return;
    b.loaded = next.loaded;
    b.version = next.version;
    expect(b.version).toBe(2);
    expect(await edit(b, (d) => declareDataField(d, { name: "tagline", kind: "text", required: true }, "Two minutes, no card."))).toBeNull();
    expect(await setContent(b, "#intro", "text", { $prop: "tagline" })).toBeNull();
    // v1 is byte for byte what was approved, and hashes the same; its approval is not v2's.
    expect(JSON.stringify(b.loaded.library.get(b.id, 1))).toBe(v1);
    expect((await compositionPins(b.loaded.library.get(b.id, 1)!)).compositionSha256).toBe(v1Sha);
    expect((await pinsFor(b.g, draftOf(b))).compositionSha256).not.toBe(v1Sha);
    expect(await checkIsCurrent(b.g, draftOf(b), check)).toBe(false);
    expect(await approveVersion(b.loaded, b.g, b.id, 2, check, b.store)).toMatchObject({ ok: false, reason: expect.stringContaining("run the checks on this exact draft first") });
    // A check of the draft before its last edit is not a check of the draft: any data edit makes it stale.
    const stale = await checkVersion(b.g, draftOf(b), b.store);
    expect(await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, tagline: "No card needed." }))).toBeNull();
    expect(await checkIsCurrent(b.g, draftOf(b), stale)).toBe(false);
    const again = await checkVersion(b.g, draftOf(b), b.store);
    expect((await approveVersion(b.loaded, b.g, b.id, 2, again, b.store)).ok).toBe(true);
  });

  it("where it came from is a note that data authoring does not touch, and the screen it was made from is not changed", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    const provenance = JSON.stringify(readRecord("conversions", b.store));
    const screen = JSON.stringify(b.screen!.surface);
    const packagedScreen = JSON.stringify((CONTRACT.astryx.examples as Json[]).find((e) => e.id === "ex.signup-basic"));
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "spare", kind: "number" }))).toBeNull();
    expect(await edit(b, (d) => removeDataField(d, "spare"))).toBeNull();
    expect(JSON.stringify(readRecord("conversions", b.store))).toBe(provenance);
    expect(conversionOf(b.loaded, b.id)?.screen.id).toBe("ex.signup-basic");
    expect(JSON.stringify(b.screen!.surface)).toBe(screen);
    expect(JSON.stringify((CONTRACT.astryx.examples as Json[]).find((e) => e.id === "ex.signup-basic"))).toBe(packagedScreen);
    // Discarding the draft removes it and its note, as before A4.
    const gone = await discardDraftVersion(b.loaded, b.id, 1, b.store);
    expect(gone.ok).toBe(true);
    const again = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    expect(again.library.entry(b.id)).toBeUndefined();
    expect(again.stored.conversions).toEqual([]);
  });

  it("a confirmation stays consequential and still waits for its review; no approval rule asks that a field be used", async () => {
    const b = await converted("astryx", "ex.delete-project-confirmation");
    const state = draftOf(b).states[0]!.id;
    const ask = find(draftOf(b), showing("Delete project"));
    const confirm = find(draftOf(b), showing("Delete this project?"));
    expect(await edit(b, (d) => assignId(d, state, ask.key, "ask"))).toBeNull();
    expect(await edit(b, (d) => assignId(d, state, confirm.key, "confirm"))).toBeNull();
    expect(await edit(b, (d) => applyActionChange(d, { op: "declare", node: "ask" }))).toBeNull();
    expect(await edit(b, (d) => void d.actions.push(newAction(d, "confirm")!))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "project", kind: "text", required: true }, "Apollo"))).toBeNull();
    // Declared and unused: the draft's checks pass all the same. Using a field is authoring guidance, never a gate.
    expect(needs(b).authoring).toContain(unshown("project"));
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
    expect(await setContent(b, "#confirm", "title", fromParts([{ kind: "text", value: "Delete " }, { kind: "field", path: "project" }, { kind: "text", value: "?" }]))).toBeNull();
    const d = draftOf(b);
    expect(d.actions.find((a) => a.node === "confirm")).toMatchObject({ consequential: true });
    expect(needs(b).agents).toContain("Agents cannot run “Delete Apollo?” until its confirmation step is reviewed.");
    expect(await drawn(b)).toContain("Delete Apollo?");
    expect((await checkVersion(b.g, d, b.store)).approval).not.toBeNull();
  });
});

describe("A4 to A5: what an agent's side reads is the existing description and the existing host", () => {
  it("a declared field is in the existing description, and the same data draws the same surface through the governed host", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome back"))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number", required: true, minimum: 0, maximum: 500 }, 12))).toBeNull();
    expect(await setContent(b, "#title", "text", { $prop: "headline" })).toBeNull();
    expect(await setContent(b, "#intro", "text", fromParts([{ kind: "field", path: "seats" }, { kind: "text", value: " seats left." }]))).toBeNull();
    const d = draftOf(b);
    const pins = await pinsFor(b.g, d);
    const described = describeComposition(d, pins.compositionSha256, pins, { examples: true });
    expect(described.data).toEqual([{ name: "headline", type: "string", required: true }, { name: "seats", type: "integer", required: true }]);
    expect(described.examples).toEqual([{ id: "as-kept-from-build", title: "As kept from Build", data: { headline: "Welcome back", seats: 12 } }]);
    // Collected input stays what a person types: it is not data, and data does not fill it.
    expect(described.inputs.map((i) => i.name)).toEqual(d.inputs.map((i) => i.name));
    const check = await checkVersion(b.g, d, b.store);
    const host = await hostFor(b.g, check);
    const one = await host.show(d.id, { data: { headline: "Hello, Katherine", seats: 3 } });
    expect(one.ok).toBe(true);
    const other = await (await hostFor(b.g, check)).show(d.id, { data: { headline: "Hello, Katherine", seats: 3 } });
    // Deterministic: the same definition and data expand to the same bytes. A host gives each surface it shows its own
    // id (the existing host's behaviour), so the messages are compared with each one's own id set aside.
    if (!one.ok || !other.ok) throw new Error("not shown");
    expect(one.instance.expansionSha256).toBe(other.instance.expansionSha256);
    const withoutId = (i: typeof one.instance) => JSON.stringify(i.messages).split(i.surfaceId).join("‹surface›");
    expect(one.instance.surfaceId).not.toBe(other.instance.surfaceId);
    expect(withoutId(one.instance)).toBe(withoutId(other.instance));
    expect(JSON.stringify(one.ok ? one.instance.messages : null)).toContain("Hello, Katherine");
    expect(JSON.stringify(one.ok ? one.instance.messages : null)).toContain("3 seats left.");
    // Data that does not fit the declaration is refused by the host, not drawn.
    expect(await host.show(d.id, { data: { headline: "Hello", seats: 900 } })).toMatchObject({ ok: false, refusal: { stage: "data" } });
    expect(await host.show(d.id, { data: { seats: 3 } })).toMatchObject({ ok: false, refusal: { stage: "data" } });
  });
});

// ---- A4 review corrections (docs/repositioning/d1-publication/a4-review/REVIEW.md, sections 14 and 15) ---------------

const LIST_OF_LABELS = (name: string) => ({ name, kind: "list" as const, items: [{ name: "label", kind: "text" as const }] });
const KEPT = "As kept from Build";
const IS_OPTIONAL_BUT = /is optional, but/;

describe("A4 review S2: an optional field that a text needs is said where it is chosen, in the list and under checks", () => {
  for (const s of SUBJECTS)
    for (const version of VERSIONS) {
      it(`${s.system}, A2UI ${version}: optional text joined with fixed text, and an optional number shown alone, without and with a value`, async () => {
        const b = await converted(s.system, s.example, version);
        const state = draftOf(b).states[0]!.id;
        const literal = find(draftOf(b), showing(s.literal));
        expect(await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text" }))).toBeNull();
        const joined = fromParts([{ kind: "text", value: "Welcome " }, { kind: "field", path: "subtitle" }]);
        // Where it is chosen, before Apply: optional in the declaration, needed by this use.
        expect(optionalNote(draftOf(b), state, literal.key, s.field, joined)).toBe("“Subtitle” is optional, but this text joins it with other text, so it needs a value to be drawn. An example or a use that draws this text without a value cannot be shown.");
        expect(await setContent(b, literal.key, s.field, joined)).toBeNull();
        const where = usesInWords(draftOf(b), "subtitle")[0]!;
        const why = `“Subtitle” is optional, but ${where} joins it with other text, so it needs a value to be drawn`;

        // The example gives none: said under checks and approval with the field and the text, not as a design rule.
        let n = needs(b);
        expect(n.approval).toContain(`The example “${KEPT}” gives no value for “Subtitle”, so it cannot be drawn. ${why}. Supply a value in that example, or change how the text uses this field under “What it shows”.`);
        expect([...n.authoring, ...n.approval].some((l) => /design rule/.test(l))).toBe(false);
        const check = await checkVersion(b.g, draftOf(b), b.store);
        expect(check.approval).toBeNull();
        const row = check.scenarios[0]!;
        expect(row).toMatchObject({ outcome: "refused", stage: "expand" });
        expect(missingValueSaid(draftOf(b), { data: draftOf(b).scenarios[0]!.data as Json }, String(row.reason))).toEqual({
          name: "“Subtitle”",
          why,
          checks: `This example gives no value for “Subtitle”, so it cannot be drawn. ${why}. Supply a value in this example, or change how the text uses this field under “What it shows”.`,
        });
        // The runtime is as it was: the governed pipeline refuses it at the expand stage.
        expect(await instantiate(b.g, draftOf(b), { surfaceId: `${draftOf(b).id}-s2-1`, data: draftOf(b).scenarios[0]!.data as Json })).toMatchObject({ ok: false, stage: "expand" });

        // A value in the example: drawn, the checks pass, and the list still says that a use without one is refused.
        expect(await edit(b, (d) => void (d.scenarios[0]!.data = { ...(d.scenarios[0]!.data as Json), subtitle: "back" }))).toBeNull();
        expect(await drawn(b)).toContain("Welcome back");
        n = needs(b);
        expect(n.approval).toEqual([]);
        expect(n.authoring).toContain(`${why}. A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value.`);
        expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();

        // A number shown alone is joined (template-editing.ts fromParts), so it needs its value in the same way.
        expect(await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number" }))).toBeNull();
        const alone = fromParts([{ kind: "field", path: "seats" }], numericPaths(fieldsInScope(draftOf(b), find(draftOf(b), (x) => x.key === literal.key))));
        expect(alone).toEqual({ $concat: [{ $prop: "seats" }] });
        expect(optionalNote(draftOf(b), state, literal.key, s.field, alone)).toBe("“Seats” is optional, but this text shows it as a number, so it needs a value to be drawn. An example or a use that draws this text without a value cannot be shown.");
        expect(await setContent(b, literal.key, s.field, alone)).toBeNull();
        const whyNumber = `“Seats” is optional, but ${usesInWords(draftOf(b), "seats")[0]!} shows it as a number, so it needs a value to be drawn`;
        expect(needs(b).approval).toEqual([`The example “${KEPT}” gives no value for “Seats”, so it cannot be drawn. ${whyNumber}. Supply a value in that example, or change how the text uses this field under “What it shows”.`]);
        expect(await edit(b, (d) => void (d.scenarios[0]!.data = { ...(d.scenarios[0]!.data as Json), seats: 4 }))).toBeNull();
        expect(await drawn(b)).toContain('"4"');
        expect(needs(b).approval).toEqual([]);
        expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
        // Shown alone, an optional text is left out where it has no value: a softer note, since the part may still draw.
        const bare = fromParts([{ kind: "field", path: "subtitle" }]);
        expect(optionalNote(draftOf(b), state, literal.key, s.field, bare)).toBe("“Subtitle” is optional. Where a use gives no value, this shows nothing, and a part that needs its text cannot be drawn then.");
      });
    }

  it("a fallback the draft already has, a field every use gives, and a state shown only when the field is there: nothing is said", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    const state = draftOf(b).states[0]!.id;
    expect(await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text" }))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Hello"))).toBeNull();
    // An existing supported fallback ({ $prop, default }), kept by the parts editor: drawn without a value.
    const withFallback = { $concat: ["Welcome ", { $prop: "subtitle", default: "back" }] };
    expect(optionalNote(draftOf(b), state, "#title", "text", withFallback)).toBeNull();
    expect(await setContent(b, "#title", "text", withFallback)).toBeNull();
    expect(await drawn(b)).toContain("Welcome back");
    // A field every use must give.
    const required = fromParts([{ kind: "field", path: "headline" }, { kind: "text", value: "!" }]);
    expect(optionalNote(draftOf(b), state, "#intro", "text", required)).toBeNull();
    let n = needs(b);
    expect([...n.authoring, ...n.approval].some((l) => IS_OPTIONAL_BUT.test(l))).toBe(false);
    expect((await checkVersion(b.g, draftOf(b), b.store)).approval).not.toBeNull();
    // A second state shown only when "subtitle" is there, joining it without a fallback: protected by its guard.
    expect(
      await edit(b, (d) => {
        const first = d.states[0]!;
        d.states.unshift({ id: "with-subtitle", purpose: first.purpose, guard: { present: "subtitle" }, template: structuredClone(first.template) });
        (d.states[0]!.template.children!.find((c: any) => c.id === "title") as Json).text = { $concat: ["Welcome ", { $prop: "subtitle" }] };
      }),
    ).toBeNull();
    n = needs(b);
    expect([...n.authoring, ...n.approval].some((l) => IS_OPTIONAL_BUT.test(l))).toBe(false);
    expect(optionalValueUses(draftOf(b))).toEqual([]);
  });

  it("the Sample compositions, packaged and added, give no such warning: their optional fields are joined only where a state requires them", async () => {
    const loaded = await loadLibrary(scopedStore(memory(), SAMPLE_CONTEXT), { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
    const all = loaded.library.entries.flatMap((e) => e.versions);
    expect(all.length).toBeGreaterThan(2);
    expect(all.some((c) => c.data.some((d) => !d.required))).toBe(true);
    for (const c of all) expect(optionalValueUses(c), versionKey(c.id, c.version)).toEqual([]);
  });
});

// ---- A4 corrections review SF1 (docs/repositioning/d1-publication/a4-corrections-review/REVIEW.md, section 6.6) -----
// An example is named as unable to be drawn only where its expansion was refused, and the refusal traces back to that
// use. A value left out of a use the example does not draw (a repeat over no items, a branch not taken) is not a claim
// about that example; the general guidance about the use stays, worded for where the text is drawn.

const venueWhy = (where: string) => `“Venue” is optional, but ${where} joins it with other text, so it needs a value to be drawn`;
const venueClaim = (where: string, example = KEPT) =>
  `The example “${example}” gives no value for “Venue”, so it cannot be drawn. ${venueWhy(where)}. Supply a value in that example, or change how the text uses this field under “What it shows”.`;
const venueGuidance = (where: string) =>
  `${venueWhy(where)}. A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value.`;

/** A kept screen whose heading is repeated for each slot and reads the slot's label, “ at ” and an optional venue. */
async function slotsWithVenue(version: Version) {
  const b = await converted("astryx", "ex.signup-basic", version);
  const state = draftOf(b).states[0]!.id;
  expect(await edit(b, (d) => declareDataField(d, LIST_OF_LABELS("slots"), [{ label: "Tuesday 10:00" }]))).toBeNull();
  expect(await edit(b, (d) => declareDataField(d, { name: "venue", kind: "text" }))).toBeNull();
  expect(await edit(b, (d) => repeatElement(d, state, "#title", "slots"))).toBeNull();
  const parts = fromParts([{ kind: "field", path: "slot.label" }, { kind: "text", value: " at " }, { kind: "field", path: "venue" }]);
  expect(await setContent(b, "#title", "text", parts)).toBeNull();
  return { b, state, parts, where: usesInWords(draftOf(b), "venue")[0]! };
}
/** The general guidance about a use, whatever its words: said of the field and the text, not of an example. */
const guides = (lines: string[], why: string) => lines.some((l) => l.startsWith(`${why}. `));
const setExample = (b: Bench, data: Json, i = 0) => edit(b, (d) => void (d.scenarios[i]!.data = data));
const checksPass = async (b: Bench) => (await checkVersion(b.g, draftOf(b), b.store)).approval !== null;

describe("A4 corrections review SF1: an example is named as unable to be drawn only where its expansion was refused for that value", () => {
  for (const version of VERSIONS) {
    it(`A2UI ${version}: a repeat over no items draws without the venue, and is not named; with an item it is refused and named; a venue draws it`, async () => {
      const { b, where } = await slotsWithVenue(version);
      // One item and no venue: the expander refuses the join, and the example is named, traced to that text.
      expect(draftOf(b).scenarios[0]!.data).toEqual({ slots: [{ label: "Tuesday 10:00" }] });
      expect(await instantiate(b.g, draftOf(b), { surfaceId: `${b.id}-sf1-1`, data: draftOf(b).scenarios[0]!.data as Json })).toMatchObject({ ok: false, stage: "expand" });
      expect(needs(b).approval).toEqual([venueClaim(where)]);
      expect(await checksPass(b)).toBe(false);

      // No items: nothing reads the venue, so the example draws and its checks pass. It is not named; the guidance stays.
      expect(await setExample(b, { slots: [] })).toBeNull();
      expect(await drawn(b)).not.toContain(" at ");
      expect(await checksPass(b)).toBe(true);
      let n = needs(b);
      expect(n.approval).toEqual([]);
      expect([...n.authoring, ...n.approval].some((l) => l.includes("gives no value for “Venue”"))).toBe(false);
      expect(guides(n.authoring, venueWhy(where))).toBe(true);

      // An item again: refused, named, as before. A venue: drawn, the checks pass, the guidance stays.
      expect(await setExample(b, { slots: [{ label: "Friday 09:30" }] })).toBeNull();
      expect(needs(b).approval).toEqual([venueClaim(where)]);
      expect(await setExample(b, { slots: [{ label: "Friday 09:30" }], venue: "Room 2" })).toBeNull();
      expect(await drawn(b)).toContain("Friday 09:30 at Room 2");
      expect(await checksPass(b)).toBe(true);
      n = needs(b);
      expect(n.approval).toEqual([]);
      expect(guides(n.authoring, venueWhy(where))).toBe(true);
    });
  }

  it("each example is read for itself: the one with items and no venue is named, the one with no items is not", async () => {
    const { b, where } = await slotsWithVenue("0.9.1");
    expect(await edit(b, (d) => void d.scenarios.push({ id: "no-slots", title: "No slots", data: { slots: [] }, expect: "ok" }))).toBeNull();
    expect(draftOf(b).scenarios.map((s) => s.title ?? s.id)).toEqual([KEPT, "No slots"]);
    expect(needs(b).approval).toEqual([venueClaim(where)]);
    expect(needs(b).approval.join(" ")).not.toContain("“No slots”");
  });

  it("a branch not taken does not need its value; the branch taken is refused and named, traced to its text", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    expect(await edit(b, (d) => declareDataField(d, { name: "promo", kind: "boolean" }))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, { name: "note", kind: "text" }))).toBeNull();
    // A condition on another field, as an inherited or hand-written definition may hold it (the editor writes no $if).
    expect(
      await edit(b, (d) => {
        const children = d.states[0]!.template.children!;
        const at = children.findIndex((c: any) => c.id === "intro");
        children[at] = { $if: "promo", children: [{ ...(children[at] as Json), text: { $concat: ["Note: ", { $prop: "note" }] } }] } as any;
      }),
    ).toBeNull();
    const where = usesInWords(draftOf(b), "note")[0]!;
    const claim = `The example “${KEPT}” gives no value for “Note”, so it cannot be drawn. “Note” is optional, but ${where} joins it with other text, so it needs a value to be drawn. Supply a value in that example, or change how the text uses this field under “What it shows”.`;
    // No promotion and no note: the branch is not drawn; the example draws, its checks pass, and it is not named.
    expect(draftOf(b).scenarios[0]!.data).toEqual({});
    expect(await drawn(b)).not.toContain("Note: ");
    expect(await checksPass(b)).toBe(true);
    expect(needs(b).approval).toEqual([]);
    expect(needs(b).authoring.some((l) => l.startsWith("“Note” is optional, but"))).toBe(true);
    // A promotion and no note: the branch is drawn and refused, and the example is named.
    expect(await setExample(b, { promo: true })).toBeNull();
    expect(await checksPass(b)).toBe(false);
    expect(needs(b).approval).toEqual([claim]);
    // A note: drawn.
    expect(await setExample(b, { promo: true, note: "two for one" })).toBeNull();
    expect(await drawn(b)).toContain("Note: two for one");
    expect(needs(b).approval).toEqual([]);
  });

  it("a refusal for another field's value is named for that field alone, never for a value left out of a use not drawn", async () => {
    const { b, where } = await slotsWithVenue("0.9.1");
    expect(await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text" }))).toBeNull();
    expect(await setContent(b, "#intro", "text", fromParts([{ kind: "text", value: "Welcome " }, { kind: "field", path: "subtitle" }]))).toBeNull();
    const subtitleWhere = usesInWords(draftOf(b), "subtitle")[0]!;
    // No items, so the venue's text is not drawn; the subtitle's is, and has no value. Only the subtitle is named.
    expect(await setExample(b, { slots: [] })).toBeNull();
    const n = needs(b);
    expect(n.approval).toEqual([
      `The example “${KEPT}” gives no value for “Subtitle”, so it cannot be drawn. “Subtitle” is optional, but ${subtitleWhere} joins it with other text, so it needs a value to be drawn. Supply a value in that example, or change how the text uses this field under “What it shows”.`,
    ]);
    expect(n.approval.join(" ")).not.toContain("“Venue”");
    expect(guides(n.authoring, venueWhy(where))).toBe(true);
    // The canvas and Checks name the same field, from the same refusal.
    const row = (await checkVersion(b.g, draftOf(b), b.store)).scenarios[0]!;
    expect(row).toMatchObject({ outcome: "refused", stage: "expand" });
    expect(missingValueSaid(draftOf(b), { data: { slots: [] } }, String(row.reason))?.name).toBe("“Subtitle”");
  });

  it("an optional number shown alone draws a zero, and is named only where it has no value", async () => {
    const b = await converted("astryx", "ex.signup-basic");
    const state = draftOf(b).states[0]!.id;
    expect(await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number" }))).toBeNull();
    const alone = fromParts([{ kind: "field", path: "seats" }], numericPaths(fieldsInScope(draftOf(b), find(draftOf(b), (x) => x.key === "#intro"))));
    expect(await setContent(b, "#intro", "text", alone)).toBeNull();
    // No value: refused, and named. Zero is a value: drawn as its digit, and not named.
    expect(draftOf(b).scenarios[0]!.data).toEqual({});
    expect(needs(b).approval).toEqual([
      `The example “${KEPT}” gives no value for “Seats”, so it cannot be drawn. “Seats” is optional, but ${usesInWords(draftOf(b), "seats")[0]!} shows it as a number, so it needs a value to be drawn. Supply a value in that example, or change how the text uses this field under “What it shows”.`,
    ]);
    expect(await setExample(b, { seats: 0 })).toBeNull();
    expect(await drawn(b)).toContain('"0"');
    expect(await checksPass(b)).toBe(true);
    expect(needs(b).approval).toEqual([]);
    expect(guides(needs(b).authoring, `“Seats” is optional, but ${usesInWords(draftOf(b), "seats")[0]!} shows it as a number, so it needs a value to be drawn`)).toBe(true);
  });

  it("the general guidance says a value is needed where the text is drawn, not that every example or use without one is refused", async () => {
    const { b, state, parts, where } = await slotsWithVenue("0.9.1");
    expect(await setExample(b, { slots: [] })).toBeNull();
    // Before Apply, for the text being edited; and in the list, as authoring, beside an example that draws without it.
    expect(optionalNote(draftOf(b), state, "#title", "text", parts)).toBe(
      "“Venue” is optional, but this text joins it with other text, so it needs a value to be drawn. An example or a use that draws this text without a value cannot be shown.",
    );
    expect(needs(b).authoring).toContain(venueGuidance(where));
    expect([...needs(b).authoring, ...needs(b).approval].join(" ")).not.toMatch(/A use that gives none is refused|An example or a use that gives none cannot be shown/);
  });
});

describe("A4 review O1: a repeat's item name is never one already in use, so a moved reference is not re-pointed", () => {
  it("lists “slot” and “slotItems”: different item names, and moving a text bound to one into the other's repeat is refused", async () => {
    const b = await blank("shadcn", "status-feedback");
    const state = draftOf(b).states[0]!.id;
    const content = find(draftOf(b), (n) => n.component === "card-content");
    for (const label of ["Monday", "Tuesday"]) expect(await edit(b, (d) => applyInsert(d, { stateId: state, at: { key: content.key, position: "inside" }, component: "alert", label }, "shadcn"))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, LIST_OF_LABELS("slot"), [{ label: "from-slot" }]))).toBeNull();
    expect(await edit(b, (d) => declareDataField(d, LIST_OF_LABELS("slotItems"), [{ label: "from-slotItems" }]))).toBeNull();
    const alerts = () => nodes(draftOf(b)).filter((n) => n.component === "alert");
    expect(await edit(b, (d) => repeatElement(d, state, alerts()[0]!.key, "slot"))).toBeNull();
    expect(await edit(b, (d) => repeatElement(d, state, alerts()[1]!.key, "slotItems"))).toBeNull();
    expect(alerts().map((a) => a.within)).toEqual([[{ each: "slot", as: "slotItem" }], [{ each: "slotItems", as: "slotItemsItem" }]]);
    const titles = () => nodes(draftOf(b)).filter((n) => n.component === "alert-title");
    expect(await setContent(b, titles()[0]!.key, "text", { $prop: "slotItem.label" })).toBeNull();
    expect(await drawn(b)).toContain("from-slot");
    const before = JSON.stringify(draftOf(b));
    // Structure's move, as the Library runs it: the editor's guard refuses a reference the new place cannot read.
    const description = nodes(draftOf(b)).filter((n) => n.component === "alert-description")[1]!;
    const refusal = await edit(b, (d) => moveNode(d, state, titles()[0]!.key, { key: description.key, position: "after" }));
    expect(refusal).toBe("“slotItem.label” is not a data field of this composition, or an item’s field that can be read from there, so what reads it would show nothing. Add the data field first, or choose another");
    expect(JSON.stringify(draftOf(b))).toBe(before);
  });
});

describe("A4 review O3: stopping a repeat without losing the element, with the controls that exist", () => {
  it("a list a repeat still reads says how to undo the repeat, and after a reload how to take the element out and remove the empty repeat", async () => {
    const b = await converted("astryx", "ex.support-ticket-triage");
    expect(await edit(b, (d) => declareDataField(d, { name: "statuses", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "urgent" }]))).toBeNull();
    expect(await edit(b, (d) => repeatElement(d, draftOf(b).states[0]!.id, "#badge-urgent", "statuses"))).toBeNull();
    expect(removalRefusal(draftOf(b), "statuses")).toBe(
      "“Statuses” is still used, so it was not removed. It is read by: a repeat (what is inside it is drawn once for each item). To stop repeating, use Undo while it is offered. Otherwise, without losing the element: choose fixed text or another field for anything in it that shows the item’s fields, move it out of the repeat with “Move to another container” in Structure (“Move up” puts it back in its place), and remove the empty repeat in Structure. Or remove the repeated element in Structure. Then remove the field.",
    );
  });
});
