/**
 * S2b: sessions and surfaces (decision 180), scope and ownership (decision 183), private inputs (O7, decision 177), the
 * version and catalog routes, the barrier during a real pending transition, and AG-UI delivery (decision 186), in the
 * local Worker runtime. Nothing revives a surface or session once its authority has ended: not a restoration, a
 * republication, a reapproval or another credential.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abandonTransition, beginTransition } from "../src/toolchain";
import { privateInInstance } from "../src/execution";
import { boundsOf } from "./harness";
import { Agent, approveStored, execWorld, HOTEL_REFS, hotelJourney, hotelSearchV2, pilot, press, refOf, upload, type Pilot } from "./s2b";
import { credential, publish } from "./s1c";
import { approvePackaged, type World } from "./world";

type Json = Record<string, any>;

describe("surfaces and sessions end for good", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, HOTEL_REFS, ["0.9.1", "1.0"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("a replaced surface accepts nothing; the current one does", async () => {
    const a = await Agent.issue(pl);
    const open = await a.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1")]);
    const session = open.json.result.sessionId;
    const s1 = (await a.surface(session, refOf(pl, "hotel-search", 2, "0.9.1"))).json.result;
    const s2 = (await a.surface(session, refOf(pl, "hotel-search", 2, "0.9.1"))).json.result;
    const typed = { destination: "Porto", checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" };
    expect((await a.relay(session, press(s1, "search", typed))).json.refusal).toEqual({ code: "stale", detail: { reason: "surface" } });
    expect((await a.relay(session, press(s2, "search", typed))).json.result).toEqual({ accepted: true, action: "search", consequential: false, inputs: ["destination", "checkIn", "checkOut", "guests"] });
    // A surface is issued in the session's A2UI version only: a message in the other line is refused.
    const other = press(s2, "search", typed);
    expect((await a.relay(session, { ...other, version: "1.0" })).json.refusal).toEqual({ code: "wrong-version", detail: { reason: "other-line" } });
  });

  it("an ended session accepts nothing more and cannot be revived; its records stay readable", async () => {
    const a = await Agent.issue(pl);
    const j = await hotelJourney(a, pl, "0.9.1", { hotel: 1, checkIn: "2031-03-01", checkOut: "2031-03-03" });
    const end = await a.call("DELETE", `sessions/${j.session}`);
    expect(end.json.result).toEqual({ sessionId: j.session, ended: true, changed: true });
    expect((await a.call("DELETE", `sessions/${j.session}`)).json.result.changed).toBe(false);
    expect((await a.surface(j.session, j.refs[0]!)).json.refusal).toEqual({ code: "expired", detail: { reason: "ended" } });
    expect((await a.relay(j.session, press(j.s3.json.result, "back"))).json.refusal).toEqual({ code: "expired", detail: { reason: "ended" } });
    expect((await a.tool(j.session, "search_hotels", { destination: "Porto", checkIn: "2031-03-01", checkOut: "2031-03-02", guests: 1 })).json.refusal).toEqual({ code: "expired", detail: { reason: "ended" } });
    expect((await a.commitment(j.session, j.reserve.json.result.commitment.key)).status).toBe(200);
    expect((await a.completeness(j.session)).status).toBe(200);
  }, 30_000);

  it("a withdrawal ends the surface; a restoration (a new approval) and a republication never revive it or its session", async () => {
    const a = await Agent.issue(pl);
    // Its own definition (hotel-results v2, packaged), so that no other test depends on what this one withdraws.
    const approved = await approvePackaged(w, pl.t, pl.p, pl.owner, "hotel-results", 2, "1.0");
    const first = await publish(w, pl.t, pl.p, pl.owner, { composition: "hotel-results", version: 2, definitionSha256: approved.sha, protocolVersion: "1.0", approvalId: approved.approval.json.result.approvalId, approvalGeneration: approved.approval.json.result.generation }, pl.audienceId);
    expect(first.status, first.text).toBe(200);
    const ref = { composition: "hotel-results", version: 2, definitionSha256: approved.sha };
    const open = await a.open("1.0", [ref]);
    const session = open.json.result.sessionId;
    const s = (await a.surface(session, ref, { destination: "Lisbon", nights: 2, hotels: [{ id: "h-101", name: "Casa do Rio", area: "Alfama", price: 142, rating: "8.9 / 10" }, { id: "h-102", name: "Hotel Miradouro", area: "Graça", price: 188, rating: "9.2 / 10" }] })).json.result;
    const wd = await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/hotel-results/2/withdrawals"), { definitionSha256: ref.definitionSha256, reasonCode: "safety" });
    expect(wd.status, wd.text).toBe(200);
    expect((await a.relay(session, press(s, "choose", {}, 0))).json.refusal).toEqual({ code: "withdrawn", detail: { reason: "withdrawn" } });
    // Restore at 1.0 (a new approval at a new generation) and publish again.
    const v = await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/hotel-results/2/validations"), { definitionSha256: ref.definitionSha256, protocolVersion: "1.0" });
    const restored = await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/hotel-results/2/restorations"), { definitionSha256: ref.definitionSha256, protocolVersion: "1.0", validationId: v.json.result.validationId, withdrawalIds: [wd.json.result.withdrawalId] });
    expect(restored.status, restored.text).toBe(200);
    const republished = await publish(w, pl.t, pl.p, pl.owner, { ...ref, protocolVersion: "1.0", approvalId: restored.json.result.approvalId, approvalGeneration: restored.json.result.generation }, pl.audienceId);
    expect(republished.status, republished.text).toBe(200);
    // The old surface was shown before the withdrawal; the old session is bound to the ended publication.
    expect((await a.relay(session, press(s, "choose", {}, 0))).json.refusal).toEqual({ code: "withdrawn", detail: { reason: "shown-before-withdrawal" } });
    expect((await a.surface(session, ref, {})).json.refusal).toEqual({ code: "not-published" });
    // A new session, under the new publication, works.
    const fresh = await a.open("1.0", [ref]);
    expect(fresh.status, fresh.text).toBe(200);
  }, 30_000);

  it("a publication's revocation ends the surface; publishing the same approval again does not revive it", async () => {
    const a = await Agent.issue(pl);
    const ref = refOf(pl, "hotel-search", 2, "1.0");
    const pub = pl.refs.get("hotel-search@2/1.0")!;
    const open = await a.open("1.0", [ref]);
    const session = open.json.result.sessionId;
    const s = (await a.surface(session, ref)).json.result;
    const typed = { destination: "Porto", checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" };
    expect((await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `publications/${pub.publicationId}`))).status).toBe(200);
    expect((await a.relay(session, press(s, "search", typed))).json.refusal).toEqual({ code: "not-published" });
    const again = await publish(w, pl.t, pl.p, pl.owner, { ...ref, protocolVersion: "1.0", approvalId: pub.approvalId, approvalGeneration: (await w.call(pl.owner, "GET", pl.t.path(pl.p, "publications"))).json.result.publications.find((x: Json) => x.publicationId === pub.publicationId).approvalGeneration }, pl.audienceId);
    expect(again.status, again.text).toBe(200);
    expect((await a.relay(session, press(s, "search", typed))).json.refusal).toEqual({ code: "not-published" });
    expect((await a.surface(session, ref)).json.refusal).toEqual({ code: "not-published" });
    pl.refs.set("hotel-search@2/1.0", { ...pub, publicationId: again.json.result.publicationId });
  });

  it("a revoked credential reaches nothing, not even its own commitments; a new credential cannot reach the old session", async () => {
    const a = await Agent.issue(pl);
    const j = await hotelJourney(a, pl, "0.9.1", { hotel: 2, checkIn: "2031-05-01", checkOut: "2031-05-03" });
    const key = j.reserve.json.result.commitment.key;
    expect((await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `credentials/${a.credentialId}`))).status).toBe(200);
    expect((await a.commitment(j.session, key)).json.refusal).toEqual({ code: "unauthenticated" });
    expect((await a.relay(j.session, press(j.s3.json.result, "back"))).json.refusal).toEqual({ code: "unauthenticated" });
    const b = await Agent.issue(pl);
    expect((await b.commitment(j.session, key)).json.refusal).toEqual({ code: "unknown", fields: [{ field: "session", code: "unknown" }] });
    expect((await b.relay(j.session, press(j.s3.json.result, "back"))).json.refusal).toEqual({ code: "unknown", fields: [{ field: "session", code: "unknown" }] });
  }, 30_000);

  it("scopes are exact: session without act cannot act; act without session cannot open; discover alone reaches only versions and catalogs", async () => {
    const sessionOnly = await Agent.issue(pl, ["session"]);
    const open = await sessionOnly.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1")]);
    expect(open.status).toBe(200);
    const s = (await sessionOnly.surface(open.json.result.sessionId, refOf(pl, "hotel-search", 2, "0.9.1"))).json.result;
    expect((await sessionOnly.relay(open.json.result.sessionId, press(s, "search", { destination: "Porto", checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" }))).json.refusal).toEqual({ code: "forbidden" });
    const actOnly = await Agent.issue(pl, ["act"]);
    expect((await actOnly.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1")])).json.refusal).toEqual({ code: "forbidden" });
    const discover = await Agent.issue(pl, ["discover"]);
    expect((await discover.call("GET", "versions")).json.result).toEqual({ interface: "composer.agent-interface/1", authority: "server", protocolVersions: ["0.9.1", "1.0"], default: "0.9.1" });
    for (const v of ["0.9.1", "1.0"]) {
      const c = await discover.call("GET", `catalogs/${v}`);
      expect(c.status).toBe(200);
      expect(c.json.result.protocolVersion).toBe(v);
      expect(typeof c.json.result.catalog.catalogId).toBe("string");
    }
    expect((await discover.call("GET", "catalogs/0.8")).json.refusal).toEqual({ code: "unknown", fields: [{ field: "protocolVersion", code: "unknown" }] });
    expect((await discover.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1")])).json.refusal).toEqual({ code: "forbidden" });
  });

  it("an agent submits no approval evidence, outcome, commitment result or trace: there is no field and no route for them", async () => {
    const a = await Agent.issue(pl);
    const ref = refOf(pl, "hotel-search", 2, "0.9.1");
    expect((await a.call("POST", "sessions", { protocolVersion: "0.9.1", references: [ref], approval: { pins: {} }, trace: [] })).json.refusal).toEqual({ code: "invalid-request", unknownFields: 2 });
    const open = await a.open("0.9.1", [ref]);
    const session = open.json.result.sessionId;
    expect((await a.call("POST", `sessions/${session}/commitments/x`, { status: "succeeded" })).json.refusal).toEqual({ code: "invalid-request" });
    expect((await a.call("POST", `sessions/${session}/completeness`, { status: "completed" })).json.refusal).toEqual({ code: "invalid-request" });
    expect((await a.call("POST", `sessions/${session}/tools/reserve_hotel`, { hotelId: "h-101" })).json.refusal).toEqual({ code: "unknown", fields: [{ field: "tool", code: "unknown" }] });
  });

  it("answers as one AG-UI run on request: the A2UI batch as a generate_a2ui tool result, and the action's outcome as names and codes", async () => {
    const a = await Agent.issue(pl);
    const ref = refOf(pl, "hotel-search", 2, "0.9.1");
    const session = (await a.open("0.9.1", [ref])).json.result.sessionId;
    const sse = await w.a.request("POST", `/agent/v1/sessions/${session}/surfaces`, { headers: { Authorization: `Bearer ${a.text}`, Accept: "text/event-stream" }, body: { reference: ref, data: {} } });
    expect(sse.status).toBe(200);
    const events = sse.text.split("\n\n").filter(Boolean).map((e) => JSON.parse(e.replace(/^data: /, "")));
    expect(events.map((e) => e.type)).toEqual(["RUN_STARTED", "TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END", "TOOL_CALL_RESULT", "RUN_FINISHED"]);
    expect(events[1].toolCallName).toBe("generate_a2ui");
    // The surface as issued, for the renderer: read its id from the tool result, and its actions from a JSON request.
    const json = (await a.surface(session, ref)).json.result;
    const CANARY = "CANARY-AGUI-4b1";
    const accepted = await a.relay(session, press(json, "search", { destination: `${CANARY} Porto`, checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" }), { Accept: "text/event-stream" });
    const ev = accepted.text.split("\n\n").filter(Boolean).map((e) => JSON.parse(e.replace(/^data: /, "")));
    expect(ev.map((e) => e.type)).toEqual(["RUN_STARTED", "CUSTOM", "RUN_FINISHED"]);
    expect(ev[1]).toMatchObject({ name: "studio.action.accepted", value: { name: "search", consequential: false } });
    const refused = await a.relay(session, { version: "v0.9", action: { ...press(json, "search").action, [CANARY]: CANARY } }, { Accept: "text/event-stream" });
    const rv = refused.text.split("\n\n").filter(Boolean).map((e) => JSON.parse(e.replace(/^data: /, "")));
    expect(rv[1]).toMatchObject({ name: "studio.action.rejected", value: { code: "malformed" } });
    expect(accepted.text + refused.text).not.toContain(CANARY);
  });
});

describe("private inputs (O7): refused before anything executable exists", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [], ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("the packaged hotel search, with its private loyalty number, cannot be approved; a masked private variant can be approved and published, and is refused at the session", async () => {
    const s = await w.call(pl.owner, "POST", pl.t.path(pl.p, "candidates/packaged"), { composition: "hotel-search", version: 1 });
    const v = await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/hotel-search/1/validations"), { definitionSha256: s.json.result.definitionSha256, protocolVersion: "0.9.1" });
    const st = await w.call(pl.owner, "GET", pl.t.path(pl.p, "authority"));
    const ap = await w.call(pl.owner, "POST", pl.t.path(pl.p, "definitions/hotel-search/1/approvals"), { definitionSha256: s.json.result.definitionSha256, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: st.json.result.generation });
    expect(ap.json.refusal.code).toBe("unsafe");
    // Version 3: the loyalty number kept, private, and masked: safe to approve, never executable here.
    const masked = hotelSearchV2();
    masked.version = 3;
    masked.inputs.push({ name: "memberNumber", node: "member-number", kind: "text", maxLength: 20, sensitive: true });
    masked.actions[0].carries.push("memberNumber");
    for (const st of masked.states) st.template.children.splice(st.template.children.length - 1, 0, { component: "text-input", id: "member-number", props: { label: "Loyalty number (optional)", type: "password" } });
    const sha = await upload(w, pl.t, pl.p, pl.owner, masked);
    const a = await approveStored(w, pl.t, pl.p, pl.owner, "hotel-search", 3, sha, "0.9.1");
    expect((await publish(w, pl.t, pl.p, pl.owner, a, pl.audienceId)).status).toBe(200);
    const agent = await Agent.issue(pl);
    expect((await agent.open("0.9.1", [{ composition: "hotel-search", version: 3, definitionSha256: sha }])).json.refusal).toEqual({ code: "private-input-unsupported", fields: [{ field: "references", code: "private-unmasked" }] });
  }, 60_000);

  it("the expanded instance is checked too: a private or password field on screen is refused, whatever the declarations say", () => {
    expect(privateInInstance({ inputs: [{ name: "x", componentId: "x", path: "/input/x", sensitive: true }], expansion: {} as never })).toBe(true);
    expect(privateInInstance({ inputs: [], expansion: { root: { component: "card", children: [{ component: "text-input", props: { type: "password" } }] } } as never })).toBe(true);
    expect(privateInInstance({ inputs: [{ name: "x", componentId: "x", path: "/input/x", sensitive: false }], expansion: { root: { component: "text-input", props: { type: "text" } } } as never })).toBe(false);
  });

  it("a credential for another audience finds nothing published for it", async () => {
    const sha = await upload(w, pl.t, pl.p, pl.owner, hotelSearchV2());
    const a = await approveStored(w, pl.t, pl.p, pl.owner, "hotel-search", 2, sha, "0.9.1");
    expect((await publish(w, pl.t, pl.p, pl.owner, a, pl.audienceId)).status).toBe(200);
    const other = await w.call(pl.owner, "POST", pl.t.path(pl.p, "audiences"), { slug: "others" });
    const c = await credential(w, pl.t, pl.p, pl.owner, other.json.result.audienceId, { scopes: ["session", "act"] });
    const agent = new Agent(w, c.text, c.credentialId);
    expect((await agent.open("0.9.1", [{ composition: "hotel-search", version: 2, definitionSha256: sha }])).json.refusal).toEqual({ code: "not-published", fields: [{ field: "references", code: "unknown" }] });
  }, 60_000);
});

describe("expiry, and a real pending transition", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ SURFACE_TTL_MS: "1000", SESSION_TTL_MS: "2500" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("a surface expires after its time, and a session after its own; reads of its records continue", async () => {
    const a = await Agent.issue(pl);
    const ref = refOf(pl, "hotel-search", 2, "0.9.1");
    const open = await a.open("0.9.1", [ref]);
    const session = open.json.result.sessionId;
    const s = (await a.surface(session, ref)).json.result;
    expect(s.expiresAt - Date.now()).toBeLessThanOrEqual(1_000);
    await new Promise((r) => setTimeout(r, 1_100));
    const typed = { destination: "Porto", checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" };
    expect((await a.relay(session, press(s, "search", typed))).json.refusal).toEqual({ code: "expired", detail: { reason: "surface" } });
    const fresh = (await a.surface(session, ref)).json.result;
    expect((await a.relay(session, press(fresh, "search", typed))).status).toBe(200);
    await new Promise((r) => setTimeout(r, 1_500));
    expect((await a.surface(session, ref)).json.refusal).toEqual({ code: "expired", detail: { reason: "session" } });
    expect((await a.commitment(session, `surface-${"0".repeat(32)}/reserve/reserve`)).json.refusal).toEqual({ code: "unknown-key" });
  }, 30_000);

  it("a session's expiry is bounded by its credential's", async () => {
    const c = await credential(w, pl.t, pl.p, pl.owner, pl.audienceId, { scopes: ["session", "act"], expiresInMs: 1_500 });
    const a = new Agent(w, c.text, c.credentialId);
    const open = await a.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1")]);
    expect(open.json.result.expiresAt).toBe(c.result.expiresAt);
  });

  it("while a transition is pending: no session, no surface, no consequential acceptance; ending a session continues", async () => {
    const a = await Agent.issue(pl);
    const ref = refOf(pl, "hotel-search", 2, "0.9.1");
    const session = (await a.open("0.9.1", [ref])).json.result.sessionId;
    const s = (await a.surface(session, ref)).json.result;
    const begun = await beginTransition(await w.a.d1(), "b".repeat(64), boundsOf(), { drainMs: 60_000 });
    try {
      expect((await a.open("0.9.1", [ref])).json.refusal).toEqual({ code: "authority-unavailable" });
      expect((await a.surface(session, ref)).json.refusal).toEqual({ code: "authority-unavailable" });
      expect((await a.relay(session, press(s, "search", { destination: "Porto", checkIn: "2030-01-01", checkOut: "2030-01-02", guests: "1" }))).status).toBe(200);
      expect((await a.call("DELETE", `sessions/${session}`)).json.result.ended).toBe(true);
    } finally {
      await abandonTransition(await w.a.d1(), begun.epoch);
    }
  });
});
