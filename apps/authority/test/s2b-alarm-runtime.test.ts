/**
 * S2b review, B3, in the local Worker runtime (workerd, through miniflare): recovery with nothing asked of the project.
 *
 * The review's probes p5 (R2, R4) and p8, preserved in docs/repositioning/s2b/review/probes, observed recovery only
 * through the synthetic adapter's own binding, so that no request to the project object could re-arm it. These are the
 * same observations as tests. Each sends the project nothing between the event and the observation: a booking that
 * appears at the adapter means the project's own alarm ran.
 *
 * Local evidence only: this runtime is workerd on one machine. That a commit and an alarm set in the same synchronous
 * turn are written together in production rests on Cloudflare's documented write coalescing, not on these tests.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, future, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The workerd processes this test started (children of this process). */
const workerd = () =>
  execSync(`pgrep -P ${process.pid} || true`)
    .toString()
    .split("\n")
    .filter(Boolean)
    .map(Number)
    .filter((pid) => {
      try {
        return readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd");
      } catch {
        return false;
      }
    });
const cpuTicks = (pid: number) => {
  const f = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1]!.split(" ");
  return Number(f[11]) + Number(f[12]);
};

describe("B3 in the Worker runtime: the project recovers on its own", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1000", EXECUTION_BACKOFF_BASE_MS: "3000", EXECUTION_BACKOFF_MAX_MS: "3000" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  const inspect = async () => adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" });
  const bookings = async (key: string) => ((await inspect()).bookings as Json[]).filter((b) => b.key === key);
  const row = async (key: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
  let day = 600;
  const accept = async () => {
    const agent = await Agent.issue(pl);
    day += 5;
    const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0, checkIn: future(day), checkOut: future(day + 2) });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    return j.reserve.json.result.commitment.key as string;
  };

  it("p5 R2: the runtime is killed (SIGKILL) right after the acceptance's answer; after a restart, with no request to the project, the effect happens once", async () => {
    const key = await accept();
    const pids = workerd();
    expect(pids.length).toBeGreaterThan(0);
    for (const pid of pids) process.kill(pid, "SIGKILL");
    await sleep(300);
    await w.restart();
    const seen = await until(() => bookings(key), (b) => b.length > 0, 15_000);
    expect(seen, "no effect at the adapter while the project was sent nothing").toHaveLength(1);
    const done = await until(() => row(key), (r) => r?.status === "succeeded", 10_000);
    expect(done).toMatchObject({ status: "succeeded", dispatch: { state: "done", attempts: 1 } });
    expect(await bookings(key)).toHaveLength(1);
  }, 80_000);

  it("p8: the first attempt reaches no adapter; the retry runs after its backoff with no request to the project", async () => {
    const key = await accept();
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "unavailable", delayMs: 0 });
    await sleep(2_200); // the first attempt ran at about 1 s and found the adapter unreachable
    expect(await bookings(key)).toEqual([]);
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "delay-before-effect", delayMs: 0 });
    const seen = await until(() => bookings(key), (b) => b.length > 0, 9_000);
    expect(seen, "the retry did not run while the project was sent nothing").toHaveLength(1);
    const done = await until(() => row(key), (r) => r?.status === "succeeded", 10_000);
    expect(done).toMatchObject({ status: "succeeded", dispatch: { state: "done", attempts: 2 } });
  }, 60_000);

  it("p5 R4: an invalid execution setting with a row queued fails closed: nothing is sent and the runtime stays idle; a corrected setting resumes", async () => {
    const key = await accept();
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_LEASE_MS: "not-a-number" });
    // One read wakes the object: its constructor re-arms from the outbox, with the invalid setting.
    const first = await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"));
    expect(first.status).toBe(200);
    await sleep(1_500);
    const pid = workerd()[0]!;
    const logsBefore = w.a.logs.length;
    const c0 = cpuTicks(pid);
    await sleep(3_000);
    const busy = cpuTicks(pid) - c0;
    const window = w.a.logs.slice(logsBefore);
    // The reviewed source re-armed for "now" on every run: 45 CPU ticks in these 3 s against 0 when idle.
    expect(window.filter((l) => l.includes('"op":"execution.config"'))).toEqual([]);
    expect(busy).toBeLessThan(10);
    expect(await bookings(key)).toEqual([]);
    expect(await row(key)).toMatchObject({ status: "pending", dispatch: { state: "queued", attempts: 0 } });
    expect(w.a.logs.some((l) => l.includes('"op":"execution.config"') && l.includes('"code":"invalid"'))).toBe(true);
    await w.restart();
    await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"));
    const seen = await until(() => bookings(key), (b) => b.length > 0, 10_000);
    expect(seen).toHaveLength(1);
  }, 80_000);
});
