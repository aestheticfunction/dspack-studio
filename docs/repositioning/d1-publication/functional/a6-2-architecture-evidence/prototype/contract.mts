/**
 * A6.2 file-contract checkpoint: a RESEARCH PROTOTYPE of the proposed contract (A6.2-ARCHITECTURE.md, sections 4 to 6).
 *
 * This is not production code and it is not the A6.2 implementation. It exists so that the proposal could be run
 * against the repository's real modules (the shared project parser, the record readers, the definition parser, the
 * loader, the packaged contracts) and so that its fixtures and test vectors are produced by code, not by hand.
 * Nothing in the repository imports it. It imports nothing from the repository: every real function it needs is
 * passed in by the probe that runs it.
 */
import { createHash } from "node:crypto";

type Json = Record<string, any>;
export const HASH_FORM = "sha256:json-stringify/1";
export const HISTORY_LIMIT = 8;
const HEX64 = /^[0-9a-f]{64}$/;
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const onlyKeys = (o: Json, allowed: string[]) => Object.keys(o).every((k) => allowed.includes(k));
const hasAll = (o: Json, needed: string[]) => needed.every((k) => k in o);

/** The serialization the hash is taken over: ECMAScript JSON.stringify, no replacer, no indent. */
export const serialize = (value: unknown): string => JSON.stringify(value);
/** sha256:json-stringify/1 of a JSON value: lowercase hex SHA-256 of the UTF-8 bytes of serialize(value). */
export const portableHash = (value: unknown): string => createHash("sha256").update(Buffer.from(serialize(value), "utf8")).digest("hex");

/** What an item's hash covers, in this key order: its identity, each version's number and hash, finality, provenance. */
export const itemManifest = (item: Json) => ({
  composition: item.composition,
  versions: (item.versions as Json[]).map((v) => ({ version: v.definition.version, contentHash: v.contentHash })),
  finalized: item.finalized,
  promotedFrom: item.promotedFrom ?? null,
  convertedFrom: item.convertedFrom ?? null,
});
export const itemHash = (item: Json): string => portableHash(itemManifest(item));

/* ------------------------------------------------------------------ release history (A6.2-D6) */

export interface History { previousBases: string[]; incomplete: boolean }
/** The distinct digests of a list, in order of first appearance. */
const distinct = (list: string[]) => list.filter((d, i) => list.indexOf(d) === i);
/**
 * The history a save writes. `saving` is the saving build's base digest. `restored` is what the project's restore
 * record holds of the file it was restored from (null: never restored), or "unreadable".
 */
export function historyForSave(saving: string, restored: { file: string; previous: string[]; incomplete: boolean } | null | "unreadable"): History {
  if (restored === null) return { previousBases: [], incomplete: false };
  if (restored === "unreadable") return { previousBases: [], incomplete: true };
  // A resave by the same packaged version adds nothing; otherwise the restored file's own digest joins the list.
  let list = restored.file === saving ? distinct(restored.previous) : distinct([...restored.previous, restored.file]);
  let incomplete = restored.incomplete;
  if (list.length > HISTORY_LIMIT) {
    list = [list[0]!, ...list.slice(list.length - (HISTORY_LIMIT - 1))];
    incomplete = true;
  }
  return { previousBases: list, incomplete };
}

/* ------------------------------------------------------------------ the saver (A6.2-D5) */

export type RecordKind = "versions" | "drafts" | "promotions" | "conversions";
export interface Read { status: "ok" | "missing" | "malformed" | "incompatible" | "unavailable"; value: Json }
export type SaveStop = { code: "content-unreadable" | "promotions-unreadable" | "conflicting-definitions" | "version-rules" | "self-check"; kind?: RecordKind; composition?: string; version?: number; detail?: string };
export type SaveNote = { code: "conversions-not-included" | "history-incomplete" | "identical-duplicate-written-once" | "leftover-draft-copy-not-written" | "provenance-without-composition"; composition?: string; version?: number; kind?: string };
export type SaveResult = { ok: true; section: Json; notes: SaveNote[]; counts: { compositions: number; finalized: number; drafts: number } } | { ok: false; stops: SaveStop[] };

/**
 * Build the `compositions` section from a project's stored records. `read` is the ONLY way in: it is asked for four
 * record kinds and nothing else. The output is built field by field; no stored record is spread into it.
 */
export function buildSection(input: { reference: "astryx" | "shadcn"; baseSha256: string; history: History; read: (kind: RecordKind) => Read }): SaveResult {
  const stops: SaveStop[] = [];
  const notes: SaveNote[] = [];
  const versions = input.read("versions");
  const drafts = input.read("drafts");
  const promotions = input.read("promotions");
  const conversions = input.read("conversions");
  const readable = (r: Read) => r.status === "ok" || r.status === "missing";
  if (!readable(versions)) stops.push({ code: "content-unreadable", kind: "versions", detail: versions.status });
  if (!readable(drafts)) stops.push({ code: "content-unreadable", kind: "drafts", detail: drafts.status });
  if (!readable(promotions)) stops.push({ code: "promotions-unreadable", kind: "promotions", detail: promotions.status });
  if (stops.length) return { ok: false, stops };
  if (!readable(conversions)) notes.push({ code: "conversions-not-included" });
  if (input.history.incomplete) notes.push({ code: "history-incomplete" });

  // The travelling form: the stored definition without its legacy `status`. Nothing else is removed or added.
  const travelling = (c: Json) => { const { status: _status, ...rest } = c; void _status; return rest; };
  type Entry = { definition: Json; finalized: boolean; text: string };
  const byId = new Map<string, Entry[]>();
  const add = (c: Json, finalized: boolean) => {
    const definition = travelling(c);
    const text = serialize(definition);
    const list = byId.get(c.id) ?? [];
    const sameKey = list.filter((e) => e.definition.version === c.version);
    const identical = sameKey.find((e) => e.text === text);
    if (identical) {
      // The same content under the same id and version: one definition. A draft copy an approval left behind is the
      // loader's own superseded draft; a repeated finalized definition is a historical duplicate. Written once.
      if (identical.finalized && !finalized) notes.push({ code: "leftover-draft-copy-not-written", composition: c.id, version: c.version });
      else if (identical.finalized === finalized) notes.push({ code: "identical-duplicate-written-once", composition: c.id, version: c.version });
      else { identical.finalized = true; notes.push({ code: "leftover-draft-copy-not-written", composition: c.id, version: c.version }); }
      return;
    }
    if (sameKey.length) stops.push({ code: "conflicting-definitions", composition: c.id, version: c.version });
    list.push({ definition, finalized, text });
    byId.set(c.id, list);
  };
  for (const c of versions.value.approved as Json[]) add(c, true);
  for (const c of drafts.value.drafts as Json[]) add(c, false);
  if (stops.length) return { ok: false, stops };

  const promoted = new Map<string, Json>((promotions.value.promoted as Json[]).map((p) => [p.composition, p]));
  const converted = new Map<string, Json>(readable(conversions) ? (conversions.value.converted as Json[]).map((c) => [c.composition, c]) : []);
  const items: Json[] = [];
  let nFinal = 0, nDraft = 0;
  for (const id of [...byId.keys()].sort()) {
    const list = byId.get(id)!.sort((a, b) => a.definition.version - b.definition.version);
    const finalized = list.filter((e) => e.finalized).map((e) => e.definition.version);
    const open = list.filter((e) => !e.finalized);
    if (open.length > 1) stops.push({ code: "version-rules", composition: id, detail: "more than one draft" });
    else if (open.length === 1 && open[0]!.definition.version !== list[list.length - 1]!.definition.version) stops.push({ code: "version-rules", composition: id, detail: "a draft is not the highest version" });
    nFinal += finalized.length; nDraft += open.length;
    const p = promoted.get(id);
    const c = converted.get(id);
    const item: Json = {
      composition: id,
      versions: list.map((e) => ({ definition: e.definition, contentHash: portableHash(e.definition) })),
      finalized,
      // Field by field: the promotion as stored, and the conversion as stored WITHOUT the saving project's id.
      ...(p ? { promotedFrom: { block: p.block, version: p.version, reference: p.reference, ...(p.source ? { source: { surface: p.source.surface, expansionDigest: p.source.expansionDigest } } : {}) } } : {}),
      ...(c ? { convertedFrom: { screen: { id: c.screen.id, name: c.screen.name }, at: c.at, surface: { form: c.surface.form, sha256: c.surface.sha256 }, ...(c.source ? { source: c.source } : {}) } } : {}),
    };
    item.itemHash = itemHash(item);
    items.push(item);
  }
  for (const id of promoted.keys()) if (!byId.has(id)) notes.push({ code: "provenance-without-composition", kind: "promotion", composition: id });
  for (const id of converted.keys()) if (!byId.has(id)) notes.push({ code: "provenance-without-composition", kind: "conversion", composition: id });
  if (stops.length) return { ok: false, stops };
  const section: Json = {
    reference: input.reference,
    baseSha256: input.baseSha256,
    ...(input.history.previousBases.length ? { previousBases: input.history.previousBases } : {}),
    ...(input.history.incomplete ? { previousBasesIncomplete: true } : {}),
    hashForm: HASH_FORM,
    items,
  };
  return { ok: true, section, notes, counts: { compositions: items.length, finalized: nFinal, drafts: nDraft } };
}

/* ------------------------------------------------------------------ the strict validator (A6.2-D4) */

export interface Packaged { name: string; dspack: string; version: string; baseSha256: string }
export interface Env {
  packaged: Record<"astryx" | "shadcn", Packaged>;
  /** The record parser: a definition with its legacy literal back, or null when this build cannot represent it. */
  parse: (withStatus: Json) => Json | null;
  /** The receiving build's loader under the bound reference: the reasons it refuses the definition, or none. */
  opens: (definition: Json, reference: "astryx" | "shadcn") => Promise<string[]>;
  /** The receiving build's runtime composition hash of a parsed definition. */
  identity: (definition: Json) => Promise<string>;
}
export type Refusal = { scope: "section" | "composition" | "conversion"; code: string; composition?: string; position?: number; version?: number };

const validPromotion = (p: unknown): boolean =>
  isObject(p) && onlyKeys(p, ["block", "version", "reference", "source"]) && typeof p.block === "string" && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(p.block) && Number.isSafeInteger(p.version) && p.version >= 1 && typeof p.reference === "string" &&
  (p.source === undefined || (isObject(p.source) && onlyKeys(p.source, ["surface", "expansionDigest"]) && typeof p.source.surface === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(p.source.surface) && typeof p.source.expansionDigest === "string" && HEX64.test(p.source.expansionDigest)));
const aName = (v: unknown): v is string => typeof v === "string" && v.trim().length >= 1 && v.length <= 200 && !/[\u0000-\u001f\u007f]/.test(v);
const validConversion = (c: unknown, sourceProblems: (s: unknown) => string[]): boolean =>
  isObject(c) && onlyKeys(c, ["screen", "at", "surface", "source"]) && isObject(c.screen) && onlyKeys(c.screen, ["id", "name"]) && typeof c.screen.id === "string" && /^[A-Za-z0-9._-]{1,128}$/.test(c.screen.id) && aName(c.screen.name) &&
  typeof c.at === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(c.at) && !Number.isNaN(Date.parse(c.at)) &&
  isObject(c.surface) && onlyKeys(c.surface, ["form", "sha256"]) && c.surface.form === "sha256:loader-json/1" && typeof c.surface.sha256 === "string" && HEX64.test(c.surface.sha256) &&
  (c.source === undefined || sourceProblems(c.source).length === 0);

/** Section level: the first finding refuses the section. Returns null when the section may be read item by item. */
export function sectionRefusal(section: unknown, contract: Json, packaged: Env["packaged"]): string | null {
  if (!isObject(section)) return "section-not-object";
  if (!onlyKeys(section, ["reference", "baseSha256", "previousBases", "previousBasesIncomplete", "hashForm", "items"])) return "section-unknown-key";
  if (!hasAll(section, ["reference", "baseSha256", "hashForm", "items"])) return "section-missing-field";
  if (section.reference !== "astryx" && section.reference !== "shadcn") return "reference-unknown";
  if (section.hashForm !== HASH_FORM) return "hash-form-unknown";
  if (typeof section.baseSha256 !== "string" || !HEX64.test(section.baseSha256)) return "base-malformed";
  if (section.previousBases !== undefined) {
    const p = section.previousBases;
    if (!Array.isArray(p) || p.length < 1 || p.length > HISTORY_LIMIT || !p.every((d) => typeof d === "string" && HEX64.test(d)) || distinct(p).length !== p.length) return "history-malformed";
  }
  if (section.previousBasesIncomplete !== undefined && section.previousBasesIncomplete !== true) return "history-malformed";
  if (!Array.isArray(section.items)) return "items-not-array";
  // Design-system identity (A6.2-D3): the travelling vocabulary names the bound reference's design system.
  if (typeof contract.name !== "string" || contract.name.length === 0) return "vocabulary-unnamed";
  if (contract.name !== packaged[section.reference as "astryx" | "shadcn"].name) return "vocabulary-other-system";
  return null;
}

/**
 * Item level, without the receiving build's loader. In this order: the shape (so that the hashes can be computed),
 * both hashes (so that damage is said to be damage), then the rules a well-formed item obeys.
 */
export function itemRefusal(item: unknown, label: string): { code: string; version?: number } | null {
  if (!isObject(item)) return { code: "item-not-object" };
  if (!onlyKeys(item, ["composition", "versions", "finalized", "promotedFrom", "convertedFrom", "itemHash"])) return { code: "item-unknown-key" };
  if (!hasAll(item, ["composition", "versions", "finalized", "itemHash"])) return { code: "item-missing-field" };
  if (typeof item.composition !== "string" || !ID.test(item.composition)) return { code: "item-id-invalid" };
  if (!Array.isArray(item.versions) || item.versions.length === 0) return { code: "versions-empty" };
  for (const v of item.versions) {
    if (!isObject(v) || !onlyKeys(v, ["definition", "contentHash"]) || !hasAll(v, ["definition", "contentHash"]) || !isObject(v.definition)) return { code: "version-entry-malformed" };
    if (!Number.isSafeInteger(v.definition.version) || v.definition.version < 1) return { code: "version-number-invalid" };
    if (typeof v.contentHash !== "string" || !HEX64.test(v.contentHash)) return { code: "content-hash-malformed", version: v.definition.version };
  }
  const f = item.finalized;
  if (!Array.isArray(f) || !f.every((n) => Number.isSafeInteger(n) && n >= 1)) return { code: "finalized-malformed" };
  if (typeof item.itemHash !== "string" || !HEX64.test(item.itemHash)) return { code: "item-hash-malformed" };
  // Integrity: each definition, then the item (identity, version list, finality, provenance).
  for (const v of item.versions) if (portableHash(v.definition) !== v.contentHash) return { code: "content-hash-mismatch", version: v.definition.version };
  if (itemHash(item) !== item.itemHash) return { code: "item-hash-mismatch" };
  // The rules.
  const numbers: number[] = item.versions.map((v: Json) => v.definition.version);
  for (const v of item.versions) {
    if ("status" in v.definition) return { code: "definition-status-present", version: v.definition.version };
    if (v.definition.id !== item.composition) return { code: "definition-id-mismatch", version: v.definition.version };
  }
  if (!numbers.every((n, i) => i === 0 || n > numbers[i - 1]!)) return { code: "versions-not-ascending" };
  if (!f.every((n, i) => i === 0 || n > f[i - 1])) return { code: "finalized-malformed" };
  if (!f.every((n) => numbers.includes(n))) return { code: "finalized-unknown-version" };
  const open = numbers.filter((n) => !f.includes(n));
  if (open.length > 1) return { code: "more-than-one-draft" };
  if (open.length === 1 && open[0] !== numbers[numbers.length - 1]) return { code: "draft-not-highest", version: open[0] };
  // Gate-relevant provenance that cannot be represented refuses the whole composition: the gate is the composition's.
  if (item.promotedFrom !== undefined && !validPromotion(item.promotedFrom)) return { code: "promotion-malformed" };
  if (item.promotedFrom !== undefined && item.promotedFrom.reference !== label) return { code: "promotion-other-system" };
  return null;
}

/* ------------------------------------------------------------------ the stage-zero planner */

export interface PlannedVersion { version: number; finalized: boolean; contentHash: string; identity: string | null; opens: boolean }
export interface Plan {
  ok: true;
  /** What the shared parser returned for the file: planned, not created. */
  project: { name: string; description: string; flows: number; previewRegistry: string };
  /** The binding the new project would get, or null (no section, or the section was refused). */
  binding: { reference: "astryx" | "shadcn" } | null;
  /** The records a later writer would write under a new project id. Promotions first. Conversions have no project yet. */
  records: { promotions: Json[]; versions: Json[]; drafts: Json[]; conversions: Json[] };
  report: {
    /** Always "planned" here: nothing was written, and no project exists. */
    state: "planned";
    section: "absent" | "refused" | "accepted";
    release: Json | null;
    compositions: Array<{ composition: string; name: string; versions: PlannedVersion[]; promoted: boolean; converted: boolean }>;
    refused: Refusal[];
  };
}

export async function planRestore(
  text: string,
  shared: (text: string) => Json,
  env: Env,
  labels: Record<"astryx" | "shadcn", string>,
  sourceProblems: (s: unknown) => string[],
): Promise<Plan | { ok: false; error: string }> {
  // File level: the shared project parser decides, in its own words, exactly as for any import.
  const parsed = shared(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const raw = JSON.parse(text) as Json;
  const plan: Plan = {
    ok: true,
    project: { name: parsed.name, description: parsed.description, flows: parsed.flows.length, previewRegistry: parsed.vocab.previewRegistry },
    binding: null,
    records: { promotions: [], versions: [], drafts: [], conversions: [] },
    report: { state: "planned", section: "absent", release: null, compositions: [], refused: [] },
  };
  if (!("compositions" in raw)) return plan;
  const section = raw.compositions;
  const refusedSection = sectionRefusal(section, parsed.vocab.contract, env.packaged);
  if (refusedSection) {
    plan.report.section = "refused";
    plan.report.refused.push({ scope: "section", code: refusedSection });
    return plan;
  }
  const reference = section.reference as "astryx" | "shadcn";
  const here = env.packaged[reference];
  const contract = parsed.vocab.contract as Json;
  const stated = (v: unknown) => (typeof v === "string" && v.length ? v : null);
  plan.binding = { reference };
  plan.report.section = "accepted";
  plan.report.release = {
    system: here.name,
    packagedVersion: section.baseSha256 === here.baseSha256 ? "same" : "different",
    upstreamVersion: stated(contract.version) === null ? "not-stated" : contract.version === here.version ? "same" : "different",
    dspackFormat: stated(contract.dspack) === null ? "not-stated" : contract.dspack === here.dspack ? "same" : "different",
    copy: { baseSha256: section.baseSha256, version: stated(contract.version), dspack: stated(contract.dspack), previousBases: section.previousBases ?? [], previousBasesIncomplete: section.previousBasesIncomplete === true },
    here: { baseSha256: here.baseSha256, version: here.version, dspack: here.dspack },
  };
  // Every item sharing a composition id is refused: none can be preferred.
  const ids = (section.items as unknown[]).map((i) => (isObject(i) && typeof i.composition === "string" ? i.composition : null));
  const repeated = new Set(ids.filter((id, i) => id !== null && ids.indexOf(id) !== i));
  for (const [position, item] of (section.items as unknown[]).entries()) {
    const id = ids[position];
    const named = id !== null && ID.test(id) ? { composition: id } : { position };
    if (id !== null && repeated.has(id)) { plan.report.refused.push({ scope: "composition", code: "duplicate-composition", ...named }); continue; }
    const r = itemRefusal(item, labels[reference]);
    if (r) { plan.report.refused.push({ scope: "composition", ...r, ...named }); continue; }
    const it = item as Json;
    // Representable: every version, with its literal put back from `finalized`, is a definition this build's parser reads.
    const definitions: Json[] = [];
    let unrepresentable: number | null = null;
    for (const v of it.versions as Json[]) {
      const withStatus = env.parse({ ...v.definition, status: (it.finalized as number[]).includes(v.definition.version) ? "approved" : "draft" });
      if (!withStatus) { unrepresentable = v.definition.version; break; }
      definitions.push(withStatus);
    }
    if (unrepresentable !== null) { plan.report.refused.push({ scope: "composition", code: "definition-unrepresentable", composition: it.composition, version: unrepresentable }); continue; }
    const versions: PlannedVersion[] = [];
    for (const [i, d] of definitions.entries()) {
      const opens = (await env.opens(d, reference)).length === 0;
      versions.push({ version: d.version, finalized: d.status === "approved", contentHash: it.versions[i].contentHash, identity: opens ? await env.identity(d) : null, opens });
      (d.status === "approved" ? plan.records.versions : plan.records.drafts).push(d);
    }
    if (it.promotedFrom) plan.records.promotions.push({ composition: it.composition, ...it.promotedFrom });
    let converted = false;
    if (it.convertedFrom !== undefined) {
      if (validConversion(it.convertedFrom, sourceProblems)) { plan.records.conversions.push({ composition: it.composition, ...it.convertedFrom }); converted = true; }
      else plan.report.refused.push({ scope: "conversion", code: "conversion-malformed", composition: it.composition });
    }
    plan.report.compositions.push({ composition: it.composition, name: String(definitions[definitions.length - 1]!.name), versions, promoted: !!it.promotedFrom, converted });
  }
  return plan;
}
