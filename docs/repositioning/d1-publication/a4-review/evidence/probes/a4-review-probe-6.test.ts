/**
 * A4 INDEPENDENT REVIEW PROBE 6 (the guard's kind-and-path count against real edits) (not part of the candidate): the workspace's own paths.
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
import { editableContent, assignId, applyContent, contentProblem, fieldsInScope, fromParts, moveNode, numericPaths, removeNode, textFields, toParts } from "./template-editing";
import { emptyHistory, plan, record, restoreTracked, type History } from "./undo-history";

type Json = Record<string, any>;
type Sys = "astryx" | "shadcn";
type Ver = "0.9.1" | "1.0";
const OUT: string[] = [];
const rec = (id: string, ok: boolean | "obs", detail: unknown) => OUT.push(`${ok === true ? "PASS" : ok === false ? "FAIL" : "OBS "} ${id}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
beforeAll(() => vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));
afterAll(() => writeFileSync(process.env.PROBE_OUT_6 ?? "/tmp/claude-0/s/411229861748/scratchpad/probe-6.txt", OUT.join("\n") + "\n"));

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



const walkFind = (n: Json, f: (x: Json) => boolean): Json | null => { if (f(n)) return n; for (const ch of n.children ?? []) { const r = walkFind(ch, f); if (r) return r; } return null; };
describe("guard", () => {
  it("an old dangling reference does not let a new one of the same path through", async () => {
    const root = { component: "card", children: [
      { component: "text", id: "a", text: "Alpha" },
      { component: "text", id: "b", text: "Bravo" },
      { component: "card", id: "box", children: [{ component: "text", id: "c", text: "Charlie" }] },
    ] };
    const b = await convert("astryx", fixture("astryx", root));
    const st = def(b).states[0]!.id;
    // Plant an old dangling reference in storage, as an earlier session or a file could leave it.
    const stale = structuredClone(def(b)) as Json;
    walkFind(stale.states[0].template, (x) => x.id === "a")!.text = { $prop: "tagline" };
    writeRecord("drafts", { drafts: [stale] }, b.store);
    b.loaded = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    rec("K.planted", unresolvedReferences(def(b)).length === 1, unresolvedReferences(def(b)).map((r) => `${r.place.kind}:${r.path}`));
    // 1. The same path bound in a second place: refused (the count goes from one to two).
    const second = await setContent(b, "#b", "text", { $prop: "tagline" });
    rec("K.second-place-refused", !!second, second);
    // 2. The old one moved elsewhere (same kind and path): allowed; it was dangling and still is, nothing new reads it.
    const moved = await edit(b, (d) => moveNode(d, st, "#a", { key: "#box", position: "inside" }));
    rec("K.move-dangling", "obs", { moved, unresolved: unresolvedReferences(def(b)).map((r) => `${r.place.kind}:${r.place.kind === "content" ? (r.place as Json).key : ""}:${r.path}`) });
    // 3. The old one replaced by fixed text, then the path bound elsewhere: the second edit is refused (zero to one).
    const fixed = await setContent(b, "#a", "text", "Alpha");
    const again = await setContent(b, "#c", "text", { $prop: "tagline" });
    rec("K.after-fixing-refused", fixed === null && !!again, { fixed, again });
    // 4. The element holding it removed, then the path bound elsewhere: refused.
    const b2 = await convert("astryx", fixture("astryx", root));
    const st2 = def(b2).states[0]!.id;
    const stale2 = structuredClone(def(b2)) as Json;
    walkFind(stale2.states[0].template, (x) => x.id === "a")!.text = { $prop: "tagline" };
    writeRecord("drafts", { drafts: [stale2] }, b2.store);
    b2.loaded = await loadLibrary(b2.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    const rm = await edit(b2, (d) => removeNode(d, st2, "#a", true));
    const bind = await setContent(b2, "#b", "text", { $prop: "tagline" });
    rec("K.after-remove-refused", rm === null && !!bind, { rm, bind });
    // 5. One edit that swaps: the content editor replaces one slot at a time, and applyContent writes the same value to
    //    every element of that id in every state; there is no single editor operation that removes the old reference
    //    and adds the same path elsewhere. The function-level case, for the record:
    const swapped = structuredClone(stale) as CompositionDefinition;
    walkFind((swapped.states[0] as Json).template, (x) => x.id === "a")!.text = "Alpha";
    walkFind((swapped.states[0] as Json).template, (x) => x.id === "b")!.text = { $prop: "tagline" };
    const { introducedUnresolved } = await import("@dspack-studio/composer-core/compositions");
    rec("K.function-level-swap", "obs", { introduced: introducedUnresolved(stale as CompositionDefinition, swapped).length, note: "a hand-made swap is not reported (kind:path count unchanged); no editor operation produces it" });
  }, 120000);
});
