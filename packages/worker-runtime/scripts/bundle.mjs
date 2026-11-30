/**
 * Bundles one entry of src/ as a Worker module, the way the probe did and Wrangler does: one ES module, platform
 * neutral, resolved with the workerd/worker/browser conditions, nothing minified. Node built-ins stay external
 * (nothing in the engine imports one; the runtime would refuse it without nodejs_compat).
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

/**
 * `replace` maps an imported file's name to another file, for the controls that bundle an altered artifact in place
 * of the real one.
 */
export async function bundle(entry, outfile, define = {}, replace = {}) {
  const plugins = Object.keys(replace).length === 0 ? [] : [{
    name: "replace",
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        const name = args.path.split("/").pop();
        return name in replace ? { path: replace[name] } : undefined;
      });
    },
  }];
  const result = await build({
    plugins,
    entryPoints: [`${ROOT}src/${entry}`],
    outfile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    mainFields: ["module", "main"],
    conditions: ["workerd", "worker", "browser", "import"],
    external: ["node:*"],
    define: Object.fromEntries(Object.entries(define).map(([k, v]) => [k, JSON.stringify(v)])),
    logLevel: "silent",
    metafile: true,
  });
  const imports = Object.values(result.metafile.outputs).flatMap((o) => o.imports.map((i) => i.path));
  return { outfile, bytes: Object.values(result.metafile.outputs).reduce((n, o) => n + o.bytes, 0), externalImports: imports };
}

/** The runtime configuration every bundle runs under: the repository's Workers' compatibility date, no flags. */
export const RUNTIME = { compatibilityDate: "2026-08-08", compatibilityFlags: [] };

/** Miniflare's options for one bundled module Worker, with no binding of any kind (miniflare 5's own shape). */
export function workerOptions(file, flags = RUNTIME.compatibilityFlags, logs = []) {
  return {
    // The Worker's console output is collected, not printed: the negative controls log the refusals they exist to cause.
    handleStructuredLogs: (entry) => logs.push(entry),
    workers: [
      {
        config: {
          name: "s1a",
          compatibilityDate: RUNTIME.compatibilityDate,
          compatibilityFlags: flags,
          manifest: { mainModule: "worker.mjs", modules: { "worker.mjs": { type: "esm", contents: readFileSync(file, "utf8") } } },
          env: {},
          exports: {},
        },
      },
    ],
  };
}
