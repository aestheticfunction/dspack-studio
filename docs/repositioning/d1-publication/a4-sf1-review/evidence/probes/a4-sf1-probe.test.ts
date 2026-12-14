/**
 * A4 SF1 REVIEW PROBE (independent reviewer; not part of the candidate).
 * Lines 1-200 of the preserved a4-corr-probe-1.test.ts (helpers and constructs C1-C17), header and output path changed;
 * then SF1-specific sections: a strict sweep (a claim only where the expander's own refusal traces to that exact use),
 * unrelated refusals, multiple missing values, state selection, the editor flow on both systems and versions, and approval.
 */
import { afterAll, beforeAll, describe, it, vi } from "vitest";
import { writeFileSync } from "node:fs";
import {
  declareDataField,
  expandInstance,
  optionalValueUses,
  missingValueAt,
  itemNameFor,
  introducedUnresolved,
  dataFieldNameProblem,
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
import { siblingMove } from "./template-editing";
import { editableContent, assignId, applyContent, contentProblem, fieldsInScope, fromParts, moveNode, numericPaths, removeNode, textFields, toParts } from "./template-editing";
import { emptyHistory, plan, record, restoreTracked, type History } from "./undo-history";
import { dataStanding } from "./conversion";
import { missingValueSaid, STOP_REPEATING, stopRepeatingIn } from "./data-fields";
import { optionalNote } from "./template-editing";

type Json = Record<string, any>;
type Sys = "astryx" | "shadcn";
type Ver = "0.9.1" | "1.0";
const OUT: string[] = [];
const rec = (id: string, ok: boolean | "obs", detail: unknown) => OUT.push(`${ok === true ? "PASS" : ok === false ? "FAIL" : "OBS "} ${id}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
beforeAll(() => vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain())));
afterAll(() => writeFileSync(process.env.PROBE_OUT ?? "/tmp/claude-0/s/411229861748/scratchpad/sf1/sf1-probe.txt", OUT.join("\n") + "\n"));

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



// ------------------------------------------------------------------------------------------------------------------
const settable = (b: Bench, except: string[] = []) =>
  nodes(def(b)).filter((n) => n.kind === "element" && !except.includes(n.key) && editableContent(CONTRACT[b.s], n).some((c) => c.name === "text" && !c.fixed) && contentProblem(def(b), CONTRACT[b.s], { stateId: def(b).states[0]!.id, key: n.key, field: "text", value: "probe" }) === null);
const P = (path: string, extra: Json = {}) => ({ $prop: path, ...extra });
const J = (...parts: unknown[]) => ({ $concat: parts });
const T = (text: unknown, id?: string) => ({ component: "text", ...(id ? { id } : {}), text });
const absentAt = (data: Json, path: string) => {
  let v: unknown = data;
  for (const s of path.split(".")) {
    if (!v || typeof v !== "object" || Array.isArray(v) || !Object.hasOwn(v, s)) return true;
    v = (v as Json)[s];
  }
  return v === undefined;
};
const MISSING = /: a \$concat part evaluated to nothing$/;
const OPT_TEXT = (name: string) => ({ name, type: "string", minLength: 1, maxLength: 80 });
const OPT_NUM = (name: string) => ({ name, type: "integer", minimum: 0, maximum: 100 });
const LIST = (name: string, items: Json[]) => ({ name, type: "array", required: true, maxItems: 20, items: { type: "object", props: items } });
const REQ_TEXT = (name: string) => ({ name, type: "string", required: true, minLength: 1, maxLength: 80 });

/** A plain fixture: a card of texts; each construct replaces the state's children (and may add states). */
const PLAIN = { component: "card", children: [T("Heading", "heading"), T("Body", "body")] };

interface Construct { id: string; data: Json[]; states?: (base: Json) => Json[]; children?: Json[]; variants: Array<{ title: string; data: Json; state?: string }> }

const CONSTRUCTS: Construct[] = [
  { id: "C1.if-unrelated-condition", data: [OPT_TEXT("promo"), OPT_TEXT("note")], children: [{ $if: "promo", children: [T(J("Note: ", P("note")))] }], variants: [{ title: "both", data: { promo: "x", note: "n" } }, { title: "promo-only", data: { promo: "x" } }, { title: "none", data: {} }] },
  { id: "C2.top-level-optional-inside-repeat", data: [LIST("slots", [REQ_TEXT("label")]), OPT_TEXT("venue")], children: [{ $each: "slots", as: "slot", children: [{ component: "card", children: [T(P("slot.label")), T(J("At ", P("venue")))] }] }], variants: [{ title: "items-and-venue", data: { slots: [{ label: "a" }], venue: "V" } }, { title: "items-no-venue", data: { slots: [{ label: "a" }] } }, { title: "no-items-no-venue", data: { slots: [] } }] },
  { id: "C3.if-self-and-else", data: [OPT_TEXT("subtitle")], children: [{ $if: "subtitle", children: [T(J("Also ", P("subtitle")))], else: [T(J("Else ", P("subtitle")))] }], variants: [{ title: "given", data: { subtitle: "s" } }, { title: "absent", data: {} }] },
  { id: "C4.eq-literal-proves", data: [OPT_NUM("seats")], children: [{ $if: { $eq: [P("seats"), 0] }, children: [T(J(P("seats"), " left"))] }, { $if: { $eq: [3, P("seats")] }, children: [T(J(P("seats"), " left (reversed)"))] }], variants: [{ title: "zero", data: { seats: 0 } }, { title: "three", data: { seats: 3 } }, { title: "absent", data: {} }] },
  { id: "C5.eq-with-default-proves-nothing", data: [OPT_NUM("seats")], children: [{ $if: { $eq: [P("seats", { default: 0 }), 0] }, children: [T(J(P("seats"), " left"))] }], variants: [{ title: "absent", data: {} }, { title: "zero", data: { seats: 0 } }, { title: "two", data: { seats: 2 } }] },
  { id: "C6.guard-present", data: [OPT_TEXT("subtitle")], states: (base) => [{ ...structuredClone(base), id: "with-sub", guard: { present: "subtitle" }, template: { component: "card", children: [T(J("Hi ", P("subtitle")))] } }, base], variants: [{ title: "given", data: { subtitle: "s" } }, { title: "absent", data: {} }] },
  { id: "C7.guard-empty-proves-absence", data: [OPT_TEXT("subtitle")], states: (base) => [{ ...structuredClone(base), id: "no-sub", guard: { empty: "subtitle" }, template: { component: "card", children: [T(J("Hi ", P("subtitle")))] } }, base], variants: [{ title: "absent", data: {} }, { title: "given", data: { subtitle: "s" } }] },
  { id: "C8.guard-all-nested", data: [OPT_TEXT("subtitle"), OPT_TEXT("note")], states: (base) => [{ ...structuredClone(base), id: "both", guard: { all: [{ present: "subtitle" }, { present: "note" }] }, template: { component: "card", children: [T(J(P("subtitle"), " ", P("note")))] } }, base], variants: [{ title: "both", data: { subtitle: "s", note: "n" } }, { title: "one", data: { subtitle: "s" } }] },
  { id: "C9.two-optionals", data: [OPT_TEXT("subtitle"), OPT_TEXT("note"), OPT_NUM("seats")], children: [T(J(P("subtitle"), " / ", P("note"))), T(J("Seats ", P("seats")))], variants: [{ title: "none", data: {} }, { title: "subtitle", data: { subtitle: "a" } }, { title: "subtitle-note", data: { subtitle: "a", note: "b" } }, { title: "all-zero", data: { subtitle: "a", note: "b", seats: 0 } }] },
  { id: "C10.item-optional-in-repeat", data: [LIST("rooms", [REQ_TEXT("label"), OPT_TEXT("note")])], children: [{ $each: "rooms", as: "room", children: [T(J(P("room.label"), " ", P("room.note")))] }], variants: [{ title: "noted", data: { rooms: [{ label: "D", note: "q" }] } }, { title: "unnoted", data: { rooms: [{ label: "D" }] } }, { title: "empty", data: { rooms: [] } }, { title: "second-unnoted", data: { rooms: [{ label: "D", note: "q" }, { label: "S" }] } }] },
  { id: "C11.map-item-optional", data: [LIST("rooms", [REQ_TEXT("label"), OPT_TEXT("note")])], children: [{ component: "metadata-list", props: { items: { $map: "rooms", as: "r", value: { label: P("r.label"), value: J("Note: ", P("r.note")) } } } }], variants: [{ title: "noted", data: { rooms: [{ label: "D", note: "q" }] } }, { title: "unnoted", data: { rooms: [{ label: "D" }] } }, { title: "empty", data: { rooms: [] } }] },
  { id: "C12.nested-conditions", data: [OPT_TEXT("promo"), OPT_TEXT("note")], children: [{ $if: "promo", children: [{ $if: "note", children: [T(J(P("promo"), P("note")))] }] }], variants: [{ title: "none", data: {} }, { title: "promo", data: { promo: "p" } }, { title: "both", data: { promo: "p", note: "n" } }] },
  { id: "C13.id-concat", data: [OPT_TEXT("note")], children: [{ component: "text", id: J("t-", P("note")), text: "x" }], variants: [{ title: "absent", data: {} }, { title: "given", data: { note: "n" } }] },
  { id: "C14.case-in-concat", data: [OPT_TEXT("promo")], children: [T(J("Status: ", { $case: "promo", map: { a: "A" } }))], variants: [{ title: "absent", data: {} }, { title: "mapped", data: { promo: "a" } }] },
  { id: "C15.if-on-item-in-repeat", data: [LIST("rooms", [REQ_TEXT("label"), OPT_TEXT("note")])], children: [{ $each: "rooms", as: "room", children: [{ $if: "room.note", children: [T(J("Note ", P("room.note")))] }] }], variants: [{ title: "unnoted", data: { rooms: [{ label: "D" }] } }, { title: "noted", data: { rooms: [{ label: "D", note: "q" }] } }] },
  { id: "C16.guard-shadowed-by-item-name", data: [LIST("rooms", [REQ_TEXT("label"), OPT_TEXT("note")]), OPT_TEXT("room")], states: (base) => [{ ...structuredClone(base), id: "with-room", guard: { present: "room" }, template: { component: "card", children: [{ $each: "rooms", as: "room", children: [T(J("Note ", P("room.note")))] }] } }, base], variants: [{ title: "room-given-note-absent", data: { room: "r", rooms: [{ label: "D" }] } }] },
  { id: "C17.pinned-state", data: [OPT_TEXT("subtitle")], states: (base) => [base, { ...structuredClone(base), id: "loud", guard: { always: true }, template: { component: "card", children: [T(J("Loud ", P("subtitle")))] } }], variants: [{ title: "default-state", data: {} }, { title: "pinned-loud", data: {}, state: "loud" }] },
];
const scenarioTitle = (d: CompositionDefinition) => String(d.scenarios[0]!.title ?? d.scenarios[0]!.id);
const checksOf = async (b: Bench) => {
  const c = await checkVersion(b.g, def(b), b.store);
  return { pass: !!c.approval, rows: c.scenarios.map((x: Json) => ({ id: x.id, matches: x.matches, stage: x.stage ?? null, reason: x.reason ? String(x.reason) : null })) };
};

// ======================================== SF1 sections (new in this probe) ========================================
import { missingValueOf, optionalPlace } from "./data-fields";

const nodeAt = (d: CompositionDefinition, stateId: string, at: string): Json | null => {
  let n: any = (d.states.find((s) => s.id === stateId) as Json | undefined)?.template;
  for (const seg of at.split(".").slice(1)) {
    if (seg === "text" || seg === "props" || seg === "id") return n ?? null;
    n = n?.[seg];
  }
  return null;
};
const genuinelyAbsent = (data: Json, m: { field: string; item?: string; path: string }) =>
  m.item ? Array.isArray(data[m.field]) && (data[m.field] as Json[]).some((it) => absentAt(it, m.item!)) : absentAt(data, m.path);
const claimsOf = (d: CompositionDefinition, title: string) => (dataStanding(d).optional ?? []).filter((o) => o.missingIn.includes(title)).map((o) => `${o.path} @ ${o.where}`);
/** The preserved trial correction's rule (absence shortcut gated on any expand refusal), emulated for comparison only. */
const trialClaimsOf = (d: CompositionDefinition, v: { data: Json; state?: string }) => {
  const x = expandInstance(d, { data: v.data, ...(v.state ? { state: v.state } : {}), reference: { name: "" } });
  if (x.ok || x.stage !== "expand") return [];
  const uses = optionalValueUses(d).filter((u) => u.use !== "bare");
  const out = new Set<string>();
  const sel = selectState(d, v.data, v.state);
  if (sel.ok) for (const u of uses) if (u.state === sel.state.id && !u.item && absentAt(v.data, u.path)) out.add(`${u.path} @ ${optionalPlace(d, u)}`);
  const t = missingValueOf(d, v, x.reason);
  if (t) out.add(`${t.path} @ ${optionalPlace(d, t)}`);
  return [...out];
};

/** A claim exactly where the expander's own refusal traces to a use: nothing when drawn, nothing for an untraced refusal. */
function strict(d: CompositionDefinition, v: { title: string; data: Json; state?: string }) {
  const input = { data: v.data, ...(v.state ? { state: v.state } : {}) };
  const x = expandInstance(d, { ...input, reference: { name: "" } });
  const claims = claimsOf(d, v.title);
  const runtime = x.ok ? "drawn" : `${x.stage}: ${x.reason}`;
  if (x.ok) return { ok: claims.length === 0, kind: "drawn: no claim", runtime, claims };
  const traced = x.stage === "expand" ? missingValueOf(d, input, x.reason) : null;
  const said = x.stage === "expand" ? missingValueSaid(d, input, x.reason) : null;
  if (!traced) return { ok: claims.length === 0 && said === null, kind: "refused, untraced: no claim, generic words", runtime, claims };
  const sel = selectState(d, v.data, v.state);
  const at = MISSING_AT.exec(x.reason)![1]!;
  const el = sel.ok ? nodeAt(d, sel.state.id, at) : null;
  const expect = `${traced.path} @ ${optionalPlace(d, traced)}`;
  const elementOk = !!el && el.component === traced.component && (el.id ?? undefined) === (traced.id ?? undefined) && sel.ok && sel.state.id === traced.state;
  const absentOk = genuinelyAbsent(v.data, traced);
  const ok = claims.length === 1 && claims[0] === expect && elementOk && absentOk && !!said && said.checks.startsWith(`This example gives no value for ${said.name}`);
  return { ok, kind: "refused, traced: exactly that use", runtime, claims, traced: { state: traced.state, component: traced.component, id: traced.id ?? null, slot: traced.slot, path: traced.path, use: traced.use }, element: el ? { component: el.component, id: el.id ?? null } : null, absentOk, checks: said?.checks ?? null };
}
const MISSING_AT = /(template(?:\.[^\s:]+)+): a \$concat part evaluated to nothing/;
import { selectState } from "@dspack-studio/composer-core/compositions";

type UVariant = { title: string; data: Json; state?: string; expect?: "refused" };
interface UConstruct { id: string; data: Json[]; states?: (base: Json) => Json[]; children?: Json[]; variants: UVariant[] }
const EACH_SLOTS = (id = "slot-line") => ({ $each: "slots", as: "slot", children: [T(J(P("slot.label"), " at ", P("venue")), id)] });
const UCONSTRUCTS: UConstruct[] = [
  { id: "U1.unrelated-refusal-before-repeat", data: [OPT_TEXT("subtitle"), LIST("slots", [REQ_TEXT("label")]), OPT_TEXT("venue")], children: [T(J("Hi ", P("subtitle")), "intro"), EACH_SLOTS()],
    variants: [{ title: "empty-list-no-subtitle-no-venue", data: { slots: [] } }, { title: "item-no-subtitle-no-venue", data: { slots: [{ label: "a" }] } }, { title: "item-subtitle-no-venue", data: { subtitle: "s", slots: [{ label: "a" }] } }, { title: "empty-list-subtitle-no-venue", data: { subtitle: "s", slots: [] } }, { title: "all", data: { subtitle: "s", venue: "V", slots: [{ label: "a" }] } }] },
  { id: "U2.unrelated-refusal-after-repeat", data: [OPT_TEXT("subtitle"), LIST("slots", [REQ_TEXT("label")]), OPT_TEXT("venue")], children: [EACH_SLOTS(), T(J("Hi ", P("subtitle")), "intro")],
    variants: [{ title: "empty-list-no-subtitle-no-venue", data: { slots: [] } }, { title: "item-no-subtitle-no-venue", data: { slots: [{ label: "a" }] } }, { title: "item-venue-no-subtitle", data: { venue: "V", slots: [{ label: "a" }] } }] },
  { id: "U3.case-refusal-venue-unevaluated", data: [OPT_TEXT("promo"), LIST("slots", [REQ_TEXT("label")]), OPT_TEXT("venue")], children: [T(J("S: ", { $case: "promo", map: { a: "A" } }), "status"), EACH_SLOTS()],
    variants: [{ title: "empty-list", data: { slots: [] } }, { title: "item-no-venue", data: { slots: [{ label: "a" }] } }, { title: "promo-item-no-venue", data: { promo: "a", slots: [{ label: "a" }] } }] },
  { id: "U4.same-field-two-elements-first-in-branch", data: [OPT_TEXT("promo"), OPT_TEXT("venue")], children: [{ $if: "promo", children: [T(J("A ", P("venue")), "first")] }, T(J("B ", P("venue")), "second")],
    variants: [{ title: "no-promo", data: {} }, { title: "promo", data: { promo: "x" } }, { title: "venue", data: { venue: "V" } }] },
  { id: "U5.two-states-same-path-different-fields", data: [OPT_TEXT("promo"), OPT_TEXT("subtitle"), OPT_TEXT("note")],
    states: (base) => [{ ...structuredClone(base), id: "promo-state", guard: { present: "promo" }, template: { component: "card", children: [T(J("A ", P("subtitle")), "line")] } }, { ...base, template: { component: "card", children: [T(J("B ", P("note")), "line")] } }],
    variants: [{ title: "none", data: {} }, { title: "promo", data: { promo: "x" } }, { title: "promo-subtitle", data: { promo: "x", subtitle: "s" } }, { title: "pinned-base-with-promo", data: { promo: "x" }, state: "__BASE__" }] },
  { id: "U7.lone-number-zero", data: [OPT_NUM("seats")], children: [T(J(P("seats")), "seats")], variants: [{ title: "zero", data: { seats: 0 } }, { title: "absent", data: {} }, { title: "seven", data: { seats: 7 } }] },
  { id: "U8.item-second-item-lacks", data: [LIST("rooms", [REQ_TEXT("label"), OPT_TEXT("note")]), OPT_TEXT("venue")], children: [{ $each: "rooms", as: "room", children: [T(J(P("room.label"), ": ", P("room.note")), "room-line")] }, T(J("At ", P("venue")), "venue-line")],
    variants: [{ title: "first-noted-second-not", data: { rooms: [{ label: "D", note: "q" }, { label: "S" }], venue: "V" } }, { title: "all-noted-no-venue", data: { rooms: [{ label: "D", note: "q" }] } }, { title: "none-noted-no-venue", data: { rooms: [{ label: "D" }] } }, { title: "empty-no-venue", data: { rooms: [] } }] },
  { id: "U9.meant-to-be-refused-is-not-read", data: [LIST("slots", [REQ_TEXT("label")]), OPT_TEXT("venue")], children: [EACH_SLOTS()],
    variants: [{ title: "refused-on-purpose", data: { slots: [{ label: "a" }] }, expect: "refused" }, { title: "drawn", data: { slots: [] } }] },
];

describe("SF1: a strict sweep, a claim only where the expander's refusal traces to that use", () => {
  it("C1-C17 (preserved) and U1-U9 (new): drawn means no claim; a traced refusal claims exactly its use; an untraced refusal claims nothing", async () => {
    for (const k of [...CONSTRUCTS, ...UCONSTRUCTS] as UConstruct[]) {
      const b = await convert("astryx", fixture("astryx", PLAIN));
      const baseId = def(b).states[0]!.id;
      const setup = await edit(b, (d) => {
        d.data.push(...(k.data as never[]));
        const base = d.states[0]! as unknown as Json;
        if (k.states) d.states = k.states(base) as never;
        else (d.states[0]!.template as Json).children = k.children as never;
        d.scenarios = k.variants.map((v, i) => ({ id: `v${i}`, title: v.title, data: v.data, ...(v.state ? { state: v.state === "__BASE__" ? baseId : v.state } : {}), expect: v.expect ?? "ok", ...(v.expect === "refused" ? { refusedBy: "expand" } : {}) })) as never;
      });
      if (setup) { rec(`${k.id}.setup`, false, setup); continue; }
      const d = def(b);
      for (const v of k.variants) {
        const vv = { ...v, ...(v.state ? { state: v.state === "__BASE__" ? baseId : v.state } : {}) };
        const id = `${k.id}.${v.title}`;
        if (v.expect === "refused") {
          const x = expandInstance(d, { data: vv.data, reference: { name: "" } });
          rec(`${id}.meant-refused-not-read`, !x.ok && claimsOf(d, v.title).length === 0, { runtime: x.ok ? "drawn" : `${x.stage}: ${x.reason}`, claims: claimsOf(d, v.title) });
          continue;
        }
        const r = strict(d, vv);
        rec(`${id}`, r.ok, r);
        if (k.id.startsWith("U")) {
          const trial = trialClaimsOf(d, vv);
          if (JSON.stringify([...trial].sort()) !== JSON.stringify([...r.claims].sort())) rec(`${id}.trial-correction-would-differ`, "obs", { candidate: r.claims, trial });
        }
      }
    }
  }, 300000);

  it("a dangling join (no declared field; set on a copy, as the guard refuses to introduce one) and an id join: refused, no claim", async () => {
    const b = await convert("astryx", fixture("astryx", PLAIN));
    const d = structuredClone(def(b));
    (d.states[0]!.template as Json).children = [T(J("G ", P("ghost")), "g")];
    d.scenarios = [{ id: "v0", title: "v0", data: {}, expect: "ok" }] as never;
    const x = expandInstance(d, { data: {}, reference: { name: "" } });
    const said = !x.ok && x.stage === "expand" ? missingValueSaid(d, { data: {} }, x.reason) : null;
    rec("U6.dangling-join", !x.ok && said === null && (dataStanding(d).optional ?? []).every((o) => o.missingIn.length === 0), { runtime: x.ok ? "drawn" : `${x.stage}: ${x.reason}`, said, uses: optionalValueUses(d).length });
  }, 60000);
});

const aliasOf = (d: CompositionDefinition, list: string): string | null => {
  let found: string | null = null;
  const walk = (n: unknown) => {
    if (found || !n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    const o = n as Json;
    if (o.$each === list && typeof o.as === "string") found = o.as;
    Object.values(o).forEach(walk);
  };
  d.states.forEach((s) => walk(s.template));
  return found;
};
const setExampleData = (b: Bench, data: Json, i = 0) => edit(b, (d) => void (d.scenarios[i]!.data = data));

describe("SF1 through the editor: list repeat, optional venue, both design systems, both A2UI versions", () => {
  for (const s of ["astryx", "shadcn"] as Sys[])
    for (const v of ["0.9.1", "1.0"] as Ver[])
      it(`${s} ${v}`, async () => {
        const tag = `E.${s}.${v}`;
        const b = await convert(s, packaged(s, s === "astryx" ? "ex.signup-basic" : "ex.support-ticket-queue"), v);
        const st = def(b).states[0]!.id;
        const e1 = await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Tuesday 10:00" }]));
        const e2 = await edit(b, (d) => declareDataField(d, { name: "venue", kind: "text", required: false }));
        if (e1 || e2) return rec(`${tag}.setup`, false, { e1, e2 });
        const target = settable(b).find((n) => repeatElement(structuredClone(def(b)), st, n.key, "slots").ok);
        if (!target) return rec(`${tag}.setup`, false, "no repeatable settable text");
        const beforeRepeat = target.text ?? null;
        const er = await edit(b, (d) => repeatElement(d, st, target.key, "slots"), true);
        const alias = aliasOf(def(b), "slots");
        const after = nodes(def(b)).find((n) => n.kind === "element" && n.key === target.key) ?? nodes(def(b)).find((n) => n.kind === "element" && n.text === beforeRepeat);
        if (er || !alias || !after) return rec(`${tag}.setup`, false, { er, alias, after: !!after });
        const parts = fromParts([{ kind: "field", path: `${alias}.label` }, { kind: "text", value: " at " }, { kind: "field", path: "venue" }]);
        const note = optionalNote(def(b), st, after.key, "text", parts);
        const eb = await setContent(b, after.key, "text", parts);
        rec(`${tag}.bind`, eb === null && !!note && note.includes("“Venue” is optional") && note.endsWith("An example or a use that draws this text without a value cannot be shown."), { element: { key: after.key, was: beforeRepeat }, alias, note, eb });
        const ex = scenarioTitle(def(b));
        const venueClaim = (n: ReturnType<typeof needs>) => (n?.approval ?? []).filter((l) => l.includes("no value for “Venue”"));
        const guidance = (n: ReturnType<typeof needs>) => (n?.authoring ?? []).filter((l) => l.startsWith("“Venue” is optional") && l.includes("A use that draws that text without a value is refused."));

        // Step A: one item, no venue.
        let r = await draw(b); let c = await checksOf(b); let n = needs(b);
        let said = !r.ok && r.stage === "expand" ? missingValueSaid(def(b), { data: def(b).scenarios[0]!.data as Json }, r.reason) : null;
        rec(`${tag}.A.item-no-venue`, !r.ok && r.stage === "expand" && !c.pass && venueClaim(n).length === 1 && venueClaim(n)[0]!.startsWith(`The example “${ex}” gives no value for “Venue”, so it cannot be drawn.`) && !!said && said.name === "“Venue”" && guidance(n).length === 0,
          { drawn: r.ok ? "drawn" : `${r.stage}: ${r.reason}`, checks: c.pass, approval: n?.approval, canvas: said?.why, checksWords: said?.checks });
        // Step B: no items, no venue.
        await setExampleData(b, { slots: [] });
        r = await draw(b); c = await checksOf(b); n = needs(b);
        rec(`${tag}.B.empty-no-venue`, r.ok && !r.text.includes(" at ") && c.pass && venueClaim(n).length === 0 && guidance(n).length === 1 && ![...(n?.approval ?? []), ...(n?.authoring ?? [])].some((l) => l.includes("gives no value for “Venue”")),
          { drawn: r.ok, checks: c.pass, approval: n?.approval, guidance: guidance(n) });
        // Step C: an item again.
        await setExampleData(b, { slots: [{ label: "Friday 09:30" }] });
        r = await draw(b); c = await checksOf(b); n = needs(b);
        rec(`${tag}.C.item-again`, !r.ok && r.stage === "expand" && !c.pass && venueClaim(n).length === 1, { drawn: r.ok ? "drawn" : `${r.stage}: ${r.reason}`, checks: c.pass, approval: n?.approval });
        // Two examples: only the one that is refused is named.
        await edit(b, (d) => void d.scenarios.push({ id: "probe-empty", title: "No slots", data: { slots: [] }, expect: "ok" } as never));
        n = needs(b);
        rec(`${tag}.C2.two-examples`, venueClaim(n).length === 1 && venueClaim(n)[0]!.includes(`“${ex}”`) && !venueClaim(n)[0]!.includes("“No slots”"), { approval: n?.approval });
        await edit(b, (d) => void (d.scenarios = d.scenarios.filter((x) => x.id !== "probe-empty")));
        // Step D: venue supplied.
        await setExampleData(b, { slots: [{ label: "Friday 09:30" }], venue: "Room 2" });
        r = await draw(b); c = await checksOf(b); n = needs(b);
        rec(`${tag}.D.venue`, r.ok && r.text.includes("Friday 09:30 at Room 2") && c.pass && venueClaim(n).length === 0 && guidance(n).length === 1, { drawn: r.ok, checks: c.pass, approval: n?.approval, guidance: guidance(n).length });
        // Approval at the guidance-only state (B data): the existing path, no new gate; the approved definition is the draft.
        await setExampleData(b, { slots: [] });
        const draftJson = structuredClone(def(b)) as Json;
        const check = await checkVersion(b.g, def(b), b.store);
        const ap = await approveVersion(b.loaded, b.g, b.id, b.version, check, b.store);
        if (!ap.ok) return rec(`${tag}.approve`, false, ap);
        b.loaded = ap.loaded;
        const approved = structuredClone(def(b)) as Json;
        const { status: s1, ...restDraft } = draftJson; const { status: s2, ...restApproved } = approved;
        const sameButStatus = JSON.stringify(restDraft) === JSON.stringify(restApproved);
        const editApproved = await editDraft(b.loaded, b.id, b.version, (d) => void (d.name = "changed"), b.store);
        rec(`${tag}.E.approve-guidance-only`, guidance(needs(b)).length >= 0 && sameButStatus && s1 === "draft" && s2 === "approved" && !editApproved.ok, { sameButStatus, statuses: [s1, s2], editApproved: editApproved.ok ? "EDITED (unexpected)" : editApproved.reason });
        const host = await hostFor(b.g, check);
        const shownEmpty = await host.show(b.id, { data: { slots: [] } });
        const refusedItem = await host.show(b.id, { data: { slots: [{ label: "x" }] } });
        const shownBoth = await host.show(b.id, { data: { slots: [{ label: "x" }], venue: "Hall" } });
        const desc = JSON.stringify(describeComposition(def(b), "probe", await pinsFor(b.g, def(b)), { examples: true }));
        rec(`${tag}.E.host-and-description`, shownEmpty.ok && !refusedItem.ok && refusedItem.refusal.stage === "expand" && shownBoth.ok && JSON.stringify(shownBoth.instance.messages).includes("x at Hall") && desc.includes('"venue","type":"string","required":false'),
          { empty: shownEmpty.ok, item: refusedItem.ok ? "SHOWN (unexpected)" : refusedItem.refusal.stage, both: shownBoth.ok, venue: desc.match(/"venue"[^}]*}/)?.[0] });
      }, 120000);
});
