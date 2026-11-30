/**
 * P2b: the governed host in both A2UI versions. A session is one version; an approval names the version it was
 * checked in; a renderer-to-agent action message is accepted only in the version of the surface it names; and every
 * existing refusal (stale, duplicate, locked, unauthorized, needs-confirmation, payload-mismatch, invalid-input) and
 * the sensitive-input rules hold the same at 1.0 as at 0.9.1.
 *
 * The messages pressed here are written exactly as `@a2ui/web_core` 0.16.1's toOutboundActionMessage writes them
 * (`{version: "1.0", action}`, `{version: "v0.9", action}`); the browser suite checks the renderer's own.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Governor } from "./governance";
import { actionOfMessage, createHost, recheck, type Approval, type Host, type ShowResult } from "./host";
import { PIN_FIELDS, type Instance } from "./instantiate";
import type { CompositionDefinition } from "./schema";
import { compositions, contract, datasets, governorFor } from "./spike/fixtures";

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
    for (const c of Object.values(cs)) {
      const r = await recheck(g, c);
      expect(r.ok, `${v} ${c.id}: ${JSON.stringify(r.scenarios)}`).toBe(true);
      approvals[v][c.id] = r.approval!;
    }
  }
});

async function hostFor(v: "0.9.1" | "1.0"): Promise<Host> {
  const host = await createHost({ governor: v === "1.0" ? g10 : g09, compositions: Object.values(cs) });
  for (const [id, a] of Object.entries(approvals[v])) expect(host.approve(id, a)).toEqual({ approved: true });
  return host;
}

const shown = (r: ShowResult) => {
  if (!r.ok) throw new Error(`refused: ${r.refusal.reason}`);
  return r;
};

/** The renderer-to-agent message the renderer would send for a bound action, in `envelope`. */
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

describe("approvals name the A2UI version they were checked in", () => {
  it("pins carry the governor's message version", () => {
    expect(PIN_FIELDS).toContain("messageVersion");
    expect(approvals["0.9.1"]["hotel-results"]!.pins.messageVersion).toBe("0.9.1");
    expect(approvals["1.0"]["hotel-results"]!.pins.messageVersion).toBe("1.0");
  });

  it("a 0.9.1 approval does not authorize a 1.0 session, and a 1.0 approval does not authorize a 0.9.1 one", async () => {
    // approve() keeps what recheck issued; its pins are judged against the governor at every show and action.
    const h10 = await createHost({ governor: g10, compositions: Object.values(cs) });
    h10.approve("hotel-results", approvals["0.9.1"]["hotel-results"]!);
    expect(await h10.show("hotel-results", { data: ds.three })).toMatchObject({ ok: false, refusal: { stage: "needs-recheck" } });
    const h09 = await createHost({ governor: g09, compositions: Object.values(cs) });
    h09.approve("hotel-results", approvals["1.0"]["hotel-results"]!);
    expect(await h09.show("hotel-results", { data: ds.three })).toMatchObject({ ok: false, refusal: { stage: "needs-recheck" } });
  });

  it("replacing a 0.9.1 governor by a 1.0 one in a session invalidates its approvals until re-checked at 1.0", async () => {
    const host = await hostFor("0.9.1");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    host.setGovernor(g10);
    expect(host.act({ name: "choose", surfaceId: a.instance.surfaceId, sourceComponentId: a.instance.actions[0]!.componentId, context: { ...a.instance.actions[0]!.payload } })).toMatchObject({ accepted: false, code: "needs-recheck" });
  });
});

describe("a session is one version", () => {
  it("a 0.9.1 surface is never replaced by a 1.0 one: that would mix versions in one stream", async () => {
    const host = await hostFor("0.9.1");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    host.setGovernor(g10);
    host.approve("hotel-results", approvals["1.0"]["hotel-results"]!);
    const r = await host.show("hotel-results", { data: ds.reordered });
    expect(r).toMatchObject({ ok: false, refusal: { stage: "mixed-version" }, kept: { surfaceId: a.instance.surfaceId } });
    if (!r.ok) expect(r.refusal.reason).toMatch(/mix versions in one stream/);
    expect(host.log().at(-1)).toMatchObject({ kind: "refused-show", code: "mixed-version" });
  });

  it("at 1.0, every message of an instance and of its replacement batch is 1.0, the deletion included", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const b = shown(await host.show("hotel-results", { data: ds.reordered }));
    expect(new Set(a.batch.map((m) => m.version))).toEqual(new Set(["1.0"]));
    expect(b.batch[0]).toEqual({ version: "1.0", deleteSurface: { surfaceId: a.instance.surfaceId } });
    expect(new Set(b.batch.map((m) => m.version))).toEqual(new Set(["1.0"]));
  });
});

describe("renderer-to-agent action messages are accepted only in the surface's own version", () => {
  for (const [v, envelope, other] of [["1.0", "1.0", "v0.9"], ["0.9.1", "v0.9", "1.0"]] as const) {
    it(`${v}: the surface's own envelope is accepted; the other version's is refused as wrong-version`, async () => {
      const host = await hostFor(v);
      const a = shown(await host.show("hotel-results", { data: ds.three }));
      expect(host.actMessage(message(a.instance, "choose", other))).toMatchObject({ accepted: false, code: "wrong-version" });
      expect(host.log().at(-1)).toMatchObject({ kind: "refused", code: "wrong-version", surfaceId: a.instance.surfaceId, name: "choose" });
      expect(host.actMessage(message(a.instance, "choose", envelope))).toMatchObject({ accepted: true, action: { payload: { hotelId: ds.three.hotels[0].id } } });
    });
  }

  it("a message with no version, an unsupported one, or a malformed envelope is refused before governance", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const m = message(a.instance, "choose", "1.0");
    const { version: _drop, ...noVersion } = m;
    expect(host.actMessage(noVersion)).toMatchObject({ accepted: false, code: "wrong-version", reason: expect.stringMatching(/declares no A2UI version/) });
    expect(host.actMessage({ ...m, version: "v0.8" })).toMatchObject({ accepted: false, code: "wrong-version", reason: expect.stringMatching(/not supported/) });
    expect(host.actMessage({ ...m, version: "2.0" })).toMatchObject({ accepted: false, code: "wrong-version" });
    expect(host.actMessage({ ...m, userAction: m.action })).toMatchObject({ accepted: false, code: "malformed" });
    expect(host.actMessage({ version: "1.0", action: { ...m.action, admin: true } })).toMatchObject({ accepted: false, code: "malformed" });
    expect(host.actMessage({ version: "1.0", action: { ...m.action, context: "x" } })).toMatchObject({ accepted: false, code: "malformed" });
    expect(host.actMessage(null)).toMatchObject({ accepted: false, code: "malformed" });
    // Nothing was accepted, so the surface still accepts its action.
    expect(host.actMessage(m)).toMatchObject({ accepted: true });
  });

  it("actionOfMessage reads exactly what act is given", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const m = message(a.instance, "choose", "1.0");
    expect(actionOfMessage(m, a.instance)).toEqual({ ok: true, event: { ...m.action } });
  });
});

describe("1.0: the governed refusals hold as at 0.9.1", () => {
  it("stale, payload-mismatch and unauthorized", async () => {
    const host = await hostFor("1.0");
    const a = shown(await host.show("hotel-results", { data: ds.three }));
    const b = shown(await host.show("hotel-results", { data: ds.reordered }));
    expect(host.actMessage(message(a.instance, "choose", "1.0"))).toMatchObject({ accepted: false, code: "stale" });
    const m = message(b.instance, "choose", "1.0");
    expect(host.actMessage({ ...m, action: { ...m.action, context: { hotelId: "h-999" } } })).toMatchObject({ accepted: false, code: "payload-mismatch" });
    expect(host.actMessage({ ...m, action: { ...m.action, name: "delete_everything" } })).toMatchObject({ accepted: false, code: "unauthorized" });
    // Repeated items: the k-th drawn button names the k-th hotel now on screen.
    expect(host.actMessage(message(b.instance, "choose", "1.0", 1))).toMatchObject({ accepted: true, action: { payload: { hotelId: ds.reordered.hotels[1].id } } });
  });

  it("consequential: refused without its confirmation step, accepted once from it, then duplicate", async () => {
    const host = await hostFor("1.0");
    const ready = shown(await host.show("hotel-results", { data: ds.three }));
    const forged = { version: "1.0", action: { name: "reserve", surfaceId: ready.instance.surfaceId, sourceComponentId: "reserve", timestamp: "2026-11-30T00:00:00.000Z", context: { hotelId: "h-102" } } };
    expect(host.actMessage(forged)).toMatchObject({ accepted: false, code: "needs-confirmation" });
    const confirm = shown(await host.show("hotel-results", { data: ds.confirm }));
    const first = host.actMessage(message(confirm.instance, "reserve", "1.0"));
    expect(first).toMatchObject({ accepted: true, commitment: { status: "pending" } });
    expect(host.actMessage(message(confirm.instance, "reserve", "1.0"))).toMatchObject({ accepted: false, code: "duplicate" });
  });

  it("typed inputs: invalid values are refused per field, valid ones accepted and trimmed", async () => {
    const host = await hostFor("1.0");
    const s = shown(await host.show("hotel-search", { data: {} }));
    const bad = host.actMessage(message(s.instance, "search", "1.0", 0, { destination: "L", checkIn: "2026-02-30", checkOut: "tomorrow", guests: "12" }));
    expect(bad).toMatchObject({ accepted: false, code: "invalid-input" });
    const ok = host.actMessage(message(s.instance, "search", "1.0", 0, { destination: " Lisbon ", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" }));
    expect(ok).toMatchObject({ accepted: true, values: { destination: "Lisbon", guests: "2" } });
  });

  it("sensitive inputs: never in the 1.0 messages, accepted once, kept out of every record, never carried", async () => {
    // The fixture sidecar declares a sensitive loyalty-number field on the search (memberNumber).
    expect(cs["hotel-search"]!.inputs.find((i) => i.name === "memberNumber")).toMatchObject({ sensitive: true });
    const host = await hostFor("1.0");
    const s = shown(await host.show("hotel-search", { data: {} }));
    const SECRET = "LOYAL-7731-SECRET";
    const valid = { destination: "Lisbon", checkIn: "2026-03-10", checkOut: "2026-03-13", guests: "2" };
    const m = message(s.instance, "search", "1.0", 0, { ...valid, memberNumber: SECRET });
    expect(host.actMessage(m)).toMatchObject({ accepted: true, values: { memberNumber: SECRET } });
    expect(host.redact(m.action as never).context.memberNumber).toBe("[sensitive]");
    const next = shown(await host.show("hotel-search", { data: { errors: ["Check-out must be after check-in."] } }));
    expect(next.dropped).toContainEqual({ name: "memberNumber", reason: "sensitive: never carried" });
    expect(new Set(next.batch.map((x) => x.version))).toEqual(new Set(["1.0"]));
    expect(JSON.stringify({ batch: next.batch, log: host.log(), current: host.current() })).not.toContain(SECRET);
  });
});
