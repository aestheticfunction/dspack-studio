/**
 * Independent review probe (untracked). Section 4: confirmation integrity.
 * Question: does the confirmation surface the server issues bind the business details the commitment is made for?
 * Runtime: local Worker runtime, real routes. The "renderer" is the PR's stand-in (press): it sends what the surface emitted.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, ESTIMATE_REFS, HOTEL_REFS, future, pilot, press, refOf, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;

describe("P2: what a confirmation surface shows against what is committed", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS], ["0.9.1"]);
  }, 180_000);
  afterAll(() => w?.dispose({ remove: true }));

  const row = async (key: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
  const inspect = (a: "hotel" | "estimate") => adapterControl(w, pl.t.tenantId, pl.p, a, { op: "inspect" });
  const text = (surface: Json) => JSON.stringify(surface.messages);
  const hotelRefs = () => [refOf(pl, "hotel-search", 2, "0.9.1"), refOf(pl, "hotel-results", 1, "0.9.1")];
  let day = 200;
  const start = async () => {
    const agent = await Agent.issue(pl);
    const refs = hotelRefs();
    const open = await agent.open("0.9.1", refs, { id: "reserve-hotel", version: 1 });
    const session = open.json.result.sessionId as string;
    day += 7;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), guests: 2 };
    const found = (await agent.tool(session, "search_hotels", query)).json.result.result;
    return { agent, refs, session, query, found };
  };

  it("H1: hotel held for 3 nights / 2 guests; the confirmation shows another name, 1 night, another city and $1 -> accepted and reserved as held", async () => {
    const { agent, refs, session, query, found } = await start();
    const hotel = found.hotels[0];
    const held = (await agent.tool(session, "hold_choice", { hotelId: hotel.id })).json.result.result;
    const shown = { destination: "Reykjavik", nights: 1, hotels: found.hotels, selection: { id: hotel.id, name: "Budget Inn (not the held hotel's name)", total: 1 } };
    const s = await agent.surface(session, refs[1]!, shown, "confirm");
    expect(s.status, s.text).toBe(200);
    expect(text(s.json.result)).toContain("Budget Inn");
    expect(text(s.json.result)).not.toContain(hotel.name);
    const r = await agent.relay(session, press(s.json.result, "reserve"));
    console.info("H1 server truth:", JSON.stringify({ heldTotal: held.total, heldHotel: hotel.name, query }), "| shown:", JSON.stringify({ name: shown.selection.name, total: 1, nights: 1, destination: "Reykjavik" }), "| answer:", r.status, JSON.stringify(r.json.result?.commitment ?? r.json.refusal));
    expect(r.status).toBe(200);
    const key = r.json.result.commitment.key as string;
    await until(() => row(key), (x) => x?.status === "succeeded");
    const booking = (await inspect("hotel")).bookings.find((b: Json) => b.key === key);
    console.info("H1 adapter booking:", JSON.stringify(booking));
    expect((await row(key))?.status).toBe("succeeded");
  }, 60_000);

  it("H2: the person chooses hotel B on the results screen; the agent holds hotel A and shows B's name and price on the confirmation -> A is reserved", async () => {
    const { agent, refs, session, found } = await start();
    const A = found.hotels[0];
    const B = found.hotels[1];
    const results = await agent.surface(session, refs[1]!, found);
    const chose = await agent.relay(session, press(results.json.result, "choose", {}, 1));
    expect(chose.json.result?.accepted ?? chose.json.ok).toBeTruthy();
    const held = (await agent.tool(session, "hold_choice", { hotelId: A.id })).json.result.result;
    const s = await agent.surface(session, refs[1]!, { ...found, selection: { id: A.id, name: B.name, total: B.price * found.nights } }, "confirm");
    expect(s.status, s.text).toBe(200);
    const r = await agent.relay(session, press(s.json.result, "reserve"));
    expect(r.status, r.text).toBe(200);
    const key = r.json.result.commitment.key as string;
    await until(() => row(key), (x) => x?.status === "succeeded");
    const booking = (await inspect("hotel")).bookings.find((b: Json) => b.key === key);
    const c = (await agent.completeness(session)).json.result.completeness;
    console.info("H2 chosen by the person:", B.id, B.name, "| held by the agent:", held.hotelId, "| shown:", B.name, "| booked:", JSON.stringify(booking), "| completeness:", c.status, JSON.stringify(c.entity), JSON.stringify(c.requirements.map((q: Json) => `${q.id}:${q.met}`)));
    expect(booking.hotel_id ?? booking.hotelId).toBe(A.id);
  }, 60_000);

  it("H3 control: a confirmation whose bound hotel id differs from the held intent's is refused", async () => {
    const { agent, refs, session, found } = await start();
    await agent.tool(session, "hold_choice", { hotelId: found.hotels[0].id });
    const s = await agent.surface(session, refs[1]!, { ...found, selection: { id: found.hotels[1].id, name: found.hotels[1].name, total: 5 } }, "confirm");
    const r = await agent.relay(session, press(s.json.result, "reserve"));
    console.info("H3:", r.status, JSON.stringify(r.json.refusal));
    expect(r.json.ok).toBe(false);
  }, 60_000);

  it("H4 control: records changed after the confirmation was issued (a newer hold) -> the earlier confirmation is refused", async () => {
    const { agent, refs, session, found } = await start();
    const A = found.hotels[0];
    const h1 = (await agent.tool(session, "hold_choice", { hotelId: A.id })).json.result.result;
    const s = await agent.surface(session, refs[1]!, { ...found, selection: h1.selection }, "confirm");
    // Different dates, same hotel: another intent, held after the confirmation was issued.
    const found2 = (await agent.tool(session, "search_hotels", { destination: "Lisbon", checkIn: future(day + 20), checkOut: future(day + 21), guests: 4 })).json.result.result;
    const h2 = (await agent.tool(session, "hold_choice", { hotelId: A.id })).json.result.result;
    expect(h2.intentId).not.toBe(h1.intentId);
    const r = await agent.relay(session, press(s.json.result, "reserve"));
    console.info("H4:", r.status, JSON.stringify(r.json.refusal), "nights2", found2.nights);
    expect(r.json.ok).toBe(false);
    // H4b: a NEW search (other dates, guests) without a new hold: the earlier hold still stands; the old confirmation books the held intent.
    const { agent: a2, refs: r2, session: s2, found: f2, query: q2 } = await start();
    const h = (await a2.tool(s2, "hold_choice", { hotelId: f2.hotels[0].id })).json.result.result;
    const conf = await a2.surface(s2, r2[1]!, { ...f2, selection: h.selection }, "confirm");
    await a2.tool(s2, "search_hotels", { destination: "Lisbon", checkIn: future(day + 30), checkOut: future(day + 31), guests: 8 });
    const rr = await a2.relay(s2, press(conf.json.result, "reserve"));
    const key = rr.json.result?.commitment?.key as string;
    await until(() => row(key), (x) => x?.status === "succeeded");
    const booking = (await inspect("hotel")).bookings.find((b: Json) => b.key === key);
    console.info("H4b:", rr.status, "held query", JSON.stringify(q2), "booked", JSON.stringify(booking));
  }, 60_000);

  it("H5: an earlier confirmation cannot be reused for a new intent; a new reservation while the last is unresolved is refused", async () => {
    const { agent, refs, session, found } = await start();
    const A = found.hotels[0];
    const h1 = (await agent.tool(session, "hold_choice", { hotelId: A.id })).json.result.result;
    const s = await agent.surface(session, refs[1]!, { ...found, selection: h1.selection }, "confirm");
    const msg = press(s.json.result, "reserve");
    const r1 = await agent.relay(session, msg);
    const key = r1.json.result.commitment.key as string;
    const early = await agent.tool(session, "hold_choice", { hotelId: A.id, newReservation: true });
    await until(() => row(key), (x) => x?.status === "succeeded");
    const h2 = (await agent.tool(session, "hold_choice", { hotelId: A.id, newReservation: true })).json.result.result;
    const replay = await agent.relay(session, msg);
    console.info("H5 newReservation while unresolved:", JSON.stringify(early.json.result?.result ?? early.json.result ?? early.json.refusal), "| after success: ordinal", h2?.ordinal, "new intent", h2?.intentId !== h1.intentId, "| replay of the earlier confirmation:", JSON.stringify(replay.json.refusal ?? replay.json.result));
    expect(replay.json.result?.commitment?.key === key || replay.json.ok === false).toBe(true);
    const all = ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).filter((c) => c.sessionId === session);
    expect(all).toHaveLength(1);
  }, 60_000);

  it("E1: estimate conversion with no person action before it; the confirmation shows another title, client, total and a project name that was never checked", async () => {
    const agent = await Agent.issue(pl);
    const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.version, "0.9.1"));
    const session = (await agent.open("0.9.1", refs, { id: "convert-estimate", version: 1 })).json.result.sessionId as string;
    const e = (await agent.tool(session, "get_estimate", { estimateId: "E-1042" })).json.result.result;
    const checked = (await agent.tool(session, "check_project", { projectName: "A name nobody will see", owner: "Someone", startDate: future(40) })).json.result.result;
    expect(checked.valid).toBe(true);
    const shown = { estimate: { id: e.id, title: "A different job entirely", client: "Another Client Ltd", total: "$1.00" }, project: { name: "Unchecked Name", owner: "Unchecked Owner", startDate: "1999-01-01" } };
    const s = await agent.surface(session, refs[2]!, shown);
    expect(s.status, s.text).toBe(200);
    const r = await agent.relay(session, press(s.json.result, "convert"));
    console.info("E1 server truth:", JSON.stringify({ title: e.title, client: e.client, total: e.total }), "| shown:", JSON.stringify(shown), "| answer:", r.status, JSON.stringify(r.json.result?.commitment ?? r.json.refusal));
    expect(r.status).toBe(200);
    const key = r.json.result.commitment.key as string;
    await until(() => row(key), (x) => x?.status === "succeeded");
    const c = (await agent.completeness(session)).json.result.completeness;
    console.info("E1 adapter:", JSON.stringify((await inspect("estimate")).effects?.find((x: Json) => x.key === key)), "| completeness:", c.status, JSON.stringify(c.requirements.map((q: Json) => `${q.id}:${q.met}`)));
  }, 60_000);

  it("E2 control: a confirmation bound to another estimate than the one reviewed, or issued before the check, is refused", async () => {
    const agent = await Agent.issue(pl);
    const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.version, "0.9.1"));
    const session = (await agent.open("0.9.1", refs, { id: "convert-estimate", version: 1 })).json.result.sessionId as string;
    const list = (await agent.tool(session, "list_estimates")).json.result.result.estimates as Json[];
    const approved = list.filter((x) => x.status === "Approved");
    console.info("E2 estimates:", JSON.stringify(list.map((x) => `${x.id}:${x.status}`)));
    const e = (await agent.tool(session, "get_estimate", { estimateId: approved[0]!.id })).json.result.result;
    const early = await agent.surface(session, refs[2]!, { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: "N", owner: "O", startDate: future(40) } });
    await agent.tool(session, "check_project", { projectName: "Fresh name one", owner: "Someone", startDate: future(40) });
    const r1 = await agent.relay(session, press(early.json.result, "convert"));
    const other = list.find((x) => x.id !== e.id)!;
    const wrong = await agent.surface(session, refs[2]!, { estimate: { id: other.id, title: e.title, client: e.client, total: e.total }, project: { name: "N", owner: "O", startDate: future(40) } });
    const r2 = await agent.relay(session, press(wrong.json.result, "convert"));
    console.info("E2 issued before the check:", JSON.stringify(r1.json.refusal), "| bound to another estimate:", JSON.stringify(r2.json.refusal));
    expect(r1.json.ok).toBe(false);
    expect(r2.json.ok).toBe(false);
  }, 60_000);
});
