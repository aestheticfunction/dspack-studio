/**
 * S2b, deterministically: an action's acceptance is held between its preparation (which computes the governed pins)
 * and its commit, and in that gap another decision commits: a withdrawal, a publication's revocation, the credential's
 * revocation, a newer toolchain epoch, or a competing acceptance of the same business operation. The commit must see
 * each. In the other order, the acceptance commits first: the commitment is a durable fact, dispatched and settled
 * whatever happens after it (O6, decision 176). And a pending transition stops new authority while recovery continues.
 *
 * Run over the object's core in Node's SQLite (test/core.ts), with the synthetic adapters in memory.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { gated, realEngine } from "./core";
import { future } from "./s2b";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

describe("acceptance held between its preparation and its commit: what commits in the gap is seen", () => {
  const cases: Array<[string, (s: Project, cred: { credentialId: string }) => Promise<unknown>, Json]> = [
    ["a withdrawal", (s) => s.call(s.owner, "withdraw", { definitionSha256: s.refs["hotel-results"].definitionSha256, reasonCode: "safety" }, { params: { composition: "hotel-results", version: 3 } }), { code: "withdrawn", detail: { reason: "withdrawn" } }],
    ["the publication's revocation", (s) => s.call(s.owner, "unpublish", undefined, { params: { publication: s.publications["hotel-results"] } }), { code: "not-published" }],
    ["the credential's revocation", (s, cred) => s.call(s.owner, "credential-revoke", undefined, { params: { credential: cred.credentialId } }), { code: "unauthenticated" }],
    [
      "a newer toolchain epoch",
      async (s) => {
        s.setEpoch(2);
        return s.call(s.owner, "definitions", undefined);
      },
      { code: "authority-unavailable" },
    ],
  ];

  for (const [what, act, refusal] of cases) {
    it(`${what} in the gap refuses the acceptance; nothing is committed`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const held = g.hold();
      const pending = submit(s, cred.principal, j.session, j.reserve);
      await held.reached;
      const r = (await act(s, cred)) as { ok: boolean };
      expect(r.ok).toBe(true);
      held.release();
      expect((await pending).refusal).toEqual(refusal);
      expect(s.commitments()).toEqual([]);
      expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM execution_outbox`).get()).toEqual({ n: 0 });
    });

    it(`the other order: accepted first, then ${what}; the commitment is still dispatched and succeeds (O6)`, async () => {
      const g = gated(real);
      const s = await project(g.engine);
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal);
      const held = g.hold();
      const pending = submit(s, cred.principal, j.session, j.reserve);
      await held.reached;
      held.release();
      const accepted = await pending;
      expect(accepted.ok, JSON.stringify(accepted.refusal)).toBe(true);
      expect(((await act(s, cred)) as { ok: boolean }).ok).toBe(true);
      // Dispatch depends on no credential, publication, approval or epoch: the commitment is already a fact.
      await s.core.alarm();
      expect(s.commitments().map((c) => c.status)).toEqual(["succeeded"]);
      const history = s.sqlite.prepare(`SELECT status, source FROM commitment_history ORDER BY id`).all();
      expect(history).toEqual([
        { status: "pending", source: "acceptance" },
        { status: "succeeded", source: "adapter" },
      ]);
    });
  }

  it("a competing acceptance of the same booking from another credential commits in the gap: the held one is a duplicate of the operation", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const a = await s.credential();
    const b = await s.credential();
    const ja = await toConfirmation(s, a.principal);
    const jb = await toConfirmation(s, b.principal);
    // The same normalised details: the same server-owned booking intent, whoever asked.
    expect(jb.held.intentId).toBe(ja.held.intentId);
    const held = g.hold();
    const pending = submit(s, a.principal, ja.session, ja.reserve);
    await held.reached;
    const winner = await submit(s, b.principal, jb.session, jb.reserve);
    expect(winner.ok, JSON.stringify(winner.refusal)).toBe(true);
    held.release();
    // Another session's commitment: its key and status are not disclosed.
    expect((await pending).refusal).toEqual({ code: "duplicate", detail: { reason: "operation" } });
    expect(s.commitments()).toHaveLength(1);
  });

  it("the same message twice, the second committing in the first's gap: one commitment, and the retry is told its key", async () => {
    const g = gated(real);
    const s = await project(g.engine);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    const held = g.hold();
    const first = submit(s, a.principal, j.session, j.reserve);
    await held.reached;
    const second = await submit(s, a.principal, j.session, j.reserve);
    expect(second.ok).toBe(true);
    held.release();
    const key = (second.result as Json).commitment.key;
    expect((await first).refusal).toEqual({ code: "duplicate", detail: { reason: "accepted-here", key, status: "pending" } });
    expect(s.commitments()).toHaveLength(1);
  });
});

describe("a pending toolchain transition stops new authority; stopping, reads and recovery continue", () => {
  it("refuses opening a session, issuing a surface and consequential acceptance; allows a non-consequential action, a tool, a read, ending a session and dispatch", async () => {
    const s = await project(real);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    // An accepted commitment from before the transition.
    const other = await s.credential();
    const k = await toConfirmation(s, other.principal);
    void k;
    s.setTransition(true);
    const at = { params: { session: j.session } };
    expect((await s.call(a.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"]] })).refusal).toEqual({ code: "authority-unavailable" });
    expect((await s.call(a.principal(), "surface-issue", { reference: s.refs["hotel-results"], data: {} }, at)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await submit(s, a.principal, j.session, j.reserve)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await submit(s, a.principal, j.session, j.back)).ok).toBe(true);
    expect((await s.call(a.principal(), "tool-call", { destination: "Porto", checkIn: future(10), checkOut: future(12), guests: 1 }, { params: { session: j.session, tool: "search_hotels" } })).ok).toBe(true);
    expect((await s.call(a.principal(), "completeness-read", undefined, at)).ok).toBe(true);
    expect((await s.call(a.principal(), "session-end", undefined, at)).ok).toBe(true);
    expect(s.commitments()).toEqual([]);
  });

  it("a commitment accepted before the transition is dispatched during it", async () => {
    const s = await project(real);
    const a = await s.credential();
    const j = await toConfirmation(s, a.principal);
    expect((await submit(s, a.principal, j.session, j.reserve)).ok).toBe(true);
    s.setTransition(true);
    await s.core.alarm();
    expect(s.commitments().map((c) => c.status)).toEqual(["succeeded"]);
  });
});

describe("one alarm serves both outboxes, alternating which goes first, each bounded (decision 184)", () => {
  it("with directory index writes and six commitments due, each run takes at most five commitments and still attempts the index", async () => {
    const s = await project(real);
    // A directory index write that fails, and stays due.
    s.dir.state.failing = true;
    await s.credential();
    const indexAttempts = () => (s.sqlite.prepare(`SELECT MAX(attempts) AS n FROM index_outbox WHERE state = 'pending'`).get() as Json).n as number;
    const before = indexAttempts();
    expect(before).toBeGreaterThan(0);
    s.dir.state.failing = false;
    // Six reservations, accepted and queued.
    for (let i = 0; i < 6; i++) {
      const a = await s.credential();
      const j = await toConfirmation(s, a.principal, { hotel: i % 3, days: 60 + 10 * i });
      expect((await submit(s, a.principal, j.session, j.reserve)).ok).toBe(true);
    }
    s.dir.state.failing = true;
    // Make the index row due now, as its backoff would.
    s.sqlite.exec(`UPDATE index_outbox SET next_attempt_ms = 0 WHERE state = 'pending'`);
    const turn = () => (s.sqlite.prepare(`SELECT value FROM meta WHERE key = 'alarm_turn'`).get() as Json).value;
    const statuses = () => s.commitments().map((c) => c.status);
    const t0 = turn();
    await s.core.alarm();
    expect(turn()).not.toBe(t0);
    expect(statuses().filter((x) => x === "succeeded")).toHaveLength(5);
    expect(indexAttempts()).toBe(before + 1);
    s.sqlite.exec(`UPDATE index_outbox SET next_attempt_ms = 0 WHERE state = 'pending'`);
    await s.core.alarm();
    expect(turn()).toBe(t0);
    expect(statuses().filter((x) => x === "succeeded")).toHaveLength(6);
    expect(indexAttempts()).toBe(before + 2);
  });
});

