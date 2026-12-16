/**
 * A6.2-D5: the saver. It serializes what a project keeps on this device into a compositions section.
 *
 * It is given `read(kind)` for exactly four kinds, the project's `versions`, `drafts`, `promotions` and
 * `conversions` records (A6.3 passes the workspace's own `readRecord` over the project's scoped store). It has no
 * store, so it cannot name another record: not approvals or check evidence, not the authorization record or the
 * authority, not sessions, commitments or preferences, not another project or the Sample. It uses each record's
 * content field by field: `versions.retired` (device state about packaged drafts) is never copied, and a conversion
 * entry is written without its project. It calls no loader and no design system: a definition this build cannot
 * open is written like any other, and planned as unopenable where it is restored.
 *
 * It stops, and returns no section, when authored content or gate-relevant provenance cannot be faithfully
 * represented: an unreadable `versions`, `drafts` or `promotions` record; differing definitions under one id and
 * version (it never chooses one); broken version rules; a number or version the hash form cannot write back; a
 * promotion entry the format cannot hold. It saves with a qualification, which A6.3 must show before the file is
 * made, when only optional metadata is missing: an unreadable `conversions` record (no conversion provenance is
 * written) or incomplete release history (the flag is written). It notes what it left out that was not authored:
 * an identical duplicate written once, a draft copy an approval left behind, a provenance entry with no composition.
 *
 * It never writes to a record, repairs, migrates or omits authored content. Its last step runs the strict validator
 * over the section it built, with the vocabulary it was given; any refusal stops the save, so it never returns a
 * section its own validator refuses.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { Conversion, DeviceVersions, Promotion, ReadResult, StoredConversions, StoredDrafts, StoredPromotions } from "../workspace/storage";
import { HASH_FORM, versionNumber, type CompositionItem, type CompositionsSection, type ConvertedFrom, type PackagedReferences, type PromotedFrom, type ReferenceId, type Refusal, type TravellingDefinition } from "./contract";
import type { History } from "./history";
import { NotRepresentable, itemHash, portableHash, serialize } from "./hash";
import { validateSection } from "./validate";

export type SavedKind = "versions" | "drafts" | "promotions" | "conversions";
export type FourKindReader = (kind: SavedKind) => ReadResult<unknown>;
export type UnreadableStatus = "malformed" | "incompatible" | "unavailable";

export type SaveStop =
  | { code: "content-unreadable"; record: "versions" | "drafts"; status: UnreadableStatus }
  | { code: "promotions-unreadable"; status: UnreadableStatus }
  | { code: "conflicting-definitions"; composition: string; version: number }
  | { code: "version-rules"; composition: string; rule: "more-than-one-draft" | "draft-not-highest" }
  | { code: "content-unrepresentable"; composition: string; version: number }
  | { code: "promotion-unrepresentable"; composition: string }
  | { code: "self-check"; refused: Refusal[] };
export type SaveQualification = { code: "conversions-not-included"; status: UnreadableStatus } | { code: "history-incomplete" };
export type SaveNote =
  | { code: "identical-duplicate"; record: "versions" | "drafts"; composition: string; version: number }
  | { code: "leftover-draft-copy"; composition: string; version: number }
  | { code: "provenance-without-composition"; record: "promotions" | "conversions"; composition: string };
export interface SaveCounts {
  compositions: number;
  versions: number;
  finalized: number;
  drafts: number;
  promoted: number;
  converted: number;
}
export type SaveResult =
  | { ok: true; section: CompositionsSection; qualifications: SaveQualification[]; notes: SaveNote[]; counts: SaveCounts }
  | { ok: false; stops: SaveStop[] };

export interface SaveInput {
  /** The project's bound reference. */
  reference: ReferenceId;
  /** This build's packaged base digest for it. */
  baseSha256: string;
  /** From `historyForSave`. */
  history: History;
  /** The project's four records, each read once. */
  read: FourKindReader;
  /** This build's packaged references (the bound reference's label is what a promotion entry must name). */
  packaged: PackagedReferences;
  /** The project's vocabulary, as the file will carry it: the last self-check validates against it. */
  vocabulary: Record<string, unknown>;
}

const unreadable = (status: string): status is UnreadableStatus => status === "malformed" || status === "incompatible" || status === "unavailable";

/** The definition as it travels: the record parser's output without its top-level `status`, every other key in order. */
const travelling = (d: CompositionDefinition): TravellingDefinition => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "status")) as TravellingDefinition;

interface Kept {
  definition: CompositionDefinition;
  travelling: TravellingDefinition;
  text: string;
  finalized: boolean;
}

export async function buildCompositionsSection(input: SaveInput): Promise<SaveResult> {
  const { reference, baseSha256, history, read, packaged, vocabulary } = input;
  const versions = read("versions");
  const drafts = read("drafts");
  const promotions = read("promotions");
  const conversions = read("conversions");

  const stops: SaveStop[] = [];
  if (unreadable(versions.status)) stops.push({ code: "content-unreadable", record: "versions", status: versions.status });
  if (unreadable(drafts.status)) stops.push({ code: "content-unreadable", record: "drafts", status: drafts.status });
  if (unreadable(promotions.status)) stops.push({ code: "promotions-unreadable", status: promotions.status });
  if (stops.length > 0) return { ok: false, stops };

  const qualifications: SaveQualification[] = [];
  const notes: SaveNote[] = [];
  const conversionsRead = !unreadable(conversions.status);
  if (!conversionsRead) qualifications.push({ code: "conversions-not-included", status: conversions.status as UnreadableStatus });

  // Every stored definition, finalized first, by id and version. Identical copies are written once; differing ones stop.
  const kept = new Map<string, Kept>();
  const conflicted = new Set<string>();
  const take = (d: CompositionDefinition, record: "versions" | "drafts") => {
    if (!versionNumber(d.version)) return void stops.push({ code: "content-unrepresentable", composition: d.id, version: d.version });
    const t = travelling(d);
    let text: string;
    try {
      text = serialize(t);
    } catch (e) {
      if (e instanceof NotRepresentable) return void stops.push({ code: "content-unrepresentable", composition: d.id, version: d.version });
      throw e;
    }
    const key = `${d.id}@${d.version}`;
    const prior = kept.get(key);
    if (!prior) return void kept.set(key, { definition: d, travelling: t, text, finalized: record === "versions" });
    if (prior.text !== text) {
      if (!conflicted.has(key)) stops.push({ code: "conflicting-definitions", composition: d.id, version: d.version });
      conflicted.add(key);
    } else if (prior.finalized && record === "drafts") notes.push({ code: "leftover-draft-copy", composition: d.id, version: d.version });
    else notes.push({ code: "identical-duplicate", record, composition: d.id, version: d.version });
  };
  for (const d of (versions.value as DeviceVersions).approved) take(d, "versions");
  for (const d of (drafts.value as StoredDrafts).drafts) take(d, "drafts");
  if (stops.length > 0) return { ok: false, stops };

  // The version rules the format and the library share: one draft at most, and the highest.
  const byComposition = new Map<string, Kept[]>();
  for (const k of kept.values()) byComposition.set(k.definition.id, [...(byComposition.get(k.definition.id) ?? []), k]);
  const ids = [...byComposition.keys()].sort();
  for (const id of ids) {
    const list = byComposition.get(id)!.sort((a, b) => a.definition.version - b.definition.version);
    const open = list.filter((k) => !k.finalized);
    if (open.length > 1) stops.push({ code: "version-rules", composition: id, rule: "more-than-one-draft" });
    else if (open.length === 1 && list[list.length - 1] !== open[0]) stops.push({ code: "version-rules", composition: id, rule: "draft-not-highest" });
  }

  // Provenance, field by field. A promotion entry the format cannot hold stops the save: it decides a gate.
  const label = packaged[reference]?.label;
  const promoted = new Map<string, PromotedFrom>();
  for (const p of (promotions.value as StoredPromotions).promoted as Promotion[]) {
    if (!byComposition.has(p.composition)) {
      notes.push({ code: "provenance-without-composition", record: "promotions", composition: p.composition });
      continue;
    }
    if (!versionNumber(p.version) || p.reference !== label) {
      stops.push({ code: "promotion-unrepresentable", composition: p.composition });
      continue;
    }
    promoted.set(p.composition, { block: p.block, version: p.version, reference: p.reference, ...(p.source ? { source: { surface: p.source.surface, expansionDigest: p.source.expansionDigest } } : {}) });
  }
  if (stops.length > 0) return { ok: false, stops };
  const converted = new Map<string, ConvertedFrom>();
  if (conversionsRead) {
    for (const c of (conversions.value as StoredConversions).converted as Conversion[]) {
      if (!byComposition.has(c.composition)) {
        notes.push({ code: "provenance-without-composition", record: "conversions", composition: c.composition });
        continue;
      }
      const s = c.source;
      converted.set(c.composition, {
        screen: { id: c.screen.id, name: c.screen.name },
        at: c.at,
        surface: { form: c.surface.form, sha256: c.surface.sha256 },
        ...(s ? { source: { kind: s.kind, example: { id: s.example.id, name: s.example.name }, system: { name: s.system.name, ...(s.system.version !== undefined ? { version: s.system.version } : {}) } } } : {}),
      });
    }
  }

  const items: CompositionItem[] = [];
  for (const id of ids) {
    const list = byComposition.get(id)!;
    const shaped: Record<string, unknown> = {
      composition: id,
      versions: await Promise.all(list.map(async (k) => ({ definition: k.travelling, contentHash: await portableHash(k.travelling) }))),
      finalized: list.filter((k) => k.finalized).map((k) => k.definition.version),
    };
    if (promoted.has(id)) shaped.promotedFrom = promoted.get(id);
    if (converted.has(id)) shaped.convertedFrom = converted.get(id);
    shaped.itemHash = await itemHash(shaped);
    items.push(shaped as unknown as CompositionItem);
  }
  if (history.incomplete) qualifications.push({ code: "history-incomplete" });
  const section: CompositionsSection = {
    reference,
    baseSha256,
    ...(history.previousBases.length > 0 ? { previousBases: [...history.previousBases] } : {}),
    ...(history.incomplete ? { previousBasesIncomplete: true as const } : {}),
    hashForm: HASH_FORM,
    items,
  };

  // The last check: the section must pass the strict validator, every item accepted.
  const check = await validateSection(section, vocabulary, packaged);
  if (!check.ok || check.refused.length > 0 || check.items.length !== items.length) return { ok: false, stops: [{ code: "self-check", refused: check.refused }] };

  const all = items.flatMap((i) => i.versions);
  return {
    ok: true,
    section,
    qualifications,
    notes,
    counts: { compositions: items.length, versions: all.length, finalized: items.reduce((n, i) => n + i.finalized.length, 0), drafts: all.length - items.reduce((n, i) => n + i.finalized.length, 0), promoted: promoted.size, converted: converted.size },
  };
}
