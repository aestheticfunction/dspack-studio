/**
 * A4 CORRECTIONS REVIEW PROBE 1 (independent reviewer; not part of the candidate).
 * S2 (optional values a text needs), O1 (item names), S1 (repeat refusal words), O3 (stopping a repeat after reload).
 * Every edit is the Library's: dry run on a copy, then one editDraft (guard, editComposition, loader). Drawing is the
 * governed pipeline (instantiate); checks are checkVersion; the report is conversionNeeds. PASS / FAIL / OBS lines.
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
afterAll(() => writeFileSync(process.env.PROBE_OUT ?? "/tmp/claude-0/s/411229861748/scratchpad/corr-probe-1.txt", OUT.join("\n") + "\n"));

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

describe("S2: the analysis against the runtime, construct by construct", () => {
  it("every construct, every variant: claims (report), canvas/Checks trace, runtime", async () => {
    for (const k of CONSTRUCTS) {
      const b = await convert("astryx", fixture("astryx", PLAIN));
      const setup = await edit(b, (d) => {
        d.data.push(...(k.data as never[]));
        const base = d.states[0]! as unknown as Json;
        if (k.states) d.states = k.states(base) as never;
        else (d.states[0]!.template as Json).children = k.children as never;
        d.scenarios = k.variants.map((v, i) => ({ id: `v${i}`, title: v.title, data: v.data, ...(v.state ? { state: v.state } : {}), expect: "ok" })) as never;
      });
      if (setup) { rec(`${k.id}.setup`, false, setup); continue; }
      const d = def(b);
      const uses = optionalValueUses(d).map((u) => `${u.state}:${u.key}:${u.slot}:${u.path}:${u.use}`);
      const standing = dataStanding(d).optional ?? [];
      rec(`${k.id}.uses`, "obs", uses);
      for (const v of k.variants) {
        const x = expandInstance(d, { data: v.data, ...(v.state ? { state: v.state } : {}), reference: { name: "" } });
        const claims = standing.filter((o) => o.missingIn.includes(v.title)).map((o) => o.path);
        const missingFailure = !x.ok && x.stage === "expand" && MISSING.test(x.reason);
        const said = !x.ok && x.stage === "expand" ? missingValueSaid(d, { data: v.data, ...(v.state ? { state: v.state } : {}) }, x.reason) : null;
        const id = `${k.id}.${v.title}`;
        const runtime = x.ok ? "drawn" : `${x.stage}: ${x.reason}`;
        if (x.ok && claims.length > 0) rec(`${id}.false-claim`, false, { runtime, claims });
        else if (missingFailure && claims.length === 0) rec(`${id}.unclaimed-failure`, "obs", { runtime, said: said?.why ?? null });
        else rec(`${id}.claims-agree`, true, { runtime, claims });
        if (missingFailure) {
          const failingPath = x.ok ? "" : x.reason.split(":")[0]!;
          // The trace must name a field the example actually lacks (or say nothing specific).
          const traced = said ? said.why : null;
          const lacking = said ? standing.some((o) => said.why.startsWith(`“`) && absentAt(v.data, o.path)) : null;
          rec(`${id}.trace`, said === null ? "obs" : lacking === true, { at: failingPath, said: traced, checks: said?.checks ?? null });
        }
      }
    }
  }, 300000);

  it("the Sample: no optional-value use, no claim, and every example's outcome unchanged", async () => {
    for (const s of ["sample"] as const) {
      const loaded = await loadLibrary(memory(), { world: "sample", binding: bindingFor(SAMPLE_CONTEXT) });
      const all = loaded.library.entries.flatMap((e: Json) => e.versions as CompositionDefinition[]);
      let examples = 0;
      for (const c of all) {
        const uses = optionalValueUses(c);
        const claims = (dataStanding(c).optional ?? []).filter((o) => o.missingIn.length > 0);
        for (const sc of c.scenarios) {
          examples++;
          const x = expandInstance(c, { data: (sc.data ?? {}) as Json, ...(sc.state ? { state: sc.state } : {}), reference: { name: "" } });
          if (!x.ok && x.stage === "expand" && MISSING.test(x.reason)) rec(`S2.sample.${s}.${c.id}@${c.version}.${sc.id}`, "obs", x.reason);
        }
        if (uses.length > 0 || claims.length > 0) rec(`S2.sample.${s}.${c.id}@${c.version}`, false, { uses, claims });
      }
      rec(`S2.sample.${s}`, true, `${all.length} compositions, ${examples} examples: no optional-value use or claim`);
    }
  }, 120000);
});

const scenarioTitle = (d: CompositionDefinition) => String(d.scenarios[0]!.title ?? d.scenarios[0]!.id);
const checksOf = async (b: Bench) => {
  const c = await checkVersion(b.g, def(b), b.store);
  return { pass: !!c.approval, rows: c.scenarios.map((x: Json) => ({ id: x.id, matches: x.matches, stage: x.stage ?? null, reason: x.reason ? String(x.reason) : null })) };
};

describe("S2 through the editor, both design systems, both A2UI versions", () => {
  for (const s of ["astryx", "shadcn"] as Sys[])
    for (const v of ["0.9.1", "1.0"] as Ver[])
      it(`${s} ${v}`, async () => {
        const tag = `E.${s}.${v}`;
        const b = await convert(s, packaged(s, s === "astryx" ? "ex.signup-basic" : "ex.support-ticket-queue"), v);
        const [n1, n2] = settable(b);
        if (!n1 || !n2) return rec(`${tag}.setup`, false, "fewer than two settable texts");
        const st = def(b).states[0]!.id;
        await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text", required: false }));
        await edit(b, (d) => declareDataField(d, { name: "seats", kind: "number", required: false, minimum: 0, maximum: 100 }));
        const ex = scenarioTitle(def(b));
        // Before Apply: the note the content editor shows for these parts.
        const joined = fromParts([{ kind: "text", value: "Welcome " }, { kind: "field", path: "subtitle" }]);
        const noteJoined = optionalNote(def(b), st, n1.key, "text", joined);
        rec(`${tag}.note-before-apply-joined`, !!noteJoined && noteJoined.startsWith("“Subtitle” is optional, but this text joins it with other text, so it needs a value to be drawn"), noteJoined);
        const num = numericPaths(textFields(fieldsInScope(def(b), n2)));
        const lone = fromParts([{ kind: "field", path: "seats" }], num);
        const noteLone = optionalNote(def(b), st, n2.key, "text", lone);
        rec(`${tag}.note-before-apply-number`, !!noteLone && noteLone.includes("shows it as a number"), { stored: lone, noteLone });
        const bare = fromParts([{ kind: "field", path: "subtitle" }]);
        rec(`${tag}.note-before-apply-bare`, "obs", optionalNote(def(b), st, n2.key, "text", bare));
        const fb = fromParts([{ kind: "text", value: "Welcome " }, { kind: "field", path: "subtitle", fallback: "back" }]);
        rec(`${tag}.note-fallback-none`, optionalNote(def(b), st, n1.key, "text", fb) === null, fb);
        const beforeBind = JSON.stringify(def(b));
        // Apply: joined, absent in the example.
        const p1 = await setContent(b, n1.key, "text", joined);
        const r1 = await draw(b);
        const c1 = await checksOf(b);
        const reason = r1.ok ? "" : r1.reason;
        const said = !r1.ok && r1.stage === "expand" ? missingValueSaid(def(b), { data: def(b).scenarios[0]!.data as Json }, reason) : null;
        rec(`${tag}.joined-absent`, p1 === null && !r1.ok && r1.stage === "expand" && !c1.pass && !!said && said.why.startsWith("“Subtitle” is optional"), { drawn: r1.ok ? "drawn" : `${r1.stage}: ${reason}`, checks: c1, canvas: said?.why, checksWords: said?.checks });
        const n = needs(b);
        const approvalLine = n?.approval.find((l) => l.includes("no value for “Subtitle”"));
        rec(`${tag}.report-joined-absent`, !!approvalLine && approvalLine.includes(`“${ex}”`), { approval: n?.approval, coverage: n?.coverage });
        // Words that would promise what does not exist.
        const all = [noteJoined, said?.checks, said?.why, ...(n?.approval ?? []), ...(n?.authoring ?? [])].join(" ");
        rec(`${tag}.no-required-or-fallback-promise`, !/make (it|the field) required|add a fallback|Always supplied|default value/i.test(all), "searched note, canvas, checks and report words");
        // Supply a value: drawn, checks pass, the approval line goes; an authoring line stays.
        await edit(b, (d) => void (d.scenarios[0]!.data = { ...(d.scenarios[0]!.data as Json), subtitle: "Ada" }));
        const r2 = await draw(b);
        const c2 = await checksOf(b);
        const n2s = needs(b);
        rec(`${tag}.joined-given`, r2.ok && r2.text.includes("Welcome Ada") && c2.pass && !n2s?.approval.some((l) => l.includes("“Subtitle”")) && !!n2s?.authoring.some((l) => l.includes("“Subtitle” is optional") && l.includes("A use that draws that text without a value is refused")), { approval: n2s?.approval, authoring: n2s?.authoring.filter((l) => l.includes("Subtitle")) });
        // Lone optional number, absent, then zero.
        const p3 = await setContent(b, n2.key, "text", lone);
        const r3 = await draw(b);
        const said3 = !r3.ok && r3.stage === "expand" ? missingValueSaid(def(b), { data: def(b).scenarios[0]!.data as Json }, r3.reason) : null;
        rec(`${tag}.number-absent`, p3 === null && !r3.ok && !!said3 && said3.why.includes("“Seats” is optional") && said3.why.includes("shows it as a number"), { drawn: r3.ok ? "drawn" : r3.reason, canvas: said3?.why });
        await edit(b, (d) => void (d.scenarios[0]!.data = { ...(d.scenarios[0]!.data as Json), seats: 0 }));
        const r4 = await draw(b);
        const c4 = await checksOf(b);
        const n4 = needs(b);
        rec(`${tag}.number-zero`, r4.ok && componentsOf(r4.messages).some((x) => JSON.stringify(x).includes('"0"')) && c4.pass && !n4?.approval.some((l) => l.includes("“Seats”")), { checks: c4.pass, approval: n4?.approval });
        // Bare optional text, absent: no list line; the design system decides.
        await edit(b, (d) => { const x = { ...(d.scenarios[0]!.data as Json) }; delete x.subtitle; d.scenarios[0]!.data = x; });
        await setContent(b, n1.key, "text", bare);
        const r5 = await draw(b);
        const n5 = needs(b);
        rec(`${tag}.bare-absent`, "obs", { drawn: r5.ok ? "drawn" : `${r5.stage}: ${r5.reason}`, listLines: [...(n5?.approval ?? []), ...(n5?.authoring ?? [])].filter((l) => l.includes("Subtitle")) });
        // Fallback: nothing said anywhere.
        await setContent(b, n1.key, "text", fb);
        const r6 = await draw(b);
        const n6 = needs(b);
        rec(`${tag}.fallback-silent`, r6.ok && ![...(n6?.approval ?? []), ...(n6?.authoring ?? [])].some((l) => l.includes("“Subtitle” is optional")), { drawn: r6.ok, lines: [...(n6?.approval ?? []), ...(n6?.authoring ?? [])].filter((l) => l.includes("Subtitle")) });
        // Runtime and description semantics unchanged: still optional, not defaulted, host refuses without the value.
        await setContent(b, n1.key, "text", joined);
        const desc = describeComposition(def(b), "probe", await pinsFor(b.g, def(b)), { examples: true }) as Json;
        const sub = JSON.stringify(desc).match(/"subtitle"[^}]*}/)?.[0] ?? JSON.stringify(desc.data ?? desc).slice(0, 300);
        rec(`${tag}.description-unchanged`, "obs", sub);
        const spec = def(b).data.find((x) => x.name === "subtitle") as Json;
        rec(`${tag}.spec-not-required-no-default`, spec.required !== true && !("default" in spec), spec);
        rec(`${tag}.other-texts-untouched`, "obs", { changedBytesBeforeVsNow: beforeBind.length - JSON.stringify(def(b)).length });
      }, 180000);
});

describe("C2 through the editor: a top-level optional field joined inside a repeat, an example with no items", () => {
  it("astryx 0.9.1", async () => {
    const root = { component: "card", children: [T("Available slots", "heading"), { component: "card", id: "slot-a", children: [T("Monday"), T("Main hall")] }] };
    const b = await convert("astryx", fixture("astryx", root));
    const st = def(b).states[0]!.id;
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon" }]));
    await edit(b, (d) => repeatElement(d, st, find(def(b), (n) => n.id === "slot-a").key, "slots"), true);
    const as = find(def(b), (n) => n.id === "slot-a").within[0]!.as;
    await setContent(b, find(def(b), (n) => n.text === "Monday").key, "text", fromParts([{ kind: "field", path: `${as}.label` }]));
    await edit(b, (d) => declareDataField(d, { name: "venue", kind: "text", required: false }));
    const hall = find(def(b), (n) => n.text === "Main hall");
    const bind = await setContent(b, hall.key, "text", fromParts([{ kind: "text", value: "At " }, { kind: "field", path: "venue" }]));
    const withItems = { r: await draw(b), c: await checksOf(b), n: needs(b) };
    rec("C2e.items-no-venue", bind === null && !withItems.r.ok && !withItems.c.pass && !!withItems.n?.approval.some((l) => l.includes("no value for “Venue”")), { drawn: withItems.r.ok ? "drawn" : withItems.r.reason, approval: withItems.n?.approval });
    await edit(b, (d) => void (d.scenarios[0]!.data = { ...(d.scenarios[0]!.data as Json), slots: [] }));
    const empty = { r: await draw(b), c: await checksOf(b), n: needs(b) };
    const line = empty.n?.approval.find((l) => l.includes("no value for “Venue”"));
    rec("C2e.no-items-no-venue", empty.r.ok && empty.c.pass && !line, { drawn: empty.r.ok ? "drawn" : empty.r.reason, checksPass: empty.c.pass, approvalLine: line ?? null, coverage: empty.n?.coverage });
  }, 120000);
});

const ROWS = { component: "card", children: [
  T("Available slots", "heading"),
  { component: "card", id: "slot-a", children: [T("Monday"), { component: "badge", props: { label: "3" } }] },
  { component: "card", id: "slot-b", children: [T("Tuesday")] },
  T("Loose text"),
] };

describe("O1 through the editor", () => {
  it("slot and slotItems: distinct item names; the move is refused and nothing is written", async () => {
    const c = await convert("astryx", fixture("astryx", ROWS));
    const cs = def(c).states[0]!.id;
    await edit(c, (d) => declareDataField(d, { name: "slot", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "from-slot" }]));
    await edit(c, (d) => declareDataField(d, { name: "slotItems", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "from-slotItems" }]));
    const beforeRepeat = JSON.stringify({ data: def(c).data, inputs: def(c).inputs, actions: def(c).actions, scenarios: def(c).scenarios });
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-a").key, "slot"), true);
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-b").key, "slotItems"), true);
    const asA = find(def(c), (n) => n.id === "slot-a").within[0]!.as;
    const asB = find(def(c), (n) => n.id === "slot-b").within[0]!.as;
    rec("O1e.aliases", asA === "slotItem" && asB === "slotItemsItem", { asA, asB });
    rec("O1e.repeat-touches-nothing-else", JSON.stringify({ data: def(c).data, inputs: def(c).inputs, actions: def(c).actions, scenarios: def(c).scenarios }) === beforeRepeat, "data, inputs, actions, examples byte-identical across both repeats");
    await setContent(c, find(def(c), (n) => n.text === "Monday").key, "text", fromParts([{ kind: "field", path: `${asA}.label` }]));
    const mon = find(def(c), (n) => JSON.stringify(n.text ?? "").includes(`${asA}.label`));
    const before = JSON.stringify(def(c));
    const storeBefore = JSON.stringify([...c.base.data.entries()]);
    const mv = await edit(c, (d) => moveNode(d, cs, mon.key, { key: find(def(c), (n) => n.id === "slot-b").key, position: "inside" }));
    rec("O1e.move-refused", !!mv && JSON.stringify(def(c)) === before && JSON.stringify([...c.base.data.entries()]) === storeBefore, { refusal: mv });
    // The same move, run straight through editDraft (no dry run): the guard itself refuses.
    const direct = await editDraft(c.loaded, c.id, c.version, (d) => void moveNode(d, cs, mon.key, { key: find(def(c), (n) => n.id === "slot-b").key, position: "inside" }), c.store);
    rec("O1e.editDraft-guard-refuses", !direct.ok && JSON.stringify([...c.base.data.entries()]) === storeBefore, direct.ok ? "accepted" : direct.reason);
  }, 120000);

  it("two repeats of the same list, an inherited collision, $map names, determinism", async () => {
    const c = await convert("astryx", fixture("astryx", ROWS));
    const cs = def(c).states[0]!.id;
    await edit(c, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "a" }]));
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-a").key, "slots"));
    await edit(c, (d) => repeatElement(d, cs, find(def(c), (n) => n.id === "slot-b").key, "slots"));
    const a = find(def(c), (n) => n.id === "slot-a").within[0]!.as;
    const bb = find(def(c), (n) => n.id === "slot-b").within[0]!.as;
    await setContent(c, find(def(c), (n) => n.text === "Monday").key, "text", fromParts([{ kind: "field", path: `${a}.label` }]));
    const mon = find(def(c), (n) => JSON.stringify(n.text ?? "").includes(`${a}.label`));
    const mv = await edit(c, (d) => moveNode(d, cs, mon.key, { key: find(def(c), (n) => n.id === "slot-b").key, position: "inside" }));
    rec("O1e.same-list-two-repeats", "obs", { a, b: bb, moveBetween: mv ?? "moved" });

    // Inherited collision, planted as a draft from storage would hold it: two lists, one item name.
    const h = await convert("astryx", fixture("astryx", ROWS));
    const hs = def(h).states[0]!.id;
    const planted = await edit(h, (d) => {
      d.data.push(LIST("rooms", [REQ_TEXT("label")]) as never, LIST("suites", [REQ_TEXT("label")]) as never);
      d.scenarios.forEach((s) => (s.data = { ...(s.data as Json), rooms: [{ label: "room-1" }], suites: [{ label: "suite-1" }] }));
      const kids = (d.states[0]!.template as Json).children as Json[];
      kids[1] = { $each: "rooms", as: "room", children: [{ component: "card", id: "slot-a", children: [T(P("room.label")), { component: "badge", props: { label: "3" } }] }] };
      kids[2] = { $each: "suites", as: "room", children: [{ component: "card", id: "slot-b", children: [T("Tuesday")] }] };
    });
    const inheritedBefore = JSON.stringify((def(h).states[0]!.template as Json).children.slice(1, 3));
    await edit(h, (d) => declareDataField(d, { name: "venues", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "v" }]));
    const newRepeat = await edit(h, (d) => repeatElement(d, hs, find(def(h), (n) => n.text === "Loose text").key, "venues"));
    const inheritedAfter = JSON.stringify((def(h).states[0]!.template as Json).children.filter((x: Json) => x.$each === "rooms" || x.$each === "suites"));
    rec("O1e.inherited-not-renamed", planted === null && newRepeat === null && inheritedAfter === inheritedBefore, { planted, newRepeat, alias: find(def(h), (n) => n.text === "Loose text").within[0]?.as });
    const roomText = find(def(h), (n) => JSON.stringify(n.text ?? "").includes("room.label"));
    const mv2 = await edit(h, (d) => moveNode(d, hs, roomText.key, { key: find(def(h), (n) => n.id === "slot-b").key, position: "inside" }));
    const r = await draw(h);
    rec("O1e.inherited-collision-still-retargets (acknowledged)", "obs", { move: mv2 ?? "moved", unresolved: unresolvedReferences(def(h)).length, drawsSuite: r.ok && r.text.includes("suite-1") });

    // $map names: taken for new repeats, and a new field may not take one; the loader still accepts such a name.
    const m = await convert("astryx", fixture("astryx", ROWS));
    const ms = def(m).states[0]!.id;
    const mapPlant = await edit(m, (d) => {
      d.data.push(LIST("plans", [REQ_TEXT("label")]) as never);
      d.scenarios.forEach((s) => (s.data = { ...(s.data as Json), plans: [{ label: "p" }] }));
      ((d.states[0]!.template as Json).children as Json[]).push({ component: "metadata-list", props: { items: { $map: "plans", as: "plan", value: { label: P("plan.label"), value: "x" } } } });
    });
    const named = dataFieldNameProblem(def(m), "plan");
    const declared = await edit(m, (d) => declareDataField(d, { name: "plan", kind: "text", required: false }));
    const loaderAccepts = await edit(m, (d) => void d.data.push(OPT_TEXT("plan") as never));
    rec("O1e.map-alias-name-refused-editor-only", mapPlant === null && !!named && !!declared && loaderAccepts === null, { named, declared, loaderAcceptsPlanted: loaderAccepts ?? "accepted" });
    const m2 = await convert("astryx", fixture("astryx", ROWS));
    await edit(m2, (d) => {
      d.data.push(LIST("plans", [REQ_TEXT("label")]) as never);
      d.scenarios.forEach((s) => (s.data = { ...(s.data as Json), plans: [{ label: "p" }] }));
      ((d.states[0]!.template as Json).children as Json[]).push({ component: "metadata-list", props: { items: { $map: "plans", as: "plan", value: { label: P("plan.label"), value: "x" } } } });
    });
    await edit(m2, (d) => declareDataField(d, { name: "plan", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "q" }]));
    rec("O1e.repeat-avoids-map-alias", "obs", { itemNameFor_plans: itemNameFor(def(m2), "plans"), itemNameFor_plan: itemNameFor(def(m2), "plan"), deterministic: itemNameFor(def(m2), "plans") === itemNameFor(structuredClone(def(m2)), "plans") });
    rec("O1e.map-plant-setup", mapPlant === null, mapPlant ?? "ok");
    void ms;
  }, 180000);
});

const SCHED = { component: "card", children: [
  T("Pick a slot"),
  { component: "list", id: "slots-list", children: [
    { component: "card", id: "slot-1", children: [T("Monday 9:00"), { component: "button", id: "book-1", props: { label: "Book", variant: "primary" } }] },
    { component: "card", id: "slot-2", children: [T("Tuesday 9:00"), { component: "alert-dialog", id: "cancel-2", props: { title: "Cancel this booking?", description: "It cannot be undone.", actionLabel: "Cancel booking", cancelLabel: "Keep it", actionVariant: "destructive" } }] },
  ] },
] };

describe("S1 through the editor", () => {
  it("button and confirmation dialog, element and container; nothing written", async () => {
    const b = await convert("astryx", fixture("astryx", SCHED));
    const st = def(b).states[0]!.id;
    rec("S1e.converted-actions", "obs", def(b).actions.map((a) => `${a.name}@${a.node}`));
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon" }]));
    const storeBefore = JSON.stringify([...b.base.data.entries()]);
    const before = JSON.stringify(def(b));
    const tries: Record<string, string | null> = {};
    for (const key of ["#slot-1", "#book-1", "#slot-2", "#cancel-2"]) tries[key] = await edit(b, (d) => repeatElement(d, st, key, "slots"));
    const unchanged = JSON.stringify(def(b)) === before && JSON.stringify([...b.base.data.entries()]) === storeBefore;
    rec("S1e.refusals", unchanged && Object.values(tries).every((r) => !!r && /not supported here yet/.test(r) && !/declaration first|declare the action again|remove that action/.test(r)), tries);
    // The same for shadcn/ui, whose buttons carry their words as text.
    const s = await convert("shadcn", packaged("shadcn", "ex.support-ticket-queue"));
    rec("S1e.shadcn-actions", "obs", def(s).actions.map((a) => `${a.name}@${a.node}`));
    const act = def(s).actions[0];
    if (act) {
      await edit(s, (d) => declareDataField(d, { name: "rows", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "r" }]));
      const btn = find(def(s), (n) => n.id === act.node);
      rec("S1e.shadcn-element", "obs", { node: btn.component, text: btn.text, refusal: await edit(s, (d) => repeatElement(d, def(s).states[0]!.id, btn.key, "rows")) });
    }
  }, 120000);
});

describe("O3 through the editor, after a reload (no history)", () => {
  it("repeat, reload, refused early move, fixed text, move out, move up, remove the empty repeat, remove the list", async () => {
    const b = await convert("astryx", fixture("astryx", ROWS));
    const st = def(b).states[0]!.id;
    const original = JSON.stringify(def(b).states[0]!.template);
    await edit(b, (d) => declareDataField(d, { name: "slots", kind: "list", items: [{ name: "time", kind: "text" }] }, [{ time: "Tue 10" }]));
    await edit(b, (d) => repeatElement(d, st, find(def(b), (n) => n.id === "slot-a").key, "slots"), true);
    const as = find(def(b), (n) => n.id === "slot-a").within[0]!.as;
    await setContent(b, find(def(b), (n) => n.text === "Monday").key, "text", fromParts([{ kind: "field", path: `${as}.time` }]));
    // Reload: a fresh library from the same storage, and no history.
    const reloaded = await loadLibrary(b.store, { world: "sample", binding: bindingFor(ctx("astryx")) });
    b.loaded = reloaded;
    b.history = emptyHistory();
    rec("O3e.undo-after-reload", plan(b.history, def(b), "undo").ok === false, "nothing to undo");
    const removeList = removeDataField(structuredClone(def(b)), "slots");
    rec("O3e.list-removal-refused-with-words", !removeList.ok && (removalRefusal(def(b), "slots") ?? "").includes(STOP_REPEATING), removalRefusal(def(b), "slots"));
    rec("O3e.inspector-words", "obs", stopRepeatingIn(as.toLowerCase()));
    const row = () => find(def(b), (n) => n.id === "slot-a");
    const outer = () => find(def(b), (n) => n.key === nodes(def(b))[0]!.key);
    const early = await edit(b, (d) => moveNode(d, st, row().key, { key: outer().key, position: "inside" }));
    rec("O3e.early-move-refused", !!early, early);
    await setContent(b, find(def(b), (n) => JSON.stringify(n.text ?? "").includes(`${as}.time`)).key, "text", "Monday");
    const moved = await edit(b, (d) => moveNode(d, st, row().key, { key: outer().key, position: "inside" }));
    let ups = 0;
    const siblings = () => ((def(b).states[0]!.template as Json).children as Json[]);
    while (siblings().findIndex((x) => x.id === "slot-a") > 1 && ups < 6) {
      const target = siblingMove(def(b), st, row().key, "up");
      if (!target) { rec("O3e.move-up-step", false, "no sibling above"); break; }
      const r = await edit(b, (d) => moveNode(d, st, row().key, target));
      if (r) { rec("O3e.move-up-step", false, r); break; }
      ups++;
    }
    const repeatKey = nodes(def(b)).find((n) => n.kind === "repeat")?.key;
    const removed = repeatKey ? await edit(b, (d) => removeNode(d, st, repeatKey)) : "no repeat";
    const now = JSON.stringify(def(b).states[0]!.template);
    rec("O3e.template-restored", moved === null && removed === null && now === original, { moved, ups, removed, same: now === original, now: now.slice(0, 300) });
    const rm = await edit(b, (d) => removeDataField(d, "slots"));
    rec("O3e.list-removable-after", rm === null && !def(b).data.some((x) => x.name === "slots"), rm ?? "removed");
  }, 120000);
});

describe("S1: a shadcn/ui-style button that carries its words as text", () => {
  it("function level, on a converted draft", async () => {
    const b = await convert("astryx", fixture("astryx", SCHED));
    const d = structuredClone(def(b));
    const row = ((d.states[0]!.template as Json).children[1] as Json).children[0] as Json;
    row.children[1] = { component: "button", id: "book-1", text: "Book" };
    declareDataField(d, { name: "slots", kind: "list", items: [{ name: "label", kind: "text" }] }, [{ label: "Mon" }]);
    const r = repeatElement(d, d.states[0]!.id, "#slot-1", "slots");
    rec("S1f.button-with-text-words", "obs", r);
  });
});

describe("S2 guidance is no gate; the governed host and the description are unchanged", () => {
  it("astryx 0.9.1: a draft whose list still names the optional field is approved by the existing path; the host refuses schema-valid data it cannot expand", async () => {
    const b = await convert("astryx", packaged("astryx", "ex.signup-basic"));
    const [n1] = settable(b);
    await edit(b, (d) => declareDataField(d, { name: "subtitle", kind: "text", required: false }, "Ada"));
    await setContent(b, n1!.key, "text", fromParts([{ kind: "text", value: "Welcome " }, { kind: "field", path: "subtitle" }]));
    const n = needs(b);
    const check = await checkVersion(b.g, def(b), b.store);
    const line = n?.authoring.find((l) => l.includes("“Subtitle” is optional"));
    const ap = await approveVersion(b.loaded, b.g, b.id, b.version, check, b.store);
    rec("G2.approve-with-guidance-line", !!line && !!check.approval && ap.ok, { line, checks: !!check.approval, approve: ap.ok ? "approved" : ap });
    if (!ap.ok) return;
    b.loaded = ap.loaded;
    const approved = def(b);
    const host = await hostFor(b.g, check);
    const given = await host.show(approved.id, { data: { ...(approved.scenarios[0]!.data as Json), subtitle: "Grace" } });
    const { subtitle: _s, ...without } = approved.scenarios[0]!.data as Json;
    const missing = await host.show(approved.id, { data: without });
    rec("G2.host-given", given.ok && JSON.stringify(given.instance.messages).includes("Welcome Grace"), given.ok ? "shown" : given.refusal);
    rec("G2.host-schema-valid-but-unexpandable-refused", !missing.ok && missing.refusal.stage === "expand", missing.ok ? "SHOWN (unexpected)" : { stage: missing.refusal.stage, reason: missing.refusal.reason });
    const desc = describeComposition(approved, "probe", await pinsFor(b.g, approved), { examples: true }) as Json;
    rec("G2.description-optional", JSON.stringify(desc).includes('"subtitle","type":"string","required":false'), JSON.stringify(desc).match(/"subtitle"[^}]*}/)?.[0]);
  }, 120000);
});
