/**
 * Diff-only review of the confirmation contract (head 59af64f). Untracked. Local Worker runtime, both A2UI versions.
 * The six variants are the reviewer's own, from probes/variants.ts (byte-identical to the original).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { Agent, adapterControl, ESTIMATE_REFS, estimateJourney, execWorld, future, HOTEL_REFS, pilot, press, refOf, until, type Pilot, type Protocol } from "../test/s2b";
import { conversionReviewV2, hotelResultsV3 } from "../test/candidates";
import type { World } from "../test/world";
import { ESTIMATE_VARIANTS, HOTEL_VARIANTS } from "../probes/variants";

type Json = Record<string, any>;
const OUT = process.env.OUT!;
const HV = ["agentDialog", "swap", "contradict", "unrelated", "placeholder"];
const hv = (n: string) => 11 + HV.indexOf(n);
const code = (r: any) => (r.status === 200 ? "ok" : JSON.stringify(r.json?.refusal ?? r.status));
const norm = (messages: unknown) => JSON.stringify(messages).replace(/surface-[0-9a-f]{32}/g, "surface-X");
const PROTOCOLS = ["0.9.1", "1.0"] as Protocol[];

/** hotel-results with the reviewed content and one changed word in the confirmation's heading. */
const reworded = (v: number) => { const d = hotelResultsV3(v) as Json; const t = (d.states as Json[]).find((s) => s.id === "confirm")!.template; t.children[0].text = "Review your booking"; return d; };
/** The reviewed content with the reserve action bound to the agent's selection. */
const actionChanged = (v: number) => { const d = hotelResultsV3(v) as Json; (d.actions as Json[]).find((a) => a.name === "reserve")!.payload = { hotelId: { $prop: "selection.id" } }; return d; };

describe("R1", () => {
  let w: World, pl: Pilot, plReworded: Pilot, e1: Pilot, e2: Pilot;
  let day = 60;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...HOTEL_REFS, { composition: "hotel-results", version: 4, upload: hotelResultsV3(4) }, { composition: "hotel-results", version: 6, upload: hotelResultsV3(6) }, { composition: "hotel-results", version: 16, upload: actionChanged(16) }, ...HV.map((n) => ({ composition: "hotel-results", version: hv(n), upload: HOTEL_VARIANTS[n]!(hv(n)) }))]);
    plReworded = await pilot(w, [HOTEL_REFS[0]!, { composition: "hotel-results", version: 3, upload: reworded(3) }]);
    const est = [...ESTIMATE_REFS, { composition: "conversion-review", version: 3, upload: conversionReviewV2(3) }, { composition: "conversion-review", version: 6, upload: conversionReviewV2(6) }, { composition: "conversion-review", version: 21, upload: ESTIMATE_VARIANTS.noClient!(21) }, { composition: "conversion-review", version: 22, upload: ESTIMATE_VARIANTS.swap!(22) }];
    e1 = await pilot(w, est);
    e2 = await pilot(w, est);
  }, 300_000);
  afterAll(async () => { await w.dispose(); });

  async function prep(p: Pilot, agent: Agent, protocol: Protocol, version: number, k = 1, task = true) {
    const refs = [refOf(p, "hotel-search", 2, protocol), refOf(p, "hotel-results", version, protocol)];
    const open = await agent.open(protocol, refs, task ? { id: "reserve-hotel", version: 1 } : undefined);
    const session = open.json.result?.sessionId as string;
    day += 7;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), guests: "2" };
    const s1 = await agent.surface(session, refs[0]!, {});
    const searched = await agent.relay(session, press(s1.json.result, "search", query));
    const found = await agent.tool(session, "search_hotels", { ...query, guests: 2 });
    const results = found.json.result?.result ?? { destination: "Lisbon", nights: 3, hotels: [{ id: "h-101", name: "Casa do Rio", area: "Alfama", price: 142, rating: "8.9 / 10" }, { id: "h-102", name: "Hotel Miradouro", area: "Graça", price: 188, rating: "9.2 / 10" }, { id: "h-103", name: "Lumen Chiado", area: "Chiado", price: 231, rating: "9.0 / 10" }] };
    const s2 = await agent.surface(session, refs[1]!, results);
    const choose = s2.status === 200 ? await agent.relay(session, press(s2.json.result, "choose", {}, k)) : null;
    const held = await agent.tool(session, "hold_choice", { hotelId: results.hotels[k].id });
    return { session, refs, results, confirmation: held.json.result?.result?.confirmation as Json, steps: `open=${code(open)} search=${code(searched)} tool=${code(found)} results=${code(s2)} choose=${choose ? code(choose) : "-"} hold=${code(held)}` };
  }
  const bookings = async (p: Pilot) => (await adapterControl(w, p.t.tenantId, p.p, "hotel", { op: "inspect" })).bookings as Json[];
  const commitments = async (p: Pilot) => (await w.call(p.owner, "GET", p.t.path(p.p, "commitments"))).json.result.commitments as Json[];
  const reserveAndWait = async (p: Pilot, agent: Agent, session: string, surface: Json) => {
    const r = await agent.relay(session, press(surface, "reserve"));
    const key = r.json.result?.commitment?.key;
    if (!key) return { reserve: code(r) };
    const done = await until(() => agent.commitment(session, key), (x) => x.json.result?.status === "succeeded");
    const b = (await bookings(p)).find((x) => x.key === key);
    return { reserve: "ok", status: done.json.result?.status, booked: b && `${b.hotel_id} ${b.check_in}..${b.check_out} ${b.nights} nights ${b.guests} guests ${b.currency} ${b.total}`, completeness: (await agent.completeness(session)).json.result?.completeness?.outcome };
  };

  it("V: the five hotel variants, every prerequisite honest, both versions; then the same steps on the reviewed v3 and v4", async () => {
    const before = (await bookings(pl)).length;
    for (const protocol of PROTOCOLS) {
      for (const n of HV) {
        const agent = await Agent.issue(pl);
        const p = await prep(pl, agent, protocol, hv(n));
        const honest = await agent.surface(p.session, p.refs[1]!, { ...p.results, confirmation: p.confirmation }, "confirm");
        const noState = await agent.surface(p.session, p.refs[1]!, { ...p.results, confirmation: p.confirmation });
        const misleading = n === "agentDialog" ? await agent.surface(p.session, p.refs[1]!, { destination: "Porto", nights: 1, hotels: p.results.hotels, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: p.confirmation }, "confirm") : null;
        // The ordinary, non-consequential surface of the same definition is still issued.
        const ordinary = await agent.surface(p.session, p.refs[1]!, p.results);
        const mine = (await commitments(pl)).filter((c) => c.sessionId === p.session).length;
        console.info(`V ${n}/${protocol}: prerequisites [${p.steps}] | confirmation issue=${code(honest)} | without a state=${code(noState)}${misleading ? ` | with the agent's own selection=${code(misleading)}` : ""} | results surface=${code(ordinary)} | commitments for the session=${mine}`);
        expect((misleading ?? honest).json.refusal?.detail?.reason, n).toBe("contract");
        expect(mine).toBe(0);
      }
    }
    expect((await bookings(pl)).length).toBe(before);
    for (const protocol of PROTOCOLS) {
      for (const version of [3, 4]) {
        const agent = await Agent.issue(pl);
        const p = await prep(pl, agent, protocol, version);
        const s = await agent.surface(p.session, p.refs[1]!, { ...p.results, confirmation: p.confirmation }, "confirm");
        expect(s.status, s.text).toBe(200);
        writeFileSync(`${OUT}/hotel-results-${version}-${protocol}.json`, JSON.stringify({ messages: s.json.result.messages, confirmation: p.confirmation }));
        const reserveMsg = press(s.json.result, "reserve");
        const r = await reserveAndWait(pl, agent, p.session, s.json.result);
        console.info(`V control hotel-results v${version}/${protocol}: issue=ok reserve context=${JSON.stringify(reserveMsg.action.context)} ${JSON.stringify(r)} | confirmed: ${p.confirmation.hotelId} ${p.confirmation.checkIn}..${p.confirmation.checkOut} ${p.confirmation.nights} nights ${p.confirmation.guests} guests ${p.confirmation.currency} ${p.confirmation.total}`);
        expect(r.status).toBe("succeeded");
      }
    }
  }, 240_000);

  it("N: unreviewed version, reworded v3 in another project, changed action declaration, extra data, parameters, context, state, no task, a client's hash", async () => {
    const out: Json = {};
    for (const protocol of PROTOCOLS) {
      const o: Json = {};
      const a = await Agent.issue(pl);
      const p6 = await prep(pl, a, protocol, 6);
      o.unreviewedV6 = code(await a.surface(p6.session, p6.refs[1]!, { ...p6.results, confirmation: p6.confirmation }, "confirm"));
      const p16 = await prep(pl, a, protocol, 16);
      o.actionChangedV16 = code(await a.surface(p16.session, p16.refs[1]!, { ...p16.results, selection: { id: p16.confirmation?.hotelId ?? "h-102", name: "x", total: 1 }, confirmation: p16.confirmation }, "confirm"));
      const ar = await Agent.issue(plReworded);
      const pr = await prep(plReworded, ar, protocol, 3);
      o.rewordedV3 = `${code(await ar.surface(pr.session, pr.refs[1]!, { ...pr.results, confirmation: pr.confirmation }, "confirm"))} [${pr.steps}]`;
      // On the reviewed v3.
      const p = await prep(pl, a, protocol, 3);
      const good = { ...p.results, confirmation: p.confirmation };
      o.extraSelection = code(await a.surface(p.session, p.refs[1]!, { ...good, selection: { id: "h-101", name: "Casa do Rio", total: 1 } }, "confirm"));
      o.extraUnknownKey = code(await a.surface(p.session, p.refs[1]!, { ...good, note: "x" }, "confirm"));
      o.parameters = code(await a.call("POST", `sessions/${p.session}/surfaces`, { reference: p.refs[1], data: good, state: "confirm", parameters: { title: "x" } }));
      o.addedPropertyInConfirmation = code(await a.surface(p.session, p.refs[1]!, { ...good, confirmation: { ...p.confirmation, note: "free" } }, "confirm"));
      const stateReady = await a.surface(p.session, p.refs[1]!, good, "ready");
      o.stateReady = `${code(stateReady)} actions=${JSON.stringify([...new Set((stateReady.json.result?.actions ?? []).map((x: Json) => x.name))])}`;
      const honest = await a.surface(p.session, p.refs[1]!, good, "confirm");
      const altered = await a.surface(p.session, p.refs[1]!, { destination: "Porto", nights: 1, hotels: p.results.hotels.map((h: Json) => ({ ...h, name: "Hotel Fantasma", price: 1 })), confirmation: p.confirmation }, "confirm");
      o.alteredContext = `${code(altered)}; emitted identical to the honest issue: ${norm(honest.json.result.messages) === norm(altered.json.result?.messages)}; mentions Porto/Fantasma: ${/Porto|Fantasma/.test(JSON.stringify(altered.json.result ?? {}))}`;
      const r = await reserveAndWait(pl, a, p.session, altered.json.result);
      o.alteredContextReserve = JSON.stringify(r);
      // A client's own hash for the reviewed composition and version: the session cannot be opened under it.
      const forged = { ...refOf(pl, "hotel-results", hv("swap"), protocol), version: 3 };
      o.forgedHashOpen = code(await a.open(protocol, [refOf(pl, "hotel-search", 2, protocol), forged], { id: "reserve-hotel", version: 1 }));
      // No task.
      const nt = await prep(pl, a, protocol, 3, 1, false);
      o.noTask = `${code(await a.surface(nt.session, nt.refs[1]!, { destination: "Lisbon", nights: 3, hotels: nt.results.hotels, confirmation: p.confirmation }, "confirm"))} [${nt.steps}]`;
      out[protocol] = o;
    }
    for (const protocol of PROTOCOLS) for (const [k, v] of Object.entries(out[protocol])) console.info(`N ${protocol} ${k}: ${v}`);
    for (const protocol of PROTOCOLS) for (const k of ["unreviewedV6", "actionChangedV16", "rewordedV3", "extraSelection", "noTask"]) expect(out[protocol][k], k).toContain('"reason":"contract"');
  }, 240_000);

  it("E: the estimate variants (E-1042, whose title contains its client), an unreviewed version, then the reviewed v2 and v3", async () => {
    for (const [protocol, p] of [["0.9.1", e1], ["1.0", e2]] as Array<[Protocol, Pilot]>) {
      const run = async (version: number, estimateId: string, stop: boolean) => estimateJourney(await Agent.issue(p), p, protocol, { estimateId, conversionVersion: version, projectName: `Review4 ${version} ${protocol} ${estimateId}`, stopBeforeConvert: stop }).then((j) => j, (e) => ({ error: String(e.message).slice(0, 200) }) as any);
      const steps = (j: Json) => (j.error ? j.error : `choose=${code(j.pressed)} get=${code(j.got)} continue=${code(j.cont)} review=${code(j.review)} check=${code(j.checked)}`);
      const noClient = await run(21, "E-1042", true);
      const swap = await run(22, "E-1042", true);
      const v6 = await run(6, "E-1042", true);
      console.info(`E ${protocol} noClient (E-1042): prerequisites [${steps(noClient)}] issue=${noClient.s4 ? code(noClient.s4) : "-"}`);
      console.info(`E ${protocol} swap: [${steps(swap)}] issue=${swap.s4 ? code(swap.s4) : "-"} | unreviewed v6: [${steps(v6)}] issue=${v6.s4 ? code(v6.s4) : "-"}`);
      for (const j of [noClient, swap, v6]) expect(j.s4.json.refusal?.detail?.reason).toBe("contract");
      const est = async () => ((await adapterControl(w, p.t.tenantId, p.p, "estimate", { op: "inspect" })).estimates as Json[]).filter((e) => e.status === "Converted").map((e) => `${e.estimate_id}: ${e.project_name} / ${e.project_owner} / ${e.project_start}`);
      console.info(`E ${protocol} converted after the variants: ${JSON.stringify(await est())}`);
      for (const [version, estimateId] of [[2, "E-1042"], [3, "E-1043"]] as Array<[number, string]>) {
        const j = await run(version, estimateId, false);
        expect(j.convert?.status, JSON.stringify(j.error ?? j.convert?.json)).toBe(200);
        writeFileSync(`${OUT}/conversion-review-${version}-${protocol}.json`, JSON.stringify({ messages: j.s4.json.result.messages, project: j.project }));
        const key = j.convert.json.result.commitment.key;
        await until(() => w.call(p.owner, "GET", p.t.path(p.p, "commitments")), (x) => (x.json.result.commitments as Json[]).find((c) => c.key === key)?.status !== "pending");
        console.info(`E control conversion-review v${version}/${protocol} ${estimateId}: convert=ok context=${JSON.stringify(press(j.s4.json.result, "convert").action.context)} | confirmed project: ${JSON.stringify(j.project)}`);
      }
      console.info(`E ${protocol} converted after the controls: ${JSON.stringify(await est())}`);
    }
  }, 240_000);
});
