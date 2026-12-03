/**
 * Follow-up review, B1 and B3, Node core (the object's own code over Node's SQLite; NOT Worker-runtime evidence).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { BOUNDS } from "../src/execution";
import { realEngine } from "../test/core";
import { project, submit, toConfirmation, type Project } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
const logs: string[] = [];
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => void logs.push(a.map(String).join(" ")));
  real = await realEngine();
});
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const settle = (s: Project, who: any, key: string, body: Json) => s.call(who, "commitment-settle", body, { params: { key } });
const outbox = (s: Project, key: string) => s.sqlite.prepare(`SELECT state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`).get(key) as Json;
const intents = (s: Project) => s.sqlite.prepare(`SELECT requested, state, evidence, attempts, actor_id FROM settlements ORDER BY authorized_seq`).all() as Json[];
const status = (s: Project, key: string) => (s.sqlite.prepare(`SELECT status FROM commitments WHERE key = ?`).get(key) as Json).status as string;
const history = (s: Project, key: string, who?: Json) => (s.sqlite.prepare(`SELECT status, source, evidence, actor_id FROM commitment_history WHERE key = ? ORDER BY seq, rowid`).all(key) as Json[]).map((h) => `${h.status}:${h.source}:${h.evidence ?? ""}:${h.actor_id ? (who && h.actor_id === who.personId ? "THE-APPROVER" : "actor") : ""}`);
const personAudit = (s: Project) => (s.sqlite.prepare(`SELECT op, outcome_code FROM audit WHERE op LIKE 'commitment.settle%' ORDER BY seq`).all() as Json[]).map((a) => `${a.op}:${a.outcome_code}`);
const hotel = (s: Project) => [...s.adapters.instances.entries()].find(([n]) => n.endsWith(":hotel"))?.[1];
const effects = (s: Project) => (hotel(s)?.sqlite.prepare(`SELECT key, state FROM effects ORDER BY seq`).all() ?? []) as Json[];
const fault = (s: Project, key: string, mode: string, delayMs = 0) => { const name = `${s.tenantId}:${s.projectId}:hotel`; return s.adapters.get(s.adapters.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name, op: "control", control: { op: "fault", key, mode, delayMs } }) }); };
function tap(s: Project) {
  const ns = s.adapters as any;
  const get = ns.get.bind(ns);
  const calls: string[] = [];
  const hooks: { before?: (op: string) => any; after?: (op: string) => any } = {};
  ns.get = (id: unknown) => { const stub = get(id); return { fetch: async (u: string, init?: RequestInit) => { const op = JSON.parse(String(init?.body)).op as string; if (op !== "control") calls.push(op); await hooks.before?.(op); const r = await stub.fetch(u, init); await hooks.after?.(op); return r; } }; };
  return { calls, hooks };
}
async function accepted(s: Project, days = 50, cred?: Awaited<ReturnType<Project["credential"]>>) {
  const c = cred ?? (await s.credential());
  const j = await toConfirmation(s, c.principal, { days });
  const r = await submit(s, c.principal, j.session, j.reserve);
  expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  return { cred: c, j, key: (r.result as Json).commitment.key as string };
}
const revoke = (s: Project) => s.call(s.admin, "revoke-role", undefined, { params: { person: s.owner.personId, role: "approver" } });
const FAST = { EXECUTION_LEASE_MS: "120", EXECUTION_TIMEOUT_MS: "80", EXECUTION_BACKOFF_BASE_MS: "10", EXECUTION_BACKOFF_MAX_MS: "10" };

describe("S: settlement", () => {
  it("S1 revocation and settlement, both orders, sent at once", async () => {
    for (const order of ["revoke-first", "settle-first"]) {
      const s = await project(real);
      const { key } = await accepted(s);
      const t = tap(s);
      const [a, b] = order === "revoke-first" ? await Promise.all([revoke(s), settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" })]) : (await Promise.all([settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" }), revoke(s)])).reverse();
      const before = { calls: [...t.calls], effects: effects(s), intents: intents(s), status: status(s, key) };
      await s.core.alarm();
      console.info(`S1 ${order}: revoke ok=${a!.ok} settle=${JSON.stringify(b!.refusal ?? (b!.result as Json).outcome)} adapter calls=${JSON.stringify(before.calls)} effects=${JSON.stringify(before.effects.map((e) => e.state))} intents=${JSON.stringify(before.intents.map((i) => i.state))} | after the alarm: ${status(s, key)} ${JSON.stringify(history(s, key, s.owner))} audit=${JSON.stringify(personAudit(s))}`);
      if (order === "revoke-first") { expect(b!.refusal?.code).toBe("forbidden"); expect(before.calls).toEqual([]); expect(before.intents).toEqual([]); expect(status(s, key)).toBe("succeeded"); }
      else { expect(status(s, key)).toBe("failed"); expect(history(s, key, s.owner)[1]).toBe("failed:person:fenced:THE-APPROVER"); }
    }
  });

  it("S2 requested 'succeeded': only a read; with and without an effect", async () => {
    const s = await project(real, { execution: FAST });
    const { key } = await accepted(s);
    const t = tap(s);
    const r1 = await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" });
    console.info("S2 no effect:", JSON.stringify(r1.result), "calls", JSON.stringify(t.calls), "effects", JSON.stringify(effects(s)), "status", status(s, key));
    expect(t.calls).toEqual(["status"]); expect(effects(s)).toEqual([]); expect(status(s, key)).toBe("pending");
    // The effect happens and its answer is lost: unknown. A second request reads the evidence.
    await fault(s, key, "lose-response");
    await s.core.alarm();
    expect(status(s, key)).toBe("unknown");
    t.calls.length = 0;
    const stale = await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "pending" });
    const r2 = await settle(s, s.owner, key, { status: "succeeded", expectedStatus: "unknown" });
    const again = await settle(s, s.owner, key, { status: "failed", expectedStatus: "unknown" });
    console.info("S2 with effect: stale=", JSON.stringify(stale.refusal), "result=", JSON.stringify(r2.result), "calls", JSON.stringify(t.calls), "history", JSON.stringify(history(s, key, s.owner)), "| a later 'failed':", JSON.stringify(again.refusal), "intents", JSON.stringify(intents(s).map((i) => `${i.requested}/${i.state}/${i.evidence}`)));
    expect(t.calls).toEqual(["status"]); expect(status(s, key)).toBe("succeeded"); expect(again.refusal?.code).toBe("conflict");
  });

  it("S3 racing the dispatch, both orders, placed exactly", async () => {
    // (a) the dispatch's call is held before it reaches the adapter; the settlement fences meanwhile.
    const a = await project(real, { execution: { EXECUTION_TIMEOUT_MS: "5000" } });
    const ka = (await accepted(a)).key;
    const ta = tap(a);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    ta.hooks.before = (op) => (op === "invoke" ? held : undefined);
    const run = a.core.alarm();
    await vi.waitFor(() => expect(ta.calls).toContain("invoke"));
    const ra = await settle(a, a.owner, ka, { status: "failed", expectedStatus: "pending" });
    release();
    await run;
    console.info("S3a fence first:", JSON.stringify(ra.result), "| calls", JSON.stringify(ta.calls), "| effects", JSON.stringify(effects(a).map((e) => e.state)), "| status", status(a, ka), JSON.stringify(history(a, ka, a.owner)), "| intents", JSON.stringify(intents(a).map((i) => `${i.state}/${i.evidence}`)), "| outbox", JSON.stringify(outbox(a, ka)));
    expect(effects(a).map((e) => e.state)).toEqual(["fenced"]); expect(status(a, ka)).toBe("failed"); expect(history(a, ka)).toHaveLength(2);
    // (b) the dispatch's effect is applied and its answer held; the settlement asks for 'failed' meanwhile.
    const b = await project(real, { execution: { EXECUTION_TIMEOUT_MS: "5000" } });
    const kb = (await accepted(b)).key;
    const tb = tap(b);
    let release2!: () => void;
    const held2 = new Promise<void>((r) => (release2 = r));
    tb.hooks.after = (op) => (op === "invoke" ? held2 : undefined);
    const run2 = b.core.alarm();
    await vi.waitFor(() => expect(effects(b).map((e) => e.state)).toEqual(["succeeded"]));
    const rb = await settle(b, b.owner, kb, { status: "failed", expectedStatus: "pending" });
    const mid = status(b, kb);
    release2();
    await run2;
    console.info("S3b effect first:", JSON.stringify(rb.result), "| status while the answer is held:", mid, "| then", status(b, kb), JSON.stringify(history(b, kb, b.owner)), "| intents", JSON.stringify(intents(b).map((i) => `${i.state}/${i.evidence}`)), "| bookings", (hotel(b)!.sqlite.prepare(`SELECT COUNT(*) AS n FROM bookings`).get() as Json).n);
    expect(status(b, kb)).toBe("succeeded"); expect(history(b, kb)).toHaveLength(2);
  });

  it("S4 an intent whose fences reach the adapter but whose answers never return: exhaustion, the lock, a late answer, and what the records then say", async () => {
    const s = await project(real, { execution: FAST });
    const { key, cred } = await accepted(s);
    // The dispatch is exhausted first with the adapter unreachable: the commitment is unknown, its row dead.
    const t = tap(s);
    t.hooks.before = (op) => { if (op === "invoke" || op === "status") throw new Error("unreachable"); };
    for (let i = 0; i < BOUNDS.attempts + 2 && outbox(s, key).state !== "dead"; i++) { await sleep(130); await s.core.alarm(); }
    console.info("S4 dispatch exhausted:", JSON.stringify(outbox(s, key)), status(s, key));
    // Now a settlement whose fence reaches the adapter and whose answer is lost, every time.
    t.hooks.before = undefined;
    t.hooks.after = (op) => { if (op === "fence") throw new Error("answer lost"); };
    const r = await settle(s, s.owner, key, { status: "failed", expectedStatus: "unknown" });
    for (let i = 0; i < BOUNDS.attempts + 3 && intents(s)[0]!.state === "authorized"; i++) { await sleep(130); await s.core.alarm(); }
    const closed = { intent: intents(s)[0], status: status(s, key), effects: effects(s).map((e) => e.state), history: history(s, key, s.owner) };
    // The lock: the same booking cannot be confirmed again while the commitment is unknown.
    const again = await toConfirmation(s, cred.principal, { days: 50 }).then((j) => submit(s, cred.principal, j.session, j.reserve)).then((x) => JSON.stringify(x.refusal ?? "ACCEPTED"), (e) => `refused before the confirmation: ${String(e.message).slice(0, 120)}`);
    console.info("S4 first answer:", JSON.stringify(r.result), "| intent closed:", JSON.stringify(closed), "| the same booking again:", again, "| audit", JSON.stringify(personAudit(s)));
    expect(closed.intent).toMatchObject({ state: "no-evidence", evidence: "exhausted" }); expect(closed.status).toBe("unknown"); expect(again).not.toContain("ACCEPTED");
    // Later runs, the adapter reachable again: does anything move with no person asking?
    t.hooks.after = undefined;
    for (let i = 0; i < 3; i++) { await sleep(130); await s.core.alarm(); }
    console.info("S4 after later runs:", status(s, key), JSON.stringify(history(s, key, s.owner)));
    expect(status(s, key)).toBe("unknown");
    // A person asks again: the fence is already there.
    const r2 = await settle(s, s.owner, key, { status: "failed", expectedStatus: "unknown" });
    console.info("S4 a new intent:", JSON.stringify(r2.result), JSON.stringify(history(s, key, s.owner)), JSON.stringify(intents(s).map((i) => `${i.state}/${i.evidence}`)));
    expect(status(s, key)).toBe("failed");
    // Repeating the closed request: refused, nothing asked of the adapter.
    t.calls.length = 0;
    const r3 = await settle(s, s.owner, key, { status: "failed", expectedStatus: "unknown" });
    console.info("S4 repeated after closure:", JSON.stringify(r3.refusal), "adapter calls", JSON.stringify(t.calls));
    expect(t.calls).toEqual([]);
  }, 60_000);

  it("S5 the intent is exhausted while the dispatch row is still live; the dispatch then meets the earlier fence", async () => {
    const s = await project(real, { execution: { ...FAST, EXECUTION_FIRST_DISPATCH_MS: "60000" } });
    const { key } = await accepted(s);
    const t = tap(s);
    t.hooks.after = (op) => { if (op === "fence") throw new Error("answer lost"); };
    await settle(s, s.owner, key, { status: "failed", expectedStatus: "pending" });
    for (let i = 0; i < BOUNDS.attempts + 3 && intents(s)[0]!.state === "authorized"; i++) { await sleep(130); await s.core.alarm(); }
    const mid = { intent: intents(s)[0], status: status(s, key), outbox: outbox(s, key).state, effects: effects(s).map((e) => e.state) };
    t.hooks.after = undefined;
    s.sqlite.prepare(`UPDATE execution_outbox SET next_attempt_ms = 0 WHERE key = ?`).run(key);
    await s.core.alarm();
    console.info("S5 intent exhausted:", JSON.stringify(mid), "| after the dispatch:", status(s, key), JSON.stringify(history(s, key, s.owner)), "| intent now:", JSON.stringify(intents(s)[0]), "| audit", JSON.stringify(personAudit(s)));
  }, 60_000);
});

describe("T: the alarm", () => {
  it("T1 every commit that leaves something due has an alarm set in its own turn, no later than what is due (acceptance, claim, outcome, failure, settlement)", async () => {
    const s = await project(real, { execution: FAST });
    const due = () => (s.sqlite.prepare(`SELECT MIN(at) AS at FROM (SELECT next_attempt_ms AS at FROM execution_outbox WHERE state IN ('queued','scheduled') UNION ALL SELECT lease_until_ms FROM execution_outbox WHERE state = 'invoking' UNION ALL SELECT lease_until_ms FROM settlements WHERE state = 'authorized')`).get() as Json).at as number | null;
    const sig = () => JSON.stringify([s.sqlite.prepare(`SELECT key, state, attempts, next_attempt_ms, lease_until_ms FROM execution_outbox ORDER BY key`).all(), s.sqlite.prepare(`SELECT settlement_id, state, attempts, lease_until_ms FROM settlements ORDER BY settlement_id`).all()]);
    let last = sig();
    const changes: Array<{ n: number; due: number | null; what: string }> = [];
    const brief = () => [...(s.sqlite.prepare(`SELECT substr(key, 9, 4) AS k, state, attempts FROM execution_outbox ORDER BY key`).all() as Json[]).map((r) => `${r.k}:${r.state}/${r.attempts}`), ...(s.sqlite.prepare(`SELECT state, attempts FROM settlements ORDER BY authorized_seq`).all() as Json[]).map((r) => `intent:${r.state}/${r.attempts}`)].join(" ");
    let lastBrief = brief();
    s.commits.hooks.push((n) => { const now = sig(); if (now !== last) { const b = brief(); const prev = s.alarms.at(-1); changes.push({ n, due: due(), what: `${lastBrief} => ${b} | alarm already set ${prev ? prev.at - (due() ?? 0) : "none"} ms relative to what is now due` }); last = now; lastBrief = b; } });
    const a = await accepted(s, 40), b = await accepted(s, 45), c = await accepted(s, 50), d = await accepted(s, 55);
    await fault(s, a.key, "lose-response"); await fault(s, b.key, "fail-before-effect"); await fault(s, c.key, "unavailable");
    await settle(s, s.owner, d.key, { status: "failed", expectedStatus: "pending" });
    const e = await accepted(s, 60);
    const t = tap(s);
    t.hooks.before = (op) => { if (op === "fence") throw new Error("unreachable"); };
    await settle(s, s.owner, e.key, { status: "failed", expectedStatus: "pending" });
    t.hooks.before = undefined;
    for (let i = 0; i < 6; i++) { await s.core.alarm(); await sleep(130); }
    const missing = changes.filter((ch) => ch.due !== null && !s.alarms.some((al) => al.commit === ch.n && al.at <= Math.max(ch.due!, al.set) + 5));
    console.info(`T1 commits that changed the queues: ${changes.length}; with something still due: ${changes.filter((x) => x.due !== null).length}; of those with NO alarm set in the same turn at or before the due time: ${missing.length}`, JSON.stringify(missing.slice(0, 5), null, 1), "| final:", [a, b, c, d, e].map((x) => `${status(s, x.key)}/${outbox(s, x.key).state}`).join(" "));
    
  }, 60_000);

  it("T2 a stale attempt answers while the newer attempt is still in flight", async () => {
    const s = await project(real, { execution: { ...FAST, EXECUTION_TIMEOUT_MS: "5000" } });
    const { key } = await accepted(s);
    const t = tap(s);
    const gates: Array<() => void> = [];
    let n = 0;
    // Attempt 1's invoke never reaches the adapter until released; attempt 2 (status, then invoke) is held after its effect.
    t.hooks.before = (op) => (op === "invoke" && n++ === 0 ? new Promise<void>((r) => gates.push(r)).then(() => { throw new Error("attempt 1 fails late"); }) : undefined);
    t.hooks.after = (op) => (op === "invoke" ? new Promise<void>((r) => gates.push(r)) : undefined);
    const first = s.core.alarm();
    await vi.waitFor(() => expect(outbox(s, key)).toMatchObject({ state: "invoking", attempts: 1 }));
    await sleep(140);
    const second = s.core.alarm();
    await vi.waitFor(() => expect(effects(s).map((e) => e.state)).toEqual(["succeeded"]));
    const during = { ...outbox(s, key), status: status(s, key) };
    gates[0]!(); // attempt 1 now fails (no answer), while attempt 2 holds the row at attempts = 2
    await first;
    const afterStale = { ...outbox(s, key), status: status(s, key), history: history(s, key) };
    gates[1]!();
    await second;
    console.info("T2 while attempt 2 is in flight:", JSON.stringify(during), "| after attempt 1's late failure:", JSON.stringify(afterStale), "| after attempt 2 answers:", status(s, key), JSON.stringify(outbox(s, key)), JSON.stringify(history(s, key)), "bookings", (hotel(s)!.sqlite.prepare(`SELECT COUNT(*) AS n FROM bookings`).get() as Json).n);
    expect(afterStale).toMatchObject({ state: "invoking", attempts: 2, status: "pending" }); expect(status(s, key)).toBe("succeeded");
  }, 30_000);

  it("T3 an invalid setting: nothing claimed, the alarm a minute away; after a restart with a valid setting the queue and an open intent resume from one alarm", async () => {
    const s = await project(real, { execution: FAST });
    const a = await accepted(s, 40), b = await accepted(s, 45);
    const t = tap(s);
    t.hooks.before = (op) => { if (op === "fence") throw new Error("unreachable"); };
    await settle(s, s.owner, b.key, { status: "failed", expectedStatus: "pending" });
    t.hooks.before = undefined; t.calls.length = 0;
    let core = s.restart({ EXECUTION_LEASE_MS: "0" });
    const from = s.alarms.length;
    for (let i = 0; i < 4; i++) await core.alarm();
    const armed = s.alarms.slice(from).map((x) => x.at - x.set);
    const refused = await s.call(s.owner, "commitment-settle", { status: "failed", expectedStatus: "pending" }, { params: { key: a.key } }).then((x) => JSON.stringify(x.refusal ?? x.result), (e) => `threw ${String(e).slice(0, 80)}`);
    console.info("T3 invalid: adapter calls", JSON.stringify(t.calls), "| alarms set (ms ahead):", JSON.stringify(armed), "| rows", outbox(s, a.key).state, outbox(s, b.key).state, intents(s)[0]!.state, "| a settlement while invalid:", refused, "| logged:", logs.filter((l) => l.includes("execution.config")).length);
    expect(t.calls).toEqual([]); expect(Math.min(...armed)).toBeGreaterThan(55_000);
    core = s.restart(FAST);
    await sleep(130);
    await core.alarm();
    console.info("T3 corrected, one alarm:", status(s, a.key), status(s, b.key), JSON.stringify(intents(s).map((i) => `${i.state}/${i.evidence}`)), JSON.stringify(t.calls));
    expect(status(s, a.key)).toBe("succeeded"); expect(status(s, b.key)).toBe("failed");
  }, 30_000);

  it("T4 failures in every part of one run: the index queue throws, the first intent's row is damaged, the first execution row is damaged; the rest progress and the alarm is set", async () => {
    const s = await project(real, { execution: FAST });
    const a = await accepted(s, 40), b = await accepted(s, 45), c = await accepted(s, 50);
    // Row a: its stored payload is not JSON (permanent). Row c: an open intent.
    s.sqlite.exec(`DROP TRIGGER IF EXISTS commitments_lifecycle`);
    s.sqlite.prepare(`UPDATE commitments SET payload_json = '{not json' WHERE key = ?`).run(a.key);
    const t = tap(s);
    t.hooks.before = (op) => { if (op === "fence") throw new Error("unreachable"); };
    await settle(s, s.owner, c.key, { status: "failed", expectedStatus: "pending" });
    t.hooks.before = undefined;
    const drain = (s.core as any).drainOutbox;
    (s.core as any).drainOutbox = async () => { throw new Error("directory down"); };
    const from = s.alarms.length;
    await sleep(130);
    const run = await s.core.alarm().then(() => "resolved", (e: unknown) => `rejected ${String(e)}`);
    (s.core as any).drainOutbox = drain;
    console.info("T4 run:", run, "| a (damaged):", status(s, a.key), JSON.stringify(outbox(s, a.key)), "| b:", status(s, b.key), "| c (intent):", status(s, c.key), JSON.stringify(intents(s).map((i) => `${i.state}/${i.evidence}`)), "| alarms set in the run:", s.alarms.length - from, "last ms ahead:", s.alarms.at(-1)!.at - s.alarms.at(-1)!.set, "| history a:", JSON.stringify(history(s, a.key)));
    expect(run).toBe("resolved"); expect(status(s, b.key)).toBe("succeeded"); expect(status(s, c.key)).toBe("failed"); expect(status(s, a.key)).toBe("unknown"); expect(outbox(s, a.key).state).toBe("dead");
  }, 30_000);
});
