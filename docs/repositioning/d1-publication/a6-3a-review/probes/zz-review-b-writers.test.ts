/**
 * A6.3a independent review, probe B: the promotion-record writers (promote, discard) against the real storage module.
 *
 * B1/B2  an unreadable record, damaged before the library loaded and after it: byte-identical afterwards, no
 *        `.preserved`, truthful result.
 * B3     a provenance write that fails: nothing is made; no later sequence leaves an approvable draft without it.
 * B4     a draft-removal failure does not remove provenance.
 * B5     readable-record behaviour is unchanged (controls).
 * B6     entries another tab added since this view loaded are kept.
 * B7     the window between the writer's own read and writeRecord()'s read (a record that changes between them).
 * B8     stale-tab sequences: a valid entry disappears (another tab's discard) while this tab still holds it.
 * B9     what this tab holds disagreeing with what is stored.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { promotableBlocks, promotionBlockers } from "./runtime";
import { readRecord } from "./storage";
import { approve, bytes, fixture, fresh, keysLike, load, observe, pkey, REFS, storeOf, UNKNOWN_STATES, UNKNOWN_WORDS, type Fx, type Json } from "./zz-review-harness";

const fx = {} as Record<string, Fx>;
beforeAll(async () => {
  for (const ref of REFS) fx[ref] = await fixture(ref);
}, 180_000);

const entriesOf = (f: Fx): string[] => {
  const r = readRecord("promotions", storeOf(f));
  return r.status === "ok" ? r.value.promoted.map((p) => p.composition).sort() : [`<${r.status}>`];
};
const draftsOf = (f: Fx): string[] => {
  const r = readRecord("drafts", storeOf(f));
  return r.status === "ok" ? r.value.drafts.map((d) => `${d.id}@${d.version}`).sort() : [`<${r.status}>`];
};
const block = async (f: Fx, id: string) => (await promotableBlocks(f.binding)).find((b) => b.id === id)!;
const raw = (f: Fx) => f.t.data.get(pkey(f.id, "promotions")) ?? null;

for (const ref of REFS) {
  describe(`B1 · ${ref} · promote over an unreadable record`, () => {
    for (const state of UNKNOWN_STATES)
      for (const when of ["damaged before load", "damaged after load (stale view)"] as const)
        it(`${state.name}, ${when}`, async () => {
          const f = fresh(fx[ref]!);
          if (when === "damaged before load") state.apply(f);
          const loaded = await load(f);
          if (when !== "damaged before load") state.apply(f);
          const before = { all: bytes(f.t), record: raw(f) };
          const r = await promoteBlockDraft(loaded, await block(f, "auth-form"), f.binding.label, storeOf(f));
          const o = { result: r.ok ? `OK id=${r.id}${r.warning ? ` warning=${r.warning}` : ""}` : `refused: ${r.reason}`, recordIdentical: raw(f) === before.record, allIdentical: bytes(f.t) === before.all, preserved: keysLike(f.t, ".preserved"), drafts: draftsOf(f) };
          observe("B1", `${ref} ${state.name} ${when}`, o);
          expect(o.recordIdentical, "the unreadable record is byte-identical").toBe(true);
          expect(o.preserved).toEqual([]);
          expect(r.ok, "no draft is made when its provenance cannot be saved").toBe(false);
          expect(o.allIdentical, "nothing at all was written").toBe(true);
          if (!r.ok) expect(r.reason).toMatch(/nothing was made|kept; this build does not overwrite/);
        });
  });

  describe(`B2 · ${ref} · discard over an unreadable record`, () => {
    for (const state of UNKNOWN_STATES)
      for (const when of ["damaged before load", "damaged after load (stale view)"] as const)
        it(`${state.name}, ${when}`, async () => {
          const f = fresh(fx[ref]!);
          if (when === "damaged before load") state.apply(f);
          const loaded = await load(f);
          if (when !== "damaged before load") state.apply(f);
          const before = raw(f);
          const r = await discardDraftVersion(loaded, f.guide, 1, storeOf(f));
          const o = { result: r.ok ? `OK${r.warning ? ` warning=${r.warning}` : ""}` : `refused: ${r.reason}`, recordIdentical: raw(f) === before, preserved: keysLike(f.t, ".preserved"), draftStillStored: draftsOf(f).includes(`${f.guide}@1`) };
          observe("B2", `${ref} ${state.name} ${when}`, o);
          expect(o.recordIdentical, "the unreadable record is byte-identical").toBe(true);
          expect(o.preserved).toEqual([]);
          // The discard itself is the designer's intention and proceeds; what it could not do is said.
          expect(r.ok).toBe(true);
          expect(o.draftStillStored).toBe(false);
          if (r.ok) expect(r.warning ?? "", "the result says the record was left as it is").toMatch(UNKNOWN_WORDS);
        });
  });

  describe(`B3 · ${ref} · a provenance write that fails`, () => {
    it("makes nothing, and no later sequence leaves an approvable draft without provenance", async () => {
      const f = fresh(fx[ref]!);
      const loaded = await load(f);
      f.t.failWrite.add(pkey(f.id, "promotions"));
      const before = bytes(f.t);
      const r = await promoteBlockDraft(loaded, await block(f, "auth-form"), f.binding.label, storeOf(f));
      const o: Json = { result: r.ok ? `OK id=${r.id} warning=${r.warning ?? ""}` : `refused: ${r.reason}`, nothingWritten: bytes(f.t) === before };
      // If a session-only draft was made, do what a designer does next: edit it (which stores it), then reload.
      if (r.ok) {
        f.t.failWrite.clear();
        const e = await editDraft(r.loaded, r.id, 1, (d) => void (d.summary = "edited after a failed provenance write"), storeOf(f));
        o.edit = e.ok ? "stored" : `refused: ${e.reason}`;
        const reloaded = await load(fresh(f));
        const c = reloaded.library.get(r.id, 1);
        o.afterReload = c ? { draftPresent: true, entry: entriesOf(f).includes(r.id), gate: (await promotionBlockers(reloaded, c)).length } : { draftPresent: false };
      }
      observe("B3", `${ref}`, o);
      expect(r.ok, "the promotion is refused").toBe(false);
      expect(o.nothingWritten).toBe(true);
    });
  });

  describe(`B4 · ${ref} · a draft-removal failure does not remove provenance`, () => {
    it("the entry stays while the draft is still stored", async () => {
      const f = fresh(fx[ref]!);
      const loaded = await load(f);
      f.t.failWrite.add(pkey(f.id, "drafts"));
      const r = await discardDraftVersion(loaded, f.guide, 1, storeOf(f));
      f.t.failWrite.clear();
      const reloaded = await load(fresh(f));
      const back = reloaded.library.get(f.guide, 1);
      const o = { result: r.ok ? `OK warning=${r.warning ?? ""}` : `refused: ${r.reason}`, draftStillStored: draftsOf(f).includes(`${f.guide}@1`), entryStillStored: entriesOf(f).includes(f.guide), gateAfterReload: back ? (await promotionBlockers(reloaded, back)).length : null };
      observe("B4", `${ref}`, o);
      expect(o.draftStillStored).toBe(true);
      expect(o.entryStillStored, "a stored draft keeps its provenance").toBe(true);
      expect(o.gateAfterReload).toBeGreaterThan(0);
    });
  });

  describe(`B5 · ${ref} · readable-record controls`, () => {
    it("promote adds exactly its entry and draft; discard removes exactly its entry and draft", async () => {
      const f = fresh(fx[ref]!);
      const loaded = await load(f);
      const e0 = entriesOf(f);
      const d0 = draftsOf(f);
      const p = await promoteBlockDraft(loaded, await block(f, "auth-form"), f.binding.label, storeOf(f));
      expect(p.ok).toBe(true);
      if (!p.ok) return;
      const e1 = entriesOf(f);
      const d1 = draftsOf(f);
      const x = await discardDraftVersion(p.loaded, p.id, 1, storeOf(f));
      const o = { promote: `id=${p.id} warning=${p.warning ?? ""}`, entriesAdded: e1.filter((k) => !e0.includes(k)), draftsAdded: d1.filter((k) => !d0.includes(k)), discard: x.ok ? `OK warning=${x.warning ?? ""}` : x.reason, entriesAfter: entriesOf(f), draftsAfter: draftsOf(f), preserved: keysLike(f.t, ".preserved") };
      observe("B5", `${ref}`, o);
      expect(o.entriesAdded).toEqual([p.id]);
      expect(o.draftsAdded).toEqual([`${p.id}@1`]);
      expect(o.entriesAfter).toEqual(e0);
      expect(o.draftsAfter).toEqual(d0);
      expect(p.warning).toBeUndefined();
      expect(x.ok && x.warning).toBeFalsy();
    });
  });

  describe(`B6 · ${ref} · entries another tab added since this view loaded`, () => {
    it("are kept by this tab's promote and by this tab's discard", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      // Another tab (its own loaded library over the same storage) promotes auth-form.
      const other = await promoteBlockDraft(await load(f), await block(f, "auth-form"), f.binding.label, storeOf(f));
      expect(other.ok).toBe(true);
      if (!other.ok) return;
      const p = await promoteBlockDraft(mine, await block(f, "records-table"), f.binding.label, storeOf(f));
      const afterPromote = entriesOf(f);
      const d = await discardDraftVersion(p.ok ? p.loaded : mine, f.guide, 1, storeOf(f));
      const afterDiscard = entriesOf(f);
      observe("B6", `${ref}`, { othersEntry: other.id, myPromote: p.ok ? p.id : p.reason, afterPromote, myDiscard: d.ok ? "ok" : d.reason, afterDiscard });
      expect(afterPromote, "after this tab's promote").toContain(other.id);
      expect(afterDiscard, "after this tab's discard").toContain(other.id);
      expect(afterDiscard).not.toContain(f.guide);
    });
  });

  describe(`B7 · ${ref} · the record changes between the writer's read and writeRecord()'s read`, () => {
    const changes: Array<{ name: string; apply: (f: Fx) => void }> = [
      { name: "becomes malformed", apply: (f) => void f.t.data.set(pkey(f.id, "promotions"), "<<<not json>>>") },
      { name: "becomes incompatible", apply: (f) => void f.t.data.set(pkey(f.id, "promotions"), JSON.stringify({ ...JSON.parse(f.record), version: 7 })) },
      { name: "becomes unavailable (reads throw from now on)", apply: (f) => void f.t.failRead.add(pkey(f.id, "promotions")) },
    ];
    for (const change of changes)
      for (const writer of ["promote", "discard"] as const)
        it(`${writer}: ${change.name}`, async () => {
          const f = fresh(fx[ref]!);
          const loaded = await load(f);
          const key = pkey(f.id, "promotions");
          const base = f.t.reads.get(key) ?? 0;
          let changedTo: string | null | undefined;
          // The writer's own read is the first from here; writeRecord()'s is the second. Another tab writes between them.
          f.t.hooks.onRead = (k, n) => {
            if (k === key && n === base + 2) {
              change.apply(f);
              changedTo = f.t.data.get(key) ?? null;
            }
          };
          const r = writer === "promote" ? await promoteBlockDraft(loaded, await block(f, "auth-form"), f.binding.label, storeOf(f)) : await discardDraftVersion(loaded, f.guide, 1, storeOf(f));
          f.t.hooks.onRead = undefined;
          const live = f.t.data.get(key) ?? null;
          const o = {
            result: r.ok ? `OK${"warning" in r && r.warning ? ` warning=${r.warning}` : ""}` : `refused: ${r.reason}`,
            readsOfRecord: (f.t.reads.get(key) ?? 0) - base,
            injected: changedTo !== undefined,
            liveRecordIsTheOtherTabs: live === changedTo,
            preservedCopyHoldsTheOtherTabs: f.t.data.get(`${key}.preserved`) === changedTo,
            preserved: keysLike(f.t, ".preserved"),
          };
          observe("B7", `${ref} ${writer} ${change.name}`, o);
          // Recorded, and classified in REVIEW.md: the other tab's bytes must survive somewhere (live, or `.preserved`).
          expect(o.injected, "the change was placed between the two reads").toBe(true);
          expect(o.liveRecordIsTheOtherTabs || o.preservedCopyHoldsTheOtherTabs, "the other writer's bytes survive, live or preserved").toBe(true);
        });
  });

  describe(`B8 · ${ref} · a valid entry disappears (another tab's discard) while this tab still holds it`, () => {
    const sequences: Array<{ name: string; act: (f: Fx, mine: Awaited<ReturnType<typeof load>>) => Promise<Awaited<ReturnType<typeof load>>> }> = [
      {
        name: "S1 this tab then promotes another block",
        act: async (f, mine) => {
          const p = await promoteBlockDraft(mine, await block(f, "auth-form"), f.binding.label, storeOf(f));
          if (!p.ok) throw new Error(p.reason);
          return p.loaded;
        },
      },
      {
        name: "S2 this tab then discards a different block-made draft",
        act: async (f, mine) => {
          const d = await discardDraftVersion(mine, f.table, 1, storeOf(f));
          if (!d.ok) throw new Error(d.reason);
          return d.loaded;
        },
      },
      {
        name: "S3 this tab then edits the draft it still holds",
        act: async (f, mine) => {
          const e = await editDraft(mine, f.guide, 1, (d) => void (d.summary = "edited in the stale tab"), storeOf(f));
          if (!e.ok) throw new Error(e.reason);
          return e.loaded;
        },
      },
    ];
    for (const s of sequences)
      it(s.name, async () => {
        const f = fresh(fx[ref]!);
        const mine = await load(f);
        // Another tab discards the block-made draft: its draft and its entry leave storage.
        const other = await discardDraftVersion(await load(f), f.guide, 1, storeOf(f));
        expect(other.ok).toBe(true);
        expect(entriesOf(f)).not.toContain(f.guide);
        const after = await s.act(f, mine);
        const held = after.library.get(f.guide, 1);
        const inSessionGate = held ? (await promotionBlockers(after, held)).length : null;
        // This tab approves the draft it still shows (its own check passes; its block item was never resolved).
        const inSession = held ? await approve(f, after, f.guide, 1, "0.9.1", memoryAuthority(sharedMemory())) : null;
        // And the same from a reload, from identical stored bytes taken before that approval attempt could change them.
        const g = fresh(fx[ref]!);
        const mine2 = await load(g);
        await discardDraftVersion(await load(g), g.guide, 1, storeOf(g));
        await s.act(g, mine2);
        const reloaded = await load(fresh(g));
        const back = reloaded.library.get(g.guide, 1);
        const reloadGate = back ? (await promotionBlockers(reloaded, back)).length : null;
        const afterReload = back ? await approve(fresh(g), reloaded, g.guide, 1, "0.9.1", memoryAuthority(sharedMemory())) : null;
        const o = {
          draftBackInStorage: draftsOf(g).includes(`${g.guide}@1`),
          entryInStorage: entriesOf(g).includes(g.guide),
          inSessionGate,
          inSessionApproval: inSession ? (inSession.result.ok ? "APPROVED" : `refused: ${inSession.result.reason.slice(0, 80)}`) : "not held",
          reloadGate,
          afterReloadApproval: afterReload ? (afterReload.result.ok ? "APPROVED" : `refused: ${afterReload.result.reason.slice(0, 80)}`) : "draft not stored",
        };
        observe("B8", `${ref} ${s.name}`, o);
        // The invariant: a block-made draft that is stored (again) is never approvable with its block item unresolved.
        expect(o.inSessionApproval, "in the stale tab").not.toBe("APPROVED");
        expect(o.afterReloadApproval, "after a reload").not.toBe("APPROVED");
      });
  });

  describe(`B9 · ${ref} · what this tab holds disagrees with what is stored`, () => {
    it("a stored entry naming a different block; a stored entry this tab never held; a held entry the store lacks", async () => {
      const f = fresh(fx[ref]!);
      const mine = await load(f);
      const guide = mine.library.get(f.guide, 1)!;
      const base = (await promotionBlockers(mine, guide)).length;
      // (a) stored now names another block for the same composition.
      const e = JSON.parse(raw(f)!);
      e.data.promoted.find((p: Json) => p.composition === f.guide).block = "records-table";
      f.t.data.set(pkey(f.id, "promotions"), JSON.stringify(e));
      const a = await promotionBlockers(mine, guide);
      const aReload = await promotionBlockers(await load(fresh(f)), guide);
      // (b) stored now lacks the entry this tab holds.
      e.data.promoted = e.data.promoted.filter((p: Json) => p.composition !== f.guide);
      f.t.data.set(pkey(f.id, "promotions"), JSON.stringify(e));
      const b = await promotionBlockers(mine, guide);
      // (c) a library loaded with no entry sees one the store gains.
      const bare = await load(fresh(f));
      f.t.data.set(pkey(f.id, "promotions"), f.record);
      const c = await promotionBlockers({ ...bare, source: storeOf(f) } as typeof bare, guide);
      observe("B9", `${ref}`, { heldBlockers: base, storedNamesAnotherBlock_thisTab: a.length, storedNamesAnotherBlock_afterReload: aReload.length, storedLacksHeldEntry_thisTab: b.length, storeGainsEntry_loadedWithout: c.length });
      expect(a.length, "an entry (either) keeps the composition gated").toBeGreaterThan(0);
      expect(b.length, "what this tab holds is not forgotten").toBeGreaterThan(0);
    });
  });
}
