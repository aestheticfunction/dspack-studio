/**
 * Composition authoring, the first increment (M1 authoring A1 to A4): create and discard a draft, edit a
 * draft's details, parameters and examples, run its checks, and approve it on this device.
 *
 * Nothing here is a second editor, schema or pipeline. Drafts are forked and edited with editComposition,
 * approved with approveDraft and discarded with discardDraft (composer-core versions.ts); every edited
 * definition is validated by the same loader a packaged composition goes through (definitionIssues); checks
 * are recheck; and the only things written are the workspace's own validated records (storage.ts).
 *
 * Approval is all or nothing. The approved definition hashes differently from the draft (its status is part
 * of it), so it is re-checked under the packaged rules before anything is written, and it is exposed only
 * after the one write that records it succeeded. A failed re-check or write changes nothing.
 */
import {
  approvalRecord,
  approveDraft,
  createLibrary,
  discardDraft,
  promoteBlock,
  transitionIssues,
  editComposition,
  introducedUnresolved,
  pinsFor,
  recheck,
  samePins,
  validateInstanceInput,
  versionKey,
  type Approval,
  type CompositionDefinition,
  type DataReference,
  type Governor,
  type PromotionReport,
  type Scenario,
  type ScenarioResult,
} from "@dspack-studio/composer-core/compositions";
import { approveProtocolChange, type Authority } from "./authority";
import { interactionIssues } from "./interaction";
import type { BlockDefinition } from "@dspack-studio/composer-core/blocks";
import { approvedToStore, definitionIssues, draftsToStore, ownProject, promotionBlockers, promotionsRead, reconcilePromotions, samePromotion, takenIds, unopenedOf, unreadablePromotions, validated, type LoadedLibrary, type VersionCheck } from "./runtime";
import { SAMPLE, wroteHere } from "../../app/external-changes";
import { changedElsewhere, notReadHere, REMOVED_ELSEWHERE } from "../../app/page-writes";
import { readRecord, storedText, withApproval, writeRecord, type KeyValueStore, type Promotion, type WriteResult } from "./storage";

type Json = Record<string, any>;

export type AuthoringResult = { ok: true; loaded: LoadedLibrary; version: number; warning?: string } | { ok: false; reason: string };

const keyOf = (c: CompositionDefinition) => versionKey(c.id, c.version);

/** Rebuild the loaded library around a new library, with the stored drafts and device versions as now held. */
function withLibrary(loaded: LoadedLibrary, library: LoadedLibrary["library"], stored: Partial<LoadedLibrary["stored"]>, origin?: Map<string, "packaged" | "device">): LoadedLibrary {
  return { ...loaded, library, origin: origin ?? loaded.origin, stored: { ...loaded.stored, ...stored } };
}

function draftsWith(loaded: LoadedLibrary, draft: CompositionDefinition): CompositionDefinition[] {
  return [...loaded.stored.drafts.filter((d) => keyOf(d) !== keyOf(draft)), draft];
}

/* ------------------------------------------------------------------ SW-1: what this page read, and what it may write */

type Authored = "drafts" | "versions";

/**
 * SW-1 (STALE-WRITES.md): why this page may not write this library's records now, or null. Every writer stores every draft
 * the page holds, so once either record is no longer the text this page last read or last successfully wrote, another tab
 * or window wrote it, and storing this page's copy would put that tab's saved work back as it was. A project that is no
 * longer listed was removed (`removedSince`): a record stored for it would belong to nothing.
 *
 * Asked immediately before the first write, with nothing awaited in between. Compared with the stored text, not with the
 * drafts held: a page whose own write failed holds more than is stored, and no other tab did that.
 */
function changedSince(loaded: LoadedLibrary, store: KeyValueStore | null, records: readonly Authored[] = ["drafts", "versions"]): string | null {
  const read = loaded.stored.read;
  if (!store || !read) return null;
  const removed = removedSince(store);
  if (removed) return removed;
  // F-1: storage that can't be read, now or when this page loaded, is not another tab's change, and is not said to be. Nothing is
  // written over what could not be compared.
  const now = records.map((kind) => [storedText(kind, store), read[kind]] as const);
  if (now.some(([stored]) => stored === undefined)) return "this browser’s storage can’t be read now";
  if (now.some(([, was]) => was === undefined)) return notReadHere(`${whose(loaded)} compositions`);
  return now.some(([stored, was]) => stored !== was) ? changedElsewhere(`${whose(loaded)} compositions`) : null;
}

/** Only a project's own store can say (context.ts); the Sample's is the browser's, and is never removed. */
function removedSince(store: KeyValueStore): string | null {
  const { listed } = store as { listed?: unknown };
  return typeof listed === "function" && listed() === false ? REMOVED_ELSEWHERE.replace(/^T/, "t") : null;
}

/** The library after a write of one of them: what is stored now is what this page last wrote, unless the write failed. */
export function wroteRecord(loaded: LoadedLibrary, kind: Authored, written: WriteResult, store: KeyValueStore | null): LoadedLibrary {
  const read = loaded.stored.read;
  return written.ok && store && read ? { ...loaded, stored: { ...loaded.stored, read: { ...read, [kind]: storedText(kind, store) } } } : loaded;
}

/**
 * What a writer answers with, in the same step as its last write. F-1: what it changed is this page's own from here on, and
 * the page says so if another tab's write replaces it, for as long as it is open (external-changes.ts).
 */
export function kept(loaded: LoadedLibrary, store: KeyValueStore | null): LoadedLibrary {
  const read = loaded.stored.read;
  if (store && read) {
    const project = (store as { project?: string }).project ?? SAMPLE;
    // The versions first: a draft that was finalized leaves the drafts because of them.
    wroteHere(project, "approved", read.versions);
    wroteHere(project, "drafts", read.drafts);
  }
  return loaded;
}

/** A6.3a corrections: whose block information a refusal speaks of. */
const whose = (loaded: LoadedLibrary) => (ownProject(loaded) ? "this project’s" : "the Sample’s");

/**
 * A6.3a corrections (F-1, L-4): why a write from this page is refused when what it holds no longer matches what is
 * stored. Reloading reads what is stored; nothing is repaired here.
 */
const outOfDate = (loaded: LoadedLibrary) => `${whose(loaded)} block information changed in another tab or window after this page loaded. Reload the page to see what is saved`;

/**
 * A6.3a corrections (F-1): the provenance a promotion writer starts from, as stored now and as this page holds it
 * (reconcilePromotions, the gate's own account). `stored` is null with no device storage: what this page holds is all
 * there is. Unknown when the record cannot be read; stale when this page and the record hold different entries for one
 * composition, which no writer chooses between.
 */
type Provenance = { ok: true; promotions: Promotion[]; stored: Promotion[] | null } | { ok: false; kind: "unknown" | "stale" };
function provenanceNow(loaded: LoadedLibrary, store: KeyValueStore | null): Provenance {
  const held = loaded.stored.promotions ?? [];
  if (!store) return { ok: true, promotions: held, stored: null };
  // A6.3b (RD-5): read as the gate reads it, so a restored project's missing record is not taken as empty.
  const now = promotionsRead(store);
  if (now.status !== "ok" && now.status !== "missing") return { ok: false, kind: "unknown" };
  const stored = now.promoted;
  const r = reconcilePromotions(held, stored);
  return r.conflicts.length > 0 ? { ok: false, kind: "stale" } : { ok: true, promotions: r.promotions, stored };
}

/**
 * A6.3a corrections (F-1): whether a definition of this composition is stored now, as a draft or a version, or that
 * cannot be told (a record that cannot be read). Provenance is not removed, or replaced, while it may govern one.
 */
function storedDefinitionOf(id: string, store: KeyValueStore | null): boolean {
  if (!store) return false;
  const drafts = readRecord("drafts", store);
  const versions = readRecord("versions", store);
  if ((drafts.status !== "ok" && drafts.status !== "missing") || (versions.status !== "ok" && versions.status !== "missing")) return true;
  return drafts.value.drafts.some((d) => d.id === id) || versions.value.approved.some((c) => c.id === id);
}

/**
 * A6.3a corrections (L-4): an ordinary write (an edit, a new draft, an approval) stores every draft this page holds.
 * If one of them was made from a block and the stored record no longer holds that same entry (another tab discarded it,
 * with its draft, or recorded it differently), storing it again would leave a block-made draft without its block
 * information. The write is refused instead, with reload guidance, and nothing is written. A record that cannot be read
 * is left to the gate, which holds every composition of this device until it can be read; nothing here writes it.
 * A6.3a supplemental (R-1): the two drafts writers outside this file, New composition (new-composition.ts) and Convert a
 * screen (conversion.ts), store every held draft the same way, and use this same check.
 *
 * SW-1: and whatever else another tab changed since this page read it (`changedSince`), for every writer, block-made drafts
 * or none. Where it was the block information, that is what is said: it is the more exact reason. `records`: an approval
 * reads the versions as stored now and keeps another tab's, so it asks only after the drafts.
 */
export function staleDrafts(loaded: LoadedLibrary, drafts: readonly CompositionDefinition[], store: KeyValueStore | null, records?: readonly Authored[]): string | null {
  const removed = store && loaded.stored.read ? removedSince(store) : null;
  if (removed) return removed;
  const held = loaded.stored.promotions ?? [];
  const now = store && held.length > 0 ? readRecord("promotions", store) : null;
  if (now?.status === "ok" || now?.status === "missing") {
    const stored = now.status === "ok" ? now.value.promoted : [];
    for (const d of drafts) {
      const mine = held.find((p) => p.composition === d.id);
      if (!mine) continue;
      const theirs = stored.find((p) => p.composition === d.id);
      if (!theirs || !samePromotion(mine, theirs)) return outOfDate(loaded);
    }
  }
  return changedSince(loaded, store, records);
}

/**
 * A1: a draft of an approved version, numbered above every version of its composition. `from` is the approved version
 * it starts from (the one on screen); without it, the newest approved version.
 */
export async function createDraft(loaded: LoadedLibrary, id: string, store: KeyValueStore | null, from?: number): Promise<AuthoringResult> {
  const entry = loaded.library.entry(id);
  if (!entry) return { ok: false, reason: `no composition '${id}'` };
  if (entry.draft) return { ok: false, reason: `draft v${entry.draft.version} already exists; open it to keep editing` };
  if (!entry.approved) return { ok: false, reason: "there is no approved version to start a draft from" };
  const source = from === undefined ? entry.approved : loaded.library.get(id, from);
  if (!source || source.status !== "approved") return { ok: false, reason: `v${from} is not an approved version to start a draft from` };
  // A6.1 (G2): one draft per composition, counting a stored draft this build cannot open. A new draft would replace it
  // when the record is next written, so none is made.
  const unopened = unopenedOf(loaded);
  const hidden = unopened.drafts.find((d) => d.id === id);
  if (hidden) return { ok: false, reason: `draft v${hidden.version} of this composition is kept on this device, but this build can’t open it; a new draft would replace it, so none was made` };
  const r = editComposition(loaded.library, id, source.version, () => {});
  if (!r.ok) return { ok: false, reason: r.reason };
  // A6.1 (G2): numbered above every stored version of the composition, not only those this build opened.
  const above = Math.max(0, ...unopened.approved.filter((c) => c.id === id).map((c) => c.version));
  let draft = r.draft;
  let library = r.library;
  if (draft.version <= above) {
    draft = { ...structuredClone(r.draft), version: above + 1 };
    const rebuilt = createLibrary([...loaded.library.entries.flatMap((e) => e.versions), draft]);
    if (rebuilt.issues.length > 0) return { ok: false, reason: rebuilt.issues[0]!.message };
    library = rebuilt.library;
  }
  const drafts = draftsWith(loaded, draft);
  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);
  if (stale) return { ok: false, reason: `${stale}. No draft was made` };
  const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  const now = wroteRecord(loaded, "drafts", written, store);
  const origin = new Map(loaded.origin).set(keyOf(draft), "device");
  return { ok: true, loaded: kept(withLibrary(now, library, { drafts }, origin), store), version: draft.version, ...(written.ok ? {} : { warning: `The draft is kept for this session only: ${written.reason}.` }) };
}

/**
 * A2: one edit to a draft. The edit receives a mutable copy; the result is validated by the packaged loader
 * and refused, with the reason, if it is not a valid composition. A valid edit replaces the draft and is
 * stored at once. Approved versions are never edited here: editComposition would fork, and this refuses that.
 */
export async function editDraft(loaded: LoadedLibrary, id: string, version: number, edit: (draft: CompositionDefinition) => void, store: KeyValueStore | null): Promise<AuthoringResult> {
  const target = loaded.library.get(id, version);
  if (!target || target.status !== "draft") return { ok: false, reason: "only a draft can be edited; create a draft first" };
  const r = editComposition(loaded.library, id, version, edit);
  if (!r.ok) return { ok: false, reason: r.reason };
  // A4: an edit may not leave a new reference to a value the draft does not declare. The loader does not check a
  // template's references (a reference that names nothing evaluates to nothing, without a refusal), so the editor
  // does, here, for every edit: a binding, an undo, a move out of a repeat. What a draft already held is not counted.
  const dangling = introducedUnresolved(target, r.draft);
  if (dangling.length > 0) return { ok: false, reason: danglingReason(dangling) };
  const v = await validated(r.draft, loaded.binding);
  if (!v.ok) return { ok: false, reason: v.issues[0]! };
  // The draft is kept exactly as the loader reads it back, so it hashes the same in this session and after a
  // reload (a definition's identity is the hash of its JSON).
  const draft = v.definition;
  const library = JSON.stringify(draft) === JSON.stringify(r.draft) ? r.library : createLibrary(r.library.entries.flatMap((e) => e.versions).map((x) => (keyOf(x) === keyOf(draft) ? draft : x))).library;
  const drafts = draftsWith(loaded, draft);
  const stale = staleDrafts(loaded, draftsToStore(loaded, drafts), store);
  if (stale) return { ok: false, reason: `${stale}. This change was not saved` };
  const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  const now = wroteRecord(loaded, "drafts", written, store);
  const origin = new Map(loaded.origin).set(keyOf(draft), "device");
  return { ok: true, loaded: kept(withLibrary(now, library, { drafts }, origin), store), version, ...(written.ok ? {} : { warning: `This edit is kept for this session only: ${written.reason}.` }) };
}

/** Why an edit that would leave references naming nothing is refused, naming each once. */
export function danglingReason(refs: readonly DataReference[]): string {
  const paths = [...new Set(refs.map((r) => r.path))];
  const through = refs.some((r) => r.path.includes(".") && r.field === null);
  const named = paths.map((p) => `“${p}”`).join(", ");
  if (paths.length === 1) return `${named} is not a data field of this composition${through ? ", or an item’s field that can be read from there" : ""}, so what reads it would show nothing. Add the data field first, or choose another`;
  return `${named} are not data fields of this composition${through ? ", or items’ fields that can be read from there" : ""}, so what reads them would show nothing. Add the data fields first, or choose others`;
}

/** A1: discard a draft. A packaged draft is withdrawn on this device only; approved versions are untouched. */
export async function discardDraftVersion(loaded: LoadedLibrary, id: string, version: number, store: KeyValueStore | null): Promise<AuthoringResult> {
  const r = discardDraft(loaded.library, id, version);
  if (!r.ok) return { ok: false, reason: r.reason };
  const key = versionKey(id, version);
  const drafts = loaded.stored.drafts.filter((d) => keyOf(d) !== key);
  const packaged = loaded.packaged.some((c) => keyOf(c) === key);
  const retired = packaged && !loaded.stored.retired.includes(key) ? [...loaded.stored.retired, key] : loaded.stored.retired;
  // A6.3a corrections (F-1): the provenance as stored now and as this page holds it. Entries that disagree are not
  // chosen between: nothing is discarded until a reload. One that cannot be read is left exactly as it is (below).
  const known = provenanceNow(loaded, store);
  if (!known.ok && known.kind === "stale") return { ok: false, reason: `${outOfDate(loaded)}. Nothing was discarded` };
  // SW-1: this stores every other draft the page holds and, for a packaged draft, every approved version it holds: one
  // another tab approved since would be erased. Nothing below is awaited.
  const elsewhere = changedSince(loaded, store);
  if (elsewhere) return { ok: false, reason: `${elsewhere}. The draft was not discarded` };
  let now = loaded;
  // Provenance first: this page's drafts write stores again every draft it holds, so an entry it holds that the record
  // lacks (another tab's discard) is written back before that, or nothing is discarded.
  if (known.ok && known.stored && known.promotions.some((p) => !known.stored!.some((s) => samePromotion(p, s)))) {
    const w = writeRecord("promotions", { promoted: known.promotions.map((p) => ({ ...p })) }, store);
    if (!w.ok) return { ok: false, reason: `the draft was not discarded: its block information could not be saved on this device (${w.reason})` };
  }
  // Withdraw a packaged draft first: if that cannot be recorded, nothing is discarded.
  if (retired !== loaded.stored.retired) {
    const w = writeRecord("versions", { approved: approvedToStore(loaded, loaded.stored.approved).map((c) => structuredClone(c)), retired }, store);
    if (!w.ok) return { ok: false, reason: `the draft was not discarded: ${w.reason}` };
    now = wroteRecord(now, "versions", w, store);
  }
  const written = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  now = wroteRecord(now, "drafts", written, store);
  const origin = new Map(loaded.origin);
  origin.delete(key);
  // A promoted composition discarded before any version was approved is gone: its provenance goes with it. A6.1 (G2): a
  // composition with a stored version this build cannot open is not gone, and keeps its provenance.
  const gone = !r.library.entry(id) && !takenIds({ library: r.library, stored: loaded.stored }).has(id);
  let promotions = known.ok ? known.promotions : loaded.stored.promotions;
  // A6.3a (D7): what another tab promoted since is kept, and what this page holds is kept (F-1); a record that cannot be
  // read is left exactly as it is, and the result says so. Provenance goes only once the draft is gone from storage
  // too, and while no definition of the composition is stored at all (another tab may have finalized it since): a
  // stored definition without it could later be approved without its block's items resolved.
  let provenance: string | null = null;
  if (gone && written.ok) {
    if (!known.ok) provenance = `${unreadablePromotions(loaded)} It was left as it is.`;
    else if (known.promotions.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) {
      const w = writeRecord("promotions", { promoted: known.promotions.filter((p) => p.composition !== id).map((p) => ({ ...p })) }, store);
      if (!w.ok && store) provenance = "Its block information could not be updated on this device, so it still names this composition.";
    }
  }
  if (gone && promotions?.some((p) => p.composition === id) && !storedDefinitionOf(id, store)) promotions = promotions.filter((p) => p.composition !== id);
  // A3: the same for a composition made from a screen. The record is read as stored now, since Build writes it too.
  let conversions = loaded.stored.conversions;
  if (gone) {
    const recorded = readRecord("conversions", store);
    if (recorded.status === "ok" && recorded.value.converted.some((c) => c.composition === id)) {
      conversions = recorded.value.converted.filter((c) => c.composition !== id);
      writeRecord("conversions", { converted: conversions }, store);
    } else if (conversions?.some((c) => c.composition === id)) conversions = conversions.filter((c) => c.composition !== id);
  }
  const warning = [written.ok ? null : `Discarded for this session; ${written.reason}.`, provenance].filter(Boolean).join(" ");
  return { ok: true, loaded: kept(withLibrary(now, r.library, { drafts, retired, promotions, conversions }, origin), store), version, ...(warning ? { warning } : {}) };
}

/**
 * Slice D: promote a block into a new draft composition (composer-core promotion.ts). The block is not
 * changed. The draft goes through the same loader as any composition, is stored with the other drafts, and
 * where it came from is recorded on this device so approval can insist that every block action is resolved.
 * Nothing is approved or published.
 */
/**
 * What a promotion makes, without storing it: the block's composition and report. With an accepted Build surface
 * (D1.3a), its intent comes first and its call's values are the first example, "As accepted in Build". The
 * confirmation shows this same result, so what it says is what will happen.
 */
export function promoteBlockFrom(block: BlockDefinition, reference: string, taken: ReadonlySet<string>, build?: { intent: string; call: Record<string, unknown> }) {
  const source: BlockDefinition = build
    ? ({
        ...block,
        intents: [build.intent, ...block.intents.filter((i) => i !== build.intent)],
        examples: [{ id: "as-accepted-in-build", intent: build.intent, call: structuredClone(build.call) }, ...block.examples],
      } as BlockDefinition)
    : block;
  const promoted = promoteBlock(source, { reference, taken });
  if (build) {
    const first = promoted.composition.scenarios[0];
    if (first) first.title = "As accepted in Build";
  }
  return promoted;
}

export async function promoteBlockDraft(
  loaded: LoadedLibrary,
  block: BlockDefinition,
  reference: string,
  store: KeyValueStore | null,
  /**
   * D1.3a, in a project: the accepted Build surface the block is promoted from. Its intent is the composition's
   * state, its call's values the first example ("As accepted in Build"), and its id and expansion digest are recorded
   * with the promotion. The sample never passes one.
   */
  build?: { surface: string; expansionDigest: string; intent: string; call: Record<string, unknown> },
): Promise<{ ok: true; loaded: LoadedLibrary; version: number; id: string; report: PromotionReport; warning?: string } | { ok: false; reason: string }> {
  const taken = takenIds(loaded);
  const promoted = promoteBlockFrom(block, reference, taken, build);
  const v = await validated(promoted.composition, loaded.binding);
  if (!v.ok) return { ok: false, reason: `the block could not become a composition: ${v.issues[0]}` };
  // Kept exactly as the loader reads it back, so it hashes the same now and after a reload.
  const composition = v.definition;
  const report = promoted.report;
  const { library, issues: rules } = createLibrary([...loaded.library.entries.flatMap((e) => e.versions), composition]);
  if (rules.length > 0) return { ok: false, reason: rules[0]!.message };
  const drafts = draftsWith(loaded, composition);
  const promotion: Promotion = { composition: composition.id, block: block.id, version: block.version, reference, ...(build ? { source: { surface: build.surface, expansionDigest: build.expansionDigest } } : {}) };
  // A6.3a (D7): the record as stored now and what this page holds (F-1): what another tab promoted since is kept, what
  // this page holds is kept, and a record that cannot be read is never replaced. With no device storage (null) this
  // session's own copy is all there is.
  const known = provenanceNow(loaded, store);
  if (!known.ok) return { ok: false, reason: known.kind === "unknown" ? `${whose(loaded)} block information can’t be read, so nothing was made. It was left as it is` : `${outOfDate(loaded)}. Nothing was made` };
  // F-1: an entry already recorded for the new composition's id that says something else is replaced only when it
  // governs nothing stored (one left by an earlier session); another tab's composition by that name is not overwritten.
  const existing = known.promotions.find((p) => p.composition === composition.id);
  if (existing && !samePromotion(existing, promotion) && storedDefinitionOf(composition.id, store)) return { ok: false, reason: `${outOfDate(loaded)}. Nothing was made` };
  // SW-1: this stores every draft the page holds. Nothing below is awaited.
  const elsewhere = changedSince(loaded, store);
  if (elsewhere) return { ok: false, reason: `${elsewhere}. Nothing was made` };
  const promotions = [...known.promotions.filter((p) => p.composition !== composition.id), promotion];
  // Provenance first: a stored draft without it could later be approved without its block actions resolved.
  const recorded = writeRecord("promotions", { promoted: promotions.map((p) => ({ ...p })) }, store);
  // A6.3a: so a draft whose provenance could not be stored is not made at all. Kept for this session only, it would be
  // stored by its next edit, and approvable after a reload with nothing to say it came from a block. F-5: that holds for
  // a library read from device storage whose storage has since become inaccessible (no store now) too; only a library
  // loaded with no device storage at all keeps a promotion for this session.
  if (!recorded.ok && (store || loaded.source)) return { ok: false, reason: "its block information could not be saved on this device, so nothing was made" };
  const written = recorded.ok ? writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store) : recorded;
  const now = wroteRecord(loaded, "drafts", written, store);
  const origin = new Map(loaded.origin).set(keyOf(composition), "device");
  return {
    ok: true,
    loaded: kept(withLibrary(now, library, { drafts, promotions }, origin), store),
    version: 1,
    id: composition.id,
    report,
    ...(written.ok ? {} : { warning: `The new draft is kept for this session only: ${written.reason}.` }),
  };
}

/** Whether a check is the passing check of exactly this definition under these rules: what approval needs. */
export async function checkIsCurrent(governor: Governor, definition: CompositionDefinition, check: VersionCheck | undefined): Promise<boolean> {
  if (!check?.approval || check.definition !== definition) return false;
  return samePins(check.approval.pins, await pinsFor(governor, definition));
}

export type ApproveResult =
  | { ok: true; loaded: LoadedLibrary; approved: CompositionDefinition; approval: Approval; scenarios: ScenarioResult[]; warning?: string }
  | { ok: false; reason: string };

/**
 * A4: a person approves a checked draft on this device.
 *
 * Refused unless the draft's latest check passed for exactly this definition under these rules (a stale
 * pass never approves). The approved definition is re-checked under the same rules; only if that passes is
 * it written, in one write of the versions record. Only then is it exposed. The leftover draft copy is
 * removed afterwards; if that removal cannot be written, loading ignores the copy (runtime.ts).
 */
export async function approveVersion(loaded: LoadedLibrary, governor: Governor, id: string, version: number, check: VersionCheck | undefined, store: KeyValueStore | null, authority?: Authority): Promise<ApproveResult> {
  const draft = loaded.library.get(id, version);
  if (!draft || draft.status !== "draft") return { ok: false, reason: "only a draft can be approved" };
  if (!(await checkIsCurrent(governor, draft, check))) return { ok: false, reason: "run the checks on this exact draft first; approval needs a passing check of the current version" };
  // A private field must be masked on screen before a version that takes it is approved (interaction.ts).
  const blocking = interactionIssues(draft);
  if (blocking.length > 0) return { ok: false, reason: blocking[0]!.text.replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase()) };
  // Transition intent (decision 81): each intended target is reached by an example, or approval waits.
  const unreachable = transitionIssues(draft);
  if (unreachable.length > 0) return { ok: false, reason: unreachable[0]!.replace(/^./, (c) => c.toLowerCase()) };
  // A promoted composition: every block action resolved first (slice D). Never fabricated, never skipped.
  // A6.3a (D6): read from where the approval will be written, as stored now.
  const unresolved = await promotionBlockers(loaded, draft, store);
  if (unresolved.length > 0) return { ok: false, reason: unresolved[0]!.replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase()) };
  const r = approveDraft(loaded.library, id, version);
  if (!r.ok) return { ok: false, reason: r.reason };
  const again = await recheck(governor, r.approved);
  if (!again.approval) return { ok: false, reason: "the approved version did not pass its own re-check, so nothing was approved" };
  const key = versionKey(id, version);
  // Read what is stored now, not this tab's copy: another tab may have approved a different definition under the
  // same composition and version since this tab loaded. Two definitions cannot both be "v{n} approved" here, so
  // that is refused rather than overwritten; and versions another tab approved are kept.
  const versionsText = store ? storedText("versions", store) : undefined;
  const stored = readRecord("versions", store);
  if (stored.status === "malformed" || stored.status === "incompatible") return { ok: false, reason: "the versions approved on this device could not be read, so nothing was approved" };
  const other = stored.value.approved.find((c) => keyOf(c) === key);
  if (other && JSON.stringify(other) !== JSON.stringify(r.approved))
    return { ok: false, reason: ownProject(loaded) ? `a different finalized v${version} is already stored on this device; reload to see it. Nothing was approved here` : `another tab approved a different v${version} on this device; reload to see it. Nothing was approved here` };
  const storedRetired = stored.value.retired.length ? stored.value.retired : loaded.stored.retired;
  const retired = loaded.packaged.some((c) => keyOf(c) === key) && !storedRetired.includes(key) ? [...storedRetired, key] : storedRetired;
  const approved = [...stored.value.approved.filter((c) => keyOf(c) !== key), r.approved];
  // A6.3a (D6): once more, as late as it can be: a record that became unreadable (or changed) while the checks ran
  // stops the approval here, before anything is written.
  const late = await promotionBlockers(loaded, draft, store);
  if (late.length > 0) return { ok: false, reason: late[0]!.replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase()) };
  const drafts = loaded.stored.drafts.filter((d) => keyOf(d) !== key);
  // A6.3a corrections (L-4): the cleanup below stores every other draft this page holds, and the version stores this one.
  const stale = staleDrafts(loaded, [draft, ...draftsToStore(loaded, drafts)], store, ["drafts"]);
  if (stale) return { ok: false, reason: stale };
  // SW-1: the versions read above, which another tab may have added to, are still what is stored: the last check was awaited since.
  if (store && storedText("versions", store) !== versionsText) return { ok: false, reason: changedElsewhere(`${whose(loaded)} compositions`) };
  const written = writeRecord("versions", { approved: approved.map((c) => structuredClone(c)), retired }, store);
  if (!written.ok) return { ok: false, reason: `nothing was approved: ${written.reason}` };
  const cleaned = writeRecord("drafts", { drafts: draftsToStore(loaded, drafts).map((d) => structuredClone(d)) }, store);
  const now = wroteRecord(wroteRecord(loaded, "versions", written, store), "drafts", cleaned, store);
  // Evidence only (versions.ts): the record of this check, never an authorization.
  const evidence = readRecord("approvals", store);
  if (evidence.status !== "incompatible") writeRecord("approvals", withApproval(evidence.value, approvalRecord(again.approval)), store);
  kept(now, store);
  const origin = new Map(loaded.origin).set(key, "device");
  // The person approved what they checked: this definition in the A2UI version in use, and no other (P2b review).
  // The definition's approval is kept above whatever happens here; without this record agents cannot use it.
  let protocolWarning: string | undefined;
  if (authority) {
    const a = authority.available ? await authority.update(approveProtocolChange(r.approved, again.approval.pins.compositionSha256, governor.messageVersion, "device")) : ({ ok: false, reason: authority.reason ?? "unavailable" } as const);
    if (!a.ok)
      protocolWarning = ownProject(loaded)
        ? `v${version} is finalized, but its approval for A2UI ${governor.messageVersion} could not be recorded (${a.reason}), so it is not approved on this device and agents cannot use it.`
        : `The version is approved, but its approval for A2UI ${governor.messageVersion} could not be recorded (${a.reason}), so agents cannot use it yet.`;
  }
  const warning = [cleaned.ok ? null : "The approved version is recorded; the old draft copy could not be removed and will be ignored.", protocolWarning].filter(Boolean).join(" ");
  return {
    ok: true,
    loaded: withLibrary(now, r.library, { drafts, approved, retired }, origin),
    approved: r.approved,
    approval: again.approval,
    scenarios: again.scenarios,
    ...(warning ? { warning } : {}),
  };
}

// ---- Examples (scenarios) -------------------------------------------------------------------------------------

/** "Two hotels, one sold out" -> "two-hotels-one-sold-out"; unique among the ids given. */
export function exampleId(title: string, taken: Iterable<string>): string {
  const base =
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^[^a-z]+/, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "example";
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** A starting value for each declared data field: empty, but of the declared shape. */
export function emptyData(specs: Json[]): Json {
  const out: Json = {};
  for (const spec of specs) {
    if (!spec.required) continue;
    out[spec.name] = emptyValue(spec);
  }
  return out;
}

export function emptyValue(spec: Json): unknown {
  switch (spec.type) {
    case "string":
      return "";
    case "integer":
      return typeof spec.minimum === "number" ? spec.minimum : 0;
    case "boolean":
      return false;
    case "enum":
      return spec.values?.[0] ?? "";
    case "array":
      return [];
    case "object":
      return emptyData(spec.props ?? []);
    default:
      return null;
  }
}

/** The refusals an example may expect: the contract's rules, and the pipeline stages a designer can cause. */
export function refusalOptions(contract: Json): Array<{ value: string; label: string }> {
  const rules = ((contract.rules ?? []) as Json[]).map((r) => ({ value: String(r.id), label: String(r.id) }));
  return [...rules, { value: "data", label: "data" }, { value: "state", label: "state" }];
}

/**
 * What is wrong with an example before it is checked, in a designer's words: its data against the declared
 * fields, its expected refusal against the contract, and its state against the composition.
 */
export function exampleIssues(definition: CompositionDefinition, scenario: Scenario, contract: Json): string[] {
  const issues: string[] = [];
  for (const i of validateInstanceInput(definition, {}, scenario.data as Json)) issues.push(plainDataIssue(i));
  if (scenario.expect === "refused") {
    if (!scenario.refusedBy) issues.push("Choose the rule that should refuse this example.");
    else if (!refusalOptions(contract).some((o) => o.value === scenario.refusedBy)) issues.push(`“${scenario.refusedBy}” is not a rule of this design system.`);
  }
  if (scenario.state && !definition.states.some((s) => s.id === scenario.state)) issues.push(`There is no “${scenario.state}” state.`);
  return issues;
}

/** "$.hotels[0].price: must be >= 1" or "$.errors.0: shorter than 1" -> "Hotels, item 1, price: …". */
export function plainDataIssue(issue: string): string {
  const cut = issue.indexOf(": ");
  const path = cut > 0 ? issue.slice(0, cut) : "";
  const message = cut > 0 ? plainMessage(issue.slice(cut + 2)) : plainMessage(issue);
  const words = path
    .replace(/^\$\.?/, "")
    .split(/\.|(?=\[)/)
    .filter(Boolean)
    .map((part) => {
      const index = /^\[?(\d+)\]?$/.exec(part);
      return index ? `item ${Number(index[1]) + 1}` : part.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase();
    });
  const where = words.join(", ");
  return where ? `${where.charAt(0).toUpperCase()}${where.slice(1)}: ${message}` : message;
}

/** The validator's terse messages, said as a designer would read them. Unknown messages pass through. */
function plainMessage(m: string): string {
  return m
    .replace(/^shorter than (\d+)$/, (_, n) => (n === "1" ? "is empty; it needs some text" : `needs at least ${n} characters`))
    .replace(/^longer than (\d+)$/, (_, n) => `is longer than ${n} characters`)
    .replace(/^below (-?\d+)$/, (_, n) => `must be at least ${n}`)
    .replace(/^above (-?\d+)$/, (_, n) => `must be at most ${n}`)
    .replace(/^expected an integer$/, "needs a whole number")
    .replace(/^required$/, "is required")
    .replace(/^'([^']+)' is not declared$/, (_, k) => `“${k}” is not one of this composition's fields`)
    .replace(/^expected a string$/, "needs text")
    .replace(/^expected one of (.+)$/, (_, v) => `must be one of: ${v}`)
    .replace(/^fewer than (\d+) items?$/, (_, n) => `needs at least ${n} ${n === "1" ? "item" : "items"}`)
    .replace(/^more than (\d+) items?$/, (_, n) => `allows at most ${n} items`);
}

/** A data refusal's reason ("data: $.a: x; $.b: y") as plain sentences. */
export function plainDataReason(reason: string | undefined): string[] {
  if (!reason) return [];
  return reason
    .replace(/^data:\s*/, "")
    .split(/;\s*/)
    .filter(Boolean)
    .map(plainDataIssue);
}
