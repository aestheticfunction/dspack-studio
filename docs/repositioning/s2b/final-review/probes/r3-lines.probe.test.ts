/** Diff-only review (untracked). Run on the reviewed source and on mutants: which line stops a variant, and what the rebuild changes. */
import { afterAll, beforeAll, describe, it } from "vitest";
import { createHash } from "node:crypto";
import { Agent, adapterControl, execWorld, future, HOTEL_REFS, pilot, press, refOf, until, type Pilot, type Protocol } from "../test/s2b";
import type { World } from "../test/world";
import { HOTEL_VARIANTS } from "../probes/variants";

type Json = Record<string, any>;
const code = (r: any) => (r.status === 200 ? "ok" : JSON.stringify(r.json?.refusal ?? r.status));
const h = (messages: unknown) => createHash("sha256").update(JSON.stringify(messages).replace(/surface-[0-9a-f]{32}/g, "surface-X")).digest("hex").slice(0, 10);
const TAG = process.env.TAG ?? "REVIEWED";

describe("R3", () => {
  let w: World, pl: Pilot;
  beforeAll(async () => { w = await execWorld(); pl = await pilot(w, [...HOTEL_REFS, { composition: "hotel-results", version: 12, upload: HOTEL_VARIANTS.swap!(12) }, { composition: "hotel-results", version: 13, upload: HOTEL_VARIANTS.agentDialog!(13) }]); }, 300_000);
  afterAll(async () => { await w.dispose(); });
  async function prep(agent: Agent, protocol: Protocol, version: number, day: number) {
    const refs = [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", version, protocol)];
    const session = (await agent.open(protocol, refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), guests: "2" };
    const s1 = await agent.surface(session, refs[0]!, {});
    await agent.relay(session, press(s1.json.result, "search", query));
    const results = (await agent.tool(session, "search_hotels", { ...query, guests: 2 })).json.result.result;
    const s2 = await agent.surface(session, refs[1]!, results);
    await agent.relay(session, press(s2.json.result, "choose", {}, 1));
    const held = await agent.tool(session, "hold_choice", { hotelId: results.hotels[1].id });
    return { session, refs, results, confirmation: held.json.result.result.confirmation as Json };
  }
  it("lines", async () => {
    let day = 100;
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      for (const [name, version] of [["swap", 12], ["agentDialog", 13]] as Array<[string, number]>) {
        const agent = await Agent.issue(pl);
        const p = await prep(agent, protocol, version, (day += 7));
        const data = name === "agentDialog" ? { destination: "Porto", nights: 1, hotels: p.results.hotels, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: p.confirmation } : { ...p.results, confirmation: p.confirmation };
        const s = await agent.surface(p.session, p.refs[1]!, data, "confirm");
        let reserve = "-", status = "-";
        if (s.status === 200) {
          const r = await agent.relay(p.session, press(s.json.result, "reserve"));
          reserve = code(r);
          const key = r.json.result?.commitment?.key;
          if (key) status = (await until(() => agent.commitment(p.session, key), (x) => x.json.result?.status === "succeeded", 5_000)).json.result?.status;
        }
        const n = ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).length;
        console.info(`R3 ${TAG} ${name}/${protocol}: issue=${code(s)} reserve=${reserve} commitment=${status} bookings in the project=${n}`);
      }
      // The reviewed v3: what is emitted for several input shapes that state the same confirmation.
      const agent = await Agent.issue(pl);
      const p = await prep(agent, protocol, 3, 300);
      const c = p.confirmation;
      const reversed = Object.fromEntries(Object.entries(c).reverse());
      const shapes: Record<string, [Json, string | undefined]> = {
        explicitState: [{ ...p.results, confirmation: c }, "confirm"], noState: [{ ...p.results, confirmation: c }, undefined], reversedKeys: [{ confirmation: reversed, hotels: p.results.hotels, nights: p.results.nights, destination: p.results.destination }, "confirm"],
        alteredContext: [{ destination: "Porto", nights: 1, hotels: p.results.hotels.map((x: Json) => ({ ...x, name: "Hotel Fantasma" })), confirmation: c }, "confirm"], emptyHotels: [{ destination: "Lisbon", nights: 3, hotels: [], confirmation: c }, undefined], emptyHotelsExplicit: [{ destination: "Lisbon", nights: 3, hotels: [], confirmation: c }, "confirm"],
        oneHotel: [{ destination: "Lisbon", nights: 3, hotels: p.results.hotels.slice(0, 1), confirmation: c }, "confirm"],
      };
      const out: string[] = [];
      for (const [k, [data, state]] of Object.entries(shapes)) { const s = await agent.surface(p.session, p.refs[1]!, data, state); out.push(`${k}=${s.status === 200 ? `${h(s.json.result.messages)} state=${s.json.result.state ?? "?"} actions=${[...new Set((s.json.result.actions as Json[]).map((a) => a.name))].join("+")}` : code(s)}`); }
      console.info(`R3 ${TAG} v3/${protocol} emitted: ${out.join(" | ")}`);
    }
  }, 240_000);
});
