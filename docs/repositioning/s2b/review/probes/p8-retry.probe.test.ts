/**
 * Independent review probe (untracked). Section 8: is a RETRY dispatched with no request to the project object?
 * The adapter is unavailable for the first attempt (no effect, no record). While the row waits out its 3 s backoff the
 * fault is replaced, through the adapter's own binding. The only observer is the adapter. Run on the reviewed source and
 * on a mutant whose alarm does not re-arm after its run (PROBE_MUTANT=1; the PR's own suite does not kill that mutant).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe(`P8 (${process.env.PROBE_MUTANT ? "MUTANT: no re-arm after an alarm run" : "reviewed source"})`, () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1000", EXECUTION_BACKOFF_BASE_MS: "3000", EXECUTION_BACKOFF_MAX_MS: "3000" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  it("first attempt fails without effect; the retry, 3 s later, with the project sent nothing", async () => {
    const agent = await Agent.issue(pl);
    const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0, checkIn: future(500), checkOut: future(502) });
    const key = j.reserve.json.result.commitment.key as string;
    const t0 = Date.now();
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "unavailable", delayMs: 0 });
    await sleep(2200); // the first attempt ran at about 1 s and found the adapter unavailable
    const before = ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).some((b) => b.key === key);
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "delay-before-effect", delayMs: 0 });
    const booking = async () => ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).find((b) => b.key === key);
    const silent = await until(booking, (x) => !!x, 9_000);
    const at = Date.now() - t0;
    const row = async () => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
    const first = await row();
    const later = await until(row, (x) => x?.status === "succeeded", 9_000);
    console.info(`P8 ${process.env.PROBE_MUTANT ? "MUTANT" : "REVIEWED"}: effect before the retry: ${before} | effect during silence: ${!!silent} (ms after acceptance: ${at}) | first read: ${JSON.stringify({ status: first?.status, dispatch: first?.dispatch })} | after that read: ${JSON.stringify({ status: later?.status, dispatch: later?.dispatch })}`);
    expect(true).toBe(true);
  }, 120_000);
});
