/**
 * D1.3a: a new composition from scratch, in a project (docs/repositioning/d1-publication/d13a/DESIGN.md, section 7).
 *
 * The smallest valid composition a designer can start from: a unique id made from the name they give, one state with
 * a purpose from the project's own contract intents, a card root with a heading bound to one data field, and one
 * example whose data fills it. A template cannot name `Column` (it is the layout the emitter wraps a card's children
 * in, not a contract component), so the card is the root.
 *
 * Nothing is approved or checked here: the draft is stored like any other, through the same loader, and its checks
 * say what is missing in the rules' own words. A blank screen can be honestly incomplete.
 */
import { createLibrary, versionKey, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { wireframeFallbackNames } from "../../app/registries";
import { exampleId } from "./authoring";
import { validated, type Binding, type LoadedLibrary } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";

type Json = Record<string, any>;

/** The purposes a state can have in this design system: its contract's own intents, in its own words. */
export function purposesFor(binding: Binding): Array<{ id: string; label: string; description: string }> {
  return ((binding.contract.intents ?? []) as Json[]).map((i) => ({ id: String(i.id), label: String(i.name ?? i.id), description: String(i.description ?? "") }));
}

/** The heading each design system's blank card starts with, bound to the composition's one data field. */
function blankTemplate(referenceId: Binding["referenceId"]): Json {
  const title = { $prop: "title" };
  return referenceId === "shadcn"
    ? { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: title }] }, { component: "card-content", children: [] }] }
    : { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: title }] };
}

/** A blank composition, not yet stored. Throws when the name is empty or the purpose is not this design system's. */
export function blankComposition(binding: Binding, input: { name: string; purpose: string }, taken: Iterable<string>): CompositionDefinition {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!name) throw new Error("a composition needs a name");
  if (name.length > 80) throw new Error("a composition's name is at most 80 characters");
  if (!purposesFor(binding).some((p) => p.id === input.purpose)) throw new Error(`“${input.purpose}” is not a purpose in ${binding.label}`);
  const id = exampleId(name, taken).replace(/^example(-\d+)?$/, (m) => m.replace("example", "composition"));
  return {
    id,
    version: 1,
    status: "draft",
    name,
    summary: `${name}, made in Composer on this device.`,
    parameters: [],
    data: [{ name: "title", type: "string", minLength: 1, maxLength: 80 }],
    inputs: [],
    actions: [],
    states: [{ id: "start", purpose: input.purpose, guard: { always: true }, template: blankTemplate(binding.referenceId) }],
    scenarios: [{ id: "example", title: "Example", data: { title: name }, expect: "ok" }],
  } as unknown as CompositionDefinition;
}

/**
 * Store a new composition in the context the library was loaded for, as a draft, through the same loader every
 * composition goes through. Nothing else is written; nothing is approved.
 */
export async function createComposition(
  loaded: LoadedLibrary,
  definition: CompositionDefinition,
  store: KeyValueStore | null,
): Promise<{ ok: true; loaded: LoadedLibrary; id: string; warning?: string } | { ok: false; reason: string }> {
  if (loaded.library.entry(definition.id)) return { ok: false, reason: `a composition “${definition.id}” already exists here` };
  const v = await validated(definition, loaded.binding);
  if (!v.ok) return { ok: false, reason: v.issues[0]! };
  const composition = v.definition;
  const { library, issues } = createLibrary([...loaded.library.entries.flatMap((e) => e.versions), composition]);
  if (issues.length > 0) return { ok: false, reason: issues[0]!.message };
  const drafts = [...loaded.stored.drafts, composition];
  const written = writeRecord("drafts", { drafts: drafts.map((d) => structuredClone(d)) }, store);
  const origin = new Map(loaded.origin).set(versionKey(composition.id, composition.version), "device");
  return {
    ok: true,
    loaded: { ...loaded, library, origin, stored: { ...loaded.stored, drafts } },
    id: composition.id,
    ...(written.ok ? {} : { warning: `The new composition is kept for this session only: ${written.reason}.` }),
  };
}

const catalogName = (component: string) => component.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());

/**
 * How the canvas draws an insertable: by the design system's own renderers, or (for the names it has none for) as a
 * wireframe. Read from the registry the canvas uses (app/registries.ts), never assumed. Only what is drawn counts: a
 * name the emitter folds into another (a field's label becomes its control's label; a select's trigger and options
 * become the Select's) is not in the catalog and is drawn by nothing.
 */
export function drawnBy(reference: Binding["referenceId"], requires: string[], catalog: unknown): { native: boolean; wireframe: string[]; drawn: string[] } {
  const inCatalog = new Set(Object.keys(((catalog as { components?: Record<string, unknown> } | null)?.components ?? {}) as Record<string, unknown>));
  const fallback = new Set(wireframeFallbackNames(reference, catalog));
  const drawn = requires.map(catalogName).filter((n) => inCatalog.has(n));
  const wireframe = drawn.filter((n) => fallback.has(n));
  return { native: wireframe.length === 0, wireframe, drawn };
}
