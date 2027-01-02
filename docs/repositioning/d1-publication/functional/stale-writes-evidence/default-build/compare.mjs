// Compares two default builds (apps/composer/out): the same files by role, the same code and strings. What may differ: Next's build
// id, content-hashed file names and webpack's module ids. Usage: node compare-default.mjs <before> <after>
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative } from "node:path";
const [before, after] = process.argv.slice(2);
const walk = (d, r = d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, r) : [relative(r, p)]; }).sort();
const sha = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const load = (dir) => new Map(walk(dir).map((f) => [f, readFileSync(join(dir, f))]));
const A = load(before), B = load(after);
const same = [...A].filter(([f, t]) => B.has(f) && B.get(f).equals(t)).map(([f]) => f);
const onlyA = [...A.keys()].filter((f) => !B.has(f)), onlyB = [...B.keys()].filter((f) => !A.has(f)), changed = [...A.keys()].filter((f) => B.has(f) && !B.get(f).equals(A.get(f)));
console.log(`files: ${A.size} before, ${B.size} after; byte-identical under the same name: ${same.length}; changed under the same name: ${changed.length}; only before: ${onlyA.length}; only after: ${onlyB.length}`);
for (const [what, list] of [["changed", changed], ["only before", onlyA], ["only after", onlyB]]) for (const f of list) console.log(`  ${what}: ${f}`);
// Everything, with what a build generates replaced: the build id, hashed names, chunk ids.
const ids = (m) => [...new Set([...m.keys()].map((f) => /^_next\/static\/([A-Za-z0-9_-]{21})\//.exec(f)?.[1]).filter(Boolean))];
const plain = (m) => { const id = ids(m)[0]; return [...m].map(([f, t]) => { const clean = (x) => x.replaceAll(id ?? "\0", "<build>").replace(/-[0-9a-f]{16}\.(js|css)/g, "-<hash>.$1").replace(/\/[0-9a-f]{16}\.(js|css)/g, "/<hash>.$1"); return [clean(f), sha(/\.(js|html|txt|css|json)$/.test(f) ? clean(t.toString("utf8")) : t)]; }).sort(); };
const PA = plain(A).map((x) => x.join(" ")), PB = plain(B).map((x) => x.join(" "));
const diffA = PA.filter((x) => !PB.includes(x)), diffB = PB.filter((x) => !PA.includes(x));
console.log(`with the build id and hashed names replaced: ${PA.length - diffA.length} of ${PA.length} identical`);
for (const x of diffA) console.log("  before", x); for (const x of diffB) console.log("  after ", x);
