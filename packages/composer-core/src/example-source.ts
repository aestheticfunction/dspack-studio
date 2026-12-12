/**
 * A1: where a screen made from an example came from (STRUCTURED-PROVENANCE.md; A1.md).
 *
 * A worked example a person made from another example carries an `x-source` extension: a fixed record of the kind of
 * making ("example-copy" for Make it my screen, "example-replay" for keeping a demo replay), the example's id and name as
 * they were, and the design system's name and version. DSPack 0.4's `exampleEntry` admits any `^x-` key, so no
 * specification changes; the shape below is this module's, checked strictly when written and read tolerantly.
 *
 * The record is provenance only. It says nothing about whether the screen is still the same as its source, and nothing
 * about approval, eligibility, publication or execution: no module under compositions, authority, discovery, tasks or
 * prepared reads it (test 13).
 *
 * Before A1, a kept replay and a Make-it-my-screen copy both wrote one sentence into the description instead
 * ("Saved from a demo replay of <id>. …"). That sentence is still read, as a source of unknown kind named by id only, and
 * is never rewritten (SP-3): old copies and old replays cannot be told apart, so a rewrite would have to guess.
 */

export const EXAMPLE_SOURCE = "x-source";

export type ExampleSourceKind = "example-copy" | "example-replay";

export interface SourceSystem {
  name: string;
  version?: string;
}

/** The record as it is written: exactly these keys. */
export interface ExampleSource {
  kind: ExampleSourceKind;
  example: { id: string; name: string };
  system: SourceSystem;
}

/** What a reader gets: a well-formed record, or the legacy sentence's id with nothing else known. */
export type ExampleSourceRead = (ExampleSource & { structured: true }) | { structured: false; kind: "unknown"; example: { id: string } };

const KINDS: readonly ExampleSourceKind[] = ["example-copy", "example-replay"];
const MAX = 200;

/* ------------------------------------------ the legacy sentence ------------------------------------------ */

/** The description every saved demo replay carried before A1, and how it is read back. */
const REPLAY_DESCRIPTION = /^Saved from a demo replay of (\S+?)\. It was not generated from a request\.$/;
export function replayDescription(rootId: string): string {
  return `Saved from a demo replay of ${rootId}. It was not generated from a request.`;
}
/** The root sample a saved replay copy names in its description, if any. */
export function replayRootOf(description: unknown): string | null {
  return typeof description === "string" ? (REPLAY_DESCRIPTION.exec(description)?.[1] ?? null) : null;
}

/* --------------------------------------------- the record --------------------------------------------- */

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

function textProblems(value: unknown, path: string, problems: string[]) {
  if (typeof value !== "string") problems.push(`${path} must be a string`);
  else if (!value.trim()) problems.push(`${path} must not be blank`);
  else if (value.length > MAX) problems.push(`${path} must be at most ${MAX} characters`);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[], path: string, problems: string[]) {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) problems.push(`${path} has an unknown key '${key}'`);
}

/** Every way `value` is not a record this version writes. Empty when it is one. Strict: no other key, at any level. */
export function exampleSourceProblems(value: unknown): string[] {
  const problems: string[] = [];
  if (!isObject(value)) return [`${EXAMPLE_SOURCE} must be an object`];
  onlyKeys(value, ["kind", "example", "system"], EXAMPLE_SOURCE, problems);
  if (!KINDS.includes(value.kind as ExampleSourceKind)) problems.push(`${EXAMPLE_SOURCE}.kind must be one of ${KINDS.join(", ")}`);
  if (!isObject(value.example)) problems.push(`${EXAMPLE_SOURCE}.example must be an object`);
  else {
    onlyKeys(value.example, ["id", "name"], `${EXAMPLE_SOURCE}.example`, problems);
    textProblems(value.example.id, `${EXAMPLE_SOURCE}.example.id`, problems);
    textProblems(value.example.name, `${EXAMPLE_SOURCE}.example.name`, problems);
  }
  if (!isObject(value.system)) problems.push(`${EXAMPLE_SOURCE}.system must be an object`);
  else {
    onlyKeys(value.system, ["name", "version"], `${EXAMPLE_SOURCE}.system`, problems);
    textProblems(value.system.name, `${EXAMPLE_SOURCE}.system.name`, problems);
    if ("version" in value.system) textProblems(value.system.version, `${EXAMPLE_SOURCE}.system.version`, problems);
  }
  return problems;
}

/** The record's own fields, when they are well formed; keys a later version may add are ignored. */
function coreOf(value: unknown): ExampleSource | null {
  if (!isObject(value) || !isObject(value.example) || !isObject(value.system)) return null;
  const core = {
    kind: value.kind,
    example: { id: value.example.id, name: value.example.name },
    system: { name: value.system.name, ...(value.system.version !== undefined ? { version: value.system.version } : {}) },
  };
  return exampleSourceProblems(core).length === 0 ? (core as ExampleSource) : null;
}

/**
 * Where an entry came from, read tolerantly: its `x-source` record when that is well formed, else the legacy sentence in
 * its description, else nothing. A malformed record reads as absent; it is never repaired or rewritten.
 */
export function exampleSourceOf(entry: { description?: unknown; [key: string]: unknown } | null | undefined): ExampleSourceRead | null {
  if (!entry) return null;
  const core = coreOf(entry[EXAMPLE_SOURCE]);
  if (core) return { structured: true, ...core };
  const legacy = replayRootOf(entry.description);
  return legacy ? { structured: false, kind: "unknown", example: { id: legacy } } : null;
}

/** The design system a record names: the contract's own name, and its version when it has one. */
export function sourceSystemOf(contract: { name?: unknown; version?: unknown } | null | undefined): SourceSystem | null {
  if (!contract || typeof contract.name !== "string") return null;
  const system: SourceSystem = { name: contract.name, ...(typeof contract.version === "string" && contract.version.trim() ? { version: contract.version } : {}) };
  const problems: string[] = [];
  textProblems(system.name, "name", problems);
  if (system.version !== undefined) textProblems(system.version, "version", problems);
  return problems.length === 0 ? system : null;
}

/**
 * The entry Make it my screen writes: a new screen of the designer's, with the example's surface and words, and a
 * record of the example it was made from. No description: that field is the designer's to write. Throws when the record
 * would not be well formed (an example name longer than the record allows), so nothing malformed is ever written.
 */
export function exampleCopyEntry(input: {
  id: string;
  intent: string;
  name: string;
  surface: unknown;
  example: { id: string; name?: unknown; prompt?: unknown };
  system: SourceSystem;
}): { id: string; intent: string; name: string; prompt: string; surface: unknown; "x-source": ExampleSource } {
  const { example } = input;
  const exampleName = typeof example.name === "string" && example.name.trim() ? example.name : example.id;
  const record: ExampleSource = { kind: "example-copy", example: { id: example.id, name: exampleName }, system: { ...input.system } };
  const problems = exampleSourceProblems(record);
  if (problems.length > 0) throw new Error(`The copy's source cannot be recorded: ${problems.join("; ")}`);
  return {
    id: input.id,
    intent: input.intent,
    name: input.name,
    prompt: typeof example.prompt === "string" && example.prompt.trim() ? example.prompt : exampleName,
    surface: input.surface,
    [EXAMPLE_SOURCE]: record,
  };
}

/** The record a kept demo replay of `root` carries, or null when it cannot be well formed (then the caller keeps the sentence). */
export function exampleReplaySource(root: { id: string; name?: string }, system: SourceSystem | null | undefined): ExampleSource | null {
  if (!system || root.id.startsWith("block:")) return null;
  const record: ExampleSource = { kind: "example-replay", example: { id: root.id, name: root.name?.trim() ? root.name : root.id }, system: { ...system } };
  return exampleSourceProblems(record).length === 0 ? record : null;
}

/* ------------------------------------------- comparing surfaces ------------------------------------------- */

/** Canonical JSON: key order and undefined values do not matter, nothing else is ignored. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** Whether two surfaces are the same JSON, whatever their key order. Exact: a scripted refinement's marker is a difference. */
export function sameSurface(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b);
}

/* --------------------------------------------- model context --------------------------------------------- */

type ModelExample = { id?: unknown; intent?: unknown; prompt?: unknown; description?: unknown; surface?: unknown; [key: string]: unknown };

/** The few-shot pair dspack-gen builds from an example: its user turn (`prompt ?? description ?? id`) and its surface. */
const pairKey = (e: ModelExample) => `${String(e.intent)}\u0000${String(e.prompt ?? e.description ?? e.id)}\u0000${canonical(e.surface)}`;

/**
 * The examples a model is sent (test 10). dspack-gen pairs every example of a purpose with its surface and does not
 * de-duplicate, so each unchanged copy of an example sent the same pair again. An entry is left out only when all hold:
 * - it records a source (a copy, a kept replay, or the legacy sentence);
 * - its source is an example of the same pair: the same purpose, the same user turn, and exactly the same surface;
 * and of a group of identical pairs whose sources only point at each other, the first is kept. Everything else is sent,
 * in its order: a changed copy, a copy with other words, a copy whose source is missing, and any duplicate that records
 * no source. Equality of the pair is all this claims; it says nothing about two different pairs meaning the same.
 */
export function examplesForModel<E extends ModelExample>(examples: readonly E[] | undefined): E[] {
  const all = examples ?? [];
  const groups = new Map<string, E[]>();
  for (const e of all) {
    const key = pairKey(e);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const omitted = new Set<E>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const ids = new Set(group.map((e) => String(e.id)));
    const repeats = group.filter((e) => {
      const source = exampleSourceOf(e);
      return !!source && source.example.id !== String(e.id) && ids.has(source.example.id);
    });
    const kept = group.filter((e) => !repeats.includes(e));
    for (const e of kept.length > 0 ? repeats : repeats.slice(1)) omitted.add(e);
  }
  return all.filter((e) => !omitted.has(e));
}

/**
 * The contract as a model is given it: the same contract, with `examplesForModel` applied to its examples. Only a
 * pipeline's `contract` argument takes this; a scripted replay, the checks and every save read the whole contract.
 */
export function contractForModel<C extends { examples?: unknown }>(contract: C): C {
  return Array.isArray(contract.examples) ? { ...contract, examples: examplesForModel(contract.examples as ModelExample[]) } : contract;
}
