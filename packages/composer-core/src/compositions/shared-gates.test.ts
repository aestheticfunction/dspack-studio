/**
 * S1a startup optimization: one gate preparation shared by the 0.9.1 and 1.0 governors (prepareGates).
 *
 * Shared: the catalogs, the catalog gates' results and the gate-A3 validators, with their companion schemas.
 * Required: both governors use the one preparation, and compilation is not repeated; a preparation made from any
 * other input is refused; results are identical to independently prepared governors at both A2UI versions;
 * validating through one governor never changes what another reports; nothing shared can be changed; and lazy and
 * eager keep their meaning.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createGovernor, prepareGates, type Governor, type PreparedGates } from "./governance";
import { recheck } from "./host";
import { instantiate } from "./instantiate";
import { loadCompositions } from "./load";
import type { CompositionDefinition } from "./schema";
import { contract, lint, profileJson, readJson, TOOLCHAIN } from "./spike/fixtures";

type Json = Record<string, any>;
const VERSIONS = ["0.9.1", "1.0"] as const;
const packaged = () => readJson("apps/composer/experimental/compositions/astryx.compositions.json");
const library = async (): Promise<CompositionDefinition[]> => (await loadCompositions(packaged(), { baseContract: contract() })).usable;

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
});

const prepare = (over: Partial<Parameters<typeof prepareGates>[0]> = {}) =>
  prepareGates({ contract: contract(), profileJson: profileJson(), toolchain: TOOLCHAIN, compile: "eager", ...over });
const governor = (messageVersion: "0.9.1" | "1.0", over: Partial<Parameters<typeof createGovernor>[0]> = {}) =>
  createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN, messageVersion, ...over });

/** Everything a check gives, and the exact messages of every scenario, by a fixed surface id. */
async function checks(g: Governor, cs: CompositionDefinition[]) {
  const out: Record<string, unknown> = {};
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

/** A shown instance's messages, with one component given a property its catalog does not allow. */
async function brokenMessages(g: Governor, cs: CompositionDefinition[], extra: string, index: number): Promise<unknown[]> {
  const c = cs.find((d) => d.id === "hotel-results" && d.version === 1)!;
  const s = c.scenarios.find((x) => x.expect === "ok")!;
  const shown = await instantiate(g, c, { surfaceId: `s1a-broken-${g.messageVersion}`, data: s.data, state: s.state });
  if (!shown.ok) throw new Error("the scenario should be shown");
  const messages = structuredClone(shown.instance.messages) as Json[];
  const update = messages.find((m) => m.updateComponents)!;
  update.updateComponents.components[index][extra] = "x";
  return messages;
}

describe("one gate preparation shared by both governors", () => {
  it("both governors use the one preparation: the same frozen catalog objects", async () => {
    const gates = await prepare();
    const a = await governor("0.9.1", { gates });
    const b = await governor("1.0", { gates });
    for (const v of VERSIONS) {
      expect(a.catalog(v)).toBe(b.catalog(v));
      expect(Object.isFrozen(a.catalog(v))).toBe(true);
    }
    // Unshared governors keep their own catalogs, unfrozen, as before.
    const c = await governor("0.9.1");
    const d = await governor("1.0");
    expect(c.catalog("0.9.1")).not.toBe(d.catalog("0.9.1"));
    expect(Object.isFrozen(c.catalog("0.9.1"))).toBe(false);
  });

  it("compiles once: two governors from one preparation generate no code; independently they compile it all twice", async () => {
    await governor("0.9.1", { compile: "eager" }); // module-level compilations (the profile schema) happen once, before counting
    countCodeGeneration();
    const gates = await prepare();
    const prepared = generated;
    generated = 0;
    await governor("0.9.1", { gates });
    await governor("1.0", { gates });
    const sharedGovernors = generated;
    generated = 0;
    await governor("0.9.1", { compile: "eager" });
    await governor("1.0", { compile: "eager" });
    const independent = generated;
    expect(prepared).toBeGreaterThan(0);
    expect(sharedGovernors).toBe(0);
    expect(independent).toBe(2 * prepared);
  });

  it("gives identical checks, scenarios, reasons, pins and messages to independent governors, at both A2UI versions", async () => {
    const cs = await library();
    const gates = await prepare();
    let compared = 0;
    for (const v of VERSIONS) {
      const independent = await checks(await governor(v), cs);
      const shared = await checks(await governor(v, { gates }), cs);
      expect(JSON.stringify(shared)).toBe(JSON.stringify(independent));
      compared += Object.keys(independent).length;
    }
    expect(compared).toBe(12);
  });

  it("an eager shared preparation generates no code while either governor checks", async () => {
    const cs = await library();
    const gates = await prepare();
    const a = await governor("0.9.1", { gates });
    const b = await governor("1.0", { gates });
    countCodeGeneration();
    await checks(a, cs);
    await checks(b, cs);
    expect(generated).toBe(0);
  });

  it("a lazy shared preparation compiles each validator once, on first use, for both governors", async () => {
    const cs = await library();
    const gates = await prepare({ compile: "lazy" });
    const a = await governor("0.9.1", { gates });
    const b = await governor("1.0", { gates });
    countCodeGeneration();
    await checks(a, cs);
    expect(generated).toBeGreaterThan(0);
    generated = 0;
    // The 1.0 governor's messages need the 1.0 validators, which only it uses: compiled now, once.
    await checks(b, cs);
    const first = generated;
    generated = 0;
    await checks(a, cs);
    await checks(b, cs);
    expect(first).toBeGreaterThan(0);
    expect(generated).toBe(0);
  });
});

describe("a preparation is used only where it was made for", () => {
  it("refuses a preparation made for another contract, profile, toolchain, set of versions or compile mode", async () => {
    const otherContract = contract();
    (otherContract.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives")!.requiredSubComponents[0].min = 4;
    const otherProfile = profileJson();
    otherProfile.catalogDescription = `${String(otherProfile.catalogDescription)} (another profile)`;
    const cases: Array<[string, PreparedGates, RegExp]> = [
      ["contract", await prepare({ contract: otherContract }), /another contract/],
      ["profile", await prepare({ profileJson: otherProfile }), /another profile/],
      ["toolchain", await prepare({ toolchain: { ...TOOLCHAIN, emit: "0.0.0" } }), /another toolchain/],
      ["versions", await prepare({ versions: ["0.9.1"] }), /other A2UI versions/],
    ];
    for (const [what, gates, message] of cases) {
      await expect(governor("0.9.1", { gates }), what).rejects.toThrow(message);
    }
    const eager = await prepare();
    await expect(governor("0.9.1", { gates: eager, compile: "lazy" })).rejects.toThrow(/prepared to compile eager/);
    // Given the same compile mode, or none, it is accepted.
    await expect(governor("0.9.1", { gates: eager, compile: "eager" })).resolves.toBeDefined();
  });

  it("refuses anything prepareGates did not make, however it looks", async () => {
    const real = await prepare();
    const forged = { ...real } as PreparedGates;
    await expect(governor("0.9.1", { gates: forged })).rejects.toThrow(/not prepared by prepareGates/);
  });

  it("a governor of another contract never uses the wrong validators: its own preparation decides, as an independent one does", async () => {
    const cs = await library();
    const whatIf = contract();
    (whatIf.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives")!.requiredSubComponents[0].min = 4;
    const gates = await prepare({ contract: whatIf });
    const shared = await checks(await governor("0.9.1", { contract: whatIf, gates }), cs);
    const independent = await checks(await governor("0.9.1", { contract: whatIf }), cs);
    const base = await checks(await governor("0.9.1"), cs);
    expect(JSON.stringify(shared)).toBe(JSON.stringify(independent));
    expect(JSON.stringify(shared)).not.toBe(JSON.stringify(base));
  });
});

describe("nothing passes between governors through what they share", () => {
  it("interleaved gating through both governors reports exactly what independent governors report, and earlier results never change", async () => {
    const cs = await library();
    const gates = await prepare();
    const shared = { "0.9.1": await governor("0.9.1", { gates }), "1.0": await governor("1.0", { gates }) };
    const alone = { "0.9.1": await governor("0.9.1"), "1.0": await governor("1.0") };
    const inputs = {
      "0.9.1": [await brokenMessages(alone["0.9.1"], cs, "bogusA", 1), await brokenMessages(alone["0.9.1"], cs, "bogusB", 2)],
      "1.0": [await brokenMessages(alone["1.0"], cs, "bogusC", 1), await brokenMessages(alone["1.0"], cs, "bogusD", 2)],
    };
    const results: Array<{ v: "0.9.1" | "1.0"; i: number; result: ReturnType<Governor["gates"]>; snapshot: string }> = [];
    for (const i of [0, 1]) {
      for (const v of VERSIONS) {
        const result = shared[v].gates(inputs[v][i]!);
        results.push({ v, i, result, snapshot: JSON.stringify(result) });
      }
    }
    for (const r of results) {
      // Each failed, for its own reason, exactly as an independent governor reports it.
      expect(r.result.pass).toBe(false);
      expect(JSON.stringify(r.result)).toBe(JSON.stringify(alone[r.v].gates(inputs[r.v][r.i]!)));
      // Validating later, through either governor, did not change it.
      expect(JSON.stringify(r.result)).toBe(r.snapshot);
    }
    // The inputs differ, and so do their reports: mixing them up could not go unnoticed.
    for (const v of VERSIONS) {
      const [first, second] = results.filter((r) => r.v === v);
      expect(first!.snapshot).not.toBe(second!.snapshot);
    }
  });

  it("a report holds no reference to anything shared: changing it changes nothing for the next", async () => {
    const cs = await library();
    const gates = await prepare();
    const a = await governor("0.9.1", { gates });
    const b = await governor("0.9.1", { gates });
    const input = await brokenMessages(a, cs, "bogusE", 1);
    const first = a.gates(input);
    for (const f of first.failures) (f as { message: string }).message = "changed by its holder";
    first.failures.length = 0;
    expect(JSON.stringify(b.gates(input))).toBe(JSON.stringify((await governor("0.9.1")).gates(input)));
  });

  it("what is shared cannot be changed by anyone holding it", async () => {
    const gates = await prepare();
    const g = await governor("1.0", { gates });
    const catalog = g.catalog("1.0");
    expect(() => {
      (catalog as Json).components.Text = {};
    }).toThrow(TypeError);
    expect(() => {
      (gates as { compile: string }).compile = "lazy";
    }).toThrow(TypeError);
    expect(Object.keys(gates).sort()).toEqual(["catalogSha256", "compile", "contractSha256", "profileSha256", "toolchainSha256", "versions"]);
  });
});
