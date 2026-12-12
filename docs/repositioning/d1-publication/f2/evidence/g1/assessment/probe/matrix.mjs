// usage: node matrix.mjs <a.json> <b.json>  — differences by run kind × category
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2);
const A = JSON.parse(readFileSync(a, "utf8")), B = JSON.parse(readFileSync(b, "utf8"));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const fields = { "model request": (r) => r.requests, "lint gates+findings per attempt": (r) => r.attempts, "repair text": (r) => r.repairs, "outcome+exit+thrown": (r) => [r.outcome, r.exitCode, r.thrown], "event sequence": (r) => r.eventTypes, "emitted validations": (r) => r.emitted, "emitted messages": (r) => r.surfaceMessages, "report minus emitted": (r) => r.report && { ...r.report, emitted: undefined }, "report.emitted minus validations": (r) => r.report?.emitted && { ...r.report.emitted, validations: undefined } };
console.log(`${a.split("/").pop()} (gen ${A.versions.gen}/emit ${A.versions.emit}) vs ${b.split("/").pop()} (gen ${B.versions.gen}/emit ${B.versions.emit})`);
console.log(`  lint (direct): ${same(A.lint, B.lint) ? "identical" : "DIFFERS"}; context+schema: ${same(A.context, B.context) ? "identical" : "DIFFERS"}; contractDigest: ${same(A.contractDigest, B.contractDigest) ? "identical" : "DIFFERS"}`);
const rb = new Map(B.runs.map((r) => [r.label, r]));
const kinds = [...new Set(A.runs.map((r) => r.label.split(" ")[0]))];
for (const k of kinds) {
  const rs = A.runs.filter((r) => r.label.split(" ")[0] === k);
  const parts = Object.entries(fields).map(([name, f]) => { const n = rs.filter((r) => !same(f(r), f(rb.get(r.label)))).length; return n ? `${name} ${n}/${rs.length}` : null; }).filter(Boolean);
  console.log(`  ${k.padEnd(18)} ${parts.length ? parts.join("; ") : "identical"}`);
}
