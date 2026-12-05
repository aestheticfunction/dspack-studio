/**
 * D1.3a: a project's compositions in the project's lifecycle (docs/repositioning/d1-publication/d13a/DESIGN.md,
 * section 6). Only the experimental build has them; the shell reaches this module through a dynamic import behind the
 * literal flag, so a default build carries none of it.
 *
 * Delete removes the project entry first (projects.ts) and these records after, so an interrupted delete can leave
 * only unreachable records, never a listed project whose compositions are missing.
 */
import { authorityDatabase, PROJECT_ID, projectKeys, scopedStore } from "./context";
import { browserStore, readRecord, type KeyValueStore } from "./storage";

type Listable = KeyValueStore & { readonly length: number; key(index: number): string | null; removeItem(key: string): void };

const listable = (): Listable | null => browserStore() as Listable | null;

/**
 * How many compositions a project keeps on this device: each composition id once, whether it has a draft, approved
 * versions or both. Null when a record cannot be read, so a confirmation never says "none" for compositions it could
 * not count.
 */
export function compositionCount(base: Listable | null = listable(), projectId: string): number | null {
  if (!PROJECT_ID.test(projectId)) return 0;
  const store = scopedStore(base, { kind: "project", id: projectId, name: "", referenceId: "astryx" });
  if (!store) return 0;
  const drafts = readRecord("drafts", store);
  const versions = readRecord("versions", store);
  if (drafts.status === "malformed" || drafts.status === "incompatible" || versions.status === "malformed" || versions.status === "incompatible") return null;
  return new Set([...drafts.value.drafts.map((d) => d.id), ...versions.value.approved.map((c) => c.id)]).size;
}

const deleteDatabase = (name: string): Promise<void> =>
  new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve();
      const request = indexedDB.deleteDatabase(name);
      // Blocked: another tab still has it open. It is deleted when that tab closes it; nothing here waits on it.
      request.onsuccess = request.onerror = request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });

/**
 * Remove every record a deleted project kept on this device, and its device-authority database. Returns how many
 * stored records were removed. An id that could step outside its scope removes nothing.
 */
export async function removeProjectRecords(base: Listable | null = listable(), projectId: string, drop: (database: string) => Promise<void> = deleteDatabase): Promise<number> {
  if (!base || !PROJECT_ID.test(projectId)) return 0;
  const keys = projectKeys(base, projectId);
  for (const key of keys) base.removeItem(key);
  await drop(authorityDatabase({ kind: "project", id: projectId, name: "", referenceId: "astryx" }));
  return keys.length;
}
