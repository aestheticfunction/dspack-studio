/**
 * Visual template editing (M1 advanced authoring): what an element shows, its identity, and the component tree,
 * on a draft. The designer's side of composer-core's template.ts.
 *
 * Nothing here is a new schema, expression language or pipeline. Content is the template language that already
 * exists: fixed text, a reference to a declared field ({ $prop }), or text and fields joined ({ $concat }), and a
 * component's props as the contract declares them (enums from its own values). A designer picks; nothing is
 * typed as an expression. Every change is one edit through editDraft, validated by the loader, previewed through
 * the governed pipeline, and invalidates the draft's checks.
 */
import {
  actionNameFor,
  assignId,
  CONTAINERS,
  dependenciesOf,
  findInStructure,
  elementKey,
  idProblem,
  insertNode,
  locate,
  moveNode,
  optionalValueUses,
  optionalValueWhy,
  optionalValueName,
  removeNode,
  renameId,
  structureOf,
  uniqueId,
  type CompositionDefinition,
  type Dependencies,
  type MissingValue,
  type OptionalValueStanding,
  type OptionalValueUse,
  type Position,
  type StructureNode,
} from "@dspack-studio/composer-core/compositions";
import { applyActionChange, applyInputChange, inputNameFor, plainInteractionIssue } from "./interaction";
import { UNCOLLECTED } from "./uncollected-field";

type Json = Record<string, any>;

/** "An option", "A label": a control's name as the subject of a sentence. */
const article = (label: string) => `${/^[aeiou]/i.test(label) ? "An" : "A"} ${label.toLowerCase()}`;

const words = (s: string) => {
  const w = s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_.-]+/g, " ").toLowerCase();
  return w.charAt(0).toUpperCase() + w.slice(1);
};

// ---- The contract's vocabulary -------------------------------------------------------------------------------

export interface PropControl {
  name: string;
  label: string;
  kind: "text" | "enum" | "boolean";
  values?: string[];
  description?: string;
  /** The design system's own value when the prop is not set. */
  default?: unknown;
  /** It cannot be emptied: a person needs to know what it is (condition 5). */
  required?: boolean;
  /** Fixed text only, never a field (a select's options, condition 5). */
  fixed?: boolean;
}

/**
 * shadcn/ui's elements that show text of their own (D1.3a remediation, condition 5): the template's `text`, which the
 * emitter draws as the element's text or, for a field's label, as its control's label. Edited through the same
 * content editing as Astryx's Text. A component whose contract declares a `label` prop says what it shows that way
 * instead (Astryx's button and badge), so it is not offered here. A select's placeholder (its select-value) is not
 * offered: the emitter draws a Select from its options and its field's label, never the placeholder.
 */
const SHADCN_TEXT: Record<string, { label: string; fixed?: boolean }> = {
  "card-title": { label: "Title" },
  "card-description": { label: "Text" },
  "field-label": { label: "Label" },
  input: { label: "Label" },
  "alert-title": { label: "Title" },
  "alert-description": { label: "Text" },
  "select-item": { label: "Option", fixed: true },
  button: { label: "Label" },
  badge: { label: "Text" },
};

/** Props that are not edited as content: data-shaped props, and a field's type (masking follows "Private"). */
const NOT_CONTENT = new Set(["items", "data", "columns", "type:text-input"]);

/**
 * A prop's choices as the values a template holds. Astryx's contract lists them as strings; shadcn/ui's lists each as
 * `{ value, description }` (D1.3a).
 */
const choiceValues = (values: unknown[]): string[] => values.map((v) => (v && typeof v === "object" && "value" in v ? String((v as { value: unknown }).value) : String(v)));

/** What a designer can set on an element: its text (for Text) and the contract's own props for its component. */
export function editableContent(contract: Json, node: StructureNode): PropControl[] {
  if (node.kind !== "element") return [];
  const spec = (contract.components ?? {})[node.component!] as Json | undefined;
  const out: PropControl[] = [];
  if (node.component === "text") out.push({ name: "text", label: "Text", kind: "text" });
  const own = SHADCN_TEXT[node.component!];
  if (own && !(spec?.props as Json | undefined)?.label && contractNames(contract).has(node.component!)) out.push({ name: "text", label: own.label, kind: "text", required: true, ...(own.fixed ? { fixed: true } : {}) });
  for (const [name, p] of Object.entries((spec?.props ?? {}) as Record<string, Json>)) {
    if (NOT_CONTENT.has(name) || NOT_CONTENT.has(`${name}:${node.component}`)) continue;
    const kind = p.type === "enum" ? "enum" : p.type === "boolean" ? "boolean" : p.type === "string" ? "text" : null;
    if (!kind) continue;
    out.push({ name, label: words(name), kind, ...(p.values ? { values: choiceValues(p.values as unknown[]) } : {}), ...(p.description ? { description: String(p.description) } : {}), ...(p.default !== undefined ? { default: p.default } : {}) });
  }
  return out;
}

/** Whether the template editor can set a component's own text: so whether a data field can be chosen for it there. */
export function canSetText(contract: Json, component: string): boolean {
  return editableContent(contract, { kind: "element", component } as StructureNode).some((c) => c.name === "text" && !c.fixed);
}

export interface Field {
  path: string;
  label: string;
  /** "data", "parameter", or the item of a repeat. */
  source: string;
  /** The declared type of its value: "string", "integer", "boolean" or "enum". */
  type: string;
}

const SCALAR = new Set(["string", "integer", "number", "boolean", "enum"]);

/** The declared fields an element can show: data and parameters, their object fields, and each enclosing repeat's item fields. */
export function fieldsInScope(c: CompositionDefinition, node: StructureNode): Field[] {
  const out: Field[] = [];
  const add = (specs: Json[], source: string) => {
    for (const s of specs) {
      if (SCALAR.has(String(s.type))) out.push({ path: String(s.name), label: words(String(s.name)), source, type: String(s.type) });
      else if (s.type === "object") for (const p of (s.props ?? []) as Json[]) if (SCALAR.has(String(p.type))) out.push({ path: `${s.name}.${p.name}`, label: `${words(String(s.name))} ${words(String(p.name)).toLowerCase()}`, source, type: String(p.type) });
    }
  };
  add(c.parameters as Json[], "parameter");
  add(c.data as Json[], "data");
  for (const loop of node.within) {
    const list = ([...c.parameters, ...c.data] as Json[]).find((s) => s.name === loop.each);
    for (const p of (list?.items?.props ?? []) as Json[]) if (SCALAR.has(String(p.type))) out.push({ path: `${loop.as}.${p.name}`, label: `${words(loop.as)} ${words(String(p.name)).toLowerCase()}`, source: `each ${loop.as}`, type: String(p.type) });
  }
  return out;
}

/**
 * The fields text can show (A4): text, a number (written as its digits) and a choice. A true-or-false value is not
 * text: the template language's joining refuses one, and a text slot takes a string.
 */
export const textFields = (fields: Field[]): Field[] => fields.filter((f) => f.type !== "boolean");

/** The paths of the fields that hold a number: shown alone as text, a number is joined so that it is written as text. */
export const numericPaths = (fields: Field[]): Set<string> => new Set(fields.filter((f) => f.type === "integer" || f.type === "number").map((f) => f.path));

// ---- Text and data, as parts --------------------------------------------------------------------------------

export type Part = { kind: "text"; value: string } | { kind: "field"; path: string; fallback?: string };

/** A template value as parts a designer edits; null for anything else (left as it is, read-only). */
export function toParts(value: unknown): Part[] | null {
  if (value === undefined) return [];
  if (typeof value === "string") return [{ kind: "text", value }];
  if (typeof value === "number") return [{ kind: "text", value: String(value) }];
  const v = value as Json;
  if (v && typeof v.$prop === "string" && Object.keys(v).every((k) => k === "$prop" || k === "default")) return [{ kind: "field", path: v.$prop, ...(typeof v.default === "string" ? { fallback: v.default } : {}) }];
  if (v && Array.isArray(v.$concat) && Object.keys(v).length === 1) {
    const parts: Part[] = [];
    for (const x of v.$concat) {
      const p = toParts(x);
      if (!p || p.length !== 1) return null;
      parts.push(p[0]!);
    }
    return parts;
  }
  return null;
}

/**
 * Parts back to the template language: one text, one field, or text and fields joined. `numeric` (A4): the paths of
 * fields that hold a number. A number shown alone is written with the same joining, `{ $concat: [field] }`, which the
 * expander writes as its digits: a text slot takes a string, and the design system's own rule refuses a bare number.
 */
export function fromParts(parts: Part[], numeric?: ReadonlySet<string>): unknown {
  const one = (p: Part) => (p.kind === "text" ? p.value : p.fallback !== undefined ? { $prop: p.path, default: p.fallback } : { $prop: p.path });
  const kept = parts.filter((p) => !(p.kind === "text" && p.value === ""));
  if (kept.length === 0) return "";
  if (kept.length === 1) return kept[0]!.kind === "field" && numeric?.has(kept[0]!.path) ? { $concat: [one(kept[0]!)] } : one(kept[0]!);
  return { $concat: kept.map(one) };
}

// ---- Locating an element across states ---------------------------------------------------------------------

/** The template nodes an element key names: every state's node with that id, or the one node at that path. */
function nodesFor(c: CompositionDefinition, stateId: string, key: string): Array<{ state: string; node: Json; structure: StructureNode }> {
  const states = key.startsWith("#") ? c.states : c.states.filter((s) => s.id === stateId);
  const out: Array<{ state: string; node: Json; structure: StructureNode }> = [];
  for (const s of states) {
    const l = locate(s, key);
    const trail = findInStructure(structureOf(s), key);
    if (l && trail) out.push({ state: s.id, node: l.node, structure: trail.at(-1)! });
  }
  return out;
}

export type ContentChange = { stateId: string; key: string; field: string; value: unknown };

/** Why a content change cannot apply, in plain words; null when it can. */
export function contentProblem(c: CompositionDefinition, contract: Json, change: ContentChange): string | null {
  const nodes = nodesFor(c, change.stateId, change.key);
  if (nodes.length === 0) return "This element is no longer in the draft.";
  for (const { structure } of nodes) {
    const control = editableContent(contract, structure).find((p) => p.name === change.field);
    if (!control) return `A ${words(structure.component ?? "element").toLowerCase()} has no “${words(change.field).toLowerCase()}” to set here.`;
    // Not set: the prop is removed and the design system's default applies (F1, F2). Text is checked below.
    const reset = change.value === undefined || (change.value === "" && control.kind !== "text");
    if (reset) continue;
    if (control.kind === "enum" && !control.values!.includes(String(change.value))) return `“${String(change.value)}” is not one of the choices for ${control.label.toLowerCase()}.`;
    if (control.kind === "boolean" && typeof change.value !== "boolean") return `${control.label} is on or off.`;
    if (control.kind === "text") {
      const parts = toParts(change.value);
      if (!parts) return "Only fixed text and declared fields can be shown here.";
      const allowed = fieldsInScope(c, structure);
      for (const p of parts) {
        if (p.kind !== "field") continue;
        const field = allowed.find((f) => f.path === p.path);
        if (!field) return structure.within.length ? `“${p.path}” is not a field this element can show: inside a repeat it can show the item's fields and the composition's.` : `“${p.path}” is not a declared field of this composition.`;
        if (field.type === "boolean") return `“${field.label}” is true or false, which text cannot show. Choose a text or number field, or fixed text.`;
      }
      if (change.field === "label" && fromParts(parts) === "") return "A label cannot be empty: a person needs to know what this is.";
      if (control.required && fromParts(parts) === "") return `${article(control.label)} cannot be empty: a person needs to know what this is. To show nothing here, remove the element.`;
      if (control.fixed && parts.some((p) => p.kind === "field")) return `${article(control.label)} shows fixed text only.`;
    }
  }
  return null;
}

/**
 * The value a boolean control stores: only what differs from the design system's default, so turning it back
 * to the default removes the prop rather than writing the default out.
 */
export const booleanValue = (control: PropControl, on: boolean): boolean | undefined => (on === (control.default === true) ? undefined : on);

/** Apply a content change to every node the key names (an id names the same element in every state). */
export function applyContent(draft: CompositionDefinition, change: ContentChange): void {
  for (const { node } of nodesFor(draft, change.stateId, change.key)) {
    if (change.field === "text") {
      if (change.value === "") delete node.text;
      else node.text = change.value;
      continue;
    }
    const props = { ...((node.props as Json | undefined) ?? {}) };
    if (change.value === "" || change.value === undefined) delete props[change.field];
    else props[change.field] = change.value;
    if (Object.keys(props).length) node.props = props;
    else delete node.props;
  }
}

/** The states an element key appears in: a content change to an element with an id applies in all of them. */
export const statesShowing = (c: CompositionDefinition, stateId: string, key: string) => nodesFor(c, stateId, key).map((n) => n.state);

// ---- Inserting components -----------------------------------------------------------------------------------

/**
 * What can be inserted: a component of the design system's own contract, or (shadcn/ui) a labelled control drawn as
 * the contract composes it, a Field holding its label and its control.
 */
export type Insertable = string;

/** The design system an insert list belongs to (D1.3a): each context's binding names one. */
export type PaletteId = "astryx" | "shadcn";

export interface PaletteEntry {
  component: Insertable;
  label: string;
  hint: string;
  /** The contract components it places: each must be the design system's own. */
  requires: string[];
}

export const INSERTABLE: Array<{ component: Insertable; label: string; hint: string }> = [
  { component: "text", label: "Text", hint: "A line or paragraph of text." },
  { component: "badge", label: "Badge", hint: "A short label, such as “New” or “Popular”." },
  { component: "button", label: "Button", hint: "Something a person presses. It sends an action, previewed only." },
  { component: "text-input", label: "Text field", hint: "Something a person types into." },
  { component: "card", label: "Card", hint: "A box that groups other elements." },
  { component: "selectable-card", label: "Selectable card", hint: "One option in a list. Which one is selected comes from the data, and is not sent." },
  { component: "dialog", label: "Dialog", hint: "A window over the page, for information or a short form. Not for destructive confirmations." },
  { component: "alert-dialog", label: "Confirmation dialog", hint: "Asks a person to confirm a destructive or irreversible action. It sends one consequential action, once." },
];

/**
 * shadcn/ui (D1.3a, DESIGN.md section 7): the components a blank composition can take with valid initial props. Each is
 * placed whole, with what its contract and the emitter require (a control's label, a select's trigger and options).
 */
const SHADCN_INSERTABLE: PaletteEntry[] = [
  { component: "card-description", label: "Description", hint: "A line under the card’s title.", requires: ["card-description"] },
  { component: "shadcn-text-field", label: "Text field", hint: UNCOLLECTED.insert, requires: ["input"] },
  { component: "shadcn-textarea", label: "Long text field", hint: "A field for a few lines of text, labelled. Its text is not sent.", requires: ["field", "field-label", "textarea"] },
  { component: "shadcn-checkbox", label: "Checkbox", hint: "An option to tick. Whether it is ticked is not sent.", requires: ["field", "field-label", "checkbox"] },
  { component: "shadcn-switch", label: "Switch", hint: "A setting to turn on or off. Whether it is on is not sent.", requires: ["field", "field-label", "switch"] },
  { component: "shadcn-select", label: "Select", hint: "One value from a list of options. Which one is chosen is not sent.", requires: ["field", "field-label", "select", "select-trigger", "select-value", "select-content", "select-item"] },
  { component: "button", label: "Button", hint: "Something a person presses. It sends an action, previewed only.", requires: ["button"] },
  { component: "badge", label: "Badge", hint: "A short label, such as “New”.", requires: ["badge"] },
  { component: "separator", label: "Separator", hint: "A line between groups of content.", requires: ["separator"] },
  { component: "alert", label: "Alert", hint: "A message that stays on the page, with a title.", requires: ["alert", "alert-title", "alert-description"] },
  { component: "card-footer", label: "Footer with a button", hint: "The card’s bottom row, holding its main button.", requires: ["card-footer", "button"] },
];

/** Every component and sub-component a contract names (a card's header, a field's label, a select's trigger, ...). */
export function contractNames(contract: Json): Set<string> {
  const out = new Set<string>();
  for (const [name, spec] of Object.entries((contract.components ?? {}) as Record<string, Json>)) {
    out.add(name);
    for (const sub of ((spec?.composition?.subComponents ?? []) as Json[])) if (typeof sub?.id === "string") out.add(sub.id);
  }
  return out;
}

/** The insert list of a design system: only its own contract's components (D1.3a). */
export function paletteFor(id: PaletteId): PaletteEntry[] {
  return id === "shadcn" ? SHADCN_INSERTABLE : INSERTABLE.map((x) => ({ ...x, requires: [x.component] }));
}

/** Another option in a shadcn/ui select (condition 5): offered beside an option, and only there. */
export const SHADCN_OPTION: PaletteEntry = { component: "select-option", label: "Option", hint: "Another choice in this select.", requires: ["select-item"] };

/** shadcn/ui's elements that hold others, and where each insertable may go. */
const SHADCN_CONTAINERS = new Set(["card", "card-header", "card-content", "card-footer"]);
const shadcnPlace = (component: Insertable, parent: string | undefined, hasFooter: boolean): string | undefined => {
  if (component === "card-description") return parent === "card-header" ? undefined : "A description goes in the card’s header, under its title.";
  if (component === "card-footer") return parent !== "card" ? "A footer goes in the card itself, after its content." : hasFooter ? "This card already has a footer." : undefined;
  if (component === "button" || component === "badge") return parent === "card-content" || parent === "card-footer" ? undefined : "It goes in the card’s content or its footer.";
  return parent === "card-content" ? undefined : "It goes in the card’s content.";
};

/** Labels the contract forbids on a confirmation's action: it must say what it does (rule.alertdialog-action-label-specific). */
export const GENERIC_CONFIRM_LABELS = ["OK", "Confirm", "Yes", "Continue"];

/** Which components can go at a place, and why the others cannot. */
export function insertOptions(c: CompositionDefinition, contract: Json, stateId: string, key: string, position: Position, palette: PaletteId = "astryx"): Array<{ component: Insertable; label: string; hint: string; blocked?: string }> {
  const state = c.states.find((s) => s.id === stateId);
  const trail = state && findInStructure(structureOf(state), key);
  const at = trail?.at(-1);
  const parent = position === "inside" ? at : trail?.at(-2);
  if (palette === "shadcn") {
    const hasFooter = !!state && JSON.stringify(state.template).includes('"component":"card-footer"');
    const names = contractNames(contract);
    if (at?.component === "select-item" && names.has("select-item"))
      return [{ ...SHADCN_OPTION, ...(position === "inside" ? { blocked: "An option holds no other elements; add one before or after it." } : (at.within ?? []).length > 0 ? { blocked: "It cannot be repeated for each item." } : {}) }];
    return SHADCN_INSERTABLE.filter((x) => x.requires.every((r) => names.has(r))).map((x) => {
      let blocked: string | undefined;
      if (!at || (position !== "inside" && !parent)) blocked = "Nothing can be placed beside the outermost element.";
      else if (position === "inside" && (at.kind !== "element" || !SHADCN_CONTAINERS.has(String(at.component)))) blocked = `A ${words(String(at.component ?? "repeat")).toLowerCase()} does not hold other elements here.`;
      else if ((position === "inside" ? at : parent)?.kind === "repeat" || (at.within ?? []).length > 0) blocked = "It cannot be repeated for each item.";
      else blocked = shadcnPlace(x.component, String((position === "inside" ? at : parent)?.component ?? ""), hasFooter);
      return { component: x.component, label: x.label, hint: x.hint, ...(blocked ? { blocked } : {}) };
    });
  }
  const within = position === "inside" ? [...(at?.within ?? []), ...(at?.kind === "repeat" ? [at.repeat!] : [])] : (at?.within ?? []);
  // Dialogs (slice C): only where the contract's rules and the host's safeguards hold.
  const overlay = new Set<Insertable>(["dialog", "alert-dialog"]);
  const inDialog = (position === "inside" ? trail ?? [] : (trail ?? []).slice(0, -1)).some((n) => n.component === "dialog");
  const destructive = state?.purpose === "destructive-action";
  const hasConfirmation = !!state && JSON.stringify(state.template).includes('"component":"alert-dialog"');
  const dialogBlocked = (component: Insertable): string | undefined => {
    if (inDialog) return "A dialog is one layer: nothing that opens over the page goes inside it.";
    if (within.length > 0) return "A dialog opens once, so it cannot be repeated for each item.";
    if (component === "dialog" && destructive) return "A state that confirms a destructive action uses a confirmation dialog, not a dialog.";
    if (component === "alert-dialog" && !destructive) return "A confirmation dialog belongs in a state whose purpose is Destructive action. Set the state's purpose first.";
    if (component === "alert-dialog" && hasConfirmation) return "This state already asks for one confirmation; a state confirms one consequential action.";
    return undefined;
  };
  return INSERTABLE.filter((x) => (contract.components ?? {})[x.component]).map((x) => {
    let blocked: string | undefined;
    if (!at || (position !== "inside" && !parent)) blocked = "Nothing can be placed beside the outermost element.";
    else if (position === "inside" && at.kind === "element" && !CONTAINERS.has(String(at.component))) blocked = `A ${words(String(at.component)).toLowerCase()} does not hold other elements.`;
    else if (parent?.component === "list" && x.component !== "selectable-card") blocked = "A list holds selectable cards.";
    else if (x.component === "selectable-card" && parent?.component !== "list" && parent?.kind !== "repeat") blocked = "A selectable card goes in a list.";
    else if (x.component === "text-input" && within.length > 0) blocked = "A text field holds one value, so it cannot be repeated for each item.";
    else if (overlay.has(x.component)) blocked = dialogBlocked(x.component);
    return { ...x, ...(blocked ? { blocked } : {}) };
  });
}

/** A new shadcn/ui element with valid initial props, its label tied to its control by id (DESIGN.md, section 7). */
function newShadcnElement(c: CompositionDefinition, component: Insertable, label: string): Json | null {
  const text = label.trim();
  // An input carries its own label as its text: the emitter draws it as the TextField's label, the accessible name
  // included. The other controls have no text of their own (the emitter would drop it), so each sits in a Field whose
  // FieldLabel the emitter gives to the control as its label (the profile's field donation).
  const control = (base: string) => uniqueId(c, text || base);
  const labelled = (name: string, node: Json): Json => ({ component: "field", children: [{ component: "field-label", text: text || name }, node] });
  switch (component) {
    case "card-description":
      return { component: "card-description", text: text || "Say what this screen is for." };
    case "shadcn-text-field":
      return { component: "input", id: control("field"), props: { type: "text" }, text: text || "New field" };
    case "shadcn-textarea":
      return labelled("Notes", { component: "textarea", id: control("notes"), props: { rows: 3 } });
    case "shadcn-checkbox":
      return labelled("New option", { component: "checkbox", id: control("option"), props: { defaultChecked: false } });
    case "shadcn-switch":
      return labelled("New setting", { component: "switch", id: control("setting"), props: { defaultChecked: false } });
    case "shadcn-select":
      return labelled("Choose one", {
        component: "select",
        children: [
          { component: "select-trigger", id: control("choice"), children: [{ component: "select-value", text: "Choose one" }] },
          { component: "select-content", children: ["Daily", "Weekly", "Monthly"].map((o) => ({ component: "select-item", text: o })) },
        ],
      });
    case "button":
      return { component: "button", id: uniqueId(c, text || "button"), props: { variant: "default" }, text: text || "New button" };
    case "badge":
      return { component: "badge", props: { variant: "secondary" }, text: text || "New" };
    case "separator":
      return { component: "separator", props: { decorative: true, orientation: "horizontal" } };
    case "alert":
      return { component: "alert", children: [{ component: "alert-title", text: text || "Saved on this device only" }, { component: "alert-description", text: "Say what this means, and what to do next." }] };
    case "card-footer":
      return { component: "card-footer", children: [{ component: "button", id: uniqueId(c, text || "save"), props: { variant: "default" }, text: text || "Save" }] };
    case "select-option":
      return { component: "select-item", text: text || "New option" };
  }
  return null;
}

/** Insert inside a shadcn/ui container, at its end. composer-core's own containers are Astryx's; the rest is its own. */
function insertInside(c: CompositionDefinition, stateId: string, key: string, node: Json): { ok: true; key: string } | { ok: false; reason: string } {
  const state = c.states.find((s) => s.id === stateId);
  if (!state) return { ok: false, reason: `there is no “${stateId}” state` };
  for (const id of ids(node)) {
    const problem = idProblem(c, id);
    if (problem) return { ok: false, reason: problem };
  }
  const l = locate(state, key);
  if (!l || l.kind !== "element" || !SHADCN_CONTAINERS.has(String(l.node.component))) return { ok: false, reason: "it cannot hold other elements" };
  const children = ((l.node.children as Json[] | undefined) ??= []);
  const fresh = structuredClone(node);
  children.push(fresh);
  return { ok: true, key: elementKey(state.id, l.path ? `${l.path}.${children.length - 1}` : String(children.length - 1), fresh) };
}

/** Every literal id in a new element, its own and its children's. */
function ids(node: Json): string[] {
  return [...(typeof node.id === "string" ? [node.id] : []), ...((node.children as Json[] | undefined) ?? []).flatMap(ids)];
}

/** A new element with valid initial props, and the declarations it needs. */
function newElement(c: CompositionDefinition, component: Insertable, label: string): Json {
  const text = label.trim();
  switch (component) {
    case "text":
      return { component: "text", props: { type: "body" }, text: text || "New text" };
    case "badge":
      return { component: "badge", props: { label: text || "New" } };
    case "button":
      return { component: "button", id: uniqueId(c, text || "button"), props: { label: text || "New button", variant: "secondary" } };
    case "text-input":
      return { component: "text-input", id: uniqueId(c, text || "field"), props: { label: text || "New field" } };
    case "card":
      return { component: "card", children: [{ component: "text", props: { type: "body" }, text: text || "New card" }] };
    case "selectable-card":
      return { component: "selectable-card", props: { label: text || "New option" }, children: [{ component: "text", props: { type: "body" }, text: "Details" }] };
    case "dialog":
      return { component: "dialog", props: { purpose: "info" }, children: [{ component: "text", props: { type: "display-3" }, text: text || "Dialog title" }, { component: "text", props: { type: "body" }, text: "What this dialog says." }] };
    case "alert-dialog":
      // The contract requires a title, a description and a specific action label; the action is declared with it.
      return { component: "alert-dialog", id: uniqueId(c, text || "confirm"), props: { title: `${text || "Delete this item"}?`, description: "Say what happens when this is confirmed, and what cannot be undone.", actionLabel: text || "Delete this item", cancelLabel: "Cancel" } };
    default:
      throw new Error(`a ${component} is not in this design system’s insert list`);
  }
}

export type InsertChange = { stateId: string; at: { key: string; position: Position }; component: Insertable; label: string };

/**
 * Insert, in one operation: the element, and for a button or a text field the action or typed input it needs,
 * so no button is ever left sending an undeclared action. Returns the new element's key.
 */
export function applyInsert(draft: CompositionDefinition, change: InsertChange, palette: PaletteId = "astryx"): { ok: true; key: string } | { ok: false; reason: string } {
  if (palette === "shadcn") {
    const node = newShadcnElement(draft, change.component, change.label);
    if (!node) return { ok: false, reason: `a ${change.component} is not in this design system’s insert list` };
    const r = change.at.position === "inside" ? insertInside(draft, change.stateId, change.at.key, node) : insertNode(draft, change.stateId, change.at, node);
    if (!r.ok) return r;
    // A button sends a declared action, so none is left sending an undeclared one (also inside a new footer).
    const button = node.component === "button" ? node : ((node.children as Json[] | undefined) ?? []).find((n) => n.component === "button");
    if (button) {
      applyActionChange(draft, { op: "declare", node: button.id });
      if (!draft.actions.some((a) => a.node === button.id)) return { ok: false, reason: "the button’s action could not be declared here" };
    }
    return r;
  }
  if (change.component === "alert-dialog" && GENERIC_CONFIRM_LABELS.some((g) => g.toLowerCase() === change.label.trim().toLowerCase()))
    return { ok: false, reason: `a confirmation's action says what it does, for example “Release the hold”, not “${change.label.trim()}”` };
  if (!INSERTABLE.some((e) => e.component === change.component)) return { ok: false, reason: `a ${change.component} is not in this design system’s insert list` };
  const node = newElement(draft, change.component, change.label);
  const r = insertNode(draft, change.stateId, change.at, node);
  if (!r.ok) return r;
  if (change.component === "button" || change.component === "alert-dialog") {
    // A confirmation dialog's action is consequential (interaction.ts newAction): sent once, from this state only.
    applyActionChange(draft, { op: "declare", node: node.id });
    if (!draft.actions.some((a) => a.node === node.id)) return { ok: false, reason: `the ${change.component === "button" ? "button" : "confirmation"}'s action could not be declared here` };
  }
  if (change.component === "text-input") applyInputChange(draft, { op: "declare", node: node.id });
  return r;
}

// ---- Moving, removing, identity -----------------------------------------------------------------------------

/** Move one place up or down among its siblings. */
export function siblingMove(c: CompositionDefinition, stateId: string, key: string, direction: "up" | "down"): { key: string; position: Position } | null {
  const state = c.states.find((s) => s.id === stateId);
  const trail = state && findInStructure(structureOf(state), key);
  if (!trail || trail.length < 2) return null;
  const siblings = trail.at(-2)!.children;
  const at = siblings.findIndex((n) => n.key === key);
  const other = siblings[direction === "up" ? at - 1 : at + 1];
  return other ? { key: other.key, position: direction === "up" ? "before" : "after" } : null;
}

/** The containers in a state an element could move into (not itself or anything inside it). */
export function moveTargets(c: CompositionDefinition, stateId: string, key: string): Array<{ key: string; label: string; depth: number }> {
  const state = c.states.find((s) => s.id === stateId);
  if (!state) return [];
  const out: Array<{ key: string; label: string; depth: number }> = [];
  const visit = (n: StructureNode, inside: boolean, depth: number) => {
    const self = inside || n.key === key;
    if (!self && ((n.kind === "element" && CONTAINERS.has(String(n.component))) || n.kind === "repeat")) out.push({ key: n.key, depth, label: n.kind === "repeat" ? `Each ${words(n.repeat!.as).toLowerCase()}` : `${words(String(n.component))}${n.id ? ` (${n.id})` : ""}` });
    n.children.forEach((ch) => visit(ch, self, depth + 1));
  };
  visit(structureOf(state), false, 0);
  return out;
}

/** What a removal would change, in plain words. */
export function describeDependencies(d: Dependencies): string[] {
  return [
    ...d.actions.map((a) => (a.effect === "removed" ? `The “${words(a.name)}” action is removed.` : `The “${words(a.name)}” action is no longer sent from this state.`)),
    ...d.inputs.map((i) => `The typed field “${words(i)}” is removed.`),
    ...d.carries.map((x) => `“${words(x.action)}” stops sending “${words(x.input)}”.`),
  ];
}

export { assignId, dependenciesOf, moveNode, removeNode, renameId, actionNameFor, inputNameFor };

/** A template or loader refusal in plain words, naming what is being placed when it is known. */
export function plainTemplateIssue(message: string, subject = "button"): string {
  const m = message.replace(/^[A-Za-z]+(\.[A-Za-z0-9]+)*: /, "");
  const rules: Array<[RegExp, string]> = [
    [/each item must expand to exactly one node/, `Each item of a repeat must be one element, so each item's ${subject} stays with its own item. Put it inside the item's card instead.`],
    [/must hold exactly one \$each and nothing else/, "A list whose items send an action holds only its repeated items. Put the element outside the list, or inside an item."],
    [/is not inside the '([^']+)' repeat/, "A repeated button must stay inside its item."],
    [/state '([^']+)' has no node with id '([^']+)'/, "An action would be sent from a state that no longer shows its button."],
    [/no state's template has a node with id/, "A typed field would no longer be shown anywhere."],
    [/node id '([^']+)' appears twice/, "Two elements would have the same id."],
  ];
  for (const [re, say] of rules) if (re.test(m)) return say;
  return plainInteractionIssue(message);
}

/**
 * A4 review S2: how a text uses a value a use may leave out, in the words' terms: joined with other text, a number shown
 * as text (fromParts joins a lone number), or a join of that one part.
 */
export function optionalUse(c: CompositionDefinition, u: Pick<OptionalValueUse | MissingValue, "state" | "key" | "path" | "use">): OptionalValueStanding["use"] {
  if (u.use === "joined") return "joined";
  const node = nodesFor(c, u.state, u.key).find((n) => n.state === u.state)?.structure;
  const type = node ? fieldsInScope(c, node).find((f) => f.path === u.path)?.type : undefined;
  return type === "integer" || type === "number" ? "number" : "alone";
}

/**
 * A4 review S2: what choosing these parts for an element would ask of a use that leaves an optional field out, said
 * before Apply; null when nothing. Read by applying the change to a copy and asking composer-core what that copy needs
 * (`optionalValueUses`), so a fallback, a required field, a guard or a condition around the element give no note.
 */
export function optionalNote(c: CompositionDefinition, stateId: string, key: string, field: string, value: unknown): string | null {
  const copy = structuredClone(c);
  applyContent(copy, { stateId, key, field, value });
  const u = optionalValueUses(copy).find((x) => x.key === key && x.slot === field);
  if (!u) return null;
  if (u.use === "bare") return `${optionalValueName(u)} is optional. Where a use gives no value, this shows nothing, and a part that needs its text cannot be drawn then.`;
  return `${optionalValueWhy({ ...u, where: "this text", use: optionalUse(copy, u as OptionalValueUse & { use: "joined" | "alone" }) })}. An example or a use that draws this text without a value cannot be shown.`;
}
