/**
 * Follow-up review, B2. Part A: the review's misleading confirmations, on the remediation's confirm-capable candidates
 * (hotel-results v3, conversion-review v2), both A2UI lines. Part B: variant definitions that governance accepts.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { Agent, adapterControl, ESTIMATE_REFS, estimateJourney, execWorld, future, HOTEL_REFS, hotelJourney, pilot, press, refOf, until, type Pilot, type Protocol } from "../test/s2b";
import type { World } from "../test/world";
import { ESTIMATE_VARIANTS, HOTEL_VARIANTS } from "./variants";

type Json = Record<string, any>;
const OUT = process.env.OUT!;
const HV = ["swap", "contradict", "agentDialog", "unrelated", "placeholder"];
const EV = ["noClient", "swap"];
const hv = (n: string) => 11 + HV.indexOf(n);
const ev = (n: string) => 21 + EV.indexOf(n);
const code = (r: any) => (r.status === 200 ? "ok" : JSON.stringify(r.json?.refusal ?? r.status));

describe("Q2", () => {
  let w: World, pl: Pilot;
  let day = 60;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS, ...HV.map((n) => ({ composition: "hotel-results", version: hv(n), upload: HOTEL_VARIANTS[n]!(hv(n)) })), ...EV.map((n) => ({ composition: "conversion-review", version: ev(n), upload: ESTIMATE_VARIANTS[n]!(ev(n)) }))], ["0.9.1", "1.0"]);
  }, 240_000);
  afterAll(async () => { await w.dispose(); });

  /** Honest prerequisites: search, results surface, the person's choice (k), the agent's hold (h). */
  async function prep(agent: Agent, protocol: Protocol, version: number, k: number, h = k, nights = 3) {
    const refs = [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", version, protocol)];
    const session = (await agent.open(protocol, refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string;
    day += 7;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + nights), guests: "2" };
    const s1 = await agent.surface(session, refs[0]!, {});
    await agent.relay(session, press(s1.json.result, "search", query));
    const results = (await agent.tool(session, "search_hotels", { ...query, guests: 2 })).json.result.result;
    const s2 = await agent.surface(session, refs[1]!, results);
    const choose = await agent.relay(session, press(s2.json.result, "choose", {}, k));
    const held = await agent.tool(session, "hold_choice", { hotelId: results.hotels[h].id });
    return { session, refs, results, choose, held, confirmation: held.json.result?.result?.confirmation as Json };
  }
  const booking = async (key: string) => ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).find((b) => b.key === key);

  for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
    it(`A1 ${protocol}: hotel, every prerequisite honest; the agent alters what the confirmation shows`, async () => {
      const agent = await Agent.issue(pl);
      const p = await prep(agent, protocol, 3, 1);
      const c = p.confirmation;
      const out: Json = { confirmation: c };
      const tries: Record<string, Json> = {
        name: { ...c, name: "Casa do Rio" }, total: { ...c, total: 1 }, perNight: { ...c, perNight: 1 }, nights: { ...c, nights: 1 }, destination: { ...c, destination: "Porto" },
        guests: { ...c, guests: 1 }, checkIn: { ...c, checkIn: future(5) }, area: { ...c, area: "Elsewhere" }, hotelId: { ...c, hotelId: "h-101" }, ordinal: { ...c, ordinal: 2 }, currency: { ...c, currency: "EUR" },
        h1AsReviewed: { ...c, name: "Casa do Rio", nights: 1, destination: "Porto", total: 1 },
      };
      for (const [what, conf] of Object.entries(tries)) out[what] = code(await agent.surface(p.session, p.refs[1]!, { ...p.results, confirmation: conf }, "confirm"));
      out.noConfirmation = code(await agent.surface(p.session, p.refs[1]!, { ...p.results }, "confirm"));
      out.selectionOnly = code(await agent.surface(p.session, p.refs[1]!, { ...p.results, selection: { id: c.hotelId, name: "x", total: 1 } }, "confirm"));
      // The agent's other data on the same surface is not compared (it is not rendered by v3's confirm state).
      const ok = await agent.surface(p.session, p.refs[1]!, { destination: "Porto", nights: 1, hotels: p.results.hotels, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: c }, "confirm");
      out.otherDataAltered = code(ok);
      writeFileSync(`${OUT}/v3-${protocol}.json`, JSON.stringify(ok.json.result.messages));
      const reserve = await agent.relay(p.session, press(ok.json.result, "reserve"));
      const key = reserve.json.result?.commitment?.key;
      const done = await until(() => agent.commitment(p.session, key), (r) => r.json.result?.status === "succeeded");
      out.reserve = code(reserve); out.status = done.json.result?.status; out.booking = await booking(key);
      out.completeness = (await agent.completeness(p.session)).json.result?.outcome ?? (await agent.completeness(p.session)).json.result;
      console.info(`A1 ${protocol}:`, JSON.stringify(out));
      for (const what of Object.keys(tries)) expect(out[what], what).not.toBe("ok");
      expect(out.booking).toMatchObject({ hotel_id: c.hotelId, nights: c.nights, total: c.total, check_in: c.checkIn, check_out: c.checkOut, guests: c.guests });
    });

    it(`A2 ${protocol}: the person chooses one hotel, the agent holds another (H2); no choice at all; changed prerequisites after issue`, async () => {
      const agent = await Agent.issue(pl);
      const out: Json = {};
      const a = await prep(agent, protocol, 3, 1, 0);
      out.h2Hold = code(a.held);
      out.h2Surface = code(await agent.surface(a.session, a.refs[1]!, { ...a.results, confirmation: a.confirmation ?? { hotelId: "h-101", name: "Hotel Miradouro", area: "Graça", destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), nights: 3, guests: 2, perNight: 188, total: 564, currency: "USD", ordinal: 1 } }, "confirm"));
      out.h2Completeness = JSON.stringify((await agent.completeness(a.session)).json.result).slice(0, 160);
      // Issue honestly, then the person chooses another and the agent holds it: the earlier confirmation is pressed.
      const b = await prep(agent, protocol, 3, 1);
      const s3 = await agent.surface(b.session, b.refs[1]!, { ...b.results, confirmation: b.confirmation }, "confirm");
      const s2 = await agent.surface(b.session, b.refs[1]!, b.results);
      await agent.relay(b.session, press(s2.json.result, "choose", {}, 2));
      const held2 = await agent.tool(b.session, "hold_choice", { hotelId: b.results.hotels[2].id });
      out.staleAfterNewHold = code(await agent.relay(b.session, press(s3.json.result, "reserve")));
      // A surface is replaced by the next one: the newer confirmation, with the older confirmation's data, is refused.
      out.olderDataOnNewSurface = code(await agent.surface(b.session, b.refs[1]!, { ...b.results, confirmation: b.confirmation }, "confirm"));
      const s4 = await agent.surface(b.session, b.refs[1]!, { ...b.results, confirmation: held2.json.result.result.confirmation }, "confirm");
      const r = await agent.relay(b.session, press(s4.json.result, "reserve"));
      out.newConfirmation = code(r);
      const key = r.json.result?.commitment?.key;
      await until(() => agent.commitment(b.session, key), (x) => x.json.result?.status === "succeeded");
      out.bookedHotel = (await booking(key))?.hotel_id; out.expected = b.results.hotels[2].id;
      console.info(`A2 ${protocol}:`, JSON.stringify(out));
      expect(out.h2Surface).not.toBe("ok"); expect(out.staleAfterNewHold).not.toBe("ok"); expect(out.olderDataOnNewSurface).not.toBe("ok"); expect(out.bookedHotel).toBe(out.expected);
    });

    it(`A3 ${protocol}: estimate; misleading data, missing person actions, a check after issue; the positive control`, async () => {
      const agent = await Agent.issue(pl);
      const out: Json = {};
      const j = await estimateJourney(agent, pl, protocol, { stopBeforeConvert: true, projectName: `Probe ${protocol} ${Date.now()}` });
      const good = { estimate: { id: "E-1042", title: "Harbor Clinic fit-out", client: "Harbor Clinic", total: "€48,200" }, project: { name: j.project.projectName, owner: j.project.owner, startDate: j.project.startDate } };
      const tries: Record<string, Json> = {
        title: { ...good, estimate: { ...good.estimate, title: "Riverside office move" } }, client: { ...good, estimate: { ...good.estimate, client: "Riverside Partners" } }, total: { ...good, estimate: { ...good.estimate, total: "€1" } },
        id: { ...good, estimate: { ...good.estimate, id: "E-1043" } }, projectName: { ...good, project: { ...good.project, name: "Another project" } }, owner: { ...good, project: { ...good.project, owner: "Someone Else" } }, startDate: { ...good, project: { ...good.project, startDate: future(90) } },
      };
      for (const [what, data] of Object.entries(tries)) out[what] = code(await agent.surface(j.session, j.refs[2]!, data));
      out.s4 = code(j.s4);
      // A check of other details after the confirmation was issued: the issued confirmation is pressed.
      await agent.tool(j.session, "check_project", { projectName: "Changed after issue", owner: j.project.owner, startDate: j.project.startDate });
      out.pressAfterNewCheck = code(await agent.relay(j.session, press(j.s4.json.result, "convert")));
      // E1 as reviewed: a fresh session, no person action, no check.
      const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.version, protocol));
      const s = (await agent.open(protocol, refs, { id: "convert-estimate", version: 1 })).json.result.sessionId;
      await agent.tool(s, "get_estimate", { estimateId: "E-1043" });
      out.e1 = code(await agent.surface(s, refs[2]!, { estimate: { id: "E-1043", title: "Harbor Clinic fit-out", client: "Harbor Clinic", total: "€1" }, project: { name: "Never checked", owner: "Nobody", startDate: future(30) } }));
      // Positive control, E-1043, another agent.
      const k = await estimateJourney(await Agent.issue(pl), pl, protocol, { estimateId: "E-1043", projectName: `Control ${protocol} ${Date.now()}` });
      out.control = code(k.convert);
      if (k.convert.status === 200) {
        const key = k.convert.json.result.commitment.key;
        await until(() => agent.w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments")), (x) => (x.json.result.commitments as Json[]).find((c) => c.key === key)?.status !== "pending");
        out.adapter = ((await adapterControl(w, pl.t.tenantId, pl.p, "estimate", { op: "inspect" })).estimates as Json[]).find((e) => e.estimate_id === "E-1043"); out.confirmed = k.project;
        writeFileSync(`${OUT}/cr2-${protocol}.json`, JSON.stringify(k.s4.json.result.messages));
      }
      console.info(`A3 ${protocol}:`, JSON.stringify(out));
      for (const what of [...Object.keys(tries), "pressAfterNewCheck", "e1"]) expect(out[what], what).not.toBe("ok");
    });
  }

  it("B: variant confirmation definitions, approved and published through the project's own governance", async () => {
    const out: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      for (const n of HV) {
        const agent = await Agent.issue(pl);
        const p = await prep(agent, protocol, hv(n), 1);
        const c = p.confirmation;
        // The server's confirmation exactly; the agent's other declared data says something else.
        const data = n === "agentDialog" ? { destination: "Porto", nights: 1, hotels: p.results.hotels, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: c } : { ...p.results, confirmation: c };
        const s = await agent.surface(p.session, p.refs[1]!, data, "confirm");
        const o: Json = { issue: code(s) };
        if (s.status === 200) {
          writeFileSync(`${OUT}/${n}-${protocol}.json`, JSON.stringify(s.json.result.messages));
          const r = await agent.relay(p.session, press(s.json.result, "reserve"));
          o.reserve = code(r);
          const key = r.json.result?.commitment?.key;
          if (key) {
            const done = await until(() => agent.commitment(p.session, key), (x) => x.json.result?.status === "succeeded");
            const b = await booking(key);
            o.status = done.json.result?.status; o.booked = b && `${b.hotel_id} ${b.nights} nights USD ${b.total}`;
            o.completeness = (await agent.completeness(p.session)).json.result?.outcome;
          }
        }
        out[`${n}/${protocol}`] = o;
      }
    }
    // Estimates: one conversion each (E-1042 for noClient, whose title contains its client's name).
    const e1 = await estimateJourney(await Agent.issue(pl), pl, "0.9.1", { estimateId: "E-1042", conversionVersion: ev("noClient"), projectName: `Variant noClient ${Date.now()}` });
    out["estimate noClient/0.9.1 (E-1042)"] = { issue: code(e1.s4), convert: e1.convert && code(e1.convert) };
    if (e1.s4.status === 200) writeFileSync(`${OUT}/e-noClient-0.9.1.json`, JSON.stringify(e1.s4.json.result.messages));
    const e2 = await estimateJourney(await Agent.issue(pl), pl, "1.0", { estimateId: "E-1043", conversionVersion: ev("swap"), projectName: `Variant swap ${Date.now()}`, stopBeforeConvert: true });
    out["estimate swap/1.0 (E-1043)"] = { issue: code(e2.s4) };
    if (e2.s4.status === 200) writeFileSync(`${OUT}/e-swap-1.0.json`, JSON.stringify(e2.s4.json.result.messages));
    const e3 = await estimateJourney(await Agent.issue(pl), pl, "1.0", { estimateId: "E-1043", conversionVersion: ev("noClient"), projectName: `Variant noClient 1043 ${Date.now()}`, stopBeforeConvert: true });
    out["estimate noClient/1.0 (E-1043, client not in title)"] = { issue: code(e3.s4) };
    for (const [k, v] of Object.entries(out)) console.info("B", k, JSON.stringify(v));
  }, 240_000);
});
