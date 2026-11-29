/**
 * Instances emitted in A2UI 1.0 (P1b), from the same compositions, governor and attach step as 0.9.1: only the
 * protocol version the governor was created with changes. Everything a composition decides (surface identity,
 * repeated-item identity and payloads, inputs, private-input handling) is the same in both versions; the spelling of
 * the envelope and of every binding is the version's, from dspack-emit's dialect.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createGovernor, type Governor } from "./governance";
import { instantiate, type Instance } from "./instantiate";
import { bindingLayoutIssues } from "./bindings";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, datasets, governorFor, lint, profileJson, TOOLCHAIN } from "./spike/fixtures";

let g09: Governor;
let g10: Governor;
let cs: Record<string, CompositionDefinition>;
let ds: Record<string, any>;
beforeAll(async () => {
  g09 = await governorFor();
  g10 = await governorFor(contract(), "1.0");
  cs = await compositions();
  ds = datasets();
});

const ok = async (g: Governor, id: string, data: unknown, surfaceId: string, state?: string): Promise<Instance> => {
  const r = await instantiate(g, cs[id]!, { surfaceId, data: data as never, ...(state ? { state } : {}) });
  if (!r.ok) throw new Error(`${id}: ${r.stage} ${r.reason}`);
  return r.instance;
};
const componentsOf = (i: Instance) => (i.messages as any[]).flatMap((m) => m.updateComponents?.components ?? []);

describe("a 1.0 governor", () => {
  it("defaults stay 0.9.1; 1.0 is opted into, and must be a gated version", async () => {
    expect(g09.messageVersion).toBe("0.9.1");
    expect(g10.messageVersion).toBe("1.0");
    await expect(createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN, versions: ["0.9.1"], messageVersion: "1.0" })).rejects.toThrow(/gated by no catalog/);
    await expect(createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN, messageVersion: "0.8" as never })).rejects.toThrow(/unsupported A2UI message version/);
  });

  it("an input composition: 1.0 envelope, 1.0 catalog, @path bindings for the field and the carried input, a 1.0 data model; every gate passes", async () => {
    const i = await ok(g10, "hotel-search", {}, "hotel-search-v10-1");
    expect(new Set((i.messages as any[]).map((m) => m.version))).toEqual(new Set(["1.0"]));
    const create = (i.messages as any[])[0].createSurface;
    expect(create.catalogId).toMatch(/\/v1_0\/catalog\.json$/);
    expect(create.theme).toBeUndefined();
    const comps = componentsOf(i);
    const field = comps.find((c) => c.component === "TextField");
    expect(field.value).toEqual({ "@path": `/input/${i.inputs[0]!.name}` });
    const carrying = comps.find((c) => Object.values(c.action?.event?.context ?? {}).some((v: any) => v && typeof v === "object"));
    for (const v of Object.values(carrying.action.event.context) as any[]) if (v && typeof v === "object") expect(Object.keys(v)).toEqual(["@path"]);
    expect((i.messages as any[]).find((m) => m.updateDataModel).version).toBe("1.0");
    expect(g10.gates(i.messages).failures).toEqual([]);
    expect(bindingLayoutIssues(i.messages as any[])).toEqual([]);
  });

  it("the same composition decisions in both versions: surface id, component ids, inputs, actions and their payloads", async () => {
    for (const [id, data] of [["hotel-search", {}], ["hotel-results", ds.three], ["hotel-results", ds.twenty], ["hotel-results", ds.confirm]] as const) {
      const a = await ok(g09, id, data, `${id}-same-1`);
      const b = await ok(g10, id, data, `${id}-same-1`);
      expect(b.surfaceId).toBe(a.surfaceId);
      expect(b.state).toBe(a.state);
      expect(componentsOf(b).map((c) => c.id)).toEqual(componentsOf(a).map((c) => c.id));
      expect(b.actions).toEqual(a.actions); // repeated items keep their exact identity and payloads
      expect(b.inputs).toEqual(a.inputs);
      expect(b.inputValues).toEqual(a.inputValues);
    }
  });

  it("private inputs keep their safeguards: no typed value is in the messages, and the data model carries empty values", async () => {
    const i = await ok(g10, "hotel-search", {}, "hotel-search-v10-private");
    const sensitive = i.inputs.filter((x) => x.sensitive);
    expect(sensitive.length).toBeGreaterThan(0);
    const model = (i.messages as any[]).find((m) => m.updateDataModel).updateDataModel.value;
    for (const s of sensitive) expect(model[s.name]).toBe("");
  });

  it("refuses a 1.0 batch that carries a binding in the 0.9 form", async () => {
    const i = await ok(g10, "hotel-search", {}, "hotel-search-v10-mixed");
    const broken = structuredClone(i.messages) as any[];
    componentsOf({ messages: broken } as Instance).find((c) => c.component === "TextField").value = { path: "/input/destination" };
    expect(bindingLayoutIssues(broken).join(" ")).toMatch(/A2UI 0\.9\.1 form inside 1\.0 messages/);
    expect(g10.gates(broken).pass).toBe(false);
  });
});
