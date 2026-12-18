// Experiment 6 (checkpoint 7): the promotion record, read by the application's real loader, gate and approval path in
// Chromium, with the real IndexedDB device authority. Then the same states under the correction the record proposes,
// applied here as a wrapper (no application source is changed).
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("06-promotion-record");
const browser = await chromium.launch();
log(`Chromium ${browser.version()}.`);

const STATES = [
  ["valid record, block available", null],
  ["valid record, naming a block this build does not have", `(k, v) => { const e = JSON.parse(v); e.data.promoted[0].block = "no-such-block"; return JSON.stringify(e); }`],
  ["malformed: not JSON", `() => "{not json"`],
  ["malformed: an entry has an unknown field (what a newer build's record looks like to this one)", `(k, v) => { const e = JSON.parse(v); e.data.promoted[0].resolvedAt = "2027-01-01"; return JSON.stringify(e); }`],
  ["malformed: partially written (the text cut in half)", `(k, v) => v.slice(0, Math.floor(v.length / 2))`],
  ["incompatible: envelope version 2", `(k, v) => { const e = JSON.parse(v); e.version = 2; return JSON.stringify(e); }`],
  ["unavailable: the store throws when this key is read", "THROW"],
  ["genuinely absent: the key removed", "REMOVE"],
  ["present and valid, without this composition's entry", `(k, v) => { const e = JSON.parse(v); e.data.promoted = []; return JSON.stringify(e); }`],
];

for (const origin of ["made on this device", "restored from a copy"]) {
  log(`--- a project ${origin} ---`);
  for (const [label, change] of STATES) {
    const context = await browser.newContext();
    await serve(context);
    const page = await tab(context, log);
    const r = await page.evaluate(async ({ change, origin }) => {
      const made = await proto.seed({ reference: "astryx", name: "Promotion probe", fixture: true, journeys: 1 });
      let id = made.id;
      if (origin !== "made on this device") {
        const text = (await proto.prepare(made.id, "2026-12-16T00:00:00.000Z")).text;
        id = (await proto.restore(text, { settleMs: 0 })).id;
      }
      const ctx = { kind: "project", id, name: "Promotion probe", referenceId: "astryx" };
      const binding = real.runtime.bindingFor(ctx);
      const base = real.context.scopedStore(localStorage, ctx);
      const key = `${proto.prefixOf(id)}promotions`;
      // What a designer can do in the editor without resolving anything the block gate asks for: empty the one
      // example's list of actions, so that example draws no block button and the draft's own check passes.
      {
        const first = await real.runtime.loadLibrary(base, { binding });
        const edited = await real.authoring.editDraft(first, first.library.entries.flatMap((e) => e.versions).find((v) => v.id.startsWith("records-table") && v.status === "draft").id, 1, (draft) => { draft.scenarios[0].data.actions = []; }, base);
        if (!edited.ok) throw new Error(edited.reason);
      }
      if (change === "REMOVE") localStorage.removeItem(key);
      else if (change && change !== "THROW") localStorage.setItem(key, eval(change)(key, localStorage.getItem(key)));
      // The store the workspace would use, except that one key throws when asked for.
      const store = change === "THROW" ? { ...base, project: base.project, get length() { return base.length; }, key: (i) => base.key(i), removeItem: (k) => base.removeItem(k), setItem: (k, v) => base.setItem(k, v), getItem: (k) => { if (String(k).endsWith("promotions")) throw new DOMException("simulated", "SecurityError"); return base.getItem(k); } } : base;
      const status = real.storage.readRecord("promotions", store).status;
      const loaded = await real.runtime.loadLibrary(store, { binding });
      const draft = loaded.library.entries.flatMap((e) => e.versions).find((v) => v.id.startsWith("records-table") && v.status === "draft");
      const promotion = real.runtime.promotionOf(loaded, draft.id);
      const blockers = await real.runtime.promotionBlockers(loaded, draft);
      // The real approval path: a governor for this binding, the checks, the device authority in IndexedDB.
      const governor = await real.runtime.governorFor("none", real.runtime.buildToolchain(), "0.9.1", binding);
      const check = await real.runtime.checkVersion(governor, draft, store);
      const authority = await real.authority.browserAuthority(store, real.context.authorityDatabase(ctx));
      const approved = await real.authoring.approveVersion(loaded, governor, draft.id, draft.version, check, store, authority);
      const after = real.storage.readRecord("versions", base).value.approved.some((c) => c.id === draft.id);
      const record = authority.available ? await authority.read() : null;
      const protocolApproved = JSON.stringify(record ?? {}).includes(draft.id);
      // The correction, as a wrapper: a record whose state cannot be established blocks; "ok" and "missing" do not.
      const corrected = status === "malformed" || status === "incompatible" || status === "unavailable" ? ["Whether this composition came from a block cannot be established on this device, so it cannot be approved."] : blockers;
      const ordinary = loaded.library.entries.flatMap((e) => e.versions).find((v) => v.id === "conversion-review");
      const ordinaryNow = await real.runtime.promotionBlockers(loaded, ordinary);
      const ordinaryCorrected = status === "malformed" || status === "incompatible" || status === "unavailable" ? 1 : ordinaryNow.length;
      return { status, checkPasses: !!check.approval, protocolApproved, entry: promotion ? "known" : "none", blockers: blockers.length, first: blockers[0]?.slice(0, 60), approved: approved.ok ? "APPROVED" : `refused: ${approved.reason.slice(0, 96)}`, finalizedStored: after, authorityAvailable: authority.available, corrected: corrected.length, ordinaryNow: ordinaryNow.length, ordinaryCorrected, warnings: loaded.issues.filter((i) => /promot/i.test(i.message ?? String(i))).length };
    }, { change, origin });
    log(`${label}: read status ${r.status}; loader's entry for the promoted draft: ${r.entry}; the draft's own check passes ${r.checkPasses}; gate blockers ${r.blockers}${r.first ? ` ("${r.first}…")` : ""}; real approveVersion → ${r.approved}; finalized and stored ${r.finalizedStored}; named in the device authority's approvals ${r.protocolApproved}; loader issues that mention promotion ${r.warnings}`);
    log(`    with the proposed correction: blockers for the promoted draft ${r.corrected}; for an ordinary draft in the same project ${r.ordinaryNow} now → ${r.ordinaryCorrected}`);
    await context.close();
  }
}

/* ---- a later promotion write over a malformed record ------------------------------------------------- */
{
  const context = await browser.newContext();
  await serve(context);
  const page = await tab(context, log);
  const r = await page.evaluate(async () => {
    const made = await proto.seed({ reference: "astryx", name: "Promotion probe", fixture: true, journeys: 1 });
    const ctx = { kind: "project", id: made.id, name: "Promotion probe", referenceId: "astryx" };
    const binding = real.runtime.bindingFor(ctx);
    const store = real.context.scopedStore(localStorage, ctx);
    const key = `${proto.prefixOf(made.id)}promotions`;
    const original = localStorage.getItem(key);
    localStorage.setItem(key, original.slice(0, 40));
    const out = { before: real.storage.readRecord("promotions", store).status };
    let loaded = await real.runtime.loadLibrary(store, { binding });
    const blocks = await real.runtime.promotableBlocks(binding);
    const other = blocks.find((b) => b.id !== "records-table") ?? blocks[0];
    const p1 = await real.authoring.promoteBlockDraft(loaded, other, binding.label, store);
    out.promote1 = p1.ok ? `ok${p1.warning ? ` (warning: ${p1.warning})` : ""}` : p1.reason;
    const after1 = JSON.parse(localStorage.getItem(key));
    out.live1 = after1.data.promoted.map((p) => p.block);
    out.preserved1 = localStorage.getItem(`${key}.preserved`) === original.slice(0, 40);
    out.originalEntrySurvivesInLiveRecord = after1.data.promoted.some((p) => p.block === "records-table");
    // The record is damaged a second time, and another promotion is written.
    localStorage.setItem(key, "{again");
    loaded = await real.runtime.loadLibrary(store, { binding });
    const p2 = await real.authoring.promoteBlockDraft(loaded, other, binding.label, store);
    out.promote2 = p2.ok ? "ok" : p2.reason;
    out.live2 = JSON.parse(localStorage.getItem(key)).data.promoted.length;
    out.preserved2StillTheFirst = localStorage.getItem(`${key}.preserved`) === original.slice(0, 40);
    // Incompatible: what the promote does.
    localStorage.setItem(key, JSON.stringify({ schema: "composer.experimental.workspace/promotions", version: 2, data: {} }));
    loaded = await real.runtime.loadLibrary(store, { binding });
    const p3 = await real.authoring.promoteBlockDraft(loaded, other, binding.label, store);
    out.promote3 = p3.ok ? `ok${p3.warning ? ` (warning: ${p3.warning})` : ""}` : p3.reason;
    out.live3Version = JSON.parse(localStorage.getItem(key)).version;
    out.blockUsed = other.id;
    return out;
  });
  log(`--- a later promotion write ---`);
  log(`record cut short (status ${r.before}); promoting another block (${r.blockUsed}) → ${r.promote1}; the live record now lists ${JSON.stringify(r.live1)}; the first promotion's entry is in the live record ${r.originalEntrySurvivesInLiveRecord}; the damaged text was copied to .preserved ${r.preserved1}`);
  log(`damaged a second time; promoting again → ${r.promote2}; live record entries ${r.live2}; .preserved still holds the first damaged text (the second was overwritten with no copy) ${r.preserved2StillTheFirst}`);
  log(`envelope version 2; promoting → ${r.promote3}; the stored record's version is still ${r.live3Version}`);
  await context.close();
}

/* ---- a restore interrupted around its promotion record ------------------------------------------------ */
{
  const context = await browser.newContext();
  await serve(context);
  const page = await tab(context, log);
  const r = await page.evaluate(async () => {
    const made = await proto.seed({ reference: "astryx", name: "Promotion probe", fixture: true, journeys: 1 });
    const text = (await proto.prepare(made.id, "2026-12-16T00:00:00.000Z")).text;
    const seen = [];
    const o = await proto.restore(text, { settleMs: 0, hook: (s, id) => { const has = (k) => localStorage.getItem(`${proto.prefixOf(id)}${k}`) !== null; seen.push(`${s}: promotions ${has("promotions") ? "written" : "absent"}, versions ${has("versions") ? "written" : "absent"}, drafts ${has("drafts") ? "written" : "absent"}, listed ${proto.registryState(id) === "listed"}`); } });
    return { seen, outcome: o.outcome };
  });
  log(`--- the order a restore writes in (prototype) ---`);
  for (const s of r.seen) log(`before ${s}`);
  log(`outcome ${r.outcome}`);
  await context.close();
}
await browser.close();
done();
