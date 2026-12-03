/**
 * Independent review probes (untracked). Node core (the object's own code over Node's SQLite, PR helper test/core.ts):
 * used where a decision must be placed in a gap, a fault injected, or every stored byte read. NOT Worker-runtime evidence.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { BOUNDS } from "../src/execution";
import { realEngine } from "../test/core";
import { future, press } from "../test/s2b";
import { project, submit, toConfirmation, type Project } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
const logs: string[] = [];
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => void logs.push(a.map(String).join(" ")));
  real = await realEngine();
});
const settle = (s: Project, who: any, key: string, body: Json) => s.call(who, "commitment-settle", body, { params: { key } });
const outbox = (s: Project) => s.sqlite.prepare(`SELECT key, state, attempts, last_code FROM execution_outbox ORDER BY accepted_seq`).all() as Json[];
const hotelAdapter = (s: Project) => [...s.adapters.instances.entries()].find(([n]) => n.endsWith(":hotel"))?.[1];
const effects = (s: Project) => (hotelAdapter(s)?.sqlite.prepare(`SELECT key, state FROM effects`).all() ?? []) as Json[];
const history = (s: Project, key: string) => (s.sqlite.prepare(`SELECT status, source, evidence, actor_id FROM commitment_history WHERE key = ? ORDER BY seq, rowid`).all(key) as Json[]).map((h) => `${h.status}:${h.source}:${h.evidence ?? ""}:${h.actor_id ? "actor" : ""}`);

describe("A: settlement whose authorization is lost between its preparation (the fence) and its commit", () => {
  it("the approver's role is revoked while the fence is in flight: refused forbidden, yet the key is fenced and the commitment then fails", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    expect(effects(s)).toEqual([]);
    // Revoke the role exactly when the adapter is asked to fence (the settlement's prepare phase).
    const ns = s.adapters as any;
    const get = ns.get.bind(ns);
    let revoked: Json | null = null;
    ns.get = (id: any) => {
      const stub = get(id);
      return {
        fetch: async (u: string, init?: RequestInit) => {
          const r = await stub.fetch(u, init);
          if (JSON.parse(String(init?.body)).op === "fence" && !revoked) revoked = await s.call(s.admin, "revoke-role", undefined, { params: { person: s.owner.personId, role: "approver" } });
          return r;
        },
      };
    };
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    ns.get = get;
    console.info("A1 revoke ok:", revoked!.ok, "| settlement:", JSON.stringify(r.refusal), "| adapter:", JSON.stringify(effects(s)), "| commitment:", s.commitments()[0].status);
    expect(r.refusal?.code).toBe("forbidden");
    expect(effects(s)).toEqual([{ key, state: "fenced" }]);
    await s.core.alarm();
    console.info("A1 after dispatch:", s.commitments()[0].status, JSON.stringify(history(s, key)));
    expect(s.commitments()[0].status).toBe("failed");
  });

  it("two settlements at once (failed, expected pending): one applies, one conflicts; one history row by a person", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    const [a, b] = await Promise.all([settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" }), settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" })]);
    console.info("A2:", a.ok, JSON.stringify(a.refusal), b.ok, JSON.stringify(b.refusal), JSON.stringify(history(s, key)), JSON.stringify(outbox(s)));
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect(history(s, key).filter((h) => h.includes("person"))).toHaveLength(1);
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("failed");
    expect(effects(s)).toEqual([{ key, state: "fenced" }]);
  });

  it("an effect that happened cannot be settled as failed, and a settlement racing the dispatch never yields two outcomes", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    const [, r] = await Promise.all([s.core.alarm(), settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" })]);
    console.info("A3 race:", JSON.stringify(r.refusal ?? r.result), s.commitments()[0].status, JSON.stringify(history(s, key)), JSON.stringify(effects(s)));
    const terminal = history(s, key).filter((h) => h.startsWith("succeeded") || h.startsWith("failed"));
    expect(terminal).toHaveLength(1);
    const eff = effects(s)[0]!.state;
    expect(s.commitments()[0].status).toBe(eff === "succeeded" ? "succeeded" : "failed");
  });
});

describe("B: a refused scope", () => {
  it("is it audited? (execution.ts principal(): 'a refused scope is audited')", async () => {
    const s = await project(real);
    const cred = await s.credential(["session"]);
    const j = await toConfirmation(s, cred.principal).catch((e) => e);
    // toConfirmation presses actions (needs `act`): expect it to fail at the first action. Do it by hand instead.
    const open = await s.call(cred.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    const session = (open.result as Json).sessionId as string;
    const s1 = (await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, { params: { session } })).result as Json;
    const before = s.audit().length;
    const r = await submit(s, cred.principal, session, press(s1, "search", { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: "2" }));
    const after = s.audit();
    console.info("B1 refusal:", JSON.stringify(r.refusal), "| agent_audit rows added:", after.length - before, JSON.stringify(after.slice(before)), "| (first journey attempt:", j instanceof Error ? "threw" : "ran", ")");
    expect(r.refusal?.code).toBe("forbidden");
  });
});

describe("C: 20 open sessions per credential", () => {
  const open = (s: Project, p: () => any) => s.call(p(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
  it("the 20th is permitted, the 21st refused, ending one frees one, an expired one frees one, another credential is unaffected", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const ids: string[] = [];
    for (let i = 0; i < BOUNDS.sessionsPerCredential; i++) {
      const r = await open(s, cred.principal);
      expect(r.ok, `session ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
      ids.push((r.result as Json).sessionId);
    }
    const over = await open(s, cred.principal);
    console.info("C1 21st:", JSON.stringify(over.refusal));
    expect(over.refusal).toMatchObject({ code: "capacity" });
    const other = await s.credential();
    expect((await open(s, other.principal)).ok).toBe(true);
    expect((await s.call(cred.principal(), "session-end", undefined, { params: { session: ids[0]! } })).ok).toBe(true);
    const again = await open(s, cred.principal);
    expect(again.ok).toBe(true);
    expect((await open(s, cred.principal)).refusal).toMatchObject({ code: "capacity" });
    // Expiry: move the clock past one session's expiry is not possible for a single row; advance past all (24 h) instead.
    vi.useFakeTimers({ now: Date.now() + 23 * 3_600_000 + 59 * 60_000, toFake: ["Date"] });
    const stillFull = await open(s, cred.principal);
    vi.setSystemTime(Date.now() + 2 * 60_000);
    const afterExpiry = await open(s, cred.principal);
    vi.useRealTimers();
    console.info("C1 just before expiry:", JSON.stringify(stillFull.refusal ?? "ok"), "| just after the sessions' 24 h:", JSON.stringify(afterExpiry.refusal ?? "ok"));
  });

  it("three opens at once with one place left: exactly one is accepted", async () => {
    const s = await project(real);
    const cred = await s.credential();
    for (let i = 0; i < BOUNDS.sessionsPerCredential - 1; i++) expect((await open(s, cred.principal)).ok).toBe(true);
    const rs = await Promise.all([open(s, cred.principal), open(s, cred.principal), open(s, cred.principal)]);
    console.info("C2:", JSON.stringify(rs.map((r) => (r.ok ? "ok" : r.refusal))));
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM sessions WHERE credential_id = ? AND ended_seq IS NULL`).get(cred.credentialId)).toEqual({ n: 20 });
  });
});

describe("D: the alarm when something in it throws, or the configuration is invalid", () => {
  const two = async () => {
    const s = await project(real);
    const keys: string[] = [];
    for (const days of [50, 60]) {
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal, { days });
      keys.push(((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key);
    }
    const alarms: number[] = [];
    (s.core as any).ctx.storage.setAlarm = async (at: number) => void alarms.push(at);
    return { s, keys, alarms };
  };

  it("a storage error while recording the FIRST row's outcome: the alarm rejects, the second row is not attempted, and no next alarm is set", async () => {
    const { s, keys, alarms } = await two();
    const prepare = s.sqlite.prepare.bind(s.sqlite);
    let thrown = 0;
    (s.sqlite as any).prepare = (q: string) => {
      if (/^UPDATE commitments SET status/.test(q) && thrown === 0) {
        thrown++;
        throw new Error("SQLITE_FULL (injected once)");
      }
      return prepare(q);
    };
    const r = await s.core.alarm().then(() => "resolved", (e: Error) => `rejected: ${e.message}`);
    (s.sqlite as any).prepare = prepare;
    console.info("D1 alarm:", r, "| outbox:", JSON.stringify(outbox(s)), "| effects:", JSON.stringify(effects(s)), "| setAlarm calls:", alarms.length, "| commitments:", JSON.stringify(s.commitments().map((c) => c.status)));
    expect(r).toMatch(/rejected/);
    expect(alarms).toHaveLength(0);
    expect(outbox(s).find((x) => x.key === keys[1])).toMatchObject({ state: "queued", attempts: 0 });
    // What recovers it: only another wake (the platform's retry of a throwing alarm, or a request). The row is 'invoking' until its lease ends.
    await s.core.alarm();
    console.info("D1 next alarm run:", JSON.stringify(outbox(s)), JSON.stringify(s.commitments().map((c) => c.status)), "setAlarm calls:", alarms.length);
  });

  it("a row that always throws (its commitment's stored payload is not JSON) blocks every row accepted after it, every run", async () => {
    const { s, keys, alarms } = await two();
    // Simulated corruption: only reachable by damage to storage, not through the API (the guard trigger is dropped to write it).
    const triggers = s.sqlite.prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name = 'commitments'`).all() as Json[];
    for (const t of triggers) s.sqlite.exec(`DROP TRIGGER ${t.name}`);
    s.sqlite.prepare(`UPDATE commitments SET payload_json = '{' WHERE key = ?`).run(keys[0]!);
    for (const t of triggers) s.sqlite.exec(t.sql);
    const runs: string[] = [];
    for (let i = 0; i < 3; i++) runs.push(await s.core.alarm().then(() => "resolved", (e: Error) => `rejected:${e.constructor.name}`));
    console.info("D2 three alarm runs:", JSON.stringify(runs), "| outbox:", JSON.stringify(outbox(s)), "| setAlarm calls:", alarms.length);
    expect(outbox(s).find((x) => x.key === keys[1])).toMatchObject({ state: "queued", attempts: 0 });
  });

  it("an invalid execution setting with a row queued: does the alarm re-arm itself for 'now' without doing anything?", async () => {
    const { s, alarms } = await two();
    (s.core as any).env.EXECUTION_LEASE_MS = "not-a-number";
    const t0 = Date.now();
    for (let i = 0; i < 5; i++) await s.core.alarm();
    console.info("D3 five alarm runs under an invalid setting: outbox", JSON.stringify(outbox(s).map((x) => `${x.state}/${x.attempts}`)), "| setAlarm calls:", alarms.length, "| each within ms of now:", JSON.stringify(alarms.map((a) => a - t0)));
  });

  it("at most five rows per alarm run, oldest first; the rest wait for the next run", async () => {
    const s = await project(real);
    const alarms: number[] = [];
    (s.core as any).ctx.storage.setAlarm = async (at: number) => void alarms.push(at);
    for (let i = 0; i < 7; i++) {
      const cred = await s.credential();
      const j = await toConfirmation(s, cred.principal, { days: 40 + i * 5 });
      expect((await submit(s, cred.principal, j.session, j.reserve)).ok).toBe(true);
    }
    await s.core.alarm();
    const after1 = outbox(s).map((x) => x.state);
    const armed = alarms[alarms.length - 1]! - Date.now();
    await s.core.alarm();
    console.info("D4 after one run:", JSON.stringify(after1), "| re-armed (ms from now):", armed, "| after two:", JSON.stringify(outbox(s).map((x) => x.state)));
    expect(after1).toEqual(["done", "done", "done", "done", "done", "queued", "queued"]);
    expect(armed).toBeLessThanOrEqual(5);
  });
});

describe("E: an attempt whose lease ended answers after a newer attempt", () => {
  it("the late answer of attempt 1 does not overwrite what attempt 2 recorded; one effect", async () => {
    const s = await project(real);
    (s.core as any).env.EXECUTION_LEASE_MS = "100";
    (s.core as any).env.EXECUTION_TIMEOUT_MS = "5000";
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const key = ((await submit(s, cred.principal, j.session, j.reserve)).result as Json).commitment.key as string;
    // Hold attempt 1's invoke answer (the effect happens at the adapter; the answer is delayed past the lease).
    const ns = s.adapters as any;
    const get = ns.get.bind(ns);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let first = true;
    ns.get = (id: any) => {
      const stub = get(id);
      return {
        fetch: async (u: string, init?: RequestInit) => {
          const r = await stub.fetch(u, init);
          if (JSON.parse(String(init?.body)).op === "invoke" && first) {
            first = false;
            await held;
          }
          return r;
        },
      };
    };
    const a1 = s.core.alarm();
    await new Promise((r) => setTimeout(r, 180));
    await s.core.alarm(); // attempt 2: the lease ended; it asks the key first
    const mid = { status: s.commitments()[0].status, outbox: outbox(s)[0], history: history(s, key) };
    release();
    await a1;
    ns.get = get;
    console.info("E1 after attempt 2:", JSON.stringify(mid), "| after attempt 1's late answer:", s.commitments()[0].status, JSON.stringify(outbox(s)[0]), JSON.stringify(history(s, key)), "| effects:", JSON.stringify(effects(s)));
    expect(effects(s)).toEqual([{ key, state: "succeeded" }]);
    expect(history(s, key)).toEqual(mid.history);
    expect(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM tool_records WHERE commitment_key = ?`).get(key)).toEqual({ n: 1 });
  });
});
