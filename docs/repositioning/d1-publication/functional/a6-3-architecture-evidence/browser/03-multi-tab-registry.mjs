// Experiment 3 (checkpoints 2 and 3): two real tabs of one Chromium profile on one origin, the application's real
// registry functions, and what the browser's storage actually guarantees between them.
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("03-multi-tab-registry");
const browser = await chromium.launch();
log(`Chromium ${browser.version()} (headless, Linux), two tabs in one context. Counts are from this machine and these runs.`);
const pair = async () => {
  const context = await browser.newContext();
  await serve(context);
  const a = await tab(context, log);
  const b = await tab(context, log);
  for (const p of [a, b])
    await p.evaluate(() => {
      globalThis.now = () => performance.timeOrigin + performance.now();
      globalThis.spinUntil = (t) => { while (globalThis.now() < t) {} };
      globalThis.macrotask = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
      globalThis.entry = (id) => ({ id, name: id, description: "", source: { kind: "imported" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 });
      globalThis.ids = () => JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]").map((p) => p.id);
      // A tab reads the whole store from the browser on its first access, and from its own copy afterwards. An
      // application tab has always read it already, so every tab here does so before an experiment starts.
      void localStorage.length;
    });
  return { context, a, b };
};
const stats = (xs) => { const s = [...xs].sort((x, y) => x - y); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return `n ${s.length}, min ${s[0]?.toFixed(2)}, median ${q(0.5)?.toFixed(2)}, p95 ${q(0.95)?.toFixed(2)}, max ${s[s.length - 1]?.toFixed(2)} ms`; };

/* ---- A. how long one tab's write takes to reach another ---------------------------------------------- */
{
  const { context, a, b } = await pair();
  await b.evaluate(() => {
    globalThis.seen = [];
    addEventListener("storage", (e) => { if (e.key === "lat") globalThis.seen.push({ sent: Number(e.newValue), got: globalThis.now(), read: Number(localStorage.getItem("lat")) }); });
  });
  await a.evaluate(async () => { for (let i = 0; i < 300; i++) { localStorage.setItem("lat", String(globalThis.now())); await new Promise((r) => setTimeout(r, 7)); } });
  await b.waitForTimeout(200);
  const seen = await b.evaluate(() => globalThis.seen);
  log(`A1 a write in one tab reached the other tab's storage event after: ${stats(seen.map((s) => s.got - s.sent))} (${seen.length} of 300 events seen; the receiving tab was idle)`);
  // A busy receiving tab: it cannot see the write until its task ends.
  const T = Date.now() + 400;
  const spin = b.evaluate((T) => { globalThis.spinUntil(T); const start = globalThis.now(); let sawDuring = false; while (globalThis.now() < start + 300) { if (localStorage.getItem("busy") === "written") { sawDuring = true; break; } } return { sawDuring, atEndOfTask: localStorage.getItem("busy") }; }, T);
  await a.evaluate((T) => { globalThis.spinUntil(T + 50); localStorage.setItem("busy", "written"); }, T);
  const s = await spin;
  const after = await b.evaluate(async () => { await globalThis.macrotask(); return localStorage.getItem("busy"); });
  log(`A2 a tab that stays in one task for 300 ms while the other tab writes 50 ms in: saw the write during the task ${s.sawDuring}; at the end of that task read ${JSON.stringify(s.atEndOfTask)}; after yielding once read ${JSON.stringify(after)}`);
  await context.close();
}

/* ---- B. addProjectEntry from two tabs at once --------------------------------------------------------- */
const race = async (label, body, N = 200) => {
  const { context, a, b } = await pair();
  const T = Date.now() + 500;
  const run = (page, who) => page.evaluate(`(async () => { const who = ${JSON.stringify(who)}; const N = ${N}; globalThis.spinUntil(${T}); const results = {}; ${body}; return results; })()`);
  const [ra, rb] = await Promise.all([run(a, "a"), run(b, "b")]);
  await a.waitForTimeout(400);
  const final = await a.evaluate(() => globalThis.ids());
  const finalB = await b.evaluate(() => globalThis.ids());
  const count = (r, k) => Object.values(r).filter((v) => v === k).length;
  const okLost = (r) => Object.entries(r).filter(([id, v]) => v === "ok" && !final.includes(id)).length;
  log(`${label}: tab a reported ok ${count(ra, "ok")}, commit-unconfirmed ${count(ra, "commit-unconfirmed")}, other ${N - count(ra, "ok") - count(ra, "commit-unconfirmed")}; tab b ok ${count(rb, "ok")}, commit-unconfirmed ${count(rb, "commit-unconfirmed")}; listed at the end ${final.length} of ${2 * N} (both tabs agree: ${JSON.stringify(final) === JSON.stringify(finalB)}); reported ok but not listed: a ${okLost(ra)}, b ${okLost(rb)}`);
  await context.close();
  return { ra, rb, final };
};
const ADD = `const r = real.registry.addProjectEntry(globalThis.entry(who + "-" + i)); results[who + "-" + i] = r.ok ? "ok" : r.code;`;
await race("B1 REAL each tab adds 200 entries in one task (no yield)", `for (let i = 0; i < N; i++) { ${ADD} }`);
await race("B2 REAL each tab adds 200 entries, yielding one task between adds", `for (let i = 0; i < N; i++) { ${ADD} await globalThis.macrotask(); }`);
await race("B3 REAL each tab adds 200 entries, 3 ms apart", `for (let i = 0; i < N; i++) { ${ADD} await new Promise((r) => setTimeout(r, 3)); }`);
await race("B4 REAL as B2, each add inside navigator.locks.request('composer.projects.v1')", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { ${ADD} }); await globalThis.macrotask(); }`);
await race("B5 REAL as B4, yielding one task inside the lock before the add", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { await globalThis.macrotask(); ${ADD} }); }`);
await race("B6 REAL as B4, waiting 5 ms inside the lock before the add", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { await new Promise((r) => setTimeout(r, 5)); ${ADD} }); }`, 100);
await race("B7 REAL as B4, waiting 20 ms inside the lock before the add", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { await new Promise((r) => setTimeout(r, 20)); ${ADD} }); }`, 60);
await race("B8 REAL lock held across the add and for 5 ms after it", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { ${ADD} await new Promise((r) => setTimeout(r, 5)); }); }`, 100);
await race("B9 REAL lock held across the add and for 20 ms after it", `for (let i = 0; i < N; i++) { await navigator.locks.request("composer.projects.v1", async () => { ${ADD} await new Promise((r) => setTimeout(r, 20)); }); }`, 60);

/* ---- C. a stale read, made on purpose ----------------------------------------------------------------- */
{
  const { context, a, b } = await pair();
  const T = Date.now() + 400;
  // Tab a stays in one task for 150 ms and then adds; tab b creates a project 50 ms into that task.
  const pa = a.evaluate((T) => { globalThis.spinUntil(T + 150); const r = real.registry.addProjectEntry(globalThis.entry("restored")); return r.ok ? "ok" : r.code; }, T);
  const pb = b.evaluate((T) => { globalThis.spinUntil(T + 50); return real.projects.createProject({ name: "Made in the other tab", source: { kind: "reference", referenceId: "astryx" } }).id; }, T);
  const [ra, idB] = await Promise.all([pa, pb]);
  await a.waitForTimeout(300);
  const final = await a.evaluate(() => globalThis.ids());
  log(`C1 REAL tab b created a project while tab a was mid-task; tab a then added an entry in the same task: addProjectEntry → ${ra}; at the end the other tab's project is listed ${final.includes(idB)}; the added entry is listed ${final.includes("restored")}`);
  await context.close();
}
{
  const { context, a, b } = await pair();
  const T = Date.now() + 400;
  // The same, but tab a yields one task immediately before adding.
  const pa = a.evaluate(async (T) => { globalThis.spinUntil(T + 150); await globalThis.macrotask(); const r = real.registry.addProjectEntry(globalThis.entry("restored")); return r.ok ? "ok" : r.code; }, T);
  const pb = b.evaluate((T) => { globalThis.spinUntil(T + 50); return real.projects.createProject({ name: "Made in the other tab", source: { kind: "reference", referenceId: "astryx" } }).id; }, T);
  const [ra, idB] = await Promise.all([pa, pb]);
  await a.waitForTimeout(300);
  const final = await a.evaluate(() => globalThis.ids());
  log(`C2 REAL the same, with one yield in tab a immediately before the add: addProjectEntry → ${ra}; the other tab's project is listed ${final.includes(idB)}; the added entry is listed ${final.includes("restored")}`);
  await context.close();
}

/* ---- D. restores in one tab, the application's own mutations in the other ----------------------------- */
const maker = await pair();
const FILES = await maker.a.evaluate(async () => {
  const out = {};
  for (const reference of ["astryx", "shadcn"]) { const { id } = await proto.seed({ reference, name: `${reference} copy`, fixture: true, journeys: 1 }); out[reference] = (await proto.prepare(id, "2026-12-16T00:00:00.000Z")).text; }
  const second = await proto.seed({ reference: "astryx", name: "A second Astryx copy", fixture: true, extra: 2, journeys: 2 });
  out.astryx2 = (await proto.prepare(second.id, "2026-12-16T00:00:00.000Z")).text;
  return out;
});
await maker.context.close();
for (const [label, options, gap] of [["no pause between the other tab's mutations", {}, 0], ["the other tab mutating every 2 ms", {}, 2], ["the other tab mutating every 2 ms; restore commits under the registry lock", { registryLock: true }, 2]]) {
  const { context, a, b } = await pair();
  const seeded = await b.evaluate(() => { const keep = real.projects.createProject({ name: "Kept", source: { kind: "reference", referenceId: "astryx" } }); const victims = Array.from({ length: 400 }, (_, i) => real.projects.createProject({ name: `Victim ${i}`, source: { kind: "reference", referenceId: "astryx" } }).id); return { keep: keep.id, victims }; });
  await a.waitForTimeout(200);
  await b.evaluate(({ seeded, gap }) => {
    globalThis.stop = false; globalThis.made = []; globalThis.removed = []; globalThis.renames = 0; globalThis.duplicated = [];
    (async () => {
      let i = 0;
      while (!globalThis.stop) {
        const kind = i % 5;
        if (kind === 0) globalThis.made.push(real.projects.createProject({ name: `Made ${i}`, source: { kind: "reference", referenceId: "astryx" } }).id);
        else if (kind === 1) { real.projects.renameProject(seeded.keep, `Kept ${i}`); globalThis.renames++; }
        else if (kind === 2) real.projects.touchProject(seeded.keep);
        else if (kind === 3) { const d = real.projects.duplicateProject(seeded.keep); if (d) globalThis.duplicated.push(d.id); }
        else { const v = seeded.victims[globalThis.removed.length]; if (v) { real.projects.removeProject(v); globalThis.removed.push(v); } }
        i++;
        if (gap > 0) await new Promise((r) => setTimeout(r, gap)); else await globalThis.macrotask();
      }
    })();
  }, { seeded, gap });
  const outcomes = await a.evaluate(async ({ text, options }) => { const out = []; for (let i = 0; i < 25; i++) { const o = await proto.restore(text, { settleMs: 30, ...options }); out.push({ outcome: o.outcome, settled: o.settled, id: o.id }); } return out; }, { text: FILES.astryx, options });
  await b.evaluate(() => { globalThis.stop = true; });
  await a.waitForTimeout(400);
  const end = await b.evaluate((seeded) => ({ ids: globalThis.ids(), made: globalThis.made, removed: globalThis.removed, duplicated: globalThis.duplicated, renames: globalThis.renames, keep: seeded.keep }), seeded);
  const tally = {}; for (const o of outcomes) { const k = o.outcome + (o.settled ? `/${o.settled}` : ""); tally[k] = (tally[k] ?? 0) + 1; }
  const restoredIds = outcomes.filter((o) => o.outcome === "restored").map((o) => o.id);
  log(`D REAL 25 restores in tab a, ${label}: outcomes ${JSON.stringify(tally)}; reported restored and listed at the end ${restoredIds.filter((id) => end.ids.includes(id)).length} of ${restoredIds.length}`);
  // What recovery finds once the other tab is quiet, and whether finishing lists every restored project.
  const rec = await a.evaluate(async (all) => {
    const swept = await proto.sweep();
    const unlisted = proto.unlistedRestored();
    const finished = swept.filter((f) => f.state === "staged-not-listed").map((f) => proto.finish(f.id));
    const relisted = unlisted.map((u) => { const r = real.registry.addProjectEntry({ id: u.id, name: u.name ?? "Restored project", description: "", source: { kind: "imported", compositions: { reference: "astryx" } }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }); return r.ok ? "ok" : r.code; });
    await new Promise((r) => setTimeout(r, 100));
    const ids = globalThis.ids();
    return { swept: swept.map((f) => f.state), unlisted: unlisted.length, finished, relisted, listed: all.filter((id) => ids.includes(id)).length, complete: all.filter((id) => localStorage.getItem(`composer.project.vocab.${id}`) !== null).length };
  }, outcomes.map((o) => o.id));
  const sweptTally = {}; for (const k of rec.swept) sweptTally[k] = (sweptTally[k] ?? 0) + 1;
  log(`  recovery afterwards: journals found ${JSON.stringify(sweptTally)}; restore records with no listed project and no journal ${rec.unlisted}; after finishing and re-listing them: ${rec.listed} of 25 listed, ${rec.complete} of 25 with their content`);
  log(`  the other tab meanwhile: created ${end.made.length}, of which listed at the end ${end.made.filter((id) => end.ids.includes(id)).length}; duplicated ${end.duplicated.length}, listed ${end.duplicated.filter((id) => end.ids.includes(id)).length}; removed ${end.removed.length}, of which listed again at the end ${end.removed.filter((id) => end.ids.includes(id)).length}; renames ${end.renames}; the renamed project still listed ${end.ids.includes(end.keep)}`);
  await context.close();
}

/* ---- E. two restores at once -------------------------------------------------------------------------- */
for (const [label, fa, fb, options] of [["the same file in both tabs", "astryx", "astryx", {}], ["different files", "astryx", "astryx2", {}], ["the same file, commits under the registry lock", "astryx", "astryx", { registryLock: true }], ["different files, commits under the registry lock", "astryx", "astryx2", { registryLock: true }]]) {
  const { context, a, b } = await pair();
  let both = 0, lost = 0, relisted = 0, other = 0, distinct = true, sameName = 0;
  const kinds = {};
  for (let i = 0; i < 20; i++) {
    const T = Date.now() + 250;
    const run = (page, text) => page.evaluate(async ({ text, T, options }) => { globalThis.spinUntil(T); const o = await proto.restore(text, { settleMs: 40, ...options }); return { outcome: o.outcome, settled: o.settled, id: o.id }; }, { text, T, options });
    const [oa, ob] = await Promise.all([run(a, FILES[fa]), run(b, FILES[fb])]);
    await a.waitForTimeout(150);
    const list = await a.evaluate(() => real.projects.listProjects().map((p) => ({ id: p.id, name: p.name })));
    const inList = (o) => list.some((p) => p.id === o.id);
    for (const o of [oa, ob]) kinds[o.outcome] = (kinds[o.outcome] ?? 0) + 1;
    if (oa.id === ob.id) distinct = false;
    if (oa.outcome === "restored" && ob.outcome === "restored" && inList(oa) && inList(ob)) both++;
    else if ([oa, ob].some((o) => o.outcome === "restored" && !inList(o))) lost++;
    else other++;
    relisted += [oa, ob].filter((o) => o.settled === "relisted").length;
    if (fa === fb && inList(oa) && inList(ob) && list.find((p) => p.id === oa.id).name === list.find((p) => p.id === ob.id).name) sameName++;
  }
  const total = await a.evaluate(() => ({ listed: real.projects.listProjects().length, journals: proto.journalIds().length }));
  log(`E REAL two restores started in the same millisecond, ${label}, 20 rounds: outcomes ${JSON.stringify(kinds)}; both listed ${both}; one reported restored but not listed ${lost}; other ${other}; needed a second add ${relisted}; ids always distinct ${distinct}; same name twice ${sameName}; listed in total ${total.listed} of 40; journals left ${total.journals}`);
  await context.close();
}
await browser.close();
done();
