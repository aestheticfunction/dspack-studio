/**
 * A6.3 ARCHITECTURE EVIDENCE ONLY. A disposable prototype of the staged restore the record proposes, written to be
 * driven by the browser experiments in ../browser/. It is not the A6.3 implementation, is imported by nothing in
 * apps/ or packages/, and must not enter production source.
 *
 * It calls the integrated functions and adds only the sequencing: planRestore (A6.2), addProjectEntry (A6.1),
 * saveVocab, saveFlows, importProvenance, writeRecord/readRecord and scopedStore. It re-parses no composition record.
 */
import { addProjectEntry } from "../../../../../../apps/composer/app/project-registry";
import { loadVocab, saveVocab, type StoredProject } from "../../../../../../apps/composer/app/projects";
import { loadFlows, saveFlows } from "../../../../../../apps/composer/app/flows";
import { blockProvenanceKey, loadBlockProvenance, saveBlockProvenance } from "../../../../../../apps/composer/app/block-provenance";
import { importProvenance, type ProvenanceStore } from "../../../../../../apps/composer/experimental/blocks-runtime";
import { scopedStore, type WorkspaceContext } from "../../../../../../apps/composer/experimental/workspace/context";
import { NAMESPACE, readRecord, writeRecord, type RecordKind } from "../../../../../../apps/composer/experimental/workspace/storage";
import { planRestore, type RestorePlan } from "../../../../../../apps/composer/experimental/portability/plan";
import { receivingEnv } from "../../../../../../apps/composer/experimental/portability/env";

export const REGISTRY = "composer.projects.v1";
export const JOURNAL_SUFFIX = ".restoring";
export const RECORD_SUFFIX = ".restore";
export const prefixOf = (id: string) => `${NAMESPACE}project.${id}.`;
export const journalKey = (id: string) => `${prefixOf(id)}restoring`;
export const recordKey = (id: string) => `${prefixOf(id)}restore`;
export const lockName = (id: string) => `composer.experimental.restore.${id}`;
const JOURNAL_SCHEMA = "composer.experimental.workspace/restoring";
const RECORD_SCHEMA = "composer.experimental.workspace/restore";

export type Stage = "staging" | "staged" | "unconfirmed" | "rollback-incomplete";
export interface Journal { id: string; name: string; startedAt: string; stage: Stage }
type Planned = Extract<RestorePlan, { ok: true }>;

/** Every key a restore of this id may write. The journal and the registry are not in it. */
export function payloadKeys(id: string, ls: Storage = localStorage): string[] {
  const fixed = [`composer.project.vocab.${id}`, `composer.project.examples.${id}`, `composer.project.flows.${id}`, blockProvenanceKey(id)];
  const scoped: string[] = [];
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (k && k.startsWith(prefixOf(id)) && k !== journalKey(id)) scoped.push(k);
  }
  return [...fixed, ...scoped];
}

/** The registry's state for one id: listed, not listed, or not established (never guessed). */
export function registryState(id: string, ls: Storage = localStorage): "listed" | "not-listed" | "unknown" {
  let raw: string | null;
  try {
    raw = ls.getItem(REGISTRY);
  } catch {
    return "unknown";
  }
  if (raw === null) return "not-listed";
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return "unknown";
    return parsed.some((p) => p && typeof p === "object" && (p as { id?: unknown }).id === id) ? "listed" : "not-listed";
  } catch {
    return "unknown";
  }
}

export function readJournal(id: string, ls: Storage = localStorage): Journal | "absent" | "unreadable" {
  try {
    const raw = ls.getItem(journalKey(id));
    if (raw === null) return "absent";
    const e = JSON.parse(raw) as { schema?: unknown; version?: unknown; data?: Journal };
    if (e.schema !== JOURNAL_SCHEMA || e.version !== 1 || !e.data || e.data.id !== id) return "unreadable";
    return e.data;
  } catch {
    return "unreadable";
  }
}
function writeJournal(j: Journal, ls: Storage): boolean {
  try {
    const text = JSON.stringify({ schema: JOURNAL_SCHEMA, version: 1, data: j });
    ls.setItem(journalKey(j.id), text);
    return ls.getItem(journalKey(j.id)) === text;
  } catch {
    return false;
  }
}

/** Removes the payload, then the journal last. Reports every key it could not remove; the journal stays if any is left. */
export function rollback(id: string, ls: Storage = localStorage): { removed: string[]; left: string[]; journal: "removed" | "left" } {
  const removed: string[] = [];
  const left: string[] = [];
  let keys: string[] = [];
  try {
    keys = payloadKeys(id, ls);
  } catch {
    return { removed, left: ["(keys could not be listed)"], journal: "left" };
  }
  for (const k of keys) {
    try {
      ls.removeItem(k);
      if (ls.getItem(k) === null) removed.push(k);
      else left.push(k);
    } catch {
      left.push(k);
    }
  }
  if (left.length > 0) {
    const j = readJournal(id, ls);
    if (j !== "absent" && j !== "unreadable") writeJournal({ ...j, stage: "rollback-incomplete" }, ls);
    return { removed, left, journal: "left" };
  }
  try {
    ls.removeItem(journalKey(id));
    return { removed, left, journal: ls.getItem(journalKey(id)) === null ? "removed" : "left" };
  } catch {
    return { removed, left, journal: "left" };
  }
}

export type Outcome =
  | { outcome: "refused-file"; error: string }
  | { outcome: "restored"; id: string; settled: "listed" | "relisted"; journal: "removed" | "left"; record: unknown }
  | { outcome: "not-restored"; id: string; stage: string; reason: string; cleanup: ReturnType<typeof rollback> }
  | { outcome: "unconfirmed"; id: string; reason: string }
  | { outcome: "listed-then-lost"; id: string; reason: string }
  /** Listed, and then found without what was written: something else removed it while the restore finished. */
  | { outcome: "listed-content-missing"; id: string; missing: number };

export interface Options {
  /** Called before each named step; an experiment pauses, injects a fault or closes the tab here. */
  hook?: (step: string, id: string) => void | Promise<void>;
  /** Milliseconds to wait before re-establishing the registry by id after the commit. */
  settleMs?: number;
  /** Hold a Web Lock named for the id for the whole restore (liveness). Default true when the API exists. */
  lock?: boolean;
  /** Serialize the registry commit with other lock-honouring writers. */
  registryLock?: boolean;
  id?: string;
  now?: () => number;
  storage?: Storage;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** The browser's store, or null where reaching for it throws (an opaque origin, site data blocked). */
export function safeStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export async function restore(text: string, options: Options = {}): Promise<Outcome> {
  const plan = await planRestore(text, receivingEnv());
  if (!plan.ok) return { outcome: "refused-file", error: plan.error };
  const id = options.id ?? crypto.randomUUID();
  const locks = options.lock === false ? undefined : (globalThis.navigator as Navigator | undefined)?.locks;
  if (!locks) return run(plan, id, options);
  return locks.request(lockName(id), { mode: "exclusive" }, () => run(plan, id, options)) as Promise<Outcome>;
}

async function run(plan: Planned, id: string, options: Options): Promise<Outcome> {
  const none = { removed: [], left: [], journal: "removed" as const };
  const usable = options.storage ?? safeStorage();
  if (!usable) return { outcome: "not-restored", id, stage: "precheck", reason: "this browser keeps no local storage here", cleanup: none };
  const ls: Storage = usable;
  const hook = async (step: string) => void (await options.hook?.(step, id));
  const now = options.now ?? Date.now;
  const fail = (stage: string, reason: string): Outcome => ({ outcome: "not-restored", id, stage, reason, cleanup: rollback(id, ls) });

  // 1. The id must be new here: not listed, and holding nothing. Otherwise nothing is written at all.
  const before = registryState(id, ls);
  if (before !== "not-listed") return { outcome: "not-restored", id, stage: "precheck", reason: `registry ${before}`, cleanup: none };
  try {
    if (payloadKeys(id, ls).some((k) => ls.getItem(k) !== null)) return { outcome: "not-restored", id, stage: "precheck", reason: "the id already holds content", cleanup: none };
  } catch {
    return { outcome: "not-restored", id, stage: "precheck", reason: "local storage could not be read", cleanup: none };
  }

  // 2. The journal first. If it cannot be written, nothing else is.
  await hook("journal");
  const journal: Journal = { id, name: plan.project.name, startedAt: new Date(now()).toISOString(), stage: "staging" };
  if (!writeJournal(journal, ls)) {
    try {
      ls.removeItem(journalKey(id));
    } catch {
      /* nothing was kept */
    }
    return { outcome: "not-restored", id, stage: "journal", reason: "the journal could not be written", cleanup: { removed: [], left: [], journal: ls.getItem(journalKey(id)) === null ? "removed" : "left" } };
  }

  // 3. The payload, each write checked and read back through the reader the application uses.
  await hook("vocab");
  if (!saveVocab(id, plan.project.vocab)) return fail("vocab", "the design system and screens could not be written");
  if (!same(loadVocab(id), plan.project.vocab)) return fail("vocab", "the design system and screens did not read back");
  // What each written key held when it was read back; checked again, all at once, before the commit.
  const manifest: Array<[string, string | null]> = [];
  const note = (key: string) => void manifest.push([key, ls.getItem(key)]);
  note(`composer.project.vocab.${id}`);

  await hook("flows");
  if (plan.project.flows.length > 0) {
    if (!saveFlows(id, plan.project.flows)) return fail("flows", "the journeys could not be written");
    if (loadFlows(id).length !== plan.project.flows.length) return fail("flows", "the journeys did not read back");
    note(`composer.project.flows.${id}`);
  }

  await hook("blocks");
  let blocksKept = 0;
  if (plan.project.blockProvenance !== undefined) {
    // The application's own adapter discards the save's result (blocks-runtime.ts); this one keeps it.
    const result = { saved: true };
    const store: ProvenanceStore = { key: id, load: () => loadBlockProvenance(id), save: (map) => void (result.saved = saveBlockProvenance(id, map)) };
    const examples = ((plan.project.vocab.contract.examples ?? []) as Array<{ id: string; surface?: unknown }>);
    try {
      await importProvenance(store, plan.project.blockProvenance, examples);
    } catch (e) {
      return fail("blocks", `block provenance could not be read: ${String((e as Error).message)}`);
    }
    if (!result.saved) return fail("blocks", "block provenance could not be written");
    blocksKept = Object.keys(loadBlockProvenance(id)).length;
    note(blockProvenanceKey(id));
  }

  let written: Partial<Record<RecordKind, number>> = {};
  if (plan.binding) {
    const context: WorkspaceContext = { kind: "project", id, name: plan.project.name, referenceId: plan.binding.reference };
    const store = scopedStore(ls, context);
    const put = async (kind: "promotions" | "versions" | "drafts" | "conversions", value: unknown, count: number): Promise<string | null> => {
      await hook(kind);
      const w = writeRecord(kind, value as never, store);
      if (!w.ok) return w.reason;
      const back = readRecord(kind, store);
      if (back.status !== "ok" || !same(back.value, value)) return `did not read back (${back.status})`;
      written[kind] = count;
      note(`${prefixOf(id)}${kind}`);
      return null;
    };
    // Promotions first and always, so a restored project is never without the record its gate reads.
    const p = await put("promotions", { promoted: plan.records.promotions }, plan.records.promotions.length);
    if (p) return fail("promotions", p);
    const v = await put("versions", { approved: plan.records.versions, retired: [] }, plan.records.versions.length);
    if (v) return fail("versions", v);
    const d = await put("drafts", { drafts: plan.records.drafts }, plan.records.drafts.length);
    if (d) return fail("drafts", d);
    if (plan.records.conversions.length > 0) {
      // Each entry names the new project before its first write, in the member order the record's reader gives back:
      // the reader rebuilds every entry, so a read-back compared as text fails on any other order (found by experiment 1).
      const c = await put("conversions", { converted: plan.records.conversions.map((x) => ({ composition: x.composition, screen: x.screen, project: id, at: x.at, surface: x.surface, ...(x.source ? { source: x.source } : {}) })) }, plan.records.conversions.length);
      if (c) return fail("conversions", c);
    }
  }

  // 4. The report of what was written and read back: part of the payload, unreachable until the project is listed.
  await hook("record");
  const record = {
    schema: RECORD_SCHEMA,
    version: 1,
    data: {
      at: new Date(now()).toISOString(),
      name: plan.project.name,
      reference: plan.binding?.reference ?? null,
      section: plan.report.section,
      base: plan.report.release ? { file: plan.report.release.copy.baseSha256, here: plan.report.release.here.baseSha256, previous: plan.report.release.copy.previousBases, incomplete: plan.report.release.copy.previousBasesIncomplete } : null,
      release: plan.report.release ? { packagedVersion: plan.report.release.packagedVersion, upstreamVersion: plan.report.release.upstreamVersion, dspackFormat: plan.report.release.dspackFormat } : null,
      counts: {
        screens: ((plan.project.vocab.contract.examples ?? []) as unknown[]).length,
        journeys: plan.project.flows.length,
        blockRecords: blocksKept,
        compositions: plan.report.compositions.length,
        finalized: written.versions ?? 0,
        drafts: written.drafts ?? 0,
        promoted: written.promotions ?? 0,
        converted: written.conversions ?? 0,
      },
      compositions: plan.report.compositions.map((c) => ({ composition: c.composition, name: c.name, promoted: c.promoted, converted: c.converted, versions: c.versions.map((x) => ({ version: x.version, finalized: x.finalized, contentHash: x.contentHash, opens: x.opens })) })),
      refused: plan.report.refused,
    },
  };
  const recordText = JSON.stringify(record);
  try {
    ls.setItem(recordKey(id), recordText);
    if (ls.getItem(recordKey(id)) !== recordText) return fail("record", "the restore record did not read back");
  } catch {
    return fail("record", "the restore record could not be written");
  }

  await hook("staged");
  if (!writeJournal({ ...journal, stage: "staged" }, ls)) return fail("staged", "the journal could not be updated");

  // 5. Immediately before the commit, with no pause between: every payload key still holds what was written.
  //    (Another tab can clear or change storage while this one works; experiment 2 does.)
  await hook("verify");
  const held = (() => {
    try {
      return ls.getItem(recordKey(id)) === recordText && readJournal(id, ls) !== "absent" && manifest.every(([k, t]) => ls.getItem(k) === t);
    } catch {
      return false;
    }
  })();
  if (!held) return fail("verify", "what was written is no longer all there");

  // 6. The commit: one entry in the registry.
  const at = now();
  const entry = { id, name: plan.project.name, description: plan.project.description, source: plan.binding ? { kind: "imported", compositions: { reference: plan.binding.reference } } : { kind: "imported" }, createdAt: at, updatedAt: at, lastOpenedAt: at } as unknown as StoredProject;
  await hook("commit");
  const locks = options.registryLock ? (globalThis.navigator as Navigator | undefined)?.locks : undefined;
  const add = (): string => {
    const r = addProjectEntry(entry);
    return r.ok ? "ok" : r.code;
  };
  const result = locks ? await (locks.request(REGISTRY, { mode: "exclusive" }, async () => add()) as Promise<string>) : add();
  await hook("after-commit");

  if (result !== "ok" && result !== "commit-unconfirmed") {
    // Refused before the write, or the store refused the write: the entry was not written by this call.
    // Deletion still waits on the registry's state by id.
    const state = registryState(id, ls);
    if (state === "not-listed") return fail("commit", `registry ${result}`);
    writeJournal({ ...journal, stage: "unconfirmed" }, ls);
    return { outcome: "unconfirmed", id, reason: `registry ${result}; by id: ${state}` };
  }

  // 7. Established by id, after other tabs' writes have had time to arrive. Never by the write's own result alone.
  await sleep(options.settleMs ?? 50);
  await hook("settle");
  let state = registryState(id, ls);
  let settled: "listed" | "relisted" = "listed";
  if (state === "not-listed") {
    // A concurrent writer replaced the list without this entry. The payload is complete: add the entry again, once.
    const again = add();
    await sleep(options.settleMs ?? 50);
    state = registryState(id, ls);
    settled = "relisted";
    if (state === "not-listed") {
      writeJournal({ ...journal, stage: "unconfirmed" }, ls);
      return { outcome: "listed-then-lost", id, reason: `registry ${again}; by id: not-listed` };
    }
  }
  if (state === "unknown") {
    writeJournal({ ...journal, stage: "unconfirmed" }, ls);
    return { outcome: "unconfirmed", id, reason: `registry ${result}; by id: unknown` };
  }

  // 8. Listed. Is what was written still there? (Another tab can clear storage after the last check: experiment 2, F.)
  let missing = 0;
  try {
    missing = manifest.filter(([k, t]) => ls.getItem(k) !== t).length + (ls.getItem(recordKey(id)) === recordText ? 0 : 1);
  } catch {
    missing = -1;
  }
  if (missing !== 0) return { outcome: "listed-content-missing", id, missing };

  await hook("journal-remove");
  let journalState: "removed" | "left" = "left";
  try {
    ls.removeItem(journalKey(id));
    journalState = ls.getItem(journalKey(id)) === null ? "removed" : "left";
  } catch {
    journalState = "left";
  }
  return { outcome: "restored", id, settled, journal: journalState, record: record.data };
}

/* ------------------------------------------------------------------ recovery */

export type Found =
  | { id: string; state: "live"; action: "left alone" }
  | { id: string; state: "listed"; action: "journal removed" | "journal left" }
  | { id: string; state: "unknown"; action: "preserved" }
  | { id: string; state: "interrupted-before-staged"; action: "removed" | "removal incomplete"; cleanup: ReturnType<typeof rollback> }
  | { id: string; state: "staged-not-listed"; action: "preserved for a decision"; name: string }
  | { id: string; state: "no-liveness"; action: "preserved for a decision" }
  | { id: string; state: "journal-unreadable"; action: "preserved" };

export function journalIds(ls: Storage = localStorage): string[] {
  const ids: string[] = [];
  const head = `${NAMESPACE}project.`;
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (k && k.startsWith(head) && k.endsWith(JOURNAL_SUFFIX)) ids.push(k.slice(head.length, -JOURNAL_SUFFIX.length));
  }
  return ids;
}

/**
 * What a tab does about journals it finds. It deletes only when all of these hold: the journal reads; its restore
 * never reached "staged"; the registry reads and does not list the id; and the id's lock was free, so no tab is
 * running that restore. Anything else is left as it is.
 */
export async function sweep(options: { storage?: Storage; lock?: boolean } = {}): Promise<Found[]> {
  const usable = options.storage ?? safeStorage();
  if (!usable) return [];
  const ls: Storage = usable;
  const locks = options.lock === false ? undefined : (globalThis.navigator as Navigator | undefined)?.locks;
  const found: Found[] = [];
  for (const id of journalIds(ls)) {
    const decide = (): Found => {
      const j = readJournal(id, ls);
      const state = registryState(id, ls);
      if (state === "listed") {
        try {
          ls.removeItem(journalKey(id));
          return { id, state: "listed", action: ls.getItem(journalKey(id)) === null ? "journal removed" : "journal left" };
        } catch {
          return { id, state: "listed", action: "journal left" };
        }
      }
      if (state === "unknown") return { id, state: "unknown", action: "preserved" };
      if (j === "unreadable" || j === "absent") return { id, state: "journal-unreadable", action: "preserved" };
      if (j.stage === "staging" || j.stage === "rollback-incomplete") {
        const cleanup = rollback(id, ls);
        return { id, state: "interrupted-before-staged", action: cleanup.left.length === 0 && cleanup.journal === "removed" ? "removed" : "removal incomplete", cleanup };
      }
      return { id, state: "staged-not-listed", action: "preserved for a decision", name: j.name };
    };
    if (!locks) {
      // No liveness evidence: nothing is deleted on this tab's own judgement.
      const state = registryState(id, ls);
      found.push(state === "listed" ? decide() : { id, state: "no-liveness", action: "preserved for a decision" });
      continue;
    }
    found.push(
      (await locks.request(lockName(id), { mode: "exclusive", ifAvailable: true }, async (lock) => (lock === null ? ({ id, state: "live", action: "left alone" } as Found) : decide()))) as Found,
    );
  }
  return found;
}

/** A naive cleaner, for contrast in the experiments: an age threshold and nothing else. */
export function naiveSweep(maxAgeMs: number, now = Date.now(), ls: Storage = localStorage): Array<{ id: string; action: string }> {
  const out: Array<{ id: string; action: string }> = [];
  for (const id of journalIds(ls)) {
    const j = readJournal(id, ls);
    if (j === "absent" || j === "unreadable") continue;
    if (now - Date.parse(j.startedAt) > maxAgeMs) {
      rollback(id, ls);
      out.push({ id, action: "removed by age" });
    } else out.push({ id, action: "kept by age" });
  }
  return out;
}

/** A project's finished restore, for the designer's decision: list it. Only for a journal at "staged" or later. */
export function finish(id: string, ls: Storage = localStorage): string {
  const j = readJournal(id, ls);
  if (j === "absent" || j === "unreadable") return "no readable journal";
  if (j.stage === "staging" || j.stage === "rollback-incomplete") return "not staged";
  let record: { data?: { name?: string; reference?: string | null } };
  try {
    record = JSON.parse(ls.getItem(recordKey(id)) ?? "null") ?? {};
  } catch {
    return "restore record unreadable";
  }
  const at = Date.now();
  const reference = record.data?.reference ?? null;
  const entry = { id, name: j.name, description: "", source: reference ? { kind: "imported", compositions: { reference } } : { kind: "imported" }, createdAt: at, updatedAt: at, lastOpenedAt: at } as unknown as StoredProject;
  const r = addProjectEntry(entry);
  const status = r.ok ? "ok" : r.code;
  if (status === "ok" || status === "duplicate") ls.removeItem(journalKey(id));
  return status;
}

/** Restore records whose project is not listed and has no journal: content of a restored project the list lost. */
export function unlistedRestored(ls: Storage = localStorage): Array<{ id: string; name: string | null; registry: string }> {
  const out: Array<{ id: string; name: string | null; registry: string }> = [];
  const head = `${NAMESPACE}project.`;
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (!k || !k.startsWith(head) || !k.endsWith(RECORD_SUFFIX)) continue;
    const id = k.slice(head.length, -RECORD_SUFFIX.length);
    if (ls.getItem(journalKey(id)) !== null) continue;
    const state = registryState(id, ls);
    if (state === "listed") continue;
    let name: string | null = null;
    try {
      name = (JSON.parse(ls.getItem(k) ?? "null") as { data?: { name?: string } } | null)?.data?.name ?? null;
    } catch {
      name = null;
    }
    out.push({ id, name, registry: state });
  }
  return out;
}
