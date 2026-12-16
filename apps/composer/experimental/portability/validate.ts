/**
 * A6.2-D4: the strict validator of a compositions section (A6.2-ARCHITECTURE.md, sections 6 and 8).
 *
 * It reads the section only: never the rest of the file, which the shared project parser (app/project-portability.ts,
 * unchanged) reads and refuses or accepts as it always has, unknown outer fields included. This validator is strict
 * only inside the section: a key its schema does not name refuses the level it appears at.
 *
 * Section level: one refusal, and no item is read. Composition level: each item is refused or accepted on its own,
 * in this order:
 *   1. every item sharing a composition id with another is refused, before anything else is read of it, so that no
 *      repeated item can win by being the one that validates;
 *   2. shape (keys, id, versions, numbers, hash fields, finalized as a list of safe integers);
 *   3. a number the hash form cannot write back (A6.2-D2's qualification), before any hash is taken;
 *   4. each contentHash, naming every version that differs; then the itemHash;
 *   5. the rules: no status, ids agree, versions and finalized ascending, finalized names versions, one draft at most
 *      and the highest; then this build's record parser (representable or not, and, after it accepts, whether its
 *      reading without `status` serializes as the file's definition: the owner's fixed-point requirement for SF-1);
 *      then the promotion entry.
 * A malformed promotion entry refuses the whole composition, finalized versions included, so that nothing arrives
 * outside a gate the entry would have made applicable. A malformed conversion entry is dropped and named; its
 * composition is kept.
 *
 * The validator evaluates no approval, runs no check, opens nothing under a design system and writes nothing. A
 * definition it accepts is the record parser's reading of it with the legacy `status` put back from `finalized`
 * ("approved" says only that the content is final: A6-D1); without that `status`, the reading serializes exactly as
 * the file's definition, the content its contentHash covers.
 */
import { exampleSourceProblems, type ExampleSource } from "@dspack-studio/composer-core";
import { CONVERSION_DIGEST_FORM, parseCompositionsSidecar, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { COMPOSITION_ID, HASH_FORM, HEX64, HISTORY_LIMIT, REFERENCE_IDS, hasKeys, isObject, onlyKeys, own, versionNumber, type CompositionCode, type ConvertedFrom, type PackagedReferences, type PromotedFrom, type ReferenceId, type Refusal, type SectionCode } from "./contract";
import { itemHash, portableHash, representable, serialize } from "./hash";

export interface ValidItem {
  position: number;
  composition: string;
  versions: Array<{ version: number; finalized: boolean; contentHash: string; definition: CompositionDefinition }>;
  promotedFrom?: PromotedFrom;
  convertedFrom?: ConvertedFrom;
  itemHash: string;
}
type SectionRefusal = Extract<Refusal, { scope: "section" }>;
export type SectionValidation =
  | { ok: false; refused: [SectionRefusal] }
  | { ok: true; reference: ReferenceId; baseSha256: string; previousBases: string[]; previousBasesIncomplete: boolean; items: ValidItem[]; refused: Refusal[] };

const SECTION_KEYS = ["reference", "baseSha256", "previousBases", "previousBasesIncomplete", "hashForm", "items"];
const SECTION_REQUIRED = ["reference", "baseSha256", "hashForm", "items"];
const ITEM_KEYS = ["composition", "versions", "finalized", "promotedFrom", "convertedFrom", "itemHash"];
const ITEM_REQUIRED = ["composition", "versions", "finalized", "itemHash"];
const VERSION_KEYS = ["definition", "contentHash"];
const SURFACE_ID = /^[A-Za-z0-9._-]{1,80}$/;
const SCREEN_ID = /^[A-Za-z0-9._-]{1,128}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const aName = (v: unknown): v is string => typeof v === "string" && v.trim().length >= 1 && v.length <= 200 && !/[\u0000-\u001f\u007f]/.test(v);

/**
 * This build's record parser over one definition, with the status the file's `finalized` gives it; null if refused,
 * or if the parser would change it. The owner's fixed-point requirement (A6.2-D4 as qualified for SF-1): the parsed
 * definition without its top-level `status` must serialize exactly as the file's definition does, so that what is
 * planned is what the content hash covers. A member the parser drops, a string it trims, a default it supplies or
 * strict members it reorders make the two differ; the file is not changed and neither is the parser.
 */
function parseDefinition(definition: Record<string, unknown>, status: "approved" | "draft"): CompositionDefinition | null {
  const probe = parseCompositionsSidecar({ compositionsSidecar: "0.3", status, reference: { name: "probe", dspack: "0", version: "0" }, baseSha256: "0".repeat(64), blocks: [], compositions: [{ ...definition, status }] });
  if (!probe.ok || probe.sidecar.compositions.length !== 1) return null;
  const parsed = probe.sidecar.compositions[0]!;
  if (parsed.status !== status || parsed.id !== definition.id || parsed.version !== definition.version) return null;
  const reading = Object.fromEntries(Object.entries(parsed).filter(([key]) => key !== "status"));
  return representable(reading) && serialize(reading) === serialize(definition) ? parsed : null;
}

/** A promotion entry under the stored record's rules (storage.ts), with a version that names exactly one version. */
function promotion(v: unknown): PromotedFrom | null {
  if (!isObject(v) || !onlyKeys(v, ["block", "version", "reference", "source"]) || !hasKeys(v, ["block", "version", "reference"])) return null;
  if (typeof v.block !== "string" || !versionNumber(v.version) || typeof v.reference !== "string") return null;
  if (!own(v, "source")) return { block: v.block, version: v.version, reference: v.reference };
  const s = v.source;
  if (!isObject(s) || !onlyKeys(s, ["surface", "expansionDigest"]) || typeof s.surface !== "string" || !SURFACE_ID.test(s.surface) || typeof s.expansionDigest !== "string" || !HEX64.test(s.expansionDigest)) return null;
  return { block: v.block, version: v.version, reference: v.reference, source: { surface: s.surface, expansionDigest: s.expansionDigest } };
}

/** A conversion entry under the stored record's rules (storage.ts), without `project`, rebuilt field by field. */
function conversion(v: unknown): ConvertedFrom | null {
  if (!isObject(v) || !onlyKeys(v, ["screen", "at", "surface", "source"]) || !hasKeys(v, ["screen", "at", "surface"])) return null;
  const screen = v.screen;
  if (!isObject(screen) || !onlyKeys(screen, ["id", "name"]) || typeof screen.id !== "string" || !SCREEN_ID.test(screen.id) || !aName(screen.name)) return null;
  if (typeof v.at !== "string" || !INSTANT.test(v.at) || Number.isNaN(Date.parse(v.at))) return null;
  const surface = v.surface;
  if (!isObject(surface) || !onlyKeys(surface, ["form", "sha256"]) || surface.form !== CONVERSION_DIGEST_FORM || typeof surface.sha256 !== "string" || !HEX64.test(surface.sha256)) return null;
  const entry: ConvertedFrom = { screen: { id: screen.id, name: screen.name }, at: v.at, surface: { form: CONVERSION_DIGEST_FORM, sha256: surface.sha256 } };
  if (!own(v, "source")) return entry;
  if (exampleSourceProblems(v.source).length > 0) return null;
  const s = v.source as ExampleSource;
  return { ...entry, source: { kind: s.kind, example: { id: s.example.id, name: s.example.name }, system: { name: s.system.name, ...(s.system.version !== undefined ? { version: s.system.version } : {}) } } };
}

type ItemResult = { item?: ValidItem; refused: Refusal[] };

async function checkItem(raw: unknown, position: number, label: string): Promise<ItemResult> {
  const refuse = (code: CompositionCode, extra: { composition?: string; version?: number } = {}): ItemResult => ({ refused: [{ scope: "composition", code, position, ...extra }] });
  if (!isObject(raw)) return refuse("item-not-object");
  const id = typeof raw.composition === "string" && COMPOSITION_ID.test(raw.composition) ? raw.composition : undefined;
  const named = id ? { composition: id } : {};
  if (!onlyKeys(raw, ITEM_KEYS)) return refuse("item-unknown-key", named);
  if (!hasKeys(raw, ITEM_REQUIRED)) return refuse("item-missing-field", named);
  if (!id) return refuse("item-id-invalid");

  // Shape.
  if (!Array.isArray(raw.versions) || raw.versions.length === 0) return refuse("versions-empty", named);
  const entries = raw.versions as unknown[];
  for (const e of entries) if (!isObject(e) || !onlyKeys(e, VERSION_KEYS) || !hasKeys(e, VERSION_KEYS) || !isObject(e.definition)) return refuse("version-entry-malformed", named);
  const versions = entries as Array<{ definition: Record<string, unknown>; contentHash: unknown }>;
  for (const e of versions) if (!versionNumber(e.definition.version)) return refuse("version-number-invalid", named);
  for (const e of versions) if (typeof e.contentHash !== "string" || !HEX64.test(e.contentHash)) return refuse("content-hash-malformed", { ...named, version: e.definition.version as number });
  if (!Array.isArray(raw.finalized) || !raw.finalized.every(versionNumber)) return refuse("finalized-malformed", named);
  const finalized = raw.finalized as number[];
  if (typeof raw.itemHash !== "string" || !HEX64.test(raw.itemHash)) return refuse("item-hash-malformed", named);

  // A number the hash form cannot write back: refused before any hash is taken, never hashed as null.
  if (!representable(raw)) return refuse("number-not-representable", named);

  // Both hashes: every changed version is named; then the manifest.
  const changed: Refusal[] = [];
  for (const e of versions) if ((await portableHash(e.definition)) !== e.contentHash) changed.push({ scope: "composition", code: "content-hash-mismatch", position, composition: id, version: e.definition.version as number });
  if (changed.length > 0) return { refused: changed };
  if ((await itemHash(raw)) !== raw.itemHash) return refuse("item-hash-mismatch", named);

  // The rules, reached only by a file a saver wrote that way, or whose hashes someone recomputed.
  for (const e of versions) if (own(e.definition, "status")) return refuse("definition-status-present", { ...named, version: e.definition.version as number });
  for (const e of versions) if (e.definition.id !== id) return refuse("definition-id-mismatch", { ...named, version: e.definition.version as number });
  const numbers = versions.map((e) => e.definition.version as number);
  for (let i = 1; i < numbers.length; i++) if (numbers[i]! <= numbers[i - 1]!) return refuse("versions-not-ascending", named);
  for (let i = 1; i < finalized.length; i++) if (finalized[i]! <= finalized[i - 1]!) return refuse("finalized-malformed", named);
  for (const n of finalized) if (!numbers.includes(n)) return refuse("finalized-unknown-version", { ...named, version: n });
  const drafts = numbers.filter((n) => !finalized.includes(n));
  if (drafts.length > 1) return refuse("more-than-one-draft", named);
  if (drafts.length === 1 && finalized.length > 0 && drafts[0]! < finalized[finalized.length - 1]!) return refuse("draft-not-highest", { ...named, version: drafts[0]! });

  const parsed: ValidItem["versions"] = [];
  for (const e of versions) {
    const version = e.definition.version as number;
    const isFinal = finalized.includes(version);
    const definition = parseDefinition(e.definition, isFinal ? "approved" : "draft");
    if (!definition) return refuse("definition-unrepresentable", { ...named, version });
    parsed.push({ version, finalized: isFinal, contentHash: e.contentHash as string, definition });
  }

  let promotedFrom: PromotedFrom | undefined;
  if (own(raw, "promotedFrom")) {
    const p = promotion(raw.promotedFrom);
    if (!p) return refuse("promotion-malformed", named);
    if (p.reference !== label) return refuse("promotion-other-system", named);
    promotedFrom = p;
  }
  const refused: Refusal[] = [];
  let convertedFrom: ConvertedFrom | undefined;
  if (own(raw, "convertedFrom")) {
    const c = conversion(raw.convertedFrom);
    if (c) convertedFrom = c;
    else refused.push({ scope: "conversion", code: "conversion-malformed", position, composition: id });
  }
  return { item: { position, composition: id, versions: parsed, ...(promotedFrom ? { promotedFrom } : {}), ...(convertedFrom ? { convertedFrom } : {}), itemHash: raw.itemHash }, refused };
}

/**
 * Validates a compositions section against the file's vocabulary (`contract`, the shared parser's) and this build's
 * packaged references. Never changes what it is given.
 */
export async function validateSection(section: unknown, vocabulary: Record<string, unknown>, packaged: PackagedReferences): Promise<SectionValidation> {
  const refuse = (code: SectionCode): SectionValidation => ({ ok: false, refused: [{ scope: "section", code }] });
  if (!isObject(section)) return refuse("section-not-object");
  if (!onlyKeys(section, SECTION_KEYS)) return refuse("section-unknown-key");
  if (!hasKeys(section, SECTION_REQUIRED)) return refuse("section-missing-field");
  if (typeof section.reference !== "string" || !(REFERENCE_IDS as readonly string[]).includes(section.reference)) return refuse("reference-unknown");
  const reference = section.reference as ReferenceId;
  if (section.hashForm !== HASH_FORM) return refuse("hash-form-unknown");
  if (typeof section.baseSha256 !== "string" || !HEX64.test(section.baseSha256)) return refuse("base-malformed");
  let previousBases: string[] = [];
  if (own(section, "previousBases")) {
    const p = section.previousBases;
    if (!Array.isArray(p) || p.length < 1 || p.length > HISTORY_LIMIT || !p.every((d) => typeof d === "string" && HEX64.test(d)) || new Set(p).size !== p.length) return refuse("history-malformed");
    previousBases = [...(p as string[])];
  }
  if (own(section, "previousBasesIncomplete") && section.previousBasesIncomplete !== true) return refuse("history-malformed");
  if (!Array.isArray(section.items)) return refuse("items-not-array");
  // A6.2-D3: the travelling vocabulary names the design system, compared with the packaged reference's name exactly.
  const name = vocabulary.name;
  if (typeof name !== "string" || name.length === 0) return refuse("vocabulary-unnamed");
  if (name !== packaged[reference].name) return refuse("vocabulary-other-system");

  const items = section.items as unknown[];
  const idOf = (raw: unknown) => (isObject(raw) && typeof raw.composition === "string" && COMPOSITION_ID.test(raw.composition) ? raw.composition : undefined);
  const count = new Map<string, number>();
  for (const raw of items) {
    const id = idOf(raw);
    if (id) count.set(id, (count.get(id) ?? 0) + 1);
  }
  const refused: Refusal[] = [];
  const valid: ValidItem[] = [];
  for (const [position, raw] of items.entries()) {
    const id = idOf(raw);
    if (id && count.get(id)! > 1) {
      refused.push({ scope: "composition", code: "duplicate-composition", position, composition: id });
      continue;
    }
    const r = await checkItem(raw, position, packaged[reference].label);
    refused.push(...r.refused);
    if (r.item) valid.push(r.item);
  }
  return { ok: true, reference, baseSha256: section.baseSha256, previousBases, previousBasesIncomplete: section.previousBasesIncomplete === true, items: valid, refused };
}
