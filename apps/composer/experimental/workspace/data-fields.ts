/**
 * A4: a draft's data fields in a designer's words (docs/repositioning/d1-publication/functional/A4.md). The operations
 * are composer-core's (data-fields.ts); this file names things: what each declared shape is called, the name a field
 * gets from what the designer calls it, where a field is read, and why one that is still read is not removed.
 */
import { dataFieldKind, dataFieldUses, dataFieldWords, type CompositionDefinition, type DataFieldDeclaration, type DataFieldKind, type DataReference } from "@dspack-studio/composer-core/compositions";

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
  if (kinds.has("repeat")) ways.push("Undo the repeat, or remove the repeated element in Structure");
  if (kinds.has("condition")) ways.push("Remove the conditional part in Structure");
  if (kinds.has("guard")) ways.push("Change when that state is shown, under States");
  if (kinds.has("payload") || kinds.has("action-repeat")) ways.push("Change what the action sends, under “When pressed”");
  if (kinds.has("constraint")) ways.push("A check carried from a block cannot be changed here");
  return `“${fieldLabel(name)}” is still used, so it was not removed. It is read by: ${places.join("; ")}. ${ways.join(". ")}. Then remove the field.`;
}

/** A blank declaration of each kind, with the schema's bounds the form starts from. */
export const NEW_FIELD: Record<DataFieldKind, Omit<DataFieldDeclaration, "name">> = {
  text: { kind: "text", required: true, maxLength: 80 },
  number: { kind: "number", required: true, minimum: 0, maximum: 1000000 },
  boolean: { kind: "boolean", required: true },
  list: { kind: "list", maxItems: 20, items: [{ name: "name", kind: "text", maxLength: 80 }] },
};
