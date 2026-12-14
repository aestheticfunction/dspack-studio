/**
 * Compositions: making a composition from a screen kept in Build (A3; docs/repositioning/d1-publication/v5/CONVERSION.md,
 * as amended by the owner's decisions A3-I = I1 and A3-D = D1, functional/A3.md). Modelled on block promotion
 * (promotion.ts): a pure function from what is stored and what the caller knows to either a refusal, with its reasons,
 * or a new draft with an honest report. It calls no model, draws nothing and stores nothing.
 *
 * - The draft is an ordinary composition definition: version 1, no data, one state always shown whose template is the
 *   screen's root, node for node. No field is added to the schema, and the loader decides whether it loads.
 * - Nothing is inferred from how the screen looks. A typed field is declared only on a node a composition can bind
 *   today (the loader's rule: a `text-input` with a literal id); an action only on a button or an alert dialog with
 *   a literal id that the screen's own emission sends from. Data fields, repeats, what an action carries and any
 *   approval are the designer's, afterwards.
 * - What a screen sends is read from its emission (`facts.sends`), never from a component's name: the emitter folds
 *   a dialog's trigger into its dialog and names a part without an id from its label.
 * - Nothing is invented or rewritten: a part without an id is reported, and a screen whose parts share an id is
 *   refused, never renamed (A3-D = D1).
 * - A shadcn/ui text field is the contract's `input`, which a typed input cannot bind today. It is carried as it is
 *   and listed with the controls whose value is not sent (A3-I = I1).
 */
import { slug } from "@aestheticfunction/dspack-emit";
import { sha256Hex } from "../blocks/digest";
import { stateIdFor } from "./load";
import type { ActionSpec, CompositionDefinition, InputSpec } from "./schema";

type Json = Record<string, any>;

/** The longest a typed field can be when the design system's contract gives no limit: set by the conversion, and said so. */
export const CONVERSION_INPUT_LIMIT = 120;
/** The form of a source surface's digest: a definition hash's form (apps/authority/src/engine.ts HASH_ALG). */
export const CONVERSION_DIGEST_FORM = "sha256:loader-json/1";
export const CONVERSION_EXAMPLE = { id: "as-kept-from-build", title: "As kept from Build" } as const;

/** A screen as the project stores it: one of its contract's examples. */
export interface ConversionScreen {
  id: string;
  name: string;
  intent: string;
  prompt?: string;
  description?: string;
  surface: unknown;
}

/** One emitted component that sends an action, read from the screen's own emission: never guessed from a name. */
export interface ConversionSender {
  /** The catalog component ("Button", "AlertDialog"). */
  component: string;
  /** The action it sends. */
  action: string;
}

/** What the caller knows that the screen's stored form does not say. The conversion draws and stores nothing itself. */
export interface ConversionFacts {
  /** The design system's contract: a text field's limit and date type are read from it. */
  contract: Json;
  /** The composition ids the project already uses. */
  taken: Iterable<string>;
  /** The names the project's compositions already have. A draft whose name is among them gets a number (section 5). */
  names?: Iterable<string>;
  /** Whether the screen passes the design system's rules now, by the caller's own lint and emission. */
  rules: { ok: true } | { ok: false; reason: string; casualties: string[] };
  /** The block the project's own record proves the screen was built from, if any. */
  block: { id: string; name: string } | null;
  /** Every component of the screen's emission that sends an action. */
  sends: ConversionSender[];
  /** The component names the caller's renderer draws as a wireframe, of those this screen uses. */
  wireframed: string[];
  /** Parts the caller's renderer does not draw that hold something that sends an action. */
  undrawn: Array<{ part: string; actions: string[] }>;
}

export type ConversionRefusal =
  | { kind: "block"; block: { id: string; name: string } }
  | { kind: "rules"; reason: string; casualties: string[] }
  | { kind: "radio-group"; count: number }
  /**
   * Literal ids used by more than one part (A3-D = D1), and ids that would be one id once emitted. `tabs`: every shared
   * id is inside a Tabs, where the design system gives a tab and its panel one id by design.
   */
  | { kind: "shared-ids"; ids: string[]; emittedAlike: Array<[string, string]>; tabs?: true }
  | { kind: "undrawn"; parts: string[] };

export interface ConversionReport {
  /** How many parts the layout has. */
  parts: number;
  cut: { name: boolean; summary: boolean };
  /** The screen's name was already a composition's, so this draft's name carries a number. */
  renamed: boolean;
  /** The draft's name. */
  name: string;
  inputs: Array<{ name: string; node: string; label: string; kind: "text" | "date"; maxLength: number; limit: "contract" | "conversion"; private: boolean }>;
  actions: Array<{ name: string; node: string; label: string; consequential: boolean }>;
  /** Controls carried as they are drawn, whose value no action sends. `typedInputLater`: a text field that cannot take typed input in a composition yet (A3-I = I1). */
  notSent: Array<{ component: string; label: string; value: string; typedInputLater: boolean }>;
  /** Parts that send an action and have no id, so nothing declares them. */
  undeclared: Array<{ kind: "button" | "confirmation" | "other"; label: string; action: string }>;
  /** Text fields that could take typed input, without an id. */
  fieldsWithoutId: string[];
  /** A declared action that more than one part sends. */
  sameAction: Array<{ action: string; label: string; count: number; buttons: boolean }>;
  /** Buttons with an id that send nothing as they are drawn: no action is declared for them. */
  silent: Array<{ node: string; label: string }>;
  /**
   * Rows written one by one: the same shape more than once under one part ("layout"), or a list written into a value.
   * `texts`: the components in a layout row that hold their words as the node's own text. `fixedText`: those of them
   * whose text the caller's template editor cannot set, so it cannot be chosen from data there (the caller's to say;
   * absent, every text in the row can be).
   */
  rows: Array<{ component: string; count: number; where: "layout" | "value"; texts?: string[]; fixedText?: string[] }>;
  wireframed: string[];
  /** As far as the report can tell: nothing sends an undeclared action and no action has two senders. The draft's own checks decide. */
  checksCanPass: boolean;
}

export type ConversionResult = { made: false; refusals: ConversionRefusal[] } | { made: true; definition: CompositionDefinition; report: ConversionReport };

/**
 * The report in words, by group. The dialog and the draft's Inspector head each group the same way: "What carries
 * over", "Drawn, but not sent", "Left for you to author", "Drawn as a wireframe", "Checks and approval" and "When
 * agents use it".
 */
export interface ConversionWords {
  carried: string[];
  /** Controls whose value cannot be sent under today's rules. */
  notSent: string[];
  /** What the designer can still author in Compositions. */
  authoring: string[];
  /** What the workspace draws as a wireframe: not yet what an agent's renderer will show. */
  wireframe: string[];
  /** What stands before its checks pass, and that approval is a separate step. */
  approval: string[];
  /** What agents may not run, and what is kept private, when agents use it. */
  agents: string[];
}

/**
 * A draft as it stands, read by the workspace from the draft's own declarations and its own emission, for its Inspector
 * (CONVERSION.md section 10). Never given at conversion: there, the report's own actions and typed fields are the
 * draft's.
 */
export interface ConversionDraftStanding {
  /**
   * The draft's data fields, one by one (A4): what each is, and whether anything reads it. For a list: whether anything
   * is repeated for it, and which of its items' fields nothing reads. None: the draft declares no data field.
   */
  fields: DataFieldStanding[];
  /** What reads a value the draft does not declare, in the caller's words for the place, with the path as written. */
  dangling?: Array<{ where: string; path: string }>;
  /** Examples whose values do not fit the declared fields, with why, in the caller's words. */
  examples?: Array<{ title: string; problems: string[] }>;
  /** Texts that need a value a use may leave out (A4 review S2), one per text and field, with the examples that give none. */
  optional?: OptionalValueStanding[];
  /** Parts with an id that send an action no declaration of the draft's state claims (the governed attachment's rule). */
  undeclared: Array<{ kind: "button" | "confirmation"; label: string }>;
  /** Parts with an action declared on them that nothing sends as the draft is drawn. */
  unsent: string[];
  /** Text fields drawn with an id that a typed field could bind, with none declared on them. */
  undeclaredFields: string[];
  /** The names of the typed fields an attached action of the state carries. */
  carried: string[];
  /** The governed attachment's verdict on the draft's state (bindings.ts `attach`). */
  attach: { ok: true } | { ok: false; reason: string };
}

/** One declared data field as a draft stands (data-fields.ts `dataFieldStanding`). */
export interface DataFieldStanding {
  name: string;
  kind: "text" | "number" | "boolean" | "list" | "other";
  /** Whether anything reads it: what an element shows, a repeat, when a state is shown, or what an action sends. */
  used: boolean;
  /** A list: whether an element is repeated for each of its items. */
  repeated?: boolean;
  /** A list that is repeated: the fields of its items that nothing reads. */
  unread?: string[];
}

/**
 * Controls a screen can hold whose value no action sends, by the contract's component: what each is called, and what
 * its value is, in the words the template editor's palette and the canvas's note already use (C5, C5b). `later`: the
 * design system's one-line text field, which a typed input cannot bind in a composition yet (A3-I = I1).
 */
const NOT_SENT: Record<string, { what: string; value: string; later?: true }> = {
  input: { what: "text field", value: "what is typed in it", later: true },
  textarea: { what: "long text field", value: "what is typed in it" },
  checkbox: { what: "checkbox", value: "whether it is ticked" },
  switch: { what: "switch", value: "whether it is on" },
  select: { what: "select", value: "what is chosen in it" },
  "selectable-card": { what: "selectable card", value: "whether it is selected" },
};
/** The node a typed input binds (load.ts): the only text field a composition can read today. */
const TYPED_FIELD = "text-input";
/** The nodes an action is declared on (load.ts). */
const ACTION_NODES = new Set(["button", "alert-dialog"]);
/** A radio group: no input kind says what choosing in one sends until C5c's choice kind is built. */
const RADIO_GROUP = "radio-group";

const isNode = (v: unknown): v is Json => !!v && typeof v === "object" && typeof (v as Json).component === "string";
const childrenOf = (n: Json): Json[] => (Array.isArray(n.children) ? (n.children as unknown[]).filter(isNode) : []);
const literalId = (n: Json): string | null => (typeof n.id === "string" && n.id ? n.id : null);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

interface Site {
  node: Json;
  parent: Json | null;
}

function walk(root: Json): Site[] {
  const out: Site[] = [];
  const visit = (node: Json, parent: Json | null) => {
    out.push({ node, parent });
    for (const c of childrenOf(node)) visit(c, node);
  };
  visit(root, null);
  return out;
}

const humanize = (component: string) => component.replace(/-/g, " ");

/** The design system's Tabs: a tab and its panel are joined by one id (the shadcn/ui profile's Tabs, by design). */
const TABS = "tabs";

/** Whether every part that has one of these ids is inside a Tabs. */
function sharedInTabs(root: Json, ids: readonly string[]): boolean {
  if (ids.length === 0) return false;
  const want = new Set(ids);
  let all = true;
  const visit = (node: Json, inTabs: boolean) => {
    const id = literalId(node);
    if (id && want.has(id) && !inTabs) all = false;
    for (const c of childrenOf(node)) visit(c, inTabs || node.component === TABS);
  };
  visit(root, false);
  return all;
}

/** What a person would call a part: its own words, else its label beside it, else what it holds. Never an invented name. */
function labelOf(node: Json, parent: Json | null): string {
  const props = (node.props ?? {}) as Json;
  const own = str(node.text) ?? str(props.label) ?? str(props.title);
  if (own) return own;
  const beside = parent ? childrenOf(parent).filter((c) => c !== node && /(^|-)label$/.test(String(c.component)) && str(c.text)) : [];
  const forIt = beside.find((c) => literalId(node) && (c.props as Json | undefined)?.htmlFor === node.id) ?? (beside.length === 1 || !literalId(node) ? beside[0] : undefined);
  if (forIt) return str(forIt.text)!;
  const inside = walk(node).slice(1);
  const title = inside.find((s) => /-title$/.test(String(s.node.component)) && str(s.node.text)) ?? inside.find((s) => str(s.node.text) || str((s.node.props as Json | undefined)?.label));
  if (title) return str(title.node.text) ?? str((title.node.props as Json).label)!;
  return str(props["aria-label"]) ?? str(props.placeholder) ?? literalId(node) ?? humanize(String(node.component));
}

/** "check-in" -> "checkIn", unique among the names given: the name declaring the field in Compositions would give it. */
function inputName(nodeId: string, taken: readonly string[]): string {
  const base = nodeId.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()).replace(/[^a-zA-Z0-9]/g, "") || "field";
  const start = /^[a-z]/.test(base) ? base : `field${base}`;
  let name = start;
  for (let n = 2; taken.includes(name); n++) name = `${start}${n}`;
  return name;
}

/** A composition id from a screen's name, unique among the ids taken: the id a blank composition of that name gets. */
function mintId(name: string, taken: Iterable<string>): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^[^a-z]+/, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "composition";
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** At most `max` characters, cut on a word where there is one. */
function cutOnWord(text: string, max: number): { text: string; cut: boolean } {
  if (text.length <= max) return { text, cut: false };
  const head = text.slice(0, max + 1);
  const at = head.lastIndexOf(" ");
  return { text: (at > 0 ? head.slice(0, at) : text.slice(0, max)).trimEnd(), cut: true };
}

/** A name no composition here has: the name itself, else the name and the first free number, still within 80 characters. */
function uniqueName(name: string, names: Iterable<string>): { text: string; renamed: boolean } {
  const same = (x: string) => x.trim().replace(/\s+/g, " ").toLowerCase();
  const used = new Set([...names].map(same));
  if (!used.has(same(name))) return { text: name, renamed: false };
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const text = `${cutOnWord(name, 80 - suffix.length).text}${suffix}`;
    if (!used.has(same(text))) return { text, renamed: true };
  }
}

/** The contract's own limit for a text field, where it declares one: the field's value, else the declared default. */
function contractLimit(contract: Json, node: Json): number | null {
  const declared = contract.components?.[TYPED_FIELD]?.props?.maxLength;
  if (!declared || typeof declared !== "object") return null;
  const within = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 500;
  const own = (node.props as Json | undefined)?.maxLength;
  return within(own) ? own : within(declared.default) ? declared.default : null;
}

/** Whether the contract has a date field and this node is one. */
function isDateField(contract: Json, node: Json): boolean {
  const type = contract.components?.[TYPED_FIELD]?.props?.type;
  return Array.isArray(type?.values) && type.values.includes("date") && (node.props as Json | undefined)?.type === "date";
}

/** A node's shape, for telling rows written one by one: its components, all the way down, without their words. */
const shapeOf = (n: Json): string => `${String(n.component)}(${childrenOf(n).map(shapeOf).join(",")})`;
const holdsControl = (n: Json): boolean => walk(n).some((s) => s.node.component in NOT_SENT || s.node.component === TYPED_FIELD || s.node.component === RADIO_GROUP);

function rowsOf(sites: readonly Site[]): ConversionReport["rows"] {
  const out: ConversionReport["rows"] = [];
  for (const { node } of sites) {
    const counted = new Map<string, { component: string; count: number; texts: Set<string> }>();
    for (const c of childrenOf(node)) {
      if (childrenOf(c).length === 0 || holdsControl(c)) continue;
      const shape = shapeOf(c);
      const seen = counted.get(shape) ?? { component: String(c.component), count: 0, texts: new Set<string>() };
      seen.count += 1;
      for (const s of walk(c)) if (s.node.text !== undefined) seen.texts.add(String(s.node.component));
      counted.set(shape, seen);
    }
    for (const g of counted.values()) if (g.count >= 2) out.push({ component: g.component, count: g.count, where: "layout", texts: [...g.texts].sort() });
    for (const value of Object.values((node.props ?? {}) as Json)) {
      if (Array.isArray(value) && value.length >= 2 && value.every((v) => v && typeof v === "object" && !Array.isArray(v))) out.push({ component: String(node.component), count: value.length, where: "value" });
    }
  }
  return out;
}

/**
 * The rows a draft's own templates still write one by one, in every state (A4). Read from the template, not from what
 * an example draws: an element repeated for each item of a list is one row written once, however many items are drawn,
 * and what is inside a repeat or a condition is not counted.
 */
export function templateRows(c: CompositionDefinition): ConversionReport["rows"] {
  return c.states.flatMap((s) => (isNode(s.template) ? rowsOf(walk(s.template as unknown as Json)) : []));
}

/** What a part without an id is called from the action its emission sends: the part itself, else the words that named it. */
function senderLabels(sites: readonly Site[], senders: readonly ConversionSender[]): string[] {
  const free = sites.filter((s) => !literalId(s.node));
  const claimed = new Set<Json>();
  return senders.map((sender) => {
    const itself = free.find((s) => !claimed.has(s.node) && slug(String(str(s.node.text) ?? s.node.component)) === sender.action);
    if (itself) {
      claimed.add(itself.node);
      return labelOf(itself.node, itself.parent);
    }
    const named = sites.find((s) => str(s.node.text) && slug(str(s.node.text)!) === sender.action);
    if (named) return str(named.node.text)!;
    const words = sender.action.replace(/_/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
  });
}

/**
 * Make a draft composition from a kept screen, or say why not.
 *
 * Refusals, all that apply, in one order: built from a block (alone: "From a block" is its path); does not pass the
 * design system's rules now; holds a radio group; parts that share an id; an action-bearing part that is not drawn.
 */
export function convertScreen(screen: ConversionScreen, facts: ConversionFacts): ConversionResult {
  if (facts.block) return { made: false, refusals: [{ kind: "block", block: { ...facts.block } }] };
  const root = (screen.surface as Json | null)?.root;
  if (!isNode(root)) return { made: false, refusals: [{ kind: "rules", reason: "the screen has no layout", casualties: [] }] };
  const sites = walk(root);

  const refusals: ConversionRefusal[] = [];
  if (!facts.rules.ok) refusals.push({ kind: "rules", reason: facts.rules.reason, casualties: [...facts.rules.casualties] });
  const radios = sites.filter((s) => s.node.component === RADIO_GROUP).length;
  if (radios > 0) refusals.push({ kind: "radio-group", count: radios });
  const seen = new Map<string, number>();
  for (const s of sites) {
    const id = literalId(s.node);
    if (id) seen.set(id, (seen.get(id) ?? 0) + 1);
  }
  const shared = [...seen].filter(([, n]) => n > 1).map(([id]) => id);
  const bySlug = new Map<string, string>();
  const alike: Array<[string, string]> = [];
  for (const id of seen.keys()) {
    const other = bySlug.get(slug(id));
    if (other !== undefined) alike.push([other, id]);
    else bySlug.set(slug(id), id);
  }
  if (shared.length > 0 || alike.length > 0) refusals.push({ kind: "shared-ids", ids: shared, emittedAlike: alike, ...(alike.length === 0 && sharedInTabs(root, shared) ? { tabs: true as const } : {}) });
  if (facts.rules.ok && facts.undrawn.length > 0) refusals.push({ kind: "undrawn", parts: [...new Set(facts.undrawn.map((u) => u.part))] });
  if (refusals.length > 0) return { made: false, refusals };

  const kept = cutOnWord(screen.name.trim().replace(/\s+/g, " ") || screen.id, 80);
  const name = { ...kept, ...uniqueName(kept.text, facts.names ?? []) };
  const described = str(screen.description) ?? str(screen.prompt);
  const summary = described ? cutOnWord(described, 240) : { text: cutOnWord(`${name.text}, made from a screen kept in Build.`, 240).text, cut: false };
  const state = stateIdFor(screen.intent);
  const sent = new Map<string, number>();
  for (const s of facts.sends) sent.set(s.action, (sent.get(s.action) ?? 0) + 1);

  const inputs: InputSpec[] = [];
  const actions: ActionSpec[] = [];
  const report: ConversionReport = { parts: sites.length, cut: { name: name.cut, summary: summary.cut }, renamed: name.renamed, name: name.text, inputs: [], actions: [], notSent: [], undeclared: [], fieldsWithoutId: [], sameAction: [], silent: [], rows: rowsOf(sites), wireframed: [...new Set(facts.wireframed)].sort(), checksCanPass: true };

  for (const { node, parent } of sites) {
    const component = String(node.component);
    const id = literalId(node);
    const label = labelOf(node, parent);
    if (component === TYPED_FIELD) {
      if (!id) {
        report.fieldsWithoutId.push(label);
        continue;
      }
      const limit = contractLimit(facts.contract, node);
      const kind = isDateField(facts.contract, node) ? "date" : "text";
      // Safeguards R4 (authority/safety.ts): a field drawn as a password holds a secret, so its input is private.
      const secret = (node.props as Json | undefined)?.type === "password";
      const input: InputSpec = { name: inputName(id, inputs.map((i) => i.name)), node: id, kind, maxLength: limit ?? CONVERSION_INPUT_LIMIT, ...(secret ? { sensitive: true } : {}) };
      inputs.push(input);
      report.inputs.push({ name: input.name, node: id, label, kind, maxLength: input.maxLength, limit: limit === null ? "conversion" : "contract", private: secret });
    } else if (component in NOT_SENT) {
      const control = NOT_SENT[component]!;
      report.notSent.push({ component, label, value: control.value, typedInputLater: !!control.later });
    } else if (ACTION_NODES.has(component) && id) {
      const action = slug(id);
      if (!sent.has(action)) {
        report.silent.push({ node: id, label });
        continue;
      }
      const consequential = component === "alert-dialog";
      actions.push({ name: action, node: id, states: [state], ...(consequential ? { consequential: true } : {}) });
      report.actions.push({ name: action, node: id, label, consequential });
    }
  }

  const declared = new Set(actions.map((a) => a.name));
  const loose = facts.sends.filter((s) => !declared.has(s.action));
  const labels = senderLabels(sites, loose);
  report.undeclared = loose.map((s, i) => ({ kind: s.component === "Button" ? "button" : s.component === "AlertDialog" ? "confirmation" : "other", label: labels[i]!, action: s.action }));
  report.sameAction = report.actions
    .filter((a) => (sent.get(a.name) ?? 0) > 1)
    .map((a) => ({ action: a.name, label: a.label, count: sent.get(a.name)!, buttons: facts.sends.filter((s) => s.action === a.name).every((s) => s.component === "Button") }));
  report.checksCanPass = report.undeclared.length === 0 && report.sameAction.length === 0;

  const definition = {
    id: mintId(name.text, facts.taken),
    version: 1,
    status: "draft",
    name: name.text,
    summary: summary.text,
    parameters: [],
    data: [],
    inputs,
    actions,
    states: [{ id: state, purpose: screen.intent, guard: { always: true }, template: structuredClone(root) }],
    scenarios: [{ id: CONVERSION_EXAMPLE.id, title: CONVERSION_EXAMPLE.title, data: {}, expect: "ok" }],
  } as unknown as CompositionDefinition;
  return { made: true, definition, report };
}

const quoted = (s: string) => `“${s}”`;
/** "a", "a and b", "a, b and c". */
function listed(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The one sentence for an action check the draft fails, in the dialog and the Inspector alike. */
export const CONVERSION_CHECKS_FAIL = "Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.";
/** The same, when the governed attachment refuses the draft's actions for another reason (a payload, a carried field). */
const CHECKS_FAIL_OTHER = "Its checks cannot pass with its actions declared as they are now; its Checks tab says why. It cannot be approved until they pass.";
const ACTION_REFUSAL = /does not declare|expected exactly one dispatching component/;

/** "it" or "them", "is" or "are": the pronoun and verb for one or several things named. */
const them = (n: number) => (n === 1 ? { it: "it", is: "is", has: "has", own: "its" } : { it: "them", is: "are", has: "have", own: "their" });

/** "customerName" -> "Customer name": a declared field as a designer reads it, wherever it is named. */
export const dataFieldWords = (name: string): string => {
  const w = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_.-]+/g, " ").toLowerCase();
  return w.charAt(0).toUpperCase() + w.slice(1);
};

/**
 * A text that shows a value a use may leave out, where nothing in its state or template ensures it is there (A4 review
 * S2; data-fields.ts `optionalValueUses`). The field is optional in its declaration; this use of it is not: the
 * expander refuses a join with a part that evaluates to nothing, so the surface cannot be drawn without the value.
 */
export interface OptionalValueStanding {
  path: string;
  field: string;
  item?: string;
  /** Where the text is, in the caller's words ("the text of the text “title”"). */
  where: string;
  /** "joined": with other text; "number": a number shown as text; "alone": a join of this one part. */
  use: "joined" | "number" | "alone";
  /** The examples that give no value for it, so cannot be drawn. */
  missingIn: string[];
}

/** "“Subtitle”", "“Selection name”", "“Note” of each item of “Rooms”". */
export function optionalValueName(o: { path: string; field: string; item?: string }): string {
  if (o.item) return `${quoted(dataFieldWords(o.item))} of each item of ${quoted(dataFieldWords(o.field))}`;
  const [head = "", ...rest] = o.path.split(".");
  return quoted([dataFieldWords(head), ...rest.map((r) => dataFieldWords(r).toLowerCase())].join(" "));
}

const OPTIONAL_USE: Record<OptionalValueStanding["use"], string> = { joined: "joins it with other text", number: "shows it as a number", alone: "joins it into its text" };

/** Optional in the declaration, needed by this use: "“Subtitle” is optional, but ‹where› joins it with other text, so it needs a value to be drawn". */
export function optionalValueWhy(o: Pick<OptionalValueStanding, "path" | "field" | "item" | "where" | "use">): string {
  return `${optionalValueName(o)} is optional, but ${o.where} ${OPTIONAL_USE[o.use]}, so it needs a value to be drawn`;
}

/** The one line a draft without data fields gets: its text is fixed, and where a data field is added. Guidance only. */
export const CONVERSION_NO_DATA = "Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing.";

/**
 * What a draft's data fields leave to author, field by field, and what its examples leave for the checks. Read from the
 * definition alone, so it holds for a draft of any number of states.
 */
export function dataWords(standing: Pick<ConversionDraftStanding, "fields" | "dangling" | "examples" | "optional">): { authoring: string[]; approval: string[] } {
  const authoring: string[] = [];
  if (standing.fields.length === 0) authoring.push(CONVERSION_NO_DATA);
  for (const f of standing.fields) {
    const name = quoted(dataFieldWords(f.name));
    if (f.kind === "list") {
      if (!f.repeated) authoring.push(`The list ${name} does not repeat anything yet. Select one row, choose “Repeat for each item”, then choose the item’s fields for the row’s text.`);
      else if ((f.unread ?? []).length > 0) {
        const t = them(f.unread!.length);
        authoring.push(`Nothing reads ${listed(f.unread!.map((u) => quoted(dataFieldWords(u))))} of each item of ${name} yet. Choose ${t.it} for text inside the repeated row, or leave ${t.it} if ${f.unread!.length === 1 ? "it is" : "they are"} not meant to be shown.`);
      }
    } else if (!f.used) {
      if (f.kind === "boolean") authoring.push(`The data field ${name} is true or false, and nothing uses it yet. Text cannot show it; an action can send it, under “When pressed”.`);
      else if (f.kind === "other") authoring.push(`The data field ${name} is not used anywhere yet.`);
      else authoring.push(`The data field ${name} is not shown anywhere yet. Select the text it should fill and choose it under “What it shows”, or remove the field.`);
    }
  }
  for (const d of standing.dangling ?? []) authoring.push(`${d.where.charAt(0).toUpperCase()}${d.where.slice(1)} reads ${quoted(d.path)}, which this draft does not declare, so nothing is shown there. Add the data field, or choose other text for it.`);
  const approval = (standing.examples ?? []).map((e) => `The example ${quoted(e.title)} does not fit the data fields: ${e.problems.join("; ")}. Set its values in Examples; its checks cannot pass until they fit.`);
  // A4 review S2: optional in the declaration, needed by this text. Where an example is refused for it, its checks cannot
  // pass (said with them); otherwise a use that draws the text without one would be refused (said as authoring, and not
  // of any example: one may draw without it, where the text is not drawn; the corrections review's SF1).
  const said = new Set<string>();
  for (const o of standing.optional ?? []) {
    const why = optionalValueWhy(o);
    const n = o.missingIn.length;
    const line =
      n === 0
        ? `${why}. A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value.`
        : `The ${n === 1 ? "example" : "examples"} ${listed(o.missingIn.map(quoted))} ${n === 1 ? "gives" : "give"} no value for ${optionalValueName(o)}, so ${n === 1 ? "it" : "they"} cannot be drawn. ${why}. Supply a value in ${n === 1 ? "that example" : "those examples"}, or change how the text uses this field under “What it shows”.`;
    if (said.has(line)) continue;
    said.add(line);
    (n === 0 ? authoring : approval).push(line);
  }
  return { authoring, approval };
}

/** Rows written one by one, with what can be done about them today: never a promise the editor cannot keep. */
function rowWords(rows: ConversionReport["rows"]): string[] {
  const out: string[] = [];
  const layout = rows.filter((r) => r.where === "layout");
  const free = layout.filter((r) => !(r.fixedText ?? []).length);
  const fixed = layout.filter((r) => (r.fixedText ?? []).length > 0);
  const said = (rs: typeof layout) => listed(rs.map((r) => count(r.count, humanize(r.component))));
  if (free.length > 0) out.push(`Rows drawn one by one: ${said(free)}. To draw one for each item of a list instead, add a List data field, select one row and choose “Repeat for each item”, then remove the other rows.`);
  if (fixed.length > 0) {
    const parts = [...new Set(fixed.flatMap((r) => r.fixedText!))].map((c) => `${humanize(c)}s`);
    out.push(`Rows drawn one by one: ${said(fixed)}. A row can be repeated for each item of a List data field, but the words of its ${listed(parts)} cannot be chosen from data in Compositions yet, so every repeated row would show the same words there.`);
  }
  const value = rows.filter((r) => r.where === "value");
  if (value.length > 0) out.push(`Rows written into a value: ${listed(value.map((r) => `${count(r.count, "row")} in a ${humanize(r.component)}`))}. They are that part’s own value, and cannot be repeated for each item of a list yet.`);
  return out;
}

/**
 * The report in a designer's words, in the groups the dialog and the draft's Inspector show: what carried over, what is
 * drawn but not sent, what is left to author, what is drawn as a wireframe, what stands before checks and approval, and
 * what agents may run or keep when they use it.
 *
 * With `draft`, the report is read from a draft as it stands (the workspace's `conversionNeeds`): its own declared
 * actions and typed fields are the report's, and what is undeclared, unsent or not carried is said one by one. A line
 * goes only when what it names is true of the draft no longer.
 *
 * Data fields (A4). A draft with none is told that its text is fixed and where a data field is added; that line is
 * guidance, and text meant to stay the same needs nothing. With fields declared, each is read on its own: a field
 * nothing reads is named until something does, a list until something is repeated for it, and a repeated list's item
 * fields until something reads them. Declaring one field resolves nothing about another. An example whose values do not
 * fit the declared fields is a matter for the checks, and is said with them. A text that needs a value its field's
 * declaration lets a use leave out is said with the examples that give none (checks), or as authoring where all give one.
 */
export function conversionWords(report: ConversionReport, options: { draft?: ConversionDraftStanding } = {}): ConversionWords {
  const draft = options.draft;
  const carried = [`The screen’s name, its purpose and its layout: ${count(report.parts, "part")}, with their text, as they are.`];
  if (report.inputs.length > 0) carried.push(`${count(report.inputs.length, "typed field")}: ${listed(report.inputs.map((i) => quoted(i.label)))}.`);
  if (report.actions.length > 0) carried.push(`${count(report.actions.length, "action")}: ${listed(report.actions.map((a) => quoted(a.label)))}.`);
  carried.push(`One example, ${quoted(CONVERSION_EXAMPLE.title)}, so the draft can be checked at once.`);
  if (report.renamed) carried.push(`It is named ${quoted(report.name)}, because another composition here already has the screen’s name.`);
  if (report.cut.name) carried.push("The name was cut to 80 characters, the longest a composition’s name can be.");
  if (report.cut.summary) carried.push("The summary was cut to 240 characters, the longest a composition’s summary can be.");

  const notSent = report.notSent.map((c) => `${quoted(c.label)} (${NOT_SENT[c.component]?.what ?? humanize(c.component)}): ${c.value} is not sent.${c.typedInputLater ? " A text field from this design system cannot take typed input in a composition yet." : ""}`);

  const data = dataWords(draft ?? { fields: [] });
  const authoring = [...data.authoring, ...rowWords(report.rows)];
  const without = (kind: "button" | "confirmation" | "other") => report.undeclared.filter((u) => u.kind === kind).map((u) => quoted(u.label));
  const buttons = without("button");
  if (buttons.length === 1) authoring.push(`A button without an id: ${buttons[0]}. Give it an id in Compositions, then declare its action.`);
  if (buttons.length > 1) authoring.push(`Buttons without an id: ${listed(buttons)}. Give each an id in Compositions, then declare its action.`);
  const confirmations = without("confirmation");
  if (confirmations.length === 1) authoring.push(`A confirmation without an id: ${confirmations[0]}. Give it an id in Compositions, then declare its action.`);
  if (confirmations.length > 1) authoring.push(`Confirmations without an id: ${listed(confirmations)}. Give each an id in Compositions, then declare its action.`);
  const others = without("other");
  if (others.length > 0) authoring.push(`${others.length === 1 ? "A part sends" : "Parts send"} an action a composition cannot declare: ${listed(others)}. Only a button or a confirmation can send one, so remove ${others.length === 1 ? "it" : "them"} in Compositions.`);
  // A draft read later: parts given an id whose action is still not declared, and declarations nothing sends.
  const named = (kind: "button" | "confirmation") => (draft?.undeclared ?? []).filter((u) => u.kind === kind).map((u) => quoted(u.label));
  const idButtons = named("button");
  if (idButtons.length > 0) authoring.push(`${listed(idButtons)} ${them(idButtons.length).has} ${idButtons.length === 1 ? "an id" : "ids"}, but no action is declared for ${them(idButtons.length).it}. Declare what ${idButtons.length === 1 ? "it" : "each"} sends in Compositions.`);
  const idConfirmations = named("confirmation");
  if (idConfirmations.length > 0) authoring.push(`The ${idConfirmations.length === 1 ? "confirmation" : "confirmations"} ${listed(idConfirmations)} ${them(idConfirmations.length).has} ${idConfirmations.length === 1 ? "an id" : "ids"}, but no action is declared for ${them(idConfirmations.length).it}. Declare ${idConfirmations.length === 1 ? "it" : "each"} in Compositions.`);
  for (const label of draft?.unsent ?? []) authoring.push(`An action is declared on ${quoted(label)}, but nothing sends it as it is drawn. Remove the declaration in Compositions.`);
  if (report.fieldsWithoutId.length === 1) authoring.push(`A text field without an id: ${quoted(report.fieldsWithoutId[0]!)}. Give it an id in Compositions before it can take typed input.`);
  if (report.fieldsWithoutId.length > 1) authoring.push(`Text fields without an id: ${listed(report.fieldsWithoutId.map(quoted))}. Give each an id in Compositions before it can take typed input.`);
  for (const s of report.sameAction) authoring.push(`${s.count === 2 && s.buttons ? "Two buttons send" : `${s.count} parts send`} the same action, ${quoted(s.label)}. Keep one, or give the other${s.count > 2 ? "s" : ""} ${s.count > 2 ? "their" : "its"} own id.`);
  for (const s of report.silent) authoring.push(`${quoted(s.label)} has an id but sends nothing as it is drawn, so no action is declared for it.`);
  const limited = report.inputs.filter((i) => i.limit === "conversion");
  if (limited.length > 0) authoring.push(`${limited.length === 1 ? "A text field" : "Text fields"} limited to ${CONVERSION_INPUT_LIMIT} characters by the conversion: ${listed(limited.map((i) => quoted(i.label)))}. Change the limit in Compositions.`);
  // Each typed field on its own: drawn with no typed field declared, or declared and carried by no action (S2).
  const bare = (draft?.undeclaredFields ?? []).map(quoted);
  if (bare.length > 0) {
    const t = them(bare.length);
    authoring.push(`${listed(bare)} ${t.is} drawn as ${bare.length === 1 ? "a text field" : "text fields"}, but no typed field is declared on ${t.it}, so what is typed in ${t.it} is not sent. Declare ${bare.length === 1 ? "one" : "them"} in Compositions, or leave ${t.it} if ${bare.length === 1 ? "it is" : "they are"} not meant to be sent.`);
  }
  const sent = new Set(draft?.carried ?? []);
  const uncarried = report.inputs.filter((i) => !sent.has(i.name)).map((i) => quoted(i.label));
  if (uncarried.length > 0) authoring.push(`No action sends what is typed in ${listed(uncarried)}. Choose what an action sends in Compositions, or leave ${them(uncarried.length).it} if ${uncarried.length === 1 ? "it is" : "they are"} not meant to be sent.`);

  const wireframe: string[] = [];
  if (report.wireframed.length > 0) wireframe.push(`Drawn as a wireframe: ${listed(report.wireframed)}. ${report.wireframed.length === 1 ? "It is" : "They are"} not yet what an agent’s renderer will show.`);

  // Said when it is made; a draft read later is already a draft, and its Inspector says so itself.
  const approval = draft ? [] : ["It is a draft, version 1. Nothing is approved by making it, and no approval or publication status comes from the screen."];
  approval.push(...data.approval);
  if (draft ? !draft.attach.ok : !report.checksCanPass) approval.push(!draft || draft.attach.ok || ACTION_REFUSAL.test(draft.attach.reason) ? CONVERSION_CHECKS_FAIL : CHECKS_FAIL_OTHER);

  const agents: string[] = [];
  for (const a of report.actions.filter((x) => x.consequential)) agents.push(`Agents cannot run ${quoted(a.label)} until its confirmation step is reviewed.`);
  const undeclaredConfirmations = [...report.undeclared.filter((x) => x.kind === "confirmation"), ...(draft?.undeclared ?? []).filter((x) => x.kind === "confirmation")];
  for (const u of undeclaredConfirmations) agents.push(`Nothing can run the confirmation ${quoted(u.label)} until it is declared. Once it is, agents cannot run it until its confirmation step is reviewed.`);
  for (const i of report.inputs.filter((x) => x.private)) agents.push(`${quoted(i.label)} is drawn as a password, so what a person types in it while the composition is in use is private: it is never recorded. Text already written into the screen is carried as it is.`);
  return { carried, notSent, authoring, wireframe, approval, agents };
}

/**
 * Why a screen is not converted, and what can be done instead, where something can. `way` is "block" when the one real
 * alternative is "From a block"; otherwise there is no step to offer, and the dialog only closes. The dialog is opened
 * from the screen itself, so it never offers to open the screen.
 */
export function conversionRefusalWords(refusal: ConversionRefusal, system: string): { reason: string; offer: string | null; way: "block" | null } {
  switch (refusal.kind) {
    case "block":
      return { reason: `This screen was built from the block ${quoted(refusal.block.name)}. The block already has data fields and examples, and making a composition from the screen would leave them behind.`, offer: "Use “From a block”, which keeps them.", way: "block" };
    case "rules":
      return {
        reason: refusal.casualties.length > 0 ? `It uses ${listed(refusal.casualties)}, which ${system} can’t draw here, so this screen does not pass ${system}’s rules now.` : `This screen does not pass ${system}’s rules now.`,
        offer: null,
        way: null,
      };
    case "radio-group":
      return {
        reason: `This screen holds ${refusal.count === 1 ? "a radio group" : `${refusal.count} radio groups`}. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends.`,
        offer: "Replace it in Build, or wait until compositions can hold a choice between options.",
        way: null,
      };
    case "shared-ids": {
      const said: string[] = [];
      if (refusal.ids.length === 1) said.push(`More than one part of this screen has the id ${quoted(refusal.ids[0]!)}.`);
      if (refusal.ids.length > 1) said.push(`Parts of this screen share the ids ${listed(refusal.ids.map(quoted))}.`);
      for (const [a, b] of refusal.emittedAlike) said.push(`${quoted(a)} and ${quoted(b)} would be one id in a composition.`);
      said.push("A composition needs each id on one part only, so that an action or a typed field is found on exactly one.");
      said.push(refusal.tabs ? `${system}’s Tabs give each tab and its panel the same id by design, so Composer cannot make a composition from this screen as it stands.` : "Composer cannot make a composition from this screen as it stands.");
      return { reason: said.join(" "), offer: null, way: null };
    }
    case "undrawn":
      return { reason: `This screen’s ${listed(refusal.parts)} ${refusal.parts.length === 1 ? "is" : "are"} not drawn yet, so ${refusal.parts.length === 1 ? "its" : "their"} actions cannot be declared.`, offer: null, way: null };
  }
}

/**
 * The digest of a screen's surface as it was converted, in a definition hash's own form: the hex SHA-256 of the JSON
 * text of the value as stored. The same values in another key order are another text, and so another digest.
 */
export async function conversionDigest(surface: unknown): Promise<{ form: typeof CONVERSION_DIGEST_FORM; sha256: string }> {
  return { form: CONVERSION_DIGEST_FORM, sha256: await sha256Hex(JSON.stringify(surface)) };
}
