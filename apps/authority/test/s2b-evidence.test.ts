/**
 * S2b: what is kept, logged and returned (decision 182), and what counts as evidence of completion (decision 186), in
 * the local Worker runtime.
 *
 * Canaries go into every client-controlled position a request has: typed values, a tool's free text, a message's
 * version, surface id, timestamp, extra action fields, extra context keys and payload values, and unknown body fields.
 * Each refusal path they test is reached (asserted by its code). None appears in any refusal or acceptance, in any log
 * line, or anywhere in the bytes persisted for the project, its adapters or the directory.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { persistedBytes } from "./harness";
import { Agent, ESTIMATE_REFS, estimateJourney, execWorld, future, HOTEL_REFS, hotelJourney, pilot, press, refOf, until, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;
const CANARY = "CANARY-S2B-PRIV-9d2";
const CANARY_KEY = "CANARYKEY_S2B";
/** B2: a value that is allowlisted material, kept and executed by design; never in a log or another answer. */
const MATERIAL = "Material Marker 7f3 fit-out";

describe("privacy: no client value, field name, issued literal, reason or tool free text is kept, logged or returned", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS], ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("canaries in every client-controlled position reach their paths and leave no trace", async () => {
    const a = await Agent.issue(pl);
    const answers: Array<{ text: string; echo?: boolean }> = [];
    const keep = async <T extends { text: string }>(r: Promise<T> | T, echo = false) => {
      const v = await r;
      answers.push({ text: v.text, echo });
      return v;
    };
    // An unknown body field, named and valued with the canary: counted, never named.
    const unknown = await keep(a.call("POST", "sessions", { protocolVersion: "0.9.1", references: [refOf(pl, "hotel-search", 2, "0.9.1")], [CANARY_KEY]: CANARY }));
    expect(unknown.json.refusal).toEqual({ code: "invalid-request", unknownFields: 1 });

    const j = await hotelJourney(a, pl, "0.9.1", { hotel: 0, checkIn: future(80), checkOut: future(82) });
    const session = j.session;
    // The confirmation waits for its outcome before the screen can be replaced.
    await until(() => a.commitment(session, j.reserve.json.result.commitment.key), (r) => r.json.result.status === "succeeded");
    const search = (await a.surface(session, j.refs[0]!)).json.result;
    // Typed values, accepted: never kept or returned.
    expect((await keep(a.relay(session, press(search, "search", { destination: `${CANARY} Lisbon`, checkIn: future(80), checkOut: future(82), guests: "2" })))).json.result.inputs).toEqual(["destination", "checkIn", "checkOut", "guests"]);
    // A typed value over its declared limit: the declared name and limit only.
    expect((await keep(a.relay(session, press(search, "search", { destination: `${CANARY}${"x".repeat(80)}`, checkIn: future(80), checkOut: future(82), guests: "2" })))).json.refusal).toEqual({ code: "invalid-input", detail: { inputs: [{ input: "destination", code: "too-long", maxLength: 80 }] } });
    const s4 = (await a.surface(session, j.refs[0]!)).json.result;
    // A tool's free text.
    expect((await keep(a.tool(session, "search_hotels", { destination: CANARY, checkIn: future(80), checkOut: future(82), guests: 2 }))).json.result).toEqual({ tool: "search_hotels", ok: false, code: "unknown-destination" });
    const base = press(s4, "search", { destination: "Porto", checkIn: future(80), checkOut: future(82), guests: "1" });
    // The message's own fields.
    expect((await keep(a.relay(session, { ...base, version: CANARY }))).json.refusal).toEqual({ code: "wrong-version", detail: { reason: "unsupported-version" } });
    expect((await keep(a.relay(session, { ...base, action: { ...base.action, [CANARY_KEY]: CANARY } }))).json.refusal).toEqual({ code: "malformed", detail: { reason: "unexpected-fields", count: 1 } });
    expect((await keep(a.relay(session, { ...base, action: { ...base.action, surfaceId: CANARY } }))).json.refusal).toEqual({ code: "stale", detail: { reason: "surface" } });
    expect((await keep(a.relay(session, { ...base, action: { ...base.action, timestamp: CANARY } }))).status).toBe(200);
    expect((await keep(a.relay(session, { ...base, action: { ...base.action, context: { ...base.action.context, [CANARY_KEY]: CANARY } } }))).json.refusal).toEqual({ code: "payload-mismatch", detail: { reason: "unexpected-keys" } });
    expect((await keep(a.relay(session, CANARY))).json.refusal).toEqual({ code: "malformed", detail: { reason: "not-object" } });
    // An issued literal tampered with: the issued value is not disclosed either.
    const results = (await keep(a.surface(session, j.refs[1]!, { ...j.found.json.result.result, hotels: j.found.json.result.result.hotels.map((h: Json) => ({ ...h, name: `${CANARY} ${h.name}`.slice(0, 60) })) }), true)).json.result;
    const choose = press(results, "choose", {}, 0);
    expect((await keep(a.relay(session, { ...choose, action: { ...choose.action, context: { hotelId: CANARY } } }))).json.refusal).toEqual({ code: "payload-mismatch", detail: { reason: "payload-value" } });
    // The estimate task. Since B2 the checked project's name, owner and start date are the conversion's allowlisted
    // material: validated, kept with the review and the check, shown on the confirmation, executed by the adapter and
    // returned to the session that confirmed them. They carry their own marker, checked below; the private canary goes
    // in the task's positions that are not material.
    const b = await Agent.issue(pl);
    const e = await estimateJourney(b, pl, "0.9.1", { estimateId: "E-1042", projectName: MATERIAL });
    expect(e.checked.json.result.result).toEqual({ valid: true, issues: [], checked: { projectName: MATERIAL, owner: "Avery Lindqvist", startDate: expect.any(String) } });
    await until(() => b.commitment(e.session, e.convert.json.result.commitment.key), (r) => r.json.result.status === "succeeded");
    const done = await b.commitment(e.session, e.convert.json.result.commitment.key);
    expect(done.json.result.result).toMatchObject({ estimateId: "E-1042", projectName: MATERIAL });
    // A tool's free text over its declared limit, and a review's typed value over its limit: names and limits only.
    const over = await keep(b.tool(e.session, "check_project", { projectName: `${CANARY}${"x".repeat(80)}`, owner: "Avery Lindqvist", startDate: future(40) }));
    expect(over.status).toBe(400);
    answers.push({ text: (await b.completeness(e.session)).text });
    // The material marker reaches only the session that confirmed it, and nothing that is not material.
    expect(w.a.logs.filter((l) => l.includes(MATERIAL))).toEqual([]);
    for (const r of answers) expect(r.text).not.toContain(MATERIAL);

    for (const r of answers.filter((x) => !x.echo)) {
      expect(r.text).not.toContain(CANARY);
      expect(r.text).not.toContain(CANARY_KEY);
    }
    expect(w.a.logs.filter((l) => l.includes("CANARY"))).toEqual([]);
    // The project's object, the adapters and the directory, as persisted.
    const files = persistedBytes(w.dir).filter((f) => !f.file.endsWith(".mjs"));
    const leaked = files.filter((f) => f.bytes.includes(CANARY) || f.bytes.includes(CANARY_KEY));
    expect(leaked.map((f) => f.file)).toEqual([]);
    // Positive controls: the scan reads the object's own records (the session id, the commitment key, the operation's
    // kind) and the adapters' (the reservation's key), so an absence above is an absence there.
    for (const known of [session, j.reserve.json.result.commitment.key, "hotel.reserve", "estimate.convert"]) expect(files.some((f) => f.bytes.includes(known)), known).toBe(true);
    // The material marker is persisted, as material: with the project's records and the adapter's converted estimate.
    expect(files.filter((f) => f.bytes.includes(MATERIAL)).length).toBeGreaterThan(0);
  }, 60_000);
});

describe("completeness: only this session's issued surfaces, accepted actions, adapter results and owned commitments count", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS], ["1.0"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("refusals, a stale surface's action and a duplicate are not evidence; another session's commitment never appears", async () => {
    const a = await Agent.issue(pl);
    const j = await hotelJourney(a, pl, "1.0", { hotel: 1, checkIn: future(90), checkOut: future(92) });
    await until(() => a.commitment(j.session, j.reserve.json.result.commitment.key), (r) => r.json.result.status === "succeeded");
    // A duplicate press and a stale one, after completion.
    await a.relay(j.session, press(j.s3.json.result, "reserve"));
    await a.relay(j.session, press(j.s2.json.result, "choose", {}, 0));
    // Another session of another credential, for another booking.
    const b = await Agent.issue(pl);
    const k = await hotelJourney(b, pl, "1.0", { hotel: 2, checkIn: future(95), checkOut: future(97) });
    await until(() => b.commitment(k.session, k.reserve.json.result.commitment.key), (r) => r.json.result.status === "succeeded");
    const c = (await a.completeness(j.session)).json.result.completeness;
    expect(c.status).toBe("completed");
    const confirmed = c.requirements.find((q: Json) => q.id === "confirmed");
    expect(confirmed.rejected.map((x: Json) => x.why)).toEqual(["refused by the host (duplicate)"]);
    const chosen = c.requirements.find((q: Json) => q.id === "chosen");
    expect(chosen.met).toBe(true);
    expect(JSON.stringify(c)).not.toContain(k.reserve.json.result.commitment.key);
    expect(c.notes).toEqual([]);
  }, 60_000);

  it("a conversion of an estimate other than the one reviewed is refused, and the run is not complete", async () => {
    const a = await Agent.issue(pl);
    const j = await estimateJourney(a, pl, "1.0", { estimateId: "E-1042", stopBeforeConvert: true });
    // The agent looks up another approved estimate afterwards, checks the project again, and shows a fresh
    // confirmation that still names E-1042: every prerequisite holds but the one that ties the conversion to the
    // estimate last reviewed (E-1043).
    await a.tool(j.session, "get_estimate", { estimateId: "E-1043" });
    const project = { projectName: "Harbor Clinic fit-out 2028", owner: "Avery Lindqvist", startDate: future(45) };
    expect((await a.tool(j.session, "check_project", project)).json.result.result.valid).toBe(true);
    const e = j.got.json.result.result;
    // B2: the confirmation is now bound when it is issued, so it is refused there, before anything can be pressed.
    const fresh = await a.surface(j.session, j.refs[2]!, { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: project.projectName, owner: project.owner, startDate: project.startDate } });
    expect(fresh.json.refusal).toEqual({ code: "ineligible", detail: { reason: "prerequisites" } });
    const c = (await a.completeness(j.session)).json.result.completeness;
    expect(c.status).toBe("in-progress");
    expect(c.requirements.find((q: Json) => q.id === "created").met).toBe(false);
  }, 60_000);

  it("completion stays historical evidence after a later withdrawal", async () => {
    const a = await Agent.issue(pl);
    const j = await estimateJourney(a, pl, "1.0", { estimateId: "E-1043" });
    await until(() => a.commitment(j.session, j.convert.json.result.commitment.key), (r) => r.json.result.status === "succeeded");
    expect((await a.completeness(j.session)).json.result.completeness.status).toBe("completed");
    const ref = refOf(pl, "conversion-review", 2, "1.0");
    expect((await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/conversion-review/2/withdrawals"), { definitionSha256: ref.definitionSha256, reasonCode: "superseded" })).status).toBe(200);
    expect((await a.completeness(j.session)).json.result.completeness).toMatchObject({ status: "completed", entity: { value: "E-1043" } });
  }, 60_000);
});
