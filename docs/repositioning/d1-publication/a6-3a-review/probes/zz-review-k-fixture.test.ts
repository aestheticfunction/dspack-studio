/**
 * A6.3a independent review, probe K (connected-mode send): the Sample's stored records for the browser probe, made by
 * the real writers and written to REVIEW_FIXTURE. Nothing here is hand-written record content.
 *
 *   hotel-results@5   a device version of a packaged composition, finalized (ordinary: no promotion entry)
 *   guide-steps@1     a block-made DRAFT whose own check passes and whose block item is unresolved
 *   records-table@1   a block-made version FINALIZED with its block items unresolved. A pre-A6.3a build produced this
 *                     over an unreadable record (the original bypass); here it is finalized by the same writer while
 *                     the record is absent, and the record (both entries) is then put back byte for byte.
 */
import { writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { approveVersion, createDraft, editDraft, promoteBlockDraft } from "./authoring";
import { checkVersion, governorFor, loadLibrary, originOf, promotableBlocks, promotionBlockers, SAMPLE_BINDING } from "./runtime";
import type { KeyValueStore } from "./storage";
import { skey, tab, type Json } from "./zz-review-harness";

it("the Sample seed, through the real writers", async () => {
  const t = tab();
  const store = t.store as KeyValueStore;
  const governor = await governorFor("none", undefined, "0.9.1", SAMPLE_BINDING);
  let loaded = await loadLibrary(store, { world: "sample" });
  // hotel-results@5: a device version, finalized.
  const d = await createDraft(loaded, "hotel-results", store);
  if (!d.ok) throw new Error(d.reason);
  const e0 = await editDraft(d.loaded, "hotel-results", d.version, (x) => void (x.summary = `${x.summary} Review v${d.version}.`), store);
  if (!e0.ok) throw new Error(e0.reason);
  const a0 = await approveVersion(e0.loaded, governor, "hotel-results", d.version, await checkVersion(governor, e0.loaded.library.get("hotel-results", d.version)!, null), store);
  if (!a0.ok) throw new Error(a0.reason);
  loaded = a0.loaded;
  const blocks = await promotableBlocks(SAMPLE_BINDING);
  // records-table@1: block-made, own check passing, block items unresolved.
  const p1 = await promoteBlockDraft(loaded, blocks.find((b) => b.id === "records-table")!, SAMPLE_BINDING.label, store);
  if (!p1.ok) throw new Error(p1.reason);
  const e1 = await editDraft(p1.loaded, p1.id, 1, (x) => void ((x.scenarios[0]!.data as Json).actions = []), store);
  if (!e1.ok) throw new Error(e1.reason);
  loaded = e1.loaded;
  const rt = loaded.library.get(p1.id, 1)!;
  const rtCheck = await checkVersion(governor, rt, null);
  const rtGate = await promotionBlockers(loaded, rt);
  // guide-steps@1: block-made draft, own check passing, one block item unresolved.
  const p2 = await promoteBlockDraft(loaded, blocks.find((b) => b.id === "guide-steps")!, SAMPLE_BINDING.label, store);
  if (!p2.ok) throw new Error(p2.reason);
  const e2 = await editDraft(p2.loaded, p2.id, 1, (x) => void ((x.scenarios[0]!.data as Json).actions = []), store);
  if (!e2.ok) throw new Error(e2.reason);
  loaded = e2.loaded;
  const gs = loaded.library.get(p2.id, 1)!;
  const gsCheck = await checkVersion(governor, gs, null);
  const gsGate = await promotionBlockers(loaded, gs);
  // With the record readable the writer refuses records-table@1.
  const refused = await approveVersion(loaded, governor, p1.id, 1, await checkVersion(governor, loaded.library.get(p1.id, 1)!, null), store);
  // Finalized while the record is absent; then the record is put back, byte for byte.
  const record = t.data.get(skey("promotions"))!;
  t.data.delete(skey("promotions"));
  const absent = await loadLibrary(store, { world: "sample" });
  const a1 = await approveVersion(absent, governor, p1.id, 1, await checkVersion(governor, absent.library.get(p1.id, 1)!, null), store);
  if (!a1.ok) throw new Error(a1.reason);
  t.data.set(skey("promotions"), record);
  const final = await loadLibrary(store, { world: "sample" });
  const facts = {
    device: { id: "hotel-results", version: d.version, origin: originOf(final, `hotel-results@${d.version}`), status: final.library.get("hotel-results", d.version)!.status },
    draft: { id: p2.id, version: 1, ownCheckPasses: !!gsCheck.approval, gate: gsGate },
    finalUnresolved: { id: p1.id, version: 1, ownCheckPasses: !!rtCheck.approval, gateBefore: rtGate.length, refusedWhileReadable: refused.ok ? "APPROVED" : refused.reason, status: final.library.get(p1.id, 1)!.status, gateNow: await promotionBlockers(final, final.library.get(p1.id, 1)!) },
  };
  expect(facts.device.origin).toBe("device");
  expect(facts.device.status).toBe("approved");
  expect(facts.draft.ownCheckPasses).toBe(true);
  expect(facts.draft.gate.length).toBe(1);
  expect(facts.finalUnresolved.ownCheckPasses).toBe(true);
  expect(refused.ok).toBe(false);
  expect(facts.finalUnresolved.refusedWhileReadable).toMatch(/records_create/);
  expect(facts.finalUnresolved.status).toBe("approved");
  expect(facts.finalUnresolved.gateNow.length).toBeGreaterThan(0);
  const out = { facts, promotionsKey: skey("promotions"), records: Object.fromEntries([...t.data.entries()]) };
  if (process.env.REVIEW_FIXTURE) writeFileSync(process.env.REVIEW_FIXTURE, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ facts, keys: [...t.data.keys()] }, null, 1));
}, 120_000);
