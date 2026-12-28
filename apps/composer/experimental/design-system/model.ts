/**
 * V6c: what the Design system destination shows, read from the project (docs/repositioning/d1-publication/v6/V6.0.md,
 * section 6; criteria 9 and 10). Nothing here is fixed for a design system: every count, category and state is
 * computed from the project's contract, its emit report (the emitter's own coverage of each component) and the names
 * the workspace's registry draws as a wireframe.
 *
 * A component is in one of four states:
 *
 * - **drawn**: the catalog represents it and the project's renderer draws it natively;
 * - **contents**: the catalog represents it, but it has no component of its own in A2UI: it dissolves at emission
 *   and what it holds is drawn (a field's label is carried to its control, a form's fields are drawn without the form);
 * - **wireframe**: the catalog represents it and the renderer lacks it, so the honest wireframe is drawn;
 * - **gap**: the catalog cannot represent it (a declared casualty), with the reason the profile's author wrote;
 * - **unverified**: the emitter's report does not say (no report yet, the component missing from it, or emitted as a
 *   component this cannot read), so Composer claims neither that it is represented nor that it is a gap.
 *
 * Representing a component is not the same as drawing it, and drawing it is not the same as it working: `behaviourOf`
 * says separately whether a drawn control collects a value, sends an action, is shown but not operable, or presents.
 *
 * Pure: no React, no storage; the destination and its unit tests call it.
 */
import { UNCOLLECTED, UNCOLLECTED_FIELD } from "../workspace/uncollected-field";

export type ComponentState = "drawn" | "contents" | "wireframe" | "gap" | "unverified";

export interface Category {
  id: string;
  name: string;
  description: string;
}

/** A component with no declared category is listed under this one, never guessed into another. */
export const OTHER: Category = { id: "other", name: "Other", description: "Components the catalog gives no category." };

export interface ComponentEntry {
  id: string;
  name: string;
  description: string;
  whenToUse: string;
  whenNotToUse: string;
  /** The catalog's declared category ids, in its order; `["other"]` when it declares none. */
  categories: string[];
  state: ComponentState;
  /** The A2UI component it is emitted as; null for a gap, an unverified component and one drawn through its contents. */
  a2ui: string | null;
  /** A gap's reason, as the profile declares it, without the component's name before it; why an unverified one is. */
  reason: string | null;
  /** The emitter's coverage line, verbatim, for Technical details. */
  coverage: string;
}

type Json = Record<string, unknown>;
type CoverageEntry = { id: string; disposition: string; detail?: string };

const asObject = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const asString = (v: unknown): string => (typeof v === "string" ? v : "");

/** The contract's declared categories, in its order, then Other when some component has none. */
export function categoriesOf(contract: unknown, entries?: readonly ComponentEntry[]): Category[] {
  const declared = asObject(asObject(contract).categories);
  const out: Category[] = Object.entries(declared).map(([id, c]) => ({ id, name: asString(asObject(c).name) || id, description: asString(asObject(c).description) }));
  const list = entries ?? componentEntries(contract, null, new Set());
  if (list.some((e) => e.categories.includes(OTHER.id))) out.push(OTHER);
  return out;
}

/** The emitter's coverage of each top-level component, from the project's emit report. */
function coverageOf(report: unknown): Map<string, CoverageEntry> {
  const entries = asObject(asObject(report).coverage).entries;
  const map = new Map<string, CoverageEntry>();
  if (Array.isArray(entries)) for (const e of entries as CoverageEntry[]) if (e && typeof e.id === "string" && !e.id.includes(".")) map.set(e.id, e);
  return map;
}

const TRANSPARENT = /^->\s*\(transparent/;
const EMITTED_AS = /^->\s*([A-Za-z][\w]*)\s*$/;

/**
 * Every component the contract declares, in its order, with its state. `report` is the project's emit report
 * (`emit.report`); `wireframed` the A2UI names the workspace's registry draws as a wireframe. Without a report, a
 * component's state cannot be known, so it is unverified with that reason: never drawn, and never a gap.
 */
export function componentEntries(contract: unknown, report: unknown, wireframed: ReadonlySet<string>): ComponentEntry[] {
  const components = asObject(asObject(contract).components);
  const declared = new Set(Object.keys(asObject(asObject(contract).categories)));
  const coverage = coverageOf(report);
  return Object.entries(components).map(([id, raw]) => {
    const c = asObject(raw);
    const cats = (Array.isArray(c.categories) ? c.categories : []).filter((x): x is string => typeof x === "string" && declared.has(x));
    const cov = coverage.get(id);
    const detail = asString(cov?.detail);
    let state: ComponentState;
    let a2ui: string | null = null;
    let reason: string | null = null;
    if (!cov) {
      state = "unverified";
      reason = report
        ? "The emitter does not report this component, so whether the catalog represents it is not known."
        : "The catalog has not been emitted for this project yet, so whether it represents this component is not known.";
    } else if (cov.disposition === "unsupported" || cov.disposition === "casualty" || cov.disposition === "omitted") {
      state = "gap";
      reason = gapReason(detail, asString(c.name));
    } else if (TRANSPARENT.test(detail)) {
      state = "contents";
    } else {
      a2ui = EMITTED_AS.exec(detail)?.[1] ?? null;
      state = a2ui === null ? "unverified" : wireframed.has(a2ui) ? "wireframe" : "drawn";
      if (a2ui === null) reason = detail || "The emitter does not say what it is emitted as.";
    }
    return {
      id,
      name: asString(c.name) || id,
      description: asString(c.description),
      whenToUse: asString(c.whenToUse),
      whenNotToUse: asString(c.whenNotToUse),
      categories: cats.length ? cats : [OTHER.id],
      state,
      a2ui,
      reason,
      coverage: detail,
    };
  });
}

/** A casualty's written reason, without the "Name: " the profile puts before it. */
function gapReason(detail: string, name: string): string {
  const text = detail.trim();
  const prefix = /^[^:]{1,60}:\s+/.exec(text);
  if (prefix && (!name || prefix[0].toLowerCase().startsWith(name.toLowerCase().split(" ")[0]!))) return text.slice(prefix[0].length);
  return text || "The catalog cannot represent this component.";
}

export type Counts = Record<ComponentState | "all", number>;

export function countsOf(entries: readonly ComponentEntry[]): Counts {
  const counts: Counts = { all: entries.length, drawn: 0, contents: 0, wireframe: 0, gap: 0, unverified: 0 };
  for (const e of entries) counts[e.state]++;
  return counts;
}

/* ------------------------------------------------ specimens ------------------------------------------------ */

type Node = { component: string; props?: Json; text?: unknown; children?: Node[] };

function* nodesOf(node: unknown): Generator<Node> {
  const n = asObject(node);
  if (typeof n.component !== "string") return;
  yield n as unknown as Node;
  if (Array.isArray(n.children)) for (const child of n.children) yield* nodesOf(child);
}

/** A node's path from its surface's root, as child indices. */
export type Path = number[];

/**
 * Where a specimen can come from, most specific first: in each worked example that uses the component (in the contract's
 * order), the component's own subtree, then each ancestor's in turn up to the example's root, so a component that needs
 * what holds it (an input whose label its field carries) can still be shown in its example's own words. Last, the bare
 * component, for one no example uses. Each comes with the path to the component inside it and the example's intent. A
 * candidate that also holds another overlay (which would be drawn open over the component) comes after the others.
 */
export interface SpecimenCandidate {
  root: Node;
  /** The component inside `root`. */
  at: Path;
  /** The worked example it is taken from, or null for the bare component. */
  example: { id: string; name: string; intent: string } | null;
}

export function specimenCandidates(contract: unknown, id: string): SpecimenCandidate[] {
  const out: SpecimenCandidate[] = [];
  const examples = Array.isArray(asObject(contract).examples) ? (asObject(contract).examples as unknown[]) : [];
  const overlays = overlaysOf(contract);
  for (const raw of examples) {
    const example = asObject(raw);
    const exampleRoot = asObject(asObject(example.surface).root);
    const path = pathTo(exampleRoot, id);
    if (!path) continue;
    const meta = { id: asString(example.id), name: asString(example.name) || asString(example.id), intent: asString(example.intent) || asString(asObject(example.surface).intent) };
    for (let depth = path.length; depth >= 0; depth--) {
      const holder = nodeAt(exampleRoot, path.slice(0, depth));
      if (holder) out.push({ root: structuredClone(holder) as Node, at: path.slice(depth), example: meta });
    }
  }
  // A specimen shows its component: one whose subtree also holds another overlay (a card holding an open dialog) is
  // drawn covered by it, so such candidates come after every other, in the same order among themselves.
  const covered = (c: SpecimenCandidate) => holdsOverlay(c.root as Json, c.at, overlays);
  const ordered = [...out.filter((c) => !covered(c)), ...out.filter(covered)];
  ordered.push({ root: { component: id }, at: [], example: null });
  return ordered;
}

/** The components the contract files under its `overlay` category, if it declares one. */
function overlaysOf(contract: unknown): Set<string> {
  const out = new Set<string>();
  if (!("overlay" in asObject(asObject(contract).categories))) return out;
  for (const [cid, raw] of Object.entries(asObject(asObject(contract).components))) {
    const cats = asObject(raw).categories;
    if (Array.isArray(cats) && cats.includes("overlay")) out.add(cid);
  }
  return out;
}

/** Whether `node` holds an overlay anywhere other than at `at` (the specimen's own component). */
function holdsOverlay(node: Json, at: Path, overlays: ReadonlySet<string>, here: Path = []): boolean {
  const self = here.length === at.length && here.every((v, i) => v === at[i]);
  if (!self && typeof node.component === "string" && overlays.has(node.component)) return true;
  const children = Array.isArray(node.children) ? node.children : [];
  return children.some((child, i) => holdsOverlay(asObject(child), at, overlays, [...here, i]));
}

function pathTo(node: Json, id: string): Path | null {
  if (typeof node.component !== "string") return null;
  if (node.component === id) return [];
  const children = Array.isArray(node.children) ? node.children : [];
  for (let i = 0; i < children.length; i++) {
    const rest = pathTo(asObject(children[i]), id);
    if (rest) return [i, ...rest];
  }
  return null;
}

function nodeAt(node: Json, path: Path): Json | null {
  let at: Json | null = node;
  for (const i of path) at = Array.isArray(at?.children) ? asObject((at!.children as unknown[])[i]) : null;
  return at && typeof at.component === "string" ? at : null;
}

/** The first worked example's subtree rooted at the component, in the contract's example order. */
export function exampleNode(contract: unknown, id: string): Node | null {
  const first = specimenCandidates(contract, id)[0]!;
  return first.example ? first.root : null;
}

/** A candidate as a surface: the design system's own surface envelope around it, under its example's intent. */
export function candidateSurface(contract: unknown, candidate: SpecimenCandidate): Json {
  const examples = asObject(contract).examples;
  const first = Array.isArray(examples) ? asObject(asObject(examples[0]).surface) : {};
  const intents = asObject(contract).intents;
  const anyIntent = Array.isArray(intents) ? asString(asObject(intents[0]).id) : "";
  return {
    dspackSurface: asString(first.dspackSurface) || "0.1",
    system: asString(first.system) || asString(asObject(contract).name),
    intent: candidate.example?.intent || anyIntent,
    root: candidate.root,
  };
}

/** The surface of a specimen with the component inside it given one variant. */
export function withVariant(surface: Json, at: Path, value: string): Json {
  const root = structuredClone(asObject(surface.root)) as Json;
  const node = nodeAt(root, at);
  if (node) node.props = { ...asObject(node.props), variant: value };
  return { ...surface, root };
}

/** A component's declared variants, in the contract's order, with their descriptions where it gives them. */
export function variantsOf(contract: unknown, id: string): Array<{ value: string; description: string }> {
  const prop = asObject(asObject(asObject(asObject(asObject(contract).components)[id]).props).variant);
  const values = Array.isArray(prop.values) ? prop.values : Array.isArray(prop.enum) ? prop.enum : [];
  return values
    .map((v) => (typeof v === "string" ? { value: v, description: "" } : { value: asString(asObject(v).value), description: asString(asObject(v).description) }))
    .filter((v) => v.value);
}

/** The component's declared default variant, where it declares one. */
export function defaultVariantOf(contract: unknown, id: string): string {
  return asString(asObject(asObject(asObject(asObject(asObject(contract).components)[id]).props).variant).default);
}

/**
 * Group variants by what the profile emits for them: variants whose specimens emit the same messages are one treatment
 * to the catalog. `emitted(value)` returns the specimen's emitted messages for a variant, or null when it is refused.
 * The order is the contract's; each group is named by its variants, the default first where it is in the group.
 */
export function emittedTreatments(variants: readonly string[], emitted: (value: string) => readonly unknown[] | null): Array<{ variants: string[]; key: string | null }> {
  const groups: Array<{ variants: string[]; key: string | null }> = [];
  for (const value of variants) {
    const messages = emitted(value);
    const key = messages ? JSON.stringify(messages) : null;
    const same = key === null ? undefined : groups.find((g) => g.key === key);
    if (same) same.variants.push(value);
    else groups.push({ variants: [value], key });
  }
  return groups;
}

/* ------------------------------------------------ rules ------------------------------------------------ */

export interface RuleView {
  id: string;
  type: string;
  severity: string;
  rationale: string;
  intents: string[];
  raw: Json;
}

const rulesIn = (contract: unknown): RuleView[] =>
  (Array.isArray(asObject(contract).rules) ? (asObject(contract).rules as unknown[]) : []).map((r) => {
    const rule = asObject(r);
    const intents = asObject(rule.appliesTo).intents;
    return {
      id: asString(rule.id),
      type: asString(rule.type),
      severity: asString(rule.severity),
      rationale: asString(rule.rationale),
      intents: Array.isArray(intents) ? intents.filter((x): x is string => typeof x === "string") : [],
      raw: rule,
    };
  });

export const allRules = rulesIn;

/** The ids a rule names as components: the one it is about, those it requires or forbids, and their parts. */
function namedIn(rule: Json): string[] {
  const ids: string[] = [];
  const add = (v: unknown) => {
    if (typeof v === "string") ids.push(v.split(".")[0]!);
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === "object" && typeof (v as Json).id === "string") ids.push(String((v as Json).id).split(".")[0]!);
  };
  for (const key of ["component", "require", "forbid", "within", "forbiddenDescendants"]) add(rule[key]);
  return ids;
}

/**
 * The rules that apply to a component: those that name it, and those that select it by one of its categories. A rule
 * that names one of its parts (`alert-dialog-cancel`) is the component's own when the part is listed under it.
 */
export function rulesFor(contract: unknown, id: string): RuleView[] {
  const c = asObject(asObject(asObject(contract).components)[id]);
  const cats = new Set(Array.isArray(c.categories) ? (c.categories as string[]) : []);
  const subs = asObject(c.composition).subComponents;
  const parts = new Set((Array.isArray(subs) ? subs : []).map((p) => asString(asObject(p).id)).filter(Boolean));
  return rulesIn(contract).filter((r) => {
    const named = namedIn(r.raw);
    if (named.includes(id) || named.some((n) => parts.has(n))) return true;
    const subs = r.raw.requiredSubComponents;
    if (Array.isArray(subs) && subs.some((s) => parts.has(asString(asObject(s).id)))) return true;
    const byCategory = [r.raw.requiredCategories, r.raw.forbiddenCategories].flatMap((v) => (Array.isArray(v) ? v : []));
    return byCategory.some((x) => typeof x === "string" && cats.has(x));
  });
}

/** The first sentence of a text: a rule's meaning, an intent's summary. */
export function firstSentence(text: string): string {
  const t = text.trim();
  const m = /^(.+?[.!?])(\s|$)/.exec(t);
  return m ? m[1]! : t;
}

export interface IntentView {
  id: string;
  name: string;
  description: string;
  rules: RuleView[];
}

/** The contract's intents, each with the rules that apply to it, in the contract's order. */
export function intentsOf(contract: unknown): IntentView[] {
  const rules = rulesIn(contract);
  return (Array.isArray(asObject(contract).intents) ? (asObject(contract).intents as unknown[]) : []).map((raw) => {
    const i = asObject(raw);
    const id = asString(i.id);
    return { id, name: asString(i.name) || id, description: asString(i.description), rules: rules.filter((r) => r.intents.includes(id)) };
  });
}

/** Rules that apply to every screen: those no intent limits. */
export const everyScreenRules = (contract: unknown): RuleView[] => rulesIn(contract).filter((r) => r.intents.length === 0);

/* ------------------------------------------------ behaviour ------------------------------------------------ */

export type Behaviour = { kind: "collects" | "typed" | "sends" | "shown" | "presents"; words: string };

/**
 * What a drawn component does, read from the catalog the project emits and the renderer's own words for a control it
 * shows but does not operate (C5's presentation mode). A component whose catalog entry binds a value collects it, unless
 * it is the text field a composition cannot take typed input from (PA-3): that one can be typed into, and no more; one
 * with an action sends it, and does nothing here but say what it would send; a control drawn for what it shows is not
 * operable; everything else presents.
 */
export function behaviourOf(catalog: unknown, a2ui: string | null, shownWords: string | undefined, component?: string): Behaviour | null {
  if (!a2ui) return null;
  const entry = asObject(asObject(asObject(catalog).components)[a2ui]);
  // The entry's own properties, and those of each schema it is made of (`allOf`).
  const parts = [entry, ...(Array.isArray(entry.allOf) ? entry.allOf.map(asObject) : [])];
  const props: Json = Object.assign({}, ...parts.map((p) => asObject(p.properties)));
  const flat = JSON.stringify(asObject(asObject(catalog).components)[a2ui] ?? {});
  if (shownWords) return { kind: "shown", words: `Shown, not operable: it shows ${shownWords}, and a person cannot change it here.` };
  if (/"value"\s*:\s*\{[^{}]*"\$ref"\s*:\s*"[^"]*Dynamic/.test(flat) || "value" in props)
    return component === UNCOLLECTED_FIELD ? { kind: "typed", words: UNCOLLECTED.component } : { kind: "collects", words: "Collects a value: what is entered is bound to the screen’s data." };
  if (/"action"\s*:/.test(flat)) return { kind: "sends", words: "Sends an action when pressed. In Composer it only says what it would send." };
  // A selection state the catalog carries as a plain boolean (no binding, no action) is delivered, not chosen: the
  // component looks choosable, and nothing is collected from it.
  const delivered = Object.entries(props).some(([name, p]) => /^(is)?(selected|checked|pressed)$/i.test(name) && asObject(p).type === "boolean");
  if (delivered) return { kind: "shown", words: "Shows whether it is selected, as the screen’s data says; choosing it here collects nothing." };
  return { kind: "presents", words: "Presents content; it takes no input." };
}

/* ------------------------------------------------ in use ------------------------------------------------ */

/** Whether a surface uses the component anywhere. */
export function surfaceUses(surface: unknown, id: string): boolean {
  for (const node of nodesOf(asObject(surface).root)) if (node.component === id) return true;
  return false;
}

/**
 * Whether a composition's template uses the component in any of its states: a node of it anywhere, inside loops and
 * conditions too.
 */
export function compositionUses(definition: unknown, id: string): boolean {
  const states = asObject(definition).states;
  const visit = (child: unknown): boolean => {
    const c = asObject(child);
    if (c.component === id) return true;
    const kids = [c.children, c.else].flatMap((k) => (Array.isArray(k) ? k : []));
    return kids.some(visit);
  };
  return Array.isArray(states) && states.some((s) => visit(asObject(s).template));
}
