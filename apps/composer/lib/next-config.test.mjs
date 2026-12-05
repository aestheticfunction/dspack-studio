/**
 * The build-time flag (Phase 1A, commit 5). A default build is byte-identical
 * to today's and carries no block code; an experimental build is a sibling
 * artifact that can never be production's deploy artifact. The config enforces both:
 * the flag is inlined as "0" or "1" (an unset variable would stay a runtime
 * read), the experimental directory is aliased away unless the flag is on,
 * and the flag and the output directory must agree, or the build throws.
 */
import { fileURLToPath } from "node:url";
import { installedToolchain } from "./toolchain.mjs";
import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config.mjs";

const PRODUCTION = "phase-production-build";
const resolved = (phase, env) => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_EXPERIMENTAL", env.flag ?? "");
  vi.stubEnv("COMPOSER_OUT_DIR", env.outDir ?? "");
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER", env.local ?? "");
  return nextConfig(phase);
};
/** The webpack plugins a config installs, with a replacement plugin that records what it was given. */
const plugins = (config) => {
  class NormalModuleReplacementPlugin {
    constructor(pattern, replace) {
      Object.assign(this, { pattern, replace });
    }
  }
  return config.webpack({ resolve: {}, plugins: [] }, { webpack: { NormalModuleReplacementPlugin } }).plugins;
};
const WORKSPACE = fileURLToPath(new URL("../experimental/workspace", import.meta.url));
const OFF = fileURLToPath(new URL("../experimental/workspace/connected-off.ts", import.meta.url));
/** What `./connected`, imported from `context`, resolves to under a config's plugins. */
const connectedFrom = (config, context) => {
  const resource = { context, request: "./connected" };
  for (const p of plugins(config)) if (p.pattern.test(resource.request)) typeof p.replace === "function" ? p.replace(resource) : (resource.request = p.replace);
  return resource.request;
};

afterEach(() => vi.unstubAllEnvs());

describe("next.config: the experimental flag and the output directory", () => {
  it("is a function of the build phase", () => {
    expect(typeof nextConfig).toBe("function");
  });

  it("default build: the flag is inlined as '0', the output is out/, and the experimental directory is aliased away", () => {
    const config = resolved(PRODUCTION, {});
    expect(config.env).toEqual({ NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: "0" });
    expect(config).not.toHaveProperty("distDir");
    const webpack = config.webpack({ resolve: {}, plugins: [] }, { webpack: { NormalModuleReplacementPlugin: class {} } });
    const aliases = Object.entries(webpack.resolve.alias).filter(([, v]) => v === false).map(([k]) => k);
    expect(aliases.some((k) => k.endsWith("/experimental"))).toBe(true);
  });

  it("experimental build: the flag is inlined as '1', the output is out-experimental/, and nothing is aliased away", () => {
    const config = resolved(PRODUCTION, { flag: "1", outDir: "out-experimental" });
    // The experimental build also carries the lint and emitter versions its composition workspace pins (M1).
    expect(config.env).toEqual({ NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: "1", NEXT_PUBLIC_COMPOSER_TOOLCHAIN: JSON.stringify(installedToolchain()) });
    expect(JSON.parse(config.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN)).toEqual({ lint: expect.stringMatching(/^\d+\.\d+\.\d+/), emit: expect.stringMatching(/^\d+\.\d+\.\d+/) });
    expect(config.distDir).toBe("out-experimental");
    const webpack = config.webpack({ resolve: {}, plugins: [] }, { webpack: { NormalModuleReplacementPlugin: class {} } });
    expect(Object.values(webpack.resolve.alias)).not.toContain(false);
  });

  it("the flag without the experimental output directory throws, so the deploy artifact can never carry block code", () => {
    expect(() => resolved(PRODUCTION, { flag: "1" })).toThrow(/out-experimental/);
    expect(() => resolved(PRODUCTION, { flag: "1", outDir: "out" })).toThrow(/out-experimental/);
  });

  it("the experimental output directory without the flag throws, and any other directory is refused", () => {
    expect(() => resolved(PRODUCTION, { outDir: "out-experimental" })).toThrow(/NEXT_PUBLIC_COMPOSER_EXPERIMENTAL/);
    expect(() => resolved(PRODUCTION, { flag: "1", outDir: "../elsewhere" })).toThrow(/COMPOSER_OUT_DIR/);
  });

  // D1.1b (PD4, AC2): the connected client is in the local-only artifact and nowhere else.
  it("default and experimental builds replace the workspace's connected client with the stub; nothing else is replaced", () => {
    for (const env of [{}, { flag: "1", outDir: "out-experimental" }]) {
      const config = resolved(PRODUCTION, env);
      expect(connectedFrom(config, WORKSPACE)).toBe(OFF);
      expect(connectedFrom(config, fileURLToPath(new URL("../app", import.meta.url)))).toBe("./connected");
    }
    expect(connectedFrom(resolved("phase-development-server", { flag: "1" }), WORKSPACE)).toBe(OFF);
  });

  it("the local-only build: the experimental flag, out-local, the connected client kept, and nothing new inlined", () => {
    const config = resolved(PRODUCTION, { flag: "1", local: "1", outDir: "out-local" });
    expect(config.distDir).toBe("out-local");
    expect(config.env).toEqual({ NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: "1", NEXT_PUBLIC_COMPOSER_TOOLCHAIN: JSON.stringify(installedToolchain()) });
    expect(connectedFrom(config, WORKSPACE)).toBe("./connected");
  });

  it("the local-only artifact is built only with both flags into out-local, and out-local never holds another build", () => {
    expect(() => resolved(PRODUCTION, { local: "1", outDir: "out-local" })).toThrow(/out-local/);
    expect(() => resolved(PRODUCTION, { flag: "1", local: "1", outDir: "out-experimental" })).toThrow(/out-local/);
    expect(() => resolved(PRODUCTION, { flag: "1", local: "1" })).toThrow(/out-local/);
    expect(() => resolved(PRODUCTION, { flag: "1", outDir: "out-local" })).toThrow(/NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER/);
    expect(() => resolved(PRODUCTION, { outDir: "out-local" })).toThrow(/NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER/);
  });

  it("the dev server never throws over the flag; it only inlines it", () => {
    expect(resolved("phase-development-server", { flag: "1" }).env).toEqual({ NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: "1", NEXT_PUBLIC_COMPOSER_TOOLCHAIN: JSON.stringify(installedToolchain()) });
    expect(resolved("phase-development-server", {}).env).toEqual({ NEXT_PUBLIC_COMPOSER_EXPERIMENTAL: "0" });
  });
});
