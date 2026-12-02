/**
 * Independent review probe (untracked). Section 8: autonomous recovery, in the local Worker runtime (workerd).
 * The project object is NOT sent any request after the acceptance: the only observer is the synthetic adapter's own
 * object, read through its binding. A booking appearing there means the project's alarm ran on its own.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const workerd = () => execSync(`pgrep -P ${process.pid} || true`).toString().split("\n").filter(Boolean).map(Number).filter((pid) => { try { return readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd"); } catch { return false; } });
const cpuTicks = (pid: number) => { const f = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1]!.split(" "); return Number(f[11]) + Number(f[12]); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("P5: dispatch with no request after the acceptance", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "3000" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));
  const booking = async (key: string) => ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).find((b) => b.key === key);
  const row = async (key: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
  let day = 300;
  const accept = async () => {
    const agent = await Agent.issue(pl);
    day += 5;
    const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0, checkIn: future(day), checkOut: future(day + 2) });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    return j.reserve.json.result.commitment.key as string;
  };

  it("R1 no crash: accepted, then silence; the adapter shows the effect after the first-dispatch delay", async () => {
    const key = await accept();
    const t0 = Date.now();
    expect(await booking(key)).toBeUndefined();
    const b = await until(() => booking(key), (x) => !!x, 10_000);
    console.info("R1 effect seen at the adapter after ms:", Date.now() - t0, JSON.stringify(b));
    expect(b).toBeTruthy();
    expect((await row(key))?.status).toBe("succeeded");
  }, 40_000);

  it("R2 hard kill (SIGKILL) of the runtime right after the acceptance's answer, restart, then silence toward the project object", async () => {
    const key = await accept();
    const pids = workerd();
    for (const pid of pids) process.kill(pid, "SIGKILL");
    await sleep(300);
    await w.restart();
    const t0 = Date.now();
    const b = await until(() => booking(key), (x) => !!x, 15_000);
    console.info("R2 killed pids:", pids.length, "| effect at the adapter with NO request to the project after restart:", !!b, "after ms", Date.now() - t0);
    // Whatever was seen above, now wake the project with a read and look again.
    const first = await row(key);
    const done = await until(() => row(key), (x) => x?.status === "succeeded", 10_000);
    console.info("R2 first read after the silence:", JSON.stringify({ status: first?.status, dispatch: first?.dispatch }), "| then:", JSON.stringify({ status: done?.status, dispatch: done?.dispatch }), "| bookings for key:", ((await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" })).bookings as Json[]).filter((x) => x.key === key).length);
    expect(done?.status).toBe("succeeded");
  }, 80_000);

  it("R3 graceful restart right after the acceptance, then silence toward the project object", async () => {
    const key = await accept();
    await w.restart();
    const t0 = Date.now();
    const b = await until(() => booking(key), (x) => !!x, 15_000);
    console.info("R3 effect at the adapter with NO request to the project after a graceful restart:", !!b, "after ms", Date.now() - t0);
    const done = await until(() => row(key), (x) => x?.status === "succeeded", 10_000);
    expect(done?.status).toBe("succeeded");
  }, 80_000);

  it("R4 an invalid execution setting with a row queued: runtime CPU while nothing is asked of it", async () => {
    const idlePid = workerd()[0]!;
    const i0 = cpuTicks(idlePid);
    await sleep(3000);
    const idle = cpuTicks(idlePid) - i0;
    const key = await accept();
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_LEASE_MS: "not-a-number" });
    // One read wakes the object (its constructor re-arms from the outbox).
    const first = await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"));
    await sleep(3500);
    const pid = workerd()[0]!;
    const c0 = cpuTicks(pid);
    await sleep(3000);
    const busy = cpuTicks(pid) - c0;
    const r = await row(key);
    console.info("R4 read status:", first.status, "| CPU ticks in 3 s: idle world", idle, "| invalid setting with a queued row", busy, "| row:", JSON.stringify({ status: r?.status, dispatch: r?.dispatch }));
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_LEASE_MS: "400" });
  }, 80_000);
});
