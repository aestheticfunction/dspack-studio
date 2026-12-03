/**
 * S2b review, B3: the alarm keeps working when part of it fails.
 *
 * Before the remediation, one exception anywhere in an alarm run (a row, a queue, the re-arm) ended the run: the rows
 * after it were not attempted, nothing set the next alarm, and recovery depended on the platform's few retries of a
 * thrown handler (the review's probes p3-core section D, p5 and p6, preserved in docs/repositioning/s2b/review/probes).
 *
 * Now: each row's failure is its own (storage damage locks the row with diagnostics; anything else retries within the
 * bound), each queue's failure is its own, the alarm is set again on every exit with a growing recovery floor after a
 * failed run, an invalid execution setting arms nothing for execution, due rows are taken longest-due first, and every
 * commit that changes the execution queue arms the alarm in its own synchronous turn. Each case places a failure at an
 * exact point, over the object's core in Node's SQLite (test/core.ts), with the synthetic adapters in memory.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { BOUNDS, RECOVERY } from "../src/execution";
import { realEngine } from "./core";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
const lines: Json[] = [];
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation((line: unknown) => {
    try {
      lines.push(JSON.parse(String(line)));
    } catch {
      // not a log line of ours
    }
  });
  real = await realEngine();
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const outbox = (s: Project, key: string) => s.sqlite.prepare(`SELECT state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`).get(key) as Json;
const status = (s: Project, key: string) => (s.sqlite.prepare(`SELECT status FROM commitments WHERE key = ?`).get(key) as Json).status as string;
const history = (s: Project, key: string) => (s.sqlite.prepare(`SELECT status, source, evidence FROM commitment_history WHERE key = ? ORDER BY seq, rowid`).all(key) as Json[]).map((h) => `${h.status}:${h.source}:${h.evidence ?? ""}`);
const agentAudit = (s: Project, key: string) => (s.sqlite.prepare(`SELECT op, outcome_code FROM agent_audit WHERE subject_id = ? ORDER BY seq`).all(key) as Json[]).map((a) => `${a.op}:${a.outcome_code}`);
const hotel = (s: Project) => [...s.adapters.instances.entries()].find(([n]) => n.endsWith(":hotel"))?.[1];
const effects = (s: Project, key: string) => (hotel(s)?.sqlite.prepare(`SELECT state FROM effects WHERE key = ?`).all(key) ?? []) as Json[];
const fast = { EXECUTION_BACKOFF_BASE_MS: "10", EXECUTION_BACKOFF_MAX_MS: "10" };
/** An alarm's time is computed a moment before the harness records when it was set. */
const SLACK = 50;

/** Accepted hotel commitments, queued and not yet dispatched, oldest first. */
async function accepted(s: Project, n: number, from = 40) {
  const cred = await s.credential();
  const keys: string[] = [];
  for (let i = 0; i < n; i++) {
    const j = await toConfirmation(s, cred.principal, { days: from + i * 5 });
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
    keys.push((r.result as Json).commitment.key as string);
  }
  return keys;
}

/**
 * A storage failure placed exactly: statements whose text matches, and whose parameters satisfy `when`, throw. A
 * transient failure by default (a plain Error, as a full or busy database gives); `times` bounds it.
 */
function inject(s: Project, match: RegExp, when: (params: unknown[]) => boolean = () => true, times = Infinity) {
  const db = s.sqlite as any;
  const prepare = db.prepare.bind(db);
  const state = { left: times, thrown: 0, off: false };
  db.prepare = (query: string) => {
    const statement = prepare(query);
    if (!match.test(query)) return statement;
    const guard = (method: "run" | "all" | "get") => (...params: unknown[]) => {
      if (!state.off && state.left > 0 && when(params)) {
        state.left--;
        state.thrown++;
        throw new Error("SQLITE_FULL: database or disk is full");
      }
      return statement[method](...params);
    };
    return { run: guard("run"), all: guard("all"), get: guard("get") };
  };
  return state;
}

/** Every call the project makes to an adapter, with a hook before it reaches the adapter and after it answered. */
function tap(s: Project) {
  const ns = s.adapters as any;
  const get = ns.get.bind(ns);
  const calls: string[] = [];
  const hooks: { before?: (op: string, key: string) => Promise<unknown> | unknown; after?: (op: string, key: string) => Promise<unknown> | unknown } = {};
  ns.get = (id: unknown) => {
    const stub = get(id);
    return {
      fetch: async (u: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body));
        if (body.op !== "control") calls.push(`${body.op}:${body.key}`);
        await hooks.before?.(body.op, body.key);
        const r = await stub.fetch(u, init);
        await hooks.after?.(body.op, body.key);
        return r;
      },
    };
  };
  return { calls, hooks };
}

const gate = () => {
  let open!: () => void;
  const opened = new Promise<void>((r) => (open = r));
  return { open, opened };
};

describe("B3: scheduling is durable with the commit that needs it", () => {
  it("an acceptance arms the alarm in the same synchronous turn as its commit (M2, and a delayed variant)", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    let accepting = 0;
    s.commits.hooks.push((n) => {
      if (!accepting && (s.sqlite.prepare(`SELECT COUNT(*) AS n FROM execution_outbox`).get() as Json).n > 0) accepting = n;
    });
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok).toBe(true);
    const key = (r.result as Json).commitment.key as string;
    expect(accepting).toBeGreaterThan(0);
    const armed = s.alarms.find((a) => a.commit === accepting);
    expect(armed, "no alarm was set in the acceptance's own turn").toBeDefined();
    expect(armed!.at).toBeLessThanOrEqual(Math.max(outbox(s, key).next_attempt_ms, armed!.set));
  });

  it("a claim, and each recorded outcome, arms the alarm in its own turn: a crash after either still has its alarm", async () => {
    const s = await project(real, { execution: fast });
    const [key] = await accepted(s, 1);
    const name = `${s.tenantId}:${s.projectId}:hotel`;
    await s.adapters.get(s.adapters.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name, op: "control", control: { op: "fault", key, mode: "lose-response" } }) });
    const seen: Array<{ n: number; row: Json }> = [];
    s.commits.hooks.push((n) => seen.push({ n, row: outbox(s, key!) }));
    await s.core.alarm();
    const claim = seen.find((c) => c.row.state === "invoking")!;
    const recorded = seen.find((c) => c.row.state === "scheduled")!;
    expect(claim && recorded).toBeTruthy();
    expect(status(s, key!)).toBe("unknown");
    // The claim's lease, armed with the claim; the retry, armed with the outcome that scheduled it.
    expect(s.alarms.find((a) => a.commit === claim.n)?.at).toBe(claim.row.lease_until_ms);
    expect(s.alarms.find((a) => a.commit === recorded.n)?.at).toBe(recorded.row.next_attempt_ms);
  });
});

describe("B3: one row's failure is that row's", () => {
  it("an early row that throws: the rows after it run, the alarm is set again past a recovery floor, and the row recovers by key", async () => {
    const s = await project(real, { execution: fast });
    const [k1, k2] = await accepted(s, 2);
    // The first row's outcome cannot be recorded, once: its effect has happened at the adapter.
    const fault = inject(s, /^INSERT INTO commitment_history/, (p) => p[0] === k1, 1);
    const before = s.alarms.length;
    await expect(s.core.alarm()).resolves.toBeUndefined();
    expect(fault.thrown).toBe(1);
    expect(status(s, k2!)).toBe("succeeded");
    // Uncertain, never failed: still in flight here, its lease extended; the adapter has the effect.
    expect(status(s, k1!)).toBe("pending");
    expect(outbox(s, k1!)).toMatchObject({ state: "invoking", attempts: 2, last_code: "error" });
    expect(effects(s, k1!)).toEqual([{ state: "succeeded" }]);
    const last = s.alarms.at(-1)!;
    expect(s.alarms.length).toBeGreaterThan(before);
    expect(last.at - last.set).toBeGreaterThanOrEqual(RECOVERY.baseMs - SLACK);
    expect(lines).toContainEqual(expect.objectContaining({ event: "error", op: "execution.row", code: "error", errorClass: "Error" }));
    await sleep(30);
    await s.core.alarm();
    expect(status(s, k1!)).toBe("succeeded");
    expect(history(s, k1!)).toEqual(["pending:acceptance:", "succeeded:reconciliation:succeeded"]);
    expect(effects(s, k1!)).toHaveLength(1);
  });

  it("storage damage: the row is locked with diagnostics (never failed, never sent), and the rows after it run", async () => {
    const s = await project(real, { execution: fast });
    const [k1, k2] = await accepted(s, 2);
    const t = tap(s);
    for (const tr of s.sqlite.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'commitments'`).all() as Json[]) s.sqlite.exec(`DROP TRIGGER ${tr.name}`);
    s.sqlite.prepare(`UPDATE commitments SET payload_json = '{' WHERE key = ?`).run(k1!);
    await expect(s.core.alarm()).resolves.toBeUndefined();
    expect(status(s, k2!)).toBe("succeeded");
    expect(outbox(s, k1!)).toMatchObject({ state: "dead", last_code: "corrupt", attempts: 1 });
    expect(status(s, k1!)).toBe("unknown");
    expect(history(s, k1!)).toEqual(["pending:acceptance:", "unknown:exhausted:corrupt"]);
    expect(agentAudit(s, k1!)).toContain("execution.exhausted:corrupt");
    expect(t.calls.filter((c) => c.endsWith(`:${k1}`))).toEqual([]);
    expect(lines).toContainEqual(expect.objectContaining({ event: "error", op: "execution.row", code: "corrupt", errorClass: "SyntaxError" }));
    await sleep(30);
    await s.core.alarm();
    expect(outbox(s, k1!).state).toBe("dead");
    expect(t.calls.filter((c) => c.endsWith(`:${k1}`))).toEqual([]);
  });

  it("a row that keeps failing is bounded: it is locked after the attempts, unknown, and never failed", async () => {
    const s = await project(real, { execution: fast });
    const [key] = await accepted(s, 1);
    inject(s, /^UPDATE execution_outbox SET state = 'invoking'/, (p) => p.includes(key));
    for (let i = 0; i < BOUNDS.attempts + 2 && outbox(s, key!).state !== "dead"; i++) {
      await s.core.alarm();
      await sleep(15);
    }
    expect(outbox(s, key!)).toMatchObject({ state: "dead", attempts: BOUNDS.attempts, last_code: "error" });
    expect(status(s, key!)).toBe("unknown");
    expect(history(s, key!)).toEqual(["pending:acceptance:", "unknown:exhausted:error"]);
    expect(effects(s, key!)).toEqual([]);
  });

  it("rows that keep failing never hold the batch: a row that has waited longer is taken first", async () => {
    const s = await project(real, { execution: fast });
    const keys = await accepted(s, BOUNDS.duePerAlarm + 1);
    const failing = new Set(keys.slice(0, BOUNDS.duePerAlarm));
    const last = keys.at(-1)!;
    inject(s, /^UPDATE execution_outbox SET state = 'invoking'/, (p) => failing.has(p.at(-1) as string));
    await s.core.alarm(); // the five oldest, all failing; the sixth is outside the batch
    expect(status(s, last)).toBe("pending");
    expect(outbox(s, last)).toMatchObject({ state: "queued", attempts: 0 });
    await sleep(15);
    await s.core.alarm(); // the five are due again, but the sixth has been due longer
    expect(status(s, last)).toBe("succeeded");
  });

  it("the batch stays five: the sixth due row waits for the next run, which is armed at once", async () => {
    const s = await project(real);
    const keys = await accepted(s, BOUNDS.duePerAlarm + 1);
    const t = tap(s);
    await s.core.alarm();
    expect(t.calls.filter((c) => c.startsWith("invoke:"))).toHaveLength(BOUNDS.duePerAlarm);
    expect(keys.map((k) => status(s, k))).toEqual([...Array(BOUNDS.duePerAlarm).fill("succeeded"), "pending"]);
    expect(s.alarms.at(-1)!.at).toBeLessThanOrEqual(s.alarms.at(-1)!.set);
    await s.core.alarm();
    expect(status(s, keys.at(-1)!)).toBe("succeeded");
  });
});

describe("B3: one queue's failure is that queue's, and the alarm is always set again", () => {
  it("the directory queue throwing stops neither execution run order; the next alarm backs off, growing, and is set even when re-arming throws", async () => {
    const s = await project(real);
    const [k1, k2] = await accepted(s, 2);
    const fault = inject(s, /FROM index_outbox/);
    const turn = () => (s.sqlite.prepare(`SELECT value FROM meta WHERE key = 'alarm_turn'`).get() as Json).value;
    expect(turn()).toBe("0"); // directory first
    await expect(s.core.alarm()).resolves.toBeUndefined();
    expect(status(s, k1!)).toBe("succeeded");
    const first = s.alarms.at(-1)!;
    expect(first.at - first.set).toBeGreaterThanOrEqual(RECOVERY.baseMs - SLACK);
    fault.off = true;
    const [k3] = await accepted(s, 1, 80);
    fault.off = false;
    expect(turn()).toBe("1"); // execution first
    await expect(s.core.alarm()).resolves.toBeUndefined();
    expect(status(s, k3!)).toBe("succeeded");
    const second = s.alarms.at(-1)!;
    expect(second.at - second.set).toBeGreaterThanOrEqual(2 * RECOVERY.baseMs - SLACK);
    expect(status(s, k2!)).toBe("succeeded");
    expect(lines).toContainEqual(expect.objectContaining({ event: "error", op: "alarm.rearm" }));
    // A clean run resets the floor: the next failed run starts again from the base.
    fault.off = true;
    await s.core.alarm();
    fault.off = false;
    await s.core.alarm();
    const reset = s.alarms.at(-1)!;
    expect(reset.at - reset.set).toBeGreaterThanOrEqual(RECOVERY.baseMs - SLACK);
    expect(reset.at - reset.set).toBeLessThan(2 * RECOVERY.baseMs - SLACK);
  });

  it("the run's own re-arm: what remains in the directory queue after the run is armed by it (M9)", async () => {
    const s = await project(real);
    s.dir.state.failing = true;
    const other = s.person("f".repeat(32));
    await s.call(s.admin, "grant-role", { role: "viewer" }, { params: { person: other.personId }, target: { personId: other.personId, epoch: 1, status: "active" } });
    const row = s.sqlite.prepare(`SELECT next_attempt_ms FROM index_outbox WHERE state = 'pending' ORDER BY next_attempt_ms LIMIT 1`).get() as Json;
    expect(row).toBeDefined();
    const before = s.alarms.length;
    await s.core.alarm();
    expect(s.alarms.length, "the run set no alarm for what remains").toBeGreaterThan(before);
    expect(s.alarms.at(-1)!.at).toBeGreaterThanOrEqual(row.next_attempt_ms);
  });
});

describe("B3: an invalid execution setting fails closed", () => {
  it("nothing in the execution queue is claimed or sent, and no alarm is near; a corrected setting resumes it", async () => {
    const s = await project(real);
    const [key] = await accepted(s, 1);
    const t = tap(s);
    const from = s.alarms.length;
    const core = s.restart({ EXECUTION_LEASE_MS: "abc" });
    await sleep(5);
    await core.alarm();
    await core.alarm();
    // Fails closed: never "now"; only the slow re-check, so that a corrected setting resumes on its own.
    for (const a of s.alarms.slice(from)) expect(a.at - a.set).toBeGreaterThanOrEqual(RECOVERY.maxMs - SLACK);
    expect(s.alarms.length).toBeGreaterThan(from);
    expect(outbox(s, key!)).toMatchObject({ state: "queued", attempts: 0 });
    expect(status(s, key!)).toBe("pending");
    expect(t.calls).toEqual([]);
    expect(lines).toContainEqual(expect.objectContaining({ event: "error", op: "execution.config", code: "invalid" }));
    const fixed = s.restart();
    await sleep(5);
    expect(s.alarms.at(-1)!.at).toBeLessThanOrEqual(s.alarms.at(-1)!.set);
    await fixed.alarm();
    expect(status(s, key!)).toBe("succeeded");
  });
});

describe("B3: an overlapping, stale attempt never overwrites a newer one (M6)", () => {
  it("attempt 1 is held past its lease; attempt 2 claims the row; attempt 1's empty answer is ignored; attempt 2's success stands", async () => {
    const s = await project(real, { execution: { EXECUTION_LEASE_MS: "300" } });
    const [key] = await accepted(s, 1);
    const t = tap(s);
    const one = gate();
    const atOne = gate();
    const two = gate();
    const atTwo = gate();
    let invokes = 0;
    t.hooks.before = async (op) => {
      if (op === "invoke" && ++invokes === 1) {
        atOne.open();
        await one.opened;
        throw new Error("lost"); // attempt 1 learns nothing, and never reached the adapter
      }
    };
    t.hooks.after = async (op) => {
      if (op === "status") {
        atTwo.open();
        await two.opened;
      }
    };
    const a = s.core.alarm();
    await atOne.opened;
    await sleep(350); // attempt 1's lease ends while its call is still out
    const b = s.core.alarm();
    await atTwo.opened;
    expect(outbox(s, key!)).toMatchObject({ state: "invoking", attempts: 2 });
    one.open();
    await a;
    expect(status(s, key!)).toBe("pending");
    expect(outbox(s, key!)).toMatchObject({ state: "invoking", attempts: 2 });
    two.open();
    await b;
    expect(status(s, key!)).toBe("succeeded");
    expect(history(s, key!)).toEqual(["pending:acceptance:", "succeeded:adapter:succeeded"]);
    expect(effects(s, key!)).toHaveLength(1);
  });
});

describe("B3: a settlement intent is bounded too", () => {
  it("an intent that never obtains evidence is closed with none after the attempts; the commitment is unchanged", async () => {
    const s = await project(real, { execution: { EXECUTION_LEASE_MS: "100", ...fast } });
    const [key] = await accepted(s, 1);
    const t = tap(s);
    t.hooks.before = (op) => {
      if (op === "fence" || op === "invoke" || op === "status") throw new Error("unreachable");
    };
    const r = await s.call(s.owner, "commitment-settle", { status: "failed", expectedStatus: "pending" }, { params: { key } });
    expect(r.result).toMatchObject({ accepted: true, outcome: "pending" });
    const intent = () => s.sqlite.prepare(`SELECT state, evidence, attempts, actor_id FROM settlements`).get() as Json;
    for (let i = 0; i < BOUNDS.attempts + 3 && intent().state === "authorized"; i++) {
      await sleep(110);
      await s.core.alarm();
    }
    expect(intent()).toMatchObject({ state: "no-evidence", evidence: "exhausted", attempts: BOUNDS.attempts, actor_id: s.owner.personId });
    expect(status(s, key!)).not.toBe("failed");
    expect(status(s, key!)).not.toBe("succeeded");
    const finals = (s.sqlite.prepare(`SELECT outcome_code FROM audit WHERE op = 'commitment.settle.finalize'`).all() as Json[]).map((a) => a.outcome_code);
    expect(finals).toEqual(["no-evidence"]);
  });
});
