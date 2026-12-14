/**
 * A4 INDEPENDENT REVIEW PROBE 2 (not part of the candidate): the workspace's own paths.
 *
 * Every edit is the Library's: tried on a copy, then one editDraft (the guard, editComposition, the loader). What is
 * drawn comes from the governed pipeline (instantiate). PASS / FAIL / OBS lines; nothing mocked.
 */
import { afterAll, beforeAll, describe, it, vi } from "vitest";
import { writeFileSync } from "node:fs";
import {
  declareDataField,
  flattenStructure,
  instantiate,
  pinsFor,
  removeDataField,
  repeatElement,
  structureOf,
  unresolvedReferences,
  dataFieldUses,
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
import { approveVersion, createDraft, editDraft } from "./authoring";
import { scopedStore, SAMPLE_CONTEXT, type WorkspaceContext } from "./context";
import { conversionNeeds, conversionRecord, planConversion, storeConversion, type ConvertibleScreen } from "./conversion";
import { removalRefusal, usePlaces } from "./data-fields";
import { actionProblem, applyActionChange, newAction } from "./interaction";
import { wireframedNames } from "./registries";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary } from "./runtime";
import { readRecord, writeRecord, type KeyValueStore } from "./storage";
import { applyContent, contentProblem, fieldsInScope, fromParts, moveNode, numericPaths, removeNode, textFields, toParts } from "./template-editing";
import { emptyHistory, plan, record, restoreTracked, type History } from "./undo-history";

type Json = Record<string, any>;
type Sys = "astryx" | "shadcn";
type Ver = "0.9.1" | "1.0";
const OUT: string[] = [];
const rec = (id: string, ok: boolean | "obs", detail: unknown) => OUT.push(`${ok === true ? "PASS" : ok === false ? "FAIL" : "OBS "} ${id}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
beforeAll(() => vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));
afterAll(() => writeFileSync(process.env.PROBE_OUT_2 ?? "/tmp/claude-0/s/411229861748/scratchpad/probe-2.txt", OUT.join("\n") + "\n"));

type Mem = KeyValueStore & { data: Map<string, string>; failWrites: boolean };
function memory(): Mem {
  const data = new Map<string, string>();
  const m: Mem = {
    data,
    failWrites: false,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (m.failWrites) throw new Error("QuotaExceededError (probe)");
      data.set(k, String(v));
    },
    removeItem: (k: string) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
  } as unknown as Mem;
  return m;
}
const PID = { astryx: "44444444-0b5e-4b8a-9f2c-1e7d4a5b6c04", shadcn: "55555555-0b5e-4b8a-9f2c-1e7d4a5b6c05" } as const;
const ctx = (s: Sys, id: string = PID[s]): WorkspaceContext => ({ kind: "project", id, name: "Probe", referenceId: s });
const CONTRACT = { astryx: astryxContract as unknown as Json, shadcn: shadcnContract as unknown as Json };

function screenOf(s: Sys, entry: Json): ConvertibleScreen {
  const binding = bindingFor(ctx(s));
  const result = browserEmit(binding.contract, binding.profile, [{ name: entry.id, surface: entry.surface }]);
  const x = result.surfaces[0]!;
  return { id: entry.id, name: entry.name ?? entry.id, intent: entry.intent, ...(typeof entry.description === "string" ? { description: entry.description } : {}), surface: entry.surface, reference: false, source: exampleSourceOf(entry), drawn: { ok: true, emitted: { messages: x.messages!, catalog: result.catalog } }, wireframed: new Set(wireframedNames(s, result.catalog)) };
}
const packaged = (s: Sys, id: string) => screenOf(s, structuredClone((CONTRACT[s].examples as Json[]).find((e) => e.id === id)!));
const fixture = (s: Sys, root: Json, intent = s === "astryx" ? "scheduling" : "structured-input") => screenOf(s, { id: "ex.probe-fixture", name: "Probe fixture", intent, description: "A probe fixture.", surface: { dspackSurface: "0.1", system: CONTRACT[s].name, intent, root } });
const govs = new Map<string, Promise<Governor>>();
const gov = (s: Sys, v: Ver = "0.9.1") => {
  const k = `${s}@${v}`;
  if (!govs.has(k)) govs.set(k, governorFor("none", undefined, v, bindingFor(ctx(s))));
  return govs.get(k)!;
};

interface Bench { s: Sys; base: Mem; store: KeyValueStore; g: Governor; id: string; version: number; loaded: LoadedLibrary; wire: ReadonlySet<string>; history: History }
const def = (b: Bench) => b.loaded.library.get(b.id, b.version)!;

async function convert(s: Sys, screen: ConvertibleScreen, v: Ver = "0.9.1", project: string = PID[s]): Promise<Bench> {
  const base = memory();
  const store = scopedStore(base, ctx(s, project))!;
  const binding = bindingFor(ctx(s, project));
  const g = await gov(s, v);
  const loaded = await loadLibrary(store, { world: "sample", binding });
  const p = await planConversion({ screen, binding, governor: g, taken: [], block: null });
  if (p.outcome !== "made") throw new Error(`not made: ${JSON.stringify(p).slice(0, 400)}`);
  const stored = await storeConversion(loaded, p.definition, await conversionRecord(p.definition, screen, project, new Date("2026-12-13T09:00:00Z")), store);
  if (!stored.ok) throw new Error(stored.reason);
  return { s, base, store, g, id: p.definition.id, version: 1, loaded: stored.loaded, wire: screen.wireframed, history: emptyHistory() };
}
type Op = (d: CompositionDefinition) => { ok: true } | { ok: false; reason: string } | { ok: true; key: string } | void;
/** As the Library: dry run on a copy, then editDraft. `tracked`: recorded as an undo step, as applyTracked does. */
async function edit(b: Bench, op: Op, tracked = false): Promise<string | null> {
  const dry = op(structuredClone(def(b)));
  if (dry && !dry.ok) return dry.reason;
  const before = def(b);
  const r = await editDraft(b.loaded, b.id, b.version, (d) => void op(d), b.store);
  if (!r.ok) return r.reason;
  b.loaded = r.loaded;
  if (tracked) b.history = record(b.history, before, def(b), "step");
  return null;
}
/** As stepHistory: plan, then restore the tracked parts through editDraft. */
async function step(b: Bench, dir: "undo" | "redo"): Promise<string | null> {
  const p = plan(b.history, def(b), dir);
  if (!p.ok) return `plan: ${p.reason}`;
  const r = await editDraft(b.loaded, b.id, b.version, (d) => restoreTracked(d, p.target), b.store);
  if (!r.ok) return r.reason;
  b.loaded = r.loaded;
  b.history = dir === "undo" ? { past: b.history.past.slice(0, -1), future: [...b.history.future, p.step] } : { past: [...b.history.past, p.step], future: b.history.future.slice(0, -1) };
  return null;
}
const nodes = (d: CompositionDefinition, st = d.states[0]!.id) => flattenStructure(structureOf(d.states.find((x) => x.id === st)!));
const find = (d: CompositionDefinition, f: (n: StructureNode) => boolean) => {
  const n = nodes(d).find(f);
  if (!n) throw new Error("no such element");
  return n;
};
const showing = (t: string) => (n: StructureNode) => n.text === t || n.props?.label === t || n.props?.title === t;
async function setContent(b: Bench, key: string, field: string, value: unknown): Promise<string | null> {
  const d = def(b);
  const change = { stateId: d.states[0]!.id, key, field, value };
  const p = contentProblem(d, CONTRACT[b.s], change);
  if (p) return p;
  return edit(b, (x) => applyContent(x, change), true);
}
async function draw(b: Bench, data?: Json): Promise<{ ok: true; text: string; messages: Json[] } | { ok: false; stage: string; reason: string }> {
  const d = def(b);
  const r = await instantiate(b.g, d, { surfaceId: `${d.id}-probe`, data: data ?? (d.scenarios[0]?.data as Json) ?? {} });
  return r.ok ? { ok: true, text: JSON.stringify(r.instance.messages), messages: r.instance.messages as Json[] } : { ok: false, stage: r.stage, reason: r.reason };
}
const needs = (b: Bench) => conversionNeeds(b.g, def(b), b.wire);
const componentsOf = (messages: Json[]): Json[] => messages.flatMap((m) => (m.updateComponents?.components ?? m.surfaceUpdate?.components ?? []) as Json[]);

// ---------------------------------------------------------------------------------------------------------------

describe("D: binding and rendering, both design systems, both A2UI versions", () => {
  const SUBJECTS: Array<{ s: Sys; ex: string; literal: string; other: string }> = [
    { s: "astryx", ex: "ex.signup-basic", literal: "Create your account", other: "" },
    { s: "shadcn", ex: "ex.support-ticket-queue", literal: "Urgent", other: "" },
  ];
  for (const subj of SUBJECTS)
    for (const v of ["0.9.1", "1.0"] as Ver[])
      it(`${subj.s} ${v}`, async () => {
        const tag = `D.${subj.s}.${v}`;
        const b = await convert(subj.s, packaged(subj.s, subj.ex), v);
        const original = structuredClone(def(b));
        const n0 = needs(b);
        rec(`${tag}.no-data-line`, !!n0 && n0.authoring[0]?.startsWith("Every text is fixed, as it was kept."), n0?.authoring[0]);
        rec(`${tag}.declare-text`, (await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome, Ada"))) === null, def(b).data);
        rec(`${tag}.declare-number-zero`, (await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number", required: true, minimum: 0, maximum: 100 }, 0))) === null, def(b).scenarios.map((s) => s.data));
        const target = find(def(b), showing(subj.literal));
        const field = target.text === subj.literal ? "text" : target.props?.label === subj.literal ? "label" : "title";
        const before = structuredClone(def(b).states);
        rec(`${tag}.bind-text`, (await setContent(b, target.key, field, fromParts([{ kind: "field", path: "headline" }]))) === null, target.key);
        // Only that one slot changed.
        const after = JSON.stringify(def(b).states).replace('{"$prop":"headline"}', JSON.stringify(subj.literal));
        rec(`${tag}.only-slot-changed`, after === JSON.stringify(before), "states identical apart from the bound slot");
        rec(`${tag}.literal-vs-bound-parts`, JSON.stringify(toParts(find(def(b), (n) => n.key === target.key)[field === "text" ? "text" : "props"]?.[field === "text" ? "x" : field] ?? find(def(b), (n) => n.key === target.key).text)) !== "null", toParts(find(def(b), (n) => n.key === target.key).text ?? find(def(b), (n) => n.key === target.key).props?.[field]));
        let r = await draw(b);
        rec(`${tag}.drawn-bound`, r.ok && r.text.includes("Welcome, Ada") && !r.text.includes(JSON.stringify(subj.literal)), r.ok ? "ok" : r);
        // Change the example: the same template draws the new value.
        await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, headline: "Hello, Grace" }));
        r = await draw(b);
        rec(`${tag}.example-change`, r.ok && r.text.includes("Hello, Grace") && JSON.stringify(def(b).states).includes('{"$prop":"headline"}'), r.ok ? "ok" : r);
        // A number shown alone, and joined with text: digits, including 0.
        const textNodes = nodes(def(b)).filter((n) => n.kind === "element" && n.key !== target.key && typeof n.text === "string" && n.text.length > 0);
        const other = textNodes[0];
        if (other) {
          const numeric = numericPaths(textFields(fieldsInScope(def(b), other)));
          const lone = fromParts([{ kind: "field", path: "seats" }], numeric);
          rec(`${tag}.number-alone-written`, JSON.stringify(lone) === '{"$concat":[{"$prop":"seats"}]}', lone);
          const p = await setContent(b, other.key, "text", lone);
          r = await draw(b);
          const zero = r.ok ? componentsOf(r.messages).some((c) => JSON.stringify(c).includes('"0"')) : false;
          rec(`${tag}.number-zero-drawn`, p === null && r.ok && zero, p ?? (r.ok ? "drawn" : r));
          await setContent(b, other.key, "text", fromParts([{ kind: "text", value: "Seats: " }, { kind: "field", path: "seats" }], numeric));
          await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, seats: 42 }));
          r = await draw(b);
          rec(`${tag}.number-concat`, r.ok && r.text.includes("Seats: 42"), r.ok ? "ok" : r);
          // Boolean is not offered as text, and refused if written.
          await edit(b, (d) => declareDataField(d, { name: "confirmed", kind: "boolean", required: true }, true));
          const offered = textFields(fieldsInScope(def(b), other)).map((f) => f.path);
          const refused = contentProblem(def(b), CONTRACT[subj.s], { stateId: def(b).states[0]!.id, key: other.key, field: "text", value: { $prop: "confirmed" } });
          rec(`${tag}.boolean-not-offered`, !offered.includes("confirmed") && !!refused, { offered, refused });
          // The governed checks pass for the bound draft.
          const check = await checkVersion(b.g, def(b), b.store);
          rec(`${tag}.checks`, !!check.approval, check.approval ? "approval possible" : JSON.stringify(check.scenarios).slice(0, 300));
          // Optional fields with no example value, bound alone: what the runtime and the checks do.
          await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text", required: false }));
          await edit(b, (d) => declareDataField(d, { name: "count", kind: "number", required: false, minimum: 0, maximum: 9 }));
          const t2 = textNodes[1];
          if (t2) {
            const p1 = await setContent(b, t2.key, "text", fromParts([{ kind: "field", path: "subtitle" }]));
            r = await draw(b);
            const c1 = await checkVersion(b.g, def(b), b.store);
            rec(`${tag}.optional-text-absent`, "obs", { bind: p1, drawn: r.ok ? "ok" : r, checks: c1.approval ? "pass" : JSON.stringify(c1.scenarios.map((s: Json) => s.outcome ?? s.reason ?? s)).slice(0, 300) });
            const p2 = await setContent(b, t2.key, "text", fromParts([{ kind: "field", path: "count" }], numericPaths(textFields(fieldsInScope(def(b), t2)))));
            r = await draw(b);
            const c2 = await checkVersion(b.g, def(b), b.store);
            rec(`${tag}.optional-number-absent`, "obs", { bind: p2, stored: find(def(b), (n) => n.key === t2.key).text, drawn: r.ok ? "ok" : r, checks: c2.approval ? "pass" : JSON.stringify(c2.scenarios.map((s: Json) => s.outcome ?? s.reason ?? s)).slice(0, 400), needs: needs(b)?.authoring.filter((l) => /count|Count/.test(l)) });
            // An existing fallback: written as { $prop, default } by the content editor's parts, drawn when absent.
            const p3 = await setContent(b, t2.key, "text", fromParts([{ kind: "field", path: "subtitle", fallback: "No subtitle" }]));
            r = await draw(b);
            rec(`${tag}.fallback`, p3 === null && r.ok && r.text.includes("No subtitle"), p3 ?? (r.ok ? "drawn" : r));
          }
        }
        // Collected input and actions untouched by all of this.
        rec(`${tag}.inputs-actions-untouched`, JSON.stringify(def(b).inputs) === JSON.stringify(original.inputs) && JSON.stringify(def(b).actions) === JSON.stringify(original.actions), "inputs and actions byte-identical");
      }, 120000);

  it("an existing expression the content editor cannot author stays intact when another element is bound", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    await edit(b, (d) => declareDataField(d, { name: "ok", kind: "boolean", required: true }, true));
    await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Hi"));
    const texts = nodes(def(b)).filter((n) => n.kind === "element" && typeof n.text === "string" && n.text.length > 0);
    // Plant a $case, as a draft from a file could hold (any edit may; the loader accepts it).
    const caseKey = texts[0]!.key;
    const planted = await edit(b, (d) => applyContent(d, { stateId: d.states[0]!.id, key: caseKey, field: "text", value: { $case: "ok", map: { true: "Confirmed", false: "Waiting" } } }));
    const caseNode = () => JSON.stringify(find(def(b), (n) => n.key === caseKey).text);
    const was = caseNode();
    rec("D.case.planted-and-parts", planted === null && toParts(find(def(b), (n) => n.key === caseKey).text) === null, { planted, was });
    await setContent(b, texts[1]!.key, "text", fromParts([{ kind: "field", path: "headline" }]));
    const r = await draw(b);
    rec("D.case.intact", caseNode() === was && r.ok && r.text.includes("Confirmed"), { now: caseNode(), drawn: r.ok });
    rec("D.case.is-a-use", dataFieldUses(def(b), "ok").length > 0 && !!removalRefusal(def(b), "ok"), removalRefusal(def(b), "ok"));
  }, 120000);
});

// ---------------------------------------------------------------------------------------------------------------

describe("G: reference integrity through real editor operations", () => {
  it("undo and redo after a removal; moves across a repeat; collisions; capture", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    const title = find(def(b), showing("Create your account"));
    await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome"));
    await setContent(b, title.key, "text", fromParts([{ kind: "field", path: "headline" }])); // S1
    await setContent(b, title.key, "text", "Create your account"); // S2
    const removed = await edit(b, (d) => removeDataField(d, "headline"));
    const snapshot = JSON.stringify(def(b));
    const undo = await step(b, "undo");
    rec("G.undo-after-removal", !!undo && JSON.stringify(def(b)) === snapshot, { removed, undo });
    // Redo: bind, undo the bind (redo holds it), remove the field, redo.
    const b2 = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    await edit(b2, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome"));
    await setContent(b2, title.key, "text", fromParts([{ kind: "field", path: "headline" }]));
    const u = await step(b2, "undo");
    const rm = await edit(b2, (d) => removeDataField(d, "headline"));
    const snap2 = JSON.stringify(def(b2));
    const redo = await step(b2, "redo");
    rec("G.redo-after-removal", u === null && rm === null && !!redo && JSON.stringify(def(b2)) === snap2, { u, rm, redo });
  }, 120000);

  it("repeat, moves into and out of a repeat, item-name collisions, capture of a dangling path", async () => {
    // A fixture with two cards (containers) and texts, so elements can move into a repeated card.
    const root = { component: "card", children: [
      { component: "text", id: "heading", text: "Available slots" },
      { component: "card", id: "slot-a", children: [{ component: "text", text: "Monday" }, { component: "badge", props: { label: "3" } }] },
      { component: "card", id: "slot-b", children: [{ component: "text", text: "Tuesday" }] },
      { component: "text", text: "Loose text" },
      { component: "text", text: "Other text" },
    ] };
    const b = await convert("astryx", fixture("astryx", root));
    const st = def(b).states[0]!.id;
    const decl1 = await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }, { name: "count", kind: "number" }] }, [{ label: "Mon", count: 1 }]));
    const keyA = find(def(b), (n) => n.id === "slot-a").key;
    const rep = await edit(b, (d) => repeatElement(d, st, keyA, "slots"), true);
    const within = find(def(b), (n) => n.id === "slot-a").within;
    rec("G.repeat", decl1 === null && rep === null, { within });
    const inner = find(def(b), (n) => n.text === "Monday");
    const bind = await setContent(b, inner.key, "text", fromParts([{ kind: "field", path: `${within[0]!.as}.label` }]));
    const innerNow = find(def(b), (n) => n.kind === "element" && JSON.stringify(n.text ?? "").includes(".label"));
    // Move the bound text out of the repeat: the item's field would read nothing there.
    const loose = find(def(b), (n) => n.text === "Loose text");
    const out = await edit(b, (d) => moveNode(d, st, innerNow.key, { key: loose.key, position: "after" }));
    rec("G.move-out-of-repeat", bind === null && !!out, out);
    // Move a text bound to a top-level field into the repeated card: still the top-level field.
    await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "H"));
    await setContent(b, loose.key, "text", fromParts([{ kind: "field", path: "headline" }]));
    const looseNow = find(def(b), (n) => JSON.stringify(n.text ?? "") === '{"$prop":"headline"}');
    const into = await edit(b, (d) => moveNode(d, st, looseNow.key, { key: find(def(b), (n) => n.id === "slot-a").key, position: "inside" }));
    const moved = find(def(b), (n) => JSON.stringify(n.text ?? "") === '{"$prop":"headline"}');
    rec("G.move-into-repeat-top-level", into === null && moved.within.length === 1 && unresolvedReferences(def(b)).length === 0, { into, within: moved.within });
    // Two lists whose item names coincide: "slot" -> "slotItem" and "slotItems" -> "slotItem".
    const c = await convert("astryx", fixture("astryx", root));
    const cs = def(c).states[0]!.id;
    await edit(c, (d) => declareDataField(d, { name: "slot", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "from-slot" }]));
    await edit(c, (d) => declareDataField(d, { name: "slotItems", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "from-slotItems" }]));
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-a").key, "slot"), true);
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-b").key, "slotItems"), true);
    const asA = find(def(c), (n) => n.id === "slot-a").within[0]!.as;
    const asB = find(def(c), (n) => n.id === "slot-b").within[0]!.as;
    const mon = find(def(c), (n) => n.text === "Monday");
    await setContent(c, mon.key, "text", fromParts([{ kind: "field", path: `${asA}.label` }]));
    let drawn = await draw(c);
    const beforeText = drawn.ok ? (drawn.text.includes("from-slot\"") ? "from-slot" : drawn.text.includes("from-slotItems") ? "from-slotItems" : "?") : drawn;
    const monNow = find(def(c), (n) => JSON.stringify(n.text ?? "").includes(".label"));
    const mv = await edit(c, (d) => moveNode(d, cs, monNow.key, { key: find(def(c), (n) => n.id === "slot-b").key, position: "inside" }));
    drawn = await draw(c);
    const tuesdayCard = drawn.ok ? componentsOf(drawn.messages).map((x) => JSON.stringify(x)).filter((x) => x.includes("from-slot")) : [];
    rec("G.item-name-collision", asA === asB ? "obs" : true, { asA, asB, before: beforeText, move: mv, afterDrawn: tuesdayCard.slice(0, 3), unresolved: unresolvedReferences(def(c)).length });
    // Capture: a dangling path that a later repeat makes resolve, and a declaration that makes a dangling path resolve.
    const d0 = await convert("astryx", fixture("astryx", root));
    const ds = def(d0).states[0]!.id;
    const stale = structuredClone(def(d0)) as Json;
    const tue = flattenStructure(structureOf(stale.states[0])).find((n) => n.text === "Tuesday")!;
    // Plant through storage, as a draft from a file or an earlier session would hold it.
    const located = (function walk(n: Json): Json | null { if (n.text === "Tuesday") return n; for (const ch of n.children ?? []) { const f = walk(ch); if (f) return f; } return null; })(stale.states[0].template)!;
    located.text = { $prop: "slot.label" };
    const other = (function walk(n: Json): Json | null { if (n.text === "Other text") return n; for (const ch of n.children ?? []) { const f = walk(ch); if (f) return f; } return null; })(stale.states[0].template)!;
    other.text = { $prop: "tagline" };
    writeRecord("drafts", { drafts: [stale] }, d0.store);
    d0.loaded = await loadLibrary(d0.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    rec("G.inherited-dangling-loads", unresolvedReferences(def(d0)).map((r) => r.path).join(",") === "slot.label,tagline", unresolvedReferences(def(d0)).map((r) => r.path));
    rec("G.inherited-unrelated-edit", (await edit(d0, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "L1" }]))) === null, "a declaration is allowed beside old dangling references");
    const capture = await edit(d0, (d) => repeatElement(d, ds, find(def(d0), (n) => n.id === "slot-b").key, "slots"));
    rec("G.repeat-captures-dangling", "obs", { capture, as: find(def(d0), (n) => n.id === "slot-b").within[0]?.as, unresolvedNow: unresolvedReferences(def(d0)).map((r) => r.path) });
    const decl = await edit(d0, (d) => declareDataField(d, { name: "tagline", kind: "text", required: true }, "Captured"));
    const r2 = await draw(d0);
    rec("G.declaration-captures-dangling", "obs", { decl, drawsCaptured: r2.ok && r2.text.includes("Captured"), unresolvedNow: unresolvedReferences(def(d0)).map((r) => r.path) });
    tue;
  }, 180000);
});

// ---------------------------------------------------------------------------------------------------------------

describe("E: removal", () => {
  it("every kind of use refuses removal; refusals preserve everything; an unused field is removed with its values", async () => {
    const base = memory();
    const loaded0 = await loadLibrary(base, { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
    const er = loaded0.library.entry("estimate-review")!.draft!;
    const hr = loaded0.library.entry("hotel-results")!.versions.at(-1)!;
    for (const c of [er, hr]) {
      for (const spec of c.data) {
        const refusal = removalRefusal(c, spec.name);
        const places = usePlaces(c, spec.name);
        const copy = structuredClone(c);
        const r = removeDataField(copy, spec.name);
        rec(`E.${c.id}.${spec.name}`, (refusal === null) === r.ok && (r.ok || JSON.stringify(copy) === JSON.stringify(c)), { refusal, links: places.map((p) => `${p.words}${p.key ? ` -> ${p.key}` : " (no link)"}`) });
      }
    }
    // Through editDraft on the Sample's draft: a refused removal writes nothing.
    const store = base;
    const recordBefore = JSON.stringify(readRecord("drafts", store));
    const r = await editDraft(loaded0, "estimate-review", 1, (d) => void removeDataField(d, "estimates"), store);
    // removeDataField refuses and changes nothing, so editDraft's edit is a no-op edit.
    rec("E.refused-writes-nothing", "obs", { editDraftOk: r.ok, recordUnchanged: JSON.stringify(readRecord("drafts", store)) === recordBefore });
    // Unused field, several examples (hotel-results, five): declared, then removed: the definition is as before.
    const fresh = await createDraft(loaded0, "hotel-results", store);
    if (!fresh.ok) throw new Error(fresh.reason);
    const v = fresh.version;
    let l = fresh.loaded;
    const beforeDecl = JSON.stringify(l.library.get("hotel-results", v));
    const a = await editDraft(l, "hotel-results", v, (d) => void declareDataField(d, { name: "promo", kind: "text", required: true }, "Ten percent off"), store);
    if (!a.ok) throw new Error(a.reason);
    l = a.loaded;
    const declared = l.library.get("hotel-results", v)!;
    const z = await editDraft(l, "hotel-results", v, (d) => void removeDataField(d, "promo"), store);
    if (!z.ok) throw new Error(z.reason);
    rec("E.unused-removed-five-examples", declared.scenarios.every((s) => s.data.promo === "Ten percent off") && JSON.stringify(z.loaded.library.get("hotel-results", v)) === beforeDecl, { examples: declared.scenarios.length });
  }, 120000);
});

// ---------------------------------------------------------------------------------------------------------------

describe("F: repeat", () => {
  for (const v of ["0.9.1", "1.0"] as Ver[])
    it(`astryx ${v}: zero, one, several and the maximum; identities; actions; typed fields; recovery after reload`, async () => {
      const tag = `F.astryx.${v}`;
      const b = await convert("astryx", packaged("astryx", "ex.support-ticket-triage"), v);
      const st = def(b).states[0]!.id;
      await edit(b, (d) => declareDataField(d, { name: "statuses", kind: "list", maxItems: 20, items: [{ name: "label", kind: "text" }, { name: "count", kind: "number" }] }, [{ label: "urgent", count: 2 }]));
      const badge = find(def(b), (n) => n.id === "badge-urgent");
      const before = structuredClone(badge);
      const rr = await edit(b, (d) => repeatElement(d, st, badge.key, "statuses"), true);
      const after = find(def(b), (n) => n.id === "badge-urgent");
      rec(`${tag}.repeat-keeps-design`, rr === null && JSON.stringify(after.props) === JSON.stringify(before.props) && after.id === before.id, { within: after.within });
      const as = after.within[0]!.as;
      const lbl = after.props?.label !== undefined ? "label" : "text";
      const p = await setContent(b, after.key, lbl, fromParts([{ kind: "field", path: `${as}.label` }, { kind: "text", value: " (" }, { kind: "field", path: `${as}.count` }, { kind: "text", value: ")" }]));
      rec(`${tag}.bind-item-fields`, p === null, p);
      for (const n of [0, 1, 3, 20, 21]) {
        const items = Array.from({ length: n }, (_, i) => ({ label: `s${i}`, count: i }));
        const data = { ...(def(b).scenarios[0]!.data as Json), statuses: items };
        const r = await draw(b, data);
        const ids = r.ok ? componentsOf(r.messages).map((c) => String(c.id)).filter((id) => id.startsWith("badge-urgent")) : [];
        const shown = r.ok ? items.every((it) => r.text.includes(`${it.label} (${it.count})`)) : false;
        rec(`${tag}.items-${n}`, n <= 20 ? r.ok && shown && ids.length === n : !r.ok, r.ok ? { emittedIds: ids.slice(0, 4), uniqueIds: new Set(ids).size } : { stage: r.stage, reason: r.reason.slice(0, 160) });
      }
      const check = await checkVersion(b.g, def(b), b.store);
      rec(`${tag}.checks`, !!check.approval, check.approval ? "pass" : JSON.stringify(check.scenarios).slice(0, 300));
      // Outside the repeat, the item's fields are not offered.
      const outside = nodes(def(b)).find((n) => n.kind === "element" && n.within.length === 0 && n.key !== after.key && typeof n.text === "string");
      rec(`${tag}.item-scope`, !!outside && !fieldsInScope(def(b), outside).some((f) => f.path.startsWith(`${as}.`)), outside ? fieldsInScope(def(b), outside).map((f) => f.path) : null);
      // Refusals: outermost, already repeated, conditional (none here), the list as text.
      const root = nodes(def(b))[0]!;
      const r1 = repeatElement(structuredClone(def(b)), st, root.key, "statuses");
      const r2 = repeatElement(structuredClone(def(b)), st, after.key, "statuses");
      rec(`${tag}.refusals`, !r1.ok && !r2.ok, { outermost: !r1.ok && r1.reason, again: !r2.ok && r2.reason });
      // Recovery after a reload (no undo history): take the badge out of the repeat and remove the empty repeat.
      const reloaded = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
      b.loaded = reloaded;
      b.history = emptyHistory();
      const bound = find(def(b), (n) => n.id === "badge-urgent");
      const outRefused = await edit(b, (d) => moveNode(d, st, bound.key, { key: nodes(def(b))[1]!.key, position: "before" }));
      await setContent(b, bound.key, lbl, before.props?.label ?? before.text);
      const outOk = await edit(b, (d) => moveNode(d, st, bound.key, { key: nodes(def(b)).find((n) => n.kind === "repeat")!.key, position: "before" }));
      const repeatNode = nodes(def(b)).find((n) => n.kind === "repeat");
      const removeEmpty = repeatNode ? await edit(b, (d) => removeNode(d, st, repeatNode.key)) : "no repeat node";
      const restored = find(def(b), (n) => n.id === "badge-urgent");
      rec(`${tag}.recover-after-reload`, !!outRefused && outOk === null && removeEmpty === null && restored.within.length === 0 && JSON.stringify(restored.props) === JSON.stringify(before.props), { outRefused, outOk, removeEmpty, listStillUsed: dataFieldUses(def(b), "statuses").length });
    }, 180000);

  it("elements holding a declared action, a typed field, or an undeclared sending control; the promised way through", async () => {
    const b = await convert("astryx", fixture("astryx", { component: "card", children: [
      { component: "text", text: "Pick a slot" },
      { component: "card", id: "slot", children: [{ component: "text", text: "Monday 9:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
      { component: "card", id: "form", children: [{ component: "text-input", id: "name", props: { label: "Name" } }] },
    ] }));
    const st = def(b).states[0]!.id;
    rec("F.fixture-declarations", "obs", { actions: def(b).actions.map((a) => a.node), inputs: def(b).inputs.map((i) => i.node) });
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon" }, { label: "Tue" }]));
    const slotKey = find(def(b), (n) => n.id === "slot").key;
    const formKey = find(def(b), (n) => n.id === "form").key;
    if (!def(b).actions.some((a) => a.node === "book")) await edit(b, (d) => applyActionChange(d, { op: "declare", node: "book" }));
    const withAction = repeatElement(structuredClone(def(b)), st, slotKey, "slots");
    const withInput = def(b).inputs.length ? repeatElement(structuredClone(def(b)), st, formKey, "slots") : { ok: false, reason: "(no input declared by conversion)" };
    rec("F.refuse-declared-action", !withAction.ok, !withAction.ok && withAction.reason);
    rec("F.refuse-typed-field", !withInput.ok, !withInput.ok && withInput.reason);
    // Follow the message: remove the action's declaration, repeat, declare again.
    const actionsBefore = structuredClone(def(b).actions);
    const removeDecl = await edit(b, (d) => void (d.actions = d.actions.filter((a) => a.node !== "book")));
    const repeated = await edit(b, (d) => repeatElement(d, st, slotKey, "slots"));
    const n = needs(b);
    const drawn = await draw(b);
    const ids = drawn.ok ? componentsOf(drawn.messages).map((c) => String(c.id)).filter((x) => x.startsWith("book")) : [];
    const offered = newAction(def(b), "book");
    const problem = actionProblem(def(b), { op: "declare", node: "book" });
    const redeclare = await edit(b, (d) => applyActionChange(d, { op: "declare", node: "book" }));
    rec("F.way-through", "obs", { actionsBefore: actionsBefore.map((a) => a.name), removeDecl, repeated, emittedBookIds: ids, newAction: offered, actionProblem: problem, redeclare, needs: n?.authoring.filter((l) => /button|Book|action/i.test(l)) });
  }, 180000);

  it("shadcn: a table's rows and the honesty of the report", async () => {
    const out: Json = {};
    for (const ex of (CONTRACT.shadcn.examples as Json[]).map((e) => e.id)) {
      try {
        const b = await convert("shadcn", packaged("shadcn", ex));
        const lines = (needs(b)?.authoring ?? []).filter((l) => l.startsWith("Rows"));
        if (lines.length) out[ex] = lines;
      } catch {
        /* refused screens are A3's */
      }
    }
    rec("F.shadcn-rows-lines", "obs", out);
  }, 300000);
});

// ---------------------------------------------------------------------------------------------------------------

describe("H: remaining-authoring report, and C1", () => {
  it("per-field lines, independence, words, multi-state coverage, dangling, examples", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    const lines = () => needs(b)?.authoring ?? [];
    const approvalLines = () => needs(b)?.approval ?? [];
    const L0 = lines();
    await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Welcome"));
    await edit(b, (d) => declareDataField(d, { name: "invitedBy", kind: "text", required: true }, "Grace"));
    const L2 = lines();
    const unrelated0 = L0.filter((l) => !l.startsWith("Every text is fixed"));
    rec("H.two-declared-neither-bound", L2.filter((l) => /not shown anywhere yet/.test(l)).length === 2 && unrelated0.every((l) => L2.includes(l)), L2);
    const title = find(def(b), showing("Create your account"));
    await setContent(b, title.key, "text", fromParts([{ kind: "field", path: "headline" }]));
    const L3 = lines();
    rec("H.one-bound", !L3.some((l) => l.includes("“Headline”")) && L3.some((l) => l.includes("“Invited by”")) && unrelated0.every((l) => L3.includes(l)), L3.filter((l) => /data field/.test(l)));
    // A field used only by what an action sends.
    const act = def(b).actions[0];
    if (act) {
      await edit(b, (d) => void (d.actions[0]!.payload = { ...(d.actions[0]!.payload ?? {}), invitedBy: { $prop: "invitedBy" } }));
      const L4 = lines();
      rec("H.payload-only-is-used", !L4.some((l) => l.includes("“Invited by”")) && unrelated0.every((l) => L4.includes(l)), { panel: usePlaces(def(b), "invitedBy").map((p) => p.words) });
    }
    // An unused boolean; a list not repeated.
    await edit(b, (d) => declareDataField(d, { name: "vip", kind: "boolean", required: true }, false));
    await edit(b, (d) => declareDataField(d, { name: "perks", kind: "list", items: [{ name: "label", kind: "text" }, { name: "points", kind: "number" }] }, []));
    const L5 = lines();
    rec("H.boolean-and-list-lines", L5.some((l) => l.includes("“Vip”") && /true or false/.test(l)) && L5.some((l) => l.includes("“Perks”") && /does not repeat anything/.test(l)), L5.filter((l) => /Vip|Perks/.test(l)));
    // An example that does not fit (under approval, not authoring).
    await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, headline: "x".repeat(200) }));
    rec("H.unfit-example-under-approval", approvalLines().some((l) => /does not fit/.test(l)) && !lines().some((l) => /does not fit/.test(l)), approvalLines());
    await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, headline: "Welcome" }));
    // An intentionally refused example (refused for its data) is not named.
    await edit(b, (d) => void d.scenarios.push({ id: "too-long", data: { ...d.scenarios[0]!.data, headline: "x".repeat(200) }, expect: "refused", refusedBy: "data" } as never));
    rec("H.refused-example-not-named", !approvalLines().some((l) => /too-long|does not fit/.test(l)), approvalLines());
    const check = await checkVersion(b.g, def(b), b.store);
    rec("H.refused-example-checks", !!check.approval, check.approval ? "checks pass with the refused example" : JSON.stringify(check.scenarios).slice(0, 300));
    // Fixed text left fixed: no line asks for it once any field is declared.
    rec("H.fixed-text-allowed", !lines().some((l) => /Every text is fixed|is fixed/.test(l)), "no fixed-text line");
    // Guidance is not a gate: checks pass with unused fields declared.
    rec("H.guidance-not-a-gate", !!check.approval && lines().some((l) => /Perks|Vip/.test(l)), "unused fields listed, checks still pass");
  }, 180000);

  it("C1: a carried typed field stays unsent while its action has two dispatchers", async () => {
    const F = { component: "text-input", id: "name", props: { label: "Name" } };
    const b = await convert("astryx", fixture("astryx", { component: "card", children: [F, { component: "button", props: { label: "Confirm" } }, { component: "button", props: { label: "Cancel" } }] }));
    const st = def(b).states[0]!.id;
    const buttons = nodes(def(b)).filter((n) => n.component === "button");
    await edit(b, (d) => {
      const r = (function walk(n: Json): Json | null { if (n.component === "button") return n; for (const ch of n.children ?? []) { const f = walk(ch); if (f) return f; } return null; })(d.states[0]!.template as Json)!;
      r.id = "button";
    });
    await edit(b, (d) => applyActionChange(d, { op: "declare", node: "button" }));
    const inputName = def(b).inputs[0]?.name;
    await edit(b, (d) => void (d.actions[0]!.carries = [inputName!]));
    const n = needs(b)!;
    const unsent = n.authoring.find((l) => l.startsWith("No action sends what is typed"));
    const dup = n.authoring.find((l) => /send the same action/.test(l));
    rec("C1.two-dispatchers", !!unsent && !!dup && n.approval.some((l) => /cannot be approved yet/.test(l)), { unsent, dup, approval: n.approval, buttons: buttons.length, st });
    // Resolve the duplicate: remove the other button; the carried field then reads as sent.
    const other = nodes(def(b)).find((x) => x.component === "button" && x.id !== "button")!;
    const rm = await edit(b, (d) => removeNode(d, st, other.key));
    const n2 = needs(b)!;
    rec("C1.one-dispatcher", rm === null && !n2.authoring.some((l) => l.startsWith("No action sends what is typed")), { rm, lines: n2.authoring });
  }, 120000);

  it("multi-state draft: data lines in every state and the coverage sentence", async () => {
    const base = memory();
    const loaded = await loadLibrary(base, { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
    const g = await governorFor("none", undefined, "0.9.1", bindingFor(SAMPLE_CONTEXT));
    const er = structuredClone(loaded.library.entry("estimate-review")!.draft!) as CompositionDefinition;
    declareDataField(er, { name: "note", kind: "text", required: false });
    const n = conversionNeeds(g, er, new Set());
    rec("H.multi-state", !!n && n.coverage.length === 1 && n.authoring.some((l) => l.includes("“Note”")), n);
  }, 120000);
});

// ---------------------------------------------------------------------------------------------------------------

describe("I: governance, persistence, A5 interoperability", () => {
  it("approved immutability; a new draft has no approval; approval of an A4 draft; description; host", async () => {
    const store = memory();
    let loaded = await loadLibrary(store, { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
    const g = await governorFor("none", undefined, "0.9.1", bindingFor(SAMPLE_CONTEXT));
    const approved = loaded.library.entry("hotel-search")!.approved!;
    const approvedBytes = JSON.stringify(approved);
    const versionsBefore = JSON.stringify(readRecord("versions", store));
    const approvalsBefore = store.data.get([...store.data.keys()].find((k) => k.includes("approval")) ?? "") ?? null;
    const nd = await createDraft(loaded, "hotel-search", store);
    if (!nd.ok) throw new Error(nd.reason);
    loaded = nd.loaded;
    const r = await editDraft(loaded, "hotel-search", nd.version, (d) => void declareDataField(d, { name: "promo", kind: "text", required: true }, "Ten percent"), store);
    if (!r.ok) throw new Error(r.reason);
    loaded = r.loaded;
    const draft = loaded.library.get("hotel-search", nd.version)!;
    const hashA = (await pinsFor(g, approved)).compositionSha256;
    const hashD = (await pinsFor(g, draft)).compositionSha256;
    rec("I.approved-immutable", JSON.stringify(loaded.library.get("hotel-search", approved.version)) === approvedBytes && JSON.stringify(readRecord("versions", store)) === versionsBefore, { approvalsKey: approvalsBefore !== null });
    rec("I.new-identity", hashA !== hashD, { draftVersion: nd.version, status: draft.status });
    // Checks and explicit approval, unchanged, for the A4-authored draft.
    const check = await checkVersion(g, draft, store);
    const ap = await approveVersion(loaded, g, "hotel-search", nd.version, check, store);
    rec("I.approve-a4-draft", "obs", { checks: check.approval ? "pass" : "fail", approve: ap.ok ? "approved" : ap });
    if (ap.ok) {
      loaded = ap.loaded;
      const nd2 = await createDraft(loaded, "hotel-search", store);
      if (nd2.ok) {
        const d2 = nd2.loaded.library.get("hotel-search", nd2.version)!;
        rec("I.next-draft-not-approved", d2.status === "draft", { version: nd2.version });
      }
    }
    // Description and the governed host.
    const dp = await pinsFor(g, draft);
    const desc = describeComposition(draft, dp.compositionSha256, dp, { examples: true });
    rec("I.description", JSON.stringify(desc).includes("promo"), JSON.stringify((desc as Json).data ?? desc).slice(0, 300));
    const host = await hostFor(g, check);
    const one = await host.show(draft.id, { data: { ...(draft.scenarios[0]!.data as Json), promo: "A" } });
    const two = await host.show(draft.id, { data: { ...(draft.scenarios[0]!.data as Json), promo: "A" } });
    const three = await host.show(draft.id, { data: { ...(draft.scenarios[0]!.data as Json), promo: "B" } });
    const four = await host.show(draft.id, { data: { ...(draft.scenarios[0]!.data as Json), promo: "x".repeat(500) } });
    const { promo: _p, ...withoutPromo } = draft.scenarios[0]!.data as Json;
    const five = await host.show(draft.id, { data: withoutPromo });
    rec("I.host", "obs", {
      sameDataSameExpansion: one.ok && two.ok && one.instance.expansionSha256 === two.instance.expansionSha256,
      unusedFieldSameExpansionForDifferentValue: one.ok && three.ok && one.instance.expansionSha256 === three.instance.expansionSha256,
      tooLong: four.ok ? "SHOWN" : (four as Json).refusal?.stage,
      missingRequired: five.ok ? "SHOWN (example used as default?)" : (five as Json).refusal?.stage,
    });
  }, 180000);

  it("a failed storage write; reload; project isolation; provenance untouched", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    const keysBefore = [...b.base.data.keys()].sort();
    const conversionKey = keysBefore.find((k) => /conversion/i.test(k));
    const conversionBefore = conversionKey ? b.base.data.get(conversionKey) : null;
    b.base.failWrites = true;
    const r = await editDraft(b.loaded, b.id, b.version, (d) => void declareDataField(d, { name: "headline", kind: "text", required: true }, "Hi"), b.store);
    b.base.failWrites = false;
    const reloaded = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    rec("I.failed-write", "obs", { ok: r.ok, warning: r.ok ? r.warning : r.reason, inSession: r.ok ? r.loaded.library.get(b.id, b.version)!.data.map((p) => p.name) : null, afterReload: reloaded.library.get(b.id, b.version)!.data.map((p) => p.name) });
    // A good write, then reload.
    b.loaded = reloaded;
    const ok = await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Hi"));
    const again = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    rec("I.persist-after-reload", ok === null && again.library.get(b.id, b.version)!.data.some((p) => p.name === "headline"), "declared field is there after a reload");
    rec("I.provenance-untouched", conversionKey ? b.base.data.get(conversionKey) === conversionBefore : "obs", { conversionKey });
    // Project isolation: another project on the same device store sees nothing of it.
    const otherStore = scopedStore(b.base, ctx("astryx", "66666666-0b5e-4b8a-9f2c-1e7d4a5b6c06"))!;
    const other = await loadLibrary(otherStore, { world: "sample", binding: bindingFor(ctx("astryx", "66666666-0b5e-4b8a-9f2c-1e7d4a5b6c06")) });
    rec("I.project-isolation", !other.library.get(b.id, b.version), { otherEntries: other.library.entries.map((e) => e.id) });
  }, 120000);
});
