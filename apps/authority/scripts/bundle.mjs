/**
 * Bundles the authority as one Worker module, the way Wrangler would: one ES module, platform neutral, resolved with
 * the workerd/worker/browser conditions, nothing minified. `cloudflare:*` (the Durable Object base class) and Node
 * built-ins stay external. `replace` maps an imported file's name to another file, for the controls (a changed
 * profile and its own gate preparation, for the pin test).
 */
import { build } from "esbuild";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

export async function bundle(entry, outfile, { define = {}, replace = {} } = {}) {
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
    entryPoints: [isAbsolute(entry) ? entry : join(ROOT, entry)],
    outfile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    mainFields: ["module", "main"],
    conditions: ["workerd", "worker", "browser", "import"],
    external: ["node:*", "cloudflare:*"],
    define: Object.fromEntries(Object.entries(define).map(([k, v]) => [k, JSON.stringify(v)])),
    logLevel: "silent",
    metafile: true,
  });
  const imports = Object.values(result.metafile.outputs).flatMap((o) => o.imports.map((i) => i.path));
  return { outfile, bytes: Object.values(result.metafile.outputs).reduce((n, o) => n + o.bytes, 0), externalImports: imports };
}

/** The compiler versions composer-core resolves, recorded in the lock. */
export function compilerVersions() {
  const version = (pkg) => JSON.parse(readFileSync(join(ROOT, "../../packages/composer-core/node_modules", pkg, "package.json"), "utf8")).version;
  return { ajv: version("ajv"), ajvFormats: version("ajv-formats") };
}

/** The generator (src/prepared-gates-build.ts), bundled for Node and imported. */
export async function loadGenerator() {
  const dir = mkdtempSync(join(tmpdir(), "authority-gates-"));
  try {
    const outfile = join(dir, "build.mjs");
    await build({ entryPoints: [join(ROOT, "src/prepared-gates-build.ts")], outfile, bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent" });
    return await import(pathToFileURL(outfile).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The repository's Workers' compatibility date; the proposed configuration (wrangler.jsonc) uses the same. */
export const RUNTIME = { compatibilityDate: "2026-08-08", compatibilityFlags: [] };
