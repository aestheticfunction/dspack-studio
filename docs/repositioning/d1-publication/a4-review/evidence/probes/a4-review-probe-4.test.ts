/**
 * A4 INDEPENDENT REVIEW PROBE 4 (a row with an action: is there a way through?) (not part of the candidate): the workspace's own paths.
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
import { applyInsert, editableContent, assignId, applyContent, contentProblem, fieldsInScope, fromParts, moveNode, numericPaths, removeNode, textFields, toParts } from "./template-editing";
import { emptyHistory, plan, record, restoreTracked, type History } from "./undo-history";

type Json = Record<string, any>;
type Sys = "astryx" | "shadcn";
type Ver = "0.9.1" | "1.0";
const OUT: string[] = [];
const rec = (id: string, ok: boolean | "obs", detail: unknown) => OUT.push(`${ok === true ? "PASS" : ok === false ? "FAIL" : "OBS "} ${id}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
beforeAll(() => vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));
afterAll(() => writeFileSync(process.env.PROBE_OUT_4 ?? "/tmp/claude-0/s/411229861748/scratchpad/probe-4.txt", OUT.join("\n") + "\n"));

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



describe("row with a button", () => {
  it("the way through with the controls that exist", async () => {
    const b = await convert("astryx", fixture("astryx", { component: "card", children: [
      { component: "text", text: "Pick a slot" },
      { component: "list", id: "slots-list", children: [
        { component: "card", id: "slot-1", children: [{ component: "text", text: "Monday 9:00" }, { component: "button", id: "book-1", props: { label: "Book", variant: "primary" } }] },
        { component: "card", id: "slot-2", children: [{ component: "text", text: "Tuesday 9:00" }, { component: "button", id: "book-2", props: { label: "Book", variant: "primary" } }] },
      ] },
    ] }));
    const st = def(b).states[0]!.id;
    rec("W.converted", "obs", { actions: def(b).actions.map((a) => a.name) });
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon 9" }, { label: "Tue 9" }]));
    const refused = repeatElement(structuredClone(def(b)), st, "#slot-1", "slots");
    rec("W.refused", !refused.ok, !refused.ok && refused.reason);
    // There is no control that removes an action's declaration and keeps its element: ActionChange is declare | update.
    const r1 = await edit(b, (d) => removeNode(d, st, "#slot-2", true), true);
    const r2 = await edit(b, (d) => removeNode(d, st, "#book-1", true), true);
    const r3 = await edit(b, (d) => repeatElement(d, st, "#slot-1", "slots"), true);
    const as = find(def(b), (n) => n.id === "slot-1").within[0]!.as;
    const textKey = find(def(b), (n) => n.text === "Monday 9:00").key;
    const r4 = await setContent(b, textKey, "text", fromParts([{ kind: "field", path: `${as}.label` }]));
    let inserted: string | null = null;
    const r5 = await edit(b, (d) => { const r = applyInsert(d, { stateId: st, at: { key: "#slot-1", position: "inside" }, component: "button", label: "Book" }); if (r.ok) inserted = r.key; return r; }, true);
    const btn = nodes(def(b)).find((n) => n.component === "button");
    rec("W.steps", r1 === null && r2 === null && r3 === null && r4 === null && r5 === null, { r1, r2, r3, r4, r5, inserted, button: btn && { key: btn.key, id: btn.id, within: btn.within } });
    let btnId = btn?.id;
    if (btn && !btnId) { const a = await edit(b, (d) => assignId(d, st, btn.key, "book")); btnId = "book"; rec("W.assign-id", a === null, a); }
    const prob = actionProblem(def(b), { op: "declare", node: btnId! });
    const de = await edit(b, (d) => applyActionChange(d, { op: "declare", node: btnId! }));
    const c = await checkVersion(b.g, def(b), b.store);
    const r = await draw(b);
    rec("W.declared", prob === null && de === null && !!c.approval, { prob, de, action: def(b).actions.find((a) => a.node === btnId), checks: c.approval ? "pass" : c.scenarios.map((x: Json) => String(x.reason ?? x.outcome).slice(0, 200)), drawnBook: r.ok ? componentsOf(r.messages).filter((x) => JSON.stringify(x).includes("Book")).map((x) => x.id) : r });
  }, 120000);
});
