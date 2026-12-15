// A6a review: the string literals one default artifact has that the other does not, over every JavaScript file.
// A literal is any '…', "…" or `…` run as a minifier writes it; compared as sets, so a moved literal is not a change.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const literals = (dir) => {
  const set = new Map();
  for (const f of walk(dir).filter((p) => p.endsWith(".js"))) {
    const s = readFileSync(f, "utf8");
    for (const m of s.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) {
      const v = m[1] ?? m[2] ?? m[3];
      if (v.length >= 2) set.set(v, (set.get(v) ?? 0) + 1);
    }
  }
  return set;
};
const [a, b] = process.argv.slice(2);
const A = literals(a), B = literals(b);
// Build ids, chunk hashes and Next's per-build keys differ between any two builds: set aside, and counted.
const perBuild = (v) => /^[A-Za-z0-9_-]{21}$/.test(v) || /[0-9a-f]{16}\.(js|css)/.test(v) || /^static\/(chunks|css)\//.test(v) || /^[0-9a-f]{16}$/.test(v) || /^[0-9a-f]{40,64}$/.test(v) || /^[A-Za-z0-9+/=]{40,}$/.test(v);
const onlyB = [...B.keys()].filter((v) => !A.has(v)), onlyA = [...A.keys()].filter((v) => !B.has(v));
console.log(`string literals: main ${A.size}, candidate ${B.size}`);
console.log(`only in the candidate's (${onlyB.filter((v) => !perBuild(v)).length}, plus ${onlyB.filter(perBuild).length} per-build ids and hashes):`);
for (const v of onlyB.filter((v) => !perBuild(v))) console.log(`  + ${JSON.stringify(v.length > 260 ? v.slice(0, 260) + "…" : v)}`);
console.log(`only in main's (${onlyA.filter((v) => !perBuild(v)).length}, plus ${onlyA.filter(perBuild).length} per-build ids and hashes):`);
for (const v of onlyA.filter((v) => !perBuild(v))) console.log(`  - ${JSON.stringify(v.length > 260 ? v.slice(0, 260) + "…" : v)}`);
