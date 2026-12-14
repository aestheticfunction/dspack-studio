/**
 * A4: a draft's data fields in a designer's words (docs/repositioning/d1-publication/functional/A4.md). The operations
 * are composer-core's (data-fields.ts); this file names things: what each declared shape is called, the name a field
 * gets from what the designer calls it, where a field is read, and why one that is still read is not removed.
 */
import {
  dataFieldKind,
  dataFieldNameProblem,
  dataFieldProblem,
  dataFieldSpec,
  dataFieldUses,
  dataFieldWords,
  dataValueIssues,
  missingValueAt,
  optionalValueName,
  optionalValueWhy,
  selectState,
  type CompositionDefinition,
  type DataFieldDeclaration,
  type DataFieldKind,
  type DataReference,
  type MissingValue,
  type OptionalValueUse,
} from "@dspack-studio/composer-core/compositions";
import { optionalUse } from "./template-editing";

type Json = Record<string, any>;

export const KIND_LABEL: Record<DataFieldKind, string> = { text: "Text", number: "Number", boolean: "True or false", list: "List of items" };

/** What a declared value is called: the four shapes a designer declares, and the value language's others as they are. */
export function kindLabel(spec: unknown): string {
  const s = spec as Json;
  const kind = dataFieldKind(s as never);
  if (kind) return KIND_LABEL[kind];
  if (s.type === "enum") return "One of a set of choices";
  if (s.type === "object") return "Group of values";
  if (s.type === "array") return "List of values";
  return "Value";
}

/** "Customer name" -> "customerName": the schema's own form of a name, from what a designer calls the field. */
export function fieldNameFrom(label: string): string {
  const parts = label
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  // "USD" is a word like any other ("totalDueUsd"); a name already in the schema's form ("customerName") is kept.
  const word = (p: string) => (p.length > 1 && p === p.toUpperCase() ? p.toLowerCase() : p);
  const camel = parts.map(word).map((p, i) => (i === 0 ? p.charAt(0).toLowerCase() + p.slice(1) : p.charAt(0).toUpperCase() + p.slice(1))).join("");
  return /^[a-z]/.test(camel) ? camel : `field${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}

/** "customerName" -> "Customer name". */
export const fieldLabel = dataFieldWords;

const humanize = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_.-]+/g, " ").toLowerCase();
const article = (w: string) => `${/^[aeiou]/i.test(w) ? "an" : "a"} ${w}`;

/** Where a value is read, as a designer would point at it. `many`: the draft has more than one state, so the state is named. */
export function placeInWords(c: CompositionDefinition, r: DataReference): string {
  const p = r.place;
  const many = c.states.length > 1;
  const stateName = (id: string) => c.states.find((s) => s.id === id)?.title ?? humanize(id);
  const inState = (id: string) => (many ? ` in the state “${stateName(id)}”` : "");
  switch (p.kind) {
    case "content": {
      const part = humanize(p.component);
      const what = p.slot === "text" ? "text" : p.slot === "id" ? "id" : humanize(p.slot);
      return `the ${what} of ${p.id ? `the ${part} “${p.id}”` : article(part)}${p.id ? "" : inState(p.state)}`;
    }
    case "repeat":
      return `a repeat${inState(p.state)} (what is inside it is drawn once for each item)`;
    case "condition":
      return `a condition on what is shown${inState(p.state)}`;
    case "guard":
      return `when the state “${stateName(p.state)}” is shown`;
    case "payload":
      return `what the action on “${p.node}” sends`;
    case "action-repeat":
      return `the repeated action on “${p.node}”`;
    case "constraint":
      return "a check across fields that was carried from a block";
  }
}

/** Everything that reads a field, each place once, in the order the draft holds them. */
export function usesInWords(c: CompositionDefinition, name: string): string[] {
  return [...new Set(dataFieldUses(c, name).map((r) => placeInWords(c, r)))];
}

/**
 * Why a data field cannot be removed, with what still reads it and where each is changed; null when nothing reads it.
 * Nothing is removed or changed for the designer: each use is theirs to change, with the editing that already exists.
 */
export function removalRefusal(c: CompositionDefinition, name: string): string | null {
  const uses = dataFieldUses(c, name);
  if (uses.length === 0) return null;
  const places = [...new Set(uses.map((r) => placeInWords(c, r)))];
  const kinds = new Set(uses.map((r) => r.place.kind));
  const ways: string[] = [];
  if (kinds.has("content")) ways.push("Select each one and choose other text under “What it shows”");
  if (kinds.has("repeat")) ways.push(STOP_REPEATING);
  if (kinds.has("condition")) ways.push("Remove the conditional part in Structure");
  if (kinds.has("guard")) ways.push("Change when that state is shown, under States");
  if (kinds.has("payload") || kinds.has("action-repeat")) ways.push("Change what the action sends, under “When pressed”");
  if (kinds.has("constraint")) ways.push("A check carried from a block cannot be changed here");
  return `“${fieldLabel(name)}” is still used, so it was not removed. It is read by: ${places.join("; ")}. ${ways.join(". ")}. Then remove the field.`;
}

/**
 * A4 review O3: how a repeat is stopped with the controls that exist. Undo, while this session still offers it; after a
 * reload, the element is kept by taking it out of the repeat (reproduced in the review's browser run, QA3): what shows
 * the item's fields first gets other text, since the editor refuses a reference its new place cannot read; Structure's
 * “Move to another container” puts it at the end of the container chosen, and “Move up” back in its place; the repeat,
 * left empty, is then removed. No control is added for it.
 */
export const STOP_REPEATING =
  "To stop repeating, use Undo while it is offered. Otherwise, without losing the element: choose fixed text or another field for anything in it that shows the item’s fields, move it out of the repeat with “Move to another container” in Structure (“Move up” puts it back in its place), and remove the empty repeat in Structure. Or remove the repeated element in Structure";

/** The same, said on an element inside a repeat, in the Inspector. `item`: what the repeat calls each item. */
export const stopRepeatingIn = (item: string) =>
  `To stop repeating it, use Undo while it is offered. Otherwise, without losing it: choose fixed text or another field for any text in it that shows each ${item}’s fields, move the repeated element out of the repeat with “Move to another container” in Structure (“Move up” puts it back in its place), then remove the empty repeat in Structure.`;

/** What uses a field, each place once, with the element to select where there is one to point at. */
export function usePlaces(c: CompositionDefinition, name: string): Array<{ words: string; key?: string }> {
  const out: Array<{ words: string; key?: string }> = [];
  for (const r of dataFieldUses(c, name)) {
    const said = placeInWords(c, r);
    if (out.some((o) => o.words === said)) continue;
    const p = r.place;
    // An id names the same element in every state; a place without one is pointed at only where there is one state.
    const key = p.kind === "content" || p.kind === "repeat" || p.kind === "condition" ? (p.key.startsWith("#") || c.states.length === 1 ? p.key : undefined) : p.kind === "payload" || p.kind === "action-repeat" ? `#${p.node}` : undefined;
    out.push({ words: said, ...(key ? { key } : {}) });
  }
  return out;
}

/** What a declared field holds, with its limits, as one line a designer reads. */
export function fieldSummary(spec: unknown): string {
  const s = spec as Json;
  const optional = s.required ? "" : ", optional";
  if (s.type === "string") return `Text, up to ${s.maxLength} characters${optional}`;
  if (s.type === "integer") return `Number, ${s.minimum} to ${s.maximum}${optional}`;
  if (s.type === "boolean") return `True or false${optional}`;
  if (s.type === "array" && s.items?.type === "object") {
    const fields = ((s.items.props ?? []) as Json[]).map((p) => `${fieldLabel(String(p.name))} (${p.type === "integer" ? "number" : p.type === "string" ? "text" : kindLabel(p).toLowerCase()})`);
    return `List of items, up to ${s.maxItems}. Each item has: ${fields.join(", ")}`;
  }
  return `${kindLabel(s)}${optional}`;
}

const sentenceOf = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? "" : "."}`;

/**
 * Why a declaration cannot be added, in a designer's words; null when it can. The rules are the schema's and the
 * validation's own (composer-core data-fields.ts): this says them by the name the designer gave the field.
 */
export function declarationProblem(c: CompositionDefinition, label: string, d: DataFieldDeclaration, example: unknown, issue: (raw: string) => string): string | null {
  if (!label.trim() || !d.name) return "Give the field a name: what you would call it, for example “Customer name”.";
  if (c.data.some((p) => p.name === d.name)) return `This composition already has a data field called “${fieldLabel(d.name)}”. Give this one another name.`;
  if (c.parameters.some((p) => p.name === d.name)) return `“${fieldLabel(d.name)}” is already a parameter of this composition. Give the field another name.`;
  const nameProblem = dataFieldNameProblem(c, d.name);
  if (nameProblem) return sentenceOf(nameProblem);
  if (d.kind === "list") {
    const items = d.items ?? [];
    if (items.length === 0) return "A list’s items need at least one field, for example “Name”.";
    if (items.some((i) => !i.name)) return "Give each item field a name, for example “Name”.";
    const twice = items.find((i, k) => items.findIndex((x) => x.name === i.name) !== k);
    if (twice) return `The list’s items have two fields called “${fieldLabel(twice.name)}”. Give one another name.`;
  }
  const problem = dataFieldProblem(c, d);
  if (problem) return sentenceOf(problem);
  const spec = dataFieldSpec(d);
  if (spec.required && example === undefined && c.scenarios.length > 0) return `Give an example value. This field is always supplied, so ${c.scenarios.length === 1 ? "this composition’s example needs" : `each of this composition’s ${c.scenarios.length} examples needs`} one.`;
  if (example !== undefined) {
    const issues = dataValueIssues(c, spec, example);
    if (issues.length > 0) return `The example value does not fit the field: ${issues.map(issue).join("; ")}.`;
  }
  return null;
}

/** A text that needs a value, in the words the used-by list gives its place. */
export function optionalPlace(c: CompositionDefinition, u: Pick<OptionalValueUse | MissingValue, "state" | "key" | "component" | "id" | "slot" | "path">): string {
  return placeInWords(c, { path: u.path, field: null, resolved: true, place: { kind: "content", state: u.state, key: u.key, component: u.component, ...(u.id ? { id: u.id } : {}), slot: u.slot } });
}

const MISSING = /(template(?:\.[^\s:]+)+): a \$concat part evaluated to nothing/;

/** The expander's refusal of a join whose part evaluated to nothing, traced to the field and the text; null for any other refusal. */
export function missingValueOf(c: CompositionDefinition, input: { data: Json; state?: string }, reason: string): (MissingValue & { field: string }) | null {
  const at = MISSING.exec(reason)?.[1];
  if (!at) return null;
  const choice = selectState(c, input.data, input.state);
  if (!choice.ok) return null;
  const found = missingValueAt(c, choice.state.id, at);
  return found && found.field ? (found as MissingValue & { field: string }) : null;
}

/**
 * A4 review S2: an example refused because a text needs a value it does not give, in a designer's words, for the canvas
 * and the Checks tab; null for any other refusal. The refusal is the expander's own; this only names what it needed.
 */
export function missingValueSaid(c: CompositionDefinition, input: { data: Json; state?: string }, reason: string): { name: string; why: string; checks: string } | null {
  const m = missingValueOf(c, input, reason);
  if (!m) return null;
  const o = { path: m.path, field: m.field, ...(m.item ? { item: m.item } : {}), where: optionalPlace(c, m), use: optionalUse(c, m) };
  const name = optionalValueName(o);
  const why = optionalValueWhy(o);
  return { name, why, checks: `This example gives no value for ${name}, so it cannot be drawn. ${why}. Supply a value in this example, or change how the text uses this field under “What it shows”.` };
}
