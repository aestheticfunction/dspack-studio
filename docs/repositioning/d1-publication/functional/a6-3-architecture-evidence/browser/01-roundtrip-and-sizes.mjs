// Experiment 1: an actual-browser round trip through the integrated functions, into a fresh browser profile, for
// both packaged design systems; and the size of what a copy and a restored project occupy.
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("01-roundtrip-and-sizes");
const browser = await chromium.launch();
log(`Chromium ${browser.version()}`);

const saveIn = await browser.newContext();
await serve(saveIn);
const a = await tab(saveIn, log);
const SHAPES = [
  { label: "fixture", fixture: true, extra: 0, finalized: 2, screens: 0, journeys: 1 },
  { label: "small", fixture: true, extra: 3, finalized: 2, screens: 4, journeys: 2 },
  { label: "medium", fixture: true, extra: 12, finalized: 3, screens: 12, journeys: 4 },
  { label: "large", fixture: true, extra: 40, finalized: 5, screens: 30, journeys: 8 },
];
const files = [];
for (const reference of ["astryx", "shadcn"]) {
  for (const shape of SHAPES) {
    const r = await a.evaluate(async ({ reference, shape }) => {
      const { id } = await proto.seed({ reference, name: `${reference} ${shape.label}`, ...shape });
      const stored = proto.sizes(id);
      const prepared = await proto.prepare(id, "2026-12-16T00:00:00.000Z");
      if (!prepared.ok) return { failed: prepared };
      return { id, stored, summary: prepared.summary, textUnits: prepared.text.length, compact: JSON.stringify(JSON.parse(prepared.text)).length, text: prepared.text };
    }, { reference, shape });
    if (r.failed) { log(`${reference} ${shape.label}: save stopped`, r.failed); continue; }
    files.push({ reference, shape: shape.label, text: r.text, summary: r.summary });
    log(`SAVE ${reference}/${shape.label}: screens ${r.summary.screens}, journeys ${r.summary.journeys}, compositions ${r.summary.compositions}, versions ${r.summary.versions} (finalized ${r.summary.finalized}, drafts ${r.summary.drafts}), promoted ${r.summary.promoted}, converted ${r.summary.converted}; qualifications ${JSON.stringify(r.summary.qualifications)}; notes ${r.summary.notes.length}`);
    log(`  file: ${r.summary.bytes} bytes as downloaded (2-space indented), ${r.compact} code units compact; source project stored ${r.stored.total} code units in ${Object.keys(r.stored.keys).length} keys`);
  }
}

// A fresh profile: a new browser context has its own empty storage.
const restoreIn = await browser.newContext();
await serve(restoreIn);
const b = await tab(restoreIn, log);
log(`fresh profile: ${await b.evaluate(() => localStorage.length)} keys before any restore`);
for (const f of files) {
  const r = await b.evaluate(async (text) => {
    const out = await proto.restore(text);
    if (out.outcome !== "restored") return { out };
    const id = out.id;
    const entry = real.projects.getProject(id);
    const stored = proto.sizes(id);
    // Opened through the workspace's own loader, under the binding the entry names.
    const context = { kind: "project", id, name: entry.name, referenceId: entry.source.compositions.reference };
    const store = real.context.scopedStore(localStorage, context);
    const lib = await real.runtime.loadLibrary(store, { binding: real.runtime.bindingFor(context) });
    const statuses = lib.library.entries.flatMap((e) => e.versions.map((v) => `${v.id}@${v.version}:${v.status}`));
    const again = await proto.prepare(id, "2026-12-16T00:00:00.000Z");
    return { out: { ...out, record: undefined }, counts: out.record.counts, release: out.record.release, refused: out.record.refused.length, entry, stored, issues: lib.issues.length, unopened: (lib.stored.unopened?.drafts.length ?? 0) + (lib.stored.unopened?.approved.length ?? 0), versions: statuses.length, approvedStatus: statuses.filter((s) => s.endsWith(":approved")).length, authorityDatabases: (await indexedDB.databases()).map((d) => d.name), approvalsKey: localStorage.getItem(`composer.experimental.workspace.project.${id}.approvals`), resave: again.ok ? { text: again.text, summary: again.summary } : again };
  }, f.text);
  if (!r.counts) { log(`RESTORE ${f.reference}/${f.shape}: ${JSON.stringify(r.out)}`); continue; }
  const sectionOf = (t) => JSON.stringify(JSON.parse(t).compositions.items);
  const sameItems = r.resave.text ? sectionOf(r.resave.text) === sectionOf(f.text) : false;
  log(`RESTORE ${f.reference}/${f.shape}: ${r.out.outcome} (${r.out.settled}, journal ${r.out.journal}); entry source ${JSON.stringify(r.entry.source)}; record counts ${JSON.stringify(r.counts)}; refused ${r.refused}; release ${JSON.stringify(r.release)}`);
  log(`  opened by loadLibrary: ${r.versions} versions (${r.approvedStatus} finalized), ${r.issues} issues, ${r.unopened} unopened; approvals record ${r.approvalsKey === null ? "absent" : "PRESENT"}; IndexedDB databases after restore and load: ${JSON.stringify(r.authorityDatabases)}`);
  log(`  restored project stored ${r.stored.total} code units in ${Object.keys(r.stored.keys).length} keys: ${Object.entries(r.stored.keys).map(([k, n]) => `${k.split(".").slice(-1)[0] === "<id>" ? k.split(".").slice(-2).join(".") : k.split(".").slice(-1)[0]}=${n}`).join(", ")}`);
  log(`  saved again from the restored project: items identical to the first copy: ${sameItems}; counts ${JSON.stringify({ c: r.resave.summary?.compositions, v: r.resave.summary?.versions, f: r.resave.summary?.finalized, d: r.resave.summary?.drafts })}; qualifications ${JSON.stringify(r.resave.summary?.qualifications)}`);
}
log(`keys left with a journal suffix: ${await b.evaluate(() => proto.journalIds().length)}; projects listed: ${await b.evaluate(() => real.projects.listProjects().length)}`);
await browser.close();
done();
