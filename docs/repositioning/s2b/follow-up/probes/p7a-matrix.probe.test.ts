/**
 * Independent review probes (untracked). Local Worker runtime, real routes.
 * Sections 3 (session and surface authority), 5 (operation uniqueness), 10 (privacy), 12 (AG-UI).
 */
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { persistedBytes } from "../test/harness";
import { credential } from "../test/s1c";
import { Agent, asVersion, ESTIMATE_REFS, hotelResultsV3, execWorld, future, HOTEL_REFS, pilot, press, refOf, until, type Pilot, type Protocol } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const sse = (text: string) => text.split("\n\n").filter(Boolean).map((e) => JSON.parse(e.replace(/^data: /, "")) as Json);

describe("P7", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1500" });
    pl = await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS, { composition: "hotel-results", version: 4, upload: hotelResultsV3(4) }], ["0.9.1", "1.0"]);
  }, 240_000);
  afterAll(() => w?.dispose({ remove: true }));

  const rows = async () => (await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[];
  const row = async (key: string) => (await rows()).find((c) => c.key === key);
  const hotelRefs = (protocol: Protocol, results = 3) => [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", results, protocol)];
  /** A session at the confirmation screen for (hotel 0, the given days), without reserving. */
  const ready = async (agent: Agent, protocol: Protocol, days: number, o: { results?: number; newReservation?: boolean } = {}) => {
    const refs = hotelRefs(protocol, o.results ?? 3);
    const open = await agent.open(protocol, refs, { id: "reserve-hotel", version: 1 });
    if (open.status !== 200) throw new Error(open.text);
    const session = open.json.result.sessionId as string;
    const found = (await agent.tool(session, "search_hotels", { destination: " LISBON ", checkIn: future(days), checkOut: future(days + 2), guests: 2 })).json.result.result;
    const s2 = await agent.surface(session, refs[1]!, found);
    await agent.relay(session, press(s2.json.result, "choose", {}, 0));
    const heldR = await agent.tool(session, "hold_choice", { hotelId: found.hotels[0].id, ...(o.newReservation ? { newReservation: true } : {}) });
    const held = heldR.json.result.result;
    const s = await agent.surface(session, refs[1]!, { ...found, confirmation: held?.confirmation }, "confirm");
    return { refs, session, found, held, heldR, surface: s.json.result as Json, message: s.status === 200 ? press(s.json.result, "reserve") : null };
  };

  it("U1: one booking reached at once through 0.9.1 and 1.0, two credentials, two composition versions: one commitment; rotation, restart, success change nothing; a new reservation is a new operation", async () => {
    const a = await Agent.issue(pl);
    const b = await Agent.issue(pl);
    const ra = await ready(a, "0.9.1", 400);
    const rb = await ready(b, "1.0", 400, { results: 4 });
    expect(rb.held.intentId).toBe(ra.held.intentId);
    const both = await Promise.all([a.relay(ra.session, ra.message), b.relay(rb.session, rb.message)]);
    const summary = both.map((r) => (r.status === 200 ? `accepted:${r.json.result.commitment.attempt}` : JSON.stringify(r.json.refusal)));
    const winner = both.find((r) => r.status === 200)!;
    const key = winner.json.result.commitment.key as string;
    // Rotation of the losing credential: its new secret gets the same answer.
    const loser = both[0]!.status === 200 ? { agent: b, r: rb, protocol: "1.0" as Protocol, results: 4 } : { agent: a, r: ra, protocol: "0.9.1" as Protocol, results: 3 };
    const rot = await w.call(pl.owner, "POST", pl.t.path(pl.p, `credentials/${loser.agent.credentialId}/rotation`), { overlapSeconds: 0 });
    const rotated = new Agent(w, rot.json.result.credential as string, loser.agent.credentialId);
    const oldSecret = await loser.agent.relay(loser.r.session, loser.r.message);
    const afterRotation = await rotated.relay(loser.r.session, loser.r.message);
    await w.restart();
    const afterRestart = await rotated.relay(loser.r.session, loser.r.message);
    const c = await Agent.issue(pl);
    const rc = await ready(c, "1.0", 400);
    const third = await c.relay(rc.session, rc.message);
    await until(() => row(key), (x) => x?.status === "succeeded", 10_000);
    const d = await Agent.issue(pl);
    const rd = await ready(d, "0.9.1", 400, { results: 4 });
    const afterSuccess = await d.relay(rd.session, rd.message);
    const rn = await ready(d, "0.9.1", 400, { results: 4, newReservation: true });
    const fresh = await d.relay(rn.session, rn.message);
    const all = (await rows()).filter((x) => [ra.session, rb.session, rc.session, rd.session, rn.session].includes(x.sessionId));
    console.info("U1 at once:", JSON.stringify(summary), "| old secret after rotation:", oldSecret.status, JSON.stringify(oldSecret.json.refusal), "| rotated:", JSON.stringify(afterRotation.json.refusal), "| after restart:", JSON.stringify(afterRestart.json.refusal), "| a third credential and session:", JSON.stringify(third.json.refusal), "| after success:", JSON.stringify(afterSuccess.json.refusal), "| explicit new reservation:", fresh.status, JSON.stringify(fresh.json.result?.commitment ?? fresh.json.refusal), "| commitments:", JSON.stringify(all.map((x) => `${x.protocolVersion}/${x.composition}@${x.version}/${x.status}/op:${x.operationId.slice(0, 8)}`)));
    expect(both.filter((r) => r.status === 200)).toHaveLength(1);
    for (const r of [afterRotation, afterRestart, third, afterSuccess]) expect(r.json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    expect(all).toHaveLength(2);
    expect(new Set(all.map((x) => x.operationId)).size).toBe(2);
  }, 120_000);

  it("A1: another credential, another project, a person, and ids that select nothing", async () => {
    const a = await Agent.issue(pl);
    const b = await Agent.issue(pl);
    const ra = await ready(a, "0.9.1", 420);
    const out: Json = {};
    out.otherCredentialActs = (await b.relay(ra.session, ra.message)).json.refusal;
    out.otherCredentialSurface = (await b.surface(ra.session, ra.refs[0]!, {})).json.refusal;
    out.otherCredentialTool = (await b.tool(ra.session, "search_hotels", { destination: "Lisbon", checkIn: future(5), checkOut: future(6), guests: 1 })).json.refusal;
    out.otherCredentialEnds = (await b.call("DELETE", `sessions/${ra.session}`)).json.refusal;
    out.otherCredentialCompleteness = (await b.completeness(ra.session)).json.refusal;
    // Another project of the same tenant, with its own credential.
    const p2 = await pl.t.project("other-project");
    for (const role of ["viewer", "author", "approver", "publisher"]) await pl.t.grant(p2, pl.owner, role);
    const aud2 = (await w.call(pl.owner, "POST", pl.t.path(p2, "audiences"), { slug: "agents" })).json.result?.audienceId as string;
    const c2 = await credential(w, pl.t, p2, pl.owner, aud2, { scopes: ["session", "act"] });
    const foreign = new Agent(w, c2.text, c2.credentialId);
    out.otherProjectActs = (await foreign.relay(ra.session, ra.message)).json.refusal;
    out.otherProjectOpensOurReference = (await foreign.open("0.9.1", ra.refs, { id: "reserve-hotel", version: 1 })).json.refusal;
    // A person's token on an agent route; an agent's credential on a person's route.
    out.personOnAgentRoute = (await w.call(pl.owner, "POST", `/agent/v1/sessions/${ra.session}/actions`, ra.message as Json)).json.refusal;
    out.malformedSession = (await a.relay("not-a-session", ra.message)).json.refusal;
    out.unknownSession = (await a.relay("0".repeat(32), ra.message)).json.refusal;
    // The message itself: the other A2UI line, another surface id, another component.
    const m = ra.message as Json;
    out.otherLine = (await a.relay(ra.session, { ...m, version: "v1.0" })).json.refusal;
    out.otherSurface = (await a.relay(ra.session, { ...m, action: { ...m.action, surfaceId: `surface-${"0".repeat(32)}` } })).json.refusal;
    out.otherComponent = (await a.relay(ra.session, { ...m, action: { ...m.action, sourceComponentId: "back" } })).json.refusal;
    out.referenceNotInSession = (await a.surface(ra.session, refOf(pl, "estimate-review", 1, "0.9.1"), {})).json.refusal;
    out.referenceWrongSha = (await a.surface(ra.session, { ...ra.refs[1]!, definitionSha256: "0".repeat(64) }, {})).json.refusal;
    out.sessionMixedProtocol = (await a.open("0.9.1", [refOf(pl, "hotel-search", 2, "0.9.1"), { ...refOf(pl, "hotel-results", 3, "1.0"), version: 4 }], { id: "reserve-hotel", version: 1 })).json.refusal;
    console.info("A1:", JSON.stringify(out, null, 1));
    expect((await rows()).filter((x) => x.sessionId === ra.session)).toHaveLength(0);
    const ok = await a.relay(ra.session, ra.message);
    expect(ok.status, ok.text).toBe(200);
  }, 120_000);

  it("A2: after the confirmation screen's publication is revoked: no action of any kind on it, no new surface; tools and reads continue; a new publication revives nothing", async () => {
    const a = await Agent.issue(pl);
    const ra = await ready(a, "1.0", 440, { results: 4 });
    const pub = pl.refs.get("hotel-results@4/1.0")!;
    expect((await w.call(pl.owner, "DELETE", pl.t.path(pl.p, `publications/${pub.publicationId}`))).status).toBe(200);
    const out: Json = {};
    out.back = (await a.relay(ra.session, press(ra.surface, "back"))).json.refusal;
    out.reserve = (await a.relay(ra.session, ra.message)).json.refusal;
    out.newSurface = (await a.surface(ra.session, ra.refs[1]!, { ...ra.found, confirmation: ra.held.confirmation }, "confirm")).json.refusal;
    const tool = await a.tool(ra.session, "hold_choice", { hotelId: ra.found.hotels[1].id });
    out.toolAfterRevocation = tool.json.result?.result ? "ok (a new booking intent was recorded)" : tool.json.refusal ?? tool.json.result;
    out.completeness = (await a.completeness(ra.session)).status;
    out.newSession = (await a.open("1.0", ra.refs, { id: "reserve-hotel", version: 1 })).json.refusal;
    console.info("A2:", JSON.stringify(out));
    expect(out.back).toBeTruthy();
    expect(out.reserve).toBeTruthy();
  }, 120_000);

  it("G1: AG-UI: both A2UI lines, every event valid against @ag-ui/core's schema; refusal in-stream; authentication failure as JSON; a retried confirmation makes one commitment", async () => {
    const require = createRequire(new URL("../../../packages/agui-bridge/package.json", import.meta.url));
    const EventSchemas = (require("@ag-ui/core/schemas") as any).EventSchemas as { safeParse(v: unknown): { success: boolean } };
    const H = { Accept: "text/event-stream" };
    const out: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const a = await Agent.issue(pl);
      const refs = hotelRefs(protocol);
      const session = (await a.open(protocol, refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string;
      const found = (await a.tool(session, "search_hotels", { destination: "Lisbon", checkIn: future(460), checkOut: future(462), guests: 2 })).json.result.result;
      const s2 = await a.surface(session, refs[1]!, found);
      await a.relay(session, press(s2.json.result, "choose", {}, protocol === "1.0" ? 2 : 1));
      const held = (await a.tool(session, "hold_choice", { hotelId: found.hotels[protocol === "1.0" ? 2 : 1].id })).json.result.result;
      const s = await w.a.request("POST", `/agent/v1/sessions/${session}/surfaces`, { headers: { Authorization: `Bearer ${a.text}`, ...H }, body: { reference: refs[1], data: { ...found, confirmation: held.confirmation }, state: "confirm" } });
      const ev = sse(s.text);
      const result = ev.find((e) => e.type === "TOOL_CALL_RESULT")!;
      const batch = JSON.parse(result.content);
      const messages = (Array.isArray(batch) ? batch : (batch.messages ?? batch.a2ui ?? Object.values(batch).find(Array.isArray))) as Json[];
      const create = messages.find((m) => m.createSurface);
      const comps = messages.flatMap((m) => m.updateComponents?.components ?? []);
      const reserve = comps.find((c: Json) => c.id === "reserve");
      const msg = { version: messages[0]!.version, action: { name: "reserve", surfaceId: create!.createSurface.surfaceId, sourceComponentId: "reserve", timestamp: new Date().toISOString(), context: reserve.action.event.context } };
      const first = await a.relay(session, msg, H);
      const again = await a.relay(session, msg, H);
      // Another credential and session reach the same booking and press reserve over SSE: what does its refusal carry?
      const b2 = await Agent.issue(pl);
      const session2 = (await b2.open(protocol, refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string;
      const found2 = (await b2.tool(session2, "search_hotels", { destination: "Lisbon", checkIn: future(460), checkOut: future(462), guests: 2 })).json.result.result;
      const t2 = await b2.surface(session2, refs[1]!, found2);
      await b2.relay(session2, press(t2.json.result, "choose", {}, protocol === "1.0" ? 2 : 1));
      const held2 = await b2.tool(session2, "hold_choice", { hotelId: found2.hotels[protocol === "1.0" ? 2 : 1].id });
      const c2 = await b2.surface(session2, refs[1]!, { ...found2, confirmation: held2.json.result?.result?.confirmation }, "confirm");
      const other = c2.status === 200 ? sse((await b2.relay(session2, press(c2.json.result, "reserve"), H)).text).map((e) => (e.type === "CUSTOM" ? `${e.name}:${JSON.stringify(e.value)}` : e.type)) : [`hold=${JSON.stringify(held2.json.refusal ?? held2.json.result?.result).slice(0, 200)} surface=${JSON.stringify(c2.json.refusal)}`];
      const refusedSurface = await w.a.request("POST", `/agent/v1/sessions/${session}/surfaces`, { headers: { Authorization: `Bearer ${a.text}`, ...H }, body: { reference: refs[1], data: found, state: "confirm" } });
      const unauth = await w.a.request("POST", `/agent/v1/sessions/${session}/actions`, { headers: { Authorization: `Bearer afc_${"0".repeat(32)}.${"A".repeat(43)}`, "content-type": "application/json", ...H }, raw: JSON.stringify(msg) });
      const allEvents = [...ev, ...sse(first.text), ...sse(again.text), ...sse(refusedSurface.text)];
      const invalid = allEvents.filter((e) => !EventSchemas.safeParse(e).success);
      out[protocol] = {
        surface: [s.status, ev.map((e) => e.type).join(",")],
        envelope: messages[0]!.version,
        first: [first.status, sse(first.text).map((e) => (e.type === "CUSTOM" ? `${e.name}:${JSON.stringify(e.value).replace(/surface-[0-9a-f]{32}/, "surface-…")}` : e.type))],
        retry: [again.status, sse(again.text).map((e) => (e.type === "CUSTOM" ? `${e.name}:${JSON.stringify(e.value).replace(/surface-[0-9a-f]{32}/, "surface-…")}` : e.type)), "own key returned: " + (sse(again.text).find((e) => e.type === "CUSTOM")?.value?.key === sse(first.text).find((e) => e.type === "CUSTOM")?.value?.actionId)],
        other,
        refusedSurface: [refusedSurface.status, sse(refusedSurface.text).map((e) => `${e.type}${e.code ? ":" + e.code : ""}`)],
        unauthenticated: [unauth.status, unauth.text.slice(0, 80)],
        eventsChecked: allEvents.length,
        invalidAgainstSchema: invalid.length,
        commitmentsForSession: (await rows()).filter((x) => x.sessionId === session).length,
      };
    }
    console.info("G1:", JSON.stringify(out, null, 1));
    for (const p of ["0.9.1", "1.0"]) {
      expect(out[p].invalidAgainstSchema).toBe(0);
      expect(out[p].commitmentsForSession).toBe(1);
      expect(out[p].unauthenticated[0]).toBe(401);
    }
  }, 120_000);

  it("V1: a literal the agent supplies as surface data and that an action is bound to: where it is kept", async () => {
    const CANARY = "CANARY-LITERAL-7f3a";
    const a = await Agent.issue(pl);
    const refs = hotelRefs("0.9.1");
    const session = (await a.open("0.9.1", refs, { id: "reserve-hotel", version: 1 })).json.result.sessionId as string;
    const found = (await a.tool(session, "search_hotels", { destination: "Lisbon", checkIn: future(480), checkOut: future(482), guests: 2 })).json.result.result;
    const s = await a.surface(session, refs[1]!, { ...found, hotels: found.hotels.map((h: Json, i: number) => (i === 0 ? { ...h, id: CANARY, name: `${CANARY}-NAME` } : h)) });
    expect(s.status, s.text).toBe(200);
    const files = persistedBytes(w.dir).filter((f) => !f.file.endsWith(".mjs"));
    const withId = files.filter((f) => f.bytes.includes(CANARY)).map((f) => f.file.split("/").slice(-2).join("/"));
    const withName = files.filter((f) => f.bytes.includes(`${CANARY}-NAME`)).length;
    const logs = w.a.logs.filter((l) => l.includes(CANARY)).length;
    const refused = await a.relay(session, { ...press(s.json.result, "choose", {}, 0), action: { ...press(s.json.result, "choose", {}, 0).action, context: { hotelId: "other" } } });
    console.info("V1 the bound literal is in persisted files:", withId.length, JSON.stringify(withId.map((f) => f.replace(/[0-9a-f]{20,}/g, "…"))), "| the displayed-only name:", withName, "| in logs:", logs, "| a tampered payload's refusal:", JSON.stringify(refused.json.refusal));
    expect(withName).toBe(0);
    expect(logs).toBe(0);
    expect(JSON.stringify(refused.json)).not.toContain(CANARY);
  }, 120_000);
});
