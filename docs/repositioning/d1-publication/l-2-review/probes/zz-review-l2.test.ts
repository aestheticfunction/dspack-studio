/**
 * L-2 independent acceptance review: the unit probe. Not the candidate's tests, and not part of any suite.
 *
 * It runs the head's `discovery.ts` and the base's (59ccf00's, copied beside it as `zz-review-discovery-base.ts`) over
 * the same project, built through the workspace's real writers, with the real loader, promotion gate, eligibility,
 * authority rules and governed host. Every value is synthetic.
 *
 * Unlike the candidate's tests, which inject at three named points, this probe does not know where the implementation
 * reads. It records every observable event of one call (an authority read, a storage read, a digest, the governor's
 * emit), then repeats the call once per event with one change landing immediately after that event, and judges the
 * answer from the event log alone:
 *
 *   refused                                   the change was seen
 *   answered ok, the change having landed     the residual window (RL-1): after the change the call awaits nothing
 *   after the call's last awaited work        more (no authority read, digest or rendering; at most storage reads
 *                                             in the same synchronous task) and does not read that record again
 *   answered ok, although the call still      WIDE: the call answered ok across a change that landed while it was
 *   had awaited work to do after the change   still working (the obligation, O-1 and O-2, is not met at that position)
 *   answered ok, although the call read       a VIOLATION: it read the blocking state and authorized anyway
 *   that record again after the change
 *
 * (As first written this probe had only the first, second and fourth rows, and judged "residual" by the absence of a
 * later read alone. Run against the candidate's own mutations it then missed the ones that remove a read, since a
 * build that never reads again has, by that rule, only residual positions. The third row was added; see LIMITATIONS.)
 *
 * Sections:
 *   A  one blocking change at every position of authorizeReference          (O-1; AC-1, AC-2)
 *   B  one blocking change at every position of resolve                     (O-2; AC-5)
 *   C  one change elsewhere at every position: never refused                (AC-3)
 *   D  two changes at every pair of positions: bounded, fail closed         (AC-4)
 *   E  with no change: head and base answer identically over a state matrix (AC-6, AC-7; existing semantics)
 *   F  an authority read that throws, at each read                          (L2-RD-7)
 *   G  nothing is written by any call above
 *
 * Output: REVIEW_OUT (a text file of observations), written at the end.
 */
import type { CompositionDefinition, Governor, Host } from "@dspack-studio/composer-core/compositions";
import { writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft, promoteBlockDraft } from "./authoring";
import { approveProtocolChange, blockedAuthority, memoryAuthority, restoreChange, sharedMemory, unavailableAuthority, withdrawChange, type Authority, type AuthorityRecord } from "./authority";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import * as HEAD from "./discovery";
import type { CompositionReference, DiscoveryContext } from "./discovery";
import { removeEdit } from "./promotion-panel";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, promotableBlocks, type Binding, type LoadedLibrary, type VersionCheck } from "./runtime";
import { NAMESPACE, writeRecord, type KeyValueStore, type RecordKind } from "./storage";
import { shaOf } from "./withdrawal";
import * as BASE from "./zz-review-discovery-base";
import sidecar from "../compositions/astryx.compositions.json";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;
type Line = "0.9.1" | "1.0";
const LINES: Line[] = ["0.9.1", "1.0"];
const REFS: ReferenceId[] = ["astryx", "shadcn"];
const IMPL = { head: HEAD, base: BASE } as const;
type ImplName = keyof typeof IMPL;

const notes: string[] = [];
const note = (s = "") => void notes.push(s);

/* ------------------------------------------------------------------ the event log */

type Kind = "auth" | "get" | "digest" | "emit";
interface Ev {
  kind: Kind;
  key?: string;
}
class Trace {
  log: Ev[] = [];
  /** position (1-based event number) -> what lands immediately after that event */
  at = new Map<number, () => void>();
  fired: number[] = [];
  /** authority reads, by ordinal, that throw instead of answering */
  failRead = new Set<number>();
  reads = 0;
  writes = 0;
  on = false;
  hit(kind: Kind, key?: string) {
    if (!this.on) return;
    const n = this.log.push({ kind, ...(key ? { key } : {}) });
    const change = this.at.get(n);
    if (change) {
      this.fired.push(n);
      change();
    }
  }
}
let trace = new Trace();

/* ------------------------------------------------------------------ a store and an authority that report to it */

function memory() {
  const data = new Map<string, string>();
  let broken: string | null = null;
  const store = {
    getItem(k: string) {
      if (broken !== null && k === broken) {
        trace.hit("get", k);
        throw new Error("storage refused the read");
      }
      const v = data.has(k) ? data.get(k)! : null;
      // The value is taken first: a change at this position lands after this read.
      trace.hit("get", k);
      return v;
    },
    setItem(k: string, v: string) {
      if (trace.on) trace.writes++;
      data.set(k, String(v));
    },
    removeItem(k: string) {
      if (trace.on) trace.writes++;
      data.delete(k);
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, breakKey: (k: string | null) => void (broken = k) };
}
type Memory = ReturnType<typeof memory>;

type Shared = ReturnType<typeof sharedMemory>;
function tracedAuthority(shared: Shared): Authority {
  const inner = memoryAuthority(shared);
  return {
    available: true,
    subscribe: (l) => inner.subscribe(l),
    update(c) {
      if (trace.on) trace.writes++;
      return inner.update(c);
    },
    async read() {
      const r = await inner.read();
      const ordinal = ++trace.reads;
      if (trace.on && trace.failRead.has(ordinal)) {
        trace.hit("auth");
        throw new Error("the stored authorization record is not in the expected form, so nothing is changed or authorized");
      }
      // The record is already taken: a change at this position is another tab's transaction committing after this read.
      trace.hit("auth");
      return r;
    },
  };
}
function tracedGovernor(governor: Governor): Governor {
  return new Proxy(governor, {
    get(t, p) {
      const v = Reflect.get(t, p, t);
      if (p === "emit" && typeof v === "function")
        return (...args: unknown[]) => {
          trace.hit("emit");
          return (v as (...a: unknown[]) => unknown).apply(t, args);
        };
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
}
const realDigest = crypto.subtle.digest.bind(crypto.subtle);
beforeAll(() => {
  Object.defineProperty(crypto.subtle, "digest", { configurable: true, writable: true, value: (...a: Parameters<SubtleCrypto["digest"]>) => (trace.hit("digest"), realDigest(...a)) });
});

/* ------------------------------------------------------------------ the project, through the real writers */

const SHADCN_FINAL: Json = {
  id: "review-preferences",
  version: 1,
  status: "approved",
  name: "Review preferences",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Review preferences" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
const ORDINARY: Record<ReferenceId, Json> = {
  astryx: { ...structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1)), status: "approved" },
  shadcn: SHADCN_FINAL,
};
const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};
const project = (id: string, referenceId: ReferenceId): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
const keyOf = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;

interface World {
  ref: ReferenceId;
  line: Line;
  id: string;
  mem: Memory;
  /** the store's content and the authority record to return to before every call */
  stored: Array<[string, string]>;
  approved: AuthorityRecord;
  shared: Shared;
  loaded: LoadedLibrary;
  ctx: DiscoveryContext;
  ordinary: CompositionDefinition;
  promoted: CompositionDefinition;
  draft: CompositionDefinition;
  pKey: string;
  rKey: string;
}
const worlds = new Map<string, World>();
const worldOf = (ref: ReferenceId, line: Line) => worlds.get(`${ref}@${line}`)!;

async function build(ref: ReferenceId, line: Line): Promise<World> {
  const id = `rv-${ref}-${line.replace(/\./g, "")}`;
  const mem = memory();
  const wctx = project(id, ref);
  const binding: Binding = bindingFor(wctx);
  const store = scopedStore(mem.store, wctx) as KeyValueStore;
  must(writeRecord("versions", { approved: [structuredClone(ORDINARY[ref])] as never, retired: [] }, store) as { ok: boolean }, "seed");
  const first = await loadLibrary(store, { binding });
  const g = must(await promoteBlockDraft(first, (await promotableBlocks(binding)).find((b) => b.id === "guide-steps")!, binding.label, store), "promote");
  const rm = removeEdit(g.loaded.library.get(g.id, 1)!, "repeat", "actions");
  if (!rm.ok) throw new Error(rm.reason);
  const r = must(await editDraft(g.loaded, g.id, 1, rm.edit, store), "resolve the block's item");
  const g091 = await governorFor("none", undefined, "0.9.1", binding);
  must(await approveVersion(r.loaded, g091, g.id, 1, await checkVersion(g091, r.loaded.library.get(g.id, 1)!, null), store), "finalize");
  must(await createDraft(await loadLibrary(store, { binding }), ORDINARY[ref].id, store), "a draft");
  const loaded = await loadLibrary(store, { binding });
  const ordinary = loaded.library.get(ORDINARY[ref].id, 1) ?? loaded.library.get(ORDINARY[ref].id, ORDINARY[ref].version)!;
  const promoted = loaded.library.get(g.id, 1)!;
  const draft = loaded.library.entries.flatMap((e) => e.versions).find((v) => v.status === "draft")!;
  const shared = sharedMemory();
  for (const c of [ordinary, promoted]) for (const l of LINES) must(await memoryAuthority(shared).update(approveProtocolChange(c, await shaOf(c), l, "device")), "approve");
  const governor = await governorFor("none", undefined, line, binding);
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  const ctx: DiscoveryContext = { loaded, hosts, checks, governor: tracedGovernor(governor), authority: tracedAuthority(shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, shared.record.generation])) };
  return { ref, line, id, mem, stored: [...mem.data.entries()], approved: structuredClone(shared.record), shared, loaded, ctx, ordinary, promoted, draft, pKey: keyOf(id, "promotions"), rKey: keyOf(id, "restore") };
}
beforeAll(async () => {
  for (const ref of REFS) for (const line of LINES) worlds.set(`${ref}@${line}`, await build(ref, line));
}, 300_000);

function reset(w: World) {
  w.mem.data.clear();
  for (const [k, v] of w.stored) w.mem.data.set(k, v);
  w.mem.breakKey(null);
  w.shared.record = structuredClone(w.approved);
  trace = new Trace();
}
const refOf = async (c: CompositionDefinition): Promise<CompositionReference> => ({ composition: c.id, version: c.version, definitionSha256: await shaOf(c) });
const okData = (c: CompositionDefinition) => structuredClone(c.scenarios.find((x) => x.expect === "ok")!.data) as Json;
const snapshot = (w: World) => JSON.stringify([[...w.mem.data.entries()].sort(([a], [b]) => a.localeCompare(b)), w.shared.record]);

/* ------------------------------------------------------------------ the changes another tab can make */

type Target = "authority" | "gate";
interface Change {
  name: string;
  target: Target;
  /** whether the gate or eligibility refuses this version once it has landed */
  blocks: (which: "ordinary" | "promoted") => boolean;
  apply: (w: World, c: CompositionDefinition, sha: string) => void;
}
const commit = (w: World, change: (r: AuthorityRecord) => AuthorityRecord | null) => {
  const next = change(structuredClone(w.shared.record));
  if (!next) throw new Error("the injected change changed nothing");
  w.shared.record = structuredClone(next);
};
const other = (l: Line): Line => (l === "1.0" ? "0.9.1" : "1.0");
const editPromotions = (w: World, f: (e: Json) => void) => {
  const e = JSON.parse(w.mem.data.get(w.pKey)!);
  f(e);
  w.mem.data.set(w.pKey, JSON.stringify(e));
};
const always = () => true;
const never = () => false;
const BLOCKING: Change[] = [
  { name: "withdrawn (another tab's withdrawal of this version)", target: "authority", blocks: always, apply: (w, c, sha) => commit(w, withdrawChange(c, sha, "device")) },
  {
    name: "withdrawn and restored in the other A2UI version",
    target: "authority",
    blocks: always,
    apply: (w, c, sha) => {
      commit(w, withdrawChange(c, sha, "device"));
      commit(w, restoreChange(c, sha, structuredClone(w.shared.record.withdrawn), other(w.line)));
    },
  },
  { name: "block information not JSON", target: "gate", blocks: always, apply: (w) => void w.mem.data.set(w.pKey, "{not json") },
  { name: "block information of another version", target: "gate", blocks: always, apply: (w) => editPromotions(w, (e) => void (e.version = 999)) },
  {
    name: "block information missing where a restore record exists (A6.3b RD-5)",
    target: "gate",
    blocks: always,
    apply: (w) => {
      w.mem.data.delete(w.pKey);
      w.mem.data.set(w.rKey, "{}");
    },
  },
  { name: "storage refuses the read of the block information", target: "gate", blocks: always, apply: (w) => w.mem.breakKey(w.pKey) },
  { name: "the stored entry names another block for the promoted composition (conflict)", target: "gate", blocks: (which) => which === "promoted", apply: (w) => editPromotions(w, (e) => void (e.data.promoted.find((p: Json) => p.composition === w.promoted.id).block = "another-block")) },
  {
    name: "a stored entry now says the ordinary composition was made from a block that is not here",
    target: "gate",
    blocks: (which) => which === "ordinary",
    apply: (w) => editPromotions(w, (e) => void e.data.promoted.push({ ...e.data.promoted[0], composition: w.ordinary.id, block: "no-such-block" })),
  },
];
const ELSEWHERE: Change[] = [
  { name: "another version's protocol approval", target: "authority", blocks: never, apply: (w) => commit(w, approveProtocolChange({ id: `elsewhere-${w.shared.record.approvals?.length ?? 0}`, version: 1 }, "a".repeat(64), w.line, "device")) },
  { name: "the other finalized version withdrawn", target: "authority", blocks: never, apply: (w, c) => commit(w, withdrawChange(c.id === w.ordinary.id ? w.promoted : w.ordinary, "b".repeat(64), "device")) },
  { name: "another composition's entry added to the block information", target: "gate", blocks: never, apply: (w) => editPromotions(w, (e) => void e.data.promoted.push({ ...e.data.promoted[0], composition: `${e.data.promoted[0].composition}-elsewhere` })) },
  { name: "the block information removed, with no restore record (a genuine absence)", target: "gate", blocks: never, apply: (w) => void w.mem.data.delete(w.pKey) },
];

/* ------------------------------------------------------------------ one traced call */

type Fn = "authorizeReference" | "resolve";
interface Run {
  ok: boolean;
  threw: boolean;
  code?: string;
  reason?: string;
  kinds?: string[];
  messages: boolean;
  log: Ev[];
  fired: number[];
  reads: number;
  writes: number;
}
async function run(impl: ImplName, w: World, fn: Fn, c: CompositionDefinition, plan: { at?: Map<number, () => void>; failRead?: number[]; state?: string } = {}): Promise<Run> {
  const ref = await refOf(c);
  const data = okData(c);
  trace = new Trace();
  for (const [k, v] of plan.at ?? []) trace.at.set(k, v);
  for (const k of plan.failRead ?? []) trace.failRead.add(k);
  trace.on = true;
  let out: Json;
  let threw = false;
  try {
    out = fn === "authorizeReference" ? await IMPL[impl].authorizeReference(w.ctx, ref) : await IMPL[impl].resolve(w.ctx, ref, { data, ...(plan.state ? { state: plan.state } : {}) });
  } catch (e) {
    threw = true;
    out = { ok: false, code: "THREW", reason: e instanceof Error ? e.message : String(e) };
  }
  trace.on = false;
  return { ok: !!out.ok, threw, code: out.code, reason: out.reason, kinds: out.reasons?.map((r: Json) => r.kind), messages: "messages" in out, log: trace.log, fired: trace.fired, reads: trace.reads, writes: trace.writes };
}
const readsOf = (w: World, target: Target) => (e: Ev) => (target === "authority" ? e.kind === "auth" : e.kind === "get" && (e.key === w.pKey || e.key === w.rKey));
/** Whether the call read `target`'s record again after position `k`. */
const readAfter = (w: World, r: Run, target: Target, k: number) => r.log.slice(k).some(readsOf(w, target));
const shape = (log: Ev[], w: World) => log.map((e) => (e.kind === "auth" ? "A" : e.kind === "emit" ? "E" : e.kind === "digest" ? "d" : e.key === w.pKey ? "P" : e.key === w.rKey ? "R" : "g")).join("");

interface Tally {
  positions: number;
  seen: number;
  residual: number;
  /** answered ok across a change that landed before the call's last awaited work */
  wide: number;
  violations: number;
  residualAt: Set<string>;
  nextCallRefused: number;
}
const tally = (): Tally => ({ positions: 0, seen: 0, residual: 0, wide: 0, violations: 0, residualAt: new Set(), nextCallRefused: 0 });
/** After position `k` the call awaits nothing: only storage reads, which are synchronous, remain. */
const nothingAwaitedAfter = (r: Run, k: number) => r.log.slice(k).every((e) => e.kind === "get");

/** One blocking change at every position of one call. */
async function sweep(impl: ImplName, w: World, fn: Fn, which: "ordinary" | "promoted", change: Change, t: Tally, violations: string[], wide: string[]) {
  const c = w[which];
  const sha = await shaOf(c);
  reset(w);
  const clean = await run(impl, w, fn, c);
  if (!clean.ok) throw new Error(`${impl} ${fn} ${which}: the unchanged call is refused: ${clean.code} ${clean.reason}`);
  for (let k = 1; k <= clean.log.length; k++) {
    reset(w);
    const r = await run(impl, w, fn, c, { at: new Map([[k, () => change.apply(w, c, sha)]]) });
    if (r.fired.length !== 1) throw new Error(`position ${k} of ${clean.log.length} did not fire once`);
    t.positions++;
    if (!r.ok) {
      t.seen++;
      if (fn === "resolve" && r.messages) violations.push(`${impl} ${fn} ${w.ref}@${w.line} ${which} "${change.name}" at ${k}: refused but messages returned`);
      continue;
    }
    if (readAfter(w, r, change.target, k)) {
      t.violations++;
      violations.push(`${impl} ${fn} ${w.ref}@${w.line} ${which} "${change.name}" at ${k}/${clean.log.length}: answered ok although it read the changed record again`);
      continue;
    }
    if (!nothingAwaitedAfter(r, k)) {
      t.wide++;
      wide.push(`${impl} ${fn} ${w.ref}@${w.line} ${which} "${change.name}" at ${k}/${clean.log.length}: answered ok across a change that landed before its last awaited work`);
    } else t.residual++;
    t.residualAt.add(`${clean.log.length - k} from the end (${r.log[k - 1]!.kind})`);
    // The next call, with the change in place, decides again.
    const again = await run(impl, w, fn, c);
    if (!again.ok) t.nextCallRefused++;
  }
  return clean;
}

const line4 = (label: string, t: Tally) => `${label.padEnd(86)} positions ${String(t.positions).padStart(5)}  seen ${String(t.seen).padStart(5)}  residual ${String(t.residual).padStart(4)}  wide ${String(t.wide).padStart(5)}  violations ${t.violations}  (answered ok, next call refused ${t.nextCallRefused}/${t.residual + t.wide})`;

/* ================================================================== A and B */

describe.each(["authorizeReference", "resolve"] as const)("one blocking change at every position of %s", (fn) => {
  it(`head: never answered ok across a change it read; base: answered ok across it`, async () => {
    note(`## ${fn === "authorizeReference" ? "A" : "B"}. One blocking change at every position of ${fn}`);
    note();
    const shapes = new Map<string, string>();
    for (const impl of ["base", "head"] as const) {
      const violations: string[] = [];
      const wide: string[] = [];
      const total = tally();
      note(`### ${impl}`);
      for (const change of BLOCKING) {
        const t = tally();
        for (const ref of REFS)
          for (const line of LINES)
            for (const which of ["ordinary", "promoted"] as const) {
              if (!change.blocks(which)) continue;
              const w = worldOf(ref, line);
              const clean = await sweep(impl, w, fn, which, change, t, violations, wide);
              shapes.set(`${impl} ${ref}@${line} ${which}`, `${clean.log.length} events, ${clean.reads} authority reads: ${shape(clean.log, w)}`);
            }
        note(line4(`${change.target}: ${change.name}`, t));
        note(`    answered ok at: ${[...t.residualAt].sort((a, b) => parseInt(a) - parseInt(b)).join("; ") || "none"}`);
        for (const k of ["positions", "seen", "residual", "wide", "violations", "nextCallRefused"] as const) total[k] += t[k];
        if (impl === "head") {
          expect(t.violations, change.name).toBe(0);
          expect(t.wide, change.name).toBe(0);
          // Every residual position is refused by the next call.
          expect(t.nextCallRefused, change.name).toBe(t.residual);
        }
      }
      note(line4("TOTAL", total));
      note(`violations: ${violations.length}; wide: ${wide.length}`);
      for (const v of [...violations, ...wide].slice(0, impl === "head" ? 40 : 0)) note(`  ${v}`);
      note();
      if (impl === "head") expect([...violations, ...wide]).toEqual([]);
      if (impl === "base") expect(total.wide, "the base answers ok across changes that land while it is still working").toBeGreaterThan(total.seen);
    }
    note("The unchanged call, by build (A authority read, P block-information read, R restore-record read, g another storage read, d digest, E emit):");
    for (const [k, v] of shapes) note(`  ${k}: ${v}`);
    note();
  }, 1_800_000);
});

/* ================================================================== C */

describe("one change elsewhere at every position", () => {
  it("is never refused, by either build (AC-3)", async () => {
    note("## C. One change elsewhere at every position: never refused (AC-3)");
    note();
    for (const impl of ["base", "head"] as const)
      for (const fn of ["authorizeReference", "resolve"] as const)
        for (const change of ELSEWHERE) {
          let positions = 0;
          let refused = 0;
          let reads = new Set<number>();
          for (const ref of REFS)
            for (const line of LINES)
              for (const which of ["ordinary", "promoted"] as const) {
                const w = worldOf(ref, line);
                const c = w[which];
                const sha = await shaOf(c);
                reset(w);
                const clean = await run(impl, w, fn, c);
                for (let k = 1; k <= clean.log.length; k++) {
                  reset(w);
                  const r = await run(impl, w, fn, c, { at: new Map([[k, () => change.apply(w, c, sha)]]) });
                  positions++;
                  reads.add(r.reads);
                  if (!r.ok) refused++;
                  if (fn === "resolve" && r.ok !== r.messages) refused++;
                }
              }
          note(`${impl.padEnd(4)} ${fn.padEnd(18)} ${change.name.padEnd(74)} positions ${String(positions).padStart(5)}  refused ${refused}  authority reads per call ${[...reads].sort().join(",")}`);
          expect(refused, `${impl} ${fn} ${change.name}`).toBe(0);
        }
    note();
  }, 1_800_000);
});

/* ================================================================== D */

describe("two changes in one call of authorizeReference", () => {
  it("head: bounded at three authority reads, never ok across a blocking change it read, refuses with its own reason only when two confirmations differ (AC-4)", async () => {
    note("## D. Two changes at every pair of positions of authorizeReference (head)");
    note();
    const CHANGING = /is not authorized now: this device’s approvals or block information changed while it was being checked$/;
    for (const second of ["elsewhere", "withdrawal", "damage"] as const) {
      let pairs = 0;
      let ok = 0;
      let changing = 0;
      let refusedOtherwise = 0;
      let violations = 0;
      let maxReads = 0;
      let okAfterBlockingResidual = 0;
      let wide = 0;
      for (const ref of REFS)
        for (const line of LINES) {
          const w = worldOf(ref, line);
          const c = w.ordinary;
          const sha = await shaOf(c);
          reset(w);
          const clean = await run("head", w, "authorizeReference", c);
          const n = clean.log.length;
          for (let i = 1; i <= n; i++)
            for (let j = i + 1; j <= n + 3; j++) {
              reset(w);
              const first = () => ELSEWHERE[0]!.apply(w, c, sha);
              const then = second === "elsewhere" ? () => ELSEWHERE[0]!.apply(w, c, sha) : second === "withdrawal" ? () => BLOCKING[0]!.apply(w, c, sha) : () => BLOCKING[2]!.apply(w, c, sha);
              const r = await run("head", w, "authorizeReference", c, { at: new Map([[i, first], [j, then]]) });
              if (r.threw) throw new Error(`threw at ${i},${j}: ${r.reason}`);
              pairs++;
              maxReads = Math.max(maxReads, r.reads);
              const secondFired = r.fired.includes(j);
              if (r.ok) {
                ok++;
                if (second !== "elsewhere" && secondFired) {
                  if (readAfter(w, r, second === "withdrawal" ? "authority" : "gate", j)) violations++;
                  else if (!nothingAwaitedAfter(r, j)) wide++;
                  else okAfterBlockingResidual++;
                }
              } else if (CHANGING.test(r.reason ?? "")) changing++;
              else refusedOtherwise++;
            }
        }
      note(`first: an approval elsewhere; second: ${second.padEnd(10)} pairs ${String(pairs).padStart(5)}  ok ${String(ok).padStart(5)}  refused "changed while it was being checked" ${String(changing).padStart(4)}  refused by eligibility ${String(refusedOtherwise).padStart(4)}  ok after a blocking change in the residual window ${okAfterBlockingResidual}  wide ${wide}  violations ${violations}  most authority reads in a call ${maxReads}`);
      expect(violations).toBe(0);
      expect(wide).toBe(0);
      expect(maxReads).toBeLessThanOrEqual(3);
      if (second === "elsewhere") expect(refusedOtherwise).toBe(0);
    }
    note();
  }, 1_800_000);
});

/* ================================================================== E */

function normal(v: unknown): string {
  const ids: string[] = [];
  return JSON.stringify(v, (k, x) => {
    if (k === "surfaceId" && typeof x === "string") {
      if (!ids.includes(x)) ids.push(x);
      return `surface-${ids.indexOf(x)}`;
    }
    if (k === "definition" && x && typeof x === "object") return `${(x as Json).id}@${(x as Json).version}`;
    return x;
  });
}

describe("with no change during the call", () => {
  it("head and base answer identically over a matrix of authority and block-information states, and write nothing", async () => {
    note("## E. No change during the call: head against base over a state matrix");
    note();
    const authorityStates: Array<{ name: string; set: (w: World, c: CompositionDefinition, sha: string) => Authority | null }> = [
      { name: "approved", set: () => null },
      { name: "withdrawn", set: (w, c, sha) => (commit(w, withdrawChange(c, sha, "device")), null) },
      { name: "withdrawn, restored here", set: (w, c, sha) => (commit(w, withdrawChange(c, sha, "device")), commit(w, restoreChange(c, sha, structuredClone(w.shared.record.withdrawn), w.line)), null) },
      { name: "withdrawn, restored in the other version", set: (w, c, sha) => (commit(w, withdrawChange(c, sha, "device")), commit(w, restoreChange(c, sha, structuredClone(w.shared.record.withdrawn), other(w.line))), null) },
      { name: "no approval recorded", set: (w) => ((w.shared.record = structuredClone({ version: 2, generation: 0, withdrawn: [], history: [] }) as AuthorityRecord), null) },
      { name: "approved for the other version only", set: (w) => ((w.shared.record = { ...structuredClone(w.approved), approvals: w.approved.approvals!.filter((a) => a.messageVersion !== w.line) }), null) },
      { name: "authority unavailable", set: () => unavailableAuthority("this browser keeps no IndexedDB here") },
      { name: "authority blocked (unreadable evidence)", set: () => blockedAuthority("the earlier authorization record is unreadable") },
    ];
    const gateStates: Array<{ name: string; set: (w: World) => void }> = [
      { name: "readable", set: () => {} },
      ...BLOCKING.filter((c) => c.target === "gate").map((c) => ({ name: c.name, set: (w: World) => c.apply(w, w.ordinary, "") })),
      ...ELSEWHERE.filter((c) => c.target === "gate").map((c) => ({ name: c.name, set: (w: World) => c.apply(w, w.ordinary, "") })),
    ];
    let compared = 0;
    let different = 0;
    let wrote = 0;
    const outcomes = new Map<string, number>();
    const reads: Record<string, Set<number>> = { "base authorizeReference ok": new Set(), "head authorizeReference ok": new Set(), "base resolve ok": new Set(), "head resolve ok": new Set(), "base authorizeReference refused": new Set(), "head authorizeReference refused": new Set(), "base resolve refused": new Set(), "head resolve refused": new Set() };
    const differences: string[] = [];
    for (const ref of REFS)
      for (const line of LINES) {
        const w = worldOf(ref, line);
        const subjects: Array<{ name: string; ref: () => Promise<CompositionReference>; c: CompositionDefinition }> = [
          { name: "ordinary", ref: () => refOf(w.ordinary), c: w.ordinary },
          { name: "promoted", ref: () => refOf(w.promoted), c: w.promoted },
          { name: "draft", ref: () => refOf(w.draft), c: w.draft },
          { name: "a version that is not here", ref: async () => ({ ...(await refOf(w.ordinary)), version: 99 }), c: w.ordinary },
          { name: "an altered definition hash", ref: async () => ({ ...(await refOf(w.ordinary)), definitionSha256: "0".repeat(64) }), c: w.ordinary },
        ];
        for (const a of authorityStates)
          for (const g of gateStates)
            for (const s of subjects)
              for (const call of ["authorizeReference", "resolve", "resolve a state it does not have"] as const) {
                const answers: string[] = [];
                for (const impl of ["base", "head"] as const) {
                  reset(w);
                  const sha = await shaOf(s.c);
                  const replaced = a.set(w, s.c, sha);
                  g.set(w);
                  const ctx = replaced ? { ...w.ctx, authority: replaced } : w.ctx;
                  const before = snapshot(w);
                  const reference = await s.ref();
                  trace = new Trace();
                  trace.on = true;
                  const out: Json = call === "authorizeReference" ? await IMPL[impl].authorizeReference(ctx, reference) : await IMPL[impl].resolve(ctx, reference, { data: okData(s.c), ...(call === "resolve" ? {} : { state: "no-such-state" }) });
                  trace.on = false;
                  if (snapshot(w) !== before || trace.writes) wrote++;
                  answers.push(normal(out));
                  if (!replaced) reads[`${impl} ${call === "authorizeReference" ? call : "resolve"} ${out.ok ? "ok" : "refused"}`]!.add(trace.reads);
                  if (impl === "head") outcomes.set(`${call}: ${out.ok ? "ok" : out.code}`, (outcomes.get(`${call}: ${out.ok ? "ok" : out.code}`) ?? 0) + 1);
                }
                compared++;
                if (answers[0] !== answers[1]) {
                  different++;
                  differences.push(`${ref}@${line} | ${a.name} | ${g.name} | ${s.name} | ${call}\n      base ${answers[0]!.slice(0, 300)}\n      head ${answers[1]!.slice(0, 300)}`);
                }
              }
      }
    note(`states compared: ${compared} (${authorityStates.length} authority states x ${gateStates.length} block-information states x 5 references x 3 calls x 2 design systems x 2 A2UI versions)`);
    note(`answers that differ between base and head: ${different}`);
    for (const d of differences.slice(0, 30)) note(`  ${d}`);
    note(`calls that wrote anything (storage, or the authority): ${wrote}`);
    note(`head's answers: ${[...outcomes.entries()].sort().map(([k, v]) => `${k} ${v}`).join("; ")}`);
    note("authority reads in one call, with the traced authority:");
    for (const [k, v] of Object.entries(reads)) note(`  ${k}: ${[...v].sort().join(", ") || "none"}`);
    note();
    expect(wrote).toBe(0);
    expect(different).toBe(0);
  }, 1_800_000);
});

/* ================================================================== F */

describe("an authority read that throws", () => {
  it("rejects the call at whichever read fails, and returns nothing", async () => {
    note("## F. An authority read that throws, at each read of one call");
    note();
    for (const impl of ["base", "head"] as const)
      for (const fn of ["authorizeReference", "resolve"] as const) {
        const w = worldOf("astryx", "1.0");
        reset(w);
        const clean = await run(impl, w, fn, w.ordinary);
        const out: string[] = [];
        for (let k = 1; k <= clean.reads + 1; k++) {
          reset(w);
          const r = await run(impl, w, fn, w.ordinary, { failRead: [k] });
          out.push(`read ${k}: ${r.threw ? "the call rejects" : r.ok ? "ok" : `refused ${r.code}`}${r.messages ? " WITH messages" : ""}`);
          if (k <= clean.reads) {
            expect(r.threw, `${impl} ${fn} read ${k}`).toBe(true);
            expect(r.messages).toBe(false);
          }
        }
        note(`${impl.padEnd(4)} ${fn.padEnd(18)} reads in an unchanged call ${clean.reads}: ${out.join("; ")}`);
      }
    note();
  });
});

afterAll(() => {
  if (process.env.REVIEW_OUT) writeFileSync(process.env.REVIEW_OUT, notes.join("\n") + "\n");
});
