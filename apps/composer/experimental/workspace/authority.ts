/**
 * The authorization authority on this device (safeguards R1 and R2).
 *
 * Withdrawals used to live in a localStorage record that each tab rewrote from its own in-memory copy. One tab
 * could erase another tab's withdrawal, which then came back as an approval after a reload (reproduced in
 * composer-authority.spec.ts). localStorage has no atomic read-modify-write across tabs. IndexedDB does: one
 * readwrite transaction on one object store is serialized by the browser against every other transaction on it,
 * in any tab. So every change here is a single transaction:
 *   read the current record → apply exactly one change → write it.
 * Nothing is ever written from a copy held in memory.
 *
 * The record (version 2):
 * - `generation`: a persistent counter, raised by every change. Ordering uses it, never the wall clock.
 * - `withdrawn`: current withdrawals, each bound to the exact definition (sha256) and the generation that made it.
 * - `history`: every restored withdrawal, kept. An approval a tab obtained before a withdrawal can never become
 *   valid again just because the version was later restored: the tab compares its approval's generation with
 *   the latest withdrawal of that definition, current or restored.
 *
 * After each change, the other tabs are told on a BroadcastChannel. They never trust the message: they re-read
 * the record. Authorization-sensitive steps also re-read it themselves, so a lost message cannot leave a tab
 * authorizing what was withdrawn.
 *
 * Fail closed: where IndexedDB is unavailable, the authority says so. Nothing can then be restored or used by
 * agents. A withdrawal still takes effect in the tab that made it, labelled as not kept.
 *
 * Migration: a version-1 localStorage record is moved in once, in the first transaction that finds no
 * version-2 record. Every entry is kept as withdrawn, with an ordering generation, and marked `legacy`. A legacy
 * entry applies to its composition and version whatever the definition's hash: its hash was taken before
 * definitions were normalized (decision 81), so the same definition can hash differently now, and matching by
 * hash alone could let it through. The version-1 record is never cleared or rewritten: it stays as evidence, and
 * the version-2 record existing is what prevents a second migration.
 *
 * Only a genuinely absent version-1 record means "no withdrawals". A record that is malformed, of another
 * version, or cannot be read is evidence that withdrawals may exist. Then nothing is written, the old record is
 * left as it is, and the authority blocks every approval on this device (`blockAll`) until it can be read.
 *
 * Identity: an entry names one exact definition (composition, version and hash). Two definitions under the same
 * composition and version are distinct, and withdrawing one never erases the other's withdrawal.
 *
 * Human approval is protocol-specific (P2b review N1, N1b and N4). A composition's definition, version and hash
 * are protocol-neutral, but a person approves what it is in one A2UI version: `approvals` names, for an exact
 * definition, each protocol version a person approved it for, and the generation at which they did. An automatic
 * check never writes here: it refreshes evidence (storage.ts), and only a person's explicit decision records an
 * approval. A protocol approval counts only while the definition is not withdrawn and only if it was recorded at
 * or after the definition's latest withdrawal, so withdrawal stays composition-wide, across every protocol, and a
 * restoration authorizes only the protocol it was made in. A record without `approvals` (written before this) has
 * none: the field is optional, and nothing else in the record changes meaning.
 *
 * The packaged approved definitions were approved by a person at A2UI 0.9.1, the only version there was
 * (PACKAGED_APPROVAL_PROTOCOL). That approval counts as recorded at generation 0, so any withdrawal voids it, and
 * it never stands for 1.0. A version approved on this device before protocol approvals existed has no entry: it
 * stays readable and approved as a definition, and fails closed for agents until a person approves it for the
 * protocol in use.
 */
import type { A2uiLine } from "@dspack-studio/a2ui-versions";
import {
  approvedProtocols as approvedProtocolsFor,
  approveProtocolChange as approveProtocolChangeFor,
  EMPTY_AUTHORITY,
  protocolApproval as protocolApprovalFor,
  type AuthorityChange,
  type AuthorityRecord,
  type AuthorityUpdate,
  type PackagedApproval,
  type ProtocolApproval,
  validAuthority,
} from "@dspack-studio/composer-core/authority";
import { readRecord, type KeyValueStore } from "./storage";

// The record's rules are composer-core's (S1a), shared with any authority; this module keeps the browser's
// storage, its migration and its packaged approval. Everything the workspace imported from here still is.
export {
  approvalIdOf,
  approvalStanding,
  EMPTY_AUTHORITY,
  lastWithdrawalGeneration,
  reinstateChange,
  restoreChange,
  undoWithdrawChange,
  validAuthority,
  withdrawalFor,
  withdrawalsFor,
  withdrawChange,
  type AuthorityChange,
  type AuthorityRecord,
  type AuthorityUpdate,
  type ProtocolApproval,
  type ProtocolApprovalEntry,
  type RestoredEntry,
  type WithdrawalEntry,
} from "@dspack-studio/composer-core/authority";

/** The A2UI version the packaged approved definitions were approved in by a person. */
export const PACKAGED_APPROVAL_PROTOCOL: A2uiLine = "0.9.1";

/**
 * The browser's packaged approval, explicit: a packaged definition carries the approval a person gave it at
 * PACKAGED_APPROVAL_PROTOCOL; a definition approved on this device carries none. Only this workspace counts it;
 * composer-core counts no approval a caller does not pass (record.ts PackagedApproval).
 */
export const browserPackagedApproval = (origin: "packaged" | "device"): PackagedApproval => (origin === "packaged" ? PACKAGED_APPROVAL_PROTOCOL : null);

/**
 * Whether a person approved this exact definition for this A2UI version, as it stands now. The packaged approval
 * counts only for a packaged definition, only at PACKAGED_APPROVAL_PROTOCOL, and only until a withdrawal.
 */
export function protocolApproval(record: AuthorityRecord, c: { id: string; version: number }, sha: string, messageVersion: A2uiLine, origin: "packaged" | "device"): ProtocolApproval {
  return protocolApprovalFor(record, c, sha, messageVersion, browserPackagedApproval(origin));
}

/** Every A2UI version a person has approved this exact definition for, as it stands now. */
export function approvedProtocols(record: AuthorityRecord, c: { id: string; version: number }, sha: string, origin: "packaged" | "device"): A2uiLine[] {
  return approvedProtocolsFor(record, c, sha, browserPackagedApproval(origin));
}

/**
 * A person approves an exact, approved definition for one A2UI version. Refused (no change) while the definition
 * is withdrawn: only a restoration authorizes it again. No change when a current approval for that protocol
 * already exists. Recorded at the current generation, which a later withdrawal exceeds.
 */
export const approveProtocolChange = (c: { id: string; version: number }, sha: string, messageVersion: A2uiLine, origin: "packaged" | "device", at = new Date().toISOString()): AuthorityChange =>
  approveProtocolChangeFor(c, sha, messageVersion, browserPackagedApproval(origin), at);

export interface Authority {
  /** Whether changes can be kept safely here. False: fail closed. */
  readonly available: boolean;
  /** Why not, when unavailable. */
  readonly reason?: string;
  /**
   * The record exists but cannot be established (unreadable evidence): no approval on this device may be used
   * until it can, and nothing is written meanwhile.
   */
  readonly blockAll?: boolean;
  read(): Promise<AuthorityRecord>;
  update(change: AuthorityChange): Promise<AuthorityUpdate>;
  /** Be told that another tab changed the record (re-read it; the message itself carries nothing trusted). */
  subscribe(listener: () => void): () => void;
}

/**
 * A version-1 record (localStorage) moved into version 2: every entry stays withdrawn, in order, marked legacy.
 * Only a genuinely absent record migrates as "nothing withdrawn". Anything unreadable refuses, with the reason;
 * the caller then writes nothing and fails closed.
 */
export function migrateV1(store: KeyValueStore | null): { ok: true; record: AuthorityRecord } | { ok: false; reason: string } {
  if (!store) return { ok: false, reason: "the earlier authorization record cannot be read in this browser, so whether anything was withdrawn is unknown" };
  const v1 = readRecord("authorization", store);
  if (v1.status === "missing") return { ok: true, record: structuredClone(EMPTY_AUTHORITY) };
  if (v1.status !== "ok") return { ok: false, reason: `the earlier authorization record is ${v1.status === "malformed" ? "not in the expected form" : v1.status === "incompatible" ? "of another version" : "unreadable"}, so whether anything was withdrawn is unknown; it is kept as it is` };
  const at = new Date().toISOString();
  const entries = v1.value.withdrawn;
  return { ok: true, record: { version: 2, generation: entries.length, withdrawn: entries.map((w, i) => ({ ...w, generation: i + 1, withdrawnAt: at, legacy: true as const })), history: [] } };
}

// ---- Implementations ----------------------------------------------------------------------------------------

const DB = "composer.experimental.workspace";
const STORE = "authority";
const KEY = "authorization";

/**
 * The browser's authority: one IndexedDB transaction per change, and a BroadcastChannel to tell other tabs. The sample
 * keeps the existing database and channel; a project has its own of each (D1.3a, context.ts `authorityDatabase`), so
 * an approval or withdrawal in one context is never read in another.
 */
export async function browserAuthority(store: KeyValueStore | null, database: string = DB): Promise<Authority> {
  const CHANNEL = `${database}.authority`;
  if (typeof indexedDB === "undefined") return unavailableAuthority("this browser keeps no IndexedDB here, so withdrawals cannot be kept safely across tabs");
  let db: IDBDatabase;
  try {
    db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open(database, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error("blocked"));
    });
  } catch (e) {
    return unavailableAuthority(`the authorization store could not be opened (${e instanceof Error ? e.message : "unknown"})`);
  }
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  const listeners = new Set<() => void>();
  if (channel) channel.onmessage = () => listeners.forEach((l) => l());

  /** One readwrite transaction: read, migrate if needed, apply, write. Serialized by the browser across tabs. */
  const transact = (change: AuthorityChange | null): Promise<AuthorityUpdate> =>
    new Promise((resolve) => {
      let result: AuthorityUpdate = { ok: false, reason: "the change did not complete" };
      let migrated = false;
      try {
        const tx = db.transaction(STORE, "readwrite");
        const os = tx.objectStore(STORE);
        const get = os.get(KEY);
        get.onsuccess = () => {
          let current: AuthorityRecord | null;
          if (get.result === undefined) {
            const m = migrateV1(store);
            if (!m.ok) {
              // Unreadable evidence: write nothing, leave the old record as it is, and fail closed.
              result = { ok: false, reason: m.reason };
              tx.abort();
              return;
            }
            current = m.record;
            migrated = true;
          } else current = validAuthority(get.result);
          if (!current) {
            result = { ok: false, reason: "the stored authorization record is not in the expected form, so nothing is changed or authorized" };
            tx.abort();
            return;
          }
          const next = change ? change(current) : null;
          if (next || migrated) os.put(next ?? current, KEY);
          result = { ok: true, record: next ?? current, changed: !!next };
        };
        tx.oncomplete = () => {
          // The version-1 record is left in place as evidence; the version-2 record now existing prevents a
          // second migration.
          void migrated;
          if (result.ok && result.changed) channel?.postMessage({ changed: true });
          resolve(result);
        };
        tx.onabort = tx.onerror = () => resolve(result.ok ? { ok: false, reason: "the change could not be written" } : result);
      } catch (e) {
        resolve({ ok: false, reason: e instanceof Error ? e.message : "the change could not be written" });
      }
    });

  // Establish the record once before anything relies on it: unreadable evidence blocks every approval here.
  const first = await transact(null);
  if (!first.ok) return blockedAuthority(first.reason);
  return {
    available: true,
    async read() {
      const r = await transact(null);
      if (!r.ok) throw new Error(r.reason);
      return r.record;
    },
    update: (change) => transact(change),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * Fail closed on unreadable evidence: nothing is kept, nothing can be restored, and every approval on this device
 * is treated as withdrawn (`blockAll`) until the record can be read.
 */
export function blockedAuthority(reason: string): Authority {
  return { ...unavailableAuthority(reason), blockAll: true };
}

/** Fail closed: nothing is kept, nothing can be restored; reads report no withdrawals but `available` is false. */
export function unavailableAuthority(reason: string): Authority {
  return {
    available: false,
    reason,
    read: async () => structuredClone(EMPTY_AUTHORITY),
    update: async () => ({ ok: false, reason }),
    subscribe: () => () => {},
  };
}

/**
 * An authority over a shared in-memory value, for tests: changes are serialized as IndexedDB serializes them,
 * and every tab created from the same `shared` sees the same record. `failNext` makes the next write fail.
 */
export function memoryAuthority(shared: { record: AuthorityRecord; queue: Promise<unknown>; listeners: Set<() => void>; failNext?: boolean }): Authority {
  return {
    available: true,
    read: async () => structuredClone(shared.record),
    update(change) {
      const run = shared.queue.then((): AuthorityUpdate => {
        if (shared.failNext) {
          shared.failNext = false;
          return { ok: false, reason: "the write failed" };
        }
        const next = change(structuredClone(shared.record));
        if (next) {
          shared.record = structuredClone(next);
          shared.listeners.forEach((l) => l());
        }
        return { ok: true, record: structuredClone(shared.record), changed: !!next };
      });
      shared.queue = run.catch(() => undefined);
      return run;
    },
    subscribe(listener) {
      shared.listeners.add(listener);
      return () => shared.listeners.delete(listener);
    },
  };
}

export const sharedMemory = (): { record: AuthorityRecord; queue: Promise<unknown>; listeners: Set<() => void>; failNext?: boolean } => ({ record: structuredClone(EMPTY_AUTHORITY), queue: Promise.resolve(), listeners: new Set<() => void>() });
