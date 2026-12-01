/**
 * S1a B1: the gate preparation built at build time, verified against its trusted lock, loaded at startup.
 *
 * Required: reproducible from identical inputs; identical to the runtime preparation under the same effective pins,
 * at both A2UI versions, for valid and malformed instances alike; the only pin that differs from a browser's is the
 * toolchain's, by design, because the server's toolchain names the artifact; one code evaluation when loaded and none
 * afterwards; nothing shared can be changed or leak between governors; and every missing, malformed, incompatible or
 * altered artifact (catalogs, companions, gate results or validator code) is refused, with no fallback.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGovernor, type Governor, type Toolchain } from "../compositions/governance";
import { recheck } from "../compositions/host";
import { instantiate } from "../compositions/instantiate";
import { loadCompositions } from "../compositions/load";
import type { CompositionDefinition } from "../compositions/schema";
import { contract, lint, profileJson, readJson, REPO, TOOLCHAIN } from "../compositions/spike/fixtures";
import { buildPreparedGates } from "./build";
import { loadPreparedGates, type PreparedGatesArtifact, type PreparedGatesLock } from "./index";

type Json = Record<string, any>;

// For the compile-error case only: a catalog whose Text component references nothing that exists.
const breakage = vi.hoisted(() => ({ component: null as string | null }));
vi.mock("@aestheticfunction/dspack-emit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@aestheticfunction/dspack-emit")>();
  return {
    ...real,
    transformFromJson: (...args: Parameters<typeof real.transformFromJson>) => {
      const out = real.transformFromJson(...args);
      const component = breakage.component;
      const catalog = out.catalog as { components?: Record<string, Record<string, unknown>> };
      if (component && catalog.components?.[component]) catalog.components[component] = { allOf: [catalog.components[component], { $ref: "#/$defs/does-not-exist" }] };
      return out;
    },
  };
});

const VERSIONS = ["0.9.1", "1.0"] as const;
const version = (pkg: string) => JSON.parse(readFileSync(`${REPO}packages/composer-core/node_modules/${pkg}/package.json`, "utf8")).version as string;
const COMPILER = { ajv: version("ajv"), ajvFormats: version("ajv-formats") };
const build = (over: Partial<Parameters<typeof buildPreparedGates>[0]> = {}) => buildPreparedGates({ contract: contract(), profileJson: profileJson(), toolchain: TOOLCHAIN, compiler: COMPILER, ...over });
const serverToolchain = (lock: PreparedGatesLock): Toolchain => ({ ...TOOLCHAIN, preparedGates: lock.artifactSha256 });
const load = (artifact: unknown, lock: unknown, over: Partial<Parameters<typeof loadPreparedGates>[2]> = {}) =>
  loadPreparedGates(artifact, lock, { contract: contract(), profileJson: profileJson(), toolchain: { ...TOOLCHAIN, preparedGates: String((lock as PreparedGatesLock | undefined)?.artifactSha256) }, ...over });
const governor = (messageVersion: "0.9.1" | "1.0", over: Partial<Parameters<typeof createGovernor>[0]> = {}) =>
  createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN, messageVersion, ...over });
const library = async (): Promise<CompositionDefinition[]> => (await loadCompositions(readJson("apps/composer/experimental/compositions/astryx.compositions.json"), { baseContract: contract() })).usable;
/** A JSON round trip: what the authority bundles is the artifact as JSON. */
const asShipped = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const RealFunction = globalThis.Function;
let generated = 0;
function countCodeGeneration() {
  generated = 0;
  const counting: FunctionConstructor = new Proxy(RealFunction, {
    construct(target, args, newTarget): object {
      generated++;
      return Reflect.construct(target, args, newTarget === counting ? target : newTarget);
    },
    apply(target, self, args): unknown {
      generated++;
      return Reflect.apply(target, self, args);
    },
  });
  (globalThis as { Function: FunctionConstructor }).Function = counting;
}
afterEach(() => {
  (globalThis as { Function: FunctionConstructor }).Function = RealFunction;
  breakage.component = null;
});

async function checks(g: Governor, cs: CompositionDefinition[]) {
  const out: Record<string, any> = {};
  for (const c of cs) {
    const r = await recheck(g, c);
    const messages: Record<string, unknown> = {};
    for (const [i, s] of c.scenarios.entries()) {
      const shown = await instantiate(g, c, { surfaceId: `s1a-${c.id}-${c.version}-${i + 1}`, data: s.data, state: s.state });
      messages[s.id] = shown.ok ? shown.instance.messages : { refused: shown.stage, reason: shown.reason };
    }
    out[`${c.id}@${c.version}/${g.messageVersion}`] = { ok: r.ok, scenarios: r.scenarios, pins: r.approval?.pins ?? null, messages };
  }
  return out;
}

/** Malformed instances of several kinds, made from a valid one. */
async function malformed(g: Governor, cs: CompositionDefinition[]): Promise<unknown[][]> {
  const c = cs.find((d) => d.id === "hotel-results" && d.version === 1)!;
  const s = c.scenarios.find((x) => x.expect === "ok")!;
  const shown = await instantiate(g, c, { surfaceId: `s1a-malformed-${g.messageVersion}`, data: s.data, state: s.state });
  if (!shown.ok) throw new Error("the scenario should be shown");
  const variants: Array<(cs: Json[]) => void> = [
    (x) => (x[1]!.unknownProperty = "x"),
    (x) => (x[3]!.anotherUnknown = 1),
    (x) => (x[1]!.component = "NoSuchComponent"),
    (x) => {
      const key = Object.keys(x[1]!).find((k) => k !== "id" && k !== "component")!;
      x[1]![key] = { wrong: "type" };
    },
    (x) => {
      for (const k of Object.keys(x[2]!)) if (k !== "id" && k !== "component") x[2]![k] = { nested: [1, 2, 3] };
    },
  ];
  return variants.map((mutate) => {
    const messages = structuredClone(shown.instance.messages) as Json[];
    mutate(messages.find((m) => m.updateComponents)!.updateComponents.components);
    return messages;
  });
}

describe("built at build time, reproducibly", () => {
  it("gives byte-identical artifacts and locks from identical inputs", async () => {
    const a = await build();
    const b = await build();
    expect(JSON.stringify(a.artifact)).toBe(JSON.stringify(b.artifact));
    expect(JSON.stringify(a.lock)).toBe(JSON.stringify(b.lock));
  });

  it("the artifact holds catalogs, companions, gate results and validator code, and no hash of itself or authorization state", async () => {
    const { artifact, lock } = await build();
    expect(Object.keys(artifact).sort()).toEqual(["catalogs", "companions", "gates", "schema", "validators", "versions"]);
    expect(Object.keys(artifact.gates).sort()).toEqual(["admitted", "catalogFailures", "compileErrors"]);
    expect(JSON.stringify(artifact)).not.toContain(lock.artifactSha256);
    expect(artifact.companions["0.9.1"]).toEqual([]);
    expect(artifact.companions["1.0"]).toHaveLength(1);
    expect(lock.compiler).toMatchObject({ ajv: COMPILER.ajv, ajvFormats: COMPILER.ajvFormats, generator: "ajv/dist/standalone" });
  });

  it("a different input gives a different artifact: contract, profile, toolchain or versions", async () => {
    const base = (await build()).lock.artifactSha256;
    const otherContract = contract();
    (otherContract.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives")!.requiredSubComponents[0].min = 4;
    const otherProfile = profileJson();
    otherProfile.catalogDescription = `${String(otherProfile.catalogDescription)} (another profile)`;
    // The rule edit is lint's, not the catalog's: same artifact, other lock inputs.
    const ruleEdit = await build({ contract: otherContract });
    expect(ruleEdit.lock.inputs.contractSha256).not.toBe((await build()).lock.inputs.contractSha256);
    expect((await build({ profileJson: otherProfile })).lock.artifactSha256).not.toBe(base);
    expect((await build({ versions: ["0.9.1"] })).lock.artifactSha256).not.toBe(base);
    expect((await build({ toolchain: { ...TOOLCHAIN, emit: "0.0.0" } })).lock.inputs.toolchain.emit).toBe("0.0.0");
  });
});

describe("loaded at startup: identical to the runtime preparation", () => {
  it("under the same effective toolchain, every check, scenario, reason, pin and message is identical, at both A2UI versions", async () => {
    const { artifact, lock } = await build();
    const gates = await load(asShipped(artifact), asShipped(lock));
    const toolchain = serverToolchain(lock);
    const cs = await library();
    let compared = 0;
    for (const v of VERSIONS) {
      const runtime = await checks(await governor(v, { toolchain }), cs);
      const built = await checks(await governor(v, { toolchain, gates }), cs);
      expect(JSON.stringify(built)).toBe(JSON.stringify(runtime));
      compared += Object.keys(runtime).length;
    }
    expect(compared).toBe(12);
  });

  it("against a browser's governors, only the toolchain pin differs, by design: the server's toolchain names the artifact", async () => {
    const { artifact, lock } = await build();
    const gates = await load(asShipped(artifact), asShipped(lock));
    const cs = await library();
    for (const v of VERSIONS) {
      const browser = await checks(await governor(v), cs);
      const server = await checks(await governor(v, { toolchain: serverToolchain(lock), gates }), cs);
      for (const k of Object.keys(browser)) {
        expect(server[k].pins.toolchainSha256).not.toBe(browser[k].pins.toolchainSha256);
        const strip = (x: any) => ({ ...x, pins: { ...x.pins, toolchainSha256: "(server-specific)" } });
        expect(JSON.stringify(strip(server[k]))).toBe(JSON.stringify(strip(browser[k])));
      }
    }
  });

  it("malformed instances are refused exactly as the runtime preparation refuses them", async () => {
    const { artifact, lock } = await build();
    const gates = await load(asShipped(artifact), asShipped(lock));
    const toolchain = serverToolchain(lock);
    const cs = await library();
    for (const v of VERSIONS) {
      const runtime = await governor(v, { toolchain });
      const built = await governor(v, { toolchain, gates });
      const reports = (await malformed(runtime, cs)).map((messages) => {
        const r = built.gates(messages);
        expect(JSON.stringify(r)).toBe(JSON.stringify(runtime.gates(messages)));
        return r;
      });
      expect(reports.filter((r) => !r.pass)).toHaveLength(5);
    }
  });

  it("a validator that cannot compile refuses where it is first used, with the same message, built or at runtime", async () => {
    breakage.component = "Text";
    const { artifact, lock } = await build();
    expect(Object.keys(artifact.gates.compileErrors["0.9.1"]!).length + Object.keys(artifact.gates.compileErrors["1.0"]!).length).toBeGreaterThan(0);
    const gates = await load(asShipped(artifact), asShipped(lock));
    const toolchain = serverToolchain(lock);
    const cs = await library();
    for (const v of VERSIONS) {
      const runtime = await checks(await governor(v, { toolchain, compile: "eager" }), cs);
      const built = await checks(await governor(v, { toolchain, gates }), cs);
      expect(JSON.stringify(built)).toBe(JSON.stringify(runtime));
      expect(JSON.stringify(built)).toMatch(/gates failed: [^"]*does-not-exist/);
    }
  });

  it("loading evaluates the verified code once; nothing is generated afterwards, by either governor", async () => {
    const { artifact, lock } = await build();
    countCodeGeneration();
    const gates = await load(asShipped(artifact), asShipped(lock));
    expect(generated).toBe(1);
    const toolchain = serverToolchain(lock);
    const a = await governor("0.9.1", { toolchain, gates });
    const b = await governor("1.0", { toolchain, gates });
    generated = 0;
    const cs = await library();
    await checks(a, cs);
    await checks(b, cs);
    expect(generated).toBe(0);
  });

  it("nothing shared can be changed, and gating through one governor never changes another's reports", async () => {
    const { artifact, lock } = await build();
    const gates = await load(asShipped(artifact), asShipped(lock));
    const toolchain = serverToolchain(lock);
    const a = await governor("0.9.1", { toolchain, gates });
    const b = await governor("1.0", { toolchain, gates });
    expect(a.catalog("1.0")).toBe(b.catalog("1.0"));
    expect(Object.isFrozen(a.catalog("1.0"))).toBe(true);
    expect(() => {
      (a.catalog("0.9.1") as Json).components.Text = {};
    }).toThrow(TypeError);
    const cs = await library();
    const ra = await malformed(a, cs);
    const rb = await malformed(b, cs);
    const first = a.gates(ra[0]!);
    const snapshot = JSON.stringify(first);
    for (const m of rb) b.gates(m);
    for (const m of ra) a.gates(m);
    expect(JSON.stringify(first)).toBe(snapshot);
  });
});

describe("refused, never used and never replaced by compiling at runtime", () => {
  async function refusedWith(artifact: unknown, lock: unknown, message: RegExp, over: Partial<Parameters<typeof loadPreparedGates>[2]> = {}) {
    countCodeGeneration();
    await expect(load(artifact, lock, over)).rejects.toThrow(message);
    // Refused before anything was evaluated or compiled.
    expect(generated).toBe(0);
    (globalThis as { Function: FunctionConstructor }).Function = RealFunction;
  }

  it("refuses a missing or malformed artifact or lock", async () => {
    const { artifact, lock } = await build();
    await refusedWith(undefined, lock, /artifact is missing/);
    await refusedWith(artifact, undefined, /lock is missing/);
    await refusedWith({ ...artifact, schema: "composer.prepared-gates/0" }, lock, /not a prepared-gates artifact/);
    await refusedWith({ ...artifact, artifactSha256: lock.artifactSha256 }, lock, /unexpected or missing parts/);
    await refusedWith({ ...artifact, validators: { ...artifact.validators, source: 42 } }, lock, /validators are malformed/);
    await refusedWith(artifact, { ...lock, artifactSha256: "nope" }, /names no artifact/);
  });

  it("refuses an altered artifact: validator code, gate results, catalogs or companions", async () => {
    const { artifact, lock } = await build();
    const altered = (mutate: (a: PreparedGatesArtifact) => void) => {
      const a = asShipped(artifact);
      mutate(a);
      return a;
    };
    // Validator code: one validator made to accept anything.
    const code = artifact.validators.source;
    const relaxed = code.replace(/return errors === 0;/, "return true;");
    expect(relaxed).not.toBe(code);
    await refusedWith(altered((a) => (a.validators.source = relaxed)), lock, /not the one its lock names/);
    await refusedWith(altered((a) => (a.validators.source += "\n")), lock, /not the one its lock names/);
    // Which validator a component uses.
    await refusedWith(altered((a) => (a.validators.exports["1.0"]!.Text = a.validators.exports["1.0"]!.Button!)), lock, /not the one its lock names/);
    // Gate results: a catalog-gate failure added, a component admitted, a compile error declared.
    await refusedWith(altered((a) => a.gates.catalogFailures.push({ gate: "A2", version: "1.0", message: "x" })), lock, /not the one its lock names/);
    await refusedWith(altered((a) => a.gates.admitted["0.9.1"]!.push("Injected")), lock, /not the one its lock names/);
    await refusedWith(altered((a) => (a.gates.compileErrors["0.9.1"]!.Text = "refused")), lock, /not the one its lock names/);
    // Catalogs and companions.
    await refusedWith(altered((a) => (a.catalogs["0.9.1"]!.title = "another")), lock, /not the one its lock names/);
    await refusedWith(altered((a) => (a.companions["1.0"]![0]!.title = "another")), lock, /not the one its lock names/);
  });

  it("an artifact cannot vouch for itself: a lock altered in one part is refused too", async () => {
    const { artifact, lock } = await build();
    const l = asShipped(lock);
    l.parts.validators = l.parts.gates;
    await refusedWith(artifact, l, /differs from its lock/);
  });

  it("refuses an artifact built for another contract, profile, toolchain or set of versions, and a toolchain that does not name it", async () => {
    const { artifact, lock } = await build();
    const otherContract = contract();
    (otherContract.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives")!.requiredSubComponents[0].min = 4;
    const otherProfile = profileJson();
    otherProfile.catalogDescription = `${String(otherProfile.catalogDescription)} (another profile)`;
    await refusedWith(artifact, lock, /another contract/, { contract: otherContract });
    await refusedWith(artifact, lock, /another profile/, { profileJson: otherProfile });
    await refusedWith(artifact, lock, /another toolchain/, { toolchain: { ...serverToolchain(lock), emit: "0.0.0" } });
    await refusedWith(artifact, lock, /does not name this artifact/, { toolchain: TOOLCHAIN });
    await refusedWith(artifact, lock, /does not name this artifact/, { toolchain: { ...TOOLCHAIN, preparedGates: "0".repeat(64) } });
    await refusedWith(artifact, lock, /names something/, { toolchain: { ...serverToolchain(lock), extra: "x" } });
    const one = await build({ versions: ["0.9.1"] });
    const l = asShipped(one.lock);
    l.inputs.versions = ["0.9.1", "1.0"];
    await refusedWith(one.artifact, l, /other A2UI versions/);
  });

  it("a governor refuses the loaded preparation under another toolchain or compile mode", async () => {
    const { artifact, lock } = await build();
    const gates = await load(asShipped(artifact), asShipped(lock));
    await expect(governor("0.9.1", { gates })).rejects.toThrow(/another toolchain/);
    await expect(governor("0.9.1", { gates, toolchain: serverToolchain(lock), compile: "lazy" })).rejects.toThrow(/prepared to compile eager/);
    await expect(governor("0.9.1", { gates, toolchain: serverToolchain(lock) })).resolves.toBeDefined();
  });
});

describe("boundaries", () => {
  it("no application imports the build-time preparation: only the authority does (packages/worker-runtime, apps/authority)", () => {
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        if (entry === "node_modules" || entry.startsWith(".") || entry === "out" || entry.startsWith("out-") || entry === "generated") continue;
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|mjs|js)$/.test(entry) && /composer-core\/prepared/.test(readFileSync(path, "utf8"))) importers.push(path.slice(REPO.length));
      }
    };
    walk(join(REPO, "apps"));
    // The server authority (S1b) is the one app that may; Composer, the web app and anything else may not.
    expect(importers.filter((p) => !p.startsWith("apps/authority/"))).toEqual([]);
    expect(importers.filter((p) => p.startsWith("apps/authority/src/")).sort()).toEqual(["apps/authority/src/engine.ts", "apps/authority/src/prepared-gates-build.ts"]);
  });
});
