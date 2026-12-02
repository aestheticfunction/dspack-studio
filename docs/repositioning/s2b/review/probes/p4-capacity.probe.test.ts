/**
 * Independent review probes (untracked). Node core. Section 9 (capacity at its boundaries) and section 5 (uniqueness).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { BOUNDS } from "../src/execution";
import { realEngine } from "../test/core";
import { future, press } from "../test/s2b";
import { project, submit, toConfirmation, type Project } from "../test/s2b-core";

type Json = Record<string, any>;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
const settle = (s: Project, who: any, key: string, body: Json) => s.call(who, "commitment-settle", body, { params: { key } });
const count = (s: Project, sql: string, ...a: any[]) => (s.sqlite.prepare(sql).get(...a) as Json).n as number;
const at = (session: string, extra: Json = {}) => ({ params: { session, ...extra } });

describe("F: 100 open commitments per project", () => {
  it("the 100th is accepted, the 101st refused; two at once for the last place: one; a settled or dispatched one frees a place; unknown still counts", async () => {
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
    const t0 = Date.now();
    for (let i = 0; i < BOUNDS.openPerProject - 2; i++) {
      const { cred, j } = await ready();
      const r = await submit(s, cred.principal, j.session, j.reserve);
      expect(r.ok, `commitment ${i + 1}: ${JSON.stringify(r.refusal)}`).toBe(true);
    }
    expect(count(s, `SELECT COUNT(*) AS n FROM commitments WHERE status = 'pending'`)).toBe(98);
    const a = await ready();
    const r99 = await submit(s, a.cred.principal, a.j.session, a.j.reserve);
    expect(r99.ok).toBe(true);
    // Two distinct operations at once for the 100th place.
    const b = await ready();
    const c = await ready();
    const both = await Promise.all([submit(s, b.cred.principal, b.j.session, b.j.reserve), submit(s, c.cred.principal, c.j.session, c.j.reserve)]);
    console.info("F1 built 99 in ms:", Date.now() - t0, "| two at once for the 100th place:", JSON.stringify(both.map((r) => (r.ok ? "accepted" : r.refusal))));
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(count(s, `SELECT COUNT(*) AS n FROM commitments WHERE status IN ('pending','unknown')`)).toBe(100);
    const loser = both[0]!.ok ? c : b;
    // The first refused: another distinct operation.
    const d = await ready();
    const over = await submit(s, d.cred.principal, d.j.session, d.j.reserve);
    console.info("F1 101st:", JSON.stringify(over.refusal), "| rows written for it: commitments", count(s, `SELECT COUNT(*) AS n FROM commitments WHERE session_id = ?`, d.j.session), "outbox", count(s, `SELECT COUNT(*) AS n FROM execution_outbox`));
    expect(over.refusal).toMatchObject({ code: "capacity" });
    expect(count(s, `SELECT COUNT(*) AS n FROM execution_outbox`)).toBe(100);
    // A person settles one as failed (fence: proven no effect): a place is free; the refused confirmation can be retried.
    const firstKey = s.commitments()[0].key as string;
    expect((await settle(s, s.owner, firstKey, { status: "failed", expectedStatus: "pending" })).ok).toBe(true);
    const retry = await submit(s, d.cred.principal, d.j.session, d.j.reserve);
    console.info("F1 after one settlement, the refused confirmation retried:", retry.ok ? "accepted" : JSON.stringify(retry.refusal));
    expect(retry.ok).toBe(true);
    expect((await submit(s, loser.cred.principal, loser.j.session, loser.j.reserve)).refusal).toMatchObject({ code: "capacity" });
    // An unknown outcome still holds its place: make one unknown (the adapter keeps the key in progress), then try again.
    const hotel = [...s.adapters.instances.entries()].find(([name]) => name.endsWith(":hotel"))![1];
    const second = s.commitments()[1].key as string;
    await hotel.core.fetch(new Request("https://adapter.internal/", { method: "POST", body: JSON.stringify({ name: [...s.adapters.instances.keys()].find((k) => k.endsWith(":hotel")), op: "control", control: { op: "fault", key: second, mode: "in-progress", delayMs: 0 } }) }));
    await s.core.alarm(); // five rows, oldest first: #1 is done (settled), then #2 (unknown), #3..#5 succeed
    const states = s.sqlite.prepare(`SELECT status, COUNT(*) AS n FROM commitments GROUP BY status`).all() as Json[];
    console.info("F1 after one alarm run:", JSON.stringify(states));
    const open = count(s, `SELECT COUNT(*) AS n FROM commitments WHERE status IN ('pending','unknown')`);
    const again = await submit(s, loser.cred.principal, loser.j.session, loser.j.reserve);
    console.info("F1 open now:", open, "| the earlier loser retried:", again.ok ? "accepted" : JSON.stringify(again.refusal));
    expect(again.ok).toBe(open < 100);
  }, 300_000);
});

describe("G: per-session record limits", () => {
  it("200 action records: the 200th is recorded, the 201st refused; refused actions count; the outcome of an accepted commitment is still recorded", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const j = await toConfirmation(s, cred.principal);
    const before = count(s, `SELECT COUNT(*) AS n FROM action_records WHERE session_id = ?`, j.session);
    const r = await submit(s, cred.principal, j.session, j.reserve);
    expect(r.ok).toBe(true);
    const key = (r.result as Json).commitment.key as string;
    // Fill with retries of the same confirmation (each a recorded duplicate refusal).
    let last: Json = {};
    let i = before + 1;
    for (; i < BOUNDS.recordsPerSession; i++) last = await submit(s, cred.principal, j.session, j.reserve);
    const full = count(s, `SELECT COUNT(*) AS n FROM action_records WHERE session_id = ?`, j.session);
    const over = await submit(s, cred.principal, j.session, j.reserve);
    console.info("G1 records before:", before, "| at the limit:", full, "last answer:", JSON.stringify(last.refusal), "| next:", JSON.stringify(over.refusal), "| rows:", count(s, `SELECT COUNT(*) AS n FROM action_records WHERE session_id = ?`, j.session));
    expect(full).toBe(200);
    expect(over.refusal).toMatchObject({ code: "capacity" });
    await s.core.alarm();
    expect(s.commitments()[0].status).toBe("succeeded");
    expect(count(s, `SELECT COUNT(*) AS n FROM tool_records WHERE commitment_key = ?`, key)).toBe(1);
    const read = await s.call(cred.principal(), "commitment-read", undefined, at(j.session, { key }));
    expect((read.result as Json).status).toBe("succeeded");
  }, 120_000);

  it("200 tool records and 200 surfaces per session: the last permitted and the first refused", async () => {
    const s = await project(real);
    const cred = await s.credential();
    const open = await s.call(cred.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    const session = (open.result as Json).sessionId as string;
    const q = { destination: "Lisbon", checkIn: future(50), checkOut: future(53), guests: 2 };
    let ok = 0;
    let refusal: unknown = null;
    for (let i = 0; i < 202; i++) {
      const r = await s.call(cred.principal(), "tool-call", q, at(session, { tool: "search_hotels" }));
      if (r.ok) ok++;
      else refusal = refusal ?? { at: i + 1, ...r.refusal };
    }
    console.info("G2 tool calls accepted:", ok, "| first refused:", JSON.stringify(refusal));
    expect(ok).toBe(200);
    let sok = 0;
    let srefusal: unknown = null;
    for (let i = 0; i < 202; i++) {
      const r = await s.call(cred.principal(), "surface-issue", { reference: s.refs["hotel-search"], data: {} }, at(session));
      if (r.ok) sok++;
      else srefusal = srefusal ?? { at: i + 1, ...r.refusal };
    }
    console.info("G2 surfaces issued:", sok, "| first refused:", JSON.stringify(srefusal));
    expect(sok).toBe(200);
  }, 120_000);

  it("session expiry frees a place among the credential's 20 (session lifetime shortened to one minute)", async () => {
    const s = await project(real);
    (s.core as any).env.SESSION_TTL_MS = "60000";
    const cred = await s.credential();
    const open = () => s.call(cred.principal(), "session-open", { protocolVersion: "0.9.1", references: [s.refs["hotel-search"], s.refs["hotel-results"]], task: { id: "reserve-hotel", version: 1 } });
    for (let i = 0; i < 20; i++) expect((await open()).ok).toBe(true);
    expect((await open()).refusal).toMatchObject({ code: "capacity" });
    vi.useFakeTimers({ now: Date.now() + 59_000, toFake: ["Date"] });
    const before = await open();
    vi.setSystemTime(Date.now() + 2_000);
    const after = await open();
    vi.useRealTimers();
    console.info("G3 one second before expiry:", JSON.stringify(before.refusal ?? "ok"), "| one second after:", JSON.stringify(after.refusal ?? "ok"));
    expect(before.ok).toBe(false);
    expect(after.ok).toBe(true);
  });
});

describe("H: one business operation, however it is reached", () => {
  it("two sessions of two credentials confirm the same booking at once: one commitment; the loser learns no key", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const c2 = await s.credential();
    const j1 = await toConfirmation(s, c1.principal);
    const j2 = await toConfirmation(s, c2.principal);
    expect(j2.held.intentId).toBe(j1.held.intentId);
    const rs = await Promise.all([submit(s, c1.principal, j1.session, j1.reserve), submit(s, c2.principal, j2.session, j2.reserve)]);
    console.info("H1:", JSON.stringify(rs.map((r) => (r.ok ? "accepted" : r.refusal))));
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(s.commitments()).toHaveLength(1);
    expect(JSON.stringify(rs.find((r) => !r.ok)!.refusal)).not.toContain("surface-");
  });

  it("the storage itself refuses a second open commitment for an operation, and a change to a final outcome", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const j1 = await toConfirmation(s, c1.principal);
    expect((await submit(s, c1.principal, j1.session, j1.reserve)).ok).toBe(true);
    const row = s.sqlite.prepare(`SELECT * FROM commitments`).get() as Json;
    const cols = Object.keys(row);
    const insert = (over: Json) => {
      const v = { ...row, ...over };
      try {
        s.sqlite.prepare(`INSERT INTO commitments (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...cols.map((c) => v[c]));
        return "inserted";
      } catch (e) {
        return `refused: ${(e as Error).message}`;
      }
    };
    const tryRun = (sql: string, ...a: any[]) => {
      try {
        s.sqlite.prepare(sql).run(...a);
        return "ran";
      } catch (e) {
        return `refused: ${(e as Error).message}`;
      }
    };
    const out = {
      secondOpenSameOperation: insert({ key: row.key.replace(/^surface-[0-9a-f]{4}/, "surface-ffff"), surface_id: "surface-" + "e".repeat(32), attempt: 2, accepted_seq: row.accepted_seq + 1000 }),
      replace: tryRun(`INSERT OR REPLACE INTO commitments (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, ...cols.map((c) => (c === "status" ? "failed" : row[c]))),
      deleteRow: tryRun(`DELETE FROM commitments WHERE key = ?`, row.key),
      changeOperation: tryRun(`UPDATE commitments SET operation_id = ? WHERE key = ?`, "0".repeat(64), row.key),
    };
    await s.core.alarm();
    Object.assign(out, {
      finalToFailed: tryRun(`UPDATE commitments SET status = 'failed' WHERE key = ?`, row.key),
      finalToPending: tryRun(`UPDATE commitments SET status = 'pending' WHERE key = ?`, row.key),
      outboxReopen: tryRun(`UPDATE execution_outbox SET state = 'queued' WHERE key = ?`, row.key),
      deleteOperation: tryRun(`DELETE FROM operations`),
      deleteIntent: tryRun(`DELETE FROM booking_intents`),
      deleteHistory: tryRun(`DELETE FROM commitment_history`),
      thirdAfterSucceeded: insert({ key: row.key.replace(/^surface-[0-9a-f]{4}/, "surface-eeee"), surface_id: "surface-" + "d".repeat(32), attempt: 2, status: "pending", accepted_seq: row.accepted_seq + 2000 }),
    });
    console.info("H2:", JSON.stringify(out, null, 1));
    expect(out.secondOpenSameOperation).toMatch(/refused/);
    expect((out as Json).thirdAfterSucceeded).toMatch(/refused/);
    expect((out as Json).finalToFailed).toMatch(/refused/);
  });

  it("a new reservation while the last one for the same details is unresolved is refused; after it succeeds it is a new intent needing a fresh screen", async () => {
    const s = await project(real);
    const c1 = await s.credential();
    const j1 = await toConfirmation(s, c1.principal);
    const hotelId = j1.held.hotelId as string;
    const hold = (extra: Json = {}) => s.call(c1.principal(), "tool-call", { hotelId, ...extra }, at(j1.session, { tool: "hold_choice" }));
    const beforeAccept = await hold({ newReservation: true });
    const j1b = await toConfirmation(s, c1.principal, { session: j1.session });
    const r = await submit(s, c1.principal, j1b.session, j1b.reserve);
    expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
    const whilePending = await hold({ newReservation: true });
    await s.core.alarm();
    const afterSuccess = await hold({ newReservation: true });
    const replayOld = await submit(s, c1.principal, j1.session, j1b.reserve);
    const intents = s.sqlite.prepare(`SELECT ordinal FROM booking_intents ORDER BY ordinal`).all();
    console.info("H3 before any acceptance:", JSON.stringify((beforeAccept.result as Json)?.result ?? beforeAccept.refusal), "| while pending:", JSON.stringify((whilePending.result as Json)?.result ?? whilePending.refusal), "| after success:", JSON.stringify(((afterSuccess.result as Json)?.result as Json)?.ordinal), "| old confirmation replayed:", JSON.stringify(replayOld.refusal), "| intents:", JSON.stringify(intents));
    expect(s.commitments()).toHaveLength(1);
  });
});
