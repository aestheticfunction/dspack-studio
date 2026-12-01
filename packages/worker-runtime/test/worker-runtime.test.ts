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
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EMPTY_AUTHORITY, evaluateEligibility } from "@dspack-studio/composer-core/authority";
import { prepareGates, recheck } from "@dspack-studio/composer-core/compositions";
import { countCodeGeneration, governors, governorsUnder, packaged, runChecks, serverToolchain, TOOLCHAIN, VERSIONS, whatIfContract } from "../src/engine";
import { generate } from "../src/prepared-gates-build";
import lock from "../prepared-gates.lock.json";
import contractDoc from "../../../apps/composer/astryx-project/astryx.dspack.json";
import profileDoc from "../../../apps/composer/astryx-project/astryx.profile.json";
// @ts-expect-error: a plain ES module helper shared with scripts/startup.mjs
import { bundle, RUNTIME, workerOptions } from "../scripts/bundle.mjs";

const out = mkdtempSync(join(tmpdir(), "s1a-worker-runtime-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** Run one bundled Worker once, in a fresh runtime, and return its JSON answer. */
async function inWorker(file: string, flags: string[] = RUNTIME.compatibilityFlags, path = "/"): Promise<any> {
  const mf = new Miniflare(workerOptions(file, flags, []));
  try {
    const response = await mf.dispatchFetch(`http://worker.test${path}`);
    return JSON.parse(await response.text());
  } finally {
    await mf.dispose();
  }
}

const canonical = (x: unknown) => JSON.stringify(x);
let node: Awaited<ReturnType<typeof runChecks>>;
/** Node, prepared at runtime, under the server's toolchain (which names the artifact): the B1 comparison. */
let nodeServer: Awaited<ReturnType<typeof runChecks>>;
const ARTIFACT = new URL("../generated/prepared-gates.json", import.meta.url);
const bundles: Record<string, { outfile: string; bytes: number; externalImports: string[] }> = {};

beforeAll(async () => {
  node = await runChecks(await governors("lazy"), await packaged());
  nodeServer = await runChecks(await governorsUnder(serverToolchain(lock)), await packaged());
  for (const mode of ["request", "startup", "startup-par", "startup-eager", "startup-par-eager"]) {
    bundles[mode] = await bundle("probe.ts", join(out, `probe-${mode}.mjs`), { __MODE__: mode, __WHAT_IF__: false });
  }
  for (const [name, entry] of [["authority", "authority-startup.ts"], ["shared", "authority-startup-shared.ts"], ["independent", "authority-startup-independent.ts"]] as const) {
    bundles[name] = await bundle(entry, join(out, `${name}.mjs`));
    bundles[`${name}Count`] = await bundle(entry, join(out, `${name}-count.mjs`), { __COUNT_STARTUP__: true });
  }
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

  /** Server-style eligibility in Node, under the governors given. */
  async function eligibilityIn(govs: Awaited<ReturnType<typeof governors>>) {
    const expected: Record<string, unknown> = {};
    for (const v of VERSIONS) {
      for (const c of (await packaged()).filter((d) => d.status === "approved")) {
        const check = { definition: c, approval: (await recheck(govs[v], c)).approval ?? null };
        const e = await evaluateEligibility({ definition: c, host: undefined, check, governor: govs[v], authority: { available: true }, record: EMPTY_AUTHORITY, approvalGeneration: 0, promotionBlockers: [], packagedApproval: null });
        expected[`${c.id}@${c.version}/${v}`] = { eligible: e.eligible, findings: e.findings };
      }
    }
    return expected;
  }

  for (const flags of [[], ["nodejs_compat"]]) {
    it(`the representative authority startup, B1 (flags: ${flags.join(",") || "none"}): identical to Node under the server's pins, server eligibility as in Node, no code generated while serving`, async () => {
      const r = await inWorker(bundles.authority!.outfile, flags);
      expect(canonical(r.results)).toBe(canonical(nodeServer));
      expect(r.codeGenerationDuringRequest).toBe(0);
      expect(canonical(r.eligibility)).toBe(canonical(await eligibilityIn(await governorsUnder(serverToolchain(lock)))));
      for (const e of Object.values(r.eligibility as Record<string, { eligible: boolean }>)) expect(e.eligible).toBe(false);
    }, 60_000);
  }

  it("B1 against the historical baseline: everything identical but the toolchain pin, which names the artifact, by design", async () => {
    const r = await inWorker(bundles.authority!.outfile);
    const keys = Object.keys(node);
    expect(Object.keys(r.results)).toEqual(keys);
    for (const k of keys) {
      expect(r.results[k].pins.toolchainSha256, k).not.toBe((node[k] as any).pins.toolchainSha256);
      const strip = (x: any) => ({ ...x, pins: { ...x.pins, toolchainSha256: "(server-specific)" } });
      expect(canonical(strip(r.results[k])), k).toBe(canonical(strip(node[k])));
    }
  }, 60_000);

  for (const name of ["shared", "independent"] as const) {
    it(`the ${name === "shared" ? "shared-preparation" : "original two-governor"} startup: identical to the historical baseline, no code generated while serving`, async () => {
      const r = await inWorker(bundles[name]!.outfile);
      expect(canonical(r.results)).toBe(canonical(node));
      expect(r.codeGenerationDuringRequest).toBe(0);
      expect(canonical(r.eligibility)).toBe(canonical(await eligibilityIn(await governors("lazy"))));
    }, 60_000);
  }
});

describe("the build-time preparation's integrity, in the Worker", () => {
  it("is reproducible: built again from the same inputs, it is byte-identical to the bundled artifact and to its lock", async () => {
    const version = (pkg: string) => JSON.parse(readFileSync(new URL(`../../composer-core/node_modules/${pkg}/package.json`, import.meta.url), "utf8")).version;
    const compiler = { ajv: version("ajv"), ajvFormats: version("ajv-formats") };
    const a = await generate(compiler);
    const b = await generate(compiler);
    expect(JSON.stringify(a.artifact)).toBe(JSON.stringify(b.artifact));
    expect(JSON.stringify(a.artifact)).toBe(readFileSync(ARTIFACT, "utf8"));
    expect(JSON.stringify(a.lock)).toBe(JSON.stringify(lock));
  });

  /** A Worker bundled with an altered artifact: it must not start, and must say why. */
  async function startsWith(artifact: unknown): Promise<{ answered: unknown; logs: string }> {
    const file = join(out, `altered-${Math.random().toString(36).slice(2)}.json`);
    writeFileSync(file, JSON.stringify(artifact));
    const b = await bundle("authority-startup.ts", `${file}.mjs`, {}, { "prepared-gates.json": file });
    const logs: unknown[] = [];
    let mf: Miniflare | undefined;
    let answered: unknown = null;
    let failure = "";
    try {
      mf = new Miniflare(workerOptions(b.outfile, RUNTIME.compatibilityFlags, logs));
      await mf.ready;
      const response = await mf.dispatchFetch("http://worker.test/");
      answered = { status: response.status, body: (await response.text()).slice(0, 2000) };
    } catch (error) {
      failure = String((error as Error)?.message ?? error);
    } finally {
      await mf?.dispose().catch(() => undefined);
    }
    return { answered, logs: `${JSON.stringify(logs)} ${failure}` };
  }

  for (const [what, alter] of [
    ["validator code made to accept anything", (a: any) => (a.validators.source = a.validators.source.replace(/return errors === 0;/, "return true;"))],
    ["a catalog-gate failure added", (a: any) => a.gates.catalogFailures.push({ gate: "A2", version: "1.0", message: "x" })],
    ["a catalog changed", (a: any) => (a.catalogs["1.0"].title = "another")],
  ] as const) {
    it(`refuses to start with an altered artifact (${what}), and never compiles in its place`, async () => {
      const artifact = JSON.parse(readFileSync(ARTIFACT, "utf8"));
      const before = JSON.stringify(artifact);
      alter(artifact);
      expect(JSON.stringify(artifact)).not.toBe(before);
      const r = await startsWith(artifact);
      // No checks were served: either nothing answered, or the answer is the runtime's error, not results.
      const body = (r.answered as { body?: string } | null)?.body ?? "";
      expect(body).not.toContain("\"results\"");
      expect(`${body} ${r.logs}`).toMatch(/prepared gates refused: the artifact is not the one its lock names/);
    }, 60_000);
  }
});

describe("compilation at startup, counted in the Worker", () => {
  it("one shared preparation compiles once what two independent governors compile twice; B1 compiles none of it; nothing is compiled while serving", async () => {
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
    const built = await inWorker(bundles.authorityCount!.outfile);
    const shared = await inWorker(bundles.sharedCount!.outfile);
    const independent = await inWorker(bundles.independentCount!.outfile);
    expect(onePreparation).toBeGreaterThan(0);
    expect(shared.startupCodeGeneration).toBeGreaterThan(0);
    expect(independent.startupCodeGeneration - shared.startupCodeGeneration).toBe(onePreparation);
    // B1: no preparation compiled at startup; one evaluation of the verified validator code instead.
    expect(shared.startupCodeGeneration - built.startupCodeGeneration).toBe(onePreparation - 1);
    for (const r of [built, shared, independent]) expect(r.codeGenerationDuringRequest).toBe(0);
    // Counting changed nothing: the counted Workers give the same results.
    expect(canonical(built.results)).toBe(canonical(nodeServer));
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
