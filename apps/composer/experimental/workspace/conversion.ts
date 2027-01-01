/**
 * A3: making a composition from a screen kept in Build, in the workspace (docs/repositioning/d1-publication/v5/CONVERSION.md;
 * functional/A3.md). The mapping itself is composer-core's `convertScreen`, a pure function. This module is the part
 * that knows the workspace: it reads what the screen's own emission sends and what the canvas's registry does not
 * draw, runs the draft through the one loader and the governed checks, and keeps the draft and the record of where it
 * came from together.
 *
 * - **Planning changes nothing.** `planConversion` reads; it writes no record, not even a check's evidence. Cancel
 *   therefore leaves the project exactly as it was.
 * - **Both or neither.** `storeConversion` writes the provenance record first and then the draft. If the draft cannot
 *   be written, the provenance record is put back as it was; if the record cannot be written, no draft is made. A
 *   record whose composition does not exist (a write that could not be undone, another tab) is ignored by every reader
 *   and dropped by the next write.
 * - **Provenance is a note.** Nothing that checks, approves or authorizes a composition reads the `conversions` record
 *   (authoring.ts approveVersion, composer-core's eligibility): it is shown, never trusted.
 * - No model is called, nothing is sent anywhere, and no approved version, check record or authority record is touched.
 */
import type { ExampleSource, ExampleSourceRead } from "@dspack-studio/composer-core";
import {
  attach,
  childRefs,
  CONVERSION_INPUT_LIMIT,
  conversionDigest,
  conversionWords,
  convertScreen,
  createLibrary,
  dataFieldStanding,
  dataWords,
  expandInstance,
  optionalValueUses,
  recheck,
  selectState,
  templateRows,
  unresolvedReferences,
  validateInstanceInput,
  versionKey,
  type CompositionDefinition,
  type ConversionDraftStanding,
  type ConversionRefusal,
  type ConversionReport,
  type ConversionSender,
  type ConversionWords,
  type Governor,
  type OptionalValueStanding,
} from "@dspack-studio/composer-core/compositions";
import { kept, plainDataIssue, staleDrafts, wroteRecord } from "./authoring";
import { missingValueOf, optionalPlace, placeInWords } from "./data-fields";
import { slotsOf } from "./honest-wireframe";
import { draftsToStore, takenIds, validated, type Binding, type LoadedLibrary } from "./runtime";
import { canSetText, optionalUse } from "./template-editing";
import { readRecord, writeRecord, type Conversion, type KeyValueStore } from "./storage";

type Json = Record<string, any>;

/** The session key Compositions keeps its A2UI version under (library.tsx), so a plan is checked in the version in use. */
export const A2UI_VERSION_KEY = "composer.experimental.workspace.a2uiVersion";
export function a2uiVersionInUse(): "0.9.1" | "1.0" {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(A2UI_VERSION_KEY) === "1.0" ? "1.0" : "0.9.1";
  } catch {
    return "0.9.1";
  }
}

/** How Build drew a screen (shell/journeys/canvas.tsx `Drawn`), structurally: its own emission, or why there is none. */
export type DrawnScreen = { ok: true; emitted: { messages: unknown[]; catalog: unknown } } | { ok: false; reason: string; casualties: string[] };

/** A screen as Build lists it (shell/journeys/screens.ts `Screen`), structurally. */
export interface ConvertibleScreen {
  id: string;
  name: string;
  intent: string;
  prompt?: string;
  description?: string;
  surface: unknown;
  /** One of the design system's own examples: not the project's screen, so not converted. */
  reference: boolean;
  source?: ExampleSourceRead | null;
  drawn: DrawnScreen;
  /** The component names the project's registry draws as a wireframe. */
  wireframed: ReadonlySet<string>;
}

const componentsOf = (messages: readonly unknown[]): Map<string, Json> => {
  const out = new Map<string, Json>();
  for (const m of messages as Json[]) for (const c of (m?.updateComponents?.components ?? []) as Json[]) out.set(String(c.id), c);
  return out;
};
const actionOf = (c: Json): string | null => (typeof c?.action?.event?.name === "string" ? c.action.event.name : null);

/** Every component of an emission that sends an action, in emission order: what the screen sends, as the emitter wrote it. */
export function sendersOf(messages: readonly unknown[]): ConversionSender[] {
  return [...componentsOf(messages).values()].flatMap((c) => (actionOf(c) === null ? [] : [{ component: String(c.component), action: actionOf(c)! }]));
}

/** The wireframe-drawn names an emission actually uses. */
export function wireframesUsed(messages: readonly unknown[], wireframed: ReadonlySet<string>): string[] {
  return [...new Set([...componentsOf(messages).values()].map((c) => String(c.component)).filter((n) => wireframed.has(n)))];
}

/**
 * Parts the workspace does not draw that hold something that sends an action. The rule is the canvas's own
 * (honest-wireframe.ts): a component drawn as a wireframe shows its declared child slots, and never a child referenced
 * from inside one of its values, as each of shadcn/ui's Tabs sections holds its panel. Whatever sits under such a
 * reference is not on the canvas, so an action declared on it would be one nobody can see.
 */
export function undrawnParts(messages: readonly unknown[], catalog: unknown, wireframed: ReadonlySet<string>): Array<{ part: string; actions: string[] }> {
  const components = componentsOf(messages);
  const schemas = (((catalog as Json | null)?.components ?? {}) as Record<string, Json>) ?? {};
  const out: Array<{ part: string; actions: string[] }> = [];
  for (const c of components.values()) {
    const name = String(c.component);
    if (!wireframed.has(name)) continue;
    const hidden: string[] = [];
    for (const slot of slotsOf(schemas[name])) {
      const records = c[slot.prop];
      if (Array.isArray(records)) for (const r of records) if (r && typeof r === "object" && typeof (r as Json)[slot.child] === "string") hidden.push((r as Json)[slot.child] as string);
    }
    const actions: string[] = [];
    const seen = new Set<string>();
    const stack = [...hidden];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const inside = components.get(id);
      if (!inside) continue;
      const sent = actionOf(inside);
      if (sent !== null) actions.push(sent);
      stack.push(...childRefs(inside));
      // A value-held child of a part that is itself not drawn is not drawn either.
      for (const slot of slotsOf(schemas[String(inside.component)])) {
        const records = inside[slot.prop];
        if (Array.isArray(records)) for (const r of records) if (r && typeof r === "object" && typeof (r as Json)[slot.child] === "string") stack.push((r as Json)[slot.child] as string);
      }
    }
    if (actions.length > 0) out.push({ part: name, actions });
  }
  return out;
}

export type ConversionPlan =
  | { outcome: "refused"; refusals: ConversionRefusal[] }
  /** The loader refused a draft no refusal rule anticipated. Nothing is made, and the reason is the loader's own. */
  | { outcome: "unloadable"; reason: string }
  | { outcome: "made"; definition: CompositionDefinition; report: ConversionReport; checks: { ok: true } | { ok: false; reason: string }; messageVersion: string };

/**
 * What converting a screen would make, without making it. The screen's rules are judged now, by the governor's own
 * lint and the screen's own emission; the draft is read back through the loader and checked by the same re-check a
 * draft gets in Compositions. Reads only.
 */
export async function planConversion(input: { screen: ConvertibleScreen; binding: Binding; governor: Governor; taken: Iterable<string>; names?: Iterable<string>; block: { id: string; name: string } | null }): Promise<ConversionPlan> {
  const { screen, binding, governor } = input;
  let rules: { ok: true } | { ok: false; reason: string; casualties: string[] } = { ok: true };
  if (!screen.drawn.ok) rules = { ok: false, reason: screen.drawn.reason, casualties: [...screen.drawn.casualties] };
  else {
    const lint = governor.lint(screen.surface);
    if (!lint.pass) rules = { ok: false, reason: lint.failures[0]?.message ?? "the surface did not pass lint", casualties: [] };
  }
  const messages = screen.drawn.ok ? screen.drawn.emitted.messages : [];
  const catalog = screen.drawn.ok ? screen.drawn.emitted.catalog : null;
  const result = convertScreen(
    { id: screen.id, name: screen.name, intent: screen.intent, ...(screen.prompt !== undefined ? { prompt: screen.prompt } : {}), ...(screen.description !== undefined ? { description: screen.description } : {}), surface: screen.surface },
    { contract: binding.contract, taken: input.taken, names: input.names ?? [], rules, block: input.block, sends: sendersOf(messages), wireframed: wireframesUsed(messages, screen.wireframed), undrawn: undrawnParts(messages, catalog, screen.wireframed) },
  );
  if (!result.made) return { outcome: "refused", refusals: result.refusals };
  const v = await validated(result.definition, binding);
  if (!v.ok) return { outcome: "unloadable", reason: v.issues[0] ?? "the loader refused it" };
  const checked = await recheck(governor, v.definition);
  const failed = checked.scenarios.find((s) => !s.matches);
  return {
    outcome: "made",
    definition: v.definition,
    report: { ...result.report, rows: rowsAsEditable(result.report.rows, binding.contract as Json) },
    checks: checked.approval ? { ok: true } : { ok: false, reason: failed?.reason ?? "its example was not shown" },
    messageVersion: governor.messageVersion,
  };
}

/** The record of one conversion: where the composition came from. `at` is the caller's clock, so a test can fix it. */
export async function conversionRecord(definition: CompositionDefinition, screen: Pick<ConvertibleScreen, "id" | "name" | "surface" | "source">, project: string, at: Date): Promise<Conversion> {
  const s = screen.source;
  const source: ExampleSource | undefined = s && s.structured ? { kind: s.kind, example: { id: s.example.id, name: s.example.name }, system: { name: s.system.name, ...(s.system.version !== undefined ? { version: s.system.version } : {}) } } : undefined;
  return { composition: definition.id, screen: { id: screen.id, name: screen.name.slice(0, 200) }, project, at: at.toISOString(), surface: await conversionDigest(screen.surface), ...(source ? { source } : {}) };
}

export type StoreConversionResult = { ok: true; loaded: LoadedLibrary; id: string; version: number } | { ok: false; reason: string };

/**
 * Store a planned draft and where it came from, together. The draft is the definition the loader read back (the plan's),
 * so it hashes the same now and after a reload. Refused, with nothing written, when a composition of that id exists,
 * when the library's own version rules refuse it, or when either record cannot be written.
 */
export async function storeConversion(loaded: LoadedLibrary, definition: CompositionDefinition, record: Conversion, store: KeyValueStore | null): Promise<StoreConversionResult> {
  if (record.composition !== definition.id) return { ok: false, reason: "the record does not name this draft" };
  if (definition.status !== "draft" || definition.version !== 1) return { ok: false, reason: "a conversion makes a draft, version 1" };
  if (loaded.library.entry(definition.id)) return { ok: false, reason: `a composition “${definition.id}” already exists here` };
  // A6.1 (G2): an id held only by a stored definition this build cannot open is taken too.
  if (takenIds(loaded).has(definition.id)) return { ok: false, reason: `a composition “${definition.id}” is kept on this device, though this build can’t open it` };
  const v = await validated(definition, loaded.binding);
  if (!v.ok) return { ok: false, reason: v.issues[0] ?? "the loader refused it" };
  const composition = v.definition;
  const { library, issues } = createLibrary([...loaded.library.entries.flatMap((e) => e.versions), composition]);
  if (issues.length > 0) return { ok: false, reason: issues[0]!.message };
  // Read what is stored now, not this view's copy: Build does not hold the library open.
  const before = readRecord("conversions", store);
  if (before.status === "unavailable") return { ok: false, reason: "this browser’s storage cannot be used, so the draft could not be kept" };
  if (before.status === "incompatible") return { ok: false, reason: "this device’s conversion records were written by a newer version of Composer, which this one does not overwrite" };
  // A6.3a supplemental (R-1): the drafts write below stores every draft this page holds; one made from a block that
  // another tab discarded with its block information is not stored again without it (authoring.ts, staleDrafts: the L-4
  // check). Checked before either record is written; nothing is awaited between this check and those writes.
  const drafts = [...loaded.stored.drafts.filter((d) => versionKey(d.id, d.version) !== versionKey(composition.id, composition.version)), composition];
  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);
  if (stale) return { ok: false, reason: `the draft was not made: ${stale}` };
  // A6.1 (G2): a composition kept only as a stored definition this build cannot open keeps its record.
  const known = takenIds({ library, stored: loaded.stored });
  // A record whose composition is gone is dropped here; one for this id (a discarded draft's leftover) is replaced.
  const converted = [...before.value.converted.filter((c) => c.composition !== composition.id && known.has(c.composition)), record];
  const recorded = writeRecord("conversions", { converted }, store);
  if (!recorded.ok) return { ok: false, reason: `the draft was not made: ${recorded.reason}` };
  const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  if (!written.ok) {
    // Put the provenance record back as it was. If even that fails, the record names no composition and is ignored.
    writeRecord("conversions", { converted: before.value.converted }, store);
    return { ok: false, reason: `the draft was not made: ${written.reason}` };
  }
  const now = wroteRecord(loaded, "drafts", written, store);
  const origin = new Map(loaded.origin).set(versionKey(composition.id, composition.version), "device");
  return { ok: true, loaded: kept({ ...now, library, origin, stored: { ...now.stored, drafts, conversions: converted } }, store), id: composition.id, version: composition.version };
}

/** The conversion records of a project that name a composition it still has. Malformed, missing or unreadable: none. */
export function conversionsIn(loaded: LoadedLibrary): Conversion[] {
  return (loaded.stored.conversions ?? []).filter((c) => !!loaded.library.entry(c.composition));
}

/** Where a composition came from, if it was made from a screen on this device. */
export function conversionOf(loaded: LoadedLibrary, id: string): Conversion | undefined {
  return conversionsIn(loaded).find((c) => c.composition === id);
}

/** The compositions made from a screen, oldest first. */
export function conversionsFrom(loaded: LoadedLibrary, screenId: string): Conversion[] {
  return conversionsIn(loaded)
    .filter((c) => c.screen.id === screenId)
    .sort((a, b) => a.at.localeCompare(b.at));
}

export type SourceStanding = { state: "unchanged" } | { state: "changed" } | { state: "removed" };

/**
 * How the screen a composition was made from stands now, from the project's own examples: unchanged (the same stored
 * surface), changed (its digest differs) or removed. Information only: there is nothing to merge and nothing to sync.
 */
export async function sourceStanding(record: Conversion, examples: ReadonlyArray<{ id?: unknown; surface?: unknown }>): Promise<SourceStanding> {
  const now = examples.find((e) => e.id === record.screen.id);
  if (!now) return { state: "removed" };
  return (await conversionDigest(now.surface)).sha256 === record.surface.sha256 ? { state: "unchanged" } : { state: "changed" };
}

/** "9 Dec 2026": the day a record was made, in the reader's own time zone. */
export function conversionDay(record: Conversion): string {
  const d = new Date(record.at);
  return Number.isNaN(d.getTime()) ? "an unknown date" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Rows as the template editor can work on them (A4): of the components that hold a layout row's words as their own
 * text, those whose text the editor cannot set are named, so the report never promises a binding it cannot make.
 */
export function rowsAsEditable(rows: ConversionReport["rows"], contract: Json): ConversionReport["rows"] {
  return rows.map((r) => {
    const fixed = (r.texts ?? []).filter((c) => !canSetText(contract, c));
    const { fixedText: _was, ...rest } = r;
    return fixed.length > 0 ? { ...rest, fixedText: fixed } : rest;
  });
}

/**
 * What a draft made from a screen still leaves to its designer, in the report's own words. `coverage`: what this
 * reading does not cover for this draft, said rather than left for a short list to imply.
 */
export type ConversionNeeds = Omit<ConversionWords, "carried"> & { coverage: string[] };

/**
 * A draft's data fields as they stand (A4), read from the definition alone, so for every state: each declared field and
 * whether anything reads it, what reads a value the draft does not declare, and each example whose values do not fit
 * the declared fields. An example expected to be refused for its data is meant not to fit, and is not named.
 */
export function dataStanding(definition: CompositionDefinition): Pick<ConversionDraftStanding, "fields" | "dangling" | "examples" | "optional"> {
  const dangling: Array<{ where: string; path: string }> = [];
  for (const r of unresolvedReferences(definition)) {
    const where = placeInWords(definition, r);
    if (!dangling.some((d) => d.where === where && d.path === r.path)) dangling.push({ where, path: r.path });
  }
  const examples: Array<{ title: string; problems: string[] }> = [];
  for (const s of definition.scenarios) {
    if (s.expect === "refused" && s.refusedBy === "data") continue;
    const problems = validateInstanceInput(definition, {}, (s.data ?? {}) as Json).map(plainDataIssue);
    if (problems.length > 0) examples.push({ title: s.title ?? s.id, problems });
  }
  return { fields: dataFieldStanding(definition), dangling, examples, optional: optionalStanding(definition) };
}

/**
 * A4 review S2: each text that needs a value a use may leave out (composer-core `optionalValueUses`), with the examples
 * refused for it. An example is named only where the expander refused it and its refusal traces back to that text
 * (`missingValueOf`): a value left out of a text the example does not draw (a repeat over no items, a branch not taken)
 * is no claim about that example (the A4 corrections review's SF1), and a refusal for one value names that value alone.
 * The expander stops at its first refusal, so an example missing two values is named for the second once the first is
 * given. Examples meant to be refused, and examples whose data does not fit (said apart), are not read here. Shown
 * alone, a value left out is the design system's matter: not listed.
 */
function optionalStanding(definition: CompositionDefinition): OptionalValueStanding[] {
  const uses = optionalValueUses(definition).filter((u) => u.use !== "bare");
  if (uses.length === 0) return [];
  const id = (u: { state: string; key: string; slot: string; path: string }) => `${u.state} ${u.key} ${u.slot} ${u.path}`;
  const missing = new Map<string, string[]>();
  const add = (k: string, title: string) => missing.set(k, [...new Set([...(missing.get(k) ?? []), title])]);
  for (const s of definition.scenarios) {
    if (s.expect === "refused") continue;
    const data = (s.data ?? {}) as Json;
    if (validateInstanceInput(definition, {}, data).length > 0) continue;
    const choice = selectState(definition, data, s.state);
    if (!choice.ok) continue;
    const title = s.title ?? s.id;
    const x = expandInstance(definition, { data, ...(s.state ? { state: s.state } : {}), reference: { name: "" } });
    const traced = !x.ok && x.stage === "expand" ? missingValueOf(definition, { data, ...(s.state ? { state: s.state } : {}) }, x.reason) : null;
    if (traced) add(id(traced), title);
  }
  return uses.map((u) => ({ path: u.path, field: u.field, ...(u.item ? { item: u.item } : {}), where: optionalPlace(definition, u), use: optionalUse(definition, u), missingIn: missing.get(id(u)) ?? [] }));
}

/**
 * What is left to author in a draft made from a screen, read from the draft as it stands now, so that what the
 * designer has resolved is no longer listed (as a promoted draft's list does, promotion-panel.tsx), and nothing is
 * listed as resolved that is not.
 *
 * **Data fields, rows and examples are read from the definition** (A4): every state's template, every repeat and
 * condition, every action's payload. They are listed for a draft of any number of states, one field at a time.
 *
 * **Actions and typed fields are read from the draft's one state as its first example draws it.** Two readings meet:
 * - **What is drawn**, by the conversion's own rules (`convertScreen` on the draft's template): which parts send an
 *   action, which typed fields are drawn, which controls are not sent. This reading is only of the drawing: what it
 *   would declare is never taken as declared.
 * - **What the draft declares**, from its own actions and typed fields, matched to what is drawn by the governed
 *   attachment (composer-core's `attach`, the step every check and instance runs): each action declared for the state
 *   has exactly one part that sends it, and every part that sends an action has an action declared for it.
 *
 * So a part given an id is still listed until its action is declared (S1), a declared action nothing sends is named,
 * and each typed field is named on its own until an action carries it (S2). A typed field counts as carried only by an
 * action that exactly one part sends (C1): the attachment binds what an action carries to that one part, so an action
 * two parts send carries nothing. The checks line is the attachment's verdict, and the report is never more than a
 * reading of it: the Checks tab, approval and agents decide.
 *
 * When the draft has more than one state, or its state cannot be drawn as its first example gives it, the second
 * reading is not made, and `coverage` says so: the list is then of data fields and rows only.
 *
 * Null for anything but a draft.
 */
export function conversionNeeds(governor: Governor, definition: CompositionDefinition, wireframed: ReadonlySet<string>): ConversionNeeds | null {
  if (definition.status !== "draft") return null;
  let data: ReturnType<typeof dataStanding>;
  let rows: ConversionReport["rows"];
  try {
    data = dataStanding(definition);
    rows = rowsAsEditable(templateRows(definition), governor.contract as Json);
  } catch {
    return null;
  }
  const drawn = definition.states.length === 1 ? drawnNeeds(governor, definition, wireframed, data, rows) : null;
  if (drawn) return { ...drawn, coverage: [] };
  // Only what the definition itself says: the same words, from a report that lists no drawn part.
  const words = conversionWords({ ...EMPTY_REPORT, rows }, { draft: { ...data, undeclared: [], unsent: [], undeclaredFields: [], carried: [], attach: { ok: true } } });
  const authoring = words.authoring;
  const approval = dataWords(data).approval;
  const coverage =
    definition.states.length > 1
      ? [`This draft has ${definition.states.length} states. Its data fields are read in all of them. Its actions and typed fields are not listed here once a draft has more than one state: see “What actions do” and “What a person can type”, and its Checks tab.`]
      : ["This draft cannot be drawn as its first example gives it, so its actions and typed fields are not listed here. Its data fields are. Its Checks tab says why it cannot be drawn."];
  return { notSent: [], authoring, wireframe: [], approval, agents: [], coverage };
}

const EMPTY_REPORT: ConversionReport = { parts: 0, cut: { name: false, summary: false }, renamed: false, name: "", inputs: [], actions: [], notSent: [], undeclared: [], fieldsWithoutId: [], sameAction: [], silent: [], rows: [], wireframed: [], checksCanPass: true };

/** The reading of a one-state draft as its first example draws it; null when it cannot be drawn that way. */
function drawnNeeds(governor: Governor, definition: CompositionDefinition, wireframed: ReadonlySet<string>, standingData: ReturnType<typeof dataStanding>, rows: ConversionReport["rows"]): Omit<ConversionWords, "carried"> | null {
  const scenario = definition.scenarios[0];
  const state = definition.states[0]!;
  try {
    const data = (scenario?.data ?? {}) as Json;
    const expanded = expandInstance(definition, { data, ...(scenario?.state ? { state: scenario.state } : {}), reference: { name: String(governor.contract.name ?? "") } });
    if (!expanded.ok) return null;
    const emitted = governor.emit(expanded.surface, "conversion-needs");
    if (!emitted.ok) return null;
    const senders = sendersOf(emitted.messages);
    // What is drawn, read by the conversion's rules. Its declarations are hypothetical and are not the draft's.
    const drawn = convertScreen(
      { id: definition.id, name: definition.name, intent: expanded.state.purpose, description: definition.summary, surface: expanded.surface },
      { contract: governor.contract, taken: [], rules: { ok: true }, block: null, sends: senders, wireframed: wireframesUsed(emitted.messages, wireframed), undrawn: [] },
    );
    if (!drawn.made) return null;
    const R = drawn.report;

    // What the draft declares for its state, and how many drawn parts send each.
    const forState = definition.actions.filter((a) => a.states.includes(state.id));
    const sending = new Map<string, number>();
    for (const s of senders) sending.set(s.action, (sending.get(s.action) ?? 0) + 1);
    const labelOf = (node: string) => R.actions.find((a) => a.node === node)?.label ?? R.silent.find((x) => x.node === node)?.label ?? node;
    const attached = forState.filter((a) => (sending.get(a.name) ?? 0) > 0);
    const declaredNames = new Set(forState.map((a) => a.name));
    const declaredNodes = new Set(forState.map((a) => a.node));
    const typed = new Map(definition.inputs.map((i) => [i.node, i]));

    const report: ConversionReport = {
      ...R,
      // The draft's own typed fields that are drawn, by their own names; a limit is the conversion's only while it is still 120.
      inputs: R.inputs.filter((i) => typed.has(i.node)).map((i) => {
        const own = typed.get(i.node)!;
        return { name: own.name, node: i.node, label: i.label, kind: own.kind === "date" ? "date" : "text", maxLength: own.maxLength ?? i.maxLength, limit: i.limit === "conversion" && own.maxLength === CONVERSION_INPUT_LIMIT ? "conversion" : "contract", private: !!own.sensitive };
      }),
      // The draft's own declared actions that a drawn part sends.
      actions: attached.map((a) => ({ name: a.name, node: a.node, label: labelOf(a.node), consequential: !!a.consequential })),
      // A part with an id that sends nothing and has no declaration; one with a declaration is named below instead.
      silent: R.silent.filter((x) => !declaredNodes.has(x.node)),
      // Rows as the template holds them (A4): a row a list repeats is drawn many times and written once.
      rows,
    };
    const verdict = attach(definition, state, emitted.messages as Json[], data);
    const standing: ConversionDraftStanding = {
      ...standingData,
      // Parts with an id that send an action no declaration of this state names.
      undeclared: R.actions.filter((a) => !declaredNames.has(a.name)).map((a) => ({ kind: a.consequential ? "confirmation" : "button", label: a.label })),
      // Declarations of this state that no drawn part sends.
      unsent: forState.filter((a) => (sending.get(a.name) ?? 0) === 0).map((a) => labelOf(a.node)),
      // Typed fields drawn with an id and no typed field declared on them.
      undeclaredFields: R.inputs.filter((i) => !typed.has(i.node)).map((i) => i.label),
      // What the declared actions carry, counted only where exactly one drawn part sends the action (C1): the governed
      // attachment gives an action's carried fields to that one part, so an action two parts send carries nothing.
      carried: [...new Set(forState.filter((a) => sending.get(a.name) === 1).flatMap((a) => a.carries ?? []))],
      attach: verdict.ok ? { ok: true } : { ok: false, reason: verdict.reason },
    };
    report.checksCanPass = verdict.ok;
    const { carried: _carried, ...needs } = conversionWords(report, { draft: standing });
    return needs;
  } catch {
    return null;
  }
}
