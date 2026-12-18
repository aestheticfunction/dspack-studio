/**
 * A6.3a supplemental (R-1): where does R-1's one new string literal appear in the build outputs? (The corrections'
 * scanner, corrections/isolation/, with R-1's marker; the base is the reviewed head a3acba2.)
 *
 *   A63A_HEAD=<sha> node scan-r1-markers.mjs <label>=<output-dir> [...]
 *
 * The control comes first: the marker must occur in the head's source of authoring.ts, new-composition.ts and
 * conversion.ts, and not in the reviewed head's (read with `git show`). Each output is then scanned, every file as
 * bytes. Expected: only the head's experimental and local-only artifacts carry it; the default artifacts and every
 * artifact of the reviewed head and of main carry none. Exits 1 otherwise.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const markers = [
  // createComposition's refusal (new-composition.ts); Convert's reuses "the draft was not made: ", which the reviewed
  // head already carries, so it has no marker of its own: its change shows as chunk differences (compare-*.txt).
  ". No composition was made",
];
const sources = ["authoring.ts", "new-composition.ts", "conversion.ts"].map((f) => `apps/composer/experimental/workspace/${f}`);
const show = (rev, path) => execFileSync("git", ["show", `${rev}:${path}`], { encoding: "utf8", maxBuffer: 1 << 26 });
const HEAD = process.env.A63A_HEAD;
const BASE = process.env.A63A_BASE ?? "a3acba2a198e7d024b8b24191a48e07264245e15";
const headSrc = sources.map((p) => show(HEAD, p)).join("\n");
const baseSrc = sources.map((p) => show(BASE, p)).join("\n");
let failed = 0;
console.log(`control: the markers in the source of ${sources.join(", ")}`);
for (const m of markers) {
  const inHead = headSrc.includes(m), inBase = baseSrc.includes(m);
  console.log(`  ${inHead ? "head" : "NOT IN HEAD"} / ${inBase ? "IN THE REVIEWED HEAD" : "not in the reviewed head"}: ${JSON.stringify(m)}`);
  if (!inHead || inBase) failed++;
}
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
for (const arg of process.argv.slice(2)) {
  const [label, dir] = arg.split("=");
  const files = walk(dir);
  const carrying = [];
  const seen = new Set();
  for (const f of files) {
    const text = readFileSync(f).toString("utf8");
    const found = markers.filter((m) => text.includes(m));
    if (found.length) carrying.push(`${relative(dir, f)} (${found.length})`);
    found.forEach((m) => seen.add(m));
  }
  console.log(`${label}: ${files.length} files; files carrying a marker: ${carrying.length}${carrying.length ? ` [${carrying.join(", ")}]` : ""}; markers seen: ${seen.size} of ${markers.length}`);
  const mayCarry = label.startsWith("head-") && !label.endsWith("default");
  if (!mayCarry && carrying.length) failed++;
  if (mayCarry && seen.size !== markers.length) console.log(`  not seen: ${markers.filter((m) => !seen.has(m)).map((m) => JSON.stringify(m)).join(", ")}`);
}
console.log(failed ? `FAILED (${failed})` : "ok");
process.exit(failed ? 1 : 0);
