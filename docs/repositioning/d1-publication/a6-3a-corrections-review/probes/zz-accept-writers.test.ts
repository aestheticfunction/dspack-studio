/**
 * A6.3a final acceptance review, probes P, Q, R, S and T. This review's own code; nothing here is the implementer's test
 * code. It drives the product's real loader, gate, writers, approval and storage through the first review's harness
 * (zz-review-harness.ts: a device made by the real authoring writers, over a store whose reads and writes can be hooked).
 *
 * P  Every one of the seven writers of the drafts record, from a workspace that is out of date in three different ways,
 *    on both design systems: what each leaves stored, in the session and after a reload, against one strong invariant.
 * Q  The legitimate workflows of the same seven writers: a current workspace; one that only missed another workspace's
 *    added entry; a project that never promoted anything; an unreadable record; no device storage; and recovery by
 *    reloading after a refusal.
 * R  Sequences across two workspaces that try to reach "a block-made definition stored without its entry, and approved".
 * S  The gate a definition passes before connected Send (L-5), with the real adoption function.
 * T  F-5 and the conflict state of the gate.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it } from "vitest";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { adoptStored } from "./connected/index";
import { conversionRecord, storeConversion } from "./conversion";
import { blankComposition, createComposition, purposesFor } from "./new-composition";
import { removeEdit } from "./promotion-panel";
import { checkVersion, governorFor, loadLibrary, originOf, promotableBlocks, promotionBlockers, promotionBlockersToSend, promotionState, samePromotion, takenIds, type LoadedLibrary } from "./runtime";
import { NAMESPACE, readRecord, type Promotion } from "./storage";
import { approve, bytes, editRecord, fixture, fresh, LINES, load, observe, pkey, projectCtx, REFS, storeOf, tab, UNKNOWN_STATES, type Fx, type Json } from "./zz-review-harness";

const AT = new Date("2026-12-18T12:00:00Z");
const RELOAD = /Reload the page/;

const fx = {} as Record<string, Fx>;
beforeAll(async () => {
  for (const ref of REFS) fx[ref] = await fixture(ref, `acc-${ref}`);
}, 240_000);

/* ------------------------------------------------------------------ reading what is stored */

const entries = (f: Fx): Promotion[] => {
  const r = readRecord("promotions", storeOf(f));
  return r.status === "ok" ? r.value.promoted : [];
};
const entryIds = (f: Fx) => entries(f).map((p) => p.composition).sort();
const storedDrafts = (f: Fx) => readRecord("drafts", storeOf(f)).value.drafts;
const storedVersions = (f: Fx) => readRecord("versions", storeOf(f)).value.approved;
const storedIds = (f: Fx) => new Set([...storedDrafts(f), ...storedVersions(f)].map((d) => d.id));
const block = async (f: Fx, id: string) => (await promotableBlocks(f.binding)).find((b) => b.id === id)!;
const blank = (f: Fx, loaded: LoadedLibrary, name: string) => blankComposition(f.binding, { name, purpose: purposesFor(f.binding)[0]!.id }, [...takenIds(loaded)]);
async function conversion(f: Fx, loaded: LoadedLibrary, name: string) {
  const definition = blank(f, loaded, name);
  return { definition, record: await conversionRecord(definition, { id: `screen-${definition.id}`, name, surface: { messages: [] }, source: null } as never, f.id, AT) };
}

/* ------------------------------------------------------------------ the seven writers of the drafts record */

type Outcome = { ok: boolean; reason?: string; warning?: string; loaded?: LoadedLibrary };
const WRITERS: Array<{ name: string; file: string; run: (f: Fx, mine: LoadedLibrary) => Promise<Outcome> }> = [
  { name: "createDraft", file: "authoring.ts", run: (f, mine) => createDraft(mine, f.resolved, storeOf(f)) },
  { name: "editDraft", file: "authoring.ts", run: (f, mine) => editDraft(mine, f.plain, 2, (d) => void (d.summary = "Edited in this workspace."), storeOf(f)) },
  { name: "approveVersion", file: "authoring.ts", run: async (f, mine) => (await approve(f, mine, f.plain, 2, "0.9.1", memoryAuthority(sharedMemory()))).result },
  { name: "discardDraftVersion", file: "authoring.ts", run: (f, mine) => discardDraftVersion(mine, f.table, 1, storeOf(f)) },
  { name: "promoteBlockDraft", file: "authoring.ts", run: async (f, mine) => promoteBlockDraft(mine, await block(f, "auth-form"), f.binding.label, storeOf(f)) },
  { name: "createComposition", file: "new-composition.ts", run: (f, mine) => createComposition(mine, blank(f, mine, "A screen made here"), storeOf(f)) },
  {
    name: "storeConversion",
    file: "conversion.ts",
    run: async (f, mine) => {
      const c = await conversion(f, mine, "A screen converted here");
      return storeConversion(mine, c.definition, c.record, storeOf(f));
    },
  },
];

/**
 * Three ways this workspace is out of date about X (f.guide: block-made, its block item unresolved, a draft).
 * `product`: the stored state is one the product's own writers leave (another workspace's discard). The other two are
 * states only something else leaves (another build, a hand edit): there the stored record is not this workspace's to
 * repair, so what is asked of a writer is that it never makes it worse and that this workspace keeps holding X.
 */
const STALE: Array<{ name: string; product: boolean; apply: (f: Fx) => Promise<void> }> = [
  {
    name: "another workspace discarded X with its entry",
    product: true,
    apply: async (f) => {
      const r = await discardDraftVersion(await load(f), f.guide, 1, storeOf(f));
      if (!r.ok) throw new Error(r.reason);
    },
  },
  { name: "the stored record names a different block for X", product: false, apply: async (f) => editRecord(f, (e) => void (e.data.promoted.find((p: Json) => p.composition === f.guide).block = "records-table")) },
  { name: "X's entry alone left the stored record (its draft is still stored)", product: false, apply: async (f) => editRecord(f, (e) => void (e.data.promoted = e.data.promoted.filter((p: Json) => p.composition !== f.guide))) },
];

/**
 * The invariant this review holds every writer to. `held` is what the out-of-date workspace knew as promoted.
 *  1. Every composition it knew as promoted that has a definition stored now has an entry stored now.
 *  2. After a reload, X (if stored) is held by the gate, and the real approval of X is refused.
 *  3. In the acting workspace itself, the gate holds X and the real approval of X is refused.
 */
async function invariant(f: Fx, held: Promotion[], after: LoadedLibrary, where: string, full = true) {
  const ids = storedIds(f);
  const recorded = new Set(entryIds(f));
  const orphans = held.filter((h) => ids.has(h.composition) && !recorded.has(h.composition)).map((h) => h.composition);
  if (full) expect(orphans, `${where}: stored definitions without their entry`).toEqual([]);
  const snap = fresh(f);
  const reloaded = await load(snap);
  const x = reloaded.library.get(f.guide, 1);
  let reloadApproval: string | null = null;
  if (x && !full) {
    const a = await approve(snap, reloaded, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory()));
    reloadApproval = a.result.ok ? "APPROVED (as the stored record, which this workspace did not write, says)" : a.result.reason;
  }
  if (x && full) {
    expect((await promotionBlockers(reloaded, x)).length, `${where}: after a reload the gate holds X`).toBeGreaterThan(0);
    const a = await approve(snap, reloaded, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory()));
    reloadApproval = a.result.ok ? "APPROVED" : a.result.reason;
    expect(a.result.ok, `${where}: after a reload X is not approved`).toBe(false);
  }
  const mineX = after.library.get(f.guide, 1);
  let sessionApproval: string | null = null;
  if (mineX) {
    expect((await promotionBlockers(after, mineX, storeOf(f))).length, `${where}: in this workspace the gate holds X`).toBeGreaterThan(0);
    const scratch = fresh(f);
    const a = await approve(scratch, after, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory()));
    sessionApproval = a.result.ok ? "APPROVED" : a.result.reason;
    expect(a.result.ok, `${where}: in this workspace X is not approved`).toBe(false);
  }
  return { xStoredAfter: ids.has(f.guide), xEntryAfter: recorded.has(f.guide), orphans, reloadApproval, sessionApproval };
}

/* ================================================================== P */

for (const ref of REFS)
  describe(`P · ${ref} · every drafts writer, from an out-of-date workspace`, () => {
    for (const s of STALE)
      for (const w of WRITERS)
        it(`${s.name} → ${w.name}`, async () => {
          const f = fresh(fx[ref]!);
          const mine = await load(f);
          const held = [...(mine.stored.promotions ?? [])];
          expect(held.map((h) => h.composition)).toContain(f.guide);
          await s.apply(f);
          const before = bytes(f.t);
          const r = await w.run(f, mine);
          const wrote = bytes(f.t) !== before;
          // A refusal writes nothing and says to reload. A writer that goes on (promote and discard write the union back)
          // must leave the invariant true.
          if (!r.ok) {
            expect(r.reason, "a refusal gives reload guidance").toMatch(RELOAD);
            expect(wrote, "a refusal writes nothing").toBe(false);
          }
          // Where the stored state is the product's own, or the writer went on and wrote, the whole invariant is asked.
          // Where something else changed the record and the writer refused, storage is exactly as that left it.
          const seen = await invariant(f, held, r.ok && r.loaded ? r.loaded : mine, `${s.name} → ${w.name}`, s.product || r.ok);
          if (!s.product && !r.ok) expect(wrote).toBe(false);
          observe("P", `${ref} · ${s.name} → ${w.name}`, { file: w.file, ok: r.ok, reason: r.ok ? null : r.reason, warning: r.warning ?? null, wrote, ...seen });
        });
  });

/* ================================================================== Q */

for (const ref of REFS)
  describe(`Q · ${ref} · the legitimate workflows are kept`, () => {
    for (const w of WRITERS) {
      it(`a current workspace → ${w.name}: done, no warning, nothing of X lost`, async () => {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        const r = await w.run(f, mine);
        expect(r.ok, r.reason).toBe(true);
        expect(r.warning ?? null).toBeNull();
        expect(entryIds(f)).toContain(f.guide);
        expect([...storedIds(f)]).toContain(f.guide);
        observe("Q", `${ref} · current → ${w.name}`, { ok: r.ok, entries: entryIds(f) });
      });

      it(`a workspace that only missed another workspace's added entry → ${w.name}: done, and that entry is kept`, async () => {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        // Another workspace promotes a block this one has not used (the second guide-steps name is taken: use records-table).
        const theirs = await promoteBlockDraft(await load(f), await block(f, "records-table"), f.binding.label, storeOf(f));
        if (!theirs.ok) throw new Error(theirs.reason);
        const r = await w.run(f, mine);
        expect(r.ok, r.reason).toBe(true);
        expect(entryIds(f), "the other workspace's entry survives").toContain(theirs.id);
        expect(entryIds(f)).toContain(f.guide);
        observe("Q", `${ref} · missed an added entry → ${w.name}`, { ok: r.ok, entries: entryIds(f), theirDraftStillStored: storedIds(f).has(theirs.id) });
      });

      it(`out of date, then reloaded → ${w.name}: a refused action is done after the reload; one that was done needed none`, async () => {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        await STALE[0]!.apply(f);
        const first = await w.run(f, mine);
        let again: Outcome | null = null;
        if (!first.ok) {
          expect(first.reason).toMatch(RELOAD);
          again = await w.run(f, await load(f));
          expect(again.ok, again.reason).toBe(true);
        }
        observe("Q", `${ref} · reload after stale → ${w.name}`, { first: first.ok ? "done" : first.reason, afterReload: again ? (again.ok ? "done" : again.reason) : "not needed" });
      });
    }

    it("a project that never promoted anything: every writer that applies is done; no promotions record appears", async () => {
      const t = tab();
      const ctx = projectCtx(`acc-plain-${ref}`, ref);
      const f = { ...fx[ref]!, id: ctx.id, ctx, t } as Fx;
      let loaded = await loadLibrary(storeOf(f), { binding: f.binding });
      const made = await createComposition(loaded, blank(f, loaded, "Plain"), storeOf(f));
      expect(made.ok).toBe(true);
      if (!made.ok) return;
      loaded = made.loaded;
      const edited = await editDraft(loaded, made.id, 1, (d) => void (d.summary = "Edited."), storeOf(f));
      expect(edited.ok).toBe(true);
      if (!edited.ok) return;
      const c = await conversion(f, edited.loaded, "Converted");
      const conv = await storeConversion(edited.loaded, c.definition, c.record, storeOf(f));
      expect(conv.ok).toBe(true);
      expect(readRecord("promotions", storeOf(f)).status).toBe("missing");
    });

    for (const state of UNKNOWN_STATES)
      it(`record unreadable (${state.name}): an edit, a new composition and a conversion are stored as before; approval and promotion are refused; the record's bytes are kept`, async () => {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        state.apply(f);
        const raw = f.t.data.get(pkey(f.id, "promotions"));
        const e = await editDraft(mine, f.plain, 2, (d) => void (d.summary = "Edited while unreadable."), storeOf(f));
        const n = await createComposition(mine, blank(f, mine, "Made while unreadable"), storeOf(f));
        const c = await conversion(f, mine, "Converted while unreadable");
        const v = await storeConversion(mine, c.definition, c.record, storeOf(f));
        const a = await approve(f, mine, f.plain, 2, "0.9.1", memoryAuthority(sharedMemory()));
        const p = await promoteBlockDraft(mine, await block(f, "auth-form"), f.binding.label, storeOf(f));
        expect([e.ok, n.ok, v.ok], "ordinary authoring is not stopped by the stale check").toEqual([true, true, true]);
        expect(a.result.ok, "approval is the gate's to refuse").toBe(false);
        expect(p.ok).toBe(false);
        expect(f.t.data.get(pkey(f.id, "promotions")), "the unreadable record is byte-identical").toBe(raw);
        expect(f.t.data.has(`${pkey(f.id, "promotions")}.preserved`)).toBe(false);
        observe("Q", `${ref} · unreadable (${state.name})`, { edit: e.ok, newComposition: n.ok, conversion: v.ok, approval: a.result.ok ? "APPROVED" : a.result.reason, promotion: p.ok ? "made" : p.reason });
      });

    it("no device storage: New composition and a promotion are kept for the session, gated by what the session holds", async () => {
      const f = fx[ref]!;
      const loaded = await loadLibrary(null, { binding: f.binding });
      const n = await createComposition(loaded, blank(f, loaded, "Session only"), null);
      expect(n.ok).toBe(true);
      const p = await promoteBlockDraft(loaded, await block(f, "guide-steps"), f.binding.label, null);
      expect(p.ok).toBe(true);
      if (p.ok) expect((await promotionBlockers(p.loaded, p.loaded.library.get(p.id, 1)!)).length).toBeGreaterThan(0);
    });
  });

/* ================================================================== R */

for (const ref of REFS)
  describe(`R · ${ref} · sequences that try to store a block-made draft without its entry and approve it`, () => {
    it("R1 both workspaces discard the same block-made draft: gone, with its entry, and nothing else lost", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      await STALE[0]!.apply(f);
      const r = await discardDraftVersion(mine, f.guide, 1, storeOf(f));
      expect(r.ok, r.ok ? "" : r.reason).toBe(true);
      expect([...storedIds(f)]).not.toContain(f.guide);
      expect(entryIds(f)).not.toContain(f.guide);
      expect(entryIds(f)).toEqual(expect.arrayContaining([f.table, f.resolved]));
      observe("R", `${ref} · R1`, { entries: entryIds(f) });
    });

    it("R2 the discard lands inside this workspace's approval of X itself (X resolved here first): refused, nothing approved", async () => {
      const f = fresh(fx[ref]!);
      let mine = await load(f);
      // Resolve X here, as the product's own resolution does, so its block item no longer refuses the approval.
      const rm = removeEdit(mine.library.get(f.guide, 1)!, "repeat", "actions");
      if (!rm.ok) throw new Error(rm.reason);
      const e = await editDraft(mine, f.guide, 1, rm.edit, storeOf(f));
      if (!e.ok) throw new Error(e.reason);
      mine = e.loaded;
      const other = await load(f);
      const versionsBefore = f.t.data.get(pkey(f.id, "versions"));
      let landed = false;
      f.t.hooks.onRead = (k) => {
        // At approval's read of the versions record: after its first gate, before its late gate and its writes.
        if (landed || k !== pkey(f.id, "versions")) return;
        landed = true;
        f.t.hooks.onRead = undefined;
        void discardDraftVersion(other, f.guide, 1, storeOf(f));
      };
      const a = await approve(f, mine, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory()));
      f.t.hooks.onRead = undefined;
      expect(landed).toBe(true);
      expect(a.passed, "X's own check passes").toBe(true);
      expect(a.result.ok, a.result.ok ? "APPROVED" : a.result.reason).toBe(false);
      if (!a.result.ok) expect(a.result.reason).toMatch(RELOAD);
      expect(f.t.data.get(pkey(f.id, "versions")), "the versions record is untouched").toBe(versionsBefore);
      expect(storedVersions(f).map((v) => v.id)).not.toContain(f.guide);
      observe("R", `${ref} · R2`, { reason: a.result.ok ? "APPROVED" : a.result.reason });
    });

    it("R3 the write-back of a held entry fails: nothing is discarded, and X is not stored without its entry", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      await STALE[0]!.apply(f);
      f.t.failWrite.add(pkey(f.id, "promotions"));
      const before = bytes(f.t);
      const r = await discardDraftVersion(mine, f.table, 1, storeOf(f));
      f.t.failWrite.clear();
      expect(r.ok, "refused").toBe(false);
      expect(bytes(f.t), "nothing written").toBe(before);
      expect(storedDrafts(f).map((d) => d.id)).not.toContain(f.guide);
      observe("R", `${ref} · R3`, { reason: r.ok ? "discarded" : r.reason });
    });

    it("R4 a chain: stale promote, then edit, then approve X in the same workspace and after a reload: X is never approved", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      const held = [...(mine.stored.promotions ?? [])];
      await STALE[0]!.apply(f);
      const p = await promoteBlockDraft(mine, await block(f, "auth-form"), f.binding.label, storeOf(f));
      expect(p.ok, p.ok ? "" : p.reason).toBe(true);
      if (!p.ok) return;
      // The promotion wrote the union back: this workspace is current again about X, so an ordinary edit is stored.
      const e = await editDraft(p.loaded, f.plain, 2, (d) => void (d.summary = "After the promotion."), storeOf(f));
      expect(e.ok, e.ok ? "" : e.reason).toBe(true);
      const seen = await invariant(f, held, e.ok ? e.loaded : p.loaded, "R4");
      expect(seen.xStoredAfter && seen.xEntryAfter, "X is stored again, with its entry").toBe(true);
      observe("R", `${ref} · R4`, seen);
    });

    it("R5 another workspace finalized X (resolved) while this one still holds it as a draft; this one discards its draft: the entry is kept for the stored version", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      let other = await load(f);
      const rm = removeEdit(other.library.get(f.guide, 1)!, "repeat", "actions");
      if (!rm.ok) throw new Error(rm.reason);
      const e = await editDraft(other, f.guide, 1, rm.edit, storeOf(f));
      if (!e.ok) throw new Error(e.reason);
      other = e.loaded;
      const a = await approve(f, other, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory()));
      expect(a.result.ok, a.result.ok ? "" : a.result.reason).toBe(true);
      const r = await discardDraftVersion(mine, f.guide, 1, storeOf(f));
      expect(storedVersions(f).map((v) => v.id), "the finalized version is still stored").toContain(f.guide);
      expect(entryIds(f), "so its entry is kept").toContain(f.guide);
      observe("R", `${ref} · R5`, { discard: r.ok ? "done" : r.reason, entries: entryIds(f) });
    });

    it("R6 a workspace out of date about X acts at each A2UI version: the refusal does not depend on the version", async () => {
      for (const line of LINES) {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        await STALE[0]!.apply(f);
        const a = await approve(f, mine, f.plain, 2, line, memoryAuthority(sharedMemory()));
        expect(a.result.ok).toBe(false);
        if (!a.result.ok) expect(a.result.reason).toMatch(RELOAD);
      }
    });
  });

/* ================================================================== S */

describe("S · the gate before connected Send (L-5), with the real adoption function", () => {
  it("unknown state: a packaged version passes; an adopted version, a device version of a packaged composition, a forged origin and a lookalike are all held", async () => {
    const t = tab();
    let loaded = await loadLibrary(t.store, { world: "sample" });
    const packaged = loaded.library.entries.flatMap((e) => e.versions).find((v) => v.status === "approved" && originOf(loaded, `${v.id}@${v.version}`) === "packaged")!;
    expect(packaged, "a packaged approved version").toBeDefined();
    const theirs = { ...structuredClone(packaged), version: 41, summary: "Stored on an authority by someone else." } as CompositionDefinition;
    loaded = (await adoptStored(loaded, [{ composition: theirs.id, version: 41, definition: theirs as unknown as Record<string, unknown> }])).loaded;
    const adopted = loaded.library.get(packaged.id, 41)!;
    expect(adopted, "adopted").toBeDefined();
    expect(loaded.origin.has(`${packaged.id}@41`)).toBe(false);
    t.data.set(`${NAMESPACE}promotions`, "{ not json");
    expect(promotionState(loaded).known).toBe(false);
    const forged = { ...loaded, origin: new Map(loaded.origin).set(`${packaged.id}@41`, "packaged" as const) };
    const lookalike = { ...structuredClone(packaged), summary: "Same number, other words." } as CompositionDefinition;
    const seen = {
      packaged: await promotionBlockersToSend(loaded, packaged),
      adopted: await promotionBlockersToSend(loaded, adopted),
      adoptedElsewhere: await promotionBlockers(loaded, adopted),
      forgedOrigin: await promotionBlockersToSend(forged, adopted),
      lookalike: await promotionBlockersToSend(loaded, lookalike),
    };
    expect(seen.packaged, "the accepted packaged exemption").toEqual([]);
    expect(seen.adopted.length, "adopted: held at Send").toBe(1);
    expect(seen.forgedOrigin.length, "an origin map that says packaged is not enough").toBe(1);
    expect(seen.lookalike.length, "a packaged number with other content").toBe(1);
    // Outside Send the accepted exemption is unchanged (L-5's scope is Send only).
    expect(seen.adoptedElsewhere, "the other consumers keep the accepted exemption").toEqual([]);
    observe("S", "unknown state", { packaged: seen.packaged.length, adopted: seen.adopted.length, forgedOrigin: seen.forgedOrigin.length, lookalike: seen.lookalike.length, adoptedElsewhere: seen.adoptedElsewhere.length });
  });

  it("known state: a block-made device version with unresolved items is held; the send gate does not change the library it is given", async () => {
    const t = tab();
    let loaded = await loadLibrary(t.store, { world: "sample" });
    const blocks = await promotableBlocks(loaded.binding);
    const made = await promoteBlockDraft(loaded, blocks.find((b) => b.id === "records-table")!, loaded.binding.label, t.store);
    if (!made.ok) throw new Error(made.reason);
    loaded = made.loaded;
    const draft = loaded.library.get(made.id, 1)!;
    const originBefore = JSON.stringify([...loaded.origin]);
    expect((await promotionBlockersToSend(loaded, draft)).length).toBeGreaterThan(0);
    expect(JSON.stringify([...loaded.origin]), "the library's origin map is not mutated").toBe(originBefore);
  });
});

/* ================================================================== T */

for (const ref of REFS)
  describe(`T · ${ref} · F-5 and the conflict state`, () => {
    it("F-5: a library read from device storage whose storage is gone makes no promotion; nothing later exposes one", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      const before = bytes(f.t);
      const r = await promoteBlockDraft(mine, await block(f, "auth-form"), f.binding.label, null);
      expect(r.ok).toBe(false);
      expect(bytes(f.t)).toBe(before);
      observe("T", `${ref} · F-5`, { reason: r.ok ? "made" : r.reason });
    });

    it("conflict: the gate holds exactly that composition, with reload guidance, here and nowhere else; a reload decides from what is stored", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      editRecord(f, (e) => void (e.data.promoted.find((p: Json) => p.composition === f.guide).version = 99));
      const x = await promotionBlockers(mine, mine.library.get(f.guide, 1)!);
      const y = await promotionBlockers(mine, mine.library.get(f.table, 1)!);
      const plain = await promotionBlockers(mine, mine.library.get(f.plain, 2)!);
      expect(x).toHaveLength(1);
      expect(x[0]).toMatch(RELOAD);
      expect(y.join(" ")).not.toMatch(RELOAD);
      expect(plain).toEqual([]);
      const reloaded = await load(f);
      const after = await promotionBlockers(reloaded, reloaded.library.get(f.guide, 1)!);
      expect(after.join(" ")).toMatch(/is not available/);
      const held = mine.stored.promotions!.find((p) => p.composition === f.guide)!;
      expect(samePromotion(held, { ...held })).toBe(true);
      observe("T", `${ref} · conflict`, { x: x[0], afterReload: after[0] });
    });
  });
