/**
 * A6.2: are the new modules in any build output?
 *
 *   node scan-new-markers.mjs <output-dir> [<output-dir> ...]
 *
 * Positive control first: each production module under
 * apps/composer/experimental/portability/ is minified with the esbuild already in
 * the repository's install (nothing installed), and the scan must find its
 * markers in the minified text. A minifier renames identifiers but keeps string
 * literals, so these markers are string literals the modules use: the hash form,
 * refusal codes, save stops, qualifications and notes, the packaged-binding id
 * and hash.ts's error. history.ts uses no distinctive string literal, so the scan cannot see it;
 * the import-graph test (a6-2-isolation.test.ts) covers it, as it covers every
 * module.
 *
 * Then each output directory is scanned: every file, as bytes, for every marker.
 * Run from the repository root. Exits 1 if the control fails or any output file
 * carries a marker.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";

const root = process.cwd();
const dir = join(root, "apps/composer/experimental/portability");
const modules = ["contract.ts", "hash.ts", "history.ts", "validate.ts", "save.ts", "plan.ts", "env.ts"];
const markers = [
  "sha256:json-stringify/1",
  "previousBasesIncomplete",
  "number-not-representable",
  "item-hash-mismatch",
  "content-hash-mismatch",
  "definition-unrepresentable",
  "vocabulary-other-system",
  "conversions-not-included",
  "promotions-unreadable",
  "provenance-without-composition",
  "leftover-draft-copy",
  "history-incomplete",
  "identical-duplicate",
  "a6-2-packaged",
  // hash.ts writes its hash form only in a comment, so its error carries the control.
  "NotRepresentable",
  "portable hash form cannot write back faithfully",
];

const esbuild = createRequire(join(root, "node_modules/.pnpm/node_modules/x.js"))("esbuild");
let failed = 0;
console.log(`positive control: each module minified with esbuild ${esbuild.version}`);
for (const m of modules) {
  const { code } = await esbuild.transform(readFileSync(join(dir, m), "utf8"), {
    loader: "ts",
    minify: true,
    format: "esm",
  });
  const found = markers.filter((k) => code.includes(k));
  console.log(`  ${m}: ${code.length} bytes minified; markers found: ${found.length ? found.join(", ") : "none"}`);
  if (!found.length && m !== "history.ts") failed++;
}
const everyMarkerSeen = markers.every((k) => modules.some((m) => readFileSync(join(dir, m), "utf8").includes(k)));
console.log(`  every marker occurs in a module's source: ${everyMarkerSeen}`);
if (!everyMarkerSeen) failed++;

const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
for (const out of process.argv.slice(2)) {
  const files = walk(out);
  const hits = [];
  for (const f of files) {
    const text = readFileSync(f).toString("latin1");
    for (const k of markers) if (text.includes(k)) hits.push(`${relative(out, f)}: ${k}`);
  }
  console.log(`${out}: ${files.length} files; files carrying a new marker: ${hits.length}`);
  for (const h of hits) console.log(`  ${h}`);
  failed += hits.length;
}
process.exit(failed ? 1 : 0);
