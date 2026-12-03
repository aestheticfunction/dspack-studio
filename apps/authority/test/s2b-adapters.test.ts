/**
 * S2b: the synthetic adapters, dispatch, reconciliation and recovery (decisions 179, 184 and 185), in the local Worker
 * runtime with real restarts. Each fault is set on the commitment's own key after its acceptance (the first dispatch
 * waits a moment) and is reachable only through the binding in tests. Exactly-once acceptance, operation uniqueness and
 * effect idempotency are checked separately: the adapter's own records show one effect per key.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, HOTEL_REFS, hotelJourney, pilot, press, until, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;

function suite(w: () => World, pl: () => Pilot) {
  const commitments = async (status?: string) => (await w().call(pl().owner, "GET", pl().t.path(pl().p, `commitments${status ? `?status=${status}` : ""}`))).json.result.commitments as Json[];
  const row = async (key: string) => (await commitments()).find((c) => c.key === key);
  const until_ = (key: string, done: (r: Json | undefined) => boolean, ms?: number) => until(() => row(key), done, ms);
  const fault = (key: string, mode: string, delayMs = 0) => adapterControl(w(), pl().t.tenantId, pl().p, "hotel", { op: "fault", key, mode, delayMs });
  const inspect = () => adapterControl(w(), pl().t.tenantId, pl().p, "hotel", { op: "inspect" });
  let day = 60;
  /** A reservation accepted, for booking details no other test uses. */
  const accepted = async () => {
    const agent = await Agent.issue(pl());
    day += 5;
    const j = await hotelJourney(agent, pl(), "0.9.1", { hotel: 0, checkIn: future(day), checkOut: future(day + 2) });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    return { agent, j, key: j.reserve.json.result.commitment.key as string };
  };
  const history = async (agent: Agent, session: string, key: string) => ((await agent.commitment(session, key)).json.result.history as Json[]).map((h) => `${h.status}:${h.source}`);
  const settle = (key: string, body: Json, who = pl().owner) => w().call(who, "POST", pl().t.path(pl().p, `commitments/${encodeURIComponent(key)}/settlement`), body);
  return { commitments, row, until_, fault, inspect, accepted, history, settle };
}

const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe("dispatch, reconciliation and recovery", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1200" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));
  const s = suite(() => w, () => pl);

  it("the same key never produces a second effect: invoked twice in turn, and twice at once", async () => {
    const call = async (key: string, intentId: string) => {
      const ns = (await w.a.mf.getDurableObjectNamespace("ADAPTERS")) as unknown as DurableObjectNamespace;
      const name = `${pl.t.tenantId}:${pl.p}:hotel`;
      const r = await ns.get(ns.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, op: "invoke", key, operation: { kind: "hotel.reserve", operationId: "a".repeat(64), entity: { intentId }, details: { intentId, hotelId: "h-101", checkIn: "2030-01-01", checkOut: "2030-01-03", guests: 2, nights: 2, total: 284, currency: "USD" } } }) });
      return (await r.json()) as Json;
    };
    const k1 = `surface-${"1".repeat(32)}/reserve/reserve`;
    const first = await call(k1, "1".repeat(32));
    const again = await call(k1, "1".repeat(32));
    expect(first.state).toBe("succeeded");
    expect(again).toEqual(first);
    const k2 = `surface-${"2".repeat(32)}/reserve/reserve`;
    await s.fault(k2, "delay-before-effect", 300);
    const both = await Promise.all([call(k2, "2".repeat(32)), call(k2, "2".repeat(32))]);
    expect(both.map((x) => x.state).sort()).toEqual(["in-progress", "succeeded"]);
    // The business uniqueness behind it: the same intent under another key is refused before any effect.
    const k3 = `surface-${"3".repeat(32)}/reserve/reserve`;
    expect(await call(k3, "1".repeat(32))).toEqual({ state: "failed-no-effect", code: "already-reserved" });
    const records = await s.inspect();
    expect(records.bookings.filter((b: Json) => [k1, k2, k3].includes(b.key))).toHaveLength(2);
    expect(records.effects.filter((e: Json) => [k1, k2].includes(e.key)).map((e: Json) => e.state)).toEqual(["succeeded", "succeeded"]);
  });

  it("a crash before dispatch: the accepted commitment survives the restart and is dispatched once", async () => {
    const { agent, j, key } = await s.accepted();
    await w.restart();
    const done = await s.until_(key, (r) => r?.status === "succeeded");
    expect(done).toMatchObject({ status: "succeeded", dispatch: { state: "done", attempts: 1 } });
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "succeeded:adapter"]);
    expect((await s.inspect()).bookings.filter((b: Json) => b.key === key)).toHaveLength(1);
  }, 60_000);

  it("the effect, then a crash before it is recorded: after the lease, the key is asked first and nothing runs twice", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "delay-after-effect", 4_000);
    await s.until_(key, (r) => r?.dispatch.state === "invoking");
    await w.restart();
    const done = await s.until_(key, (r) => r?.status === "succeeded", 15_000);
    expect(done?.status).toBe("succeeded");
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "succeeded:reconciliation"]);
    expect((await s.inspect()).effects.filter((e: Json) => e.key === key)).toHaveLength(1);
  }, 60_000);

  it("a lost answer: unknown, then reconciled by key", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "lose-response");
    await s.until_(key, (r) => r?.status === "succeeded");
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "unknown:adapter", "succeeded:reconciliation"]);
    expect((await s.inspect()).bookings.filter((b: Json) => b.key === key)).toHaveLength(1);
  }, 30_000);

  it("an answer later than the timeout is not evidence of failure: unknown, then reconciled", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "delay-after-effect", 600);
    await s.until_(key, (r) => r?.status === "succeeded");
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "unknown:adapter", "succeeded:reconciliation"]);
  }, 30_000);

  it("a late success: in progress at the adapter, unknown here, then succeeded when it finishes", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "delay-before-effect", 700);
    await s.until_(key, (r) => r?.status === "succeeded");
    const h = await s.history(agent, j.session, key);
    expect(h[0]).toBe("pending:acceptance");
    expect(h).toContain("unknown:adapter");
    expect(h[h.length - 1]).toBe("succeeded:reconciliation");
  }, 30_000);

  it("an answer about another entity is never success; the key's own record then settles it, and only that counts", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "wrong-entity");
    await s.until_(key, (r) => r?.status === "succeeded");
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "unknown:adapter", "succeeded:reconciliation"]);
    const c = (await agent.completeness(j.session)).json.result.completeness;
    expect(c).toMatchObject({ status: "completed", entity: { value: j.chosenId } });
    const reserved = c.requirements.find((q: Json) => q.id === "reserved");
    expect(reserved.met).toBe(true);
  }, 30_000);

  it("retry exhaustion: after eight attempts the row is dead, the commitment stays unknown, and the operation stays locked", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "in-progress");
    const dead = await s.until_(key, (r) => r?.dispatch.state === "dead", 20_000);
    expect(dead).toMatchObject({ status: "unknown", dispatch: { state: "dead", attempts: 8, lastCode: "in-progress" } });
    const h = await s.history(agent, j.session, key);
    expect(h[h.length - 1]).toBe("unknown:exhausted");
    // This session's surface waits for its outcome: it cannot be replaced (S0 6.2).
    expect((await agent.surface(j.session, j.refs[1]!, { ...j.found.json.result.result, confirmation: j.held.json.result.result.confirmation }, "confirm")).json.refusal).toEqual({ code: "outcome-pending" });
    // Another session, for the same booking: the operation is still locked.
    const other = await Agent.issue(pl);
    const again = await hotelJourney(other, pl, "0.9.1", { hotel: 0, checkIn: j.query.checkIn, checkOut: j.query.checkOut });
    expect(again.held.json.result.result.intentId).toBe(j.held.json.result.result.intentId);
    expect(again.reserve.json.refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
  }, 40_000);
});

describe("a person's settlement needs the adapter's evidence", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    // A long backoff: after its first attempt a commitment waits, unknown, for a person.
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "1200", EXECUTION_BACKOFF_BASE_MS: "60000", EXECUTION_BACKOFF_MAX_MS: "60000" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));
  const s = suite(() => w, () => pl);

  it("failed, with the fence's proof of no effect: the lock is released and a fresh attempt is accepted", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "unavailable");
    await s.until_(key, (r) => r?.status === "unknown");
    expect((await s.commitments("unknown")).map((c) => c.key)).toContain(key);
    const r = await s.settle(key, { status: "failed", expectedStatus: "unknown" });
    expect(r.status, r.text).toBe(200);
    expect(r.json.result).toMatchObject({ key, status: "failed", evidence: "fenced" });
    expect(await s.history(agent, j.session, key)).toEqual(["pending:acceptance", "unknown:adapter", "failed:person"]);
    expect((await s.inspect()).effects.find((e: Json) => e.key === key)).toMatchObject({ state: "fenced" });
    const fresh = await agent.surface(j.session, j.refs[1]!, { ...j.found.json.result.result, confirmation: j.held.json.result.result.confirmation }, "confirm");
    const retry = await agent.relay(j.session, press(fresh.json.result, "reserve"));
    expect(retry.json.result?.commitment).toMatchObject({ attempt: 2 });
  }, 30_000);

  it("succeeded, with the adapter's success for the commitment's own entity", async () => {
    const { agent, j, key } = await s.accepted();
    await s.fault(key, "lose-response");
    await s.until_(key, (r) => r?.status === "unknown");
    const r = await s.settle(key, { status: "succeeded", expectedStatus: "unknown" });
    expect(r.status, r.text).toBe(200);
    const read = (await agent.commitment(j.session, key)).json.result;
    expect(read).toMatchObject({ status: "succeeded", result: { hotelId: j.chosenId, status: "reserved" } });
    expect((await agent.completeness(j.session)).json.result.completeness.status).toBe("completed");
  }, 30_000);

  it("a person's word alone never settles: no evidence changes nothing; a moved status, a final outcome, or no approver role is refused", async () => {
    const { key } = await s.accepted();
    await s.fault(key, "in-progress");
    await s.until_(key, (r) => r?.status === "unknown");
    // In progress at the adapter: neither outcome has evidence. Each intent was authorized (B1), and changed nothing.
    for (const status of ["failed", "succeeded"]) {
      const r = await s.settle(key, { status, expectedStatus: "unknown" });
      expect(r.status, r.text).toBe(200);
      expect(r.json.result).toMatchObject({ accepted: true, key, requested: status, outcome: "no-evidence", status: "unknown", evidence: "in-progress" });
    }
    expect((await s.row(key))?.settlement).toMatchObject({ requested: "succeeded", state: "no-evidence" });
    expect((await s.settle(key, { status: "failed", expectedStatus: "pending" })).json.refusal).toEqual({ code: "conflict", fields: [{ field: "expectedStatus", code: "mismatch" }] });
    expect((await s.settle(key, { status: "pending", expectedStatus: "unknown" })).json.refusal).toEqual({ code: "invalid-outcome" });
    const viewer = await pl.t.person("viewer");
    await pl.t.grant(pl.p, viewer, "viewer");
    expect((await s.settle(key, { status: "failed", expectedStatus: "unknown" }, viewer)).json.refusal).toEqual({ code: "forbidden" });
    expect((await s.row(key))?.status).toBe("unknown");
    // A final outcome never changes.
    const { key: done } = await s.accepted();
    await s.until_(done, (r) => r?.status === "succeeded");
    expect((await s.settle(done, { status: "failed", expectedStatus: "succeeded" })).json.refusal).toEqual({ code: "conflict", detail: { reason: "status" } });
    // An agent's credential reaches no settlement route.
    const agent = await Agent.issue(pl);
    const r = await w.a.request("POST", pl.t.path(pl.p, `commitments/${encodeURIComponent(done)}/settlement`), { headers: { Authorization: `Bearer ${agent.text}` }, body: { status: "failed", expectedStatus: "succeeded" } });
    expect(r.json.refusal).toEqual({ code: "unauthenticated" });
  }, 40_000);
});
