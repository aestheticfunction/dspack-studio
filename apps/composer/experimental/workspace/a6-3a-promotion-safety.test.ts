/**
 * A6.3a (docs/repositioning/d1-publication/functional/A6.3a.md): promotion-record safety, written to fail first.
 *
 * The owner's decisions A6.3-D6 and D7 (A6-DECISIONS.md, section 11): when a project's record of which compositions
 * were made from a block cannot be read (malformed, incompatible or unavailable), approval and agent use of every
 * composition it governs stop, approved versions included, without changing any approval or withdrawal record; a
 * genuinely absent or valid record behaves as before; and neither promotion writer replaces a record whose state it
 * could not establish.
 *
 * Every case runs the real loader, the real gate (`promotionBlockers`), the real approval (`approveVersion`), the real
 * discovery, authorization and resolution, and the real writers, over a store in memory with the workspace's own
 * envelopes and the faults a browser can give: a key whose read throws, a key whose write throws. Nothing here is the
 * architecture checkpoint's prototype.
 *
 * - N17  the nine states of A6.3-ARCHITECTURE.md section 8.1 against the gate and the real approval, on Astryx and
 *        shadcn/ui, at A2UI 0.9.1 and 1.0.
 * - N19  agents: discovery, reference authorization, resolution and the simulated agent; approved versions suspended,
 *        records intact, recovery, other projects and the Sample unaffected.
 * - F    the freshness boundary: a record that changes after the library loaded, and during an approval.
 * - N18  the writers: promote and discard never replace a record they could not read, keep what another tab stored,
 *        and a failed provenance write leaves no composition that could later be approved without it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { CompositionDefinition, Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it } from "vitest";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { approveProtocolChange, memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, simulatedAgent, type DiscoveryContext } from "./discovery";
import { removeEdit } from "./promotion-panel";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, promotableBlocks, promotionBlockers, SAMPLE_BINDING, type Binding, type LoadedLibrary, type VersionCheck } from "./runtime";
import { NAMESPACE, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "./storage";
import { shaOf, withdrawApproval } from "./withdrawal";
import sidecar from "../compositions/astryx.compositions.json";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;
type Line = "0.9.1" | "1.0";
const LINES: Line[] = ["0.9.1", "1.0"];
const REFS: ReferenceId[] = ["astryx", "shadcn"];

/** What the gate and the approval say when the record cannot be read. Matched loosely: the words are the record's. */
const UNKNOWN = /block information/;

/* ------------------------------------------------------------------ a browser-like store */

/** A base store in memory, listable as localStorage is, with the two faults a browser can give one key. */
function memory(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const throwOnRead = new Set<string>();
  const throwOnWrite = new Set<string>();
  const hooks: { onRead?: (key: string) => void } = {};
  const store = {
    getItem(k: string) {
      hooks.onRead?.(k);
      if (throwOnRead.has(k)) throw new DOMException("simulated", "SecurityError");
      return data.has(k) ? data.get(k)! : null;
    },
    setItem(k: string, v: string) {
      if (throwOnWrite.has(k)) throw new DOMException("simulated", "QuotaExceededError");
      data.set(k, String(v));
    },
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, throwOnRead, throwOnWrite, hooks };
}
type Memory = ReturnType<typeof memory>;
const snapshot = (m: Memory) => JSON.stringify([...m.data.entries()].sort(([a], [b]) => a.localeCompare(b)));

const project = (id: string, referenceId: ReferenceId): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
const scoped = (m: Memory, c: WorkspaceContext) => scopedStore(m.store, c) as KeyValueStore;
const keyOf = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;

function write(kind: RecordKind, value: unknown, store: KeyValueStore) {
  const r = writeRecord(kind, value as never, store);
  if (!r.ok) throw new Error(`${kind}: ${r.reason}`);
}

/* ------------------------------------------------------------------ the fixture project */

/** A shadcn/ui composition whose checks pass, finalized, as an approval on an earlier day left it (A6.1's fixture). */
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
/** The ordinary finalized composition of each design system's project: Hotel results v1 on Astryx (packaged text, a project's own copy). */
const ORDINARY: Record<ReferenceId, Json> = {
  astryx: { ...structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1)), status: "approved" },
  shadcn: SHADCN_FINAL,
};

interface Seeded {
  ref: ReferenceId;
  id: string;
  binding: Binding;
  base: Memory;
  /** The original, valid promotions record, as stored. */
  record: string;
  ordinary: string;
  /** A draft of the ordinary composition: nothing from a block. */
  ordinaryDraft: number;
  /** A draft promoted from records-table: its own check passes, two block items are unresolved. */
  promoted: string;
  /** A composition promoted from guide-steps, resolved and finalized. */
  promotedFinal: string;
}

/**
 * A project as a designer leaves it, written only through the real writers: an ordinary finalized version and a draft
 * of it; a records-table draft whose one example was emptied of actions, so that its own check passes while the block's
 * actions and its check between fields stay unresolved (the architecture's experiment 06); and a guide-steps
 * composition whose computed buttons were removed ("Remove them"), checked and finalized.
 */
async function seed(ref: ReferenceId, id = `a63a-${ref}`, base = memory()): Promise<Seeded> {
  const ctx = project(id, ref);
  const binding = bindingFor(ctx);
  const store = scoped(base, ctx);
  write("versions", { approved: [structuredClone(ORDINARY[ref])], retired: [] }, store);
  let loaded = await loadLibrary(store, { binding });
  const ordinary = ORDINARY[ref].id as string;
  const d = await createDraft(loaded, ordinary, store);
  if (!d.ok) throw new Error(d.reason);
  loaded = d.loaded;
  const blocks = await promotableBlocks(binding);
  const p = await promoteBlockDraft(loaded, blocks.find((b) => b.id === "records-table")!, binding.label, store);
  if (!p.ok) throw new Error(p.reason);
  const e = await editDraft(p.loaded, p.id, 1, (draft) => void ((draft.scenarios[0]!.data as Json).actions = []), store);
  if (!e.ok) throw new Error(e.reason);
  const g = await promoteBlockDraft(e.loaded, blocks.find((b) => b.id === "guide-steps")!, binding.label, store);
  if (!g.ok) throw new Error(g.reason);
  const rm = removeEdit(g.loaded.library.get(g.id, 1)!, "repeat", "actions");
  if (!rm.ok) throw new Error(rm.reason);
  const r = await editDraft(g.loaded, g.id, 1, rm.edit, store);
  if (!r.ok) throw new Error(r.reason);
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  const draft = r.loaded.library.get(g.id, 1)!;
  const a = await approveVersion(r.loaded, governor, g.id, 1, await checkVersion(governor, draft, null), store);
  if (!a.ok) throw new Error(`guide-steps could not be finalized: ${a.reason}`);
  return { ref, id, binding, base, record: base.data.get(keyOf(id, "promotions"))!, ordinary, ordinaryDraft: d.version, promoted: p.id, promotedFinal: g.id };
}

/** A fresh copy of a seeded project: every test starts from the same stored bytes. */
const copy = (s: Seeded): Seeded => ({ ...s, base: memory(s.base.data) });

/** The nine states of A6.3-ARCHITECTURE.md section 8.1, applied to the stored record as other tabs and builds leave it. */
type Expect = "known" | "known-block-missing" | "unknown" | "none";
const STATES: Array<{ name: string; status: string; expect: Expect; apply: (s: Seeded) => void }> = [
  { name: "valid record, block available", status: "ok", expect: "known", apply: () => {} },
  { name: "valid record, block unavailable", status: "ok", expect: "known-block-missing", apply: (s) => edit(s, (e) => void (e.data.promoted.find((p: Json) => p.composition === s.promoted).block = "no-such-block")) },
  { name: "invalid JSON", status: "malformed", expect: "unknown", apply: (s) => s.base.data.set(keyOf(s.id, "promotions"), "{not json") },
  { name: "unknown record fields (as a newer build would write)", status: "malformed", expect: "unknown", apply: (s) => edit(s, (e) => void (e.data.promoted[0].resolvedAt = "2027-01-01")) },
  { name: "truncated record", status: "malformed", expect: "unknown", apply: (s) => s.base.data.set(keyOf(s.id, "promotions"), s.record.slice(0, Math.floor(s.record.length / 2))) },
  { name: "incompatible envelope (version 2)", status: "incompatible", expect: "unknown", apply: (s) => edit(s, (e) => void (e.version = 2)) },
  { name: "storage access unavailable (its read throws)", status: "unavailable", expect: "unknown", apply: (s) => s.base.throwOnRead.add(keyOf(s.id, "promotions")) },
  { name: "genuinely absent record", status: "missing", expect: "none", apply: (s) => s.base.data.delete(keyOf(s.id, "promotions")) },
  { name: "valid record without the composition's entry", status: "ok", expect: "none", apply: (s) => edit(s, (e) => void (e.data.promoted = e.data.promoted.filter((p: Json) => p.composition !== s.promoted))) },
];
function edit(s: Seeded, f: (envelope: Json) => void) {
  const e = JSON.parse(s.base.data.get(keyOf(s.id, "promotions"))!);
  f(e);
  s.base.data.set(keyOf(s.id, "promotions"), JSON.stringify(e));
}

const storeOf = (s: Seeded) => scoped(s.base, project(s.id, s.ref));
const load = (s: Seeded) => loadLibrary(storeOf(s), { binding: s.binding });

/** A person approves one draft through the real path, with a check that passed for exactly that draft (written nowhere). */
async function approve(s: Seeded, loaded: LoadedLibrary, id: string, version: number, line: Line, shared = sharedMemory(), store: KeyValueStore = storeOf(s)) {
  const governor = await governorFor("none", undefined, line, s.binding);
  const draft = loaded.library.get(id, version)!;
  const check = await checkVersion(governor, draft, null);
  expect(check.approval, `${id} v${version}: its own check passes`).not.toBeNull();
  return approveVersion(loaded, governor, id, version, check, store, memoryAuthority(shared));
}

/** The finalized versions a person approved for both A2UI versions in the project's authority. */
async function approvedAuthority(loaded: LoadedLibrary, ids: string[]) {
  const shared = sharedMemory();
  for (const id of ids) {
    const c = loaded.library.get(id, 1)!;
    expect(c.status).toBe("approved");
    for (const line of LINES) {
      const u = await memoryAuthority(shared).update(approveProtocolChange(c, await shaOf(c), line, "device"));
      if (!u.ok) throw new Error(u.reason);
    }
  }
  return shared;
}

/** A Library-like discovery context: one check and host per version at this A2UI version; checks write nothing. */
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
const eligibleOf = async (ctx: DiscoveryContext) => (await discover(ctx)).eligible.map((e) => `${e.reference.composition}@${e.reference.version}`).sort();
const refOf = async (c: CompositionDefinition) => ({ composition: c.id, version: c.version, definitionSha256: await shaOf(c) });

const seeded = {} as Record<ReferenceId, Seeded>;
beforeAll(async () => {
  for (const ref of REFS) seeded[ref] = await seed(ref);
}, 120_000);

/* ================================================================== the browser fixture */

/** The page's acceptance (e2e/composer-a6-3a.spec.ts) starts from these records, as the real writers stored them here. */
const FIXTURE = new URL("../../../../e2e/a6-3a-fixture.json", import.meta.url);
describe("the browser fixture", () => {
  it("is exactly what the real writers store for the seeded projects (A6_3A_WRITE_FIXTURE=1 writes it)", () => {
    const out: Json = {};
    for (const ref of REFS) {
      const s = seeded[ref];
      out[ref] = {
        ids: { ordinary: s.ordinary, ordinaryDraft: s.ordinaryDraft, promoted: s.promoted, promotedFinal: s.promotedFinal },
        records: Object.fromEntries((["versions", "drafts", "promotions"] as const).map((k) => [k, JSON.parse(s.base.data.get(keyOf(s.id, k))!)])),
      };
    }
    if (process.env.A6_3A_WRITE_FIXTURE) writeFileSync(FIXTURE, `${JSON.stringify(out, null, 2)}\n`);
    expect(JSON.parse(readFileSync(FIXTURE, "utf8"))).toEqual(out);
  });
});

/* ================================================================== N17 */

for (const ref of REFS)
  for (const line of LINES)
    describe(`N17 · ${ref} at A2UI ${line}: the nine states against the gate and the real approval`, () => {
      for (const state of STATES)
        it(`${state.name}: ${state.expect === "unknown" ? "every composition is blocked, nothing is written" : state.expect === "none" ? "behaves as never promoted (unchanged)" : "the block's own items block (unchanged)"}`, async () => {
          const s = copy(seeded[ref]);
          state.apply(s);
          expect(readRecord("promotions", storeOf(s)).status, "the stored record reads as this state").toBe(state.status);
          const loaded = await load(s);
          const promotedDraft = loaded.library.get(s.promoted, 1)!;
          const ordinaryDraft = loaded.library.get(s.ordinary, s.ordinaryDraft)!;
          expect(promotedDraft.status).toBe("draft");
          expect(ordinaryDraft.status).toBe("draft");
          // The gate (soft, so that the real approval below is recorded whatever the gate answers).
          const gatePromoted = await promotionBlockers(loaded, promotedDraft);
          const gateOrdinary = await promotionBlockers(loaded, ordinaryDraft);
          if (state.expect === "known") expect.soft(gatePromoted.length).toBe(2);
          if (state.expect === "known-block-missing") expect.soft(gatePromoted).toEqual([expect.stringContaining("is not available")]);
          if (state.expect === "unknown") {
            expect.soft(gatePromoted, "the promoted draft: one blocker, the record's").toEqual([expect.stringMatching(UNKNOWN)]);
            expect.soft(gateOrdinary, "an ordinary draft in the same project: blocked too").toEqual([expect.stringMatching(UNKNOWN)]);
          } else expect.soft(gateOrdinary).toEqual([]);
          if (state.expect === "none") expect.soft(gatePromoted).toEqual([]);

          // The real approval, each from the same stored bytes, with the project's authority.
          for (const [id, version, blocked] of [
            [s.promoted, 1, state.expect !== "none"],
            [s.ordinary, s.ordinaryDraft, state.expect === "unknown"],
          ] as const) {
            const each = copy(seeded[ref]);
            state.apply(each);
            const shared = sharedMemory();
            const before = { stored: snapshot(each.base), authority: JSON.stringify(shared.record) };
            const r = await approve(each, await load(each), id, version, line, shared);
            if (blocked) {
              expect.soft(r.ok ? `APPROVED: ${id} v${version}, stored as ${r.approved.status}` : "refused", `${id} v${version} through the real approval`).toBe("refused");
              if (!r.ok && state.expect === "unknown") expect(r.reason).toMatch(UNKNOWN);
              // Refused before anything is written: versions, drafts, check evidence and the authority are as they were.
              expect(snapshot(each.base), "nothing stored changed").toBe(before.stored);
              expect(JSON.stringify(shared.record), "the authority is unchanged").toBe(before.authority);
            } else {
              expect(r.ok ? r.approved.status : r.reason, `${id} v${version} is approved as before`).toBe("approved");
            }
          }
        });
    });

/* ================================================================== N19 */

for (const ref of REFS)
  for (const line of LINES)
    describe(`N19 · ${ref} at A2UI ${line}: agents, approved versions, records and recovery`, () => {
      it("control: with a valid record both finalized versions a person approved are usable by agents", async () => {
        const s = copy(seeded[ref]);
        const loaded = await load(s);
        const shared = await approvedAuthority(loaded, [s.ordinary, s.promotedFinal]);
        expect(await eligibleOf(await contextFor(loaded, line, s.binding, shared))).toEqual([`${s.ordinary}@1`, `${s.promotedFinal}@1`].sort());
      });

      for (const state of STATES.filter((x) => x.expect === "unknown"))
        it(`${state.name}: nothing in the project is offered to agents, approved versions included; authorization and resolution refuse; every record is intact; normal eligibility returns once it reads`, async () => {
          const s = copy(seeded[ref]);
          const loaded = await load(s);
          const shared = await approvedAuthority(loaded, [s.ordinary, s.promotedFinal]);
          // Withdraw one approval first: a withdrawal is a record too, and must be kept.
          const governor = await governorFor("none", undefined, line, s.binding);
          const final = loaded.library.get(s.promotedFinal, 1)!;
          const host = await hostFor(governor, await checkVersion(governor, final, null));
          const w = await withdrawApproval({ definition: final, host, authority: memoryAuthority(shared), origin: "device" });
          expect(w.ok).toBe(true);
          const before = { stored: snapshot(s.base), authority: JSON.stringify(shared.record) };

          state.apply(s);
          const reloaded = await load(s);
          const ctx = await contextFor(reloaded, line, s.binding, shared);
          const d = await discover(ctx);
          expect(d.eligible, "nothing is offered to agents").toEqual([]);
          const ordinary = d.excluded.find((x) => x.reference.composition === s.ordinary && x.reference.version === 1)!;
          expect(ordinary.status).toBe("approved");
          expect(ordinary.reasons.filter((r) => r.kind === "promotion").map((r) => r.text)).toEqual([expect.stringMatching(UNKNOWN)]);
          const c = reloaded.library.get(s.ordinary, 1)!;
          const auth = await authorizeReference(ctx, await refOf(c));
          expect(auth.ok ? "authorized" : auth.code).toBe("ineligible");
          const data = structuredClone(c.scenarios.find((x) => x.expect === "ok")!.data) as Json;
          const r = await resolve(ctx, await refOf(c), { data });
          expect(r.ok ? "resolved" : r.code).toBe("ineligible");
          const agent = await simulatedAgent(ctx);
          expect(agent.chosen).toBeNull();
          expect(agent.resolution).toBeNull();
          // Suspended, never rewritten: approvals, the withdrawal, versions and drafts are byte for byte as they were.
          expect(JSON.stringify(shared.record), "the authority's approvals and withdrawal are unchanged").toBe(before.authority);
          const others = (stored: string) => (JSON.parse(stored) as Array<[string, string]>).filter(([k]) => k !== keyOf(s.id, "promotions"));
          expect(others(snapshot(s.base)), "every other stored record is unchanged").toEqual(others(before.stored));
          expect(s.base.data.has(`${keyOf(s.id, "promotions")}.preserved`), "nothing was set aside: nothing tried to write").toBe(false);

          // The record reads again: the same discovery context, never reloaded, evaluates by the existing rules.
          s.base.throwOnRead.clear();
          s.base.data.set(keyOf(s.id, "promotions"), s.record);
          expect(await eligibleOf(ctx)).toEqual([`${s.ordinary}@1`]);
          const after = await discover(ctx);
          expect(after.excluded.find((x) => x.reference.composition === s.promotedFinal)!.reasons.map((r) => r.kind), "the withdrawal still applies").toContain("withdrawn");
          expect((await authorizeReference(ctx, await refOf(c))).ok).toBe(true);
        });

      it("other projects and the Sample are unaffected by one project's unreadable record", async () => {
        const base = memory();
        const damaged = await seed(ref, "a63a-damaged", base);
        const other = await seed(ref, "a63a-other", base);
        STATES.find((x) => x.status === "malformed")!.apply(damaged);
        // The other project, on the same device: eligible exactly as before.
        const otherLoaded = await load(other);
        const otherShared = await approvedAuthority(otherLoaded, [other.ordinary, other.promotedFinal]);
        expect(await eligibleOf(await contextFor(otherLoaded, line, other.binding, otherShared))).toEqual([`${other.ordinary}@1`, `${other.promotedFinal}@1`].sort());
        // The Sample (the unscoped keys of the same store): its packaged approval at 0.9.1, as before.
        const sample = await loadLibrary(base.store);
        const sampleCtx = await contextFor(sample, line, SAMPLE_BINDING, sharedMemory());
        expect(await eligibleOf(sampleCtx)).toEqual(line === "0.9.1" ? ["hotel-results@1"] : []);
      });
    });

/* ================================================================== the Sample's own record */

describe("the Sample's own promotions record", () => {
  it("unreadable: versions made on this device are blocked; the packaged versions, which promotion never makes, are unaffected", async () => {
    const m = memory();
    let loaded = await loadLibrary(m.store, { world: "sample" });
    const d = await createDraft(loaded, "hotel-results", m.store);
    if (!d.ok) throw new Error(d.reason);
    loaded = d.loaded;
    m.data.set(`${NAMESPACE}promotions`, "{not json");
    const device = loaded.library.get("hotel-results", d.version)!;
    const packaged = loaded.library.get("hotel-results", 1)!;
    expect(loaded.origin.get(`hotel-results@${d.version}`)).toBe("device");
    expect(loaded.origin.get("hotel-results@1")).toBe("packaged");
    expect(await promotionBlockers(loaded, device)).toEqual([expect.stringMatching(UNKNOWN)]);
    expect(await promotionBlockers(loaded, packaged)).toEqual([]);
    const governor = await governorFor();
    const check = await checkVersion(governor, device, null);
    expect(check.approval).not.toBeNull();
    const r = await approveVersion(loaded, governor, "hotel-results", d.version, check, m.store);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(UNKNOWN);
    // The Sample world's packaged approvals (Hotel results v1 and the versions the Sample adds) are what a readable record gives.
    const unreadable = await eligibleOf(await contextFor(loaded, "0.9.1", SAMPLE_BINDING, sharedMemory()));
    m.data.delete(`${NAMESPACE}promotions`);
    const readable = await eligibleOf(await contextFor(loaded, "0.9.1", SAMPLE_BINDING, sharedMemory()));
    expect(readable).toContain("hotel-results@1");
    expect(unreadable, "the packaged approvals, as before").toEqual(readable);
  });
});

/* ================================================================== F: freshness */

describe("F · the freshness boundary: what a library or discovery view loaded is not authoritative indefinitely", () => {
  for (const ref of REFS)
    for (const state of STATES.filter((x) => x.expect === "unknown"))
      it(`${ref}, ${state.name} after the library loaded: approval, discovery, authorization and resolution read the record again`, async () => {
        const s = copy(seeded[ref]);
        const loaded = await load(s);
        const shared = await approvedAuthority(loaded, [s.ordinary]);
        const ctx = await contextFor(loaded, "0.9.1", s.binding, shared);
        expect(await eligibleOf(ctx), "usable before the record changed").toEqual([`${s.ordinary}@1`]);
        state.apply(s);
        // The stale library: an ordinary draft is not approved.
        const before = snapshot(s.base);
        const r = await approve(s, loaded, s.ordinary, s.ordinaryDraft, "0.9.1");
        expect(r.ok, "approved from a stale library").toBe(false);
        if (!r.ok) expect(r.reason).toMatch(UNKNOWN);
        expect(snapshot(s.base)).toBe(before);
        // The stale discovery context: nothing is offered, and an exact reference is refused.
        expect(await eligibleOf(ctx)).toEqual([]);
        const c = loaded.library.get(s.ordinary, 1)!;
        expect((await authorizeReference(ctx, await refOf(c))).ok).toBe(false);
        const data = structuredClone(c.scenarios.find((x) => x.expect === "ok")!.data) as Json;
        expect((await resolve(ctx, await refOf(c), { data })).ok).toBe(false);
      });

  it("the record changes during an approval, after its gate was evaluated and before the version is written: nothing is approved", async () => {
    for (const ref of REFS) {
      const s = copy(seeded[ref]);
      const loaded = await load(s);
      const versionsKey = keyOf(s.id, "versions");
      let armed = false;
      // Another tab damages the record at the last moment: when this approval reads the versions it is about to write.
      s.base.hooks.onRead = (k) => {
        if (armed && k === versionsKey) {
          armed = false;
          s.base.data.set(keyOf(s.id, "promotions"), "{damaged");
        }
      };
      const governor = await governorFor("none", undefined, "0.9.1", s.binding);
      const draft = loaded.library.get(s.ordinary, s.ordinaryDraft)!;
      const check = await checkVersion(governor, draft, null);
      const shared = sharedMemory();
      armed = true;
      const r = await approveVersion(loaded, governor, s.ordinary, s.ordinaryDraft, check, storeOf(s), memoryAuthority(shared));
      expect(armed, `${ref}: the approval reached its write`).toBe(false);
      expect(r.ok, `${ref}: approved over a record damaged during the approval`).toBe(false);
      if (!r.ok) expect(r.reason).toMatch(UNKNOWN);
      expect(readRecord("versions", storeOf(s)).value.approved.map((c) => `${c.id}@${c.version}`), `${ref}: no version was written`).not.toContain(`${s.ordinary}@${s.ordinaryDraft}`);
      expect(shared.record.approvals ?? [], `${ref}: no approval recorded`).toEqual([]);
    }
  });

  it("control: a library loaded while the record was unreadable is not stuck: once it reads, the existing rules decide", async () => {
    const s = copy(seeded.astryx);
    s.base.throwOnRead.add(keyOf(s.id, "promotions"));
    const loaded = await load(s);
    expect(await promotionBlockers(loaded, loaded.library.get(s.ordinary, s.ordinaryDraft)!)).toEqual([expect.stringMatching(UNKNOWN)]);
    s.base.throwOnRead.clear();
    expect(await promotionBlockers(loaded, loaded.library.get(s.ordinary, s.ordinaryDraft)!)).toEqual([]);
    expect((await promotionBlockers(loaded, loaded.library.get(s.promoted, 1)!)).length, "the promoted draft's own items, from the record as it now reads").toBe(2);
    const r = await approve(s, loaded, s.ordinary, s.ordinaryDraft, "0.9.1");
    expect(r.ok ? r.approved.status : r.reason).toBe("approved");
  });

  it("control: provenance this library knew is not forgotten because another tab's record no longer lists it", async () => {
    const s = copy(seeded.astryx);
    const loaded = await load(s);
    // Another tab discarded the promoted draft: its entry left the record, and its draft left the drafts record.
    const other = await load(s);
    const gone = await discardDraftVersion(other, s.promoted, 1, storeOf(s));
    expect(gone.ok).toBe(true);
    expect(readRecord("promotions", storeOf(s)).value.promoted.map((p) => p.composition)).not.toContain(s.promoted);
    // This tab still shows the draft: approving it is refused for the block's own items, as it was.
    const r = await approve(s, loaded, s.promoted, 1, "0.9.1");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/block's/);
  });
});

/* ================================================================== N18: the writers */

describe("N18 · promote does not replace a record it could not read", () => {
  for (const state of STATES.filter((x) => x.expect === "unknown"))
    it(`${state.name}: the promotion is refused, the record and the drafts are byte for byte as they were, nothing is set aside`, async () => {
      for (const [ref, when] of REFS.flatMap((r) => (["before the library loaded", "after the library loaded"] as const).map((w) => [r, w] as const))) {
        const s = copy(seeded[ref]);
        if (when === "before the library loaded") state.apply(s);
        const loaded = await load(s);
        if (when === "after the library loaded") state.apply(s);
        const before = snapshot(s.base);
        const block = (await promotableBlocks(s.binding)).find((b) => b.id === "auth-form")!;
        const r = await promoteBlockDraft(loaded, block, s.binding.label, storeOf(s));
        expect(r.ok, `${ref}, ${when}: a promotion over a record that could not be read`).toBe(false);
        if (!r.ok) expect(r.reason).toMatch(UNKNOWN);
        expect(snapshot(s.base), `${ref}, ${when}: nothing stored changed`).toBe(before);
        expect(s.base.data.has(`${keyOf(s.id, "promotions")}.preserved`)).toBe(false);
      }
    });

  it("keeps what another tab promoted since this library loaded", async () => {
    for (const ref of REFS) {
      const s = copy(seeded[ref]);
      const mine = await load(s);
      const blocks = await promotableBlocks(s.binding);
      const theirs = await promoteBlockDraft(await load(s), blocks.find((b) => b.id === "auth-form")!, s.binding.label, storeOf(s));
      if (!theirs.ok) throw new Error(theirs.reason);
      // SW-1 (STALE-WRITES.md, section 7; the owner's decision of 1 January 2027): from this library, which missed the other
      // tab's promotion, this went through, and dropped that tab's draft while it kept its entry. Refused now; after a reload
      // it goes through, and every entry is kept.
      const promote = (from: LoadedLibrary) => promoteBlockDraft(from, blocks.find((b) => b.id === "records-table")!, s.binding.label, storeOf(s));
      const before = JSON.stringify([...s.base.data]);
      expect(await promote(mine)).toMatchObject({ ok: false, reason: expect.stringContaining("Reload the page") });
      expect(JSON.stringify([...s.base.data]), "nothing written").toBe(before);
      const r = await promote(await load(s));
      expect(r.ok).toBe(true);
      const listed = readRecord("promotions", storeOf(s)).value.promoted.map((p) => p.composition).sort();
      expect(listed, `${ref}: every entry is kept`).toEqual([s.promoted, s.promotedFinal, theirs.id, r.ok ? r.id : "?"].sort());
    }
  });

  it("control: a genuinely absent record is created, as before", async () => {
    const s = copy(seeded.astryx);
    s.base.data.delete(keyOf(s.id, "promotions"));
    const loaded = await load(s);
    const r = await promoteBlockDraft(loaded, (await promotableBlocks(s.binding)).find((b) => b.id === "auth-form")!, s.binding.label, storeOf(s));
    expect(r.ok).toBe(true);
    expect(readRecord("promotions", storeOf(s)).value.promoted.map((p) => p.composition)).toEqual([r.ok ? r.id : "?"]);
  });
});

describe("N18 · a failed provenance write leaves nothing that could later be approved without it", () => {
  it("the promotion's provenance cannot be written: refused, nothing made, nothing stored", async () => {
    for (const ref of REFS) {
      const s = copy(seeded[ref]);
      const loaded = await load(s);
      s.base.throwOnWrite.add(keyOf(s.id, "promotions"));
      const before = snapshot(s.base);
      const r = await promoteBlockDraft(loaded, (await promotableBlocks(s.binding)).find((b) => b.id === "auth-form")!, s.binding.label, storeOf(s));
      expect(r.ok, `${ref}: reported as made after its provenance write failed`).toBe(false);
      expect(snapshot(s.base)).toBe(before);
    }
  });

  it("no sequence after a failed provenance write approves a block-made draft whose block items are unresolved", async () => {
    const s = copy(seeded.astryx);
    const loaded = await load(s);
    s.base.throwOnWrite.add(keyOf(s.id, "promotions"));
    const p = await promoteBlockDraft(loaded, (await promotableBlocks(s.binding)).find((b) => b.id === "records-table")!, s.binding.label, storeOf(s));
    s.base.throwOnWrite.clear();
    if (p.ok) {
      // What a designer does next: edit the draft (its drafts write succeeds now), reload, approve.
      const e = await editDraft(p.loaded, p.id, 1, (draft) => void ((draft.scenarios[0]!.data as Json).actions = []), storeOf(s));
      if (!e.ok) throw new Error(e.reason);
      const reloaded = await load(s);
      expect(reloaded.library.get(p.id, 1), "the draft was persisted").toBeDefined();
      const r = await approve(s, reloaded, p.id, 1, "0.9.1");
      expect(r.ok, "a block-made draft approved without its provenance").toBe(false);
    } else {
      const drafts = readRecord("drafts", storeOf(s)).value.drafts.map((c) => c.id);
      expect(drafts.filter((id) => id.startsWith("records-table")).sort()).toEqual([s.promoted]);
    }
  });

  it("control: the provenance is written and the drafts write fails: provenance stays, no composition is stored, nothing becomes approvable", async () => {
    const s = copy(seeded.astryx);
    const loaded = await load(s);
    s.base.throwOnWrite.add(keyOf(s.id, "drafts"));
    const r = await promoteBlockDraft(loaded, (await promotableBlocks(s.binding)).find((b) => b.id === "auth-form")!, s.binding.label, storeOf(s));
    s.base.throwOnWrite.clear();
    expect(r.ok && r.warning).toMatch(/kept for this session only/);
    const reloaded = await load(s);
    expect(reloaded.library.entry(r.ok ? r.id : "?")).toBeUndefined();
    expect(readRecord("promotions", storeOf(s)).value.promoted.map((p) => p.composition)).toContain(r.ok ? r.id : "?");
  });
});

describe("N18 · discard does not replace a record it could not read", () => {
  for (const state of STATES.filter((x) => x.expect === "unknown"))
    it(`${state.name} after the library loaded: the draft is discarded, the record is byte for byte as it was, and the result says so`, async () => {
      for (const ref of REFS) {
        const s = copy(seeded[ref]);
        const loaded = await load(s);
        expect(loaded.stored.promotions?.some((p) => p.composition === s.promoted), "the library knew its provenance").toBe(true);
        state.apply(s);
        const record = s.base.data.get(keyOf(s.id, "promotions"));
        const r = await discardDraftVersion(loaded, s.promoted, 1, storeOf(s));
        expect(r.ok).toBe(true);
        expect(s.base.data.get(keyOf(s.id, "promotions")), `${ref}: the record is unchanged`).toBe(record);
        expect(s.base.data.has(`${keyOf(s.id, "promotions")}.preserved`), `${ref}: nothing was set aside`).toBe(false);
        expect(r.ok ? (r.warning ?? "no warning") : r.reason, `${ref}: the result says the record was left`).toMatch(UNKNOWN);
        s.base.throwOnRead.clear();
        expect(readRecord("drafts", storeOf(s)).value.drafts.map((c) => c.id), `${ref}: the draft is discarded`).not.toContain(s.promoted);
      }
    });

  it("keeps what another tab promoted since this library loaded", async () => {
    for (const ref of REFS) {
      const s = copy(seeded[ref]);
      const mine = await load(s);
      const theirs = await promoteBlockDraft(await load(s), (await promotableBlocks(s.binding)).find((b) => b.id === "auth-form")!, s.binding.label, storeOf(s));
      if (!theirs.ok) throw new Error(theirs.reason);
      // SW-1 (section 7), as for the promotion above.
      const before = JSON.stringify([...s.base.data]);
      expect(await discardDraftVersion(mine, s.promoted, 1, storeOf(s))).toMatchObject({ ok: false, reason: expect.stringContaining("Reload the page") });
      expect(JSON.stringify([...s.base.data]), "nothing written").toBe(before);
      const r = await discardDraftVersion(await load(s), s.promoted, 1, storeOf(s));
      expect(r.ok).toBe(true);
      expect(readRecord("promotions", storeOf(s)).value.promoted.map((p) => p.composition).sort(), `${ref}: only the discarded composition's entry left`).toEqual([s.promotedFinal, theirs.id].sort());
    }
  });

  it("a failed promotions write is reported, never ignored", async () => {
    const s = copy(seeded.astryx);
    const loaded = await load(s);
    s.base.throwOnWrite.add(keyOf(s.id, "promotions"));
    const r = await discardDraftVersion(loaded, s.promoted, 1, storeOf(s));
    expect(r.ok).toBe(true);
    expect(s.base.data.get(keyOf(s.id, "promotions"))).toBe(s.record);
    expect(r.ok ? (r.warning ?? "no warning") : r.reason).toMatch(/could not be updated/);
  });
});

/* ================================================================== immediate safety extensions */

describe("N18+ · no partial mutation, and what a session without device storage keeps", () => {
  it("a discard whose draft removal cannot be stored keeps the provenance: after a reload the draft is back, still blocked, and cannot be approved", async () => {
    for (const ref of REFS) {
      const s = copy(seeded[ref]);
      const loaded = await load(s);
      s.base.throwOnWrite.add(keyOf(s.id, "drafts"));
      const r = await discardDraftVersion(loaded, s.promoted, 1, storeOf(s));
      s.base.throwOnWrite.clear();
      expect(r.ok ? (r.warning ?? "no warning") : r.reason, `${ref}: said to be discarded for this session only`).toMatch(/Discarded for this session/);
      expect(s.base.data.get(keyOf(s.id, "promotions")), `${ref}: its provenance was removed while its draft stayed stored`).toBe(s.record);
      const reloaded = await load(s);
      const draft = reloaded.library.get(s.promoted, 1);
      expect(draft, `${ref}: the stored draft is back after a reload`).toBeDefined();
      expect((await promotionBlockers(reloaded, draft!)).length, `${ref}: still blocked by its block's items`).toBeGreaterThan(0);
      expect((await approve(s, reloaded, s.promoted, 1, "0.9.1")).ok, `${ref}: approved without its provenance`).toBe(false);
    }
  });

  it("no device storage at all (null): a promotion is kept for this session as before, and the provenance it holds still blocks approval", async () => {
    for (const ref of REFS) {
      const binding = bindingFor(project(`a63a-none-${ref}`, ref));
      const loaded = await loadLibrary(null, { binding });
      const p = await promoteBlockDraft(loaded, (await promotableBlocks(binding)).find((b) => b.id === "records-table")!, binding.label, null);
      expect(p.ok ? (p.warning ?? "no warning") : p.reason, `${ref}: as before, kept for this session`).toMatch(/kept for this session only/);
      if (!p.ok) continue;
      const blockers = await promotionBlockers(p.loaded, p.loaded.library.get(p.id, 1)!);
      expect(blockers.length, `${ref}: the block's items, from the provenance this session holds`).toBeGreaterThan(0);
      expect(blockers.some((b) => UNKNOWN.test(b)), `${ref}: a session with no storage is not an unreadable record`).toBe(false);
    }
  });
});
