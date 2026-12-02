/**
 * S2b: both reference journeys, end to end, in both A2UI versions, through the authority's own routes in the local
 * Worker runtime (docs/repositioning/s2b/DESIGN.md). Completeness is evaluated by the server from its own records.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, ESTIMATE_REFS, estimateJourney, execWorld, HOTEL_REFS, hotelJourney, pilot, until, type Pilot, type Protocol } from "./s2b";
import type { World } from "./world";

let w: World;
let pl: Pilot;
beforeAll(async () => {
  w = await execWorld();
  pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS]);
}, 120_000);
afterAll(() => w?.dispose({ remove: true }));

describe.each(["0.9.1", "1.0"] as Protocol[])("A2UI %s", (protocol) => {
  it("Convert an estimate to a project: accepted once, dispatched, succeeded, and complete from server records", async () => {
    const agent = await Agent.issue(pl);
    const j = await estimateJourney(agent, pl, protocol, { estimateId: protocol === "1.0" ? "E-1043" : "E-1042" });
    for (const step of [j.list, j.s1, j.pressed, j.got, j.s2, j.cont, j.s3, j.review, j.checked, j.s4]) expect(step.status, step.text).toBe(200);
    expect(j.convert.status, j.convert.text).toBe(200);
    const key = j.convert.json.result.commitment.key as string;
    expect(j.convert.json.result).toMatchObject({ accepted: true, action: "convert", consequential: true, commitment: { status: "pending", attempt: 1 } });
    const settled = await until(() => agent.commitment(j.session, key), (r) => r.json?.result?.status === "succeeded");
    expect(settled.json.result).toMatchObject({ key, status: "succeeded", attempt: 1, result: { estimateId: protocol === "1.0" ? "E-1043" : "E-1042" } });
    expect(settled.json.result.result.projectId).toMatch(/^P-\d+$/);
    const c = await agent.completeness(j.session);
    expect(c.status, c.text).toBe(200);
    expect(c.json.result.completeness).toMatchObject({ status: "completed", entity: { name: "estimateId", value: protocol === "1.0" ? "E-1043" : "E-1042" } });
    expect(c.json.result.completeness.requirements.every((q: any) => q.met)).toBe(true);
  }, 60_000);

  it("Reserve a hotel (the non-private variant): accepted once, dispatched, succeeded, and complete from server records", async () => {
    const agent = await Agent.issue(pl);
    const j = await hotelJourney(agent, pl, protocol, { hotel: protocol === "1.0" ? 2 : 1 });
    for (const step of [j.s1, j.search, j.found, j.s2, j.choose, j.held, j.s3]) expect(step.status, step.text).toBe(200);
    expect(j.reserve.status, j.reserve.text).toBe(200);
    const key = j.reserve.json.result.commitment.key as string;
    const settled = await until(() => agent.commitment(j.session, key), (r) => r.json?.result?.status === "succeeded");
    expect(settled.json.result).toMatchObject({ status: "succeeded", result: { hotelId: j.chosenId, status: "reserved" } });
    const c = await agent.completeness(j.session);
    expect(c.json.result.completeness).toMatchObject({ status: "completed", entity: { name: "hotelId", value: j.chosenId } });
    const records = await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" });
    expect(records.bookings.filter((b: any) => b.key === key)).toHaveLength(1);
  }, 60_000);
});
