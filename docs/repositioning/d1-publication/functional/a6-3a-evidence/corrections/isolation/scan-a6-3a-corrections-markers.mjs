/**
 * A6.3a targeted corrections: where do the corrections' words appear in the build outputs? (The first round's scanner,
 * a6-3a-evidence/isolation/, with the corrections' own markers; the base is the reviewed candidate c12c789.)
 *
 *   node scan-a6-3a-markers.mjs <label>=<output-dir> [...]
 *
 * The markers are string literals that only A6.3a's source carries (runtime.ts's blocker, authoring.ts's refusals and
 * warnings, library.tsx's notice, readiness item, retry and announcement). A minifier keeps string literals. The control
 * comes first: every marker must occur in the head's source, and none in the checkpoint's (read with `git show`, so
 * the working tree is not touched). Each output is then scanned, every file as bytes, for every marker.
 *
 * Expected: the default artifacts (head and checkpoint) and the checkpoint's experimental and local-only artifacts
 * carry none; the head's experimental and local-only artifacts carry them. Exits 1 if a default artifact or a
 * checkpoint artifact carries one, or if the control fails.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const markers = [
  " block information changed in another tab or window after this page loaded. Reload the page to see what is saved",
  " saved block information name different blocks for this composition, so Composer can’t tell which block’s items apply. Reload the page to read what is saved.",
  "the draft was not discarded: its block information could not be saved on this device",
  " block information can’t be read, so nothing was made. It was left as it is",
  " is final on this device, and was not sent: ",
  "Nothing in this composition changes this. Reload the page to read this project’s block information again.",
];
const sources = ["runtime.ts", "authoring.ts", "library.tsx", "project-agents.ts"].map((f) => `apps/composer/experimental/workspace/${f}`);
const show = (rev, path) => execFileSync("git", ["show", `${rev}:${path}`], { encoding: "utf8", maxBuffer: 1 << 26 });
const HEAD = process.env.A63A_HEAD;
const BASE = process.env.A63A_BASE ?? "c12c789a02474a1e30b0803867c7ad157539a92b";
const headSrc = sources.map((p) => show(HEAD, p)).join("\n");
const baseSrc = sources.map((p) => show(BASE, p)).join("\n");
let failed = 0;
console.log(`control: the markers in the source of ${sources.join(", ")}`);
for (const m of markers) {
  const inHead = headSrc.includes(m), inBase = baseSrc.includes(m);
  console.log(`  ${inHead ? "head" : "NOT IN HEAD"} / ${inBase ? "IN CHECKPOINT" : "not in checkpoint"}: ${JSON.stringify(m)}`);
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
