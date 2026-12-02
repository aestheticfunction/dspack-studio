/**
 * S2b review, B1: a person's settlement is authorized before anything reaches the adapter.
 *
 * Before the remediation, the settlement route fenced the key at the adapter in its preparation, before the commit
 * that re-checked the person and the request; a refused request could therefore cancel a legitimate commitment, with
 * no actor recorded (the review's probes p1-settle and p3-core, preserved in docs/repositioning/s2b/review/probes).
 *
 * Now: a strict request; one commit that re-checks the person's standing, the commitment, the status they saw, and
 * that no other settlement is open, and records a durable settlement intent with its actor; then, for that intent only,
 * the adapter (a fence for `failed`, a read for `succeeded`); then one commit that applies the evidence. Each case here
 * places a decision, a crash or a dispatch at an exact point, over the object's core in Node's SQLite (test/core.ts),
 * with the synthetic adapters in memory.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "./core";
import { hex } from "./harness";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

const settle = (s: Project, who: Project["owner"], key: string, body: unknown) => s.call(who, "commitment-settle", body, { params: { key } });
const outbox = (s: Project, key: string) => s.sqlite.prepare(`SELECT state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`).get(key) as Json;
const settlements = (s: Project) => s.sqlite.prepare(`SELECT key, requested, expected_status, actor_id, state, evidence, attempts FROM settlements ORDER BY authorized_seq`).all() as Json[];
const history = (s: Project, key: string) => (s.sqlite.prepare(`SELECT status, source, evidence, actor_id FROM commitment_history WHERE key = ? ORDER BY seq, rowid`).all(key) as Json[]).map((h) => `${h.status}:${h.source}:${h.evidence ?? ""}:${h.actor_id ?? ""}`);
const personAudit = (s: Project) => (s.sqlite.prepare(`SELECT op, actor_id, subject_id, outcome_code FROM audit WHERE op LIKE 'commitment.settle%' ORDER BY seq`).all() as Json[]).map((a) => `${a.op}:${a.outcome_code}:${a.actor_id}`);
const hotel = (s: Project) => [...s.adapters.instances.entries()].find(([n]) => n.endsWith(":hotel"))?.[1];
const effects = (s: Project) => (hotel(s)?.sqlite.prepare(`SELECT key, state FROM effects ORDER BY seq`).all() ?? []) as Json[];
const never = () => new Promise<never>(() => {});

/**
 * Every call the project makes to an adapter, in order, with a hook before it reaches the adapter and after the adapter
 * has answered (before the answer returns to the project). A hook can hold the call, or never return (a crash there).
 */
function tap(s: Project) {
  const ns = s.adapters as any;
  const get = ns.get.bind(ns);
  const calls: string[] = [];
  const hooks: { before?: (op: string) => Promise<unknown> | unknown; after?: (op: string) => Promise<unknown> | unknown } = {};
  ns.get = (id: unknown) => {
    const stub = get(id);
    return {
      fetch: async (u: string, init?: RequestInit) => {
        const op = JSON.parse(String(init?.body)).op as string;
        if (op !== "control") calls.push(op);
        await hooks.before?.(op);
        const r = await stub.fetch(u, init);
        await hooks.after?.(op);
        return r;
      },
    };
  };
  return { calls, hooks };
}

/** An accepted hotel commitment, queued and not yet dispatched: the adapter has never seen its key. */
async function accepted(s: Project, days = 50) {
  const cred = await s.credential();
  const j = await toConfirmation(s, cred.principal, { days });
  const r = await submit(s, cred.principal, j.session, j.reserve);
  expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  const key = (r.result as Json).commitment.key as string;
  expect(outbox(s, key)).toMatchObject({ state: "queued", attempts: 0 });
  expect(effects(s).filter((e) => e.key === key)).toEqual([]);
  return { cred, j, key };
}

describe("B1: a request refused before its authorization touches neither the adapter nor the commitment", () => {
  // The review's five refused requests (p1-settle), and the other ways a request can fail before an intent exists.
  const cases: Array<[string, unknown, Json, ((s: Project) => Promise<Project["owner"]>)?]> = [
    ["a stale expectedStatus (says unknown, is pending)", { status: "failed", expectedStatus: "unknown" }, { code: "conflict", fields: [{ field: "expectedStatus", code: "mismatch" }] }],
    ["an invalid outcome string", { status: "bogus", expectedStatus: "pending" }, { code: "invalid-outcome" }],
    ["the outcome 'unknown'", { status: "unknown", expectedStatus: "pending" }, { code: "invalid-outcome" }],
    ["the outcome 'pending' (no change)", { status: "pending", expectedStatus: "pending" }, { code: "invalid-outcome" }],
    ["an expectedStatus that is no status", { status: "failed", expectedStatus: "queued" }, { code: "invalid-request", fields: [{ field: "expectedStatus", code: "range" }] }],
    ["no expectedStatus", { status: "failed" }, { code: "invalid-request", fields: [{ field: "expectedStatus", code: "required" }] }],
    [
      "a non-approver",
      { status: "failed", expectedStatus: "pending" },
      { code: "forbidden" },
      async (s) => {
        const viewer = s.person(hex());
        await s.call(s.admin, "grant-role", { role: "viewer" }, { params: { person: viewer.personId }, target: { personId: viewer.personId, epoch: 1, status: "active" } });
        return viewer;
      },
    ],
    [
      "an approver whose role was revoked before the request",
      { status: "failed", expectedStatus: "pending" },
      { code: "forbidden" },
      async (s) => {
        const r = await s.call(s.admin, "revoke-role", undefined, { params: { person: s.owner.personId, role: "approver" } });
        expect(r.ok).toBe(true);
        return s.owner;
      },
    ],
  ];
  for (const [what, body, refusal, who] of cases) {
    it(what, async () => {
      const s = await project(real);
      const { key } = await accepted(s);
      const t = tap(s);
      const before = outbox(s, key);
      const person = who ? await who(s) : s.owner;
      const r = await settle(s, person, key, body);
      expect(r.refusal).toMatchObject(refusal);
      // Nothing reached the adapter; the commitment, its queue row and the settlement record are exactly as they were.
      expect(t.calls).toEqual([]);
      expect(effects(s)).toEqual([]);
      expect(outbox(s, key)).toEqual(before);
      expect(s.commitments()[0]).toMatchObject({ key, status: "pending" });
      expect(settlements(s)).toEqual([]);
      // The refusal is audited, under the person who asked.
      expect(personAudit(s)).toEqual([`commitment.settle:${(refusal as Json).code}:${person.personId}`]);
      // The queued dispatch is unaffected: it succeeds as accepted.
      await s.core.alarm();
      expect(s.commitments()[0].status).toBe("succeeded");
      expect(history(s, key)).toEqual(["pending:acceptance::", "succeeded:adapter:succeeded:"]);
      expect(t.calls).toEqual(["invoke"]);
    });
  }

  it("a final outcome: refused before the adapter, and never changes", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
    const t = tap(s);
    for (const expectedStatus of ["pending", "unknown", "succeeded", "failed"]) {
      expect((await settle(s, s.owner, key, { status: "failed", expectedStatus })).refusal).toEqual({ code: "conflict", detail: { reason: "status" } });
    }
    expect(t.calls).toEqual([]);
    expect(history(s, key)).toEqual(["pending:acceptance::", "succeeded:adapter:succeeded:"]);
    expect(settlements(s)).toEqual([]);
  });

  it("an unknown key: refused before the adapter", async () => {
    const s = await project(real);
    await accepted(s);
    const t = tap(s);
    expect((await settle(s, s.owner, "surface-" + "0".repeat(32) + "/reserve/reserve", { status: "failed", expectedStatus: "pending" })).refusal).toEqual({ code: "unknown-key" });
    expect(t.calls).toEqual([]);
  });
});

describe("B1: an authorized intent, then the adapter, then the outcome its evidence supports", () => {
  it("failed on a queued commitment: the intent, then the fence, then the person's outcome with its actor", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
    expect(r.result).toMatchObject({ accepted: true, key, requested: "failed", outcome: "applied", status: "failed", evidence: "fenced" });
    expect(t.calls).toEqual(["fence"]);
    expect(effects(s)).toEqual([{ key, state: "fenced" }]);
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    expect(settlements(s)).toEqual([{ key, requested: "failed", expected_status: "pending", actor_id: s.owner.personId, state: "applied", evidence: "fenced", attempts: 0 }]);
    expect(personAudit(s)).toEqual([`commitment.settle:ok:${s.owner.personId}`, `commitment.settle.finalize:applied:${s.owner.personId}`]);
    expect(outbox(s, key)).toMatchObject({ state: "done", last_code: "settled" });
    // The dispatch it settled never runs.
    await s.core.alarm();
    expect(t.calls).toEqual(["fence"]);
  });

  it("the review's 'succeeded with no evidence' case: an authorized read-only intent, no effect, and the dispatch still succeeds", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    const r = await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" });
    // Not reported as refused: the intent was authorized, and it found no evidence. Nothing changed.
    expect(r.result).toMatchObject({ accepted: true, outcome: "no-evidence", status: "pending", evidence: "never-seen" });
    expect(t.calls).toEqual(["status"]);
    expect(effects(s)).toEqual([]);
    expect(outbox(s, key)).toMatchObject({ state: "queued", attempts: 0 });
    expect(settlements(s)).toMatchObject([{ requested: "succeeded", state: "no-evidence", actor_id: s.owner.personId }]);
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
    expect(history(s, key)).toEqual(["pending:acceptance::", "succeeded:adapter:succeeded:"]);
  });

  it("an ambiguous outcome stays unknown and locked: neither outcome has evidence", async () => {
    const s = await project(real, { execution: { EXECUTION_BACKOFF_BASE_MS: "60000", EXECUTION_BACKOFF_MAX_MS: "60000" } });
    const { cred, key, j } = await accepted(s);
    const name = [...s.adapters.instances.keys()][0] ?? `${s.tenantId}:${s.projectId}:hotel`;
    const control = (c: Json) => s.adapters.get(s.adapters.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name, op: "control", control: c }) });
    await control({ op: "fault", key, mode: "in-progress" });
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("unknown");
    for (const status of ["failed", "succeeded"]) {
      const r = await settle(s, s.owner, key, { status, expectedStatus: "unknown" });
      expect(r.result).toMatchObject({ accepted: true, outcome: "no-evidence", status: "unknown", evidence: "in-progress" });
    }
    expect(s.commitments()[0].status).toBe("unknown");
    expect(settlements(s).map((x) => x.state)).toEqual(["no-evidence", "no-evidence"]);
    // Still locked: the session cannot move on while the outcome is open, and the operation's lock is held.
    const fresh = await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-results"], data: j.data }, { params: { session: j.session } });
    expect(fresh.refusal).toEqual({ code: "outcome-pending" });
    expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM commitments WHERE operation_id = ? AND status IN ('pending', 'unknown', 'succeeded')`).get(s.commitments()[0].operation_id)).toEqual({ n: 1 });
  });

  it("the approver's role is revoked after the intent was accepted: the intent completes, attributed to them", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    let revoked: { ok: boolean } | null = null;
    t.hooks.before = async (op) => {
      if (op === "fence" && !revoked) revoked = await s.call(s.admin, "revoke-role", undefined, { params: { person: s.owner.personId, role: "approver" } });
    };
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    expect(revoked!.ok).toBe(true);
    // The authorization commit is the ordering point: the revocation came after it.
    expect(r.result).toMatchObject({ accepted: true, outcome: "applied", status: "failed" });
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    expect(personAudit(s)).toEqual([`commitment.settle:ok:${s.owner.personId}`, `commitment.settle.finalize:applied:${s.owner.personId}`]);
    // A new request by the same person is refused now, before the adapter.
    const { key: other } = await accepted(s, 60);
    t.calls.length = 0;
    expect((await settle(s, s.owner, other, { status: "failed", expectedStatus: "pending" })).refusal).toEqual({ code: "forbidden" });
    expect(t.calls).toEqual([]);
  });

  it("two settlements at once: one intent, the other refused before the adapter; one outcome by a person", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    const rs = await Promise.all([settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" }), settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" })]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(rs.find((r) => !r.ok)!.refusal).toEqual({ code: "conflict", detail: { reason: "settlement" } });
    expect(settlements(s)).toHaveLength(1);
    expect(t.calls).toHaveLength(1);
    expect(history(s, key).filter((h) => h.includes(":person:"))).toHaveLength(1);
  });

  it("racing the dispatch, the dispatch's effect first: the intent finds the effect and the outcome is the adapter's", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let reached!: () => void;
    const atAdapter = new Promise<void>((r) => (reached = r));
    t.hooks.after = async (op) => {
      if (op === "invoke") {
        reached();
        await held;
      }
    };
    const dispatch = s.core.alarm();
    await atAdapter; // the effect is recorded at the adapter; its answer has not reached the project
    t.hooks.after = undefined;
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    expect(r.result).toMatchObject({ accepted: true, outcome: "no-evidence", evidence: "succeeded" });
    release();
    await dispatch;
    expect(s.commitments()[0].status).toBe("succeeded");
    expect(effects(s)).toEqual([{ key, state: "succeeded" }]);
    expect(history(s, key).filter((h) => /^(succeeded|failed):/.test(h))).toEqual(["succeeded:adapter:succeeded:"]);
  });

  it("racing the dispatch, the fence first: the dispatch meets the fence, and the outcome is the person's", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let reached!: () => void;
    const atAdapter = new Promise<void>((r) => (reached = r));
    t.hooks.after = async (op) => {
      if (op === "fence") {
        reached();
        await held;
      }
    };
    const pending = settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    await atAdapter; // fenced at the adapter; the settlement has not finalized
    t.hooks.after = undefined;
    await s.core.alarm(); // the dispatch is answered "fenced"
    expect(s.commitments()[0].status).toBe("failed");
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    release();
    const r = await pending;
    expect(r.result).toMatchObject({ accepted: true, outcome: "applied", status: "failed" });
    expect(history(s, key).filter((h) => /^(succeeded|failed):/.test(h))).toHaveLength(1);
    expect(settlements(s)).toMatchObject([{ state: "applied", actor_id: s.owner.personId }]);
  });
});

describe("B1: recovery between the steps", () => {
  const LEASE = { EXECUTION_LEASE_MS: "300" };
  const pastLease = () => new Promise((r) => setTimeout(r, 350));

  it("a crash after the intent was accepted, before the adapter: the alarm fences and finalizes, attributed to the person", async () => {
    const s = await project(real, { execution: LEASE });
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.before = (op) => (op === "fence" ? never() : undefined);
    void settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    await vi.waitFor(() => expect(t.calls).toEqual(["fence"]));
    expect(effects(s)).toEqual([]);
    expect(settlements(s)).toMatchObject([{ state: "authorized", actor_id: s.owner.personId }]);
    // The object is gone; a new one serves the same storage.
    t.hooks.before = undefined;
    const core = s.restart();
    await pastLease();
    await core.alarm();
    expect(s.commitments()[0].status).toBe("failed");
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    expect(settlements(s)).toMatchObject([{ state: "applied", attempts: 1 }]);
    expect(t.calls).toEqual(["fence", "fence"]);
    // The settled dispatch never ran, and a second run changes nothing.
    await pastLease();
    await core.alarm();
    expect(t.calls).toEqual(["fence", "fence"]);
    expect(history(s, key)).toHaveLength(2);
  });

  it("a crash after the fence, before the finalization: the alarm fences again (idempotent) and finalizes once", async () => {
    const s = await project(real, { execution: LEASE });
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.after = (op) => (op === "fence" ? never() : undefined);
    void settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    await vi.waitFor(() => expect(effects(s)).toEqual([{ key, state: "fenced" }]));
    expect(s.commitments()[0].status).toBe("pending");
    t.hooks.after = undefined;
    const core = s.restart();
    await pastLease();
    await core.alarm();
    expect(s.commitments()[0].status).toBe("failed");
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    expect(personAudit(s)).toEqual([`commitment.settle:ok:${s.owner.personId}`, `commitment.settle.finalize:applied:${s.owner.personId}`]);
    expect(effects(s)).toEqual([{ key, state: "fenced" }]);
  });

  it("a crash after the fence, and the dispatch reaches the fence before the intent is recovered: the same outcome, the person's", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.after = (op) => (op === "fence" ? never() : undefined);
    void settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    await vi.waitFor(() => expect(effects(s)).toEqual([{ key, state: "fenced" }]));
    t.hooks.after = undefined;
    const core = s.restart();
    await core.alarm(); // the intent's lease (30 s) has not expired; the queued dispatch runs and is answered "fenced"
    expect(t.calls).toEqual(["fence", "invoke"]);
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
    expect(settlements(s)).toMatchObject([{ state: "applied", evidence: "fenced" }]);
    expect(personAudit(s)).toEqual([`commitment.settle:ok:${s.owner.personId}`, `commitment.settle.finalize:applied:${s.owner.personId}`]);
  });

  it("an adapter that cannot be reached: the intent is accepted, reported pending, and completed later", async () => {
    const s = await project(real, { execution: LEASE });
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.before = (op) => {
      if (op === "fence") throw new Error("unreachable");
    };
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    // Accepted, not refused; not yet final.
    expect(r.result).toMatchObject({ accepted: true, outcome: "pending", status: "pending" });
    expect(effects(s)).toEqual([]);
    // Another settlement is refused while this one is open.
    expect((await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" })).refusal).toEqual({ code: "conflict", detail: { reason: "settlement" } });
    t.hooks.before = undefined;
    await pastLease();
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("failed");
    expect(history(s, key)).toEqual(["pending:acceptance::", `failed:person:fenced:${s.owner.personId}`]);
  });

  it("an intent whose commitment reached a final outcome meanwhile is superseded, and changes nothing", async () => {
    const s = await project(real, { execution: LEASE });
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.before = (op) => (op === "status" ? never() : undefined);
    void settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" });
    await vi.waitFor(() => expect(t.calls).toEqual(["status"]));
    t.hooks.before = undefined;
    const core = s.restart();
    // The intent's lease has not expired: the dispatch runs first and succeeds.
    await core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
    await pastLease();
    await core.alarm();
    expect(settlements(s)).toMatchObject([{ state: "superseded", evidence: "succeeded" }]);
    expect(history(s, key)).toEqual(["pending:acceptance::", "succeeded:adapter:succeeded:"]);
  });

  it("only an open intent reaches the adapter: completing a closed one again asks nothing and answers what it became", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    const first = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    expect(first.result).toMatchObject({ outcome: "applied", status: "failed" });
    const [{ settlement_id }] = s.sqlite.prepare(`SELECT settlement_id FROM settlements`).all() as Json[];
    const t = tap(s);
    // The request's own completion and the alarm's can both reach this point for one intent; the later one asks nothing.
    const again = await (s.core as any).exec.settlementComplete(settlement_id);
    expect(t.calls).toEqual([]);
    expect(again).toMatchObject({ key, requested: "failed", outcome: "applied", status: "failed", evidence: "fenced" });
    expect(effects(s)).toEqual([{ key, state: "fenced" }]);
  });
});

describe("B1: the settlement record in storage", () => {
  it("is forward-only: one open intent per commitment; actor, request and order never change; a closed one never reopens; never deleted", async () => {
    const s = await project(real);
    const { key } = await accepted(s);
    expect((await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" })).ok).toBe(true);
    const [row] = s.sqlite.prepare(`SELECT settlement_id FROM settlements`).all() as Json[];
    const id = row!.settlement_id as string;
    const refused = (sql: string, ...params: Array<string | number>) => {
      try {
        s.sqlite.prepare(sql).run(...params);
        return "applied";
      } catch (error) {
        return "refused";
      }
    };
    expect(refused(`UPDATE settlements SET state = 'authorized' WHERE settlement_id = ?`, id)).toBe("refused");
    expect(refused(`UPDATE settlements SET actor_id = 'someone-else' WHERE settlement_id = ?`, id)).toBe("refused");
    expect(refused(`UPDATE settlements SET requested = 'failed' WHERE settlement_id = ?`, id)).toBe("refused");
    expect(refused(`DELETE FROM settlements WHERE settlement_id = ?`, id)).toBe("refused");
    const insert = `INSERT INTO settlements (settlement_id, key, requested, expected_status, actor_id, authorized_seq, lease_until_ms, attempts, state) VALUES (?, ?, 'failed', 'pending', ?, 999, 0, 0, 'authorized')`;
    expect(refused(insert, "a".repeat(32), key, s.owner.personId)).toBe("applied");
    // A second open intent for the same commitment is refused by the store itself.
    expect(refused(insert, "b".repeat(32), key, s.owner.personId)).toBe("refused");
    expect(refused(`INSERT INTO settlements (settlement_id, key, requested, expected_status, actor_id, authorized_seq, lease_until_ms, attempts, state) VALUES (?, ?, 'pending', 'pending', ?, 1000, 0, 0, 'authorized')`, "c".repeat(32), key, s.owner.personId)).toBe("refused");
    expect(refused(`UPDATE settlements SET attempts = 0 WHERE settlement_id = ? AND attempts = 0`, "a".repeat(32))).toBe("applied");
    expect(refused(`UPDATE settlements SET attempts = 2 WHERE settlement_id = ?`, "a".repeat(32))).toBe("applied");
    expect(refused(`UPDATE settlements SET attempts = 1 WHERE settlement_id = ?`, "a".repeat(32))).toBe("refused");
    // An open intent keeps its actor, request and order too.
    expect(refused(`UPDATE settlements SET actor_id = 'someone-else' WHERE settlement_id = ?`, "a".repeat(32))).toBe("refused");
    expect(refused(`UPDATE settlements SET requested = 'succeeded' WHERE settlement_id = ?`, "a".repeat(32))).toBe("refused");
    expect(refused(`UPDATE settlements SET authorized_seq = 1 WHERE settlement_id = ?`, "a".repeat(32))).toBe("refused");
  });
});
