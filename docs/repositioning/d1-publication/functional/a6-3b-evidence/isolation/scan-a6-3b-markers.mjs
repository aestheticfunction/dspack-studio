/**
 * A6.3b: where do A6.3b's words appear in the build outputs?
 *
 *   node scan-a6-3b-markers.mjs <label>=<output-dir> [...]
 *
 * The markers are string literals that only A6.3b's source carries: sentences of the Save dialog, What arrived and the
 * recovery rows, the restore lock's name, the fallback file's suffix and the new test ids. A minifier keeps string
 * literals. The control comes first: every marker must occur in the head's source and in none of main's (read with
 * `git show`, so the working tree is not touched; a file main does not have reads as empty). Each output is then
 * scanned, every file as bytes, for every marker.
 *
 * Expected: the default artifacts (head and main) and main's experimental and local-only artifacts carry none; the
 * head's experimental and local-only artifacts carry them all. Exits 1 if a default artifact or one of main's carries
 * one, or if the control fails.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const markers = [
  "This project cannot be saved yet",
  "This file will have no compositions at all, not only the one above. It is what Export gave before.",
  "This project changed in another tab. This is the copy as it is now.",
  "-screens-and-journeys",
  "Before an agent can use them",
  "Nothing is approved on this device yet. A copy never carries approval: run the checks here and approve each version you want agents to use.",
  "This browser cannot keep restores in different tabs apart",
  "did not finish. Everything in the file was copied to this browser, but the project was not added to your list.",
  "was added to your projects, but this browser’s storage for Composer was cleared while it was being restored, so the project is empty.",
  "composer.experimental.restore.",
  "Restored copy",
  "save-copy-dialog",
  "save-blocked-alert",
  "what-arrived",
  "restore-rows",
  "restore-line",
];
const sources = [
  "apps/composer/experimental/portability/words.ts",
  "apps/composer/experimental/portability/locks.ts",
  "apps/composer/experimental/portability/save-copy.ts",
  "apps/composer/experimental/shell/save-copy-dialog.tsx",
  "apps/composer/experimental/shell/what-arrived.tsx",
  "apps/composer/experimental/shell/restore-rows.tsx",
  "apps/composer/experimental/shell/projects-home.tsx",
  "apps/composer/experimental/shell/project-chip.tsx",
  "apps/composer/experimental/workspace/restore-line.tsx",
];
const show = (rev, path) => {
  try {
    return execFileSync("git", ["show", `${rev}:${path}`], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
};
const HEAD = process.env.A63B_HEAD ?? "HEAD";
const BASE = process.env.A63B_BASE ?? "e2ecfde444dac1baed658836c1b78b8d59c0d600";
const headSrc = sources.map((p) => show(HEAD, p)).join("\n");
const baseSrc = sources.map((p) => show(BASE, p)).join("\n");
let failed = 0;
console.log(`control: the markers in the source of ${sources.length} files, at ${HEAD} and at ${BASE}`);
for (const m of markers) {
  const inHead = headSrc.includes(m), inBase = baseSrc.includes(m);
  console.log(`  ${inHead ? "head" : "NOT IN HEAD"} / ${inBase ? "IN MAIN" : "not in main"}: ${JSON.stringify(m)}`);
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
  if (mayCarry && seen.size !== markers.length) {
    console.log(`  not seen: ${markers.filter((m) => !seen.has(m)).map((m) => JSON.stringify(m)).join(", ")}`);
    failed++;
  }
}
console.log(failed ? `FAILED (${failed})` : "ok");
process.exit(failed ? 1 : 0);
