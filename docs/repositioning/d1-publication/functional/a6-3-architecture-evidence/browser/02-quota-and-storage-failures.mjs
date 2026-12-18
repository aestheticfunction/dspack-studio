// Experiment 2 (checkpoint 1): what this Chromium actually does when localStorage is full, refused or changed under a
// restore. Every line says whether the failure was REAL (the browser refused) or SIMULATED (a patched Storage method).
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("02-quota-and-storage-failures");
const browser = await chromium.launch();
log(`Chromium ${browser.version()} (headless, Linux). One browser, one platform: not a statement about any other.`);

const fresh = async () => {
  const context = await browser.newContext();
  await serve(context);
  return { context, page: await tab(context, log) };
};
/** In the page: fill localStorage to the brim with filler keys (real quota), leaving at most `leave` code units free. */
const FILL = `(leave = 0) => {
  let n = 0;
  let chunk = 1 << 20;
  let total = 0;
  while (chunk >= 1) {
    try {
      localStorage.setItem("filler." + n, "x".repeat(chunk));
      total += chunk + ("filler." + n).length;
      n++;
    } catch (e) {
      chunk = Math.floor(chunk / 2);
    }
  }
  if (leave > 0) {
    // free the last filler and write it back shorter
    const k = "filler." + (n - 1);
    const v = localStorage.getItem(k);
    localStorage.removeItem(k);
    if (v.length > leave) localStorage.setItem(k, v.slice(leave));
  }
  return { fillers: n, units: total };
}`;

/* ---- A. the quota itself --------------------------------------------------------------------------- */
{
  const { context, page } = await fresh();
  const q = await page.evaluate(`(() => {
    const out = {};
    let err = null;
    let size = 0;
    let chunk = 1 << 20;
    let n = 0;
    while (chunk >= 1) {
      try { localStorage.setItem("q." + n, "x".repeat(chunk)); size += chunk + ("q." + n).length; n++; }
      catch (e) { err = e; chunk = Math.floor(chunk / 2); }
    }
    out.unitsHeld = size;
    out.keys = n;
    out.error = { name: err.name, code: err.code, message: err.message, isDOMException: err instanceof DOMException };
    // A failed overwrite: does the old value survive?
    const before = localStorage.getItem("q.0").length;
    let threw = false;
    try { localStorage.setItem("q.0", "y".repeat(before + 4096)); } catch { threw = true; }
    out.failedOverwrite = { threw, oldValueKept: localStorage.getItem("q.0").length === before && localStorage.getItem("q.0")[0] === "x" };
    // Shrinking and removing at the limit.
    let shrink = true; try { localStorage.setItem("q.0", "x".repeat(before - 10)); } catch { shrink = false; }
    let remove = true; try { localStorage.removeItem("q.1"); } catch { remove = false; }
    out.atLimit = { shrinkingWriteSucceeds: shrink, removeSucceeds: remove, removedReadsNull: localStorage.getItem("q.1") === null };
    // Non-ASCII: is the limit in code units or in bytes of some encoding?
    localStorage.clear();
    let wide = 0; chunk = 1 << 20; n = 0;
    while (chunk >= 1) { try { localStorage.setItem("w." + n, "\\u4e2d".repeat(chunk)); wide += chunk + ("w." + n).length; n++; } catch { chunk = Math.floor(chunk / 2); } }
    out.unitsHeldWide = wide;
    localStorage.clear();
    return out;
  })()`);
  log(`A1 REAL quota: ${q.unitsHeld} UTF-16 code units held in ${q.keys} keys before the first refusal that could not be made smaller (keys counted); with CJK text ${q.unitsHeldWide}`);
  log(`A2 REAL refusal: name ${q.error.name}, code ${q.error.code}, DOMException ${q.error.isDOMException}, message "${q.error.message}"`);
  log(`A3 REAL failed overwrite: threw ${q.failedOverwrite.threw}; the old value is kept ${q.failedOverwrite.oldValueKept}`);
  log(`A4 REAL at the limit: a shrinking write succeeds ${q.atLimit.shrinkingWriteSucceeds}; removeItem succeeds ${q.atLimit.removeSucceeds} and the key then reads null ${q.atLimit.removedReadsNull}`);
  const est = await page.evaluate(async () => (navigator.storage?.estimate ? await navigator.storage.estimate() : null));
  log(`A5 navigator.storage.estimate() in this context: ${JSON.stringify(est)} (covers IndexedDB and caches; it does not report the localStorage limit)`);
  await context.close();
}

/* ---- files used below ------------------------------------------------------------------------------- */
const maker = await fresh();
const FILES = await maker.page.evaluate(async () => {
  const out = {};
  for (const reference of ["astryx", "shadcn"]) {
    const { id } = await proto.seed({ reference, name: `${reference} copy`, fixture: true, journeys: 1 });
    out[reference] = (await proto.prepare(id, "2026-12-16T00:00:00.000Z")).text;
  }
  return out;
});
await maker.context.close();

/* ---- B. how many restores fit ----------------------------------------------------------------------- */
for (const reference of ["shadcn", "astryx"]) {
  const { context, page } = await fresh();
  const r = await page.evaluate(async (text) => {
    let n = 0;
    let last = null;
    for (;;) {
      const o = await proto.restore(text, { settleMs: 0 });
      if (o.outcome !== "restored") { last = o; break; }
      n++;
      if (n > 400) break;
    }
    const left = last ? proto.payloadKeys(last.id).filter((k) => localStorage.getItem(k) !== null) : [];
    return { n, last: last && { outcome: last.outcome, stage: last.stage, reason: last.reason, journal: last.cleanup?.journal, left: last.cleanup?.left }, residual: left, listed: real.projects.listProjects().length, journals: proto.journalIds().length, units: Object.keys(localStorage).reduce((a, k) => a + k.length + localStorage.getItem(k).length, 0) };
  }, FILES[reference]);
  log(`B REAL ${reference} fixture copy restored ${r.n} times into an empty profile before one failed: ${JSON.stringify(r.last)}; residue of the failed id ${r.residual.length} keys; projects listed ${r.listed}; journals left ${r.journals}; ${r.units} code units in use`);
  await context.close();
}

/* ---- C. a real quota refusal at each write stage ---------------------------------------------------- */
const STEPS = ["journal", "vocab", "flows", "promotions", "versions", "drafts", "conversions", "record", "staged", "commit"];
for (const step of STEPS) {
  const { context, page } = await fresh();
  const r = await page.evaluate(async ({ text, step, FILL }) => {
    // An existing project that must be untouched whatever happens.
    const other = await proto.seed({ reference: "astryx", name: "Already here", fixture: true, journeys: 1 });
    const fill = eval(FILL);
    const snapshot = () => Object.fromEntries(Object.keys(localStorage).filter((k) => !k.startsWith("filler.")).map((k) => [k, localStorage.getItem(k)]));
    const before = snapshot();
    let filled = null;
    const o = await proto.restore(text, { settleMs: 0, hook: (s) => { if (s === step) filled = fill(0); } });
    for (const k of Object.keys(localStorage)) if (k.startsWith("filler.")) localStorage.removeItem(k);
    const after = snapshot();
    const id = o.id;
    const untouched = Object.keys(before).every((k) => before[k] === after[k]);
    const residue = Object.keys(after).filter((k) => !(k in before));
    return { outcome: o.outcome, stage: o.stage, reason: o.reason, cleanup: o.cleanup && { removed: o.cleanup.removed.length, left: o.cleanup.left, journal: o.cleanup.journal }, settled: o.settled, journal: o.journal, untouched, residue: residue.map((k) => k.replace(id, "<id>")), listedNew: proto.registryState(id), fillers: filled?.fillers };
  }, { text: FILES.shadcn, step, FILL });
  log(`C REAL storage filled to the brim just before "${step}": outcome ${r.outcome}${r.stage ? ` at ${r.stage} (${r.reason})` : ""}; cleanup ${JSON.stringify(r.cleanup ?? null)}; new id in registry: ${r.listedNew}; existing keys untouched ${r.untouched}; keys left for the new id ${JSON.stringify(r.residue)}`);
  await context.close();
}

/* ---- D. the existing writers at the limit (REAL) ---------------------------------------------------- */
{
  const { context, page } = await fresh();
  const r = await page.evaluate(async ({ FILL }) => {
    const fill = eval(FILL);
    real.projects.createProject({ name: "Before", source: { kind: "reference", referenceId: "astryx" } });
    fill(0);
    const p = real.projects.createProject({ name: "At the limit", source: { kind: "reference", referenceId: "astryx" } });
    const created = { returnedAProject: !!p && typeof p.id === "string", listed: real.projects.listProjects().some((x) => x.id === p.id) };
    const add = real.registry.addProjectEntry({ ...p, id: "honest-1" });
    const big = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`ex.${i}`, { block: "auth-form", note: "x".repeat(200) }]));
    const direct = real.blockProv.saveBlockProvenance(p.id, big);
    const adapter = real.blocks.projectProvenanceStore(p.id).save(big);
    const scoped = real.context.scopedStore(localStorage, { kind: "project", id: p.id, name: "x", referenceId: "astryx" });
    const rec = real.storage.writeRecord("promotions", { promoted: [] }, scoped);
    return { created, add: add.ok ? "ok" : add.code, addReason: add.reason, saveVocab: real.projects.saveVocab(p.id, { contract: { a: "x".repeat(5000) }, profile: {}, previewRegistry: "astryx" }), saveFlows: real.flows.saveFlows(p.id, [{ id: "flow.f", name: "n", steps: [] }]), saveBlockProvenance: direct, adapterReturns: String(adapter), blocksKeyAfter: localStorage.getItem(real.blockProv.blockProvenanceKey(p.id)), writeRecord: rec };
  }, { FILL });
  log(`D1 REAL createProject at the limit: returned a project ${r.created.returnedAProject}; that project is listed ${r.created.listed} (the inherited W2 behaviour)`);
  log(`D2 REAL addProjectEntry at the limit: ${r.add} ("${r.addReason}")`);
  log(`D3 REAL at the limit: saveVocab ${r.saveVocab}; saveFlows ${r.saveFlows}; saveBlockProvenance ${r.saveBlockProvenance}; writeRecord ${JSON.stringify(r.writeRecord)}`);
  log(`D4 REAL the application's provenance adapter at the limit: projectProvenanceStore(id).save(map) returns ${r.adapterReturns}; the key afterwards is ${r.blocksKeyAfter === null ? "absent" : "present"} (the failure is not reported to its caller)`);
  await context.close();
}

/* ---- E. storage that is not available at all (REAL) ------------------------------------------------- */
{
  const { context, page } = await fresh();
  // An opaque origin: a sandboxed frame without allow-same-origin. Reaching for localStorage throws there.
  await page.evaluate(() => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts");
    f.id = "opaque";
    f.srcdoc = "<!doctype html><script src='http://localhost:4173/real.js'></scr" + "ipt>";
    document.body.appendChild(f);
  });
  const frame = await (await page.waitForSelector("#opaque")).contentFrame();
  await frame.waitForFunction(() => !!globalThis.proto);
  const r = await frame.evaluate(async (text) => {
    let access;
    try { void window.localStorage; access = "no error"; } catch (e) { access = `${e.name}: ${e.message}`; }
    const p = { id: "x1", name: "n", description: "", source: { kind: "imported" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 };
    const add = real.registry.addProjectEntry(p);
    const created = real.projects.createProject({ name: "n", source: { kind: "imported" } });
    const o = await proto.restore(text, { lock: false });
    let locks;
    try { locks = await navigator.locks.request("x", async () => "granted"); } catch (e) { locks = `${e.name}: ${e.message}`; }
    return { origin: self.origin, access, browserStore: real.storage.browserStore() === null ? "null" : "a store", add: add.ok ? "ok" : add.code, createProjectReturned: !!created, listed: real.projects.listProjects().length, restore: { outcome: o.outcome, stage: o.stage, reason: o.reason }, locks };
  }, FILES.astryx);
  log(`E1 REAL opaque origin (sandboxed frame, origin "${r.origin}"): window.localStorage → ${r.access}`);
  log(`E2 REAL there: browserStore() ${r.browserStore}; addProjectEntry ${r.add}; createProject returned a project ${r.createProjectReturned} with ${r.listed} listed; prototype restore ${JSON.stringify(r.restore)}; navigator.locks.request → ${r.locks}`);
  await context.close();
}

/* ---- F. storage changed by another tab during a restore (REAL, two tabs) ---------------------------- */
for (const at of ["flows", "record", "verify", "commit", "settle"]) {
  const context = await browser.newContext();
  await serve(context);
  const a = await tab(context, log);
  const b = await tab(context, log);
  await a.evaluate(() => { globalThis.gate = {}; globalThis.gate.promise = new Promise((r) => (globalThis.gate.open = r)); globalThis.reached = false; });
  const running = a.evaluate(async ({ text, at }) => {
    const o = await proto.restore(text, { settleMs: 30, hook: async (s) => { if (s === at) { globalThis.reached = true; await globalThis.gate.promise; } } });
    return { outcome: o.outcome, stage: o.stage, reason: o.reason, missing: o.missing, id: o.id, cleanup: o.cleanup && { left: o.cleanup.left, journal: o.cleanup.journal } };
  }, { text: FILES.astryx, at });
  await a.waitForFunction(() => globalThis.reached === true);
  await b.evaluate(() => localStorage.clear());
  await b.waitForTimeout(100);
  await a.evaluate(() => globalThis.gate.open());
  const o = await running;
  const state = await b.evaluate((id) => ({ registry: id ? proto.registryState(id) : "?", vocab: localStorage.getItem(`composer.project.vocab.${id}`) !== null, journal: proto.readJournal(id), keys: Object.keys(localStorage).length }), o.id);
  log(`F REAL another tab ran localStorage.clear() while the restore waited before "${at}": outcome ${JSON.stringify({ outcome: o.outcome, stage: o.stage, reason: o.reason, missing: o.missing, cleanup: o.cleanup })}; afterwards registry by id ${state.registry}, vocabulary present ${state.vocab}, journal ${typeof state.journal === "string" ? state.journal : state.journal.stage}, ${state.keys} keys in the store`);
  await context.close();
}

/* ---- G. failures the browser would not produce on request (SIMULATED by patching Storage.prototype) -- */
const SIMULATED = [
  ["the journal cannot be written (setItem throws for the journal key only)", `(S) => { const set = S.setItem; S.setItem = function (k, v) { if (String(k).endsWith(".restoring")) throw new DOMException("simulated", "QuotaExceededError"); return set.call(this, k, v); }; }`, null],
  ["a payload key reads back differently (getItem returns other text for the vocabulary key once written)", `(S) => { const get = S.getItem; S.getItem = function (k) { const v = get.call(this, k); return String(k).startsWith("composer.project.vocab.") && v !== null ? v.slice(0, Math.floor(v.length / 2)) : v; }; }`, null],
  ["block provenance cannot be written (removeItem throws for the blocks key; an empty map removes the key)", `(S) => { const rm = S.removeItem; S.removeItem = function (k) { if (String(k).startsWith("composer.project.blocks.") && globalThis.armed) throw new DOMException("simulated", "SecurityError"); return rm.call(this, k); }; globalThis.armed = true; }`, "withBlocks"],
  ["the registry write is accepted but cannot be read back (getItem throws for the registry after the commit)", `(S) => { const get = S.getItem; S.getItem = function (k) { if (k === "composer.projects.v1" && globalThis.armed) throw new DOMException("simulated", "SecurityError"); return get.call(this, k); }; globalThis.arm = "after-commit-write"; }`, "armAtCommitWrite"],
  ["the registry write throws (setItem throws for the registry)", `(S) => { const set = S.setItem; S.setItem = function (k, v) { if (k === "composer.projects.v1") throw new DOMException("simulated", "QuotaExceededError"); return set.call(this, k, v); }; }`, null],
  ["the registry write throws and the registry then cannot be read either", `(S) => { const set = S.setItem; const get = S.getItem; S.setItem = function (k, v) { if (k === "composer.projects.v1") { globalThis.armed = true; throw new DOMException("simulated", "QuotaExceededError"); } return set.call(this, k, v); }; S.getItem = function (k) { if (k === "composer.projects.v1" && globalThis.armed) throw new DOMException("simulated", "SecurityError"); return get.call(this, k); }; }`, null],
  ["rollback cannot remove a key (a draft write fails, then removeItem throws for the versions key)", `(S) => { const set = S.setItem; const rm = S.removeItem; S.setItem = function (k, v) { if (String(k).endsWith(".drafts")) throw new DOMException("simulated", "QuotaExceededError"); return set.call(this, k, v); }; S.removeItem = function (k) { if (String(k).endsWith(".versions") && !globalThis.healed) throw new DOMException("simulated", "SecurityError"); return rm.call(this, k); }; }`, "healThenSweep"],
  ["the journal cannot be removed after a confirmed commit (removeItem throws for the journal key)", `(S) => { const rm = S.removeItem; S.removeItem = function (k) { if (String(k).endsWith(".restoring") && !globalThis.healed) throw new DOMException("simulated", "SecurityError"); return rm.call(this, k); }; }`, "healThenSweep"],
  ["storage stops answering at the commit (every Storage method throws from then on)", `(S) => { for (const m of ["getItem", "setItem", "removeItem", "key"]) { const f = S[m]; S[m] = function (...a) { if (globalThis.armed) throw new DOMException("simulated", "SecurityError"); return f.apply(this, a); }; } globalThis.arm = "commit"; }`, "disarmThenSweep"],
];
for (const [name, patch, mode] of SIMULATED) {
  const { context, page } = await fresh();
  const r = await page.evaluate(async ({ text, patch, mode }) => {
    const before = await proto.seed({ reference: "astryx", name: "Already here", fixture: true });
    const rawGet = Storage.prototype.getItem;
    const snap = () => JSON.stringify([Object.keys(localStorage).filter((k) => k.includes(before.id)).sort().map((k) => [k, rawGet.call(localStorage, k)]), JSON.parse(rawGet.call(localStorage, "composer.projects.v1")).find((p) => p.id === before.id)]);
    const s0 = snap();
    let file = text;
    if (mode === "withBlocks") { const f = JSON.parse(text); f.blockProvenance = { "ex.none": { not: "a record" } }; file = JSON.stringify(f); }
    eval(patch)(Storage.prototype);
    const o = await proto.restore(file, { settleMs: 0, hook: (s) => { if (globalThis.arm === s) globalThis.armed = true; if (globalThis.arm === "after-commit-write" && s === "commit") { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const out = set.call(this, k, v); if (k === "composer.projects.v1") globalThis.armed = true; return out; }; } } });
    const first = { outcome: o.outcome, stage: o.stage, reason: o.reason, cleanup: o.cleanup && { left: o.cleanup.left.map((k) => k.split(".").pop()), journal: o.cleanup.journal }, journal: o.journal };
    globalThis.armed = false; globalThis.arm = null; globalThis.healed = true;
    const raw = (k) => Storage.prototype.getItem.call(localStorage, k);
    const mid = { registry: proto.registryState(o.id), journal: (() => { const j = proto.readJournal(o.id); return typeof j === "string" ? j : j.stage; })(), keys: proto.payloadKeys(o.id).filter((k) => raw(k) !== null).length };
    const swept = mode ? await proto.sweep() : null;
    const end = { registry: proto.registryState(o.id), journal: (() => { const j = proto.readJournal(o.id); return typeof j === "string" ? j : j.stage; })(), keys: proto.payloadKeys(o.id).filter((k) => raw(k) !== null).length };
    return { first, mid, swept: swept && swept.map((f) => ({ state: f.state, action: f.action })), end, existingUntouched: snap() === s0 };
  }, { text: FILES.astryx, patch, mode });
  log(`G SIMULATED ${name}: outcome ${JSON.stringify(r.first)}; then registry by id ${r.mid.registry}, journal ${r.mid.journal}, ${r.mid.keys} payload keys${r.swept ? `; after the fault clears, sweep → ${JSON.stringify(r.swept)}; registry ${r.end.registry}, journal ${r.end.journal}, ${r.end.keys} payload keys` : ""}; the existing project's keys unchanged ${r.existingUntouched}`);
  await context.close();
}
await browser.close();
done();
