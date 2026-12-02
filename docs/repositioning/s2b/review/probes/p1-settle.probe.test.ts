/**
 * Independent review probe (untracked; not part of the PR). Section 7: manual settlement and adapter fencing.
 * Question: can a settlement request that the authority REFUSES still fence (cancel) a legitimately accepted commitment?
 * Runtime: local Worker runtime (workerd via miniflare), real routes, the PR's own test helpers.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Agent, adapterControl, execWorld, HOTEL_REFS, hotelJourney, pilot, until, type Pilot } from "../test/s2b";
import type { World } from "../test/world";

type Json = Record<string, any>;
const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe("P1: a refused settlement and the adapter fence", () => {
  let w: World;
  let pl: Pilot;
  beforeAll(async () => {
    // The first dispatch waits 2.5 s: the commitment is accepted, pending, queued, and never yet seen by the adapter.
    w = await execWorld({ EXECUTION_FIRST_DISPATCH_MS: "2500" });
    pl = await pilot(w, HOTEL_REFS, ["0.9.1"]);
  }, 120_000);
  afterAll(() => w?.dispose({ remove: true }));

  const commitments = async () => (await w.call(pl.owner, "GET", pl.t.path(pl.p, "commitments"))).json.result.commitments as Json[];
  const row = async (key: string) => (await commitments()).find((c) => c.key === key);
  const inspect = () => adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" });
  const settle = (key: string, body: Json, who = pl.owner) => w.call(who, "POST", pl.t.path(pl.p, `commitments/${encodeURIComponent(key)}/settlement`), body);
  let day = 100;
  const accepted = async () => {
    const agent = await Agent.issue(pl);
    day += 5;
    const j = await hotelJourney(agent, pl, "0.9.1", { hotel: 0, checkIn: future(day), checkOut: future(day + 2) });
    expect(j.reserve.status, j.reserve.text).toBe(200);
    const key = j.reserve.json.result.commitment.key as string;
    expect(await row(key)).toMatchObject({ status: "pending", dispatch: { state: "queued", attempts: 0 } });
    expect((await inspect()).effects.find((e: Json) => e.key === key)).toBeUndefined();
    return { agent, j, key };
  };
  const outcome = async (label: string, agent: Agent, session: string, key: string, refusal: unknown) => {
    const fencedNow = (await inspect()).effects.find((e: Json) => e.key === key);
    const done = await until(() => row(key), (r) => r?.status === "succeeded" || r?.status === "failed", 12_000);
    const read = (await agent.commitment(session, key)).json.result;
    const history = (read.history as Json[]).map((h) => `${h.status}:${h.source}:${h.evidence ?? ""}:${h.actor ?? h.actorId ?? ""}`);
    const audit = (await w.call(pl.owner, "GET", pl.t.path(pl.p, "audit"))).json.result;
    const settleAudit = (audit.entries ?? audit.audit ?? []).filter((e: Json) => JSON.stringify(e).includes("settle")).map((e: Json) => `${e.op}:${e.outcome ?? e.outcomeCode ?? e.code}`);
    console.info(`P1 ${label}: refusal=${JSON.stringify(refusal)} adapterRowAfterRequest=${JSON.stringify(fencedNow?.state ?? null)} final=${done?.status} dispatch=${JSON.stringify(done?.dispatch)} history=${JSON.stringify(history)} settleAudit=${JSON.stringify(settleAudit.slice(-3))}`);
    return { fencedNow, done, history };
  };

  it("control: no settlement request -> dispatched and succeeded", async () => {
    const { agent, j, key } = await accepted();
    const o = await outcome("control", agent, j.session, key, null);
    expect(o.done?.status).toBe("succeeded");
  }, 40_000);

  it("negative control: a non-approver's request is refused and the adapter is not touched", async () => {
    const { agent, j, key } = await accepted();
    const viewer = await pl.t.person("viewer");
    await pl.t.grant(pl.p, viewer, "viewer");
    const r = await settle(key, { status: "failed", expectedStatus: "pending" }, viewer);
    expect(r.json.refusal).toEqual({ code: "forbidden" });
    const o = await outcome("viewer", agent, j.session, key, r.json.refusal);
    expect(o.fencedNow).toBeUndefined();
    expect(o.done?.status).toBe("succeeded");
  }, 40_000);

  const refusedCases: Array<[string, Json]> = [
    ["stale expectedStatus (says unknown, is pending)", { status: "failed", expectedStatus: "unknown" }],
    ["requested outcome 'succeeded' with no evidence", { status: "succeeded", expectedStatus: "pending" }],
    ["invalid outcome string", { status: "bogus", expectedStatus: "pending" }],
    ["outcome 'unknown'", { status: "unknown", expectedStatus: "pending" }],
    ["outcome 'pending' (no change)", { status: "pending", expectedStatus: "pending" }],
  ];
  for (const [label, body] of refusedCases) {
    it(`an approver's REFUSED request: ${label}`, async () => {
      const { agent, j, key } = await accepted();
      const r = await settle(key, body);
      expect(r.json.ok).toBe(false);
      const o = await outcome(label, agent, j.session, key, r.json.refusal);
      // Recorded, then asserted as the review's finding: the refused request left a durable fence, and the dispatch failed on it.
      expect(o.fencedNow?.state).toBe("fenced");
      expect(o.done?.status).toBe("failed");
    }, 40_000);
  }
});
