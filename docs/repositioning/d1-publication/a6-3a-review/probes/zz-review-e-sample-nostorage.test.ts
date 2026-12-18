/**
 * A6.3a independent review, probes E and F.
 *
 * E   the packaged-Sample exemption: which versions it covers, and whether a device-origin version, or missing,
 *     incorrect or stale origin metadata, can obtain it; own projects; isolation between projects and the Sample.
 * F   sessions without storage: a genuinely ephemeral workspace; no storage adapter; a persistent workspace whose
 *     storage goes away; a scoped store whose reads throw.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { approveVersion, createDraft, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore } from "./context";
import { discover } from "./discovery";
import { bindingFor, checkVersion, governorFor, loadLibrary, originOf, promotableBlocks, promotionBlockers, promotionState, SAMPLE_BINDING, type LoadedLibrary } from "./runtime";
import { browserStore, readRecord, type KeyValueStore } from "./storage";
import { approve, bytes, discoveryCtx, fixture, fresh, load, observe, pkey, projectCtx, skey, storeOf, tab, UNKNOWN_WORDS, type Fx, type Json, type Tab } from "./zz-review-harness";

const BAD = "<<<not json>>>";
let fxA: Fx;
beforeAll(async () => {
  fxA = await fixture("astryx");
}, 180_000);

/** The Sample as the workspace loads it, with a device draft of a packaged composition, that draft finalized, and a block-made device draft. */
async function sample(t: Tab = tab()) {
  const store = t.store as KeyValueStore;
  const governor = await governorFor("none", undefined, "0.9.1", SAMPLE_BINDING);
  let loaded = await loadLibrary(store, { world: "sample" });
  const packaged = loaded.library.entries.filter((e) => e.approved && originOf(loaded, `${e.id}@${e.approved.version}`) === "packaged");
  // A device version of a packaged composition: a draft of the first packaged composition whose copy passes its check.
  let device: { id: string; version: number } | null = null;
  for (const e of packaged) {
    const d = await createDraft(loaded, e.id, store);
    if (!d.ok) continue;
    const draft = d.loaded.library.get(e.id, d.version)!;
    const check = await checkVersion(governor, draft, null);
    if (!check.approval) continue;
    const a = await approveVersion(d.loaded, governor, e.id, d.version, check, store);
    if (!a.ok) continue;
    loaded = a.loaded;
    device = { id: e.id, version: d.version };
    break;
  }
  if (!device) throw new Error("no packaged composition gave a device version");
  const blocks = await promotableBlocks(SAMPLE_BINDING);
  const p = await promoteBlockDraft(loaded, blocks.find((b) => b.id === "guide-steps")!, SAMPLE_BINDING.label, store);
  if (!p.ok) throw new Error(p.reason);
  const e = await editDraft(p.loaded, p.id, 1, (d) => void ((d.scenarios[0]!.data as Json).actions = []), store);
  if (!e.ok) throw new Error(e.reason);
  return { t, store, loaded: e.loaded, device, promoted: p.id, record: t.data.get(skey("promotions"))! };
}

describe("E · the packaged Sample and origin", () => {
  it("E1 · the Sample's record unreadable: packaged versions are not blocked, every device-origin version is", async () => {
    const s = await sample();
    s.t.data.set(skey("promotions"), BAD);
    const loaded = await loadLibrary(s.store, { world: "sample" });
    const rows: Json = { packagedBlocked: [], deviceUnblocked: [] };
    let packaged = 0;
    let device = 0;
    for (const entry of loaded.library.entries)
      for (const v of entry.versions) {
        const k = `${v.id}@${v.version}`;
        const gate = await promotionBlockers(loaded, v);
        if (originOf(loaded, k) === "packaged") {
          packaged++;
          if (gate.length) rows.packagedBlocked.push(k);
        } else {
          device++;
          if (!(gate.length === 1 && UNKNOWN_WORDS.test(gate[0]!))) rows.deviceUnblocked.push(k);
        }
      }
    const governor = await governorFor("none", undefined, "0.9.1", SAMPLE_BINDING);
    const deviceDraft = await createDraft(loaded, s.device.id, s.store);
    const refusal = await approveVersion(loaded, governor, s.promoted, 1, await checkVersion(governor, loaded.library.get(s.promoted, 1)!, null), s.store);
    observe("E1", "sample", { packaged, device, ...rows, deviceVersionOfPackagedComposition: `${s.device.id}@${s.device.version} origin=${originOf(loaded, `${s.device.id}@${s.device.version}`)}`, blockMadeDraftApproval: refusal.ok ? "APPROVED" : refusal.reason, newDeviceDraftStillPossible: deviceDraft.ok });
    expect(packaged).toBeGreaterThan(0);
    expect(device).toBeGreaterThanOrEqual(2);
    expect(rows.packagedBlocked).toEqual([]);
    expect(rows.deviceUnblocked).toEqual([]);
    expect(refusal.ok).toBe(false);
  });

  it("E2 · agents in the Sample over an unreadable record: exactly the packaged versions a readable record offers", async () => {
    const s = await sample();
    const shared = sharedMemory();
    const readable = await discover(await discoveryCtx(await loadLibrary(s.store, { world: "sample" }), "0.9.1", SAMPLE_BINDING, shared));
    s.t.data.set(skey("promotions"), BAD);
    const loaded = await loadLibrary(s.store, { world: "sample" });
    const unreadable = await discover(await discoveryCtx(loaded, "0.9.1", SAMPLE_BINDING, shared));
    const key = (e: { reference: { composition: string; version: number } }) => `${e.reference.composition}@${e.reference.version}`;
    const offeredReadable = readable.eligible.map(key).sort();
    const offered = unreadable.eligible.map(key).sort();
    observe("E2", "sample", { offeredReadable, offeredUnreadable: offered, allPackaged: offered.every((k) => originOf(loaded, k) === "packaged") });
    expect(offered.every((k) => originOf(loaded, k) === "packaged")).toBe(true);
    expect(offered).toEqual(offeredReadable.filter((k) => originOf(loaded, k) === "packaged"));
  });

  it("E3 · a promotion never takes a packaged composition's id, even for a block that carries one", async () => {
    const t = tab();
    const loaded = await loadLibrary(t.store as KeyValueStore, { world: "sample" });
    const packagedId = loaded.library.entries.find((e) => originOf(loaded, `${e.id}@${e.versions[0]!.version}`) === "packaged")!.id;
    const blocks = await promotableBlocks(SAMPLE_BINDING);
    const forged = { ...blocks.find((b) => b.id === "guide-steps")!, id: packagedId };
    const p = await promoteBlockDraft(loaded, forged as never, SAMPLE_BINDING.label, t.store as KeyValueStore);
    const o = p.ok ? { made: p.id, sameAsPackaged: p.id === packagedId, origin: originOf(p.loaded, `${p.id}@1`), recorded: readRecord("promotions", t.store as KeyValueStore).value.promoted.map((x) => x.composition) } : { refused: p.reason };
    observe("E3", "sample", { packagedId, ...o });
    if (p.ok) {
      expect(p.id).not.toBe(packagedId);
      expect(originOf(p.loaded, `${p.id}@1`)).toBe("device");
    }
  });

  it("E4 · origin metadata in the Sample: a device version whose origin entry is missing, wrong or stale", async () => {
    const s = await sample();
    s.t.data.set(skey("promotions"), BAD);
    const loaded = await loadLibrary(s.store, { world: "sample" });
    const k = `${s.device.id}@${s.device.version}`;
    const v = loaded.library.get(s.device.id, s.device.version)!;
    const asLoaded = (await promotionBlockers(loaded, v)).length;
    const missing = new Map(loaded.origin);
    missing.delete(k);
    const wrong = new Map(loaded.origin).set(k, "packaged");
    const withMissing = (await promotionBlockers({ ...loaded, origin: missing }, v)).length;
    const withWrong = (await promotionBlockers({ ...loaded, origin: wrong }, v)).length;
    // Which real writers leave a device version without its origin entry? Every authoring writer, checked directly.
    const t2 = tab();
    const st = t2.store as KeyValueStore;
    const governor = await governorFor("none", undefined, "0.9.1", SAMPLE_BINDING);
    let lib = await loadLibrary(st, { world: "sample" });
    const produced: Json = {};
    const d = await createDraft(lib, s.device.id, st);
    if (d.ok) {
      lib = d.loaded;
      produced.createDraft = originOf(lib, `${s.device.id}@${d.version}`);
      const e = await editDraft(lib, s.device.id, d.version, (x) => void (x.summary = "edited"), st);
      if (e.ok) {
        lib = e.loaded;
        produced.editDraft = originOf(lib, `${s.device.id}@${d.version}`);
        const a = await approveVersion(lib, governor, s.device.id, d.version, await checkVersion(governor, lib.library.get(s.device.id, d.version)!, null), st);
        if (a.ok) {
          produced.approveVersion = originOf(a.loaded, `${s.device.id}@${d.version}`);
          produced.afterReload = originOf(await loadLibrary(st, { world: "sample" }), `${s.device.id}@${d.version}`);
        } else produced.approveVersion = `refused: ${a.reason}`;
      }
    }
    observe("E4", "sample", { asLoaded, originEntryMissing: withMissing, originEntryWrong: withWrong, originAfterEachRealWriter: produced });
    expect(asLoaded).toBe(1);
    for (const o of Object.values(produced)) expect(o).toBe("device");
  });

  it("E5 · an own project is this device's whatever its origin map says", async () => {
    const f = fresh(fxA);
    f.t.data.set(pkey(f.id, "promotions"), BAD);
    const loaded = await load(f);
    const forged = new Map<string, "packaged" | "device">();
    for (const e of loaded.library.entries) for (const v of e.versions) forged.set(`${v.id}@${v.version}`, "packaged");
    const out: Json = {};
    for (const [name, lib] of [["origin all packaged", { ...loaded, origin: forged }], ["origin empty", { ...loaded, origin: new Map() }]] as Array<[string, LoadedLibrary]>) {
      let blocked = 0;
      let total = 0;
      for (const e of lib.library.entries)
        for (const v of e.versions) {
          total++;
          if ((await promotionBlockers(lib, v)).length === 1) blocked++;
        }
      out[name] = `${blocked}/${total} blocked`;
      expect(blocked).toBe(total);
    }
    observe("E5", "astryx project", out);
  });

  it("E6 · isolation: one project's unreadable record leaves another project and the Sample as they were", async () => {
    const t = tab();
    const a = await fixture("astryx", "rv-iso-a", t);
    const b = await fixture("shadcn", "rv-iso-b", t);
    const s = await sample(t);
    const snapshot = async () => {
      const out: Json = {};
      for (const f of [a, b]) {
        const lib = await loadLibrary(storeOf({ ...f, t }), { binding: f.binding });
        out[f.id] = { state: promotionState(lib).known, guide: (await promotionBlockers(lib, lib.library.get(f.guide, 1)!)).length, plain: (await promotionBlockers(lib, lib.library.get(f.plain, 2)!)).length };
      }
      const lib = await loadLibrary(s.store, { world: "sample" });
      out.sample = { state: promotionState(lib).known, device: (await promotionBlockers(lib, lib.library.get(s.device.id, s.device.version)!)).length, promoted: (await promotionBlockers(lib, lib.library.get(s.promoted, 1)!)).length };
      return out;
    };
    const before = await snapshot();
    t.data.set(pkey(a.id, "promotions"), BAD);
    const projectA = await snapshot();
    t.data.set(pkey(a.id, "promotions"), a.record);
    t.data.set(skey("promotions"), BAD);
    const sampleOnly = await snapshot();
    observe("E6", "isolation", { before, projectAUnreadable: projectA, sampleUnreadable: sampleOnly });
    expect(projectA[b.id]).toEqual(before[b.id]);
    expect(projectA.sample).toEqual(before.sample);
    expect(projectA[a.id].state).toBe(false);
    expect(sampleOnly[a.id]).toEqual(before[a.id]);
    expect(sampleOnly[b.id]).toEqual(before[b.id]);
    expect(sampleOnly.sample.state).toBe(false);
  });

  it("E7 · the local runner's adoptStored (local-only build): a version adopted from the authority has no origin entry", async () => {
    let adoptStored: typeof import("./connected").adoptStored;
    try {
      ({ adoptStored } = await import("./connected"));
    } catch (e) {
      observe("E7", "adoptStored", { skipped: `the connected module does not load here: ${String(e).slice(0, 120)}` });
      return;
    }
    const s = await sample();
    // The authority holds a version this device does not: the same device-made definition, as a later number.
    const base = s.loaded.library.get(s.device.id, s.device.version)!;
    const adopted = { ...structuredClone(base), version: base.version + 5 } as Json;
    const r = await adoptStored(await loadLibrary(s.store, { world: "sample" }), [{ composition: adopted.id, version: adopted.version, definition: adopted }]);
    const k = `${adopted.id}@${adopted.version}`;
    s.t.data.set(skey("promotions"), BAD);
    const lib = { ...r.loaded } as LoadedLibrary;
    const v = lib.library.get(adopted.id, adopted.version);
    const gate = v ? await promotionBlockers(lib, v) : null;
    observe("E7", "adoptStored", { added: r.added, originEntry: lib.origin.get(k) ?? null, originOf: originOf(lib, k), gateOverUnreadableRecord: gate?.length ?? null });
    expect(r.added).toContain(k);
  });
});

describe("F · sessions without storage", () => {
  const blockOf = async (id: string) => (await promotableBlocks(bindingFor(projectCtx("x", "astryx")))).find((b) => b.id === id)!;

  it("F1 · a genuinely ephemeral workspace (no store at all): provenance held for the session gates the session's own draft", async () => {
    const binding = bindingFor(projectCtx("rv-none", "astryx"));
    const loaded = await loadLibrary(null, { binding });
    const p = await promoteBlockDraft(loaded, await blockOf("guide-steps"), binding.label, null);
    if (!p.ok) throw new Error(p.reason);
    const e = await editDraft(p.loaded, p.id, 1, (d) => void ((d.scenarios[0]!.data as Json).actions = []), null);
    if (!e.ok) throw new Error(e.reason);
    const governor = await governorFor("none", undefined, "0.9.1", binding);
    const draft = e.loaded.library.get(p.id, 1)!;
    const a = await approveVersion(e.loaded, governor, p.id, 1, await checkVersion(governor, draft, null), null);
    const state = promotionState(e.loaded);
    observe("F1", "ephemeral", { source: String(loaded.source), stateKnown: state.known, held: state.known ? state.promotions.map((x) => x.composition) : null, promote: `ok warning=${p.warning ?? ""}`, gate: (await promotionBlockers(e.loaded, draft)).length, approval: a.ok ? "APPROVED" : a.reason });
    expect(loaded.source).toBeNull();
    expect(state.known).toBe(true);
    expect((await promotionBlockers(e.loaded, draft)).length).toBeGreaterThan(0);
    expect(a.ok).toBe(false);
  });

  it("F2 · the browser gives no storage adapter (window.localStorage throws, or is absent): browserStore() is null", () => {
    const g = globalThis as Json;
    const had = "window" in g;
    const prior = g.window;
    const out: Json = {};
    try {
      g.window = Object.defineProperty({}, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } });
      out.throws = browserStore();
      g.window = {};
      out.absent = browserStore();
      const real = tab().store;
      g.window = { localStorage: real };
      out.present = browserStore() === real;
      out.scopedOverNull = scopedStore(null, projectCtx("p", "astryx"));
    } finally {
      if (had) g.window = prior;
      else delete g.window;
    }
    observe("F2", "browserStore", { throws: String(out.throws), absent: String(out.absent), present: out.present, scopedOverNull: String(out.scopedOverNull) });
    expect(out.throws).toBeNull();
    expect(out.absent).toBeNull();
    expect(out.present).toBe(true);
    expect(out.scopedOverNull).toBeNull();
  });

  it("F3 · a persistent workspace whose record reads start to throw (scoped store): unknown, blocked", async () => {
    const f = fresh(fxA);
    const loaded = await load(f);
    const before = [(await promotionBlockers(loaded, loaded.library.get(f.plain, 2)!)).length, promotionState(loaded).known];
    f.t.failRead.add(pkey(f.id, "promotions"));
    const state = promotionState(loaded);
    const a = await approve(f, loaded, f.plain, 2, "0.9.1");
    observe("F3", "reads throw", { before, after: state, approval: a.result.ok ? "APPROVED" : a.result.reason });
    expect(state.known).toBe(false);
    expect(a.result.ok).toBe(false);
  });

  it("F4 · a persistent workspace loaded while its record was UNREADABLE, then the storage adapter goes away (the page passes null)", async () => {
    const f = fresh(fxA);
    f.t.data.set(pkey(f.id, "promotions"), BAD);
    const loaded = await load(f);
    const guide = loaded.library.get(f.guide, 1)!;
    const before = bytes(f.t);
    const byDefault = promotionState(loaded);
    const withNull = promotionState(loaded, null);
    const gateWithNull = await promotionBlockers(loaded, guide, null);
    const governor = await governorFor("none", undefined, "0.9.1", f.binding);
    const a = await approveVersion(loaded, governor, f.guide, 1, await checkVersion(governor, guide, null), null, memoryAuthority(sharedMemory()));
    observe("F4", "adapter gone after an unreadable load", { stateFromItsOwnStore: byDefault.known ? "known" : `unknown (${byDefault.status})`, stateWithExplicitNull: withNull.known ? `known, ${withNull.promotions.length} held` : "unknown", gateWithExplicitNull: gateWithNull.length, approvalOfBlockMadeDraft: a.ok ? "APPROVED" : `refused: ${a.reason}`, storedUnchanged: bytes(f.t) === before });
    // The gate is told "known, nothing held"; what stops the approval is that nothing can be written.
    expect(a.ok).toBe(false);
    expect(bytes(f.t)).toBe(before);
  });

  it("F5 · the storage adapter is missing for one promote and back for the next edit (a persistent workspace)", async () => {
    const f = fresh(fxA);
    const loaded = await load(f);
    const before = { entries: readRecord("promotions", storeOf(f)).value.promoted.map((p) => p.composition).sort() };
    // deviceStore() is evaluated per action (library.tsx): for this one it gave null.
    const p = await promoteBlockDraft(loaded, await blockOf("auth-form"), f.binding.label, null);
    const o: Json = { promoteWithNoAdapter: p.ok ? `OK id=${p.id} warning=${p.warning ?? ""}` : `refused: ${p.reason}` };
    if (p.ok) {
      const inSession = (await promotionBlockers(p.loaded, p.loaded.library.get(p.id, 1)!)).length;
      // The adapter is back: the designer's next edit stores the draft.
      const e = await editDraft(p.loaded, p.id, 1, (d) => void (d.summary = "edited once storage was back"), storeOf(f));
      const reloaded = await load(fresh(f));
      const back = reloaded.library.get(p.id, 1);
      o.inSessionGate = inSession;
      o.edit = e.ok ? `stored${e.warning ? ` warning=${e.warning}` : ""}` : e.reason;
      o.afterReload = back ? { draftStored: true, entryStored: readRecord("promotions", storeOf(f)).value.promoted.some((x) => x.composition === p.id), gate: (await promotionBlockers(reloaded, back)).length } : { draftStored: false };
    }
    o.entriesBefore = before.entries;
    observe("F5", "adapter flaps", o);
    // Recorded and classified in REVIEW.md.
    expect(typeof p.ok).toBe("boolean");
  });
});
