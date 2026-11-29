/**
 * Protocol P0 conformance cases (docs/repositioning/protocol-check/p0): A2UI messages and action payloads produced
 * by the real governed pipeline for the hotel and enterprise compositions, written once as fixtures that the
 * independent validators read. This test regenerates them and fails if the committed fixtures differ, so the
 * validators always see what Composer actually emits. Regenerate with P0_WRITE=1.
 *
 * Read-only with respect to the product: nothing here changes the emitter, the renderer or any definition.
 */
import { createHost, type Host } from "@dspack-studio/composer-core/compositions";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkVersion, governorFor, loadLibrary } from "./runtime";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

const OUT = new URL("../../../../docs/repositioning/protocol-check/p0/cases/instances.json", import.meta.url);
/** The same cases emitted as A2UI 1.0 (P1b): messages only. Renderer-generated 1.0 action messages are P2b. */
const OUT_V1_0 = new URL("../../../../docs/repositioning/protocol-check/p0/cases/instances.v1_0.json", import.meta.url);
/** A synthetic private value: it must never appear in the fixtures, only its redaction. */
const PRIVATE = "SYNTH-PRIVATE-0000";
const TIMESTAMP = "2026-11-29T00:00:00.000Z";
const TYPED: Record<string, string> = { destination: "Lisbon", checkIn: "2027-03-10", checkOut: "2027-03-13", guests: "2", projectName: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: "2027-02-01" };

/** Each case: what it demonstrates, the exact composition version, and the example it is instantiated from. */
const CASES: Array<{ id: string; composition: string; version: number; scenario: string; shows: string[] }> = [
  { id: "hotel-search-private", composition: "hotel-search", version: 1, scenario: "ready", shows: ["inputs", "private-input-redaction"] },
  { id: "hotel-results-repeated", composition: "hotel-results", version: 1, scenario: "three", shows: ["repeated-items", "item-payloads"] },
  { id: "hotel-results-confirm", composition: "hotel-results", version: 1, scenario: "confirm", shows: ["consequential-confirmation"] },
  { id: "estimate-review-repeated", composition: "estimate-review", version: 1, scenario: "estimates", shows: ["repeated-items", "item-payloads"] },
  { id: "estimate-review-blocked", composition: "estimate-review", version: 1, scenario: "blocked", shows: ["conditional-state"] },
  { id: "project-setup-inputs", composition: "project-setup", version: 1, scenario: "ready", shows: ["inputs", "carried-inputs"] },
  { id: "conversion-review-confirm", composition: "conversion-review", version: 1, scenario: "confirm", shows: ["consequential-confirmation", "alert-dialog"] },
];

async function build(messageVersion: "0.9.1" | "1.0" = "0.9.1") {
  const loaded = await loadLibrary();
  const governor = await governorFor("none", undefined, messageVersion === "1.0" ? "1.0" : undefined);
  const out: Array<Record<string, unknown>> = [];
  let n = 0;
  for (const c of CASES) {
    const definition = loaded.library.get(c.composition, c.version);
    if (!definition) throw new Error(`${c.composition}@${c.version} is not packaged`);
    const scenario = definition.scenarios.find((s) => s.id === c.scenario);
    if (!scenario) throw new Error(`${c.composition}@${c.version} has no scenario ${c.scenario} (${definition.scenarios.map((s) => s.id).join(", ")})`);
    const check = await checkVersion(governor, definition, null);
    // One host per case with a fixed session, so surface ids are reproducible and unique across cases.
    const host: Host = await createHost({ session: `p0conformancecase${++n}`, governor, compositions: [definition] });
    if (!check.approval) throw new Error(`${c.composition}@${c.version} has no passing check`);
    host.approve(definition.id, check.approval);
    const shown = await host.show(definition.id, { data: scenario.data, ...(scenario.state ? { state: scenario.state } : {}) });
    if (!shown.ok) throw new Error(`${c.id}: ${shown.refusal.stage} ${JSON.stringify(shown.refusal)}`);
    const instance = shown.instance;
    // One client action per rendered action (each item of a repeated list has its own), as a renderer would send it.
    const actions = [];
    for (const a of instance.actions) {
      const context = { ...a.payload, ...Object.fromEntries(a.carries.map((k) => [k, instance.inputs.find((i) => i.name === k)?.sensitive ? PRIVATE : (TYPED[k] ?? "")])) };
      const event = { name: a.name, surfaceId: instance.surfaceId, sourceComponentId: a.componentId, context };
      const recorded = host.redact(event);
      actions.push({ name: a.name, componentId: a.componentId, consequential: a.consequential ?? false, carries: a.carries, redacted: JSON.stringify(recorded) !== JSON.stringify(event), message: { version: "v0.9", action: { ...recorded, timestamp: TIMESTAMP } } });
    }
    out.push({
      id: c.id,
      shows: c.shows,
      reference: { composition: definition.id, version: definition.version, definitionSha256: instance.pins.compositionSha256 },
      scenario: c.scenario,
      state: instance.state,
      surfaceId: instance.surfaceId,
      sensitiveInputs: instance.inputs.filter((i) => i.sensitive).map((i) => i.name),
      messages: instance.messages,
      actions,
    });
  }
  if (messageVersion === "1.0") {
    for (const c of out) delete c.actions; // renderer-generated 1.0 actions are P2b; the 0.9 action payloads above do not change
    return { schema: "composer.protocol-p0-cases/1", generatedBy: "apps/composer/experimental/workspace/protocol-cases.test.ts", a2uiVersion: "1.0", cases: out };
  }
  return { schema: "composer.protocol-p0-cases/1", generatedBy: "apps/composer/experimental/workspace/protocol-cases.test.ts", cases: out };
}

describe("protocol P0 cases", () => {
  it("are what the governed pipeline emits now, and hold no private value", async () => {
    const doc = await build();
    const text = JSON.stringify(doc, null, 1) + "\n";
    expect(text).not.toContain(PRIVATE);
    // Every case's surface id is unique, and every message of a case names that surface.
    const ids = doc.cases.map((c) => c.surfaceId as string);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of doc.cases) for (const m of c.messages as Array<Record<string, { surfaceId?: string }>>) expect(Object.values(m).find((v) => typeof v === "object")?.surfaceId).toBe(c.surfaceId);
    // The private case really carries a private input, and its action was redacted.
    const priv = doc.cases.find((c) => c.id === "hotel-search-private")!;
    expect(priv.sensitiveInputs).not.toEqual([]);
    expect((priv.actions as Array<{ redacted: boolean }>).some((a) => a.redacted)).toBe(true);
    if (process.env.P0_WRITE) writeFileSync(OUT, text);
    expect(existsSync(OUT), "run with P0_WRITE=1 to write the fixtures").toBe(true);
    expect(readFileSync(OUT, "utf8")).toBe(text);
  });

  it("in A2UI 1.0: the same cases, surfaces and components, written in 1.0, holding no private value", async () => {
    const v09 = await build();
    const doc = await build("1.0");
    const text = JSON.stringify(doc, null, 1) + "\n";
    expect(text).not.toContain(PRIVATE);
    expect(doc.cases.map((c) => [c.id, c.surfaceId, c.state, c.reference])).toEqual(v09.cases.map((c) => [c.id, c.surfaceId, c.state, c.reference]));
    for (const c of doc.cases) {
      expect(new Set((c.messages as Array<{ version: string }>).map((m) => m.version))).toEqual(new Set(["1.0"]));
      const ids = (x: typeof c) => (x.messages as any[]).flatMap((m) => m.updateComponents?.components ?? []).map((k: any) => k.id);
      expect(ids(c)).toEqual(ids(v09.cases.find((y) => y.id === c.id)!));
      expect(JSON.stringify(c.messages)).not.toMatch(/\{"path":"[^"]*"\}/); // no 0.9 binding object; every binding is {"@path"}
    }
    if (process.env.P0_WRITE) writeFileSync(OUT_V1_0, text);
    expect(existsSync(OUT_V1_0), "run with P0_WRITE=1 to write the fixtures").toBe(true);
    expect(readFileSync(OUT_V1_0, "utf8")).toBe(text);
  });
});
