/**
 * A6.3a independent review, probe A: the nine record states against the gate and the REAL approval, on both packaged
 * design systems at both A2UI versions, for a block-made draft whose own checks pass (guide-steps here) and an ordinary
 * draft. Unknown state must block; absent and valid records must behave as before. Nothing may be written on a refusal.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { memoryAuthority, sharedMemory } from "./authority";
import { promotionBlockers } from "./runtime";
import { readRecord } from "./storage";
import { approve, bytes, fixture, fresh, keysLike, LINES, load, observe, REFS, STATES, storeOf, UNKNOWN_WORDS, type Fx } from "./zz-review-harness";

const fx = {} as Record<string, Fx>;
beforeAll(async () => {
  for (const ref of REFS) fx[ref] = await fixture(ref);
}, 180_000);

describe("A · fixture sanity", () => {
  for (const ref of REFS)
    it(`${ref}: block-made drafts pass their own checks at both A2UI versions while block items stay unresolved`, async () => {
      const f = fresh(fx[ref]!);
      const loaded = await load(f);
      for (const line of LINES)
        for (const id of [f.guide, f.table]) {
          const a = await approve(f, loaded, id, 1, line, memoryAuthority(sharedMemory()));
          const gate = await promotionBlockers(loaded, loaded.library.get(id, 1)!);
          observe("A0", `${ref} ${line} ${id}`, { ownCheckPasses: a.passed, gate: gate.length, approval: a.result.ok ? "APPROVED" : `refused: ${a.result.reason}` });
          expect(a.passed).toBe(true);
          expect(gate.length).toBeGreaterThan(0);
          expect(a.result.ok).toBe(false);
        }
    });
});

for (const ref of REFS)
  for (const line of LINES)
    describe(`A · ${ref} · A2UI ${line}`, () => {
      for (const state of STATES)
        it(`${state.name}`, async () => {
          const probe = fresh(fx[ref]!);
          state.apply(probe);
          const status = readRecord("promotions", storeOf(probe)).status;
          expect(status).toBe(state.reads);
          const loaded = await load(probe);
          const gateGuide = await promotionBlockers(loaded, loaded.library.get(probe.guide, 1)!);
          const gatePlain = await promotionBlockers(loaded, loaded.library.get(probe.plain, 2)!);
          const rows: Record<string, string> = {};
          const failures: string[] = [];
          for (const [what, id, version] of [["block-made draft", probe.guide, 1], ["ordinary draft", probe.plain, 2]] as const) {
            const each = fresh(fx[ref]!);
            state.apply(each);
            const shared = sharedMemory();
            const before = { stored: bytes(each.t), authority: JSON.stringify(shared.record) };
            const a = await approve(each, await load(each), id, version, line, memoryAuthority(shared));
            const unchanged = bytes(each.t) === before.stored && JSON.stringify(shared.record) === before.authority;
            rows[what] = a.result.ok ? `APPROVED (stored ${a.result.approved.status})` : `refused: ${a.result.reason}`;
            const mustBlock = what === "block-made draft" ? state.kind === "known" || state.kind === "block-missing" || state.kind === "unknown" : state.kind === "unknown";
            if (mustBlock && a.result.ok) failures.push(`${what} was approved in state "${state.name}"`);
            if (mustBlock && !a.result.ok && state.kind === "unknown" && !UNKNOWN_WORDS.test(a.result.reason)) failures.push(`${what}: refused for another reason: ${a.result.reason}`);
            if (mustBlock && !unchanged) failures.push(`${what}: a refusal changed stored bytes or the authority`);
            if (!mustBlock && !a.result.ok) failures.push(`${what} should be approved as before, refused: ${a.result.reason}`);
            if (keysLike(each.t, ".preserved").length > 0) failures.push(`${what}: a .preserved copy was made`);
          }
          observe("A", `${ref} ${line} ${state.name}`, { readStatus: status, gateBlockMade: gateGuide.length, gateOrdinary: gatePlain.length, ...rows, failures });
          if (state.kind === "unknown") {
            if (gateGuide.length !== 1 || !UNKNOWN_WORDS.test(gateGuide[0]!)) failures.push(`gate (block-made): ${JSON.stringify(gateGuide)}`);
            if (gatePlain.length !== 1 || !UNKNOWN_WORDS.test(gatePlain[0]!)) failures.push(`gate (ordinary): ${JSON.stringify(gatePlain)}`);
          }
          expect(failures).toEqual([]);
        });
    });
