/**
 * F2-BB1: the A2UI structural checks compare each version's own messages with that version's own catalog.
 *
 * Before this correction the bench emitted each surface once, in the 0.9 form, and gated those same messages against
 * both catalogs. Against the real 1.0 catalog that is a comparison of one version's messages with another version's
 * catalog: the Spinner's 0.9-form messages fail its instance gate, and the record would say "the Spinner fails at
 * A2UI 1.0" about a surface whose real 1.0 messages pass. (Under emitter 0.7.0 the mistake was invisible, because
 * that emitter's "1.0" catalog was the 0.9.1 one.)
 *
 * The rule these tests state:
 *   1. each version's verdicts come from that version's messages against that version's catalog;
 *   2. a genuinely invalid instance still fails;
 *   3. a gate that failed, or was never run, is never counted as a pass.
 */
import { describe, expect, it } from "vitest";
import { emitSurface, transformFromJson } from "@aestheticfunction/dspack-emit";
import * as bench from "./bench";

type Json = Record<string, any>;

const shadcn = bench.loadReference(bench.REFERENCES.find((r) => r.id === "shadcn-v3")!);
const astryx = bench.loadReference(bench.REFERENCES.find((r) => r.id === "astryx")!);
const example = (inputs: bench.BenchInputs, id: string) => (inputs.contract.examples as Json[]).find((e) => e.id === id)!;
const spinner = example(shadcn, "ex.orders-table-loading");

/** The emitter's own verdicts for `messages` against one version's catalog, as A1/A2/A3. */
function emitterVerdicts(inputs: bench.BenchInputs, messages: unknown, version: "0.9.1" | "1.0") {
  const out = transformFromJson(inputs.contract as never, { a2uiVersion: version, surface: { messages }, profile: inputs.profile } as never);
  return Object.fromEntries(out.validation.gates.map((g: Json) => [g.name.startsWith("schema-compile") ? "A1" : g.name === "catalog-shape" ? "A2" : "A3", g.pass]));
}

describe("F2-BB1: why the cross-version comparison was wrong (the emitter's own verdicts)", () => {
  const emitted = (version: "0.9.1" | "1.0") => emitSurface(spinner.surface as never, shadcn.contract as never, { profile: shadcn.profile, a2uiVersion: version } as never).messages as Json[];

  it("the Spinner example emits different messages for the two versions", () => {
    expect(emitted("0.9.1")[0]!.version).toBe("v0.9");
    expect(emitted("1.0")[0]!.version).toBe("1.0");
    expect(JSON.stringify(emitted("0.9.1"))).not.toBe(JSON.stringify(emitted("1.0")));
  });

  it("each version's messages pass that version's catalog, and fail the other's instance gate", () => {
    expect(emitterVerdicts(shadcn, emitted("0.9.1"), "0.9.1")).toEqual({ A1: true, A2: true, A3: true });
    expect(emitterVerdicts(shadcn, emitted("1.0"), "1.0")).toEqual({ A1: true, A2: true, A3: true });
    // The comparison the bench used to record under "1.0": 0.9-form messages against the 1.0 catalog.
    expect(emitterVerdicts(shadcn, emitted("0.9.1"), "1.0")).toEqual({ A1: true, A2: true, A3: false });
    expect(emitterVerdicts(shadcn, emitted("1.0"), "0.9.1")).toEqual({ A1: true, A2: true, A3: false });
  });
});

describe("F2-BB1: the bench gates each version's own messages", () => {
  it("records the Spinner example as passing A1-A3 at both versions", () => {
    const checks = bench.protocolChecks(spinner.surface, shadcn.contract, shadcn.profile);
    expect(checks.a2ui.refusal).toBeUndefined();
    expect(checks.a2ui.gates).toEqual({ "0.9.1": { A1: true, A2: true, A3: true }, "1.0": { A1: true, A2: true, A3: true } });
  });

  it("gates, for every worked example of both references, exactly what the emitter says of that version's own messages", () => {
    for (const inputs of [shadcn, astryx]) {
      for (const ex of inputs.contract.examples as Json[]) {
        const checks = bench.protocolChecks(ex.surface, inputs.contract, inputs.profile);
        if (checks.a2ui.refusal) continue;
        for (const version of ["0.9.1", "1.0"] as const) {
          const own = emitSurface(ex.surface as never, inputs.contract as never, { profile: inputs.profile, a2uiVersion: version } as never).messages;
          expect(checks.a2ui.gates[version], `${ex.id} at ${version}`).toEqual(emitterVerdicts(inputs, own, version));
        }
      }
    }
  }, 60_000); // every worked example of both references, emitted and gated at both versions: seconds, and more on a loaded runner

  it("keeps the recorded message size and action names those of the 0.9.1 messages, as before", () => {
    const own = emitSurface(spinner.surface as never, shadcn.contract as never, { profile: shadcn.profile, a2uiVersion: "0.9.1" } as never).messages;
    const checks = bench.protocolChecks(spinner.surface, shadcn.contract, shadcn.profile);
    expect(checks.a2ui.bytes).toBe(new TextEncoder().encode(JSON.stringify(own)).length);
    expect(checks.a2ui.actions).toEqual(bench.emittedActionNames(own));
  });
});

describe("F2-BB1: a genuinely invalid instance still fails", () => {
  const gate = (bench as Json).gateMessages as undefined | ((messages: unknown, version: string, contract: Json, profile: unknown) => Json);
  const own = (version: "0.9.1" | "1.0") => structuredClone(emitSurface(spinner.surface as never, shadcn.contract as never, { profile: shadcn.profile, a2uiVersion: version } as never).messages) as Json[];
  /** The first component instance in a message list, whichever version's shape carries it. */
  const firstInstance = (messages: Json[]): Json => {
    for (const m of messages) {
      const list = m.updateComponents?.components ?? m.surfaceUpdate?.components;
      if (Array.isArray(list) && list.length > 0) return list[0] as Json;
    }
    throw new Error("no component instance in the messages");
  };

  it("exposes the per-version gate the bench records with", () => {
    expect(typeof gate).toBe("function");
  });

  for (const version of ["0.9.1", "1.0"] as const) {
    it(`a component the ${version} catalog does not have fails A3 at ${version}`, () => {
      const messages = own(version);
      expect(gate!(messages, version, shadcn.contract, shadcn.profile)).toEqual({ A1: true, A2: true, A3: true });
      firstInstance(messages).component = "NotInTheCatalog";
      expect(gate!(messages, version, shadcn.contract, shadcn.profile)).toEqual({ A1: true, A2: true, A3: false });
    });

    it(`a property of the wrong type fails A3 at ${version}`, () => {
      const messages = own(version);
      const text = messages.flatMap((m) => (m.updateComponents?.components ?? m.surfaceUpdate?.components ?? []) as Json[]).find((c) => c.component === "Text")!;
      expect(text).toBeDefined();
      text.text = { not: "a string or a binding" };
      expect(gate!(messages, version, shadcn.contract, shadcn.profile).A3).toBe(false);
    });
  }
});

describe("F2-BB1: passed, failed and not-executed are three states", () => {
  const allPass = (bench as Json).a2uiGatesAllPass as undefined | ((gates: Json) => boolean);

  it("exposes one rule for 'every A2UI gate passed'", () => {
    expect(typeof allPass).toBe("function");
  });

  it("counts a version as passed only when A1, A2 and A3 each ran and passed", () => {
    const pass = { A1: true, A2: true, A3: true };
    expect(allPass!({ "0.9.1": pass, "1.0": pass })).toBe(true);
    // Failed.
    expect(allPass!({ "0.9.1": pass, "1.0": { A1: true, A2: true, A3: false } })).toBe(false);
    // Not executed: the gate is absent from the record. The old rule, "every recorded verdict is true", passed this.
    expect(allPass!({ "0.9.1": pass, "1.0": { A1: true, A2: true } })).toBe(false);
    // Not executed: nothing was emitted for the version, so no gate ran.
    expect(allPass!({ "0.9.1": pass, "1.0": { notExecuted: "the 1.0 messages could not be emitted" } })).toBe(false);
    // Not executed: a version is missing altogether.
    expect(allPass!({ "0.9.1": pass })).toBe(false);
    expect(allPass!({})).toBe(false);
  });

  it("a version whose messages cannot be emitted is recorded as not executed, never as a verdict", () => {
    const gates = (bench as Json).gatesByVersion as undefined | ((emit: (version: string) => unknown, contract: Json, profile: unknown) => Json);
    expect(typeof gates).toBe("function");
    const own = (version: string) => emitSurface(spinner.surface as never, shadcn.contract as never, { profile: shadcn.profile, a2uiVersion: version } as never).messages;
    const recorded = gates!((version) => {
      if (version === "1.0") throw new Error("refused for this version\nsecond line");
      return own(version);
    }, shadcn.contract, shadcn.profile);
    expect(recorded["0.9.1"]).toEqual({ A1: true, A2: true, A3: true });
    expect(recorded["1.0"]).toEqual({ notExecuted: "refused for this version" });
    expect(allPass!(recorded)).toBe(false);
  });
});
