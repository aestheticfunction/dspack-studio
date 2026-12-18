// Experiment 4 (checkpoints 4 and 5): journals, liveness, interruption and rollback, with real tabs that are paused,
// closed, reloaded, crashed and killed part-way through a restore.
import { chromium, serve, tab, recorder, ORIGIN } from "./harness.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const { log, done } = recorder("04-journals-and-interruption");
const browser = await chromium.launch();
log(`Chromium ${browser.version()} (headless, Linux).`);

const maker = await browser.newContext();
await serve(maker);
const mp = await tab(maker, log);
const FILE = await mp.evaluate(async () => { const { id } = await proto.seed({ reference: "astryx", name: "Astryx copy", fixture: true, journeys: 1 }); return (await proto.prepare(id, "2026-12-16T00:00:00.000Z")).text; });
await maker.close();

/** Starts a restore in `page` that stops before `step` and waits. Resolves once it is waiting. */
const pausedAt = async (page, step) => {
  await page.evaluate(() => { globalThis.gate = {}; globalThis.gate.promise = new Promise((r) => (globalThis.gate.open = r)); globalThis.reached = null; globalThis.result = null; });
  page.evaluate(async ({ text, step }) => { globalThis.result = await proto.restore(text, { settleMs: 30, hook: async (s, id) => { if (s === step) { globalThis.reached = id; await globalThis.gate.promise; } } }); }, { text: FILE, step }).catch(() => undefined);
  await page.waitForFunction(() => globalThis.reached !== null);
  return page.evaluate(() => globalThis.reached);
};
const stateOf = (page, id) => page.evaluate(async (id) => {
  const j = proto.readJournal(id);
  const held = (await navigator.locks.query()).held.map((l) => l.name);
  return { registry: proto.registryState(id), journal: typeof j === "string" ? j : j.stage, keys: proto.payloadKeys(id).filter((k) => localStorage.getItem(k) !== null).length, lockHeld: held.includes(proto.lockName(id)) };
}, id);
const fmt = (s) => `registry ${s.registry}, journal ${s.journal}, ${s.keys} payload keys, lock held ${s.lockHeld}`;
const two = async () => { const context = await browser.newContext(); await serve(context); return { context, a: await tab(context, log), b: await tab(context, log) }; };

/* ---- A. another tab looks at a restore in progress --------------------------------------------------- */
{
  const { context, a, b } = await two();
  const id = await pausedAt(a, "record");
  const seen = await b.evaluate(async (id) => ({ listed: real.projects.listProjects().some((p) => p.id === id), getProject: real.projects.getProject(id) === null ? "null" : "a project", swept: await proto.sweep() }), id);
  log(`A1 a restore waiting before "record" (payload written, not listed), seen from another tab: ${fmt(await stateOf(b, id))}; listProjects includes it ${seen.listed}; getProject → ${seen.getProject}; sweep → ${JSON.stringify(seen.swept.map((f) => ({ state: f.state, action: f.action })))}`);
  await a.evaluate(() => globalThis.gate.open());
  await a.waitForFunction(() => globalThis.result !== null);
  log(`A2 let go, it finished: ${JSON.stringify(await a.evaluate(() => ({ outcome: globalThis.result.outcome, journal: globalThis.result.journal })))}; ${fmt(await stateOf(b, id))}`);
  await context.close();
}
{
  // The contrast: a cleaner that trusts an age threshold alone.
  const { context, a, b } = await two();
  const id = await pausedAt(a, "record");
  const naive = await b.evaluate(() => proto.naiveSweep(0, Date.now() + 60 * 60 * 1000));
  const after = await stateOf(b, id);
  await a.evaluate(() => globalThis.gate.open());
  await a.waitForFunction(() => globalThis.result !== null);
  const r = await a.evaluate(() => ({ outcome: globalThis.result.outcome, stage: globalThis.result.stage, reason: globalThis.result.reason }));
  log(`A3 CONTRAST a cleaner using only an age threshold, run from another tab against the same waiting restore (its journal dated an hour old): ${JSON.stringify(naive)}; then ${fmt(after)}; the restore, let go, ended ${JSON.stringify(r)}; ${fmt(await stateOf(b, id))}`);
  await context.close();
}

/* ---- B. the restoring tab is closed at each point ---------------------------------------------------- */
for (const step of ["vocab", "drafts", "record", "verify", "commit", "after-commit", "settle", "journal-remove"]) {
  const { context, a, b } = await two();
  const id = await pausedAt(a, step);
  const before = await stateOf(b, id);
  const t0 = Date.now();
  await a.close();
  // How long until the dead tab's lock can be taken.
  const freed = await b.evaluate(async (name) => { const t = performance.now(); for (;;) { const got = await navigator.locks.request(name, { ifAvailable: true }, async (l) => l !== null); if (got) return performance.now() - t; await new Promise((r) => setTimeout(r, 1)); } }, `composer.experimental.restore.${id}`);
  const swept = await b.evaluate(async () => (await proto.sweep()).map((f) => ({ state: f.state, action: f.action })));
  const mid = await stateOf(b, id);
  let end = "";
  if (swept[0]?.state === "staged-not-listed") {
    const fin = await b.evaluate(async (id) => { const status = proto.finish(id); const p = real.projects.getProject(id); const context = { kind: "project", id, name: p.name, referenceId: p.source.compositions.reference }; const lib = await real.runtime.loadLibrary(real.context.scopedStore(localStorage, context), { binding: real.runtime.bindingFor(context) }); return { status, versions: lib.library.entries.flatMap((e) => e.versions).length, issues: lib.issues.length }; }, id);
    end = `; the designer's "finish" → addProjectEntry ${fin.status}; it then opens with ${fin.versions} versions and ${fin.issues} issues; ${fmt(await stateOf(b, id))}`;
  }
  log(`B REAL tab closed while waiting before "${step}": before ${fmt(before)}; lock free ${freed.toFixed(1)} ms after the close call (${Date.now() - t0} ms wall); sweep in the other tab → ${JSON.stringify(swept)}; then ${fmt(mid)}${end}`);
  await context.close();
}

/* ---- C. the restoring tab is reloaded, and sweeps on its own start ----------------------------------- */
for (const step of ["drafts", "commit", "after-commit"]) {
  const context = await browser.newContext();
  await serve(context);
  const a = await tab(context, log);
  const id = await pausedAt(a, step);
  await a.reload();
  await a.waitForFunction(() => !!globalThis.proto);
  const swept = await a.evaluate(async () => (await proto.sweep()).map((f) => ({ state: f.state, action: f.action })));
  log(`C REAL tab reloaded while waiting before "${step}"; the reloaded tab's own sweep → ${JSON.stringify(swept)}; ${fmt(await stateOf(a, id))}`);
  await context.close();
}

/* ---- D. the renderer crashes -------------------------------------------------------------------------- */
for (const step of ["drafts", "commit"]) {
  const { context, a, b } = await two();
  const id = await pausedAt(a, step);
  let crashed = false;
  a.on("crash", () => (crashed = true));
  await a.goto("chrome://crash").catch(() => undefined);
  await b.waitForTimeout(300);
  const swept = await b.evaluate(async () => (await proto.sweep()).map((f) => ({ state: f.state, action: f.action })));
  log(`D REAL renderer crashed (chrome://crash; crash event ${crashed}) while waiting before "${step}"; sweep in the other tab → ${JSON.stringify(swept)}; ${fmt(await stateOf(b, id))}`);
  await context.close();
}

/* ---- E. cleanup must not touch what it has no right to ------------------------------------------------ */
{
  const { context, a, b } = await two();
  const r = await a.evaluate(async (text) => {
    const journal = (id, stage, startedAt = "2020-01-01T00:00:00.000Z") => localStorage.setItem(proto.journalKey(id), JSON.stringify({ schema: "composer.experimental.workspace/restoring", version: 1, data: { id, name: "x", startedAt, stage } }));
    const done = await proto.restore(text, { settleMs: 0 });
    const keysOf = (id) => proto.payloadKeys(id).filter((k) => localStorage.getItem(k) !== null).length;
    const out = {};
    // 1. A journal left on a project that is listed (years old, saying "staging").
    journal(done.id, "staging");
    const before = keysOf(done.id);
    out.listed = { swept: (await proto.sweep()).map((f) => [f.state, f.action]), keysBefore: before, keysAfter: keysOf(done.id), registry: proto.registryState(done.id) };
    // 2. A journal naming a project made the ordinary way.
    const ordinary = await proto.seed({ reference: "astryx", name: "Ordinary", fixture: true, journeys: 1 });
    journal(ordinary.id, "staging");
    const ob = keysOf(ordinary.id);
    out.ordinary = { swept: (await proto.sweep()).map((f) => [f.state, f.action]), keysBefore: ob, keysAfter: keysOf(ordinary.id) };
    // 3. Content of an id with no journal and no registry entry (what an older build's delete leaves): never looked at.
    const orphan = "orphan-1";
    localStorage.setItem(`${proto.prefixOf(orphan)}drafts`, "{}");
    out.orphanNoJournal = { swept: (await proto.sweep()).length, kept: localStorage.getItem(`${proto.prefixOf(orphan)}drafts`) !== null };
    // 4. A journal that cannot be read.
    localStorage.setItem(proto.journalKey("garbled-1"), "{not json");
    localStorage.setItem(`${proto.prefixOf("garbled-1")}drafts`, "{}");
    out.garbled = { swept: (await proto.sweep()).map((f) => [f.state, f.action]), kept: localStorage.getItem(`${proto.prefixOf("garbled-1")}drafts`) !== null };
    localStorage.removeItem(proto.journalKey("garbled-1"));
    // 5. The registry cannot be read: nothing is deleted, even for a journal that says "staging".
    journal("unknown-1", "staging");
    localStorage.setItem(`${proto.prefixOf("unknown-1")}drafts`, "{}");
    const saved = localStorage.getItem("composer.projects.v1");
    localStorage.setItem("composer.projects.v1", "{not a list");
    out.unreadable = { swept: (await proto.sweep()).map((f) => [f.state, f.action]), kept: localStorage.getItem(`${proto.prefixOf("unknown-1")}drafts`) !== null, restoreNow: (await proto.restore(text, { settleMs: 0 })).reason };
    localStorage.setItem("composer.projects.v1", saved);
    // 6. An id that is the beginning of another id.
    journal("abc", "staging");
    localStorage.setItem(`${proto.prefixOf("abc")}drafts`, "{}");
    localStorage.setItem(`${proto.prefixOf("abc-2")}drafts`, "{}");
    localStorage.setItem(`composer.project.vocab.abc-2`, "{}");
    await proto.sweep();
    out.prefix = { abcRemoved: localStorage.getItem(`${proto.prefixOf("abc")}drafts`) === null, abc2Kept: localStorage.getItem(`${proto.prefixOf("abc-2")}drafts`) !== null && localStorage.getItem(`composer.project.vocab.abc-2`) !== null };
    // 7. No Web Locks: nothing is deleted on this tab's judgement.
    journal("nolock-1", "staging");
    localStorage.setItem(`${proto.prefixOf("nolock-1")}drafts`, "{}");
    out.noLocks = { swept: (await proto.sweep({ lock: false })).filter((f) => f.id === "nolock-1").map((f) => [f.state, f.action]), kept: localStorage.getItem(`${proto.prefixOf("nolock-1")}drafts`) !== null };
    return out;
  }, FILE);
  log(`E1 a stale journal (stage "staging", dated 2020) on a LISTED restored project: sweep → ${JSON.stringify(r.listed.swept)}; payload keys ${r.listed.keysBefore} → ${r.listed.keysAfter}; registry ${r.listed.registry}`);
  log(`E2 the same on a project made the ordinary way: sweep → ${JSON.stringify(r.ordinary.swept)}; its keys ${r.ordinary.keysBefore} → ${r.ordinary.keysAfter}`);
  log(`E3 content under an unlisted id with no journal: journals swept ${r.orphanNoJournal.swept}; content kept ${r.orphanNoJournal.kept}`);
  log(`E4 a journal that is not readable: sweep → ${JSON.stringify(r.garbled.swept)}; content kept ${r.garbled.kept}`);
  log(`E5 the registry is not readable: sweep → ${JSON.stringify(r.unreadable.swept)}; content kept ${r.unreadable.kept}; a new restore then → "${r.unreadable.restoreNow}"`);
  log(`E6 ids "abc" (interrupted) and "abc-2" (another project): "abc" removed ${r.prefix.abcRemoved}; "abc-2" kept ${r.prefix.abc2Kept}`);
  log(`E7 without the Web Locks API: sweep → ${JSON.stringify(r.noLocks.swept)}; content kept ${r.noLocks.kept}`);
  await context.close();
}

/* ---- F. retry after a failure, and after an interruption ---------------------------------------------- */
{
  const { context, a, b } = await two();
  const stuck = await pausedAt(a, "commit");
  await a.close();
  const r = await b.evaluate(async (text) => {
    const first = await proto.sweep();
    const again = await proto.restore(text, { settleMs: 0 });
    const third = await proto.restore(text, { settleMs: 0 });
    const names = real.projects.listProjects().map((p) => p.name);
    const second = await proto.sweep();
    const removed = proto.rollback(first[0].id);
    return { first: first.map((f) => [f.state, f.action]), again: again.outcome, third: third.outcome, distinct: new Set([first[0].id, again.id, third.id]).size, names, second: second.map((f) => [f.state, f.action]), removed: { left: removed.left.length, journal: removed.journal }, listedAfter: real.projects.listProjects().length, keysOfRetries: [again.id, third.id].map((id) => proto.payloadKeys(id).filter((k) => localStorage.getItem(k) !== null).length) };
  }, FILE);
  log(`F REAL a restore interrupted before its commit, then the same file restored twice more from another tab: sweep → ${JSON.stringify(r.first)}; retries → ${r.again}, ${r.third}; ${r.distinct} distinct ids; names listed ${JSON.stringify(r.names)}; sweep again → ${JSON.stringify(r.second)}; "remove what was copied" for the interrupted one → ${JSON.stringify(r.removed)}; projects listed ${r.listedAfter}; payload keys of the two retries ${JSON.stringify(r.keysOfRetries)} (untouched)`);
  await context.close();
}
await browser.close();

/* ---- G. the whole browser is killed (a real profile on disk) ------------------------------------------ */
for (const [label, when, wait] of [["killed while waiting before the commit", "commit", 0], ["killed after waiting 10 s before the commit", "commit", 10000], ["killed immediately after the restore reported restored", null, 0], ["killed 2 s after the restore reported restored", null, 2000], ["killed 4 s after the restore reported restored", null, 4000], ["killed 5 s after the restore reported restored", null, 5000], ["killed 6 s after the restore reported restored", null, 6000], ["killed 8 s after the restore reported restored", null, 8000]]) {
  const dir = mkdtempSync(path.join(tmpdir(), "a63-profile-"));
  let context = await chromium.launchPersistentContext(dir);
  await serve(context);
  let page = await tab(context, log);
  let id;
  if (when) id = await pausedAt(page, when);
  else id = await page.evaluate(async (text) => (await proto.restore(text, { settleMs: 30 })).id, FILE);
  const before = await stateOf(page, id);
  if (wait) await page.waitForTimeout(wait);
  const pids = execFileSync("pgrep", ["-f", dir]).toString().trim().split("\n");
  for (const pid of pids) { try { process.kill(Number(pid), "SIGKILL"); } catch {} }
  await context.close().catch(() => undefined);
  await new Promise((r) => setTimeout(r, 500));
  context = await chromium.launchPersistentContext(dir);
  await serve(context);
  page = await tab(context, log);
  const after = await stateOf(page, id);
  const swept = await page.evaluate(async () => (await proto.sweep()).map((f) => ({ state: f.state, action: f.action })));
  const unlisted = await page.evaluate(() => proto.unlistedRestored().length);
  log(`G REAL browser ${label} (SIGKILL to ${pids.length} processes), then started again on the same profile: before ${fmt(before)}; after restart ${fmt(after)}; sweep → ${JSON.stringify(swept)}; restore records with no listed project ${unlisted}; ${fmt(await stateOf(page, id))}`);
  await context.close();
  rmSync(dir, { recursive: true, force: true });
}
done();
