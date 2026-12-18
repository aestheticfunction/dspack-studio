/**
 * A6.3a independent acceptance review: the probe harness. NOT part of the candidate; copied, untracked, into an
 * isolated worktree of the commit under test and removed afterwards.
 *
 * Written independently of the implementer's suite. It drives only the workspace's real exports (the loader, the gate,
 * approveVersion, the writers, discovery, authorization, resolution, the simulated agent); it shares no fixture with
 * a6-3a-promotion-safety.test.ts. The primary block-made composition here is guide-steps (the implementer's is
 * records-table), and the ordinary composition is made with the product's own blank-composition path.
 *
 * Every probe records what it observed (REVIEW_OUT, JSON lines) and then asserts the invariant, so one file gives the
 * same observations on the architecture checkpoint and on the candidate, and the assertions say which hold.
 */
import { appendFileSync } from "node:fs";
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { approveVersion, createDraft, editDraft, promoteBlockDraft } from "./authoring";
import { approveProtocolChange, memoryAuthority, sharedMemory, type Authority } from "./authority";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import type { DiscoveryContext } from "./discovery";
import { blankComposition, createComposition, purposesFor } from "./new-composition";
import { removeEdit } from "./promotion-panel";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, promotableBlocks, SAMPLE_BINDING, takenIds, type Binding, type LoadedLibrary, type VersionCheck } from "./runtime";
import { NAMESPACE, type KeyValueStore, type RecordKind } from "./storage";
import { shaOf } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

export type Json = Record<string, any>;
export type Line = "0.9.1" | "1.0";
export const LINES: Line[] = ["0.9.1", "1.0"];
export const REFS: ReferenceId[] = ["astryx", "shadcn"];

/* ------------------------------------------------------------------ observations */

export function observe(probe: string, name: string, data: Json) {
  if (process.env.REVIEW_OUT) appendFileSync(process.env.REVIEW_OUT, `${JSON.stringify({ probe, name, ...data })}\n`);
}

/* ------------------------------------------------------------------ a tab's storage, with scheduled faults */

/**
 * localStorage as one tab sees it. `onRead(key, n)` and `onWrite(key, n)` run before the nth read or write of a key
 * and may change the data: that is "another tab or another build wrote between these two operations", placed at an
 * exact point. `failRead` / `failWrite` make a key's read or write throw, as a blocked or full store does.
 */
export function tab(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const reads = new Map<string, number>();
  const writes = new Map<string, number>();
  const failRead = new Set<string>();
  const failWrite = new Set<string>();
  const hooks: { onRead?: (key: string, n: number) => void; onWrite?: (key: string, n: number) => void } = {};
  const log: string[] = [];
  const store = {
    getItem(k: string) {
      const n = (reads.get(k) ?? 0) + 1;
      reads.set(k, n);
      hooks.onRead?.(k, n);
      if (failRead.has(k)) throw new DOMException("blocked (review)", "SecurityError");
      return data.has(k) ? data.get(k)! : null;
    },
    setItem(k: string, v: string) {
      const n = (writes.get(k) ?? 0) + 1;
      writes.set(k, n);
      hooks.onWrite?.(k, n);
      if (failWrite.has(k)) throw new DOMException("full (review)", "QuotaExceededError");
      log.push(k);
      data.set(k, String(v));
    },
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, reads, writes, failRead, failWrite, hooks, log };
}
export type Tab = ReturnType<typeof tab>;
export const bytes = (t: Tab) => JSON.stringify([...t.data.entries()].sort(([a], [b]) => a.localeCompare(b)));
export const keysLike = (t: Tab, part: string) => [...t.data.keys()].filter((k) => k.includes(part)).sort();

export const projectCtx = (id: string, referenceId: ReferenceId): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
export const pkey = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;
export const skey = (kind: RecordKind) => `${NAMESPACE}${kind}`;

/* ------------------------------------------------------------------ the fixture, through the real writers only */

export interface Fx {
  ref: ReferenceId;
  id: string;
  ctx: WorkspaceContext;
  binding: Binding;
  t: Tab;
  /** The valid promotions record as stored. */
  record: string;
  /** An ordinary composition (blank-composition path), finalized v1, with a draft v2 of it. */
  plain: string;
  /** guide-steps promoted; its example no longer asks for the computed buttons, so its own check passes; 1 block item unresolved. Draft v1. */
  guide: string;
  /** records-table promoted the same way; 2 block items unresolved. Draft v1. */
  table: string;
  /** guide-steps promoted again, its computed buttons removed (the product's "Remove them"), checked and finalized v1. */
  resolved: string;
}

const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

/** A purpose of this design system whose blank composition passes its own check at both A2UI versions. */
async function plainPurpose(binding: Binding): Promise<string> {
  for (const p of purposesFor(binding)) {
    let c: CompositionDefinition;
    try {
      c = blankComposition(binding, { name: "Plain note", purpose: p.id }, []);
    } catch {
      continue;
    }
    let ok = true;
    for (const line of LINES) {
      const governor = await governorFor("none", undefined, line, binding);
      const scratch = tab();
      const made = await createComposition(await loadLibrary(scratch.store, { binding }), c, scratch.store);
      if (!made.ok) {
        ok = false;
        break;
      }
      const check = await checkVersion(governor, made.loaded.library.get(made.id, 1)!, null);
      if (!check.approval) ok = false;
    }
    if (ok) return p.id;
  }
  throw new Error(`no purpose of ${binding.label} gives a blank composition that passes its own check`);
}

export async function fixture(ref: ReferenceId, id = `rv-${ref}`, t = tab()): Promise<Fx> {
  const ctx = projectCtx(id, ref);
  const binding = bindingFor(ctx);
  const store = scopedStore(t.store, ctx) as KeyValueStore;
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  let loaded = await loadLibrary(store, { binding });
  // The ordinary composition: made as a designer makes one, checked, finalized, then a draft of it.
  const blank = blankComposition(binding, { name: "Plain note", purpose: await plainPurpose(binding) }, takenIds(loaded));
  const made = must(await createComposition(loaded, blank, store), "create plain");
  loaded = made.loaded;
  const plain = made.id;
  loaded = must(await approveVersion(loaded, governor, plain, 1, await checkVersion(governor, loaded.library.get(plain, 1)!, null), store), "finalize plain").loaded;
  loaded = must(await createDraft(loaded, plain, store), "draft of plain").loaded;
  const blocks = await promotableBlocks(binding);
  const block = (name: string) => blocks.find((b) => b.id === name)!;
  // Block-made, own check passing, block items unresolved.
  const emptied = (draft: CompositionDefinition) => void ((draft.scenarios[0]!.data as Json).actions = []);
  const g = must(await promoteBlockDraft(loaded, block("guide-steps"), binding.label, store), "promote guide-steps");
  loaded = must(await editDraft(g.loaded, g.id, 1, emptied, store), "edit guide-steps").loaded;
  const r = must(await promoteBlockDraft(loaded, block("records-table"), binding.label, store), "promote records-table");
  loaded = must(await editDraft(r.loaded, r.id, 1, emptied, store), "edit records-table").loaded;
  // Block-made, resolved by the product's own resolution, finalized.
  const d = must(await promoteBlockDraft(loaded, block("guide-steps"), binding.label, store), "promote guide-steps again");
  const rm = removeEdit(d.loaded.library.get(d.id, 1)!, "repeat", "actions");
  if (!rm.ok) throw new Error(`remove: ${rm.reason}`);
  loaded = must(await editDraft(d.loaded, d.id, 1, rm.edit, store), "resolve guide-steps").loaded;
  loaded = must(await approveVersion(loaded, governor, d.id, 1, await checkVersion(governor, loaded.library.get(d.id, 1)!, null), store), "finalize resolved guide-steps").loaded;
  return { ref, id, ctx, binding, t, record: t.data.get(pkey(id, "promotions"))!, plain, guide: g.id, table: r.id, resolved: d.id };
}

/** The same stored bytes in a fresh tab. */
export const fresh = (f: Fx): Fx => ({ ...f, t: tab(f.t.data) });
export const storeOf = (f: Fx) => scopedStore(f.t.store, f.ctx) as KeyValueStore;
export const load = (f: Fx) => loadLibrary(storeOf(f), { binding: f.binding });

export function editRecord(f: Fx, change: (envelope: Json) => void) {
  const e = JSON.parse(f.t.data.get(pkey(f.id, "promotions"))!);
  change(e);
  f.t.data.set(pkey(f.id, "promotions"), JSON.stringify(e));
}

/** The nine states of the owner's list (A6-DECISIONS 11.2), as bytes another tab or build leaves. */
export type Kind = "known" | "block-missing" | "unknown" | "absent" | "no-entry";
export const STATES: Array<{ name: string; reads: string; kind: Kind; apply: (f: Fx) => void }> = [
  { name: "valid, block available", reads: "ok", kind: "known", apply: () => {} },
  { name: "valid, block unavailable", reads: "ok", kind: "block-missing", apply: (f) => editRecord(f, (e) => void e.data.promoted.forEach((p: Json) => void (p.block = `${p.block}-gone`))) },
  { name: "invalid JSON", reads: "malformed", kind: "unknown", apply: (f) => void f.t.data.set(pkey(f.id, "promotions"), "<<<not json>>>") },
  { name: "unknown record fields", reads: "malformed", kind: "unknown", apply: (f) => editRecord(f, (e) => void (e.data.promoted[0].approvedBy = "a newer build")) },
  { name: "truncated record", reads: "malformed", kind: "unknown", apply: (f) => void f.t.data.set(pkey(f.id, "promotions"), f.record.slice(0, f.record.length - 17)) },
  { name: "incompatible envelope", reads: "incompatible", kind: "unknown", apply: (f) => editRecord(f, (e) => void (e.version = 7)) },
  { name: "storage read unavailable", reads: "unavailable", kind: "unknown", apply: (f) => void f.t.failRead.add(pkey(f.id, "promotions")) },
  { name: "genuinely absent", reads: "missing", kind: "absent", apply: (f) => void f.t.data.delete(pkey(f.id, "promotions")) },
  { name: "valid, no applicable entry", reads: "ok", kind: "no-entry", apply: (f) => editRecord(f, (e) => void (e.data.promoted = e.data.promoted.filter((p: Json) => p.composition === f.resolved))) },
];
export const UNKNOWN_STATES = STATES.filter((s) => s.kind === "unknown");
export const UNKNOWN_WORDS = /block information/;

/* ------------------------------------------------------------------ approval, authority and discovery */

/** A person approves a draft through the real path with a check that passed for exactly that draft. */
export async function approve(f: Fx, loaded: LoadedLibrary, id: string, version: number, line: Line, authority?: Authority, store: KeyValueStore | null = storeOf(f)) {
  const governor = await governorFor("none", undefined, line, f.binding);
  const draft = loaded.library.get(id, version)!;
  const check = await checkVersion(governor, draft, null);
  return { passed: !!check.approval, result: await approveVersion(loaded, governor, id, version, check, store, authority) };
}

/** A person's approval for both A2UI versions of finalized versions, recorded in a memory authority. */
export async function personApproved(loaded: LoadedLibrary, keys: Array<[string, number]>) {
  const shared = sharedMemory();
  for (const [id, version] of keys) {
    const c = loaded.library.get(id, version)!;
    for (const line of LINES) {
      const u = await memoryAuthority(shared).update(approveProtocolChange(c, await shaOf(c), line, "device"));
      if (!u.ok) throw new Error(u.reason);
    }
  }
  return shared;
}

export async function discoveryCtx(loaded: LoadedLibrary, line: Line, binding: Binding, shared: ReturnType<typeof sharedMemory>): Promise<DiscoveryContext & { governor: Awaited<ReturnType<typeof governorFor>> }> {
  const governor = await governorFor("none", undefined, line, binding);
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])) };
}

export const refOf = async (c: CompositionDefinition) => ({ composition: c.id, version: c.version, definitionSha256: await shaOf(c) });
export const okData = (c: CompositionDefinition) => structuredClone(c.scenarios.find((s) => s.expect === "ok")!.data) as Json;

/**
 * A discovery context whose property reads can be counted: `at(prop, n)` runs before the nth read of `ctx[prop]`. The
 * functions under test read `ctx.loaded`, `ctx.checks`, `ctx.governor` and `ctx.authority` at known points between
 * their awaits, so this places "the record changed" at an exact await boundary without touching the source.
 */
export function counted<T extends object>(ctx: T, at: (prop: string, n: number) => void): T {
  const seen = new Map<string, number>();
  return new Proxy(ctx, {
    get(target, prop, receiver) {
      if (typeof prop === "string") {
        const n = (seen.get(prop) ?? 0) + 1;
        seen.set(prop, n);
        at(prop, n);
      }
      return Reflect.get(target, prop, receiver);
    },
  });
}

export { SAMPLE_BINDING };
