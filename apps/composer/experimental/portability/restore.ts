/**
 * A6.3b: restoring a project copy, and recovering a restore that did not finish (A6.3-ARCHITECTURE.md sections 5, 6,
 * 9.2 and 10, as qualified by A6.3-D1 to D5 and D14; A6.3b.md, sections 2 to 4 and RD-1 to RD-3, RD-7, RD-8).
 *
 * A6.2's planner is the boundary: this module parses no composition, computes no portable hash and decides no refusal.
 * It writes what `planRestore` planned, under a project id it mints, and adds one registry entry.
 *
 * The invariants it keeps:
 * - Nothing is written under an existing id, and nothing outside the new id's keys except one registry entry.
 * - A project is listed only after everything was written, read back in its reader's form and verified.
 * - **An unconfirmed registry commit never authorizes deletion.** Content is removed only after a definite refusal of
 *   the add **and** a readable registry without the id, or by the sweep for a journal that never reached "staged".
 * - No automatic second add (A6.3-D1, RD-1): an entry that may have committed and is then absent is preserved, and the
 *   designer is offered Finish restoring.
 * - Destructive work runs inside the restore's own lock, held (A6.3-D3); without Web Locks nothing destructive runs
 *   and no restore starts (RD-2).
 * - No approval, authorization, check evidence or authority state is read or written.
 *
 * Not guaranteed (A6.3-D2, D5; section 7 of the architecture): another tab's change to the project list made in the
 * same moment as a commit; persistence through a browser killed seconds after "restored"; content another tab clears.
 */
import { addProjectEntry, type AddProjectResult } from "../../app/project-registry";
import { loadFlows } from "../../app/flows";
import { loadVocab, type StoredProject } from "../../app/projects";
import { PROJECT_ID, projectKeys, scopedStore } from "../workspace/context";
import { removeProjectRecords } from "../workspace/project-records";
import { browserStore, KEYS, NAMESPACE, readRecord, restoreKeys, writeRecord, type KeyValueStore, type RecordKind, type RestoreJournal, type RestoreRecord } from "../workspace/storage";
import { receivingEnv } from "./env";
import { browserLocks, REGISTRY_LOCK, restoreLock, type Locks } from "./locks";
import { planRestore, type PlanEnv, type RestorePlan } from "./plan";

/** For the shell, which opens the project a restore has listed, and so writes the project list, under the same lock. */
export { REGISTRY_LOCK };

/** The browser storage a restore works in: localStorage, or a double in tests. */
export type Base = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key"> & { readonly length: number };

export interface RestoreDeps {
  base: Base;
  /** Null: this browser has no Web Locks (RD-2). */
  locks: Locks | null;
  plan: PlanEnv;
  now: () => Date;
  newId: () => string;
  wait: (ms: number) => Promise<void>;
  /** The registry's add (`addProjectEntry`), replaceable for fault injection. */
  add: (project: StoredProject) => AddProjectResult;
  /** The block provenance a restore keeps: the application's own validation of what travelled. */
  provenance: (raw: unknown, examples: ReadonlyArray<{ id: string; surface?: unknown }>) => Promise<Record<string, unknown>>;
  digest: (text: string) => Promise<string>;
}

export type NotRestoredReason = "no-locks" | "storage" | "registry-unreadable" | "quota" | "write" | "changed";

export type RestoreOutcome =
  | { kind: "refused-file"; error: string }
  | { kind: "not-restored"; name: string; reason: NotRestoredReason; leftover: boolean }
  | { kind: "unconfirmed"; id: string; name: string }
  | { kind: "did-not-finish"; id: string; name: string }
  | { kind: "content-missing"; id: string; name: string }
  | { kind: "restored"; id: string; name: string; record: RestoreRecord };

export type RecoveryRow =
  | { kind: "did-not-finish"; id: string; name: string; actions: boolean }
  | { kind: "unconfirmed"; id: string; name: string }
  | { kind: "unreadable-journal"; id: string; removable: boolean }
  | { kind: "registry-unreadable" }
  | { kind: "orphan"; id: string; name: string }
  | { kind: "content-missing"; id: string; name: string };

export type FinishOutcome =
  | { kind: "restored"; id: string; name: string }
  | { kind: "did-not-finish"; id: string; name: string }
  | { kind: "unconfirmed"; id: string; name: string }
  | { kind: "not-added"; id: string; name: string; reason: "quota" | "write" }
  | { kind: "refused"; id: string; why: "no-locks" | "busy" | "listed" | "registry-unreadable" | "journal-unreadable" | "content-changed" | "content-unreadable" };

export type RemoveOutcome = { kind: "removed"; id: string; leftover: boolean } | { kind: "refused"; id: string; why: "no-locks" | "busy" | "listed" | "registry-unreadable" };

/* ------------------------------------------------------------------ the registry, read as it is */

const REGISTRY = "composer.projects.v1";
/** About the time a write takes to reach another tab, and a little more (the architecture's experiment 03). */
const SETTLE_MS = 50;

type Registry = { readable: true; list: unknown[] } | { readable: false };
/** The project list as `addProjectEntry` reads it: absent is an empty list; anything but a list cannot be read. */
function readRegistry(base: Base): Registry {
  try {
    const raw = base.getItem(REGISTRY);
    if (raw === null) return { readable: true, list: [] };
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? { readable: true, list: parsed } : { readable: false };
  } catch {
    return { readable: false };
  }
}
const entryOf = (r: Registry, id: string): Record<string, unknown> | undefined =>
  r.readable ? (r.list.find((e) => !!e && typeof e === "object" && (e as { id?: unknown }).id === id) as Record<string, unknown> | undefined) : undefined;
/** A6.3-D1: the entry listed under the id is this restore's, by its content, not merely by its id. */
const sameEntry = (found: Record<string, unknown>, mine: StoredProject) =>
  JSON.stringify([found.id, found.name, found.description, found.source, found.createdAt]) === JSON.stringify([mine.id, mine.name, mine.description, mine.source, mine.createdAt]);

/* ------------------------------------------------------------------ writing, keeping the browser's error name */

type Written = { key: string; text: string };
type Failure = { reason: "quota" | "write" };
const failureOf = (error: unknown): Failure => ({ reason: error instanceof Error && error.name === "QuotaExceededError" ? "quota" : "write" });
const quotaIn = (reason: string): Failure => ({ reason: /QuotaExceededError/.test(reason) ? "quota" : "write" });

const contextOf = (id: string) => ({ kind: "project" as const, id, name: "", referenceId: "astryx" as const });
const scoped = (base: Base, id: string) => scopedStore(base, contextOf(id)) as KeyValueStore & { removeItem(key: string): void };
const recordKey = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${KEYS[kind].slice(NAMESPACE.length)}`;

/**
 * RD-7: a plain key written as the application writes it (`saveVocab`, `saveFlows`, `saveBlockProvenance`: the same key,
 * `JSON.stringify`, and nothing written for an empty list or map), keeping the browser's error, and read back as text.
 */
function writePlain(base: Base, key: string, value: unknown, written: Written[]): Failure | null {
  const text = JSON.stringify(value);
  try {
    base.setItem(key, text);
  } catch (error) {
    return failureOf(error);
  }
  written.push({ key, text });
  try {
    return base.getItem(key) === text ? null : { reason: "write" };
  } catch {
    return { reason: "write" };
  }
}

/**
 * A workspace record, through the workspace's own writer, read back in its reader's form. What it must read back as is
 * what the same writer and reader make of the intended value in a scratch store: so a store that keeps something other
 * than what was written fails the restore (R18), and the reader's own rebuilding (its member order) is not a mismatch.
 */
function writeKind<K extends RecordKind>(base: Base, id: string, kind: K, value: Parameters<typeof writeRecord<K>>[1], written: Written[]): Failure | null {
  const scratch = new Map<string, string>();
  const expected: KeyValueStore = { getItem: (k) => scratch.get(k) ?? null, setItem: (k, v) => void scratch.set(k, String(v)) };
  if (!writeRecord(kind, value, expected).ok) return { reason: "write" };
  const intended = readRecord(kind, expected);
  const store = scoped(base, id);
  const key = recordKey(id, kind);
  const w = writeRecord(kind, value, store);
  let text: string | null = null;
  try {
    text = base.getItem(key);
  } catch {
    /* unreadable: decided below */
  }
  if (text !== null) written.push({ key, text });
  if (!w.ok) return quotaIn(w.reason);
  if (text === null || text !== scratch.get(KEYS[kind])) return { reason: "write" };
  const back = readRecord(kind, store);
  return back.status === "ok" && intended.status === "ok" && JSON.stringify(back.value) === JSON.stringify(intended.value) ? null : { reason: "write" };
}

/* ------------------------------------------------------------------ the restore record */

type Planned = Extract<RestorePlan, { ok: true }>;
const examplesOf = (plan: Planned): Array<{ id: string; surface?: unknown }> =>
  (((plan.project.vocab.contract as { examples?: unknown }).examples ?? []) as unknown[]).filter((e): e is { id: string; surface?: unknown } => !!e && typeof e === "object" && typeof (e as { id?: unknown }).id === "string");

function recordOf(plan: Planned, at: Date, blockRecords: number): RestoreRecord {
  const release = plan.report.section === "accepted" ? plan.report.release : null;
  const versions = plan.report.compositions.flatMap((c) => c.versions);
  return {
    at: at.toISOString(),
    name: plan.project.name,
    reference: plan.binding?.reference ?? null,
    section: plan.report.section === "accepted" ? "restored" : plan.report.section,
    base: release ? { file: release.copy.baseSha256, here: release.here.baseSha256, previous: [...release.copy.previousBases], incomplete: release.copy.previousBasesIncomplete } : null,
    release: release ? { packagedVersion: release.packagedVersion, upstreamVersion: release.upstreamVersion, dspackFormat: release.dspackFormat } : null,
    counts: {
      screens: examplesOf(plan).length,
      journeys: plan.project.flows.length,
      blockRecords,
      compositions: plan.report.compositions.length,
      finalized: versions.filter((v) => v.finalized).length,
      drafts: versions.filter((v) => !v.finalized).length,
      promoted: plan.records.promotions.length,
      converted: plan.records.conversions.length,
    },
    compositions: plan.report.compositions.map((c) => ({ composition: c.composition, name: c.name, promoted: c.promoted, converted: c.converted, versions: c.versions.map((v) => ({ ...v })) })),
    refused: plan.report.refused.map((r) => ({ ...r })),
  };
}

/* ------------------------------------------------------------------ the journal */

const journalKey = (id: string) => recordKey(id, "restoring");
function setJournal(base: Base, journal: RestoreJournal): boolean {
  return writeRecord("restoring", journal, scoped(base, journal.id)).ok;
}
function dropKey(base: Base, key: string): boolean {
  try {
    base.removeItem(key);
    return base.getItem(key) === null;
  } catch {
    return false;
  }
}
/** Every key a restore under `id` may have written, its journal last. */
const ownKeys = (id: string) => {
  const own = restoreKeys(id);
  return [...own.plain, ...own.records, journalKey(id)];
};
/** A key of the id's own, outside the workspace's records or inside them, that is present now. */
function anyKeyOf(base: Base, id: string): boolean {
  try {
    if (restoreKeys(id).plain.some((k) => base.getItem(k) !== null)) return true;
    return projectKeys(base as never, id).length > 0;
  } catch {
    return true;
  }
}

/* ------------------------------------------------------------------ commit, establish, settle, check content */

type Commit = { kind: "restored" } | { kind: "did-not-finish" } | { kind: "unconfirmed" } | { kind: "content-missing" } | { kind: "definite"; failure: Failure };

async function commit(deps: RestoreDeps, locks: Locks, entry: StoredProject, keys: readonly string[]): Promise<Commit> {
  const add = await locks.exclusive(REGISTRY_LOCK, async () => {
    try {
      return deps.add(entry);
    } catch (error) {
      return { ok: false, code: "commit-unconfirmed", reason: String(error) } as AddProjectResult;
    }
  });
  const first = readRegistry(deps.base);
  if (!first.readable) return { kind: "unconfirmed" };
  const found = entryOf(first, entry.id);
  if (!found) {
    if (!add.ok && (add.code === "not-written" || add.code === "unavailable" || add.code === "invalid" || add.code === "unreadable")) return { kind: "definite", failure: quotaIn(add.reason) };
    if (!add.ok && add.code === "duplicate") return { kind: "unconfirmed" };
    // RD-1: the add answered ok or could not confirm, and the id is absent: preserved; no second add.
    return { kind: "did-not-finish" };
  }
  if (!sameEntry(found, entry)) return { kind: "unconfirmed" };
  await deps.wait(SETTLE_MS);
  const second = readRegistry(deps.base);
  if (!second.readable) return { kind: "unconfirmed" };
  const settled = entryOf(second, entry.id);
  if (!settled) return { kind: "did-not-finish" };
  if (!sameEntry(settled, entry)) return { kind: "unconfirmed" };
  try {
    if (keys.some((k) => deps.base.getItem(k) === null)) return { kind: "content-missing" };
  } catch {
    return { kind: "content-missing" };
  }
  return { kind: "restored" };
}

const sourceOf = (reference: "astryx" | "shadcn" | null): StoredProject["source"] =>
  (reference ? { kind: "imported", compositions: { reference } } : { kind: "imported" }) as StoredProject["source"];

/* ------------------------------------------------------------------ restore */

export async function restoreCopy(text: string, deps: RestoreDeps, progress?: (name: string) => void): Promise<RestoreOutcome> {
  const plan = await planRestore(text, deps.plan);
  if (!plan.ok) return { kind: "refused-file", error: plan.error };
  const name = plan.project.name;
  const no = (reason: NotRestoredReason, leftover = false): RestoreOutcome => ({ kind: "not-restored", name, reason, leftover });
  const locks = deps.locks;
  if (!locks) return no("no-locks");
  try {
    deps.base.getItem(REGISTRY);
  } catch {
    return no("storage");
  }
  const registry = readRegistry(deps.base);
  if (!registry.readable) return no("registry-unreadable");
  let id = "";
  for (let i = 0; i < 5 && !id; i++) {
    const candidate = deps.newId();
    if (PROJECT_ID.test(candidate) && !entryOf(registry, candidate) && !anyKeyOf(deps.base, candidate)) id = candidate;
  }
  if (!id) return no("storage");
  progress?.(name);
  const held = await locks.ifAvailable(restoreLock(id), () => staged(plan, id, deps, locks));
  return held.granted ? held.value : no("storage");
}

async function staged(plan: Planned, id: string, deps: RestoreDeps, locks: Locks): Promise<RestoreOutcome> {
  const { base } = deps;
  const name = plan.project.name;
  const startedAt = deps.now().toISOString();
  const journal: RestoreJournal = { id, name, description: plan.project.description, startedAt, stage: "staging", keys: [] };
  const first = writeRecord("restoring", journal, scoped(base, id));
  if (!first.ok) {
    // The journal is the first write: nothing else exists. Anything it may have left is removed with it.
    dropKey(base, journalKey(id));
    return { kind: "not-restored", name, reason: quotaIn(first.reason).reason, leftover: false };
  }
  const written: Written[] = [];
  const rollback = (failure: Failure | { reason: "changed" }): RestoreOutcome => {
    // Marked first, smaller than before, so that a journal left behind says it is to be removed, never "staged".
    setJournal(base, { ...journal, stage: "rollback-incomplete", keys: [] });
    const left = [...new Set(written.map((w) => w.key))].reverse().filter((k) => !dropKey(base, k));
    // With content left, the journal stays, marked: the next sweep finishes. With none, a journal that will not go is
    // only a "rollback-incomplete" marker, which the next sweep removes.
    if (left.length === 0) dropKey(base, journalKey(id));
    return { kind: "not-restored", name, reason: failure.reason, leftover: left.length > 0 };
  };

  // Stage, in the architecture's order (N16): vocabulary, journeys, block provenance, then the four records, promotions
  // first and always (8.4), then the restore record. Each is read back before the next.
  const vocab = writePlain(base, `composer.project.vocab.${id}`, plan.project.vocab, written);
  if (vocab) return rollback(vocab);
  if (loadVocab(id) === null) return rollback({ reason: "write" });
  if (plan.project.flows.length > 0) {
    const flows = writePlain(base, `composer.project.flows.${id}`, plan.project.flows, written);
    if (flows) return rollback(flows);
    if (loadFlows(id).length !== plan.project.flows.length) return rollback({ reason: "write" });
  }
  let blocks: Record<string, unknown> = {};
  if (plan.project.blockProvenance !== undefined) {
    try {
      blocks = await deps.provenance(plan.project.blockProvenance, examplesOf(plan));
    } catch {
      return rollback({ reason: "write" });
    }
    if (Object.keys(blocks).length > 0) {
      const b = writePlain(base, `composer.project.blocks.${id}`, blocks, written);
      if (b) return rollback(b);
    }
  }
  const records: Array<() => Failure | null> = [
    () => writeKind(base, id, "promotions", { promoted: plan.records.promotions.map((p) => ({ ...p })) }, written),
    () => writeKind(base, id, "versions", { approved: plan.records.versions, retired: [] }, written),
    () => writeKind(base, id, "drafts", { drafts: plan.records.drafts }, written),
    // Every conversion names the new project before the first write (N27).
    () => writeKind(base, id, "conversions", { converted: plan.records.conversions.map((c) => ({ ...c, project: id })) }, written),
    () => writeKind(base, id, "restore", recordOf(plan, deps.now(), Object.keys(blocks).length), written),
  ];
  for (const write of records) {
    const failed = write();
    if (failed) return rollback(failed);
  }

  // Staged: the journal records every key written and the digest of its text (RD-3).
  const keys = await Promise.all(written.map(async (w) => ({ key: w.key, sha256: await deps.digest(w.text) })));
  const marked: RestoreJournal = { ...journal, stage: "staged", keys };
  const w = writeRecord("restoring", marked, scoped(base, id));
  if (!w.ok) return rollback(quotaIn(w.reason));

  // Verify: every key this run wrote is still present and unchanged.
  try {
    if (written.some((x) => base.getItem(x.key) !== x.text)) return rollback({ reason: "changed" });
  } catch {
    return rollback({ reason: "changed" });
  }

  const now = deps.now().getTime();
  const entry: StoredProject = { id, name, description: plan.project.description, source: sourceOf(plan.binding?.reference ?? null), createdAt: now, updatedAt: now, lastOpenedAt: now };
  const result = await commit(deps, locks, entry, written.map((x) => x.key));
  switch (result.kind) {
    case "definite":
      return rollback(result.failure);
    case "unconfirmed":
      setJournal(base, { ...marked, stage: "unconfirmed" });
      return { kind: "unconfirmed", id, name };
    case "did-not-finish":
      return { kind: "did-not-finish", id, name };
    case "content-missing":
      return { kind: "content-missing", id, name };
    case "restored": {
      dropKey(base, journalKey(id));
      const record = readRecord("restore", scoped(base, id));
      return { kind: "restored", id, name, record: record.status === "ok" ? record.value : recordOf(plan, deps.now(), Object.keys(blocks).length) };
    }
  }
}

/* ------------------------------------------------------------------ the sweep */

const JOURNAL = new RegExp(`^${NAMESPACE.replace(/\./g, "\\.")}project\\.([A-Za-z0-9_-]{1,64})\\.restoring$`);
const RECORD = new RegExp(`^${NAMESPACE.replace(/\./g, "\\.")}project\\.([A-Za-z0-9_-]{1,64})\\.restore$`);
function allKeys(base: Base): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < base.length; i++) {
      const k = base.key(i);
      if (k !== null) out.push(k);
    }
  } catch {
    /* what could be listed */
  }
  return out;
}
const nameOfRecord = (base: Base, id: string): string | null => {
  const r = readRecord("restore", scoped(base, id));
  return r.status === "ok" ? r.value.name : null;
};

/**
 * Run when Projects loads and on Check again. Removes only what a restore that never reached "staged" left, or a
 * journal whose project is listed, each inside the restore's own lock, held. Everything else is preserved and offered.
 */
export async function sweepRestores(deps: RestoreDeps): Promise<RecoveryRow[]> {
  const { base, locks } = deps;
  const keys = allKeys(base);
  const journals = [...new Set(keys.map((k) => JOURNAL.exec(k)?.[1]).filter((x): x is string => !!x))].sort();
  const rows: RecoveryRow[] = [];
  let registryUnreadable = false;
  for (const id of journals) {
    const look = async (): Promise<RecoveryRow | null> => {
      const journal = readRecord("restoring", scoped(base, id));
      const registry = readRegistry(base);
      if (journal.status !== "ok" || journal.value.id !== id) {
        if (journal.status === "missing") return null;
        return { kind: "unreadable-journal", id, removable: !!locks && registry.readable && !entryOf(registry, id) };
      }
      if (!registry.readable) {
        registryUnreadable = true;
        return null;
      }
      const j = journal.value;
      if (entryOf(registry, id)) {
        if (locks) dropKey(base, journalKey(id));
        return null;
      }
      if (j.stage === "staging" || j.stage === "rollback-incomplete") {
        if (!locks) return null;
        const left = ownKeys(id).slice(0, -1).filter((k) => !dropKey(base, k));
        if (left.length === 0) dropKey(base, journalKey(id));
        else setJournal(base, { ...j, stage: "rollback-incomplete", keys: [] });
        return null;
      }
      return { kind: "did-not-finish", id, name: j.name, actions: !!locks };
    };
    if (locks) {
      const held = await locks.ifAvailable(restoreLock(id), look);
      if (held.granted && held.value) rows.push(held.value);
    } else {
      const row = await look();
      if (row) rows.push(row);
    }
  }
  const registry = readRegistry(base);
  if (registryUnreadable || !registry.readable) return [{ kind: "registry-unreadable" }];
  // Restored content with no journal and no entry: offered back, never removed (the architecture's section 5).
  const withJournal = new Set(journals);
  const records = [...new Set(keys.map((k) => RECORD.exec(k)?.[1]).filter((x): x is string => !!x))].sort();
  for (const id of records) {
    if (withJournal.has(id) || entryOf(registry, id)) continue;
    let vocab: string | null = null;
    try {
      vocab = base.getItem(`composer.project.vocab.${id}`);
    } catch {
      /* not offered */
    }
    if (vocab === null) continue;
    rows.push({ kind: "orphan", id, name: nameOfRecord(base, id) ?? "" });
  }
  // RD-12: listed, bound by a restore, with no vocabulary.
  for (const e of registry.list) {
    if (!e || typeof e !== "object") continue;
    const p = e as { id?: unknown; name?: unknown; source?: { kind?: unknown; compositions?: unknown } };
    if (typeof p.id !== "string" || p.source?.kind !== "imported" || !p.source.compositions) continue;
    let vocab: string | null = "";
    try {
      vocab = base.getItem(`composer.project.vocab.${p.id}`);
    } catch {
      vocab = "";
    }
    if (vocab === null) rows.push({ kind: "content-missing", id: p.id, name: typeof p.name === "string" ? p.name : "" });
  }
  return rows;
}

/* ------------------------------------------------------------------ Finish restoring */

/**
 * A6.3-D4: establish the identity, binding and integrity of the staged content, then list it. With a journal, every key
 * it recorded must still hash as recorded; without one (an orphan), the content must be present and read in its readers'
 * form. Then the entry is added under the registry lock, re-established, settled and content-checked: as a restore's own
 * commit, with no second add.
 */
export async function finishRestoring(id: string, deps: RestoreDeps): Promise<FinishOutcome> {
  const { base, locks } = deps;
  if (!locks) return { kind: "refused", id, why: "no-locks" };
  if (!PROJECT_ID.test(id)) return { kind: "refused", id, why: "content-unreadable" };
  const held = await locks.ifAvailable(restoreLock(id), async (): Promise<FinishOutcome> => {
    const store = scoped(base, id);
    const journal = readRecord("restoring", store);
    if (journal.status !== "missing" && (journal.status !== "ok" || journal.value.id !== id)) return { kind: "refused", id, why: "journal-unreadable" };
    const registry = readRegistry(base);
    if (!registry.readable) return { kind: "refused", id, why: "registry-unreadable" };
    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };
    const record = readRecord("restore", store);
    if (record.status !== "ok") return { kind: "refused", id, why: "content-unreadable" };
    let keys: string[];
    if (journal.status === "ok") {
      for (const k of journal.value.keys) {
        let text: string | null;
        try {
          text = base.getItem(k.key);
        } catch {
          return { kind: "refused", id, why: "content-unreadable" };
        }
        if (text === null || (await deps.digest(text)) !== k.sha256) return { kind: "refused", id, why: "content-changed" };
      }
      keys = journal.value.keys.map((k) => k.key);
    } else {
      keys = [`composer.project.vocab.${id}`, ...restoreKeys(id).records];
    }
    if (loadVocab(id) === null) return { kind: "refused", id, why: "content-unreadable" };
    for (const kind of ["promotions", "versions", "drafts", "conversions"] as const) if (readRecord(kind, store).status !== "ok") return { kind: "refused", id, why: "content-unreadable" };
    const r = record.value;
    const name = journal.status === "ok" ? journal.value.name : r.name;
    const description = journal.status === "ok" ? journal.value.description : "";
    const now = deps.now().getTime();
    const entry: StoredProject = { id, name, description, source: sourceOf(r.reference), createdAt: now, updatedAt: now, lastOpenedAt: now };
    const result = await commit(deps, locks, entry, keys);
    switch (result.kind) {
      case "restored":
        dropKey(base, journalKey(id));
        return { kind: "restored", id, name };
      case "content-missing":
        return { kind: "unconfirmed", id, name };
      case "definite":
        return { kind: "not-added", id, name, reason: result.failure.reason };
      case "unconfirmed":
        if (journal.status === "ok") setJournal(base, { ...journal.value, stage: "unconfirmed" });
        return { kind: "unconfirmed", id, name };
      case "did-not-finish":
        return { kind: "did-not-finish", id, name };
    }
  });
  return held.granted ? held.value : { kind: "refused", id, why: "busy" };
}

/* ------------------------------------------------------------------ Remove what was copied */

/**
 * A6.3-D4, RD-8: the designer's explicit, confirmed removal of what a restore copied, for an id the registry is read
 * and found not to list. Inside the restore's lock, held. Only that id's keys go, and the journal last; the project list
 * is not written.
 */
export async function removeCopied(id: string, deps: RestoreDeps): Promise<RemoveOutcome> {
  const { base, locks } = deps;
  if (!locks) return { kind: "refused", id, why: "no-locks" };
  if (!PROJECT_ID.test(id)) return { kind: "refused", id, why: "listed" };
  const held = await locks.ifAvailable(restoreLock(id), async (): Promise<RemoveOutcome> => {
    const registry = readRegistry(base);
    if (!registry.readable) return { kind: "refused", id, why: "registry-unreadable" };
    if (entryOf(registry, id)) return { kind: "refused", id, why: "listed" };
    const journal = journalKey(id);
    let workspace: string[] = [];
    try {
      workspace = projectKeys(base as never, id).filter((k) => k !== journal);
    } catch {
      workspace = [];
    }
    const left = [...restoreKeys(id).plain, ...workspace].filter((k) => !dropKey(base, k));
    if (left.length > 0) return { kind: "removed", id, leftover: true };
    if (!dropKey(base, journal)) return { kind: "removed", id, leftover: true };
    try {
      await removeProjectRecords(base as never, id);
    } catch {
      /* the database is removed when nothing holds it open */
    }
    return { kind: "removed", id, leftover: false };
  });
  return held.granted ? held.value : { kind: "refused", id, why: "busy" };
}

/* ------------------------------------------------------------------ the browser */

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function mintId(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* below */
  }
  return `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/** The block provenance a restore keeps, validated as the application's import validates it (blocks-runtime). */
async function keptProvenance(raw: unknown, examples: ReadonlyArray<{ id: string; surface?: unknown }>): Promise<Record<string, unknown>> {
  const runtime = await import("../blocks-runtime");
  let kept: Record<string, unknown> = {};
  await runtime.importProvenance({ key: `restore:${Math.random().toString(36).slice(2)}`, load: () => ({}), save: (map) => void (kept = map) }, raw, examples);
  return kept;
}

/** The browser's dependencies, or null where there is no local storage at all. */
export function browserDeps(): RestoreDeps | null {
  const store = browserStore() as Base | null;
  if (!store) return null;
  return {
    base: store,
    locks: browserLocks(),
    plan: receivingEnv(),
    now: () => new Date(),
    newId: mintId,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    add: addProjectEntry,
    provenance: keptProvenance,
    digest: sha256,
  };
}
