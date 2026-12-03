/**
 * S2b review, capacity (section 8 of the review, probe p4-capacity): every bound at its boundary.
 *
 * The review measured these limits and found them holding, but nothing in the S2b suite failed when the session or
 * commitment limit was removed (its mutation controls M4 and M5 survived). Each limit here has its last permitted
 * request, its first refused one (with nothing written for it), what frees a place, and what happens at once at the
 * boundary; each is killed by removing its check (docs/repositioning/s2b/remediation/mutations.py, C-1 to C-6). Over
 * the object's core in Node's SQLite (test/core.ts), with the synthetic adapters in memory.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { BOUNDS } from "../src/execution";
import { taskFor } from "../src/tasks";
import { realEngine } from "./core";
import { future } from "./s2b";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});

const count = (s: Project, sql: string, ...a: Array<string | number>) => (s.sqlite.prepare(sql).get(...a) as Json).n as number;
const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });
const openSession = (s: Project, principal: () => any) => s.call(principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
const hotelControl = (s: Project, control: Json) => {
  const name = `${s.tenantId}:${s.projectId}:hotel`;
  return s.adapters.get(s.adapters.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name, op: "control", control }) });
};

describe(`${BOUNDS.sessionsPerCredential} open sessions per credential`, () => {
  it("the 20th opens, the 21st is refused with nothing written; another credential is unaffected; ending one frees a place", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const opened: string[] = [];
    for (let i = 0; i < BOUNDS.sessionsPerCredential; i++) {
      const r = await openSession(s, cred.principal);
      expect(r.ok, `session ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
      opened.push((r.result as Json).sessionId);
    }
    const over = await openSession(s, cred.principal);
    expect(over.refusal).toMatchObject({ code: "capacity", detail: { reason: "session" } });
    expect(count(s, `SELECT COUNT(*) AS n FROM sessions WHERE credential_id = ?`, cred.credentialId)).toBe(BOUNDS.sessionsPerCredential);
    const other = await s.credential();
    expect((await openSession(s, other.principal)).ok).toBe(true);
    expect((await s.call(cred.principal(), "session-end", undefined, at(opened[0]!))).ok).toBe(true);
    expect((await openSession(s, cred.principal)).ok).toBe(true);
    expect((await openSession(s, cred.principal)).refusal).toMatchObject({ code: "capacity" });
  });

  it("expiry frees a place: one second before, still refused; one second after, opened", async () => {
    const s = await project(real, { execution: { SESSION_TTL_MS: "60000" } });
    const cred = await s.credential();
    for (let i = 0; i < BOUNDS.sessionsPerCredential; i++) expect((await openSession(s, cred.principal)).ok).toBe(true);
    const start = Date.now();
    try {
      vi.useFakeTimers({ now: start + 59_000, toFake: ["Date"] });
      expect((await openSession(s, cred.principal)).refusal).toMatchObject({ code: "capacity" });
      vi.setSystemTime(start + 61_000);
      expect((await openSession(s, cred.principal)).ok).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("three at once for the last place: exactly one opens", async () => {
    const s = await project(real);
    const cred = await s.credential();
    for (let i = 0; i < BOUNDS.sessionsPerCredential - 1; i++) expect((await openSession(s, cred.principal)).ok).toBe(true);
    const all = await Promise.all([openSession(s, cred.principal), openSession(s, cred.principal), openSession(s, cred.principal)]);
    expect(all.filter((r) => r.ok)).toHaveLength(1);
    expect(all.filter((r) => !r.ok).map((r) => r.refusal)).toEqual([expect.objectContaining({ code: "capacity" }), expect.objectContaining({ code: "capacity" })]);
    expect(count(s, `SELECT COUNT(*) AS n FROM sessions WHERE credential_id = ? AND ended_seq IS NULL`, cred.credentialId)).toBe(BOUNDS.sessionsPerCredential);
  });
});

describe(`${BOUNDS.openPerProject} open commitments per project`, () => {
  it("the 100th is accepted, the 101st refused with nothing written; two at once for the last place: one; a settlement or a dispatch frees a place; an unknown outcome keeps it", async () => {
    const s = await project(real);
    const creds: Array<Awaited<ReturnType<Project["credential"]>>> = [];
    for (let i = 0; i < 6; i++) creds.push(await s.credential());
    let n = 0;
    // Each commitment: its own session and its own booking details (a distinct operation). No alarm runs: all stay pending.
    const ready = async () => {
      const cred = creds[Math.floor(n / 18) % creds.length]!;
      const j = await toConfirmation(s, cred.principal, { days: 30 + n * 4 });
      n++;
      return { cred, j };
    };
    const open = () => count(s, `SELECT COUNT(*) AS n FROM commitments WHERE status IN ('pending', 'unknown')`);
    for (let i = 0; i < BOUNDS.openPerProject - 1; i++) {
      const { cred, j } = await ready();
      const r = await submit(s, cred.principal, j.session, j.reserve);
      expect(r.ok, `commitment ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
    }
    expect(open()).toBe(BOUNDS.openPerProject - 1);
    // Two distinct operations at once for the 100th place.
    const b = await ready();
    const c = await ready();
    const both = await Promise.all([submit(s, b.cred.principal, b.j.session, b.j.reserve), submit(s, c.cred.principal, c.j.session, c.j.reserve)]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(both.find((r) => !r.ok)!.refusal).toMatchObject({ code: "capacity", detail: { reason: "operation" } });
    expect(open()).toBe(BOUNDS.openPerProject);
    const loser = both[0]!.ok ? c : b;
    // The 101st: refused, and nothing is written for it.
    const rows = () => [count(s, `SELECT COUNT(*) AS n FROM commitments`), count(s, `SELECT COUNT(*) AS n FROM execution_outbox`), count(s, `SELECT COUNT(*) AS n FROM operations`)];
    const before = rows();
    const d = await ready();
    const over = await submit(s, d.cred.principal, d.j.session, d.j.reserve);
    expect(over.refusal).toMatchObject({ code: "capacity", detail: { reason: "operation" } });
    expect(rows()).toEqual(before);
    expect(count(s, `SELECT COUNT(*) AS n FROM commitments WHERE session_id = ?`, d.j.session)).toBe(0);
    // A person settles one as failed, with the fence's proof of no effect: a place is free, and the refused one is retried.
    const keys = (s.sqlite.prepare(`SELECT key FROM commitments WHERE status = 'pending' ORDER BY accepted_seq`).all() as Json[]).map((r) => r.key as string);
    const settled = await s.call(s.owner, "commitment-settle", { status: "failed", expectedStatus: "pending" }, { params: { key: keys[0]! } });
    expect(settled.result).toMatchObject({ outcome: "applied", status: "failed" });
    expect((await submit(s, d.cred.principal, d.j.session, d.j.reserve)).ok).toBe(true);
    expect((await submit(s, loser.cred.principal, loser.j.session, loser.j.reserve)).refusal).toMatchObject({ code: "capacity" });
    // An unknown outcome keeps its place: the five next due are held in progress at the adapter, and become unknown.
    const next = keys.slice(1, 1 + BOUNDS.duePerAlarm);
    for (const key of next) await hotelControl(s, { op: "fault", key, mode: "in-progress" });
    await s.core.alarm();
    expect(next.map((key) => (s.sqlite.prepare(`SELECT status FROM commitments WHERE key = ?`).get(key) as Json).status)).toEqual(next.map(() => "unknown"));
    expect(open()).toBe(BOUNDS.openPerProject);
    expect((await submit(s, loser.cred.principal, loser.j.session, loser.j.reserve)).refusal).toMatchObject({ code: "capacity" });
    // A dispatch that succeeds frees places: the next five due succeed (the unknown ones wait out their backoff).
    await s.core.alarm();
    expect(open()).toBe(BOUNDS.openPerProject - BOUNDS.duePerAlarm);
    expect((await submit(s, loser.cred.principal, loser.j.session, loser.j.reserve)).ok).toBe(true);
  }, 300_000);
});

describe(`${BOUNDS.recordsPerSession} records of each kind per session`, () => {
  it("action records: the 200th is recorded, the 201st refused; the accepted commitment's outcome is still recorded and readable", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok).toBe(true);
    const key = (r.result as Json).commitment.key as string;
    const records = () => count(s, `SELECT COUNT(*) AS n FROM action_records WHERE session_id = ?`, j.session);
    // Fill with retries of the same confirmation: each is recorded (a duplicate, answered with its own key).
    let last: Json = {};
    while (records() < BOUNDS.recordsPerSession - 1) last = await submit(s, cred.principal, j.session, j.reserve);
    const lastPermitted = await submit(s, cred.principal, j.session, j.reserve);
    expect(lastPermitted.refusal).toMatchObject({ code: "duplicate", detail: { key } });
    expect(records()).toBe(BOUNDS.recordsPerSession);
    void last;
    const over = await submit(s, cred.principal, j.session, j.reserve);
    expect(over.refusal).toMatchObject({ code: "capacity", detail: { reason: "session" } });
    expect(records()).toBe(BOUNDS.recordsPerSession);
    // Tool records full too: the outcome is recorded regardless, and the commitment reads as settled.
    while (count(s, `SELECT COUNT(*) AS n FROM tool_records WHERE session_id = ?`, j.session) < BOUNDS.recordsPerSession) {
      const t = await s.call(cred.principal(), "tool-call", { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: 2 }, at(j.session, { tool: "search_hotels" }));
      expect(t.ok, JSON.stringify(t.refusal)).toBe(true);
    }
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
    expect(count(s, `SELECT COUNT(*) AS n FROM tool_records WHERE commitment_key = ?`, key)).toBe(1);
    expect(count(s, `SELECT COUNT(*) AS n FROM tool_records WHERE session_id = ?`, j.session)).toBe(BOUNDS.recordsPerSession + 1);
    const read = await s.call(cred.principal(), "commitment-read", undefined, at(j.session, { key }));
    expect((read.result as Json).status).toBe("succeeded");
  }, 120_000);

  it("tool records: the 200th call is answered, the 201st refused with nothing written", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const session = ((await openSession(s, cred.principal)).result as Json).sessionId as string;
    const q = { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: 2 };
    for (let i = 0; i < BOUNDS.recordsPerSession; i++) {
      const r = await s.call(cred.principal(), "tool-call", q, at(session, { tool: "search_hotels" }));
      expect(r.ok, `call ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
    }
    const over = await s.call(cred.principal(), "tool-call", q, at(session, { tool: "search_hotels" }));
    expect(over.refusal).toMatchObject({ code: "capacity", detail: { reason: "session" } });
    expect(count(s, `SELECT COUNT(*) AS n FROM tool_records WHERE session_id = ?`, session)).toBe(BOUNDS.recordsPerSession);
  }, 120_000);

  it(`surfaces: the ${BOUNDS.surfacesPerSession}th is issued, the next refused with nothing written`, async () => {
    const s = await project(real);
    const cred = await s.credential();
    const session = ((await openSession(s, cred.principal)).result as Json).sessionId as string;
    for (let i = 0; i < BOUNDS.surfacesPerSession; i++) {
      const r = await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session));
      expect(r.ok, `surface ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
    }
    const over = await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session));
    expect(over.refusal).toMatchObject({ code: "capacity", detail: { reason: "surface" } });
    expect(count(s, `SELECT COUNT(*) AS n FROM surfaces WHERE session_id = ?`, session)).toBe(BOUNDS.surfacesPerSession);
  }, 120_000);
});

describe("the hotel payload identity (the review's M3)", () => {
  it("the reserve payload must name the confirmed hotel: another hotel id is refused, the confirmed one derives the operation", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const store = (s.core as any).store;
    const issuedSeq = (s.sqlite.prepare(`SELECT issued_seq FROM surfaces WHERE surface_id = ?`).get(j.surface.surfaceId) as Json).issued_seq as number;
    const hotel = taskFor("reserve-hotel", 1)!;
    const held = j.data.confirmation.hotelId as string;
    const other = (j.data.hotels as Json[]).map((h) => h.id as string).find((id) => id !== held)!;
    expect(hotel.operation.derive(store, { sessionId: j.session, payload: { hotelId: other }, issuedSeq })).toEqual({ refusal: "intent" });
    expect(hotel.operation.derive(store, { sessionId: j.session, payload: { hotelId: held }, issuedSeq })).toMatchObject({ details: { hotelId: held } });
    // End to end the payload is bound from the confirmation's data, which issuance already requires to be the
    // server's own (B2): the derive check above is the second line, and the reserve still succeeds.
    expect((await submit(s, cred.principal, j.session, j.reserve)).ok).toBe(true);
  });
});
