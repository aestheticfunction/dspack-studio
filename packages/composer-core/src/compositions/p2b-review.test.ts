/**
 * Regression targets from the independent P2b review of PR #152 (reviewed head ec44df4), written before the fixes.
 *
 * - N4: an approval made for another protocol version is refused before it can replace a valid one.
 * - Issued surfaces: a surface shown before a withdrawal never becomes actionable again because the composition was
 *   later restored; a commitment accepted before the withdrawal keeps its settle-only recovery.
 * - N5: the 0.9.1 line has two envelope spellings in the specification ("v0.9" and "v0.9.1": v0_9_1 schemas,
 *   `version: { enum: ["v0.9", "v0.9.1"] }`). A renderer may answer a 0.9.1 surface in either; both are that line.
 * - N6: the renderer action envelope is checked field by field. Only fields an issued surface can produce are
 *   accepted; a private value in a field the host does not govern is refused, and never echoed.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Governor } from "./governance";
import { createHost, recheck, type Approval, type Host, type ShowResult } from "./host";
import type { Instance } from "./instantiate";
import { loadCompositions } from "./load";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, datasets, governorFor, sidecarJson } from "./spike/fixtures";

/** A synthetic private value, within the loyalty field's 20-character limit. */
const SECRET = "SYNTH-PRIV-R0001";
let g09: Governor;
let g10: Governor;
let cs: Record<string, CompositionDefinition>;
let ds: Record<string, any>;
const approvals: Record<"0.9.1" | "1.0", Record<string, Approval>> = { "0.9.1": {}, "1.0": {} };

beforeAll(async () => {
  g09 = await governorFor();
  g10 = await governorFor(contract(), "1.0");
  cs = await compositions();
  ds = datasets();
  for (const [v, g] of [["0.9.1", g09], ["1.0", g10]] as const) {
    for (const c of Object.values(cs)) approvals[v][c.id] = (await recheck(g, c)).approval!;
  }
});

async function hostFor(v: "0.9.1" | "1.0", list?: CompositionDefinition[]): Promise<Host> {
  const g = v === "1.0" ? g10 : g09;
  const host = await createHost({ governor: g, compositions: list ?? Object.values(cs) });
  // Each definition approved with its own check at this version (a given list is checked afresh).
  for (const c of list ?? Object.values(cs)) expect(host.approve(c.id, list ? (await recheck(g, c)).approval! : approvals[v][c.id]!)).toEqual({ approved: true });
  return host;
}
const shown = (r: ShowResult) => {
  if (!r.ok) throw new Error(`refused: ${r.refusal.reason}`);
  return r;
};
function message(instance: Instance, name: string, envelope: string, k = 0, values: Record<string, unknown> = {}) {
  const action = instance.actions.filter((a) => a.name === name)[k]!;
  return {
    version: envelope,
    action: {
      name,
      surfaceId: instance.surfaceId,
      sourceComponentId: action.componentId,
      timestamp: "2026-11-30T00:00:00.000Z",
      context: { ...action.payload, ...Object.fromEntries(action.carries.map((c) => [c, values[c] ?? instance.inputValues[c] ?? ""])) },
    },
  };
}

describe("N4: an approval for another protocol version never replaces a valid one", () => {
  for (const [v, other] of [["1.0", "0.9.1"], ["0.9.1", "1.0"]] as const) {
    it(`a ${v} host refuses a ${other} approval, and keeps its own`, async () => {
      const host = await hostFor(v);
      const r = host.approve("hotel-results", approvals[other]["hotel-results"]!);
      expect(r).toMatchObject({ approved: false });
      if (!r.approved) expect(r.reason).toMatch(/A2UI|version|rules|toolchain/);
      // The valid approval is still the working one: showing still works.
      expect((await host.show("hotel-results", { data: ds.three })).ok).toBe(true);
    });
  }
});

describe("issued surfaces after a withdrawal and a restoration", () => {
  for (const v of ["0.9.1", "1.0"] as const) {
    it(`${v}: a surface shown before the withdrawal stays refused after the restoration; a fresh one is issued`, async () => {
      const g = v === "1.0" ? g10 : g09;
      const host = await hostFor(v);
      const before = shown(await host.show("hotel-results", { data: ds.three }));
      expect(host.withdraw("hotel-results")).toEqual({ withdrawn: true });
      expect(host.restore("hotel-results", (await recheck(g, cs["hotel-results"]!)).approval!)).toEqual({ approved: true });
      const env = v === "1.0" ? "1.0" : "v0.9";
      const stale = host.actMessage(message(before.instance, "choose", env));
      expect(stale).toMatchObject({ accepted: false, code: "withdrawn" });
      if (!stale.accepted) expect(stale.reason).toMatch(/before its approval was withdrawn/);
      const fresh = shown(await host.show("hotel-results", { data: ds.three }));
      expect(fresh.instance.surfaceId).not.toBe(before.instance.surfaceId);
      expect(host.actMessage(message(fresh.instance, "choose", env))).toMatchObject({ accepted: true });
    });
  }

  it("a commitment accepted before the withdrawal keeps its settle-only recovery; its surface accepts nothing more", async () => {
    const host = await hostFor("1.0");
    const confirm = shown(await host.show("hotel-results", { data: ds.confirm }));
    const r = host.actMessage(message(confirm.instance, "reserve", "1.0"));
    expect(r).toMatchObject({ accepted: true, commitment: { status: "pending" } });
    const key = r.accepted ? r.commitment!.key : "";
    host.withdraw("hotel-results");
    host.restore("hotel-results", (await recheck(g10, cs["hotel-results"]!)).approval!);
    expect(host.actMessage(message(confirm.instance, "reserve", "1.0"))).toMatchObject({ accepted: false });
    expect(host.settle(key, "succeeded")).toMatchObject({ ok: true, commitment: { status: "succeeded" } });
  });
});

describe("N5: the 0.9.1 line's two envelope spellings", () => {
  it("a 0.9.1 surface (emitted as v0.9) accepts its action written as v0.9 or v0.9.1, and refuses 1.0", async () => {
    const host = await hostFor("0.9.1");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    expect(host.actMessage(message(a.instance, "choose", "v0.9.1", 1))).toMatchObject({ accepted: true });
    const b = shown(await host.show("hotel-results", { data: ds.reordered }));
    expect(host.actMessage(message(b.instance, "choose", "1.0"))).toMatchObject({ accepted: false, code: "wrong-version" });
    expect(host.actMessage(message(b.instance, "choose", "v0.8"))).toMatchObject({ accepted: false, code: "wrong-version" });
    expect(host.actMessage(message(b.instance, "choose", "v0.9"))).toMatchObject({ accepted: true });
  });
});

describe("N6: the action envelope boundary", () => {
  it("refuses fields no issued surface produces (userMessage, metadata, an unknown field), and never echoes their values", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const m = message(a.instance, "choose", "1.0");
    for (const extra of [{ userMessage: SECRET }, { metadata: { note: SECRET } }, { debug: SECRET }]) {
      const r = host.actMessage({ ...m, action: { ...m.action, ...extra } });
      expect(r).toMatchObject({ accepted: false, code: "malformed" });
      expect(JSON.stringify(r)).not.toContain(SECRET);
    }
    expect(JSON.stringify(host.log())).not.toContain(SECRET);
    // The surface still accepts its own action afterwards.
    expect(host.actMessage(m)).toMatchObject({ accepted: true });
  });

  it("catalogId is accepted only as the surface's own catalog", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const own = (a.instance.messages[0] as { createSurface: { catalogId: string } }).createSurface.catalogId;
    const m = message(a.instance, "choose", "1.0");
    expect(host.actMessage({ ...m, action: { ...m.action, catalogId: "https://example.invalid/other/catalog.json" } })).toMatchObject({ accepted: false, code: "malformed" });
    expect(host.actMessage({ ...m, action: { ...m.action, catalogId: own } })).toMatchObject({ accepted: true });
  });

  it("a private value carried in context reaches the caller once and nothing recorded", async () => {
    const host = await hostFor("1.0");
    const s = shown(await host.show("hotel-search", { data: {} }));
    const m = message(s.instance, "search", "1.0", 0, { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2", memberNumber: SECRET });
    const r = host.actMessage(m);
    expect(r).toMatchObject({ accepted: true, values: { memberNumber: SECRET } });
    expect(JSON.stringify({ log: host.log(), current: host.current(), commitments: host.commitments() })).not.toContain(SECRET);
    expect(JSON.stringify(host.redact(m.action as never))).not.toContain(SECRET);
  });

  it("typed literal payloads (number, boolean) are compared exactly at 1.0", async () => {
    const doc = sidecarJson();
    const search = doc.compositions.find((c: any) => c.id === "hotel-search");
    search.actions.find((a: any) => a.name === "search").payload = { nights: 3, flexible: true };
    const loaded = await loadCompositions(doc, { baseContract: contract() });
    expect(loaded.disabled).toEqual([]);
    const typed = loaded.usable.find((c) => c.id === "hotel-search")!;
    const host = await hostFor("1.0", [typed]);
    const s = shown(await host.show("hotel-search", { data: {} }));
    const values = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" };
    const m = message(s.instance, "search", "1.0", 0, values);
    expect(m.action.context).toMatchObject({ nights: 3, flexible: true });
    expect(host.actMessage({ ...m, action: { ...m.action, context: { ...m.action.context, nights: "3" } } })).toMatchObject({ accepted: false, code: "payload-mismatch" });
    expect(host.actMessage({ ...m, action: { ...m.action, context: { ...m.action.context, flexible: "true" } } })).toMatchObject({ accepted: false, code: "payload-mismatch" });
    expect(host.actMessage(m)).toMatchObject({ accepted: true });
  });
});
