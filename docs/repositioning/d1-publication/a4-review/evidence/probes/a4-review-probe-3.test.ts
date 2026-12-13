/**
 * A4 INDEPENDENT REVIEW PROBE 3 (follow-ups to probe 2) (not part of the candidate): the workspace's own paths.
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
afterAll(() => writeFileSync(process.env.PROBE_OUT_3 ?? "/tmp/claude-0/s/411229861748/scratchpad/probe-3.txt", OUT.join("\n") + "\n"));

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


const settable = (b: Bench, except: string[] = []) =>
  nodes(def(b)).filter((n) => n.kind === "element" && !except.includes(n.key) && editableContent(CONTRACT[b.s], n).some((c) => c.name === "text" && !c.fixed) && contentProblem(def(b), CONTRACT[b.s], { stateId: def(b).states[0]!.id, key: n.key, field: "text", value: "probe" }) === null);

describe("follow-ups", () => {
  for (const s of ["astryx", "shadcn"] as Sys[])
    for (const v of ["0.9.1", "1.0"] as Ver[])
      it(`numbers and optional values on ${s} ${v}`, async () => {
        const tag = `D2.${s}.${v}`;
        const b = await convert(s, packaged(s, s === "astryx" ? "ex.signup-basic" : "ex.support-ticket-queue"), v);
        const cands = settable(b);
        rec(`${tag}.settable`, "obs", cands.map((n) => `${n.key}:${n.component}`));
        const [n1, n2] = cands;
        if (!n1 || !n2) return rec(`${tag}.need-two`, false, "fewer than two settable texts");
        await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number", required: true, minimum: 0, maximum: 100 }, 0));
        await edit(b, (d) => declareDataField(d, { name: "headline", kind: "text", required: true }, "Hello"));
        const num = numericPaths(textFields(fieldsInScope(def(b), n1)));
        let p = await setContent(b, n1.key, "text", fromParts([{ kind: "field", path: "seats" }], num));
        let r = await draw(b);
        rec(`${tag}.number-alone-zero`, p === null && r.ok && componentsOf(r.messages).some((c) => JSON.stringify(c).includes('"0"')), p ?? (r.ok ? "drawn" : r));
        p = await setContent(b, n1.key, "text", fromParts([{ kind: "text", value: "Seats: " }, { kind: "field", path: "seats" }], num));
        await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, seats: 42 }));
        r = await draw(b);
        rec(`${tag}.number-concat`, p === null && r.ok && r.text.includes("Seats: 42"), p ?? (r.ok ? "drawn" : r));
        // Two fields bound independently.
        p = await setContent(b, n2.key, "text", fromParts([{ kind: "field", path: "headline" }]));
        r = await draw(b);
        rec(`${tag}.two-fields`, p === null && r.ok && r.text.includes("Seats: 42") && r.text.includes("Hello"), p ?? "both drawn");
        // Optional text, no example value, bound alone; then joined with fixed text.
        await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text", required: false }));
        p = await setContent(b, n2.key, "text", fromParts([{ kind: "field", path: "subtitle" }]));
        r = await draw(b);
        let c = await checkVersion(b.g, def(b), b.store);
        rec(`${tag}.optional-alone-absent`, "obs", { bind: p, drawn: r.ok ? componentsOf(r.messages).find((x) => JSON.stringify(x).includes(n2.id ?? "§")) ?? "ok" : r, checks: c.approval ? "pass" : c.scenarios.map((x: Json) => x.reason ?? x.outcome) });
        p = await setContent(b, n2.key, "text", fromParts([{ kind: "text", value: "By " }, { kind: "field", path: "subtitle" }]));
        r = await draw(b);
        c = await checkVersion(b.g, def(b), b.store);
        rec(`${tag}.optional-concat-absent`, "obs", { bind: p, stored: JSON.stringify(find(def(b), (n) => n.key === n2.key).text), drawn: r.ok ? "ok" : r, checks: c.approval ? "pass" : c.scenarios.map((x: Json) => String(x.reason ?? x.outcome).slice(0, 160)), report: needs(b)?.approval });
        // With a value, it draws.
        await edit(b, (d) => void (d.scenarios[0]!.data = { ...d.scenarios[0]!.data, subtitle: "Ada" }));
        r = await draw(b);
        rec(`${tag}.optional-concat-present`, r.ok && r.text.includes("By Ada"), r.ok ? "drawn" : r);
        // Optional number alone (written as $concat of one), absent.
        await edit(b, (d) => declareDataField(d, { name: "count", kind: "number", required: false, minimum: 0, maximum: 9 }));
        p = await setContent(b, n1.key, "text", fromParts([{ kind: "field", path: "count" }], numericPaths(textFields(fieldsInScope(def(b), n1)))));
        r = await draw(b);
        c = await checkVersion(b.g, def(b), b.store);
        rec(`${tag}.optional-number-alone-absent`, "obs", { bind: p, stored: JSON.stringify(find(def(b), (n) => n.key === n1.key).text), drawn: r.ok ? "ok" : r, checks: c.approval ? "pass" : c.scenarios.map((x: Json) => String(x.reason ?? x.outcome).slice(0, 160)) });
        // A fallback written by the editor's parts.
        p = await setContent(b, n2.key, "text", fromParts([{ kind: "field", path: "subtitle", fallback: "Nobody" }]));
        await edit(b, (d) => { const x = { ...d.scenarios[0]!.data }; delete (x as Json).subtitle; d.scenarios[0]!.data = x; });
        r = await draw(b);
        rec(`${tag}.fallback`, p === null && r.ok && r.text.includes("Nobody"), { p, stored: JSON.stringify(find(def(b), (n) => n.key === n2.key).text), drawn: r.ok ? "ok" : r });
      }, 120000);

  it("a fallback alone, each system", async () => {
    for (const sys of ["astryx", "shadcn"] as Sys[]) {
      const b = await convert(sys, packaged(sys, sys === "astryx" ? "ex.signup-basic" : "ex.support-ticket-queue"));
      const [n1] = settable(b);
      await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text", required: false }));
      const p = await setContent(b, n1!.key, "text", fromParts([{ kind: "field", path: "subtitle", fallback: "Nobody" }]));
      const r = await draw(b);
      const c = await checkVersion(b.g, def(b), b.store);
      const p2 = await setContent(b, n1!.key, "text", fromParts([{ kind: "text", value: "By " }, { kind: "field", path: "subtitle", fallback: "nobody" }]));
      const r2 = await draw(b);
      rec(`D3.${sys}.fallback`, p === null && r.ok && r.text.includes("Nobody") && !!c.approval && p2 === null && r2.ok && r2.text.includes("By nobody"), { p, p2, r: r.ok, r2: r2.ok, checks: !!c.approval });
    }
  }, 120000);

  it("repeat: what is emitted for 0, 1, 3, 20 items", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.support-ticket-triage"));
    const st = def(b).states[0]!.id;
    await edit(b, (d) => declareDataField(d, { name: "statuses", kind: "list", maxItems: 20, items: [{ name: "label", kind: "text" }, { name: "count", kind: "number" }] }, [{ label: "urgent", count: 2 }]));
    const badge = find(def(b), (n) => n.id === "badge-urgent");
    rec("F2.badge", "obs", { component: badge.component, props: badge.props, text: badge.text, controls: editableContent(CONTRACT.astryx, badge).map((c) => c.name) });
    await edit(b, (d) => repeatElement(d, st, badge.key, "statuses"));
    const after = find(def(b), (n) => n.id === "badge-urgent");
    const as = after.within[0]!.as;
    const field = editableContent(CONTRACT.astryx, after).find((c) => c.kind === "text")!.name;
    const p = await setContent(b, after.key, field, fromParts([{ kind: "field", path: `${as}.label` }, { kind: "text", value: " (" }, { kind: "field", path: `${as}.count` }, { kind: "text", value: ")" }], numericPaths(textFields(fieldsInScope(def(b), after)))));
    rec("F2.bound", p === null, { p, field, stored: JSON.stringify(find(def(b), (n) => n.key === after.key).props) });
    for (const v of ["0.9.1", "1.0"] as Ver[]) {
      const g = await gov("astryx", v);
      for (const n of [0, 1, 3, 20]) {
        const items = Array.from({ length: n }, (_, i) => ({ label: `s${i}`, count: i }));
        const r = await instantiate(g, def(b), { surfaceId: "probe", data: { ...(def(b).scenarios[0]!.data as Json), statuses: items } });
        if (!r.ok) { rec(`F2.${v}.items-${n}`, false, r); continue; }
        const comps = componentsOf(r.instance.messages as Json[]);
        const shown = comps.filter((x) => /s\d+ \(\d+\)/.test(JSON.stringify(x)));
        const ids = shown.map((x) => String(x.id));
        rec(`F2.${v}.items-${n}`, shown.length === n && new Set(ids).size === n && items.every((it) => JSON.stringify(shown).includes(`${it.label} (${it.count})`)), { ids: ids.slice(0, 4), count: shown.length });
      }
    }
  }, 180000);

  it("the way through a declared action: remove declaration, repeat, give the list an id, declare again", async () => {
    const b = await convert("astryx", fixture("astryx", { component: "card", children: [
      { component: "text", text: "Pick a slot" },
      { component: "card", id: "slot", children: [{ component: "text", text: "Monday 9:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
    ] }));
    const st = def(b).states[0]!.id;
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon" }, { label: "Tue" }]));
    await edit(b, (d) => void (d.actions = d.actions.filter((a) => a.node !== "book")));
    const nBefore = needs(b);
    const cBefore = await checkVersion(b.g, def(b), b.store);
    rec("F3.undeclared-before-repeat", "obs", { authoring: nBefore?.authoring, approval: nBefore?.approval, checks: cBefore.approval ? "pass" : "fail" });
    const rr = await edit(b, (d) => repeatElement(d, st, find(def(b), (n) => n.id === "slot").key, "slots"));
    const n1 = needs(b);
    const c1 = await checkVersion(b.g, def(b), b.store);
    rec("F3.undeclared-sending-control-repeated", "obs", { repeated: rr, authoring: n1?.authoring, approval: n1?.approval, coverage: n1?.coverage, drawn: (await draw(b)).ok, checks: c1.approval ? "pass" : c1.scenarios.map((x: Json) => String(x.reason ?? x.outcome).slice(0, 200)) });
    rec("F3.declare-without-list-id", "obs", actionProblem(def(b), { op: "declare", node: "book" }));
    const root = nodes(def(b))[0]!;
    const ai = await edit(b, (d) => assignId(d, st, root.key, "slots-list"));
    const prob = actionProblem(def(b), { op: "declare", node: "book" });
    const fresh = structuredClone(def(b));
    applyActionChange(fresh, { op: "declare", node: "book" });
    rec("F3.declare-on-copy", "obs", { added: fresh.actions.find((a) => a.node === "book"), template: JSON.stringify(def(b).states[0]!.template).slice(0, 400) });
    const de = await edit(b, (d) => applyActionChange(d, { op: "declare", node: "book" }));
    rec("F3.after-edit", "obs", { de, actions: def(b).actions });
    const c2 = await checkVersion(b.g, def(b), b.store);
    const r = await draw(b);
    const bookIds = r.ok ? componentsOf(r.messages).filter((x) => JSON.stringify(x).includes("Book")).map((x) => x.id) : [];
    rec("F3.declared-again", prob === null && de === null && !!c2.approval, { assignId: ai, problem: prob, action: def(b).actions.find((a) => a.node === "book"), checks: c2.approval ? "pass" : c2.scenarios.map((x: Json) => String(x.reason ?? x.outcome).slice(0, 200)), bookIds });
  }, 120000);

  it("refused removal through the UI's path writes nothing; the content editor's reach on the Sample's uses", async () => {
    const base = memory();
    const loaded0 = await loadLibrary(base, { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
    const before = JSON.stringify(loaded0.library.entry("estimate-review")!.draft);
    const dry = removeDataField(structuredClone(loaded0.library.entry("estimate-review")!.draft!), "estimates");
    rec("E2.ui-path-refuses-before-write", !dry.ok && JSON.stringify(loaded0.library.entry("estimate-review")!.draft) === before && base.data.size === 0, { refused: !dry.ok, writes: base.data.size });
    // The content editor's controls on each place the refusal tells a designer to change under "What it shows".
    const er = loaded0.library.entry("estimate-review")!.draft!;
    const out: Json = {};
    for (const s of er.states) for (const n of flattenStructure(structureOf(s))) {
      if (n.kind !== "element") continue;
      const uses = dataFieldUses(er, "estimates").filter((u) => u.place.kind === "content" && u.place.state === s.id && u.place.key === n.key);
      if (uses.length) out[`${s.id}:${n.key}:${n.component}`] = { slots: uses.map((u) => (u.place as Json).slot), editable: editableContent(SAMPLE_CONTRACT(), n).map((c) => c.name) };
    }
    rec("E2.what-it-shows-reach", "obs", out);
  }, 120000);
});
const SAMPLE_CONTRACT = () => bindingFor(SAMPLE_CONTEXT).contract;
