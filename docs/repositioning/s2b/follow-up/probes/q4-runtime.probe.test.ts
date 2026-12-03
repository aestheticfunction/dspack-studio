/** Follow-up review, B1 and B3 in the local Worker runtime (workerd). After each restart the project is sent nothing until stated. */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, future, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const workerd = () => execSync(`pgrep -P ${process.pid} || true`).toString().split("\n").filter(Boolean).map(Number).filter((pid) => { try { return readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd"); } catch { return false; } });
const kill = () => { const p = workerd(); for (const pid of p) process.kill(pid, "SIGKILL"); return p.length; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("Q4", () => {
  let w: World, pl: Pilot;
  let day = 300;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1000", EXECUTION_BACKOFF_BASE_MS: "4000", EXECUTION_BACKOFF_MAX_MS: "4000", EXECUTION_LEASE_MS: "1500" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));
  const inspect = () => adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" });
  const booking = async (key: string) => ((await inspect()).bookings as Json[]).filter((b) => b.key === key);
  const effect = async (key: string) => ((await inspect()).effects as Json[]).find((e) => e.key === key)?.state ?? "never-seen";
  const row = async (key: string) => ((await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[]).find((c) => c.key === key);
  const accept = async (env?: Json) => { const agent = await Agent.issue(pl); day += 5; const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0, checkIn: future(day), checkOut: future(day + 2) }); expect(j.reserve.status, j.reserve.text).toBe(200); return j.reserve.json.result.commitment.key as string; };
  const settle = (key: string, body: Json) => w.call(pl.owner, "POST", pl.t.path(pl.p, `commitments/${encodeURIComponent(key)}/settlement`), body);

  it("W1 hard kill AFTER a failed first attempt was recorded and its retry scheduled; restart; nothing sent to the project", async () => {
    const key = await accept();
    const t0 = Date.now();
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "unavailable", delayMs: 0 });
    await sleep(1_900); // the first attempt ran at about 1 s, found no adapter, and scheduled the retry 4 s later
    const killed = kill();
    await sleep(200);
    await w.restart();
    const restartedAt = Date.now() - t0;
    await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "fault", key, mode: "delay-before-effect", delayMs: 0 });
    const seen = await until(() => booking(key), (b) => b.length > 0, 15_000);
    const at = Date.now() - t0;
    const first = await row(key);
    const done = await until(() => row(key), (r) => r?.status === "succeeded", 8_000);
    console.info(`W1 killed ${killed} | restarted at ${restartedAt} ms | effect at the adapter with nothing sent to the project: ${seen.length === 1} at ${at} ms after acceptance | first read: ${JSON.stringify({ status: first?.status, dispatch: first?.dispatch })} | then: ${JSON.stringify({ status: done?.status, dispatch: done?.dispatch })} | bookings: ${(await booking(key)).length}`);
    expect(seen).toHaveLength(1);
  }, 90_000);

  it("W2 settlement in the runtime: 'succeeded' reads only; 'failed' fences once authorized; the people's list shows the intent and its actor", async () => {
    const a = await accept();
    const r1 = await settle(a, { status: "succeeded", expectedStatus: "pending" });
    const afterRead = await effect(a);
    const b = await accept();
    const r2 = await settle(b, { status: "failed", expectedStatus: "pending" });
    const afterFence = await effect(b);
    const rb = await row(b);
    const ra = await until(() => row(a), (r) => r?.status === "succeeded", 8_000);
    console.info(`W2 'succeeded' with no effect: ${r1.status} ${JSON.stringify({ outcome: r1.json.result?.outcome, status: r1.json.result?.status, evidence: r1.json.result?.evidence })} adapter then: ${afterRead} | later: ${ra?.status} settlement=${JSON.stringify(ra?.settlement && { requested: ra.settlement.requested, state: ra.settlement.state })} | 'failed': ${JSON.stringify({ outcome: r2.json.result?.outcome, status: r2.json.result?.status })} adapter: ${afterFence} list: ${rb?.status} settlement=${JSON.stringify(rb?.settlement && { requested: rb.settlement.requested, state: rb.settlement.state, actorIsOwner: rb.settlement.actorId === pl.owner.personId })} bookings for b: ${(await booking(b)).length}`);
    expect(afterRead).toBe("never-seen"); expect(afterFence).toBe("fenced"); expect(rb?.status).toBe("failed"); expect(ra?.status).toBe("succeeded");
  }, 60_000);

  it("W3 hard kill at several instants around a 'failed' settlement request; restart; silence; then the records", async () => {
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_FIRST_DISPATCH_MS: "60000" });
    const out: string[] = [];
    for (const delay of [0, 3, 6, 10, 15, 25, 60]) {
      const key = await accept();
      const sent = settle(key, { status: "failed", expectedStatus: "pending" }).then((r) => `${r.status} ${r.json?.result?.outcome ?? r.json?.refusal?.code ?? ""}`, () => "connection lost");
      await sleep(delay);
      kill();
      const answered = await Promise.race([sent, sleep(1500).then(() => "no answer")]);
      await sleep(150);
      await w.restart(undefined, { ...(w.env as Json), EXECUTION_FIRST_DISPATCH_MS: "60000" });
      const atRestart = await effect(key);
      await sleep(4_000); // silence: longer than the intent's lease (1.5 s)
      const silent = await effect(key);
      const r = await row(key);
      const verdict = (r?.status === "pending" && !r?.settlement && silent === "never-seen") ? "no intent, untouched" : (r?.status === "failed" && r?.settlement?.state === "applied" && silent === "fenced") ? "intent applied, fenced, failed" : "INCONSISTENT";
      out.push(`kill +${delay} ms: answer=${answered}; adapter at restart=${atRestart}, after 4 s silence=${silent}; commitment=${r?.status}; intent=${r?.settlement?.state ?? "none"} => ${verdict}`);
      expect(verdict).not.toBe("INCONSISTENT");
    }
    for (const o of out) console.info("W3", o);
  }, 240_000);

  it("W4 an invalid execution setting, then a corrected one: with nothing sent to the project at any point after the acceptance", async () => {
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_FIRST_DISPATCH_MS: "1000" });
    const key = await accept();
    kill();
    await sleep(200);
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_LEASE_MS: "not-a-number" });
    await sleep(5_000);
    const whileInvalid = await booking(key);
    const logged = w.a.logs.filter((l) => l.includes('"op":"execution.config"')).length;
    await w.restart(undefined, { ...(w.env as Json), EXECUTION_LEASE_MS: "1500" });
    const t0 = Date.now();
    const seen = await until(() => booking(key), (b) => b.length > 0, 80_000);
    console.info(`W4 while invalid (5 s): bookings ${whileInvalid.length}, 'execution.config' log lines ${logged} | after the corrected restart, nothing sent: effect ${seen.length === 1} after ${Date.now() - t0} ms | first read: ${JSON.stringify({ status: (await row(key))?.status })}`);
    expect(whileInvalid).toEqual([]);
  }, 200_000);
});
