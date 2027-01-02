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
import { wireframeFallbackNames } from "./registries";
import { exampleId, kept, staleDrafts, wroteRecord } from "./authoring";
import { draftsToStore, takenIds, validated, type Binding, type LoadedLibrary } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";
import { contractNames, paletteFor, type PaletteId } from "./template-editing";

type Json = Record<string, any>;

/** The purposes a state can have in this design system: its contract's own intents, in its own words. */
export function purposesFor(binding: Binding): Array<{ id: string; label: string; description: string }> {
  return ((binding.contract.intents ?? []) as Json[]).map((i) => ({ id: String(i.id), label: String(i.name ?? i.id), description: String(i.description ?? "") }));
}

/** An intent's description is written for agents and can run long; a designer sees its first sentence. */
export const firstSentence = (text: string) => text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

const article = (w: string) => `${/^[aeiou]/i.test(w) ? "an" : "a"} ${w}`;
const listed = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const spoken = (id: string) => id.replace(/[-_]+/g, " ").toLowerCase();

export interface PurposeGuide {
  id: string;
  label: string;
  /** What it is for: the first sentence of the contract's own description. */
  about: string;
  /** The components its rules require (the contract's component-choice rules for this intent), by contract name. */
  requires: string[];
  /** One line saying what its rule will ask for, or "" when its rules ask for no particular component. */
  needs: string;
  /** What it needs that the insert list cannot place, in a designer's words ("an alert dialog"). */
  missing: string[];
  /** Why it cannot be completed with this design system's insert list, when it cannot. */
  unavailable?: string;
}

/**
 * What each purpose's rules will ask for, and whether the insert list can place it (D1.3a remediation, condition 1).
 * Read from the contract's own component-choice rules and the design system's own insert list, never assumed: a purpose
 * whose rule requires a component nothing here can place is marked, with its reason, the way the insert list marks
 * a place something cannot go. Nothing is relaxed: the rules judge the draft as before.
 */
export function purposeGuideFor(contract: Json, paletteId: PaletteId): PurposeGuide[] {
  const palette = paletteFor(paletteId);
  const names = contractNames(contract);
  const placeable = new Set(palette.filter((e) => e.requires.every((r) => names.has(r))).flatMap((e) => e.requires));
  const nameOf = (component: string) => article((palette.find((e) => e.component === component)?.label ?? spoken(component)).toLowerCase());
  const rules = ((contract.rules ?? []) as Json[]).filter((r) => r.type === "component-choice");
  return ((contract.intents ?? []) as Json[]).map((i) => {
    const id = String(i.id);
    const requires = [...new Set(rules.filter((r) => ((r.appliesTo?.intents ?? []) as string[]).includes(id)).flatMap((r) => (r.require ?? []) as string[]))];
    const missing = requires.filter((r) => !placeable.has(r)).map(nameOf);
    const needs = requires.length > 0 ? `Needs ${listed(requires.map(nameOf))}` : "";
    const unavailable = missing.length === 0 ? undefined : requires.length === 1 ? `${needs}, which can’t be added here yet.` : `${needs}; ${listed(missing)} can’t be added here yet.`;
    return { id, label: String(i.name ?? id), about: firstSentence(String(i.description ?? "")), requires, needs: needs && `${needs}.`, missing, ...(unavailable ? { unavailable } : {}) };
  });
}

/** The purposes of a context's design system, with what each needs (see purposeGuideFor). */
export const purposeGuide = (binding: Binding): PurposeGuide[] => purposeGuideFor(binding.contract, binding.referenceId === "shadcn" ? "shadcn" : "astryx");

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
  // A6.1 (G2): an id held only by a stored definition this build cannot open is taken too.
  if (takenIds(loaded).has(definition.id)) return { ok: false, reason: `a composition “${definition.id}” is kept on this device, though this build can’t open it` };
  const v = await validated(definition, loaded.binding);
  if (!v.ok) return { ok: false, reason: v.issues[0]! };
  const composition = v.definition;
  const { library, issues } = createLibrary([...loaded.library.entries.flatMap((e) => e.versions), composition]);
  if (issues.length > 0) return { ok: false, reason: issues[0]!.message };
  const drafts = [...loaded.stored.drafts, composition];
  // A6.3a supplemental (R-1): this stores every draft the page holds; one made from a block that another tab discarded
  // with its block information is not stored again without it (authoring.ts, staleDrafts: the L-4 check).
  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);
  if (stale) return { ok: false, reason: `${stale}. No composition was made` };
  const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  const now = wroteRecord(loaded, "drafts", written, store);
  const origin = new Map(loaded.origin).set(versionKey(composition.id, composition.version), "device");
  return {
    ok: true,
    loaded: kept({ ...now, library, origin, stored: { ...now.stored, drafts } }, store),
    id: composition.id,
    ...(written.ok ? {} : { warning: `The new composition is kept for this session only: ${written.reason}.` }),
  };
}

const catalogName = (component: string) => component.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());

/**
 * How the canvas draws an insertable: by the design system's own renderers, or (for the names it has none for) as a
 * wireframe. Read from the registry the canvas uses (./registries.ts, the workspace's own), never assumed. Only what is drawn counts: a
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
