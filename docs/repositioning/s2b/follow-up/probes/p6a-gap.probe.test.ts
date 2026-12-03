/**
 * Independent review probe (untracked). Section 8: the interval between the acceptance commit and alarm scheduling.
 * Run twice: on the reviewed source, and on a MUTANT in which the alarm is scheduled 2 s after the commit (PROBE_MUTANT=1).
 * The runtime is killed (SIGKILL) 700 ms after the confirmation is sent, restarted, and the project is sent nothing.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, HOTEL_REFS, hotelJourney, pilot, press, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const workerd = () => execSync(`pgrep -P ${process.pid} || true`).toString().split("\n").filter(Boolean).map(Number).filter((pid) => { try { return readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd"); } catch { return false; } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe(`P6 (${process.env.PROBE_MUTANT ? "MUTANT: alarm scheduled 2 s after the commit" : "reviewed source"})`, () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1000" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("kill 700 ms after the confirmation is sent; restart; silence toward the project for 8 s; then one read", async () => {
    const agent = await Agent.issue(pl);
    // The journey up to the confirmation screen, using an already-accepted booking's steps but stopping before reserve.
    const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0 });
    expect(j.reserve.status).toBe(200); // a first booking, to warm everything; not the one under test
    const j2refs = j.refs;
    const open = await agent.open("0.9.1", j2refs, { id: "reserve-hotel", version: 1 });
    const session = open.json.result.sessionId as string;
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const found = (await agent.tool(session, "search_hotels", { destination: "Lisbon", checkIn: day(90), checkOut: day(92), guests: 2 })).json.result.result;
    const s2 = await agent.surface(session, j2refs[1]!, found);
    await agent.relay(session, press(s2.json.result, "choose", {}, 1));
    const held = (await agent.tool(session, "hold_choice", { hotelId: found.hotels[1].id })).json.result.result;
    const s3 = await agent.surface(session, j2refs[1]!, { ...found, confirmation: held.confirmation }, "confirm");
    const key = `${s3.json.result.surfaceId}/reserve/${s3.json.result.actions.find((a: Json) => a.name === "reserve").componentId}`;
    const sent = agent.relay(session, press(s3.json.result, "reserve")).then((r) => r.status, () => "connection lost");
    await sleep(700);
    for (const pid of workerd()) process.kill(pid, "SIGKILL");
    const answered = await Promise.race([sent, sleep(1500).then(() => "no answer")]);
    await sleep(200);
    await w.restart();
    const booking = async () => ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).find((b) => b.key === key);
    const silent = await until(booking, (x) => !!x, 8_000);
    const row = async () => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
    const first = await row();
    const later = await until(row, (x) => !x || x.status === "succeeded", 8_000);
    console.info(`P6 ${process.env.PROBE_MUTANT ? "MUTANT" : "REVIEWED"}: answer before the kill: ${answered} | effect during 8 s of silence: ${!!silent} | commitment at the first read: ${JSON.stringify(first ? { status: first.status, dispatch: first.dispatch } : null)} | after that read woke the object: ${JSON.stringify(later ? { status: later.status } : null)}`);
    expect(true).toBe(true);
  }, 120_000);
});
