/**
 * S1a: the permanent Worker-runtime compatibility test.
 *
 * The engine and the authority's shared rules are bundled as Workers and run in the local Cloudflare Worker
 * runtime (workerd, through miniflare: no account, no Wrangler, nothing sent to Cloudflare). Node is the baseline:
 * the engine exactly as the browser and every existing test run it, validators compiled lazily.
 *
 * Required: with validators compiled at startup, every packaged check at both A2UI versions (12 checks, every
 * scenario, every reason, all eight pins, the SHA-256 of every emitted message batch) is byte-identical to Node,
 * and no code is generated while a request is served. The controls show that each part of that can fail: the
 * runtime refuses code generation in a request; the probe's three unchanged modes are refused; and a Worker built
 * from another contract is told apart from the baseline.
 */
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EMPTY_AUTHORITY, evaluateEligibility } from "@dspack-studio/composer-core/authority";
import { prepareGates, recheck } from "@dspack-studio/composer-core/compositions";
import { countCodeGeneration, governors, packaged, runChecks, TOOLCHAIN, VERSIONS, whatIfContract } from "../src/engine";
import contractDoc from "../../../apps/composer/astryx-project/astryx.dspack.json";
import profileDoc from "../../../apps/composer/astryx-project/astryx.profile.json";
// @ts-expect-error: a plain ES module helper shared with scripts/startup.mjs
import { bundle, RUNTIME, workerOptions } from "../scripts/bundle.mjs";

const out = mkdtempSync(join(tmpdir(), "s1a-worker-runtime-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** Run one bundled Worker once, in a fresh runtime, and return its JSON answer. */
async function inWorker(file: string, flags: string[] = RUNTIME.compatibilityFlags, path = "/"): Promise<any> {
  const mf = new Miniflare(workerOptions(file, flags));
  try {
    const response = await mf.dispatchFetch(`http://worker.test${path}`);
    return JSON.parse(await response.text());
  } finally {
    await mf.dispose();
  }
}

const canonical = (x: unknown) => JSON.stringify(x);
let node: Awaited<ReturnType<typeof runChecks>>;
const bundles: Record<string, { outfile: string; bytes: number; externalImports: string[] }> = {};

beforeAll(async () => {
  node = await runChecks(await governors("lazy"), await packaged());
  for (const mode of ["request", "startup", "startup-par", "startup-eager", "startup-par-eager"]) {
    bundles[mode] = await bundle("probe.ts", join(out, `probe-${mode}.mjs`), { __MODE__: mode, __WHAT_IF__: false });
  }
  bundles.authority = await bundle("authority-startup.ts", join(out, "authority-startup.mjs"));
  bundles.independent = await bundle("authority-startup-independent.ts", join(out, "authority-startup-independent.mjs"));
  bundles.authorityCount = await bundle("authority-startup.ts", join(out, "authority-startup-count.mjs"), { __COUNT_STARTUP__: true });
  bundles.independentCount = await bundle("authority-startup-independent.ts", join(out, "authority-startup-independent-count.mjs"), { __COUNT_STARTUP__: true });
  bundles.codegen = await bundle("codegen.ts", join(out, "codegen.mjs"));
}, 120_000);

describe("the baseline", () => {
  it("is the installed toolchain, and covers 12 checks at both A2UI versions, every one passing", () => {
    const version = (p: string) => JSON.parse(readFileSync(new URL(`../node_modules/${p}/package.json`, import.meta.url), "utf8")).version;
    expect({ lint: version("@aestheticfunction/dspack-gen"), emit: version("@dspack-studio/composer-core/node_modules/@aestheticfunction/dspack-emit") }).toEqual(TOOLCHAIN);
    const keys = Object.keys(node);
    expect(keys).toHaveLength(12);
    for (const v of VERSIONS) expect(keys.filter((k) => k.endsWith(`/${v}`))).toHaveLength(6);
    for (const k of keys) expect(node[k], k).toMatchObject({ ok: true });
    const scenarios = keys.reduce((n, k) => n + ((node[k] as { scenarios: unknown[] }).scenarios.length), 0);
    expect(scenarios).toBe(38);
  });

  it("every bundle is self-contained: no import left for the runtime to resolve", () => {
    for (const [name, b] of Object.entries(bundles)) expect(b.externalImports, name).toEqual([]);
  });
});

describe("the runtime's own rule (control)", () => {
  it("allows code generation during startup and refuses it while serving a request", async () => {
    const r = await inWorker(bundles.codegen!.outfile);
    expect(r.atStartup).toBe("42");
    expect(r.inRequest).toMatch(/^EvalError: Code generation from strings disallowed/);
    expect(r.evalInRequest).toMatch(/^EvalError: Code generation from strings disallowed/);
  });
});

describe("validators compiled at startup", () => {
  for (const mode of ["startup-eager", "startup-par-eager"]) {
    it(`${mode}: every check identical to Node, and no code generated while serving`, async () => {
      const r = await inWorker(bundles[mode]!.outfile);
      expect(r.startupError).toBeNull();
      expect(r.fatal).toBeNull();
      expect(canonical(r.results)).toBe(canonical(node));
      expect(r.codeGenerationDuringRequest).toBe(0);
    }, 60_000);
  }

  for (const [name, flags] of [["authority", []], ["authority", ["nodejs_compat"]], ["independent", []]] as const) {
    const what = name === "authority" ? "the representative authority startup, one shared gate preparation" : "the original two-governor startup";
    it(`${what} (flags: ${flags.join(",") || "none"}): identical checks, server eligibility as in Node, no code generated`, async () => {
      const r = await inWorker(bundles[name]!.outfile, [...flags]);
      expect(canonical(r.results)).toBe(canonical(node));
      expect(r.codeGenerationDuringRequest).toBe(0);
      // The shared authority rules, as a server applies them (no packaged approval counted), agree with Node.
      const govs = await governors("lazy");
      const expected: Record<string, unknown> = {};
      for (const v of VERSIONS) {
        for (const c of (await packaged()).filter((d) => d.status === "approved")) {
          const check = { definition: c, approval: (await recheck(govs[v], c)).approval ?? null };
          const e = await evaluateEligibility({ definition: c, host: undefined, check, governor: govs[v], authority: { available: true }, record: EMPTY_AUTHORITY, approvalGeneration: 0, promotionBlockers: [], packagedApproval: null });
          expected[`${c.id}@${c.version}/${v}`] = { eligible: e.eligible, findings: e.findings };
        }
      }
      expect(canonical(r.eligibility)).toBe(canonical(expected));
      // And nothing is eligible: on a server, no packaged approval exists until a person records one.
      for (const e of Object.values(r.eligibility as Record<string, { eligible: boolean }>)) expect(e.eligible).toBe(false);
    }, 60_000);
  }
});

describe("compilation at startup, counted in the Worker", () => {
  it("one shared preparation compiles once what two independent governors compile twice, and nothing is compiled while serving", async () => {
    // What one eager preparation compiles, counted in Node once the module-level compilations have happened.
    await governors("eager");
    const [realFunction, realEval] = [globalThis.Function, globalThis.eval];
    let onePreparation: number;
    try {
      const counter = countCodeGeneration();
      await prepareGates({ contract: contractDoc as never, profileJson: profileDoc as never, toolchain: { ...TOOLCHAIN }, compile: "eager" });
      onePreparation = counter.count;
    } finally {
      Object.assign(globalThis, { Function: realFunction, eval: realEval });
    }
    const shared = await inWorker(bundles.authorityCount!.outfile);
    const independent = await inWorker(bundles.independentCount!.outfile);
    expect(onePreparation).toBeGreaterThan(0);
    expect(shared.startupCodeGeneration).toBeGreaterThan(0);
    expect(independent.startupCodeGeneration - shared.startupCodeGeneration).toBe(onePreparation);
    expect(shared.codeGenerationDuringRequest).toBe(0);
    expect(independent.codeGenerationDuringRequest).toBe(0);
    // Counting changed nothing: the counted Workers give the same results.
    expect(canonical(shared.results)).toBe(canonical(node));
    expect(canonical(independent.results)).toBe(canonical(node));
  }, 60_000);
});

describe("the probe's unchanged modes are refused (negative controls)", () => {
  it("request: building a governor inside a request fails on code generation", async () => {
    const r = await inWorker(bundles.request!.outfile);
    expect(r.results).toBeNull();
    expect(r.fatal).toMatch(/Code generation from strings disallowed/);
  }, 60_000);

  for (const mode of ["startup", "startup-par"]) {
    it(`${mode}: lazily compiled validators are refused at the gates, so no check matches Node`, async () => {
      const r = await inWorker(bundles[mode]!.outfile);
      expect(r.startupError).toBeNull();
      const keys = Object.keys(node);
      const differing = keys.filter((k) => canonical(r.results[k]) !== canonical(node[k]));
      expect(differing).toEqual(keys);
      for (const k of keys) expect(r.results[k].ok, k).toBe(false);
      expect(JSON.stringify(r.results)).toMatch(/gates failed: Code generation from strings disallowed/);
      // The attempts are seen, and refused.
      expect(r.codeGenerationDuringRequest).toBeGreaterThan(0);
    }, 60_000);
  }
});

describe("the comparison tells results apart (control)", () => {
  it("a Worker built from another contract differs from the baseline, and equals Node under that contract", async () => {
    const file = (await bundle("probe.ts", join(out, "probe-whatif.mjs"), { __MODE__: "startup-eager", __WHAT_IF__: true })).outfile;
    const r = await inWorker(file);
    expect(r.fatal).toBeNull();
    const expected = await runChecks(await governors("lazy", whatIfContract()), await packaged());
    // Not vacuous: all 12 checks ran; every pin set changed (the contract hash is a pin); and the rule edit changed
    // what at least one check concludes.
    expect(Object.keys(expected)).toHaveLength(12);
    for (const k of Object.keys(node)) expect((expected[k] as { pins: unknown }).pins, k).not.toEqual((node[k] as { pins: unknown }).pins);
    const flipped = Object.keys(node).filter((k) => (expected[k] as { ok: boolean }).ok !== (node[k] as { ok: boolean }).ok);
    expect(flipped.length).toBeGreaterThan(0);
    expect(canonical(r.results)).not.toBe(canonical(node));
    expect(canonical(r.results)).toBe(canonical(expected));
  }, 60_000);
});
