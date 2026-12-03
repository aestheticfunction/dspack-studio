/**
 * S2b review, AG-UI observation (section 10): "an SSE refusal drops the detail, so a client that lost the first answer
 * cannot learn its commitment key from the retry". Local Worker runtime (workerd, through miniflare).
 *
 * A confirmation is sent over AG-UI and its answer is treated as lost. The retry over AG-UI is refused as a duplicate
 * and now carries what the JSON answer carries, read again against the closed detail vocabulary: the agent's own key
 * and status, with the key as the event's actionId (as it was for the accepted and pending events the agent missed).
 * There is one commitment and one booking. Another credential's session confirming the same booking is refused with no
 * key: the project adds a key only for the caller's own session, and the stream adds nothing the project did not.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { COMMITMENT_KEY } from "../src/execution";
import { Agent, adapterControl, execWorld, future, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;
const SSE = { Accept: "text/event-stream" };
const events = (text: string) =>
  text
    .split("\n\n")
    .filter(Boolean)
    .map((e) => JSON.parse(e.replace(/^data: /, "")) as Json);

describe("AG-UI: a lost confirmation answer, retried", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    // The first dispatch waits long enough for the retry to find the commitment still pending.
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "2500" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  const bookings = async () => (await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[];
  const commitments = async () => (await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[];
  const stay = { hotel: 0, checkIn: future(300), checkOut: future(302) };

  it("the retry learns its own key and status in-stream; one commitment, one booking; another credential's session learns no key", async () => {
    const agent = await Agent.issue(pl);
    const j = await hotelJourney(agent, pl, "0.9.1", { ...stay, reserveHeaders: SSE });
    expect(j.reserve.status).toBe(200);
    // The answer the agent lost: accepted, then pending, both with the commitment key as their actionId.
    const lost = events(j.reserve.text);
    expect(lost.map((e) => e.name ?? e.type)).toEqual(["RUN_STARTED", "studio.action.accepted", "studio.action.pending", "RUN_FINISHED"]);
    const key = lost[2]!.value.actionId as string;
    expect(key).toMatch(COMMITMENT_KEY);

    const retry = events((await agent.relay(j.session, j.reserveMessage, SSE)).text);
    expect(retry.map((e) => e.type)).toEqual(["RUN_STARTED", "CUSTOM", "RUN_FINISHED"]);
    expect(retry[1]).toMatchObject({ name: "studio.action.rejected", value: { actionId: key, code: "duplicate", key, status: "pending" } });
    // The JSON answer to the same retry carries the same detail: the stream adds nothing to it.
    const json = await agent.relay(j.session, j.reserveMessage);
    const { actionId: _a, code, ...detail } = retry[1]!.value as Json;
    expect(json.json.refusal).toEqual({ code, detail });

    expect((await commitments()).map((c) => c.key)).toEqual([key]);
    const seen = await until(bookings, (b) => b.length > 0, 10_000);
    expect(seen.map((b) => b.key)).toEqual([key]);
    // Once it has succeeded, a further retry still reaches no second effect, and says so.
    await until(commitments, (cs) => cs[0]?.status === "succeeded", 10_000);
    const late = events((await agent.relay(j.session, j.reserveMessage, SSE)).text);
    expect(late[1]).toMatchObject({ name: "studio.action.rejected", value: { actionId: key, code: "duplicate", key, status: "succeeded" } });
    expect((await bookings()).map((b) => b.key)).toEqual([key]);

    // Another credential, the same booking: refused, and nothing in the stream names the first agent's key.
    const other = await Agent.issue(pl);
    const k = await hotelJourney(other, pl, "0.9.1", { ...stay, reserveHeaders: SSE });
    const theirs = events(k.reserve.text);
    expect(theirs[1]).toMatchObject({ name: "studio.action.rejected", value: { code: "duplicate" } });
    expect(theirs[1]!.value.key).toBeUndefined();
    expect(theirs[1]!.value.status).toBeUndefined();
    expect(theirs[1]!.value.actionId).not.toBe(key);
    expect(k.reserve.text).not.toContain(key);
    expect((await commitments()).map((c) => c.key)).toEqual([key]);
    expect((await bookings()).map((b) => b.key)).toEqual([key]);
  }, 90_000);
});
