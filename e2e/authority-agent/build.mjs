// Builds the independent agent's renderer page (renderer/page.js) into one browser bundle, with esbuild, from the
// upstream packages this repository already pins (@a2ui/web_core, @a2ui/react, react, react-dom). Nothing of Composer
// is reachable from here: the bundle's inputs are this directory and those packages only, which `check-imports.mjs`
// verifies from esbuild's own record of what it read.
//
//   node e2e/authority-agent/build.mjs [outDir]
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
/** pnpm's hoisted store: where the pinned upstream packages are, without this directory having its own install. */
export const STORE = join(repo, "node_modules", ".pnpm", "node_modules");
const esbuild = createRequire(join(STORE, "noop.js"))("esbuild");

export async function build(out = join(here, "out", "renderer")) {
  mkdirSync(out, { recursive: true });
  const result = await esbuild.build({
    entryPoints: [join(here, "renderer", "page.js")],
    bundle: true,
    format: "esm",
    platform: "browser",
    outfile: join(out, "bundle.js"),
    nodePaths: [STORE],
    // Inputs are recorded relative to the repository root (check-imports.mjs reads them).
    absWorkingDir: repo,
    define: { "process.env.NODE_ENV": '"production"' },
    metafile: true,
    logLevel: "warning",
  });
  copyFileSync(join(here, "renderer", "index.html"), join(out, "index.html"));
  writeFileSync(join(out, "meta.json"), JSON.stringify(result.metafile));
  return { out, inputs: Object.keys(result.metafile.inputs) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { out, inputs } = await build(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`built ${out} from ${inputs.length} inputs`);
}
