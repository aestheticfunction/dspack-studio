/**
 * A6.3b: where a restore's report is found again (A6.3-ARCHITECTURE.md 11.3; A6.3-D11).
 *
 * - What arrived opens **once**, automatically, when the restore completes: Projects marks the restored id before it
 *   opens the project, and the project chip takes the mark when it is drawn for that id.
 * - The Compositions line is a status (announced) on its first appearance after a restore only; afterwards a plain region.
 * - The report itself is always the project's restore record, read when it is shown: nothing here holds a copy of it.
 * - The Compositions line's dismissal is a device preference for that project (`restoreNotice`), never saved into a copy.
 *
 * In memory, for this page only: a reload finds the record through the chip and the line, not the automatic opening.
 */
import { PROJECT_ID, scopedStore } from "../workspace/context";
import { browserStore, readRecord, writeRecord, type KeyValueStore, type RestoreRecord } from "../workspace/storage";

let pending: string | null = null;
const fresh = new Map<string, "fresh" | "announced">();

/** Projects: the restore of `id` completed; What arrived opens once when the project is drawn. */
export function reportOnOpen(id: string): void {
  pending = id;
  fresh.set(id, "fresh");
}
/** The chip: true once, for the id Projects marked. */
export function takeReport(id: string): boolean {
  if (pending !== id) return false;
  pending = null;
  return true;
}
/** The Compositions line: whether this is its first appearance since the restore (a pure read). */
export const isFresh = (id: string): boolean => fresh.get(id) === "fresh";
/** The Compositions line, once drawn: later appearances are not announced. */
export function markAnnounced(id: string): void {
  if (fresh.has(id)) fresh.set(id, "announced");
}

const contextOf = (id: string) => ({ kind: "project" as const, id, name: "", referenceId: "astryx" as const });
function storeOf(id: string, base?: KeyValueStore | null): KeyValueStore | null {
  if (!PROJECT_ID.test(id)) return null;
  return scopedStore((base === undefined ? browserStore() : base) as never, contextOf(id)) as KeyValueStore | null;
}

/** The project's restore record, or null when it has none (or it cannot be read: then nothing is claimed about a restore). */
export function restoreRecordOf(id: string, base?: KeyValueStore | null): RestoreRecord | null {
  const store = storeOf(id, base);
  if (!store) return null;
  const read = readRecord("restore", store);
  return read.status === "ok" ? read.value : null;
}

/** Whether the designer put the Compositions line away for this restore. */
export function lineDismissed(id: string, record: RestoreRecord, base?: KeyValueStore | null): boolean {
  const store = storeOf(id, base);
  if (!store) return false;
  const read = readRecord("restoreNotice", store);
  return read.status === "ok" && read.value.dismissedAt >= record.at;
}

/** Dismiss writes the notice dismissal (a device preference) and nothing else. */
export function dismissLine(id: string, now: Date, base?: KeyValueStore | null): boolean {
  const store = storeOf(id, base);
  if (!store) return false;
  return writeRecord("restoreNotice", { dismissedAt: now.toISOString() }, store).ok;
}

/** The date a report names, in the designer's own words for dates. */
export const restoreDate = (at: string): string => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
