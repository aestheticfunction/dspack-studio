/**
 * S2b review, the reviewer's mutation controls M7 and M10: a session and a surface of an older toolchain epoch.
 *
 * After a newer epoch is seen, a session opened under the older one accepts nothing new: no tool call, no surface, no
 * action. Reading, ending, and the dispatch of a commitment accepted before the change continue (O6). Removing the
 * session's epoch check (M7) is killed here. The surface's own epoch check (M10) cannot be reached: a surface always
 * carries its session's epoch (it is issued only in a live session), and every action passes the session's check
 * first in the same commit, so M10 is equivalent; the check stays as a second line. Node core (test/core.ts).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "./core";
import { future } from "./s2b";
import { project, submit, toConfirmation } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });
const toolchain = { code: "expired", detail: { reason: "toolchain" } };

describe("a session of an older toolchain epoch (M7, M10)", () => {
  it("accepts no tool call, surface or action after a newer epoch; reads, ending and an accepted commitment's dispatch continue", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const c2 = await s.credential();
    const accepted = await toConfirmation(s, c1.principal, { days: 50 });
    const key = ((await submit(s, c1.principal, accepted.session, accepted.reserve)).result as Json).commitment.key as string;
    const waiting = await toConfirmation(s, c2.principal, { days: 60 });
    // Every surface of a session carries the session's own epoch.
    const epochs = s.sqlite.prepare(`SELECT DISTINCT s.toolchain_epoch AS surface, x.toolchain_epoch AS session FROM surfaces s JOIN sessions x ON x.session_id = s.session_id`).all() as Json[];
    expect(epochs).toEqual([{ surface: 1, session: 1 }]);
    s.setEpoch(2);
    expect((await s.call(c2.principal(), "tool-call", { destination: "Lisbon", checkIn: future(5), checkOut: future(6), guests: 1 }, at(waiting.session, { tool: "search_hotels" }))).refusal).toMatchObject(toolchain);
    expect((await s.call(c2.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(waiting.session))).refusal).toMatchObject(toolchain);
    expect((await submit(s, c2.principal, waiting.session, waiting.back)).refusal).toMatchObject(toolchain);
    expect((await submit(s, c2.principal, waiting.session, waiting.reserve)).refusal).toMatchObject(toolchain);
    expect(s.commitments()).toHaveLength(1);
    expect((await s.call(c1.principal(), "commitment-read", undefined, at(accepted.session, { key }))).ok).toBe(true);
    expect((await s.call(c2.principal(), "session-end", undefined, at(waiting.session))).ok).toBe(true);
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
  });
});
