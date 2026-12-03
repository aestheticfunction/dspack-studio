/**
 * S2b review, B2: a confirmation surface binds the business details it shows.
 *
 * Before the remediation, the confirmation screen's data was the agent's: the server bound only the held intent's hotel
 * id (hotel) or the estimate id (estimate) in the consequential action's context. The review's probe p2-confirm
 * (docs/repositioning/s2b/review/probes) showed a person could confirm "Budget Inn, one night in Reykjavik, $1" and be
 * booked three nights at another hotel; that the hotel the person chose need not be the one booked; and that an estimate
 * could be converted with another title, client and total, and a project nobody reviewed or checked.
 *
 * Now (src/confirmation.ts, src/tasks.ts `confirm` and `derive`): at issuance the server derives the confirmation
 * snapshot from its own records; the agent's data must state exactly the snapshot's data; the snapshot's canonical form
 * and digest are stored on the surface. At acceptance the snapshot is derived again in the acceptance's commit and must
 * equal the stored one; the commitment carries the digest and the snapshot's parameters, and the adapter applies exactly
 * those parameters.
 *
 * Since the follow-up review, only a definition with a reviewed confirmation contract may confirm at all
 * (src/confirmation-contracts.ts; its own tests are test/s2b-contract*.test.ts). Definitions without one, such as the
 * historical v1s, are refused for that before anything else. That a material value appears in some emitted string is
 * checked here too, but only as a consistency check: it does not show how, where or whether a person sees it.
 *
 * The first part runs the real routes in the local Worker runtime, in both protocol lines; the second runs the object's
 * core in Node's SQLite (test/core.ts) to read and corrupt its storage directly.
 */
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { shows, visibleText } from "../src/confirmation";
import type { Engine } from "../src/engine";
import { realEngine } from "./core";
import { Agent, adapterControl, ESTIMATE_REFS, estimateJourney, execWorld, future, HOTEL_REFS, hotelJourney, hotelResultsV3, pilot, press, refOf, until, type Pilot, type Protocol } from "./s2b";
import { project, submit, toConfirmation, type Project } from "./s2b-core";
import type { World } from "./world";

type Json = Record<string, any>;

/** A hotel-results candidate that binds the hotel in its action and shows everything but the total. */
function hiddenTotal(version: number): Json {
  const d = hotelResultsV3(version);
  const confirm = d.states.find((x: Json) => x.id === "confirm");
  const list = confirm.template.children.find((x: Json) => x.component === "metadata-list");
  list.props.items = list.props.items.filter((i: Json) => i.label !== "Total");
  const dialog = confirm.template.children.find((x: Json) => x.component === "alert-dialog");
  dialog.props.description = "Payment is taken when you reserve.";
  return d;
}

const CONFIRMATION = (fields?: Json[]) => ({ code: "ineligible", ...(fields ? { fields } : {}), detail: { reason: "confirmation" } });
const MISMATCH = CONFIRMATION([{ field: "data", code: "mismatch" }]);
const REFUSED = (reason: string) => ({ code: "ineligible", detail: { reason } });
/** No reviewed confirmation contract for the definition (src/confirmation-contracts.ts): refused before anything else. */
const NO_CONTRACT = { code: "ineligible", fields: [{ field: "reference", code: "unknown" }], detail: { reason: "contract" } };

describe("B2 over the real routes", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...ESTIMATE_REFS, { composition: "conversion-review", version: 1 }, ...HOTEL_REFS, { composition: "hotel-results", version: 1 }, { composition: "hotel-results", version: 5, upload: hiddenTotal(5) }]);
  }, 180_000);
  afterAll(() => w?.dispose({ remove: true }));

  const row = async (key: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
  const sessionCommitments = async (session: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).filter((c) => c.sessionId === session);
  const inspect = (a: "hotel" | "estimate") => adapterControl(w, pl.t.tenantId, pl.p, a, { op: "inspect" });
  let day = 300;

  /** A hotel session up to a held intent: a search, the results screen, the person's choice (unless null), the hold. */
  async function held(o: { protocol?: Protocol; choose?: number | null; hold?: number; resultsVersion?: number; agent?: Agent; session?: string } = {}) {
    const protocol = o.protocol ?? "0.9.1";
    const agent = o.agent ?? (await Agent.issue(pl));
    const refs = [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", o.resultsVersion ?? 3, protocol)];
    const session = o.session ?? ((await agent.open(protocol, refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string);
    day += 7;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), guests: 2 };
    const found = (await agent.tool(session, "search_hotels", query)).json.result.result;
    const results = await agent.surface(session, refs[1]!, found);
    expect(results.status, results.text).toBe(200);
    if (o.choose !== null) expect((await agent.relay(session, press(results.json.result, "choose", {}, o.choose ?? 0))).status).toBe(200);
    const hold = (await agent.tool(session, "hold_choice", { hotelId: found.hotels[o.hold ?? o.choose ?? 0].id })).json.result;
    expect(hold.ok, JSON.stringify(hold)).toBe(true);
    const confirmation = hold.result.confirmation as Json;
    return { agent, refs, session, query, found, hold: hold.result, confirmation, confirm: (data: Json = { ...found, confirmation }) => agent.surface(session, refs[1]!, data, "confirm") };
  }

  describe("a hotel reservation", () => {
    it("the review's misleading confirmation (p2 H1) is refused when issued: as the probe sent it, and with every prerequisite in place", async () => {
      // As the probe: hotel-results v1, no choice by the person, the agent's own name, nights, city and price.
      const probe = await held({ resultsVersion: 1, choose: null });
      const hotel = probe.found.hotels[0];
      const v1 = await probe.agent.surface(probe.session, probe.refs[1]!, { destination: "Reykjavik", nights: 1, hotels: probe.found.hotels, selection: { id: hotel.id, name: "Budget Inn (not the held hotel's name)", total: 1 } }, "confirm");
      expect(v1.status).toBe(422);
      // v1 has no reviewed confirmation contract, so it is refused before its prerequisites are examined.
      expect(v1.json.refusal).toEqual(NO_CONTRACT);
      // With the person's choice and the hold in place, the same story in the bound confirmation's terms.
      const t = await held();
      const misleading = { ...t.confirmation, name: "Budget Inn", nights: 1, destination: "Reykjavik", total: 1 };
      expect((await t.confirm({ ...t.found, confirmation: misleading })).json.refusal).toEqual(MISMATCH);
      // Control: the server's own snapshot is issued.
      expect((await t.confirm()).status).toBe(200);
    }, 60_000);

    it("every material field changed alone is refused when issued; so is a confirmation with a field added or removed", async () => {
      const t = await held();
      const c = t.confirmation;
      const changed: Json = { hotelId: t.found.hotels[1].id, name: "Budget Inn", area: "Elsewhere", destination: "Porto", checkIn: future(1), checkOut: future(2), nights: c.nights + 1, guests: c.guests + 1, perNight: c.perNight + 1, total: c.total - 1, currency: "EUR", ordinal: c.ordinal + 1 };
      // Every field the confirmation carries is exercised.
      expect(Object.keys(changed).sort()).toEqual(Object.keys(c).sort());
      for (const [k, v] of Object.entries(changed)) expect((await t.confirm({ ...t.found, confirmation: { ...c, [k]: v } })).json.refusal, k).toEqual(MISMATCH);
      const { total: _dropped, ...missing } = c;
      for (const data of [{ ...t.found, confirmation: { ...c, note: "extra" } }, { ...t.found, confirmation: missing }, t.found]) {
        const r = await t.confirm(data);
        expect(r.status).toBeGreaterThanOrEqual(400);
        expect(r.json.result).toBeUndefined();
      }
      // Control: the unchanged snapshot is issued and confirms.
      const s = await t.confirm();
      expect(s.status, s.text).toBe(200);
      expect((await t.agent.relay(t.session, press(s.json.result, "reserve"))).status).toBe(200);
    }, 60_000);

    it("the person chose one hotel and the agent held another (p2 H2): refused when issued, and the session does not complete", async () => {
      const t = await held({ choose: 1, hold: 0 });
      expect(t.confirmation.hotelId).toBe(t.found.hotels[0].id);
      expect((await t.confirm()).json.refusal).toEqual(REFUSED("selection"));
      expect((await t.agent.completeness(t.session)).json.result.completeness.status).not.toBe("completed");
      expect(await sessionCommitments(t.session)).toEqual([]);
    }, 60_000);

    it("a hold cannot stand in for the person's choice", async () => {
      const t = await held({ choose: null });
      expect((await t.confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
    }, 60_000);

    it("the legitimate journey, in 0.9.1 and 1.0: every material detail is shown as text, and the adapter books exactly what was confirmed", async () => {
      for (const protocol of ["0.9.1", "1.0"] as const) {
        const a = await Agent.issue(pl);
        day += 7;
        const j = await hotelJourney(a, pl, protocol, { hotel: 1, checkIn: future(day), checkOut: future(day + 3) });
        expect(j.s3.status, j.s3.text).toBe(200);
        const c = j.held.json.result.result.confirmation as Json;
        const text = visibleText(j.s3.json.result.messages);
        for (const token of [c.name, c.area, c.destination, c.checkIn, c.checkOut, `${c.nights} nights`, `${c.guests} guests`, `USD ${c.perNight}`, `USD ${c.total}`, `Reservation ${c.ordinal}`]) expect(shows(text, String(token)), `${protocol}: ${token}`).toBe(true);
        expect(j.reserve.status, j.reserve.text).toBe(200);
        const key = j.reserve.json.result.commitment.key as string;
        await until(() => row(key), (x) => x?.status === "succeeded");
        const booking = ((await inspect("hotel")).bookings as Json[]).find((b) => b.key === key);
        expect(booking).toMatchObject({ intent_id: j.held.json.result.result.intentId, hotel_id: c.hotelId, check_in: c.checkIn, check_out: c.checkOut, guests: c.guests, nights: c.nights, total: c.total, currency: c.currency });
        expect((await a.commitment(j.session, key)).json.result.result).toMatchObject({ hotelId: c.hotelId, checkIn: c.checkIn, checkOut: c.checkOut, guests: c.guests, nights: c.nights, total: c.total, currency: c.currency, status: "reserved" });
        expect((await a.completeness(j.session)).json.result.completeness.status).toBe("completed");
        // Replay of the confirmed message: no second commitment.
        expect((await a.relay(j.session, press(j.s3.json.result, "reserve"))).json.refusal).toMatchObject({ code: "duplicate", detail: { reason: "accepted-here", key } });
        expect(await sessionCommitments(j.session)).toHaveLength(1);
      }
    }, 90_000);

    it("another reservation at the same hotel and dates shows its ordinal; the first reservation's confirmation is not the second's", async () => {
      const a = await Agent.issue(pl);
      day += 7;
      const dates = { checkIn: future(day), checkOut: future(day + 2) };
      const first = await hotelJourney(a, pl, "0.9.1", { hotel: 0, ...dates });
      const k1 = first.reserve.json.result.commitment.key as string;
      await until(() => row(k1), (x) => x?.status === "succeeded");
      const second = await hotelJourney(a, pl, "0.9.1", { hotel: 0, ...dates, newReservation: true, session: first.session });
      const c2 = second.held.json.result.result.confirmation as Json;
      expect(c2.ordinal).toBe(2);
      expect(shows(visibleText(second.s3.json.result.messages), "Reservation 2")).toBe(true);
      // The first confirmation's data, with ordinal 1, no longer states the held intent.
      const c1 = first.held.json.result.result.confirmation as Json;
      expect(c1.ordinal).toBe(1);
      expect((await a.surface(first.session, first.refs[1]!, { ...first.found.json.result.result, confirmation: c1 }, "confirm")).json.refusal).toEqual(MISMATCH);
      const k2 = second.reserve.json.result.commitment.key as string;
      await until(() => row(k2), (x) => x?.status === "succeeded");
      const bookings = ((await inspect("hotel")).bookings as Json[]).filter((b) => b.key === k1 || b.key === k2);
      expect(new Set(bookings.map((b) => b.intent_id)).size).toBe(2);
    }, 90_000);

    it("a new hold after the confirmation was issued (p2 H4) refuses it when pressed; a new search without a new hold books what was shown", async () => {
      const t = await held();
      const s = await t.confirm();
      expect(s.status).toBe(200);
      const other = (await t.agent.tool(t.session, "search_hotels", { destination: "Lisbon", checkIn: future(day + 20), checkOut: future(day + 21), guests: 4 })).json.result.result;
      expect((await t.agent.tool(t.session, "hold_choice", { hotelId: other.hotels[0].id })).json.result.ok).toBe(true);
      expect((await t.agent.relay(t.session, press(s.json.result, "reserve"))).json.refusal).toEqual(REFUSED("prerequisites"));

      const u = await held();
      const shown = await u.confirm();
      await u.agent.tool(u.session, "search_hotels", { destination: "Lisbon", checkIn: future(day + 30), checkOut: future(day + 31), guests: 8 });
      const r = await u.agent.relay(u.session, press(shown.json.result, "reserve"));
      expect(r.status, r.text).toBe(200);
      const key = r.json.result.commitment.key as string;
      await until(() => row(key), (x) => x?.status === "succeeded");
      expect(((await inspect("hotel")).bookings as Json[]).find((b) => b.key === key)).toMatchObject({ check_in: u.confirmation.checkIn, check_out: u.confirmation.checkOut, guests: u.confirmation.guests, total: u.confirmation.total });
    }, 60_000);

    it("a confirmation is this session's and this credential's: another session or credential cannot press it", async () => {
      const t = await held();
      const s = (await t.confirm()).json.result;
      const reserve = press(s, "reserve");
      // Another credential, into the confirming session.
      const b = await Agent.issue(pl);
      expect((await b.relay(t.session, reserve)).json.refusal).toEqual({ code: "unknown", fields: [{ field: "session", code: "unknown" }] });
      // The same credential, into another session of its own.
      const other = await held({ agent: t.agent });
      expect((await t.agent.relay(other.session, reserve)).json.refusal).toMatchObject({ code: "stale" });
      expect(await sessionCommitments(t.session)).toEqual([]);
      expect(await sessionCommitments(other.session)).toEqual([]);
    }, 60_000);

    it("a definition that binds the hotel in its action but does not show the total cannot confirm; nor can the historical v1", async () => {
      // Neither has a reviewed confirmation contract: each is refused when issued, whatever its data. (Before the
      // contract, v5 was refused by the token check alone, and v1 because its data could not state the snapshot.)
      const t = await held({ resultsVersion: 5 });
      expect((await t.confirm()).json.refusal).toEqual(NO_CONTRACT);
      const v1 = await held({ resultsVersion: 1 });
      const r = await v1.agent.surface(v1.session, v1.refs[1]!, { ...v1.found, selection: { id: v1.confirmation.hotelId, name: v1.confirmation.name, total: v1.confirmation.total } }, "confirm");
      expect(r.status).toBe(422);
      expect(r.json.refusal).toEqual(NO_CONTRACT);
      expect(await sessionCommitments(t.session)).toEqual([]);
      expect(await sessionCommitments(v1.session)).toEqual([]);
    }, 60_000);
  });

  /** An estimate session, step by step, so that any prerequisite can be left out or changed. */
  async function estimate(o: { protocol?: Protocol; id?: string; continue?: boolean; review?: Json | null; check?: Json | null; getAfter?: string; conversionVersion?: number } = {}) {
    const protocol = o.protocol ?? "0.9.1";
    const id = o.id ?? "E-1042";
    const agent = await Agent.issue(pl);
    const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.composition === "conversion-review" ? (o.conversionVersion ?? r.version) : r.version, protocol));
    const session = (await agent.open(protocol, refs, { id: "convert-estimate", version: 1 })).json.result.sessionId as string;
    const list = (await agent.tool(session, "list_estimates")).json.result.result.estimates;
    const s1 = (await agent.surface(session, refs[0]!, { estimates: list })).json.result;
    const n = (s1.actions as Json[]).filter((x) => x.name === "choose").length;
    const k = [...Array(n).keys()].find((i) => press(s1, "choose", {}, i).action.context.estimateId === id)!;
    expect((await agent.relay(session, press(s1, "choose", {}, k))).status).toBe(200);
    const e = (await agent.tool(session, "get_estimate", { estimateId: id })).json.result.result;
    const s2 = (await agent.surface(session, refs[0]!, { estimates: list, selection: e }, "detail")).json.result;
    if (o.continue !== false) expect((await agent.relay(session, press(s2, "continue"))).status).toBe(200);
    if (o.getAfter) await agent.tool(session, "get_estimate", { estimateId: o.getAfter });
    const s3 = (await agent.surface(session, refs[1]!, { estimate: { id: e.id, title: e.title, client: e.client, total: e.total } })).json.result;
    const reviewed = o.review === undefined ? { projectName: "Quay Studio build", owner: "Avery Lindqvist", startDate: future(40) } : o.review;
    if (reviewed) expect((await agent.relay(session, press(s3, "review", reviewed))).status).toBe(200);
    const checked = o.check === undefined ? reviewed : o.check;
    if (checked) expect((await agent.tool(session, "check_project", checked)).json.result.result.valid).toBe(true);
    const project = checked ?? reviewed ?? { projectName: "Unchecked", owner: "Nobody", startDate: future(40) };
    const data = { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: project.projectName, owner: project.owner, startDate: project.startDate } };
    return { agent, refs, session, e, s3, data, confirm: (d: Json = data) => agent.surface(session, refs[2]!, d) };
  }

  describe("an estimate's conversion", () => {
    it("the review's misleading conversion (p2 E1), with no person action and an unchecked project, is refused when issued", async () => {
      const agent = await Agent.issue(pl);
      const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.version, "0.9.1"));
      const session = (await agent.open("0.9.1", refs, { id: "convert-estimate", version: 1 })).json.result.sessionId as string;
      const e = (await agent.tool(session, "get_estimate", { estimateId: "E-1042" })).json.result.result;
      expect((await agent.tool(session, "check_project", { projectName: "A name nobody will see", owner: "Someone", startDate: future(40) })).json.result.result.valid).toBe(true);
      const shown = { estimate: { id: e.id, title: "A different job entirely", client: "Another Client Ltd", total: "$1.00" }, project: { name: "Unchecked Name", owner: "Unchecked Owner", startDate: "1999-01-01" } };
      expect((await agent.surface(session, refs[2]!, shown)).json.refusal).toEqual(REFUSED("prerequisites"));
    }, 60_000);

    it("every material field changed alone is refused when issued: the estimate's id, title, client and total, the project's name, owner and start", async () => {
      const t = await estimate();
      const changes: Array<[string, Json]> = [
        ["estimate.id", { ...t.data, estimate: { ...t.data.estimate, id: "E-1043" } }],
        ["estimate.title", { ...t.data, estimate: { ...t.data.estimate, title: "A different job entirely" } }],
        ["estimate.client", { ...t.data, estimate: { ...t.data.estimate, client: "Another Client Ltd" } }],
        ["estimate.total", { ...t.data, estimate: { ...t.data.estimate, total: "€1" } }],
        ["project.name", { ...t.data, project: { ...t.data.project, name: "Another name" } }],
        ["project.owner", { ...t.data, project: { ...t.data.project, owner: "Someone Else" } }],
        ["project.startDate", { ...t.data, project: { ...t.data.project, startDate: future(41) } }],
      ];
      for (const [field, data] of changes) expect((await t.confirm(data)).json.refusal, field).toEqual(MISMATCH);
      // Control: the server's own snapshot is issued.
      expect((await t.confirm()).status).toBe(200);
    }, 60_000);

    it("a project that was not the one reviewed, or not checked, or changed after its check, is refused", async () => {
      const project = { projectName: "Quay Studio build", owner: "Avery Lindqvist", startDate: future(40) };
      // Reviewed one project, checked another.
      const other = await estimate({ review: project, check: { ...project, projectName: "Quay Studio extension" } });
      expect((await other.confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
      // Reviewed, never checked.
      const unchecked = await estimate({ review: project, check: null });
      expect((await unchecked.confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
      // Checked, then reviewed again with another owner: the check is not of what was last reviewed.
      const changed = await estimate();
      const again = (await changed.agent.surface(changed.session, changed.refs[1]!, { estimate: changed.data.estimate })).json.result;
      expect((await changed.agent.relay(changed.session, press(again, "review", { ...project, owner: "Someone Else" }))).status).toBe(200);
      expect((await changed.confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
    }, 60_000);

    it("missing person actions are refused: no continuation, no review", async () => {
      expect((await (await estimate({ continue: false })).confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
      const project = { projectName: "Quay Studio build", owner: "Avery Lindqvist", startDate: future(40) };
      expect((await (await estimate({ review: null, check: project })).confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
    }, 60_000);

    it("another estimate read after the continuation is not the one continued; a confirmation issued before the check (p2 E2) is refused", async () => {
      expect((await (await estimate({ getAfter: "E-1043" })).confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
      const t = await estimate({ check: null });
      expect((await t.confirm()).json.refusal).toEqual(REFUSED("prerequisites"));
    }, 60_000);

    it("a check after the confirmation was issued refuses it when pressed", async () => {
      const t = await estimate();
      const s = await t.confirm();
      expect(s.status).toBe(200);
      const project = { projectName: t.data.project.name, owner: t.data.project.owner, startDate: t.data.project.startDate };
      expect((await t.agent.tool(t.session, "check_project", project)).json.result.result.valid).toBe(true);
      expect((await t.agent.relay(t.session, press(s.json.result, "convert"))).json.refusal).toEqual(REFUSED("prerequisites"));
      expect(await sessionCommitments(t.session)).toEqual([]);
    }, 60_000);

    it("the historical conversion-review v1 cannot confirm: it does not show the estimate's total", async () => {
      // Every prerequisite in place and the data exactly the snapshot's: v1 has no reviewed confirmation contract.
      const t = await estimate({ conversionVersion: 1 });
      expect((await t.confirm()).json.refusal).toEqual(NO_CONTRACT);
    }, 60_000);

    // Last: these convert the two Approved estimates, so nothing after them can confirm one.
    it("the legitimate journey, in 0.9.1 and 1.0: every material detail is shown, and the adapter converts with exactly the checked project", async () => {
      for (const [protocol, estimateId] of [["0.9.1", "E-1042"], ["1.0", "E-1043"]] as const) {
        const a = await Agent.issue(pl);
        const j = await estimateJourney(a, pl, protocol, { estimateId, projectName: `Checked project ${protocol}` });
        expect(j.s4.status, j.s4.text).toBe(200);
        const e = j.got.json.result.result;
        const text = visibleText(j.s4.json.result.messages);
        for (const token of [e.id, e.title, e.client, e.total, j.project.projectName, j.project.owner, j.project.startDate]) expect(shows(text, String(token)), `${protocol}: ${token}`).toBe(true);
        expect(j.convert.status, j.convert.text).toBe(200);
        const key = j.convert.json.result.commitment.key as string;
        await until(() => row(key), (x) => x?.status === "succeeded");
        const converted = ((await inspect("estimate")).estimates as Json[]).find((x) => x.estimate_id === estimateId);
        expect(converted).toMatchObject({ status: "Converted", converted_key: key, project_name: j.project.projectName, project_owner: j.project.owner, project_start: j.project.startDate });
        expect((await a.commitment(j.session, key)).json.result.result).toMatchObject({ estimateId, projectName: j.project.projectName, owner: j.project.owner, startDate: j.project.startDate });
        expect((await a.completeness(j.session)).json.result.completeness.status).toBe("completed");
        expect((await a.relay(j.session, press(j.s4.json.result, "convert"))).json.refusal).toMatchObject({ code: "duplicate", detail: { reason: "accepted-here", key } });
        expect(await sessionCommitments(j.session)).toHaveLength(1);
      }
    }, 90_000);
  });
});

describe("B2 in the object's storage", () => {
  let real: Engine;
  beforeAll(async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    real = await realEngine();
  });
  const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
  const surfaceRow = (s: Project, id: string) => s.sqlite.prepare(`SELECT confirmation_json, confirmation_sha256 FROM surfaces WHERE surface_id = ?`).get(id) as Json;
  const commitmentRow = (s: Project, key: string) => s.sqlite.prepare(`SELECT surface_id, payload_json, confirmation_sha256 FROM commitments WHERE key = ?`).get(key) as Json;
  const dropTriggers = (s: Project, table: string) => {
    for (const t of s.sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = ?`).all(table) as Json[]) s.sqlite.exec(`DROP TRIGGER ${t.name}`);
  };
  const completeness = async (s: Project, agent: () => any, session: string) => ((await s.call(agent(), "completeness-read", undefined, { params: { session } })).result as Json).completeness as Json;

  it("the confirmation's canonical form names the scheme, the task, the reviewed contract, the operation, its records, parameters, data and the surface; its digest is on the surface and the commitment", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const stored = surfaceRow(s, j.surface.surfaceId);
    expect(stored.confirmation_sha256).toBe(sha256(stored.confirmation_json));
    const canonical = JSON.parse(stored.confirmation_json);
    expect(Object.keys(canonical)).toEqual(["contract", "data", "operation", "parameters", "records", "scheme", "surface", "task"]);
    expect(canonical.contract).toMatchObject({ id: "reserve-hotel/1:hotel-results/3", definitionSha256: s.refs["hotel-results"].definitionSha256, state: "confirm" });
    expect(canonical).toMatchObject({ scheme: "composer.confirmation/2", task: { id: "reserve-hotel", version: 1 }, operation: { kind: "hotel.reserve", action: "reserve", entity: { intentId: j.held.intentId } }, data: { confirmation: j.held.confirmation } });
    expect(canonical.surface).toEqual({ surfaceId: j.surface.surfaceId, composition: "hotel-results", version: 3, definitionSha256: s.refs["hotel-results"].definitionSha256, state: "confirm" });
    expect(canonical.parameters).toEqual({ intentId: j.held.intentId, hotelId: j.held.confirmation.hotelId, checkIn: j.held.confirmation.checkIn, checkOut: j.held.confirmation.checkOut, guests: 2, nights: j.held.confirmation.nights, total: j.held.confirmation.total, currency: "USD" });
    expect(Object.keys(canonical.records).sort()).toEqual(["choice", "hold", "intent", "ordinal", "search"]);
    // A surface that is not a confirmation carries none.
    const others = s.sqlite.prepare(`SELECT confirmation_json FROM surfaces WHERE surface_id <> ?`).all(j.surface.surfaceId) as Json[];
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((r) => r.confirmation_json === null)).toBe(true);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
    const c = commitmentRow(s, (r.result as Json).commitment.key);
    expect(c.confirmation_sha256).toBe(stored.confirmation_sha256);
    expect(JSON.parse(c.payload_json)).toEqual(canonical.parameters);
  });

  it("the stored confirmation and both digests cannot be changed", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    expect(() => s.sqlite.prepare(`UPDATE surfaces SET confirmation_json = '{}' WHERE surface_id = ?`).run(j.surface.surfaceId)).toThrow(/replaced once/);
    expect(() => s.sqlite.prepare(`UPDATE surfaces SET confirmation_sha256 = ? WHERE surface_id = ?`).run("0".repeat(64), j.surface.surfaceId)).toThrow(/replaced once/);
    expect(() => s.sqlite.prepare(`UPDATE commitments SET confirmation_sha256 = ? WHERE key = ?`).run("0".repeat(64), key)).toThrow(/only moves forward/);
    expect(() => s.sqlite.prepare(`UPDATE commitments SET payload_json = '{}' WHERE key = ?`).run(key)).toThrow(/only moves forward/);
  });

  it("defence in depth: at acceptance the snapshot is derived again and must equal the stored one, whatever was stored", async () => {
    for (const corrupt of ["the canonical form and its digest, consistently", "the digest alone"] as const) {
      const s = await project(real);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      dropTriggers(s, "surfaces");
      const stored = surfaceRow(s, j.surface.surfaceId);
      if (corrupt === "the digest alone") s.sqlite.prepare(`UPDATE surfaces SET confirmation_sha256 = ? WHERE surface_id = ?`).run("0".repeat(64), j.surface.surfaceId);
      else {
        const other = JSON.parse(stored.confirmation_json);
        other.parameters.total = 1;
        const text = JSON.stringify(other);
        s.sqlite.prepare(`UPDATE surfaces SET confirmation_json = ?, confirmation_sha256 = ? WHERE surface_id = ?`).run(text, sha256(text), j.surface.surfaceId);
      }
      const r = await submit(s, cred.principal, j.session, j.reserve);
      expect(r.refusal, corrupt).toEqual(CONFIRMATION());
      expect(s.commitments()).toEqual([]);
    }
  });

  it("an adapter's success with any parameter other than the confirmed one is not this commitment's success", async () => {
    for (const field of ["hotelId", "checkIn", "checkOut", "guests", "nights", "total", "currency"] as const) {
      const s = await project(real);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
      // The adapter answers its own success with one parameter changed, as if it had applied another booking.
      const ns = s.adapters as any;
      const get = ns.get.bind(ns);
      ns.get = (id: unknown) => {
        const stub = get(id);
        return {
          fetch: async (u: string, init?: RequestInit) => {
            const res: Response = await stub.fetch(u, init);
            if (JSON.parse(String(init?.body)).op !== "invoke") return res;
            const body = (await res.json()) as Json;
            if (body.state === "succeeded") body.result[field] = typeof body.result[field] === "number" ? body.result[field] + 1 : `${body.result[field]}x`;
            return new Response(JSON.stringify(body), { status: res.status, headers: { "content-type": "application/json" } });
          },
        };
      };
      await s.core.alarm();
      const c = s.commitments().find((x) => x.key === key);
      expect(c?.status, field).not.toBe("succeeded");
      expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM tool_records WHERE commitment_key = ? AND ok = 1`).get(key), field).toEqual({ n: 0 });
      expect((await completeness(s, cred.principal, j.session)).status, field).not.toBe("completed");
    }
  });

  it("completeness counts a success only when what was executed is what was confirmed", async () => {
    for (const corrupt of ["none", "the commitment's digest", "the adapter's recorded answer"] as const) {
      const s = await project(real);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
      await s.core.alarm();
      expect(s.commitments().find((c) => c.key === key)?.status).toBe("succeeded");
      if (corrupt === "the commitment's digest") {
        dropTriggers(s, "commitments");
        s.sqlite.prepare(`UPDATE commitments SET confirmation_sha256 = ? WHERE key = ?`).run("0".repeat(64), key);
      } else if (corrupt === "the adapter's recorded answer") {
        dropTriggers(s, "tool_records");
        const t = s.sqlite.prepare(`SELECT id, output_json FROM tool_records WHERE commitment_key = ? AND ok = 1`).get(key) as Json;
        s.sqlite.prepare(`UPDATE tool_records SET output_json = ? WHERE id = ?`).run(JSON.stringify({ ...JSON.parse(t.output_json), total: 1 }), t.id);
      }
      const c = await completeness(s, cred.principal, j.session);
      if (corrupt === "none") expect(c.status, corrupt).toBe("completed");
      else {
        expect(c.status, corrupt).not.toBe("completed");
        expect((c.requirements as Json[]).flatMap((q) => q.rejected).some((x: Json) => x.why === "what it executed does not match what was confirmed"), corrupt).toBe(true);
      }
    }
  });
});
