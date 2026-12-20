/**
 * L-2 (docs/repositioning/d1-publication/functional/L-2.md): in-flight reference authorization and resolution, written
 * to fail first against the code of 59ccf00.
 *
 * A6.3a's review found that `authorizeReference` and `resolve` decide once per call (its probes D5 and D6): a change
 * after their reads is not seen by that call, and `resolve` does not authorize again after `host.show`. The owner
 * recorded it as a required pre-Pilot authorization-safety obligation (A6-DECISIONS sections 12.2, 14, 17) and
 * authorized it alone (section 18).
 *
 * Each change is injected at an exact point inside one call, whatever the implementation does around it:
 * - right after the promotion gate's record is read from storage (a microtask after that read);
 * - right after the authority record is read (a microtask after that read: another tab's transaction committing);
 * - while the governed host renders (at the governor's `emit`, or as rendering begins, at its first read of `contract`).
 * A change to the authority is committed as another tab's transaction would be, with the authority's own rules
 * (`withdrawChange`, `restoreChange`, `approveProtocolChange`); a change to the promotion record is written to storage
 * as another tab or build would leave it.
 *
 * AC-1 to AC-7, at Astryx and shadcn/ui, A2UI 0.9.1 and 1.0. Every case runs the real loader, gate, eligibility,
 * authority rules and governed host, over a store in memory with the workspace's own envelopes. Nothing here is the
 * review's probe code.
 */
import type { CompositionDefinition, Governor, Host } from "@dspack-studio/composer-core/compositions";
import { createHost } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { approveVersion, createDraft, editDraft, promoteBlockDraft } from "./authoring";
import { approveProtocolChange, memoryAuthority, restoreChange, sharedMemory, withdrawChange, type Authority } from "./authority";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import { authorizeReference, resolve, simulatedAgent, type DiscoveryContext } from "./discovery";
import { removeEdit } from "./promotion-panel";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, promotableBlocks, promotionBlockers, type Binding, type LoadedLibrary, type VersionCheck } from "./runtime";
import { NAMESPACE, writeRecord, type KeyValueStore, type RecordKind } from "./storage";
import { shaOf } from "./withdrawal";
import sidecar from "../compositions/astryx.compositions.json";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;
type Line = "0.9.1" | "1.0";
const LINES: Line[] = ["0.9.1", "1.0"];
const REFS: ReferenceId[] = ["astryx", "shadcn"];
/** The gate's words when the record cannot be read (runtime.ts unreadablePromotions). */
const UNKNOWN = /block information can’t be read/;
const WITHDRAWN = "Its approval is withdrawn on this device.";
/** L2-RD-2: inputs that kept changing across two confirmations in one call. */
const CHANGING = /is not authorized now: this device’s approvals or block information changed while it was being checked$/;

/* ------------------------------------------------------------------ a browser-like store, with a read hook */

function memory(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const hooks: { onRead?: (key: string) => void } = {};
  const store = {
    getItem(k: string) {
      hooks.onRead?.(k);
      return data.has(k) ? data.get(k)! : null;
    },
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, hooks };
}
type Memory = ReturnType<typeof memory>;
const snapshot = (m: Memory) => JSON.stringify([...m.data.entries()].sort(([a], [b]) => a.localeCompare(b)));

const project = (id: string, referenceId: ReferenceId): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
const keyOf = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;

/* ------------------------------------------------------------------ the project, through the real writers only */

const SHADCN_FINAL: Json = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
const ORDINARY: Record<ReferenceId, Json> = {
  astryx: { ...structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1)), status: "approved" },
  shadcn: SHADCN_FINAL,
};

interface Seeded {
  ref: ReferenceId;
  id: string;
  binding: Binding;
  base: Memory;
  /** The valid promotions record, as stored. */
  record: string;
  /** An ordinary finalized composition: nothing from a block. */
  ordinary: string;
  /** A composition promoted from guide-steps, resolved and finalized: the gate looks its block up. */
  promoted: string;
}

const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

async function seed(ref: ReferenceId): Promise<Seeded> {
  const id = `l2-${ref}`;
  const base = memory();
  const ctx = project(id, ref);
  const binding = bindingFor(ctx);
  const store = scopedStore(base.store, ctx) as KeyValueStore;
  const w = writeRecord("versions", { approved: [structuredClone(ORDINARY[ref])] as never, retired: [] }, store);
  if (!w.ok) throw new Error(w.reason);
  const loaded = await loadLibrary(store, { binding });
  const g = must(await promoteBlockDraft(loaded, (await promotableBlocks(binding)).find((b) => b.id === "guide-steps")!, binding.label, store), "promote guide-steps");
  const rm = removeEdit(g.loaded.library.get(g.id, 1)!, "repeat", "actions");
  if (!rm.ok) throw new Error(rm.reason);
  const r = must(await editDraft(g.loaded, g.id, 1, rm.edit, store), "resolve guide-steps");
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  must(await approveVersion(r.loaded, governor, g.id, 1, await checkVersion(governor, r.loaded.library.get(g.id, 1)!, null), store), "finalize guide-steps");
  // An ordinary draft too, so the project holds more than its two usable versions.
  must(await createDraft(await loadLibrary(store, { binding }), ORDINARY[ref].id, store), "a draft of the ordinary composition");
  return { ref, id, binding, base, record: base.data.get(keyOf(id, "promotions"))!, ordinary: ORDINARY[ref].id as string, promoted: g.id };
}

const copy = (s: Seeded): Seeded => ({ ...s, base: memory(s.base.data) });
const storeOf = (s: Seeded) => scopedStore(s.base.store, project(s.id, s.ref)) as KeyValueStore;
const load = (s: Seeded) => loadLibrary(storeOf(s), { binding: s.binding });

/** Both finalized versions, approved by a person for both A2UI versions in the project's authority. */
async function approvedAuthority(loaded: LoadedLibrary, ids: string[]) {
  const shared = sharedMemory();
  for (const id of ids) {
    const c = loaded.library.get(id, 1)!;
    for (const line of LINES) must(await memoryAuthority(shared).update(approveProtocolChange(c, await shaOf(c), line, "device")), `approve ${id} for ${line}`);
  }
  return shared;
}

/** A Library-like context at this A2UI version: one check and host per version; approvals held at the current generation. */
async function contextFor(loaded: LoadedLibrary, line: Line, binding: Binding, shared: ReturnType<typeof sharedMemory>): Promise<DiscoveryContext> {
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
const refOf = async (c: CompositionDefinition) => ({ composition: c.id, version: c.version, definitionSha256: await shaOf(c) });
const okData = (c: CompositionDefinition) => structuredClone(c.scenarios.find((x) => x.expect === "ok")!.data) as Json;

/* ------------------------------------------------------------------ injection at exact points */

type Shared = ReturnType<typeof sharedMemory>;
/** Another tab's transaction commits: the authority's own change, applied to the committed record. */
function commit(shared: Shared, change: (r: Shared["record"]) => Shared["record"] | null) {
  const next = change(structuredClone(shared.record));
  if (!next) throw new Error("the injected change changed nothing");
  shared.record = structuredClone(next);
}

/** `change` runs once, as the next microtask after the first read of `key` from storage in this call. */
function afterStorageRead(s: Seeded, key: string, change: () => void) {
  let fired = false;
  s.base.hooks.onRead = (k) => {
    if (k === key && !fired) {
      fired = true;
      queueMicrotask(change);
    }
  };
  return { fired: () => fired, disarm: () => void (s.base.hooks.onRead = undefined) };
}

/** An authority whose `n`th read, for each `n` that `when` selects, is followed at once (a microtask) by `change(n)`. */
function afterAuthorityReads(inner: Authority, when: (n: number) => boolean, change: (n: number) => void): Authority & { reads: () => number } {
  let n = 0;
  return {
    available: inner.available,
    reason: inner.reason,
    blockAll: inner.blockAll,
    subscribe: (l) => inner.subscribe(l),
    update: (c) => inner.update(c),
    async read() {
      const r = await inner.read();
      const k = ++n;
      if (when(k)) queueMicrotask(() => change(k));
      return r;
    },
    reads: () => n,
  };
}

/**
 * A governor whose rendering runs `change` once: as the governed host begins to render (its first read of `contract`,
 * at instantiate) or while it renders (at `emit`). Neither is read by eligibility. Everything else is the governor's.
 */
function whileRendering(governor: Governor, at: "contract" | "emit", change: () => void): { governor: Governor; fired: () => boolean } {
  let fired = false;
  const proxy = new Proxy(governor, {
    get(t, p) {
      const v = Reflect.get(t, p, t);
      if (p === at && !fired) {
        if (at === "emit")
          return (...args: unknown[]) => {
            fired = true;
            change();
            return (v as (...a: unknown[]) => unknown).apply(t, args);
          };
        fired = true;
        change();
      }
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return { governor: proxy, fired: () => fired };
}

/**
 * The independent review's F-2 (R-3). An authority whose `n`th read, for each `n` that `when` selects, runs `change(n)`
 * as that read begins: the change lands while the read is in flight, before its answer reaches the call.
 */
function duringAuthorityReads(inner: Authority, when: (n: number) => boolean, change: (n: number) => void): Authority & { reads: () => number } {
  let n = 0;
  return {
    available: inner.available,
    reason: inner.reason,
    blockAll: inner.blockAll,
    subscribe: (l) => inner.subscribe(l),
    update: (c) => inner.update(c),
    async read() {
      const k = ++n;
      if (when(k)) change(k);
      return inner.read();
    },
    reads: () => n,
  };
}

/** The words of an injected unreadable authority (the browser's authority throws its reason; authority.ts). */
const UNREADABLE = "the authorization record could not be read (injected)";
/** An authority whose `at`th read throws, as the browser's does when its record cannot be read. */
function throwingAt(inner: Authority, at: number): Authority & { reads: () => number } {
  let n = 0;
  return {
    available: inner.available,
    reason: inner.reason,
    blockAll: inner.blockAll,
    subscribe: (l) => inner.subscribe(l),
    update: (c) => inner.update(c),
    async read() {
      if (++n === at) throw new Error(UNREADABLE);
      return inner.read();
    },
    reads: () => n,
  };
}

/**
 * The review's F-2 (R-3): a rendering held at its last step until `release`. That step is the governed host's hash of the
 * surface it expanded (instantiate's `expansionSha256`): the first digest after the governor's `emit`, made in the same
 * synchronous run, so no other work can come between them. No other digest is held, and nothing is answered for it.
 */
function heldRendering(governor: Governor) {
  const subtle = globalThis.crypto.subtle;
  const original = subtle.digest.bind(subtle);
  let armed = false;
  let used = false;
  let held: (() => void) | null = null;
  const spy = vi.spyOn(subtle, "digest").mockImplementation(((algorithm: AlgorithmIdentifier, data: BufferSource) => {
    if (!armed) return original(algorithm, data);
    armed = false;
    return new Promise<ArrayBuffer>((resolve, reject) => {
      held = () => void original(algorithm, data).then(resolve, reject);
    });
  }) as typeof subtle.digest);
  const proxy = new Proxy(governor, {
    get(t, p) {
      const v = Reflect.get(t, p, t);
      if (p === "emit" && !used) {
        used = true;
        armed = true;
      }
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return { governor: proxy, held: () => held !== null, release: () => held?.(), restore: () => spy.mockRestore() };
}
/** Until `ready` holds (each check a macrotask later), or fail. */
async function until(ready: () => boolean, what: string) {
  for (let i = 0; i < 500 && !ready(); i++) await new Promise((r) => setTimeout(r, 0));
  if (!ready()) throw new Error(`never reached: ${what}`);
}
/** Time for any authorization begun now to finish (an in-memory authority, real hashing). */
const settle = () => new Promise((r) => setTimeout(r, 200));

/** The messages with each surface id named by position, so two renderings of the same inputs can be compared. */
function normalized(messages: Json[]): string {
  const ids: string[] = [];
  return JSON.stringify(messages, (k, v) => {
    if (k === "surfaceId" && typeof v === "string") {
      if (!ids.includes(v)) ids.push(v);
      return `surface-${ids.indexOf(v)}`;
    }
    return v;
  });
}

const seeded = {} as Record<ReferenceId, Seeded>;
beforeAll(async () => {
  for (const ref of REFS) seeded[ref] = await seed(ref);
}, 180_000);

/** A fresh project copy, its authority with both versions approved, and a context at `line`. */
async function setup(ref: ReferenceId, line: Line) {
  const s = copy(seeded[ref]);
  const loaded = await load(s);
  const shared = await approvedAuthority(loaded, [s.ordinary, s.promoted]);
  const ctx = await contextFor(loaded, line, s.binding, shared);
  const ordinary = loaded.library.get(s.ordinary, 1)!;
  const promoted = loaded.library.get(s.promoted, 1)!;
  return { s, loaded, shared, ctx, ordinary, promoted };
}
const promotionsKey = (s: Seeded) => keyOf(s.id, "promotions");
const damage = (s: Seeded) => void s.base.data.set(promotionsKey(s), "{not json");
/** The store as it was, with only the promotions record replaced by `value`. */
const onlyPromotionsChanged = (before: string, s: Seeded, value: string) => {
  const b = new Map(JSON.parse(before) as Array<[string, string]>);
  b.set(promotionsKey(s), value);
  return JSON.stringify([...b.entries()].sort(([x], [y]) => x.localeCompare(y)));
};
/** Another composition's entry in the promotions record (a block-made composition this library does not hold). */
function addElsewhereEntry(s: Seeded) {
  const e = JSON.parse(s.base.data.get(promotionsKey(s))!);
  const first = e.data.promoted[0];
  e.data.promoted.push({ ...first, composition: `${first.composition}-elsewhere` });
  s.base.data.set(promotionsKey(s), JSON.stringify(e));
}
/** The promoted composition's entry made to name a block that does not exist: a valid record that now blocks it. */
function blockUnavailable(s: Seeded) {
  const e = JSON.parse(s.base.data.get(promotionsKey(s))!);
  e.data.promoted.find((p: Json) => p.composition === s.promoted).block = "no-such-block";
  s.base.data.set(promotionsKey(s), JSON.stringify(e));
}
const elsewhereApproval = (line: Line, n: number) => approveProtocolChange({ id: `elsewhere-${n}`, version: 1 }, "a".repeat(64), line, "device");

/* ================================================================== */

for (const ref of REFS)
  for (const line of LINES)
    describe(`L-2 · ${ref} at A2UI ${line}`, () => {
      /* -------------------------------------------------------------- controls */

      it("C0 control: with no change, both versions are authorized and resolve to exactly what the governed host renders for them", async () => {
        const { ctx, ordinary, promoted, s } = await setup(ref, line);
        const before = snapshot(s.base);
        for (const c of [ordinary, promoted]) {
          const auth = await authorizeReference(ctx, await refOf(c));
          expect(auth.ok ? "authorized" : `${auth.code}: ${auth.reason}`, `${c.id}`).toBe("authorized");
          const res = await resolve(ctx, await refOf(c), { data: okData(c) });
          expect(res.ok ? "resolved" : `${res.code}: ${res.reason}`, `${c.id}`).toBe("resolved");
          if (!res.ok) continue;
          // The governed pipeline's own answer, outside resolve: the same version, check and data.
          const host = await createHost({ governor: ctx.governor, compositions: [c] });
          expect(host.approve(c.id, ctx.checks.get(`${c.id}@${c.version}`)!.approval!).approved).toBe(true);
          const shown = await host.show(c.id, { data: okData(c) });
          if (!shown.ok) throw new Error("the governed host refused the control");
          expect(res.state).toBe(shown.instance.state);
          expect(res.components).toBeGreaterThan(0);
          expect(normalized(res.messages), "resolve returns the governed host's rendering unchanged").toBe(normalized(shown.instance.messages as Json[]));
        }
        expect(snapshot(s.base), "nothing stored changed").toBe(before);
      });

      it("R4 control: a rendering the governed host refuses (a state the composition does not have), with no change, is reported as before", async () => {
        const { ctx, ordinary } = await setup(ref, line);
        const res = await resolve(ctx, await refOf(ordinary), { data: okData(ordinary), state: "no-such-state" });
        expect(res.ok ? "resolved" : res.code).toBe("refused");
        if (!res.ok) expect(res.stage).toBe("state");
      });

      /* -------------------------------------------------------------- AC-1: the promotion gate, during authorization */

      for (const which of ["ordinary", "promoted"] as const)
        it(`A1a (AC-1) ${which}: the block information becomes unreadable right after the gate read it: that call refuses; only the damage changed; it authorizes again once it reads`, async () => {
          const { s, shared, ctx, ...v } = await setup(ref, line);
          const c = v[which];
          const before = { stored: snapshot(s.base), authority: JSON.stringify(shared.record) };
          const hook = afterStorageRead(s, promotionsKey(s), () => damage(s));
          const auth = await authorizeReference(ctx, await refOf(c));
          hook.disarm();
          expect(hook.fired(), "the change was injected inside the call").toBe(true);
          expect(auth.ok ? "AUTHORIZED across the change" : auth.code).toBe("ineligible");
          if (!auth.ok) expect(auth.reasons?.filter((r) => r.kind === "promotion").map((r) => r.text)).toEqual([expect.stringMatching(UNKNOWN)]);
          expect(snapshot(s.base), "nothing but the injected damage changed").toBe(onlyPromotionsChanged(before.stored, s, "{not json"));
          expect(JSON.stringify(shared.record), "the authority is unchanged").toBe(before.authority);
          s.base.data.set(promotionsKey(s), s.record);
          expect((await authorizeReference(ctx, await refOf(c))).ok, "readable again: the existing rules authorize it").toBe(true);
        });

      it("A1b (AC-1) promoted: the record changes right after the gate read it so that it names another block for this composition: that call refuses with the gate's reason", async () => {
        const { s, ctx, promoted } = await setup(ref, line);
        const hook = afterStorageRead(s, promotionsKey(s), () => blockUnavailable(s));
        const auth = await authorizeReference(ctx, await refOf(promoted));
        hook.disarm();
        expect(hook.fired()).toBe(true);
        expect(auth.ok ? "AUTHORIZED across the change" : auth.code).toBe("ineligible");
        // The gate's own answer for the record now stored (here its conflict rule, A6.3a D6: the page holds another block).
        const gate = await promotionBlockers(ctx.loaded, promoted);
        expect(gate.length, "the gate blocks it now").toBeGreaterThan(0);
        if (!auth.ok) expect(auth.reasons?.filter((r) => r.kind === "promotion").map((r) => r.text)).toEqual(gate);
      });

      /* -------------------------------------------------------------- AC-2: a withdrawal, during authorization */

      for (const which of ["ordinary", "promoted"] as const)
        it(`A2 (AC-2) ${which}: a withdrawal commits in the authority right after the call read it: that call refuses as withdrawn; the record holds only the withdrawal; the existing rules decide after a restoration`, async () => {
          const { s, shared, ctx, ...v } = await setup(ref, line);
          const c = v[which];
          const sha = await shaOf(c);
          const stored = snapshot(s.base);
          let afterInjection = "";
          const authority = afterAuthorityReads(ctx.authority, (n) => n === 1, () => {
            commit(shared, withdrawChange(c, sha, "device"));
            afterInjection = JSON.stringify(shared.record);
          });
          const auth = await authorizeReference({ ...ctx, authority }, await refOf(c));
          expect(afterInjection, "the withdrawal was injected inside the call").not.toBe("");
          expect(auth.ok ? "AUTHORIZED across the withdrawal" : auth.code).toBe("ineligible");
          if (!auth.ok) expect(auth.reasons?.map((r) => r.text)).toContain(WITHDRAWN);
          expect(JSON.stringify(shared.record), "the authority holds the withdrawal and nothing else").toBe(afterInjection);
          expect(snapshot(s.base), "nothing stored changed").toBe(stored);
          // The next call: still withdrawn. Restored (a person, at this A2UI version): this context's approval predates the
          // withdrawal, so the existing rules still refuse it until it is checked here again.
          const again = await authorizeReference(ctx, await refOf(c));
          expect(again.ok ? "authorized" : again.reasons?.map((r) => r.kind)).toEqual(["withdrawn"]);
          commit(shared, restoreChange(c, sha, structuredClone(shared.record.withdrawn), line));
          const restored = await authorizeReference(ctx, await refOf(c));
          expect(restored.ok ? "authorized" : restored.reasons?.map((r) => r.kind)).toEqual(["stale"]);
        });

      /* -------------------------------------------------------------- AC-3: no refusal for a change elsewhere */

      it("A3a (AC-3) control: another version's approval is recorded right after the call read the authority: it is still authorized", async () => {
        const { shared, ctx, ordinary } = await setup(ref, line);
        const authority = afterAuthorityReads(ctx.authority, (n) => n === 1, (n) => commit(shared, elsewhereApproval(line, n)));
        const auth = await authorizeReference({ ...ctx, authority }, await refOf(ordinary));
        expect(authority.reads()).toBeGreaterThanOrEqual(1);
        expect(auth.ok ? "authorized" : `${auth.code}: ${auth.reason}`).toBe("authorized");
      });

      it("A3b (AC-3) control: the other finalized version is withdrawn right after the call read the authority: this one is still authorized", async () => {
        const { shared, ctx, ordinary, promoted } = await setup(ref, line);
        const sha = await shaOf(promoted);
        const authority = afterAuthorityReads(ctx.authority, (n) => n === 1, () => commit(shared, withdrawChange(promoted, sha, "device")));
        const auth = await authorizeReference({ ...ctx, authority }, await refOf(ordinary));
        expect(auth.ok ? "authorized" : `${auth.code}: ${auth.reason}`).toBe("authorized");
      });

      it("A3c (AC-3) control: another composition's entry is added to the block information right after the gate read it: both versions are still authorized", async () => {
        for (const which of ["ordinary", "promoted"] as const) {
          const { s, ctx, ...v } = await setup(ref, line);
          const hook = afterStorageRead(s, promotionsKey(s), () => addElsewhereEntry(s));
          const auth = await authorizeReference(ctx, await refOf(v[which]));
          hook.disarm();
          expect(hook.fired()).toBe(true);
          expect(auth.ok ? "authorized" : `${auth.code}: ${auth.reason}`, which).toBe("authorized");
        }
      });

      /* -------------------------------------------------------------- AC-4: bounded, fail closed */

      it("A4 (AC-4): the authority changes after every read in the call (approvals elsewhere): it refuses, says why, ends, and writes nothing", async () => {
        const { s, shared, ctx, ordinary } = await setup(ref, line);
        const stored = snapshot(s.base);
        const authority = afterAuthorityReads(ctx.authority, () => true, (n) => commit(shared, elsewhereApproval(line, n)));
        const auth = await authorizeReference({ ...ctx, authority }, await refOf(ordinary));
        expect(auth.ok ? "AUTHORIZED from inputs it could not confirm" : auth.code).toBe("ineligible");
        if (!auth.ok) expect(auth.reason).toMatch(CHANGING);
        // L2-RD-2: at most two evaluations, the second from the confirmation's own read: three reads in all.
        expect(authority.reads(), "at most two evaluations").toBeLessThanOrEqual(3);
        expect(snapshot(s.base), "nothing stored changed").toBe(stored);
        // Once things settle, the next call authorizes it by the existing rules.
        expect((await authorizeReference(ctx, await refOf(ordinary))).ok).toBe(true);
      });

      /* -------------------------------------------------------------- AC-5, AC-6: resolution, while the host renders */

      for (const which of ["ordinary", "promoted"] as const)
        it(`R1 (AC-5) ${which}: a withdrawal commits while the governed host renders: resolve refuses as withdrawn and returns no rendering`, async () => {
          const { shared, ctx, ...v } = await setup(ref, line);
          const c = v[which];
          const sha = await shaOf(c);
          const r = whileRendering(ctx.governor, "emit", () => commit(shared, withdrawChange(c, sha, "device")));
          const res = await resolve({ ...ctx, governor: r.governor }, await refOf(c), { data: okData(c) });
          expect(r.fired(), "the withdrawal was injected while the host rendered").toBe(true);
          expect(res.ok ? `RESOLVED across the withdrawal (${res.components} components)` : res.code).toBe("ineligible");
          expect("messages" in res, "no rendering is returned").toBe(false);
          if (!res.ok) expect(res.reasons?.map((x) => x.text)).toContain(WITHDRAWN);
        });

      for (const which of ["ordinary", "promoted"] as const)
        it(`R2 (AC-5) ${which}: the block information becomes unreadable while the governed host renders: resolve refuses with the gate's reason`, async () => {
          const { s, ctx, ...v } = await setup(ref, line);
          const c = v[which];
          const r = whileRendering(ctx.governor, "emit", () => damage(s));
          const res = await resolve({ ...ctx, governor: r.governor }, await refOf(c), { data: okData(c) });
          expect(r.fired()).toBe(true);
          expect(res.ok ? "RESOLVED across the change" : res.code).toBe("ineligible");
          expect("messages" in res).toBe(false);
          if (!res.ok) expect(res.reasons?.filter((x) => x.kind === "promotion").map((x) => x.text)).toEqual([expect.stringMatching(UNKNOWN)]);
        });

      it("R3 (AC-6) control: another version's approval and another composition's entry change while the host renders: the rendering is returned, unchanged", async () => {
        const { s, shared, ctx, ordinary } = await setup(ref, line);
        const plain = await resolve(ctx, await refOf(ordinary), { data: okData(ordinary) });
        const r = whileRendering(ctx.governor, "emit", () => {
          commit(shared, elsewhereApproval(line, 1));
          addElsewhereEntry(s);
        });
        const res = await resolve({ ...ctx, governor: r.governor }, await refOf(ordinary), { data: okData(ordinary) });
        expect(r.fired()).toBe(true);
        expect(res.ok ? "resolved" : `${res.code}: ${res.reason}`).toBe("resolved");
        if (res.ok && plain.ok) expect(normalized(res.messages)).toBe(normalized(plain.messages));
      });

      it("R5 (AC-6): a rendering the host refuses, during which the version is withdrawn as rendering begins, is reported as ineligible (session.ts's order)", async () => {
        const { shared, ctx, ordinary } = await setup(ref, line);
        const sha = await shaOf(ordinary);
        const r = whileRendering(ctx.governor, "contract", () => commit(shared, withdrawChange(ordinary, sha, "device")));
        const res = await resolve({ ...ctx, governor: r.governor }, await refOf(ordinary), { data: okData(ordinary), state: "no-such-state" });
        expect(r.fired()).toBe(true);
        expect(res.ok ? "resolved" : res.code).toBe("ineligible");
      });

      it("S1 (AC-5, a caller): the simulated agent's resolution is refused when its version is withdrawn while the host renders", async () => {
        const { shared, ctx, ordinary } = await setup(ref, line);
        const sha = await shaOf(ordinary);
        const r = whileRendering(ctx.governor, "emit", () => commit(shared, withdrawChange(ordinary, sha, "device")));
        const sim = await simulatedAgent({ ...ctx, governor: r.governor }, { composition: ordinary.id });
        expect(sim.chosen).not.toBeNull();
        expect(r.fired()).toBe(true);
        expect(sim.resolution?.ok ? "RESOLVED across the withdrawal" : sim.resolution?.code).toBe("ineligible");
      });

      /* -------------------------------------------------------------- the independent review's F-2 (R-3): three of the plan's decisions */

      it("G1 (AC-1, L2-RD-1): the block information becomes unreadable while the confirming authority read is in flight: the gate is confirmed after that read, so the call refuses with the gate's reason; a change elsewhere then does not refuse; it authorizes again once it reads", async () => {
        for (const which of ["ordinary", "promoted"] as const) {
          const { s, ctx, ...v } = await setup(ref, line);
          const c = v[which];
          const authority = duringAuthorityReads(ctx.authority, (n) => n === 2, () => damage(s));
          const auth = await authorizeReference({ ...ctx, authority }, await refOf(c));
          expect(authority.reads(), `${which}: the confirming read was made, the change landing while it was in flight`).toBeGreaterThanOrEqual(2);
          expect(auth.ok ? "AUTHORIZED across the change" : auth.code, which).toBe("ineligible");
          if (!auth.ok) expect(auth.reasons?.filter((r) => r.kind === "promotion").map((r) => r.text), which).toEqual([expect.stringMatching(UNKNOWN)]);
          // Control: another composition's entry lands in the block information at the same point: still authorized.
          s.base.data.set(promotionsKey(s), s.record);
          const elsewhere = duringAuthorityReads(ctx.authority, (n) => n === 2, () => addElsewhereEntry(s));
          const still = await authorizeReference({ ...ctx, authority: elsewhere }, await refOf(c));
          expect(elsewhere.reads()).toBeGreaterThanOrEqual(2);
          expect(still.ok ? "authorized" : `${still.code}: ${still.reason}`, which).toBe("authorized");
          s.base.data.set(promotionsKey(s), s.record);
          expect((await authorizeReference(ctx, await refOf(c))).ok, `${which}: readable again, authorized by the existing rules`).toBe(true);
        }
      });

      it("R6 (AC-5, L2-RD-4): resolve authorizes again only once the rendering has finished: nothing more is read while the host renders; a withdrawal committed then is refused; with no change the held rendering is returned", async () => {
        const { shared, ctx, ordinary } = await setup(ref, line);
        const c = ordinary;
        const sha = await shaOf(c);
        const plain = await resolve(ctx, await refOf(c), { data: okData(c) });
        if (!plain.ok) throw new Error("the control did not resolve");
        // Measured: how many reads the first authorization makes, alone, with nothing changing.
        const alone = afterAuthorityReads(ctx.authority, () => false, () => undefined);
        expect((await authorizeReference({ ...ctx, authority: alone }, await refOf(c))).ok).toBe(true);
        for (const withdraw of [false, true]) {
          const authority = afterAuthorityReads(ctx.authority, () => false, () => undefined);
          const h = heldRendering(ctx.governor);
          try {
            const pending = resolve({ ...ctx, authority, governor: h.governor }, await refOf(c), { data: okData(c) });
            await until(h.held, "the rendering held at its last step");
            await settle();
            expect(authority.reads(), "while the host renders, only the first authorization has read the authority").toBe(alone.reads());
            if (withdraw) commit(shared, withdrawChange(c, sha, "device"));
            h.release();
            const res = await pending;
            if (withdraw) {
              expect(res.ok ? `RESOLVED across a withdrawal committed while it rendered (${res.components} components)` : res.code).toBe("ineligible");
              expect("messages" in res, "no rendering is returned").toBe(false);
              if (!res.ok) expect(res.reasons?.map((x) => x.text)).toContain(WITHDRAWN);
            } else {
              expect(res.ok ? "resolved" : `${res.code}: ${res.reason}`).toBe("resolved");
              if (res.ok) expect(normalized(res.messages), "the held rendering, unchanged").toBe(normalized(plain.messages));
            }
          } finally {
            h.restore();
          }
        }
      });

      it("R7 (L2-RD-7): an authority read that throws at a confirmation rejects the call, at authorizeReference and at resolve's second authorization, as a throw at the first read always has; readable again, it authorizes and resolves", async () => {
        const { ctx, ordinary } = await setup(ref, line);
        const r = await refOf(ordinary);
        const input = { data: okData(ordinary) };
        // Control, as before L-2: the call's first read throws.
        await expect(authorizeReference({ ...ctx, authority: throwingAt(ctx.authority, 1) }, r)).rejects.toThrow(UNREADABLE);
        // The confirming read throws.
        const confirming = throwingAt(ctx.authority, 2);
        await expect(authorizeReference({ ...ctx, authority: confirming }, r)).rejects.toThrow(UNREADABLE);
        expect(confirming.reads()).toBe(2);
        // resolve: the second authorization's confirming read, the call's fourth.
        const second = throwingAt(ctx.authority, 4);
        await expect(resolve({ ...ctx, authority: second }, r, input)).rejects.toThrow(UNREADABLE);
        expect(second.reads()).toBe(4);
        expect((await authorizeReference(ctx, r)).ok).toBe(true);
        expect((await resolve(ctx, r, input)).ok).toBe(true);
      });
    });
