// Experiment 7: three things the acceptance matrix asks of an actual browser. (A) A copy saved by a build with the
// real pre-F2 shadcn/ui, restored here, and saved again. (B) A project with an approval made on this device, saved and
// restored into the same browser: what arrives and what does not. (C) Ids shared with the Sample.
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("07-release-approval-isolation");
const browser = await chromium.launch();
log(`Chromium ${browser.version()}.`);
const context = await browser.newContext();
await serve(context);
const page = await tab(context, log);

/* ---- A. the real F2 difference ------------------------------------------------------------------------ */
{
  const r = await page.evaluate(async () => {
    const apply = (doc, ops) => { const out = JSON.parse(JSON.stringify(doc)); for (const { op, path, value } of ops) { const parent = path.slice(0, -1).reduce((o, k) => o[k], out); const key = path[path.length - 1]; if (op === "remove") delete parent[key]; else parent[key] = JSON.parse(JSON.stringify(value)); } return out; };
    const now = real.runtime.bindingFor({ kind: "project", id: "x", name: "", referenceId: "shadcn" });
    const contract = apply(now.contract, fixtures.preF2Reverse.contract.operations);
    const profile = apply(now.profile, fixtures.preF2Reverse.profile.operations);
    const file = { ...real.portability.buildProjectExport({ name: "Saved before F2", description: "", vocab: { contract, profile, previewRegistry: "shadcn" }, exportedAt: "2026-11-01T00:00:00.000Z", flows: [] }), compositions: fixtures.preF2Section };
    const o = await proto.restore(JSON.stringify(file), { settleMs: 0 });
    if (o.outcome !== "restored") return { o };
    const again = await proto.prepare(o.id, "2026-12-16T00:00:00.000Z");
    const section = JSON.parse(again.text).compositions;
    // restored once more from the second copy, and saved a third time
    const o2 = await proto.restore(again.text, { settleMs: 0 });
    const third = JSON.parse((await proto.prepare(o2.id, "2026-12-17T00:00:00.000Z")).text).compositions;
    return { outcome: o.outcome, record: { base: o.record.base, release: o.record.release, refused: o.record.refused.length, versions: o.record.compositions.flatMap((c) => c.versions.map((v) => `${c.composition}@${v.version}:${v.finalized ? "finalized" : "draft"}:${v.opens ? "opens" : "does not open"}`)) }, resaved: { baseSha256: section.baseSha256, previousBases: section.previousBases, incomplete: section.previousBasesIncomplete ?? false, qualifications: again.summary.qualifications }, second: { base: o2.record.base, release: o2.record.release }, third: { baseSha256: third.baseSha256, previousBases: third.previousBases } };
  });
  const s = (h) => (typeof h === "string" ? h.slice(0, 12) : h);
  log(`A1 a copy saved with the pre-F2 shadcn/ui (base ${s(r.record.base.file)}), restored here (base ${s(r.record.base.here)}): ${r.outcome}; release ${JSON.stringify(r.record.release)}; refused ${r.record.refused}; versions ${JSON.stringify(r.record.versions)}`);
  log(`A2 saved again from the restored project: baseSha256 ${s(r.resaved.baseSha256)}; previousBases ${JSON.stringify(r.resaved.previousBases.map(s))}; incomplete ${r.resaved.incomplete}; qualifications ${JSON.stringify(r.resaved.qualifications)}`);
  log(`A3 that second copy restored here: release ${JSON.stringify(r.second.release)}; record base previous ${JSON.stringify(r.second.base.previous.map(s))}; saved a third time: baseSha256 ${s(r.third.baseSha256)}; previousBases ${JSON.stringify(r.third.previousBases.map(s))}`);
}

/* ---- B and C. an approval made here does not travel, even inside one browser --------------------------- */
{
  const r = await page.evaluate(async () => {
    const made = await proto.seed({ reference: "astryx", name: "Has an approval", fixture: true, journeys: 1 });
    const ctxA = { kind: "project", id: made.id, name: "Has an approval", referenceId: "astryx" };
    const binding = real.runtime.bindingFor(ctxA);
    const storeA = real.context.scopedStore(localStorage, ctxA);
    let loadedA = await real.runtime.loadLibrary(storeA, { binding });
    const governor = await real.runtime.governorFor("none", real.runtime.buildToolchain(), "0.9.1", binding);
    const draft = loadedA.library.get("conversion-review", 1);
    const check = await real.runtime.checkVersion(governor, draft, storeA);
    const authorityA = await real.authority.browserAuthority(storeA, real.context.authorityDatabase(ctxA));
    const approved = await real.authoring.approveVersion(loadedA, governor, "conversion-review", 1, check, storeA, authorityA);
    const recordA = await authorityA.read();
    const keysA = Object.keys(localStorage).filter((k) => k.startsWith(proto.prefixOf(made.id))).map((k) => k.split(".").pop()).sort();
    // Save and restore in the same browser.
    const prepared = await proto.prepare(made.id, "2026-12-16T00:00:00.000Z");
    const text = prepared.text;
    const forbidden = ["compositionSha256", "interactionSha256", "toolchainSha256", "withdrawn", "checkedAt", "approvedAt", "messageVersion"].filter((w) => text.includes(w));
    const o = await proto.restore(text, { settleMs: 0 });
    const ctxB = { kind: "project", id: o.id, name: "Has an approval", referenceId: "astryx" };
    const storeB = real.context.scopedStore(localStorage, ctxB);
    const keysB = Object.keys(localStorage).filter((k) => k.startsWith(proto.prefixOf(o.id))).map((k) => k.split(".").pop()).sort();
    const databasesBefore = (await indexedDB.databases()).map((d) => d.name);
    const loadedB = await real.runtime.loadLibrary(storeB, { binding });
    const v = loadedB.library.get("conversion-review", 1);
    const same = JSON.stringify(v) === JSON.stringify(approved.ok ? approved.approved : null);
    // Only now is project B's authority opened, as its Compositions page would: what does it hold?
    const authorityB = await real.authority.browserAuthority(storeB, real.context.authorityDatabase(ctxB));
    const recordB = await authorityB.read();
    const sample = await real.runtime.loadLibrary(localStorage, {});
    const sampleHotel = sample.library.get("hotel-search", 1);
    const mine = loadedB.library.get("hotel-search", 1);
    return {
      approved: approved.ok, approvedInA: JSON.stringify(recordA).includes("conversion-review"), keysA, savedCounts: { finalized: prepared.summary.finalized, drafts: prepared.summary.drafts }, forbidden,
      outcome: o.outcome, keysB, databasesBeforeOpeningB: databasesBefore.map((n) => n.replace(made.id, "<A>").replace(o.id, "<B>")), statusInB: v?.status, sameDefinition: same, ownProject: real.runtime.ownProject(loadedB), originInB: real.runtime.originOf(loadedB, "conversion-review@1"),
      authorityB: JSON.stringify(recordB).includes("conversion-review") ? "names conversion-review" : "holds no approval of it", approvalsRecordB: localStorage.getItem(`${proto.prefixOf(o.id)}approvals`) === null ? "absent" : "present", authorizationRecordB: localStorage.getItem(`${proto.prefixOf(o.id)}authorization`) === null ? "absent" : "present",
      stillApprovedInA: JSON.stringify(await authorityA.read()).includes("conversion-review"),
      sample: { sameIdAsSample: !!sampleHotel && !!mine, sampleOrigin: real.runtime.originOf(sample, "hotel-search@1"), mineOrigin: real.runtime.originOf(loadedB, "hotel-search@1"), sampleOwn: real.runtime.ownProject(sample), sampleKeysTouched: Object.keys(localStorage).filter((k) => k.startsWith("composer.experimental.workspace.") && !k.includes(".project.") && !k.endsWith("onboarding")).length },
    };
  });
  log(`B1 in project A, conversion-review v1 was approved on this device by the real path: ${r.approved}; A's device authority names it ${r.approvedInA}; A's records: ${JSON.stringify(r.keysA)}`);
  log(`B2 A saved: finalized ${r.savedCounts.finalized}, drafts ${r.savedCounts.drafts}; approval or check words found in the file text: ${JSON.stringify(r.forbidden)}`);
  log(`B3 the copy restored in the same browser as project B: ${r.outcome}; B's records: ${JSON.stringify(r.keysB)}; IndexedDB databases before B's Compositions is opened: ${JSON.stringify(r.databasesBeforeOpeningB)}`);
  log(`B4 in B, conversion-review v1: stored status "${r.statusInB}" (finalized content), identical definition to A's ${r.sameDefinition}; own project ${r.ownProject}; origin "${r.originInB}"; B's device authority ${r.authorityB}; B's approvals record ${r.approvalsRecordB}; B's authorization (withdrawal) record ${r.authorizationRecordB}; A's approval still recorded ${r.stillApprovedInA}`);
  log(`C1 hotel-search v1 exists in the Sample and in B: ${r.sample.sameIdAsSample}; the Sample's origin for it "${r.sample.sampleOrigin}" (own project ${r.sample.sampleOwn}); B's origin for it "${r.sample.mineOrigin}"; Sample-scope records written by seeding, saving or restoring: ${r.sample.sampleKeysTouched}`);
}
await browser.close();
done();
