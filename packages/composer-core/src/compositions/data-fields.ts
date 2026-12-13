/**
 * Compositions: the data fields a designer declares on a draft (A4; docs/repositioning/d1-publication/functional/A4.md
 * and ROADMAP.md section 2.3). Modelled on template.ts: each operation takes a mutable draft and either changes it, or
 * changes nothing and says why. The loader (load.ts) and the data validation every instance runs (expand.ts
 * `validateInstanceInput`) stay the last word.
 *
 * Nothing here is a new schema, type or binding language:
 * - A declared field is a value spec in the language data is already written in (blocks/schema.ts): a string with its
 *   longest length, an integer with its range, a boolean, or an array of objects whose fields are strings and integers,
 *   the shape the Sample compositions' lists have. This module writes those specs; it adds none.
 * - A reference is what the template language already has ({ $prop }, { $concat }, { $each }, ...). This module only
 *   reads them, to say what uses a field.
 * - Repeating an element wraps it in the `$each` the expander already runs. Nothing about how a repeat expands, how its
 *   actions are attached, or what an id inside one becomes is changed here.
 *
 * Why the editor reads references itself: a composition's loader does not check a template's references against its
 * declared data (that check is a block's, blocks/schema.ts `checkTemplateNode`), and a reference that names nothing
 * evaluates to nothing, without a refusal. So a field that something still uses is never removed here, and the
 * workspace refuses an edit that would leave a new reference naming nothing (`unresolvedReferences`).
 */
import { RESERVED_PROP_NAMES, specAtPath, type PropSpec, type Scope, type TemplateChild, type ValueSpec } from "../blocks/schema";
import type { DataFieldStanding } from "./conversion";
import { validateInstanceInput } from "./expand";
import type { CompositionDefinition, CompositionState, Guard } from "./schema";
import { elementKey } from "./structure";
import { locate } from "./template";

type Json = Record<string, any>;

/** The shapes a designer can declare: the existing value language's string, integer, boolean and array of objects. */
export type DataFieldKind = "text" | "number" | "boolean" | "list";

/** What a declaration uses when the designer sets no bound of their own. The schema requires each bound to be declared. */
export const DATA_FIELD_DEFAULTS = { maxLength: 80, minimum: 0, maximum: 1000000, maxItems: 20 } as const;

/** One field of a list's items: text or a number, as the Sample compositions' lists have. */
export interface ItemFieldDeclaration {
  name: string;
  kind: "text" | "number";
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}

export interface DataFieldDeclaration {
  name: string;
  kind: DataFieldKind;
  /** Whether every use of the composition must supply it. A list is always supplied (it may be empty). */
  required?: boolean;
  /** text */
  maxLength?: number;
  /** number */
  minimum?: number;
  maximum?: number;
  /** list */
  maxItems?: number;
  items?: ItemFieldDeclaration[];
}

const NAME = /^[a-z][a-zA-Z0-9]*$/;
const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const quoted = (s: string) => `“${s}”`;

function scalarSpec(d: { name: string; kind: "text" | "number" | "boolean"; maxLength?: number; minimum?: number; maximum?: number }, required: boolean): PropSpec {
  const head = { name: d.name };
  const need = required ? { required: true } : {};
  if (d.kind === "text") return { ...head, type: "string", ...need, minLength: 1, maxLength: d.maxLength ?? DATA_FIELD_DEFAULTS.maxLength };
  if (d.kind === "number") return { ...head, type: "integer", ...need, minimum: d.minimum ?? DATA_FIELD_DEFAULTS.minimum, maximum: d.maximum ?? DATA_FIELD_DEFAULTS.maximum };
  return { ...head, type: "boolean", ...need };
}

/** A declaration as the value spec the schema already reads. A list's item fields are all required, as the Sample's are. */
export function dataFieldSpec(d: DataFieldDeclaration): PropSpec {
  if (d.kind !== "list") return scalarSpec({ ...d, kind: d.kind }, d.required === true);
  return {
    name: d.name,
    type: "array",
    required: true,
    maxItems: d.maxItems ?? DATA_FIELD_DEFAULTS.maxItems,
    items: { type: "object", props: (d.items ?? []).map((i) => scalarSpec(i, true)) },
  };
}

/** What a declared spec is, in the shapes a designer can declare; null for the value language's other shapes (an enum, an object, a list of plain values). */
export function dataFieldKind(spec: ValueSpec): DataFieldKind | null {
  if (spec.type === "string") return "text";
  if (spec.type === "integer") return "number";
  if (spec.type === "boolean") return "boolean";
  if (spec.type === "array" && spec.items?.type === "object" && (spec.items.props ?? []).length > 0 && spec.items.props!.every((p) => p.type === "string" || p.type === "integer")) return "list";
  return null;
}

/** Every name a repeat gives its items: in any state's template, in a value's own list (`$map`), or in a repeated action. */
function loopNames(c: CompositionDefinition): Set<string> {
  const out = new Set<string>();
  const inValue = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(inValue);
    if (!isObject(v)) return;
    if ("$map" in v && typeof v.as === "string") out.add(v.as);
    Object.values(v).forEach(inValue);
  };
  for (const s of c.states)
    for (const site of sitesOf(s)) {
      if (site.kind === "repeat") out.add(String(site.node.as));
      if (site.kind === "element") inValue([site.node.props, site.node.text, site.node.id]);
    }
  for (const a of c.actions) if (a.repeat) out.add(a.repeat.as);
  return out;
}

/** Why a name cannot be a new data field's, by the schema's own rules; null when it can. */
export function dataFieldNameProblem(c: CompositionDefinition, name: string): string | null {
  if (!NAME.test(name)) return "a field’s name starts with a lowercase letter and uses letters and digits only, for example “customerName”";
  if (name in Object.prototype || RESERVED_PROP_NAMES.has(name)) return `${quoted(name)} is a name the runtime keeps for itself; choose another`;
  if (c.data.some((p) => p.name === name)) return `this composition already has a data field named ${quoted(name)}`;
  if (c.parameters.some((p) => p.name === name)) return `this composition already has a parameter named ${quoted(name)}`;
  if (loopNames(c).has(name)) return `${quoted(name)} is the name a repeat here gives each of its items; choose another`;
  return null;
}

const wholeNumber = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

function boundsProblem(d: { kind: string; maxLength?: number; minimum?: number; maximum?: number }, what: string): string | null {
  if (d.kind === "text") {
    const max = d.maxLength ?? DATA_FIELD_DEFAULTS.maxLength;
    if (!wholeNumber(max) || max < 1) return `${what}’s longest length is a whole number, 1 or more`;
  }
  if (d.kind === "number") {
    const min = d.minimum ?? DATA_FIELD_DEFAULTS.minimum;
    const max = d.maximum ?? DATA_FIELD_DEFAULTS.maximum;
    if (!wholeNumber(min) || !wholeNumber(max)) return `${what}’s smallest and largest values are whole numbers`;
    if (min > max) return `${what}’s smallest value is larger than its largest`;
  }
  return null;
}

/** Why a declaration cannot be added to a draft, by the schema's rules; null when it can. */
export function dataFieldProblem(c: CompositionDefinition, d: DataFieldDeclaration): string | null {
  const name = dataFieldNameProblem(c, d.name);
  if (name) return name;
  if (!["text", "number", "boolean", "list"].includes(d.kind)) return "a data field is text, a number, true or false, or a list";
  const bounds = boundsProblem(d, "the field");
  if (bounds) return bounds;
  if (d.kind === "list") {
    const max = d.maxItems ?? DATA_FIELD_DEFAULTS.maxItems;
    if (!wholeNumber(max) || max < 1) return "the most items a list can hold is a whole number, 1 or more";
    const items = d.items ?? [];
    if (items.length === 0) return "a list’s items need at least one field, for example “name”";
    const seen = new Set<string>();
    for (const i of items) {
      if (!NAME.test(i.name)) return `an item field’s name starts with a lowercase letter and uses letters and digits only, for example “name”${i.name ? ` (not ${quoted(i.name)})` : ""}`;
      if (i.name in Object.prototype) return `${quoted(i.name)} is a name the runtime keeps for itself; choose another`;
      if (seen.has(i.name)) return `the list’s items have two fields named ${quoted(i.name)}`;
      seen.add(i.name);
      if (i.kind !== "text" && i.kind !== "number") return "a list’s item fields are text or numbers";
      const b = boundsProblem(i, `the item field ${quoted(i.name)}`);
      if (b) return b;
    }
  }
  return null;
}

/**
 * What the data validation every instance runs says about one value for a declared spec: the same `validateInstanceInput`
 * a check and an instance use, over a definition that declares that field alone.
 */
export function dataValueIssues(c: CompositionDefinition, spec: PropSpec, value: unknown): string[] {
  const { constraints: _constraints, ...rest } = c;
  const probe = { ...rest, parameters: [], data: [{ ...spec, required: true }] } as CompositionDefinition;
  return validateInstanceInput(probe, {}, value === undefined ? {} : { [spec.name]: value });
}

export type DataFieldResult = { ok: true } | { ok: false; reason: string };

/**
 * Declare a data field on a draft, with its example value, in one operation.
 *
 * A field every use must supply needs a value in every example at once, or the examples would no longer fit the
 * definition: so the value is given here, checked by the data validation an instance runs, and written to every example
 * together. Nothing is made up: a required field without a value is refused. An optional field may be declared without
 * one, and no example is then changed. A list is always supplied; its value may be no items.
 *
 * The declaration goes after the last field every use must supply, because the schema reads required fields first.
 */
export function declareDataField(draft: CompositionDefinition, d: DataFieldDeclaration, example?: unknown): DataFieldResult {
  const problem = dataFieldProblem(draft, d);
  if (problem) return { ok: false, reason: problem };
  const spec = dataFieldSpec(d);
  if (spec.required && example === undefined && draft.scenarios.length > 0) {
    return { ok: false, reason: `every example must supply ${quoted(d.name)}, so it needs an example value` };
  }
  if (example !== undefined) {
    const issues = dataValueIssues(draft, spec, example);
    if (issues.length > 0) return { ok: false, reason: `the example value does not fit the field: ${issues.join("; ")}` };
  }
  const data = draft.data as PropSpec[];
  if (spec.required) {
    let at = 0;
    while (at < data.length && data[at]!.required) at++;
    data.splice(at, 0, spec);
  } else data.push(spec);
  if (example !== undefined) for (const s of draft.scenarios) s.data = { ...s.data, [d.name]: structuredClone(example) };
  return { ok: true };
}

// ---- References ---------------------------------------------------------------------------------------------

export type ReferencePlace =
  /** What an element shows: its text, one of its props, or its id. */
  | { kind: "content"; state: string; key: string; component: string; id?: string; slot: string }
  /** A repeat's list. */
  | { kind: "repeat"; state: string; key: string }
  /** A conditional part's condition. */
  | { kind: "condition"; state: string; key: string }
  /** When a state is shown. */
  | { kind: "guard"; state: string }
  /** What an action sends. */
  | { kind: "payload"; action: string; node: string; entry: string }
  /** The list a repeated action is sent for, and what tells its items apart. */
  | { kind: "action-repeat"; action: string; node: string }
  /** A cross-field check carried from a block. */
  | { kind: "constraint"; index: number };

export interface DataReference {
  /** The path as written: "title", "selection.name", "hotel.price". */
  path: string;
  /** The declared field (a data field or a parameter) the path reads; null when it names nothing declared. */
  field: string | null;
  /** For a path through a repeat's item ("hotel.price"): the item's field ("price"). */
  item?: string;
  /** Whether the whole path names something declared, of the shape its place needs (a list, where one is repeated). */
  resolved: boolean;
  place: ReferencePlace;
}

interface Loop {
  as: string;
  each: string;
}

interface Site {
  node: Json;
  kind: "element" | "repeat" | "condition";
  path: string;
  container: TemplateChild[] | null;
  index: number;
  /** The repeats enclosing this node, outermost first. */
  loops: Loop[];
  /** Paths the conditions around this node prove present where it is drawn (a `$if` it is in the first branch of). */
  known: string[];
}

/** Every node of a state's template with the repeats around it, at the paths structure.ts and template.ts use. */
function sitesOf(state: CompositionState): Site[] {
  const out: Site[] = [];
  const children = (list: TemplateChild[], base: string, loops: Loop[], known: string[]) => {
    list.forEach((child, index) => {
      const node = child as Json;
      const path = base ? `${base}.${index}` : String(index);
      if (isObject(node) && "$each" in node) {
        out.push({ node, kind: "repeat", path, container: list, index, loops, known });
        // Inside, the item's name hides whatever outside it had that name: what was known of that is not known here.
        const as = String(node.as);
        children((node.children ?? []) as TemplateChild[], path, [...loops, { as, each: String(node.$each) }], known.filter((k) => headOf(k) !== as));
      } else if (isObject(node) && "$if" in node) {
        out.push({ node, kind: "condition", path, container: list, index, loops, known });
        children((node.children ?? []) as TemplateChild[], `${path}.then`, loops, [...known, ...presentWhen(node.$if)]);
        children((node.else ?? []) as TemplateChild[], `${path}.else`, loops, known);
      } else {
        out.push({ node, kind: "element", path, container: list, index, loops, known });
        children((node.children ?? []) as TemplateChild[], path, loops, known);
      }
    });
  };
  const root = state.template as unknown as Json;
  out.push({ node: root, kind: "element", path: "", container: null, index: 0, loops: [], known: [] });
  children((root.children ?? []) as TemplateChild[], "", [], []);
  return out;
}

const headOf = (path: string) => path.split(".")[0] ?? "";

/**
 * The paths a `$if` condition proves present where it holds, read as the expander tests it (blocks/expand.ts `test`): a
 * path is truthy, so present; `{ $eq: [{ $prop: p }, literal] }` holds only when p is there (absent equals only absent).
 * A `$prop` with a default proves nothing: it is never absent.
 */
function presentWhen(test: unknown): string[] {
  if (typeof test === "string") return [test];
  if (!isObject(test) || !Array.isArray(test.$eq) || test.$eq.length !== 2) return [];
  const literal = (v: unknown) => typeof v === "string" || typeof v === "number" || typeof v === "boolean";
  const bare = (v: unknown) => (isObject(v) && typeof v.$prop === "string" && v.default === undefined ? [v.$prop] : []);
  const [a, b] = test.$eq as unknown[];
  return literal(b) ? bare(a) : literal(a) ? bare(b) : [];
}

/** The paths a state's guard proves present when the state is shown (expand.ts `guardHolds`). */
function presentByGuard(guard: Guard): string[] {
  if ("present" in guard) return [guard.present];
  if ("minItems" in guard) return [guard.minItems.path];
  if ("all" in guard) return guard.all.flatMap(presentByGuard);
  return [];
}

/** The names a place can read: the declared fields, then each enclosing repeat's item, innermost last. */
function scopeFor(c: CompositionDefinition, loops: readonly Loop[]): { scope: Scope; roots: Map<string, string | null> } {
  const scope: Scope = new Map([...c.parameters, ...c.data].map((p) => [p.name, { spec: p, loop: false }]));
  const roots = new Map<string, string | null>();
  for (const loop of loops) {
    const head = loop.each.split(".")[0] ?? "";
    const root = roots.has(head) ? roots.get(head)! : scope.has(head) ? head : null;
    const list = specAtPath(scope, loop.each);
    roots.set(loop.as, root);
    if (list?.type === "array" && list.items) scope.set(loop.as, { spec: list.items, loop: true });
    else scope.delete(loop.as);
  }
  return { scope, roots };
}

function read(c: CompositionDefinition, loops: readonly Loop[], path: string, needs: "any" | "list" = "any", wildcard = false): Pick<DataReference, "path" | "field" | "item" | "resolved"> {
  const { scope, roots } = scopeFor(c, loops);
  const [head = "", ...rest] = path.split(".");
  const through = roots.has(head);
  const field = through ? roots.get(head)! : scope.has(head) ? head : null;
  const spec = specAtPath(scope, path, wildcard);
  const resolved = !!spec && (needs === "any" || (spec.type === "array" && !!spec.items));
  return { path, field, ...(through && rest[0] ? { item: rest[0] } : {}), resolved };
}

/** The paths a template value reads, each with the repeats in scope where it is read (a `$map` binds its own item). */
function valuePaths(value: unknown, loops: Loop[], out: Array<{ path: string; loops: Loop[]; needs: "any" | "list" }>): void {
  if (Array.isArray(value)) {
    for (const v of value) valuePaths(v, loops, out);
    return;
  }
  if (!isObject(value)) return;
  if ("$prop" in value) out.push({ path: String(value.$prop), loops, needs: "any" });
  else if ("$case" in value) out.push({ path: String(value.$case), loops, needs: "any" });
  else if ("$map" in value) {
    out.push({ path: String(value.$map), loops, needs: "list" });
    valuePaths(value.value, [...loops, { as: String(value.as), each: String(value.$map) }], out);
  } else if ("$index" in value) return;
  else for (const v of Object.values(value)) valuePaths(v, loops, out);
}

function guardPaths(guard: Guard): Array<{ path: string; needs: "any" | "list" }> {
  if ("present" in guard) return [{ path: guard.present, needs: "any" }];
  if ("empty" in guard) return [{ path: guard.empty, needs: "any" }];
  if ("minItems" in guard) return [{ path: guard.minItems.path, needs: "list" }];
  if ("all" in guard) return guard.all.flatMap(guardPaths);
  return [];
}

/**
 * Every place a composition reads its declared values: what its elements show in every state (their text, their props,
 * all the way into a prop's own lists and objects, and their ids), its repeats and conditions, when each state is shown,
 * what its actions send, and any cross-field check. Each is resolved as the expander resolves it: a repeat's item name
 * first, innermost first, then the declared fields.
 */
export function dataReferences(c: CompositionDefinition): DataReference[] {
  const out: DataReference[] = [];
  for (const state of c.states) {
    for (const site of sitesOf(state)) {
      if (site.kind === "repeat") {
        out.push({ ...read(c, site.loops, String(site.node.$each), "list"), place: { kind: "repeat", state: state.id, key: `${state.id}@${site.path}` } });
        continue;
      }
      if (site.kind === "condition") {
        const found: Array<{ path: string; loops: Loop[]; needs: "any" | "list" }> = [];
        if (typeof site.node.$if === "string") found.push({ path: site.node.$if, loops: site.loops, needs: "any" });
        else valuePaths((site.node.$if as Json | undefined)?.$eq, site.loops, found);
        for (const f of found) out.push({ ...read(c, f.loops, f.path, f.needs), place: { kind: "condition", state: state.id, key: `${state.id}@${site.path}` } });
        continue;
      }
      const base = { state: state.id, key: elementKey(state.id, site.path, site.node), component: String(site.node.component), ...(typeof site.node.id === "string" ? { id: site.node.id as string } : {}) };
      const slots: Array<[string, unknown]> = [["id", site.node.id], ["text", site.node.text], ...Object.entries(isObject(site.node.props) ? site.node.props : {})];
      for (const [slot, value] of slots) {
        const found: Array<{ path: string; loops: Loop[]; needs: "any" | "list" }> = [];
        valuePaths(value, site.loops, found);
        for (const f of found) out.push({ ...read(c, f.loops, f.path, f.needs), place: { kind: "content", ...base, slot } });
      }
    }
    for (const g of guardPaths(state.guard)) out.push({ ...read(c, [], g.path, g.needs), place: { kind: "guard", state: state.id } });
  }
  for (const a of c.actions) {
    const loops: Loop[] = a.repeat ? [{ as: a.repeat.as, each: a.repeat.each }] : [];
    if (a.repeat) {
      out.push({ ...read(c, [], a.repeat.each, "list"), place: { kind: "action-repeat", action: a.name, node: a.node } });
      for (const w of a.repeat.witness) out.push({ ...read(c, loops, w), place: { kind: "action-repeat", action: a.name, node: a.node } });
    }
    for (const [entry, value] of Object.entries(a.payload ?? {})) {
      if (isObject(value) && typeof value.$prop === "string") out.push({ ...read(c, loops, value.$prop), place: { kind: "payload", action: a.name, node: a.node, entry } });
    }
  }
  (c.constraints ?? []).forEach((k, index) => {
    const paths = k.kind === "equal-length" ? [...k.paths] : [k.when.prop, k.path];
    for (const p of paths) out.push({ ...read(c, [], p, "any", true), place: { kind: "constraint", index } });
  });
  return out;
}

/** Everything that reads one declared field, wherever it is. */
export const dataFieldUses = (c: CompositionDefinition, name: string): DataReference[] => dataReferences(c).filter((r) => r.field === name);

/** The references that name nothing declared: each would evaluate to nothing, with no refusal from the loader. */
export const unresolvedReferences = (c: CompositionDefinition): DataReference[] => dataReferences(c).filter((r) => !r.resolved);

/**
 * The references an edit would newly leave naming nothing: those of `after` beyond what `before` already had, counted
 * by what is read and from what kind of place. A draft that already has one is not held to it by every other edit; an
 * edit only may not add another.
 */
export function introducedUnresolved(before: CompositionDefinition, after: CompositionDefinition): DataReference[] {
  const sign = (r: DataReference) => `${r.place.kind}:${r.path}`;
  const had = new Map<string, number>();
  for (const r of unresolvedReferences(before)) had.set(sign(r), (had.get(sign(r)) ?? 0) + 1);
  const out: DataReference[] = [];
  for (const r of unresolvedReferences(after)) {
    const left = had.get(sign(r)) ?? 0;
    if (left > 0) had.set(sign(r), left - 1);
    else out.push(r);
  }
  return out;
}

export type RemoveDataFieldResult = { ok: true } | { ok: false; reason: string; uses: DataReference[] };

/**
 * Remove a data field nothing uses, and its value from every example, in one operation. A field that anything still
 * reads is refused, with what reads it: nothing is removed for it, and nothing that reads it is changed.
 */
export function removeDataField(draft: CompositionDefinition, name: string): RemoveDataFieldResult {
  const at = draft.data.findIndex((p) => p.name === name);
  if (at < 0) return { ok: false, reason: draft.parameters.some((p) => p.name === name) ? `${quoted(name)} is a parameter, not a data field` : `this composition has no data field named ${quoted(name)}`, uses: [] };
  const uses = dataFieldUses(draft, name);
  if (uses.length > 0) return { ok: false, reason: `${quoted(name)} is still used`, uses };
  draft.data.splice(at, 1);
  for (const s of draft.scenarios) {
    if (!Object.hasOwn(s.data, name)) continue;
    const { [name]: _gone, ...rest } = s.data;
    s.data = rest;
  }
  return { ok: true };
}

// ---- Repeating an element for each item of a list ----------------------------------------------------------------

/** The declared lists an element could be repeated for: data fields that are lists of items with fields. */
export function repeatableLists(c: CompositionDefinition): PropSpec[] {
  return (c.data as PropSpec[]).filter((p) => p.type === "array" && p.items?.type === "object");
}

/** One of a list, where its name is a plain English plural; null where it is not, so no word is guessed at. */
function singularOf(list: string): string | null {
  if (/[^aeiou]ies$/.test(list)) return `${list.slice(0, -3)}y`;
  // "addresses", "boxes", "matches", "wishes" and "statuses" drop "es"; "notices" and "cases" drop only the "s".
  if (/(ss|x|ch|sh|zz|tus)es$/.test(list)) return list.slice(0, -2);
  if (list.length > 1 && /[a-z0-9]s$/.test(list) && !/(ss|us|is)$/.test(list)) return list.slice(0, -1);
  return null;
}

/**
 * The name a repeat gives each item of a list: "hotels" -> "hotel", "queue" -> "queueItem". Never a declared name, and
 * never a name a repeat already gives its items (A4 review O1): two repeats of different lists that shared an item name
 * would let a reference moved from one to the other read the other list's item, with nothing left unresolved for the
 * editor's guard to refuse. Taken names are passed over in a fixed order (the singular, then "<list>Item", then
 * "<list>Item2", ...), so the same draft always gives the same name. Item names already in a draft are never changed.
 */
export function itemNameFor(c: CompositionDefinition, list: string): string {
  const taken = new Set([...[...c.parameters, ...c.data].map((p) => p.name), ...loopNames(c)]);
  const singular = singularOf(list) ?? `${list}Item`;
  if (!taken.has(singular)) return singular;
  const base = `${list}Item`;
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base}${n}`;
  return name;
}

/** The node with this literal id in a node's subtree. */
function findById(node: Json, id: string): Json | null {
  if (node.id === id) return node;
  for (const c of [...((node.children ?? []) as Json[]), ...((node.else ?? []) as Json[])]) {
    const found = isObject(c) ? findById(c, id) : null;
    if (found) return found;
  }
  return null;
}

/** The literal ids in a node's subtree. */
function idsIn(node: Json): string[] {
  const out: string[] = [];
  const visit = (n: Json) => {
    if (typeof n.id === "string") out.push(n.id);
    for (const c of (n.children ?? []) as Json[]) visit(c);
    for (const c of (n.else ?? []) as Json[]) visit(c);
  };
  visit(node);
  return out;
}

export type RepeatResult = { ok: true; key: string; as: string } | { ok: false; reason: string };

/**
 * Repeat one element for each item of a declared list: the element is wrapped, as it is, in the `$each` the expander
 * already runs, so it is drawn once per item with the item's fields in reach. The element itself is not changed.
 *
 * Refused, with nothing changed, where the existing rules for a repeat cannot hold without declarations this operation
 * does not write: an element that holds a typed field (a typed field holds one value), or that is or holds an element
 * with a declared action (a repeated action's declaration names its list and needs a container this operation does not
 * make; the editor has no step that removes a declaration apart from its element, so none is suggested). Never
 * rewritten here.
 */
export function repeatElement(draft: CompositionDefinition, stateId: string, key: string, list: string): RepeatResult {
  const state = draft.states.find((s) => s.id === stateId);
  if (!state) return { ok: false, reason: `there is no ${quoted(stateId)} state` };
  const spec = repeatableLists(draft).find((p) => p.name === list);
  if (!spec) return { ok: false, reason: `${quoted(list)} is not a list data field of this composition` };
  const found = locate(state, key);
  const site = found && sitesOf(state).find((s) => s.node === found.node);
  if (!found || !site || site.kind !== "element") return { ok: false, reason: "that element is not in this state" };
  if (!site.container) return { ok: false, reason: "the outermost element cannot be repeated; repeat something inside it" };
  if (site.path.includes(".then") || site.path.includes(".else")) return { ok: false, reason: "conditional content cannot be edited here" };
  if (site.loops.length > 0) return { ok: false, reason: `it is already repeated for each item of ${quoted(site.loops.at(-1)!.each)}` };
  const inside = sitesOf({ ...state, template: site.node as never });
  if (inside.some((s) => s.kind === "repeat")) return { ok: false, reason: "it already holds a repeat; a repeat cannot go inside another here" };
  const ids = new Set(idsIn(site.node));
  const typed = draft.inputs.find((i) => ids.has(i.node));
  if (typed) return { ok: false, reason: `it holds the typed field ${quoted(typed.name)}; a typed field holds one value, so it cannot be repeated for each item` };
  const action = draft.actions.find((a) => ids.has(a.node));
  if (action) {
    // A4 review S1: said as not supported, with no way through. An action's declaration goes only with its element,
    // and a repeated action's own requirements (load.ts) are not something this operation can meet for the designer.
    const sender = findById(site.node, action.node);
    const kind = sender && /dialog/i.test(String(sender.component)) ? "a confirmation dialog" : "a button";
    const label = sender?.props?.label ?? sender?.props?.title;
    const what = `${kind}${typeof label === "string" && label.trim() ? ` (${quoted(label)})` : ""}`;
    return { ok: false, reason: `this element ${action.node === site.node.id ? "is" : "contains"} ${what} with a declared action. Repeating elements with declared actions is not supported here yet` };
  }
  const as = itemNameFor(draft, list);
  site.container[site.index] = { $each: list, as, children: [site.node as TemplateChild] };
  return { ok: true, key: elementKey(state.id, `${site.path}.0`, site.node), as };
}

// ---- Values a text needs that a use may leave out (A4 review S2) -----------------------------------------------

/** A text that shows a declared value a use may leave out, where nothing in its state or template ensures it is there. */
export interface OptionalValueUse {
  state: string;
  key: string;
  component: string;
  id?: string;
  /** "text", or the prop that shows it. */
  slot: string;
  /** The path as written: "subtitle", "room.note". */
  path: string;
  /** The declared field the path reads; for a path through a repeat's item, its list. */
  field: string;
  item?: string;
  use: "joined" | "alone" | "bare";
}

/** The expander's refusal of a joined part that evaluated to nothing, traced to what needed it. `field`: null where the path names nothing declared. */
export type MissingValue = Omit<OptionalValueUse, "field" | "use"> & { field: string | null; use: "joined" | "alone" };

/**
 * Whether a use may leave out the value a path reads, where it is read: some part of the path is declared optional, and
 * nothing known there (its state's guard, a condition around it) proves that part present. A repeat's item is always
 * there inside its repeat; a path that names nothing declared is not this question (it is a reference naming nothing).
 */
function mayBeAbsent(c: CompositionDefinition, loops: readonly Loop[], path: string, known: readonly string[]): boolean {
  const { scope } = scopeFor(c, loops);
  const [head = "", ...rest] = path.split(".");
  const entry = scope.get(head);
  if (!entry) return false;
  const proven = (prefix: string) => known.some((k) => k === prefix || k.startsWith(`${prefix}.`));
  if (!entry.loop && !(entry.spec as PropSpec).required && !proven(head)) return true;
  let spec: ValueSpec | undefined = entry.spec;
  let prefix = head;
  for (const segment of rest) {
    prefix = `${prefix}.${segment}`;
    const field: PropSpec | undefined = spec?.type === "object" ? spec.props?.find((p) => p.name === segment) : undefined;
    if (!field) return false;
    if (!field.required && !proven(prefix)) return true;
    spec = field;
  }
  return false;
}

const bareProp = (v: unknown): v is { $prop: string } => isObject(v) && typeof v.$prop === "string" && v.default === undefined && Object.keys(v).length === 1;

/** Each `$concat` part a value joins that is a bare `$prop`, with the repeats in scope where it is read (a `$map` binds its own item). */
function joinedParts(value: unknown, loops: Loop[], out: Array<{ path: string; loops: Loop[]; use: "joined" | "alone" }>): void {
  if (Array.isArray(value)) return value.forEach((v) => joinedParts(v, loops, out));
  if (!isObject(value) || "$prop" in value || "$case" in value || "$index" in value) return;
  if ("$map" in value) return joinedParts(value.value, [...loops, { as: String(value.as), each: String(value.$map) }], out);
  if ("$concat" in value && Array.isArray(value.$concat)) {
    const parts = value.$concat as unknown[];
    for (const part of parts) {
      if (bareProp(part)) out.push({ path: part.$prop, loops, use: parts.length > 1 ? "joined" : "alone" });
      else joinedParts(part, loops, out);
    }
    return;
  }
  for (const v of Object.values(value)) joinedParts(v, loops, out);
}

/**
 * Every text that shows a declared value a use may leave out (A4 review S2), where nothing in its state or template
 * ensures the value is there. The template language and the expander are as they were; this only reads them:
 * - **joined** with other text, or **alone** in a join (a number shown as text is written so, template-editing.ts): the
 *   expander refuses a join with a part that evaluates to nothing (blocks/expand.ts), so the surface cannot be drawn.
 * - **bare**: the whole value is the field, so with no value it is left out. Whether the part can be drawn without it is
 *   the design system's own rule, not this one's.
 * Not found: a part with a fallback (`{ $prop, default }`), a field every use must give, a value the state's guard or an
 * enclosing condition proves present, a repeat's item (always there inside its repeat), and a path naming nothing.
 */
export function optionalValueUses(c: CompositionDefinition): OptionalValueUse[] {
  const out: OptionalValueUse[] = [];
  for (const state of c.states) {
    const guarded = presentByGuard(state.guard);
    for (const site of sitesOf(state)) {
      if (site.kind !== "element") continue;
      const known = [...guarded.filter((k) => !site.loops.some((l) => l.as === headOf(k))), ...site.known];
      const node = site.node;
      const slots: Array<[string, unknown]> = [...(node.text !== undefined ? [["text", node.text] as [string, unknown]] : []), ...Object.entries(isObject(node.props) ? node.props : {})];
      for (const [slot, value] of slots) {
        const found: Array<{ path: string; loops: Loop[]; use: OptionalValueUse["use"] }> = bareProp(value) ? [{ path: value.$prop, loops: site.loops, use: "bare" }] : [];
        joinedParts(value, site.loops, found as never);
        for (const f of found) {
          if (!mayBeAbsent(c, f.loops, f.path, known)) continue;
          const r = read(c, f.loops, f.path);
          if (!r.field) continue;
          out.push({ state: state.id, key: elementKey(state.id, site.path, node), component: String(node.component), ...(typeof node.id === "string" ? { id: node.id } : {}), slot, path: f.path, field: r.field, ...(r.item ? { item: r.item } : {}), use: f.use });
        }
      }
    }
  }
  return out;
}

/**
 * The expander's refusal of a join whose part evaluated to nothing ("template.children.1.text.$concat.1"), traced to
 * the element, the slot and the path it needed, as `optionalValueUses` names them; null for any other path. The path is
 * the expander's own (blocks/expand.ts): template keys from the state's template, with a `$if`'s first branch under
 * "children".
 */
export function missingValueAt(c: CompositionDefinition, stateId: string, at: string): MissingValue | null {
  const state = c.states.find((s) => s.id === stateId);
  const segments = at.split(".");
  if (!state || segments[0] !== "template" || segments.at(-2) !== "$concat") return null;
  const sites = sitesOf(state);
  let current: unknown = state.template;
  let element: Site | null = sites.find((x) => x.node === current) ?? null;
  let slot: string | null = null;
  let maps: Loop[] = [];
  let parts: unknown[] | null = null;
  for (let i = 1; i < segments.length; i++) {
    const key = segments[i]!;
    if (Array.isArray(current)) current = current[Number(key)];
    else if (isObject(current) && Object.hasOwn(current, key)) {
      if (key === "value" && "$map" in current) maps = [...maps, { as: String(current.as), each: String(current.$map) }];
      if (key === "$concat") parts = current.$concat as unknown[];
      current = current[key];
    } else return null;
    if (current === undefined) return null;
    if (slot === null) {
      const site = sites.find((x) => x.node === current && x.kind === "element");
      if (site) element = site;
      else if (element && (key === "text" || segments[i - 1] === "props")) slot = key;
    }
  }
  if (!element || !slot || !parts || !bareProp(current)) return null;
  const loops = [...element.loops, ...maps];
  const r = read(c, loops, current.$prop);
  const node = element.node;
  return { state: state.id, key: elementKey(state.id, element.path, node), component: String(node.component), ...(typeof node.id === "string" ? { id: node.id } : {}), slot, path: current.$prop, field: r.field, ...(r.item ? { item: r.item } : {}), use: parts.length > 1 ? "joined" : "alone" };
}

/**
 * Each declared list field with what the draft does with it: whether anything is repeated for it, and which of its
 * items' fields nothing reads yet.
 */
export function listStanding(c: CompositionDefinition, name: string): { repeated: boolean; unread: string[] } {
  const spec = c.data.find((p) => p.name === name);
  const uses = dataFieldUses(c, name);
  const repeated = uses.some((r) => r.place.kind === "repeat" && r.path === name);
  const readItems = new Set(uses.map((r) => r.item).filter((x): x is string => !!x));
  const unread = (spec?.items?.props ?? []).map((p) => p.name).filter((n) => !readItems.has(n));
  return { repeated, unread };
}

/**
 * Every declared data field as the draft stands, for the list of what is left to author (conversion.ts `dataWords`):
 * each on its own, read from the draft's own references in every state.
 */
export function dataFieldStanding(c: CompositionDefinition): DataFieldStanding[] {
  const refs = dataReferences(c);
  return (c.data as PropSpec[]).map((spec) => {
    const kind = dataFieldKind(spec) ?? "other";
    const used = refs.some((r) => r.field === spec.name);
    if (kind !== "list") return { name: spec.name, kind, used };
    const { repeated, unread } = listStanding(c, spec.name);
    return { name: spec.name, kind, used, repeated, ...(repeated ? { unread } : {}) };
  });
}
