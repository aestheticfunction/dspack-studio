// usage: node compare.mjs <a.json> <b.json> [--detail N]
import { readFileSync } from "node:fs";
const [a, b, , nArg] = process.argv.slice(2);
const A = JSON.parse(readFileSync(a, "utf8")), B = JSON.parse(readFileSync(b, "utf8"));
const N = Number(nArg ?? 0);
const diffs = [];
const walk = (x, y, path) => {
  if (JSON.stringify(x) === JSON.stringify(y)) return;
  if (Array.isArray(x) && Array.isArray(y)) { for (let i = 0; i < Math.max(x.length, y.length); i++) walk(x[i], y[i], `${path}[${i}]`); return; }
  if (x && y && typeof x === "object" && typeof y === "object") { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${path}.${k}`); return; }
  diffs.push({ path, x, y });
};
walk({ ...A, runs: undefined, versions: undefined }, { ...B, runs: undefined, versions: undefined }, "");
const runsB = new Map(B.runs.map((r) => [r.label, r]));
for (const r of A.runs) walk(r, runsB.get(r.label), `run<${r.label}>`);
const cat = (p) => p.startsWith(".lint") ? "lint" : p.startsWith(".context") ? "context/schema" : p.startsWith(".contractDigest") ? "contractDigest" : /\.requests/.test(p) ? "model request" : /\.attempts|\.repairs/.test(p) ? "attempt gates/findings/repair text" : /\.emitted|report\.emitted/.test(p) ? "emitted validations" : /surfaceMessages|surfaceSha/.test(p) ? "emitted messages" : /reportSha/.test(p) ? "reportSha" : /\.report\./.test(p) ? `report.${p.split(".report.")[1].split(/[.\[]/)[0]}` : /outcome|exitCode|thrown|eventTypes/.test(p) ? "outcome/exit/events" : "other";
const by = {};
for (const d of diffs) (by[cat(d.path)] ??= []).push(d);
console.log(`${a.split("/").pop()} (gen ${A.versions.gen}/emit ${A.versions.emit})  vs  ${b.split("/").pop()} (gen ${B.versions.gen}/emit ${B.versions.emit}): ${diffs.length} differing values`);
for (const [k, v] of Object.entries(by)) {
  console.log(`  ${k}: ${v.length}`);
  for (const d of v.slice(0, N)) console.log(`     ${d.path}\n        a=${JSON.stringify(d.x)?.slice(0, 220)}\n        b=${JSON.stringify(d.y)?.slice(0, 220)}`);
}
