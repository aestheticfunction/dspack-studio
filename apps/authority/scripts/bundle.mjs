/**
 * Bundles the authority as one Worker module, the way Wrangler would: one ES module, platform neutral, resolved with
 * the workerd/worker/browser conditions, nothing minified. `cloudflare:*` (the Durable Object base class) and Node
 * built-ins stay external. `replace` maps an imported file's name to another file, for the controls (a changed
 * profile and its own gate preparation, for the pin test).
 *
 * The build's source identity (S1c, the follow-up review's first residual finding). Every bundle is built twice. The
 * first pass only lists what goes into it (esbuild's metafile), and the source digest is computed from that list:
 *   - the path and SHA-256 of every bundled file: the authority's own code, composer-core, the contract, the profile,
 *     the gate preparation and its lock, and every dependency;
 *   - the directory's migrations, applied beside the Worker;
 *   - the bundler's own version and options;
 *   - the runtime's compatibility settings.
 * The second pass writes the digest into the bundle (`__AUTHORITY_SOURCE_SHA256__`), where src/build.ts combines it
 * into the build identity a toolchain epoch names. Nothing is raised by hand: any change to anything the Worker runs,
 * or to how it is built, is a different build. The same tree gives the same bytes and the same identity.
 */
import { createHash } from "node:crypto";
import { build, version as esbuildVersion } from "esbuild";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** The repository's Workers' compatibility date; the proposed configuration (wrangler.jsonc) uses the same. */
export const RUNTIME = { compatibilityDate: "2026-08-08", compatibilityFlags: [] };

const OPTIONS = { bundle: true, format: "esm", platform: "neutral", target: "es2022", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], external: ["node:*", "cloudflare:*"] };

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/**
 * The source digest of a bundle, from the files esbuild put in it (paths relative to apps/authority, as the metafile
 * lists them). Exported so that a deployment preflight, and the tests, compute exactly what the bundler writes.
 */
export function sourceDigest(inputs, define = {}) {
  const files = [...new Set(inputs)].sort().map((path) => [path.split("\\").join("/"), sha256(readFileSync(isAbsolute(path) ? path : join(ROOT, path)))]);
  const migrations = readdirSync(join(ROOT, "migrations/d1")).filter((f) => f.endsWith(".sql")).sort().map((f) => [`migrations/d1/${f}`, sha256(readFileSync(join(ROOT, "migrations/d1", f)))]);
  return sha256(JSON.stringify({ scheme: "composer-authority-source/1", esbuild: esbuildVersion, options: OPTIONS, define, runtime: RUNTIME, files, migrations }));
}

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
  const defined = Object.fromEntries(Object.entries(define).map(([k, v]) => [k, JSON.stringify(v)]));
  const common = { ...OPTIONS, plugins, entryPoints: [isAbsolute(entry) ? entry : join(ROOT, entry)], absWorkingDir: ROOT, logLevel: "silent", metafile: true };
  // Pass 1: only what goes into the bundle.
  const listed = await build({ ...common, outfile, write: false, define: { ...defined, __AUTHORITY_SOURCE_SHA256__: "undefined" } });
  const sourceSha256 = sourceDigest(Object.keys(listed.metafile.inputs), define);
  // Pass 2: the bundle, carrying its own source digest.
  const result = await build({ ...common, outfile, define: { ...defined, __AUTHORITY_SOURCE_SHA256__: JSON.stringify(sourceSha256) } });
  const inputs = Object.keys(result.metafile.inputs);
  if (sourceDigest(inputs, define) !== sourceSha256) throw new Error("the bundle's inputs changed between its two passes");
  const imports = Object.values(result.metafile.outputs).flatMap((o) => o.imports.map((i) => i.path));
  return { outfile, bytes: Object.values(result.metafile.outputs).reduce((n, o) => n + o.bytes, 0), externalImports: imports, sourceSha256, inputs };
}

/** The compiler versions composer-core resolves, recorded in the lock. */
export function compilerVersions() {
  const version = (pkg) => JSON.parse(readFileSync(join(ROOT, "../../packages/composer-core/node_modules", pkg, "package.json"), "utf8")).version;
  return { ajv: version("ajv"), ajvFormats: version("ajv-formats") };
}

/** The generator (src/prepared-gates-build.ts), bundled for Node and imported. */
export async function loadGenerator() {
  return loadForNode("src/prepared-gates-build.ts");
}

/** A source module bundled for Node and imported (the build identity's own code, for a preflight, uses this too). */
export async function loadForNode(entry) {
  const dir = mkdtempSync(join(tmpdir(), "authority-node-"));
  try {
    const outfile = join(dir, "module.mjs");
    await build({ entryPoints: [join(ROOT, entry)], outfile, bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent" });
    return await import(pathToFileURL(outfile).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
