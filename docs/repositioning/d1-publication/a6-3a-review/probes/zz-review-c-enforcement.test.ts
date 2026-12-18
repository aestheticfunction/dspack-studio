/**
 * A6.3a independent review, probes C and D: every local consumer of the promotion gate, and freshness at await
 * boundaries.
 *
 * C   discovery, reference authorization, resolution and the simulated agent over each unknown state, from a context
 *     built BEFORE the record became unreadable (no reload) and from a reload. Approved versions become ineligible;
 *     storage and the authority record are byte-identical; restoring the record lets the existing rules decide again:
 *     an eligible version returns, a withdrawn one stays withdrawn, and a finalized version with an unresolved block
 *     item (finalized here while the record was genuinely absent, then the record returns) stays blocked by its block.
 * D   the record changes at an exact point inside one operation (fault injection, harness `tab` and `counted`).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { memoryAuthority, type Authority } from "./authority";
import { authorizeReference, discover, resolve, simulatedAgent } from "./discovery";
import { checkVersion, governorFor, hostFor, promotionBlockers } from "./runtime";
import { withdrawApproval } from "./withdrawal";
import { approve, bytes, counted, discoveryCtx, fixture, fresh, LINES, load, observe, okData, personApproved, pkey, refOf, REFS, storeOf, UNKNOWN_STATES, UNKNOWN_WORDS, type Fx, type Json, type Line } from "./zz-review-harness";

const fx = {} as Record<string, Fx>;
beforeAll(async () => {
  for (const ref of REFS) fx[ref] = await fixture(ref);
}, 180_000);

/**
 * The project with four finalized versions and a person's approvals:
 *   plain@1     ordinary, approved for both A2UI versions                                  -> eligible when readable
 *   plain@2     ordinary, approved, then WITHDRAWN                                         -> never eligible
 *   resolved@1  block-made, resolved, approved                                             -> eligible when readable
 *   guide@1     block-made, block item UNRESOLVED, finalized while the record was absent,
 *               approved in the authority (as the checkpoint's bypass would have left it)  -> blocked by its block
 */
async function governed(ref: string, line: Line) {
  const f = fresh(fx[ref]!);
  const record = f.t.data.get(pkey(f.id, "promotions"))!;
  let loaded = await load(f);
  const a2 = await approve(f, loaded, f.plain, 2, line);
  if (!a2.result.ok) throw new Error(`plain v2: ${a2.result.reason}`);
  // The record genuinely absent (state 1): the gate has nothing to say, as before; then it returns.
  f.t.data.delete(pkey(f.id, "promotions"));
  loaded = await load(f);
  const g = await approve(f, loaded, f.guide, 1, line);
  if (!g.result.ok) throw new Error(`guide v1 with no record: ${g.result.reason}`);
  f.t.data.set(pkey(f.id, "promotions"), record);
  loaded = await load(f);
  const shared = await personApproved(loaded, [[f.plain, 1], [f.plain, 2], [f.resolved, 1], [f.guide, 1]]);
  const governor = await governorFor("none", undefined, line, f.binding);
  const p2 = loaded.library.get(f.plain, 2)!;
  const w = await withdrawApproval({ definition: p2, host: await hostFor(governor, await checkVersion(governor, p2, null)), authority: memoryAuthority(shared), origin: "device" });
  if (!w.ok) throw new Error("withdraw failed");
  const ctx = await discoveryCtx(loaded, line, f.binding, shared);
  // The withdrawal as the page applies it to its hosts.
  ctx.hosts.get(`${f.plain}@2`)!.withdraw(f.plain);
  return { f, loaded, shared, ctx };
}
const eligible = async (ctx: Parameters<typeof discover>[0]) => (await discover(ctx)).eligible.map((e) => `${e.reference.composition}@${e.reference.version}`).sort();
const reasonsOf = async (ctx: Parameters<typeof discover>[0], key: string) => (await discover(ctx)).excluded.find((x) => `${x.reference.composition}@${x.reference.version}` === key)?.reasons.map((r) => `${r.kind}: ${r.text}`) ?? [];

for (const ref of REFS)
  for (const line of LINES) {
    describe(`C · ${ref} · A2UI ${line} · agents and approved versions`, () => {
      it("control: with a readable record the existing rules decide", async () => {
        const { f, ctx } = await governed(ref, line);
        const list = await eligible(ctx);
        const guide = await reasonsOf(ctx, `${f.guide}@1`);
        const withdrawn = await reasonsOf(ctx, `${f.plain}@2`);
        observe("C0", `${ref} ${line}`, { eligible: list, guideReasons: guide, withdrawnReasons: withdrawn });
        expect(list).toEqual([`${f.plain}@1`, `${f.resolved}@1`].sort());
        expect(guide.some((r) => r.startsWith("promotion:"))).toBe(true);
        expect(withdrawn.some((r) => r.startsWith("withdrawn:"))).toBe(true);
      });

      for (const state of UNKNOWN_STATES)
        for (const how of ["same context, no reload", "reloaded"] as const)
          it(`${state.name} (${how})`, async () => {
            const { f, loaded, shared, ctx: built } = await governed(ref, line);
            const before = { stored: bytes(f.t), authority: JSON.stringify(shared.record) };
            state.apply(f);
            const beforeDamaged = bytes(f.t);
            const ctx = how === "reloaded" ? await discoveryCtx(await load(f), line, f.binding, shared) : built;
            if (how === "reloaded") ctx.hosts.get(`${f.plain}@2`)!.withdraw(f.plain);
            const failures: string[] = [];
            const d = await discover(ctx);
            const list = d.eligible.map((e) => `${e.reference.composition}@${e.reference.version}`);
            if (list.length) failures.push(`discover offers ${list.join(", ")}`);
            const plain = loaded.library.get(f.plain, 1)!;
            const resolvedC = loaded.library.get(f.resolved, 1)!;
            const said = d.excluded.find((x) => x.reference.composition === f.plain && x.reference.version === 1)?.reasons.filter((r) => r.kind === "promotion").map((r) => r.text) ?? [];
            if (!(said.length === 1 && UNKNOWN_WORDS.test(said[0]!))) failures.push(`plain@1 exclusion does not say why: ${JSON.stringify(said)}`);
            const outcomes: Json = {};
            for (const c of [plain, resolvedC]) {
              const auth = await authorizeReference(ctx, await refOf(c));
              const res = await resolve(ctx, await refOf(c), { data: okData(c) });
              outcomes[`${c.id}@${c.version}`] = { authorize: auth.ok ? "AUTHORIZED" : auth.code, resolve: res.ok ? `RESOLVED (${res.components} components)` : res.code };
              if (auth.ok) failures.push(`${c.id} authorized`);
              if (res.ok) failures.push(`${c.id} resolved`);
            }
            const sim = await simulatedAgent(ctx, { composition: f.plain });
            outcomes.simulated = { chosen: sim.chosen ? `${sim.chosen.composition}@${sim.chosen.version}` : null, resolution: sim.resolution ? (sim.resolution.ok ? "RESOLVED" : sim.resolution.code) : null };
            if (sim.chosen || sim.resolution?.ok) failures.push("the simulated agent used a version");
            const untouched = bytes(f.t) === beforeDamaged && JSON.stringify(shared.record) === before.authority;
            if (!untouched) failures.push("storage or the authority record changed while eligibility was suspended");
            // Recovery: the record returns as it was; the SAME context decides by the existing rules, nothing more.
            f.t.failRead.clear();
            f.t.data.set(pkey(f.id, "promotions"), f.record);
            const after = await eligible(ctx);
            const guide = await reasonsOf(ctx, `${f.guide}@1`);
            const withdrawn = await reasonsOf(ctx, `${f.plain}@2`);
            const expected = [`${f.plain}@1`, `${f.resolved}@1`].sort();
            if (JSON.stringify(after) !== JSON.stringify(expected)) failures.push(`after recovery: ${after.join(", ")}`);
            if (!guide.some((r) => r.startsWith("promotion:") && !UNKNOWN_WORDS.test(r))) failures.push("after recovery the unresolved block item no longer blocks");
            if (!withdrawn.some((r) => r.startsWith("withdrawn:"))) failures.push("after recovery the withdrawn approval is no longer withdrawn");
            if (bytes(f.t) !== before.stored || JSON.stringify(shared.record) !== before.authority) failures.push("recovery changed a record");
            observe("C", `${ref} ${line} ${state.name} ${how}`, { offered: list, said, ...outcomes, recordsUntouched: untouched, afterRecovery: after, guideAfterRecovery: guide.filter((r) => r.startsWith("promotion:")).length, withdrawnAfterRecovery: withdrawn.filter((r) => r.startsWith("withdrawn:")).length, failures });
            expect(failures).toEqual([]);
          });
    });
  }

/* ================================================================== D: freshness at exact points */

describe("D · freshness inside one operation (astryx and shadcn, A2UI 0.9.1 and 1.0)", () => {
  const damage = (f: Fx) => void f.t.data.set(pkey(f.id, "promotions"), "<<<not json>>>");

  for (const ref of REFS)
    for (const line of LINES) {
      it(`D1 ${ref} ${line} · draft approval: the record becomes unreadable at the versions read (between the gate and the late check)`, async () => {
        const f = fresh(fx[ref]!);
        const loaded = await load(f);
        const before = bytes(f.t);
        f.t.hooks.onRead = (k) => {
          if (k === pkey(f.id, "versions")) damage(f);
        };
        const a = await approve(f, loaded, f.plain, 2, line);
        f.t.hooks.onRead = undefined;
        const damagedOnly = bytes(f.t) === before.replace(JSON.stringify(f.record).slice(1, -1), JSON.stringify("<<<not json>>>").slice(1, -1));
        observe("D1", `${ref} ${line}`, { approval: a.result.ok ? "APPROVED" : `refused: ${a.result.reason}`, onlyTheDamageChanged: damagedOnly });
        expect(a.result.ok).toBe(false);
        expect(damagedOnly, "nothing but the injected damage changed").toBe(true);
      });

      it(`D2 ${ref} ${line} · draft approval: the record becomes unreadable at the versions WRITE (after the late check, same task)`, async () => {
        const f = fresh(fx[ref]!);
        const loaded = await load(f);
        f.t.hooks.onWrite = (k) => {
          if (k === pkey(f.id, "versions")) damage(f);
        };
        const a = await approve(f, loaded, f.plain, 2, line);
        f.t.hooks.onWrite = undefined;
        observe("D2", `${ref} ${line}`, { approval: a.result.ok ? "APPROVED (finalized)" : `refused: ${a.result.reason}`, note: "a writer landing inside the synchronous window after the late check" });
        // Recorded and classified, not asserted: no check can follow the last read without a transaction.
        expect(typeof a.result.ok).toBe("boolean");
      });

      it(`D3 ${ref} ${line} · draft approval: the record becomes unreadable at the authority update (after finalization, before the A2UI approval is recorded)`, async () => {
        const { f, shared } = await governed(ref, line);
        // A fresh ordinary draft v3 from plain@1, in the same project.
        const { createDraft } = await import("./authoring");
        let loaded = await load(f);
        const d = await createDraft(loaded, f.plain, storeOf(f));
        if (!d.ok) throw new Error(d.reason);
        loaded = d.loaded;
        const inner = memoryAuthority(shared);
        const authority: Authority = { ...inner, available: inner.available, read: () => inner.read(), subscribe: (l) => inner.subscribe(l), update: async (c) => (damage(f), inner.update(c)) };
        const a = await approve(f, loaded, f.plain, d.version, line, authority);
        const key = `${f.plain}@${d.version}`;
        const ctx = a.result.ok ? await discoveryCtx(a.result.loaded, line, f.binding, shared) : null;
        const whileUnreadable = ctx ? await eligible(ctx) : null;
        f.t.data.set(pkey(f.id, "promotions"), f.record);
        const afterRecovery = ctx ? await eligible(ctx) : null;
        observe("D3", `${ref} ${line}`, { approval: a.result.ok ? `APPROVED${a.result.warning ? ` warning=${a.result.warning}` : ""}` : `refused: ${a.result.reason}`, approvalRecordedWhileUnreadable: JSON.stringify(shared.record).includes(`"${f.plain}"`) && a.result.ok, offeredWhileUnreadable: whileUnreadable, offeredAfterRecovery: afterRecovery, key });
        // The consequential boundary is use: nothing is offered while the record is unreadable.
        expect(whileUnreadable ?? []).toEqual([]);
      });

      it(`D4 ${ref} ${line} · discovery: the record becomes unreadable after the first version was judged`, async () => {
        const { f, ctx: built } = await governed(ref, line);
        let judged = 0;
        // eligibilityOf reads ctx.loaded three times per version (the gate, the origin, the project test); discover reads it once first.
        const ctx = counted(built, (prop, n) => {
          if (prop === "loaded" && n === 1 + 3 * 1 + 1 && !judged++) damage(f);
        });
        const d = await discover(ctx);
        const offered = d.eligible.map((e) => `${e.reference.composition}@${e.reference.version}`);
        const use: Json = {};
        for (const e of d.eligible) {
          const c = built.loaded.library.get(e.reference.composition, e.reference.version)!;
          const auth = await authorizeReference(built, e.reference);
          const res = await resolve(built, e.reference, { data: okData(c) });
          use[`${e.reference.composition}@${e.reference.version}`] = { authorize: auth.ok ? "AUTHORIZED" : auth.code, resolve: res.ok ? "RESOLVED" : res.code };
        }
        observe("D4", `${ref} ${line}`, { firstVersion: `${built.loaded.library.entries[0]!.versions[0]!.id}@${built.loaded.library.entries[0]!.versions[0]!.version}`, listedAfterDamage: offered, use });
        // A list may be stale; using anything on it must be refused.
        for (const v of Object.values(use) as Array<{ authorize: string; resolve: string }>) {
          expect(v.authorize).not.toBe("AUTHORIZED");
          expect(v.resolve).not.toBe("RESOLVED");
        }
      });

      it(`D5 ${ref} ${line} · reference authorization: the record becomes unreadable right after the gate read it (during the rest of the eligibility evaluation)`, async () => {
        const { f, ctx: built } = await governed(ref, line);
        const c = built.loaded.library.get(f.plain, 1)!;
        let done = false;
        // authorizeReference reads ctx.loaded for the definition (1), then eligibilityOf: the gate (2), the origin (3).
        const ctx = counted(built, (prop, n) => {
          if (prop === "loaded" && n === 3 && !done) {
            done = true;
            damage(f);
          }
        });
        const auth = await authorizeReference(ctx, await refOf(c));
        const again = await authorizeReference(built, await refOf(c));
        observe("D5", `${ref} ${line}`, { injected: done, authorizedAcrossTheChange: auth.ok, nextCall: again.ok ? "AUTHORIZED" : again.code });
        expect(done).toBe(true);
        expect(again.ok, "the very next call refuses").toBe(false);
      });

      it(`D6 ${ref} ${line} · resolution: the record becomes unreadable after authorization, before the governed host renders`, async () => {
        const { f, ctx: built } = await governed(ref, line);
        const c = built.loaded.library.get(f.plain, 1)!;
        let done = false;
        // eligibilityOf reads ctx.checks once; resolve() reads it again after createHost, before host.show.
        const ctx = counted(built, (prop, n) => {
          if (prop === "checks" && n === 2 && !done) {
            done = true;
            damage(f);
          }
        });
        const res = await resolve(ctx, await refOf(c), { data: okData(c) });
        const gateNow = await promotionBlockers(built.loaded, c);
        const again = await resolve(built, await refOf(c), { data: okData(c) });
        observe("D6", `${ref} ${line}`, { injected: done, renderedAcrossTheChange: res.ok, components: res.ok ? res.components : null, gateWhenItReturned: gateNow.length, nextCall: again.ok ? "RESOLVED" : again.code });
        expect(done).toBe(true);
        expect(again.ok, "the very next call refuses").toBe(false);
      });

      it(`D7 ${ref} ${line} · the simulated agent: the record becomes unreadable between its discovery and its use`, async () => {
        const { f, ctx: built } = await governed(ref, line);
        let reads = 0;
        // simulatedAgent: discover() reads the authority once; resolve() -> authorizeReference reads it again.
        const inner = built.authority;
        const authority: Authority = { ...inner, available: inner.available, subscribe: (l) => inner.subscribe(l), update: (ch) => inner.update(ch), read: async () => (++reads === 2 && damage(f), inner.read()) };
        const sim = await simulatedAgent({ ...built, authority }, { composition: f.plain });
        observe("D7", `${ref} ${line}`, { chosen: sim.chosen ? `${sim.chosen.composition}@${sim.chosen.version}` : null, resolution: sim.resolution ? (sim.resolution.ok ? "RESOLVED" : sim.resolution.code) : null, authorityReads: reads });
        expect(sim.chosen).not.toBeNull();
        expect(sim.resolution?.ok, "its use is refused").toBe(false);
      });

      it(`D8 ${ref} ${line} · a library loaded while the record was unreadable follows the existing rules once it reads, without a reload`, async () => {
        const f = fresh(fx[ref]!);
        damage(f);
        const loaded = await load(f);
        const guide = loaded.library.get(f.guide, 1)!;
        const plain = loaded.library.get(f.plain, 2)!;
        const whileUnreadable = [(await promotionBlockers(loaded, guide)).length, (await promotionBlockers(loaded, plain)).length];
        f.t.data.set(pkey(f.id, "promotions"), f.record);
        const after = [(await promotionBlockers(loaded, guide)).length, (await promotionBlockers(loaded, plain)).length];
        const a = await approve(f, loaded, f.guide, 1, line);
        const b = await approve(f, loaded, f.plain, 2, line);
        observe("D8", `${ref} ${line}`, { whileUnreadable, afterItReads: after, blockMade: a.result.ok ? "APPROVED" : `refused: ${a.result.reason.slice(0, 60)}`, ordinary: b.result.ok ? "approved" : `refused: ${b.result.reason}` });
        expect(whileUnreadable).toEqual([1, 1]);
        expect(after[0]).toBeGreaterThan(0);
        expect(after[1]).toBe(0);
        expect(a.result.ok, "the block item still blocks: nothing was waived").toBe(false);
        expect(b.result.ok).toBe(true);
      });
    }
});
