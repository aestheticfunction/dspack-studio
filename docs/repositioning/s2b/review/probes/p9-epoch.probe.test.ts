/** Independent review probe (untracked). Node core. Section 3: toolchain epochs and transitions against sessions and surfaces. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "../test/core";
import { future } from "../test/s2b";
import { project, submit, toConfirmation } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });

describe("K: a newer toolchain epoch, and a pending transition", () => {
  it("K1: after a newer epoch is observed, a session and surface of the older epoch accept nothing, in either order; an accepted commitment still dispatches", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const c2 = await s.credential();
    const accepted = await toConfirmation(s, c1.principal, { days: 50 });
    const key = ((await submit(s, c1.principal, accepted.session, accepted.reserve)).result as Json).commitment.key as string;
    const waiting = await toConfirmation(s, c2.principal, { days: 60 });
    s.setEpoch(2);
    const out: Json = {};
    out.reserve = (await submit(s, c2.principal, waiting.session, waiting.reserve)).refusal;
    out.back = (await submit(s, c2.principal, waiting.session, waiting.back)).refusal;
    out.tool = (await s.call(c2.principal(), "tool-call", { destination: "Lisbon", checkIn: future(5), checkOut: future(6), guests: 1 }, at(waiting.session, { tool: "search_hotels" }))).refusal;
    out.surface = (await s.call(c2.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(waiting.session))).refusal;
    out.readCommitment = (await s.call(c1.principal(), "commitment-read", undefined, at(accepted.session, { key }))).ok;
    out.endSession = (await s.call(c2.principal(), "session-end", undefined, at(waiting.session))).ok;
    await s.core.alarm();
    out.commitmentAfterAlarm = s.commitments()[0].status;
    out.newSessionAtNewEpoch = (await s.call(c2.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } })).refusal;
    console.info("K1:", JSON.stringify(out));
    expect(out.reserve).toBeTruthy();
    expect(out.commitmentAfterAlarm).toBe("succeeded");
  });

  it("K2: while a transition is pending", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const j = await toConfirmation(s, c1.principal, { days: 50 });
    const k = await toConfirmation(s, await (async () => (await s.credential()).principal)(), { days: 55 }).catch(() => null);
    s.setTransition(true);
    const out: Json = {};
    out.reserve = (await submit(s, c1.principal, j.session, j.reserve)).refusal;
    out.backNonConsequential = (await submit(s, c1.principal, j.session, j.back)).ok;
    out.tool = (await s.call(c1.principal(), "tool-call", { destination: "Lisbon", checkIn: future(5), checkOut: future(6), guests: 1 }, at(j.session, { tool: "search_hotels" }))).ok;
    out.surface = (await s.call(c1.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(j.session))).refusal;
    out.open = (await s.call(c1.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } })).refusal;
    out.settleByPerson = (await s.call(s.owner, "commitments", undefined)).ok;
    s.setTransition(false);
    out.afterTransitionSameEpoch = (await submit(s, c1.principal, j.session, j.reserve)).refusal ?? "accepted";
    console.info("K2:", JSON.stringify(out), k ? "" : "");
    expect(out.reserve).toEqual({ code: "authority-unavailable" });
  });
});
