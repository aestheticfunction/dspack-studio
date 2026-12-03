/**
 * S2b: business-operation identity (O8, decisions 178 and 179), in the local Worker runtime. Three identities stay
 * distinct: the retry (the surface's action slot), the attempt (the commitment's key, also the adapter's idempotency
 * key) and the operation (derived from server records, hashed with its kind and the project). Duplicate prevention is
 * shown across A2UI versions, sessions, surfaces, composition versions and credentials, while an operation is pending
 * or unknown and after it succeeded; a proven no-effect failure permits a fresh, explicitly confirmed attempt of the
 * same operation.
 */
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, conversionReviewV2, ESTIMATE_REFS, estimateJourney, execWorld, HOTEL_REFS, hotelJourney, hotelResultsV3, pilot, press, refOf, until, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;
let w: World;
let pl: Pilot;
beforeAll(async () => {
  // The first dispatch waits a moment, so that a test can set a key's fault after its acceptance.
  w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1200" });
  pl = await pilot(w, [...ESTIMATE_REFS, { composition: "conversion-review", version: 3, upload: conversionReviewV2(3) }, ...HOTEL_REFS, { composition: "hotel-results", version: 4, upload: hotelResultsV3(4) }]);
}, 180_000);
afterAll(() => w?.dispose({ remove: true }));

const commitments = async () => (await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[];
const statusOf = async (key: string) => (await commitments()).find((c) => c.key === key)?.status;
const settled = (key: string, status: string) => until(() => statusOf(key), (s) => s === status);
const fault = (adapter: "estimate" | "hotel", key: string, mode: string, delayMs = 0) => adapterControl(w, pl.t.tenantId, pl.p, adapter, { op: "fault", key, mode, delayMs });
const operationId = (kind: string, entity: Json) => createHash("sha256").update(JSON.stringify({ scheme: "composer.operation/1", namespace: { tenantId: pl.t.tenantId, projectId: pl.p }, kind, entity })).digest("hex");

describe("an estimate's conversion: one operation per estimate", () => {
  it("is SHA-256 of the scheme, the project, the kind and the estimate; while it is pending or unknown, no other protocol, session, surface, composition version or credential gets a second", async () => {
    const a = await Agent.issue(pl);
    const j = await estimateJourney(a, pl, "0.9.1", { estimateId: "E-1042" });
    expect(j.convert.status, j.convert.text).toBe(200);
    const key = j.convert.json.result.commitment.key as string;
    expect((await commitments()).find((c) => c.key === key)).toMatchObject({ operationId: operationId("estimate.convert", { estimateId: "E-1042" }), kind: "estimate.convert", attempt: 1 });
    // Held unknown: the adapter keeps the key in progress.
    await fault("estimate", key, "in-progress");
    expect(await settled(key, "unknown")).toBe("unknown");

    // Another credential, the other A2UI version, another session and surface, conversion-review v3.
    const b = await Agent.issue(pl);
    const k = await estimateJourney(b, pl, "1.0", { estimateId: "E-1042", conversionVersion: 3 });
    expect(k.convert.json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    // A fresh confirmation screen in the same session changes nothing: still locked. (One stating other project details
    // than were checked is refused when issued: B2.)
    const estimate = { id: "E-1042", title: k.got.json.result.result.title, client: k.got.json.result.result.client, total: k.got.json.result.result.total };
    const other = await b.surface(k.session, k.refs[2]!, { estimate, project: { name: "Another name", owner: "Avery Lindqvist", startDate: "2030-01-01" } });
    expect(other.json.refusal).toEqual({ code: "ineligible", fields: [{ field: "data", code: "mismatch" }], detail: { reason: "confirmation" } });
    const again = await b.surface(k.session, k.refs[2]!, { estimate, project: { name: k.project.projectName, owner: k.project.owner, startDate: k.project.startDate } });
    expect(again.status, again.text).toBe(200);
    expect((await b.relay(k.session, press(again.json.result, "convert"))).json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    expect((await commitments()).filter((c) => c.operationId === operationId("estimate.convert", { estimateId: "E-1042" }))).toHaveLength(1);
  }, 90_000);

  it("after it succeeded, a session that reviewed the estimate while it was still Approved is refused: durable protection, not only the business precondition", async () => {
    // D reaches the confirmation screen first, while E-1043 is Approved.
    const d = await Agent.issue(pl);
    const ready = await estimateJourney(d, pl, "1.0", { estimateId: "E-1043", conversionVersion: 3, stopBeforeConvert: true });
    expect(ready.got.json.result.result.status).toBe("Approved");
    // C converts it, and the conversion succeeds.
    const c = await Agent.issue(pl);
    const j = await estimateJourney(c, pl, "0.9.1", { estimateId: "E-1043" });
    expect(j.convert.status, j.convert.text).toBe(200);
    expect(await settled(j.convert.json.result.commitment.key, "succeeded")).toBe("succeeded");
    // D's records still satisfy the prerequisites; the operation's lock refuses it.
    expect((await d.relay(ready.session, press(ready.s4.json.result, "convert"))).json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    // A session started now finds the estimate converted: the business precondition refuses it first.
    const e = await Agent.issue(pl);
    const late = await estimateJourney(e, pl, "0.9.1", { estimateId: "E-1043", stopBeforeConvert: true });
    expect(late.got.json.result.result.status).toBe("Converted");
    // Since B2 the confirmation itself is refused when issued, so there is no screen to press.
    expect(late.s4.json.refusal).toEqual({ code: "ineligible", detail: { reason: "prerequisites" } });
    const effects = (await adapterControl(w, pl.t.tenantId, pl.p, "estimate", { op: "inspect" })).estimates.filter((x: Json) => x.estimate_id === "E-1043");
    expect(effects).toHaveLength(1);
    expect(effects[0]).toMatchObject({ status: "Converted", converted_key: j.convert.json.result.commitment.key });
  }, 90_000);
});

describe("a hotel reservation: one operation per server-owned booking intent", () => {
  it("the same details give the same intent to any session, credential or protocol; after success, a second reservation needs an explicit new intent", async () => {
    const e1 = await Agent.issue(pl);
    const first = await hotelJourney(e1, pl, "0.9.1", { hotel: 0 });
    expect(first.reserve.status, first.reserve.text).toBe(200);
    const k1 = first.reserve.json.result.commitment.key as string;
    expect(await settled(k1, "succeeded")).toBe("succeeded");
    const intent = first.held.json.result.result.intentId as string;
    expect((await commitments()).find((c) => c.key === k1)!.operationId).toBe(operationId("hotel.reserve", { intentId: intent }));

    // Another credential, A2UI 1.0, hotel-results v4: the same booking.
    const e2 = await Agent.issue(pl);
    const second = await hotelJourney(e2, pl, "1.0", { hotel: 0, resultsVersion: 4 });
    expect(second.held.json.result.result).toMatchObject({ intentId: intent, ordinal: 1, newReservation: false });
    expect(second.reserve.json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });

    // An explicit new reservation for the same details: a new intent, confirmed on a fresh screen.
    const third = await hotelJourney(e2, pl, "1.0", { hotel: 0, resultsVersion: 4, newReservation: true, session: second.session });
    expect(third.held.json.result.result).toMatchObject({ ordinal: 2, newReservation: true });
    expect(third.held.json.result.result.intentId).not.toBe(intent);
    expect(third.reserve.status, third.reserve.text).toBe(200);
    const k3 = third.reserve.json.result.commitment.key as string;
    expect(await settled(k3, "succeeded")).toBe("succeeded");
    const bookings = (await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[];
    const ours = bookings.filter((b) => b.key === k1 || b.key === k3);
    expect(ours).toHaveLength(2);
    expect(new Set(ours.map((b) => b.reservation_id)).size).toBe(2);
  }, 90_000);

  it("an agent cannot open a second intent while the booking's operation is still open", async () => {
    const f = await Agent.issue(pl);
    const j = await hotelJourney(f, pl, "0.9.1", { hotel: 1, destination: "Porto" });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    // Still pending (its first dispatch has not run): a new intent for the same details is refused.
    const again = await f.tool(j.session, "hold_choice", { hotelId: j.chosenId, newReservation: true });
    expect(again.json.result).toEqual({ tool: "hold_choice", ok: false, code: "intent-open" });
  }, 60_000);

  it("a confirmation screen built before the booking intent was held is refused when issued; one issued after it confirms", async () => {
    const h = await Agent.issue(pl);
    const refs = [refOf(pl, "hotel-search", 2, "0.9.1"), refOf(pl, "hotel-results", 3, "0.9.1")];
    const session = (await h.open("0.9.1", refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId;
    const query = { destination: "Porto", checkIn: "2031-09-01", checkOut: "2031-09-04", guests: 2 };
    const found = (await h.tool(session, "search_hotels", query)).json.result.result;
    const hotel = found.hotels[0];
    const results = (await h.surface(session, refs[1]!, found)).json.result;
    expect((await h.relay(session, press(results, "choose", {}, 0))).status).toBe(200);
    // The agent builds the confirmation itself, before any intent exists: refused when issued (B2), so there is nothing
    // to press. Before B2 it was issued and refused only when pressed.
    const guess = { hotelId: hotel.id, name: hotel.name, area: hotel.area, destination: "Porto", checkIn: query.checkIn, checkOut: query.checkOut, nights: found.nights, guests: 2, perNight: hotel.price, total: hotel.price * found.nights, currency: "USD", ordinal: 1 };
    expect((await h.surface(session, refs[1]!, { ...found, confirmation: guess }, "confirm")).json.refusal).toEqual({ code: "ineligible", detail: { reason: "prerequisites" } });
    const held = (await h.tool(session, "hold_choice", { hotelId: hotel.id })).json.result;
    expect(held.ok).toBe(true);
    const late = (await h.surface(session, refs[1]!, { ...found, confirmation: held.result.confirmation }, "confirm")).json.result;
    expect((await h.relay(session, press(late, "reserve"))).status).toBe(200);
  }, 60_000);

  it("a failure with proven no effect permits a fresh, explicitly confirmed attempt of the same operation: a new key, attempt 2", async () => {
    const g = await Agent.issue(pl);
    const j = await hotelJourney(g, pl, "0.9.1", { hotel: 2 });
    const k1 = j.reserve.json.result.commitment.key as string;
    await fault("hotel", k1, "fail-before-effect");
    expect(await settled(k1, "failed")).toBe("failed");
    // The same surface accepts nothing more; a fresh confirmation screen does.
    expect((await g.relay(j.session, press(j.s3.json.result, "reserve"))).json.refusal).toMatchObject({ code: "duplicate", detail: { reason: "accepted-here", key: k1, status: "failed" } });
    const fresh = await g.surface(j.session, j.refs[1]!, { ...j.found.json.result.result, confirmation: j.held.json.result.result.confirmation }, "confirm");
    const retry = await g.relay(j.session, press(fresh.json.result, "reserve"));
    expect(retry.status, retry.text).toBe(200);
    expect(retry.json.result.commitment).toMatchObject({ attempt: 2, status: "pending" });
    const k2 = retry.json.result.commitment.key as string;
    expect(k2).not.toBe(k1);
    expect(await settled(k2, "succeeded")).toBe("succeeded");
    const rows = (await commitments()).filter((c) => c.key === k1 || c.key === k2);
    expect(rows.map((r) => [r.attempt, r.status])).toEqual([
      [1, "failed"],
      [2, "succeeded"],
    ]);
    expect(new Set(rows.map((r) => r.operationId)).size).toBe(1);
  }, 60_000);
});
