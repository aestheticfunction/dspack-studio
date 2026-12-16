// A6.1 corrections review: scratch mutations of the two corrected functions, each applied alone to a scratch worktree
// at the revised candidate, run against the seven A6.1 unit files, then restored. Usage: node mut2.mjs <worktree>
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const root = process.argv[2];
const RT = `${root}/apps/composer/experimental/workspace/runtime.ts`, PR = `${root}/apps/composer/app/project-registry.ts`;
const FILTER = "return [...unopenedOf(loaded).approved.filter((c) => !listed.has(JSON.stringify(c))), ...approved];";
const muts = [
  ["N1 approvedToStore: the correction removed (every kept version prepended, as before)", RT, FILTER, "return [...unopenedOf(loaded).approved, ...approved];"],
  ["N2 approvedToStore: identity by id and version, not by content (a differing definition is taken for the kept one)", RT, FILTER, "const keys = new Set(approved.map((c) => `${c.id}@${c.version}`)); return [...unopenedOf(loaded).approved.filter((c) => !keys.has(`${c.id}@${c.version}`)), ...approved];"],
  ["N3 approvedToStore: kept versions never written (the inherited loss on a direct discard)", RT, FILTER, "return [...approved];"],
  ["N4 approvedToStore: copies already stored are collapsed to one (a repair)", RT, FILTER, "const seen = new Set<string>(); return [...unopenedOf(loaded).approved, ...approved].filter((c) => { const j = JSON.stringify(c); if (seen.has(j)) return false; seen.add(j); return true; });"],
  ["N5 approvedToStore: a kept version is dropped whenever the list holds anything", RT, FILTER, "return approved.length ? [...approved] : [...unopenedOf(loaded).approved];"],
  ["N6 registry: a read-back that throws is reported as a definite failure to write", PR, 'return { ok: false, code: "commit-unconfirmed", reason: `the project list was written but could not be read back', 'return { ok: false, code: "not-written", reason: `the project list was written but could not be read back'],
  ["N7 registry: a differing read-back is reported as success", PR, 'if (back !== next) return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" };', "if (back !== next) return { ok: true, project };"],
  ["N8 registry: a differing read-back is retried with a second write", PR, 'if (back !== next) return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" };', 'if (back !== next) { try { s.setItem(KEY, next); } catch {} return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" }; }'],
  ["N9 registry: an unconfirmed write is rolled back (the list restored to what was read)", PR, 'if (back !== next) return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" };', 'if (back !== next) { try { s.removeItem(KEY); } catch {} return { ok: false, code: "commit-unconfirmed", reason: "the project list was written but read back differently, so the write could not be confirmed: the project may be listed" }; }'],
  ["N10 registry: the unconfirmed reason says the project is not listed", PR, "so the write could not be confirmed: the project may be listed\" };", "so the write could not be confirmed: the project is not listed\" };"],
];
const files = ["app/project-registry.test.ts", "experimental/workspace/a6-1-f1.test.ts", "experimental/workspace/a6-1-drafts.test.ts", "experimental/workspace/a6-1-origin.test.ts", "experimental/workspace/a6-1-standing.test.ts", "experimental/workspace/a6-1-unread.test.ts", "experimental/workspace/a6-1-records.test.ts"];
const run = () => { const r = spawnSync("./node_modules/.bin/vitest", ["run", ...files], { cwd: `${root}/apps/composer`, encoding: "utf8" }); const out = (r.stdout + r.stderr).replace(/\x1b\[[0-9;]*[A-Za-z]/g, ""); const m = out.match(/Tests\s+(.*)\n/); const failed = [...out.matchAll(/^ +× (.*?) \d+ms$/gm)].map((x) => x[1].slice(0, 150)); return { status: r.status, tests: m ? m[1].trim() : "?", failed }; };
console.log("baseline (no mutation):", JSON.stringify(run().tests));
for (const [name, file, from, to] of muts) {
  const src = readFileSync(file, "utf8");
  const n = src.split(from).length - 1;
  if (n !== 1) { console.log(`${name}\n  NOT APPLIED: the text to replace occurs ${n} times`); continue; }
  writeFileSync(file, src.replace(from, to));
  let r; try { r = run(); } finally { writeFileSync(file, src); }
  console.log(`${name}\n  ${r.status === 0 ? "NOT DETECTED" : "detected"}: ${r.tests}`); for (const f of r.failed.slice(0, 4)) console.log(`    × ${f}`); if (r.failed.length > 4) console.log(`    … and ${r.failed.length - 4} more`);
}
