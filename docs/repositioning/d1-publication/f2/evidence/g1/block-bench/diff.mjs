// Compare two block-bench results.json files, leaf by leaf, grouped by reference and section.
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2, 4).map((p) => JSON.parse(readFileSync(p, "utf8")));
const leaves = (v, path, out) => { if (v && typeof v === "object") { for (const [k, x] of Object.entries(v)) leaves(x, path ? `${path}.${k}` : k, out); } else out.set(path, v); return out; };
for (const ref of a.references) {
  const other = b.references.find((r) => r.reference === ref.reference);
  for (const section of Object.keys(ref)) {
    const la = leaves(ref[section], "", new Map()), lb = leaves(other[section], "", new Map());
    const keys = new Set([...la.keys(), ...lb.keys()]);
    const changed = [...keys].filter((k) => la.get(k) !== lb.get(k));
    console.log(`${ref.reference}.${section}: ${changed.length} of ${keys.size} values differ`);
    if (process.argv.includes("--detail")) for (const k of changed.slice(0, Number(process.env.MAX ?? 12))) console.log(`    ${k}: ${JSON.stringify(la.get(k))} -> ${JSON.stringify(lb.get(k))}`);
  }
}
