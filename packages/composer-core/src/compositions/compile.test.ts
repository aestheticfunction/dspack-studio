/**
 * S1a: createGovernor's `compile` option. "eager" compiles every gate-A3 validator while the governor is created;
 * "lazy", the default, compiles each on its first use. Only the moment of compilation may differ: verdicts,
 * reasons, pins and emitted messages are identical, and an eager governor generates no code once created.
 *
 * Code generation is observed directly: Ajv compiles with `new Function`, which resolves the global `Function`
 * when it runs, so a counting stand-in for it sees every compilation (the counter's own control proves it does).
 */
import { afterEach, describe, expect, it, vi } from "vitest";

// For the last case only: a catalog in which one component's schema references nothing that exists, so its
// A3 validator cannot compile. Off unless a test turns it on.
const breakage = vi.hoisted(() => ({ component: null as string | null }));
vi.mock("@aestheticfunction/dspack-emit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@aestheticfunction/dspack-emit")>();
  return {
    ...real,
    transformFromJson: (...args: Parameters<typeof real.transformFromJson>) => {
      const out = real.transformFromJson(...args);
      const component = breakage.component;
      const catalog = out.catalog as { components?: Record<string, Record<string, unknown>> };
      if (component && catalog.components?.[component]) {
        catalog.components[component] = { allOf: [catalog.components[component], { $ref: "#/$defs/does-not-exist" }] };
      }
      return out;
    },
  };
});
import { createGovernor, type Governor } from "./governance";
import { recheck } from "./host";
import { instantiate } from "./instantiate";
import { loadCompositions } from "./load";
import type { CompositionDefinition } from "./schema";
import { contract, lint, profileJson, readJson, TOOLCHAIN } from "./spike/fixtures";

const VERSIONS = ["0.9.1", "1.0"] as const;
const packaged = () => readJson("apps/composer/experimental/compositions/astryx.compositions.json");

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

const governor = (messageVersion: "0.9.1" | "1.0", compile?: "lazy" | "eager", c = contract()) =>
  createGovernor({ contract: c, profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN, messageVersion, ...(compile ? { compile } : {}) });

async function library(): Promise<CompositionDefinition[]> {
  const loaded = await loadCompositions(packaged(), { baseContract: contract() });
  return loaded.usable;
}

/** Everything a check gives, and the exact messages of every scenario it shows, by a fixed surface id. */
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

describe("createGovernor compile option (S1a)", () => {
  it("the counter sees code generation (control)", () => {
    countCodeGeneration();
    expect(new Function("return 1")()).toBe(1);
    expect(generated).toBe(1);
  });

  it("gives identical checks, scenarios, reasons, pins and messages, eager or lazy, at both A2UI versions", async () => {
    const cs = await library();
    expect(cs.length).toBe(6);
    let compared = 0;
    for (const v of VERSIONS) {
      const lazy = await checks(await governor(v), cs);
      const eager = await checks(await governor(v, "eager"), cs);
      expect(JSON.stringify(eager)).toBe(JSON.stringify(lazy));
      compared += Object.keys(lazy).length;
    }
    expect(compared).toBe(12);
  });

  it("an eager governor generates no code once created; a lazy one does, on first use", async () => {
    const cs = await library();
    for (const v of VERSIONS) {
      countCodeGeneration();
      const eager = await governor(v, "eager");
      const atCreation = generated;
      generated = 0;
      await checks(eager, cs);
      expect(atCreation).toBeGreaterThan(0);
      expect(generated).toBe(0);

      countCodeGeneration();
      const lazy = await governor(v, "lazy");
      generated = 0;
      await checks(lazy, cs);
      expect(generated).toBeGreaterThan(0);
    }
  });

  it("the default is lazy: compilation happens on first use, as before", async () => {
    const cs = await library();
    countCodeGeneration();
    const g = await governor("0.9.1");
    generated = 0;
    await checks(g, cs);
    expect(generated).toBeGreaterThan(0);
  });

  it("refuses an unknown compile mode", async () => {
    await expect(governor("0.9.1", "sometimes" as never)).rejects.toThrow(/compile must be/);
  });

  it("a validator that cannot compile fails where it is first used, with the same refusal, eager or lazy", async () => {
    const cs = await library();
    breakage.component = "Text";
    try {
      for (const v of VERSIONS) {
        // Created eagerly, the broken validator does not stop the governor being made.
        const eager = await governor(v, "eager");
        const lazy = await governor(v, "lazy");
        const a = await checks(lazy, cs);
        const b = await checks(eager, cs);
        expect(JSON.stringify(b)).toBe(JSON.stringify(a));
        // And it is really broken: some scenario is refused at the gates because the validator cannot compile.
        expect(JSON.stringify(a)).toMatch(/gates failed: [^"]*does-not-exist/);
      }
    } finally {
      breakage.component = null;
    }
  });
});
