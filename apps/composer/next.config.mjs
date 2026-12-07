import { fileURLToPath } from "node:url";
import { installedToolchain } from "./lib/toolchain.mjs";

/**
 * The Composer runs the governed pipeline in the browser. It imports runPipeline
 * + ScriptedAdapter from dspack-gen's SUPPORTED browser boundary
 * (`@aestheticfunction/dspack-gen/browser`, >= 0.3.2) — a clean subgraph whose
 * only Node dependency is node:crypto, the audit report's provenance hash.
 * Cloudflare Workers ban runtime `new Function` (AJV), so the deterministic
 * pipeline can't run in a Worker — but the browser can, and this shim closes the
 * one gap: node:crypto -> a synchronous, verified SHA-256 (lib/crypto-shim.mjs)
 * whose digest equals node:crypto's exactly, so provenance stays honest.
 *
 * Interface blocks (experimental; docs/BLOCKS.md). The DEFAULT build is today's
 * artifact, byte for byte, with no block code in it. An EXPERIMENTAL build
 * (NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1) is a sibling artifact in
 * out-experimental/ that is never production's deploy artifact (only the beta
 * deploys it; docs/deployment.md). Three things enforce that here, and none of
 * them is optional:
 *   - the flag is inlined as "0" or "1": an unset variable would stay a
 *     runtime read, and the literal `=== "1"` checks would not fold away;
 *   - the experimental/ directory (sidecars and the block runtime) is aliased
 *     to nothing unless the flag is on, a backstop under the dead-code folding;
 *   - the flag and the output directory must agree, or the build throws.
 *
 * The local-only artifact (D1.1b, PD4): NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER=1, with the experimental flag, builds
 * apps/composer/out-local, the only artifact that carries the connected workspace's client
 * (experimental/workspace/connected). It is served by the local demonstration runner (apps/composer-runner) and by
 * nothing else: no deploy config names it. Every other build replaces the client's one import with
 * connected-off.ts, so neither the default nor the deployable experimental artifact contains it; the deploy checks
 * refuse one that does (scripts/check-experimental-deploy.mjs, check-default-artifact.mjs).
 */
const cryptoShim = fileURLToPath(new URL("./lib/crypto-shim.mjs", import.meta.url));
const experimentalDir = fileURLToPath(new URL("./experimental", import.meta.url));
const workspaceDir = fileURLToPath(new URL("./experimental/workspace", import.meta.url));
const connectedOff = fileURLToPath(new URL("./experimental/workspace/connected-off.ts", import.meta.url));
const OUT_DIRS = ["out", "out-experimental", "out-local"];

/** @returns {import('next').NextConfig} */
export default function composerConfig(phase) {
  const flag = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? "1" : "0";
  const local = process.env.NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER === "1" ? "1" : "0";
  const outDir = process.env.COMPOSER_OUT_DIR || "out";
  if (phase === "phase-production-build") {
    if (!OUT_DIRS.includes(outDir)) {
      throw new Error(`COMPOSER_OUT_DIR must be "out", "out-experimental" or "out-local", not "${outDir}"`);
    }
    if (local === "1" && (flag !== "1" || outDir !== "out-local")) {
      throw new Error("NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER=1 builds only the local-only artifact, with the experimental flag, into out-local (pnpm --filter composer build:local)");
    }
    if (local !== "1" && outDir === "out-local") {
      throw new Error("out-local is the local-only artifact; set NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER=1 and NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 to build it");
    }
    if (flag === "1" && local !== "1" && outDir !== "out-experimental") {
      throw new Error("NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 builds only into out-experimental (pnpm --filter composer build:experimental); the deploy artifact never carries block code");
    }
    if (flag !== "1" && outDir === "out-experimental") {
      throw new Error("out-experimental is the experimental artifact; set NEXT_PUBLIC_COMPOSER_EXPERIMENTAL=1 to build it");
    }
  }
  return {
    output: "export",
    ...(phase === "phase-production-build" && outDir !== "out" ? { distDir: outDir } : {}),
    // The experimental workspace pins the lint and emitter versions it governs with (R1A-REVIEW L2). A default
    // build is given nothing new.
    env: { NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: flag, ...(flag === "1" ? { NEXT_PUBLIC_COMPOSER_TOOLCHAIN: JSON.stringify(installedToolchain()) } : {}) },
    transpilePackages: [
      "@dspack-studio/a2ui-ingest",
      "@dspack-studio/a2ui-versions",
      "@dspack-studio/composer-core",
      "@dspack-studio/shadcn-renderers",
      "@dspack-studio/wireframe-renderers",
      // C5a and C5b: shadcn/ui's form controls, drawn natively in the shown mode. Only the experimental workspace
      // imports them, so only an experimental build is told about them: a default build's configuration is unchanged.
      ...(flag === "1" ? ["@dspack-studio/shadcn-form-renderers"] : []),
    ],
    webpack: (config, { webpack }) => {
      config.resolve = config.resolve ?? {};
      // Bare "crypto" resolves via alias; the "node:crypto" URI scheme is
      // intercepted before alias resolution, so rewrite it with a
      // module-replacement plugin (webpack throws UnhandledSchemeError otherwise).
      config.resolve.alias = {
        ...(config.resolve.alias ?? {}),
        crypto: cryptoShim,
        ...(flag === "1" ? {} : { [experimentalDir]: false }),
      };
      config.plugins = config.plugins ?? [];
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^node:crypto$/, cryptoShim));
      // D1.1b: outside the local-only artifact, the workspace's one import of the connected client is the stub.
      if (local !== "1") {
        config.plugins.push(
          new webpack.NormalModuleReplacementPlugin(/^\.\/connected$/, (resource) => {
            if (resource.context === workspaceDir) resource.request = connectedOff;
          }),
        );
      }
      return config;
    },
  };
}
