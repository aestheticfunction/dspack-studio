// A6.3 ARCHITECTURE EVIDENCE ONLY. Bundles entry.ts (the application's real modules and the prototypes) into one
// script for a browser page. Uses the esbuild already installed for packages/worker-runtime; installs nothing.
// It makes the two replacements apps/composer/next.config.mjs makes for an experimental, non-local build.
//   node build.mjs <out.js>          (REPO defaults to the checkout this file is in)
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const REPO = process.env.REPO ?? path.resolve(here, "../../../../../..");
const esbuild = createRequire(REPO + "/packages/worker-runtime/package.json")("esbuild");
const toolchain = (await import(REPO + "/apps/composer/lib/toolchain.mjs")).installedToolchain();
const out = process.argv[2];
const r = await esbuild.build({
  entryPoints: [path.join(here, "entry.ts")], outfile: out, bundle: true, format: "iife", platform: "browser", target: "es2022", logLevel: "warning", metafile: true,
  absWorkingDir: REPO + "/apps/composer",
  nodePaths: [REPO + "/apps/composer/node_modules"],
  define: { "process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL": '"1"', "process.env.NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER": '"0"', "process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN": JSON.stringify(JSON.stringify(toolchain)), "process.env.NODE_ENV": '"production"' },
  loader: { ".css": "empty" },
  plugins: [{ name: "next-config-aliases", setup(b) {
    b.onResolve({ filter: /^(node:)?crypto$/ }, () => ({ path: REPO + "/apps/composer/lib/crypto-shim.mjs" }));
    b.onResolve({ filter: /^\.\/connected$/ }, (a) => a.resolveDir === REPO + "/apps/composer/experimental/workspace" ? { path: REPO + "/apps/composer/experimental/workspace/connected-off.ts" } : null);
  } }],
});
console.log(`bundled ${Object.keys(r.metafile.inputs).length} modules into ${out}`);
