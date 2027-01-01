// Every file in the usefulness sheet's bundle (the harness's own esbuild options), against the files this branch changes.
// Run from the repository's root. Its output was taken at a07810ed, before the spec was corrected.
const { execFileSync } = require("node:child_process");
const { resolve, relative } = require("node:path");
const root = process.cwd();
const { build } = require(require.resolve("esbuild", { paths: [`${root}/apps/composer`] }));
build({
  entryPoints: [`${root}/apps/composer/scripts/usefulness-sheet.tsx`], outdir: `${root}/apps/composer/never-written`, write: false, bundle: true, metafile: true,
  format: "iife", platform: "browser", target: "es2022", jsx: "automatic", loader: { ".woff2": "dataurl", ".json": "json" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
}).then(({ metafile }) => {
  const inputs = new Set(Object.keys(metafile.inputs).map((f) => relative(root, resolve(process.cwd(), f))));
  const changed = execFileSync("git", ["diff", "--name-only", "725d84a6", "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const harness = changed.filter((f) => f.startsWith("packages/") || f === "e2e/usefulness-sheet.spec.ts" || f === "playwright.config.ts");
  console.log(`files in the sheet's bundle: ${inputs.size}`);
  console.log(`files changed by this branch: ${changed.length}`);
  console.log(`changed files that are in the bundle: ${JSON.stringify(changed.filter((f) => inputs.has(f)))}`);
  console.log(`changed files among the harness, the spec or its configuration: ${JSON.stringify(harness)}`);
});
