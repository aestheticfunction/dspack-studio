/**
 * S2b: what storage itself refuses (decision 179, COM-4), and what the object does with a record it cannot trust
 * (decision 181), over the object's core in Node's SQLite (test/core.ts).
 *
 * Immutability is the schema's: a terminal outcome never changes, history and records are insert-only, a surface is
 * replaced once, a session ends once, a finished outbox row never changes, and at most one commitment holds an
 * operation's lock. The adapters' own records are final once settled. Corruption is simulated the only way it could
 * happen, below the object: a trigger dropped and a row rewritten. The object then refuses with
 * `authority-unavailable` and logs only an error class.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Engine } from "../src/engine";
import { realEngine } from "./core";
import { project, submit, toConfirmation, type Project } from "./s2b-core";

type Json = Record<string, any>;
let real: Engine;
const lines: string[] = [];
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation((s: string) => void lines.push(String(s)));
  real = await realEngine();
});

/** A project with one reservation accepted and dispatched (succeeded), and one accepted and left pending. */
async function world(): Promise<{ s: Project; done: string; pending: string; session: string }> {
  const s = await project(real);
  const a = await s.credential();
  const j = await toConfirmation(s, a.principal);
  const r = await submit(s, a.principal, j.session, j.reserve);
  expect(r.ok, JSON.stringify(r.refusal)).toBe(true);
  await s.core.alarm();
  const b = await s.credential();
  // Another booking (another hotel), accepted and not yet dispatched.
  const k = await toConfirmation(s, b.principal, { hotel: 2 });
  const p = await submit(s, b.principal, k.session, k.reserve);
  expect(p.ok, JSON.stringify(p.refusal)).toBe(true);
  return { s, done: (r.result as Json).commitment.key, pending: (p.result as Json).commitment.key, session: j.session };
}

const refused = (s: Project, sql: string, ...params: Array<string | number>) => expect(() => s.sqlite.prepare(sql).run(...params)).toThrow();

describe("storage refuses what the rules never do", () => {
  it("a terminal outcome never changes; a commitment moves only forward, and nothing else about it changes", async () => {
    const { s, done, pending } = await world();
    for (const status of ["failed", "unknown", "pending"]) refused(s, `UPDATE commitments SET status = ? WHERE key = ?`, status, done);
    refused(s, `UPDATE commitments SET payload_json = '{}' WHERE key = ?`, pending);
    refused(s, `UPDATE commitments SET operation_id = ? WHERE key = ?`, "f".repeat(64), pending);
    refused(s, `UPDATE commitments SET status = 'pending' WHERE key = ?`, pending);
    refused(s, `DELETE FROM commitments WHERE key = ?`, pending);
    expect(s.sqlite.prepare(`SELECT status FROM commitments WHERE key = ?`).get(done)).toEqual({ status: "succeeded" });
  });

  it("at most one commitment holds an operation's lock, whatever an insert says", async () => {
    const { s, pending } = await world();
    const row = s.sqlite.prepare(`SELECT * FROM commitments WHERE key = ?`).get(pending) as Json;
    // A surface of this project with no commitment: the forged rows below break no constraint but the lock.
    const free = (s.sqlite.prepare(`SELECT surface_id FROM surfaces WHERE surface_id NOT IN (SELECT surface_id FROM commitments) LIMIT 1`).get() as Json).surface_id as string;
    const forged = (status: string, attempt: number): Json => ({ ...row, key: `${free}/reserve/reserve`, surface_id: free, attempt, status });
    const insert = (verb: string, r: Json) => {
      const cols = Object.keys(r);
      return s.sqlite.prepare(`${verb} INTO commitments (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).run(...(cols.map((c) => r[c]) as Array<string | number>));
    };
    for (const status of ["pending", "unknown", "succeeded"]) {
      expect(() => insert("INSERT", forged(status, 2))).toThrow();
      expect(() => insert("INSERT OR REPLACE", forged(status, 2))).toThrow();
    }
    // Positive control: the same row as a failed attempt, which never holds the lock, is stored.
    expect(() => insert("INSERT", forged("failed", 2))).not.toThrow();
    expect((s.sqlite.prepare(`SELECT COUNT(*) AS n FROM commitments WHERE operation_id = ? AND status IN ('pending', 'unknown', 'succeeded')`).get(row.operation_id) as Json).n).toBe(1);
  });

  it("history, records, operations, intents, references and the agent audit are insert-only; surfaces and sessions change once", async () => {
    const { s, session } = await world();
    for (const t of ["commitment_history", "action_records", "tool_records", "operations", "booking_intents", "session_references", "agent_audit"]) {
      refused(s, `DELETE FROM ${t}`);
      refused(s, `UPDATE ${t} SET seq = seq + 1000`.replace("operations SET seq", "operations SET created_seq").replace("booking_intents SET seq", "booking_intents SET created_seq").replace("session_references SET seq = seq + 1000", "session_references SET step = 'x'"));
    }
    refused(s, `UPDATE surfaces SET pins_json = '{}' WHERE session_id = ?`, session);
    refused(s, `UPDATE surfaces SET replaced_seq = 999999 WHERE session_id = ? AND replaced_seq IS NOT NULL`, session);
    refused(s, `DELETE FROM surfaces`);
    refused(s, `UPDATE sessions SET credential_id = 'x' WHERE session_id = ?`, session);
    refused(s, `UPDATE sessions SET expires_at_ms = expires_at_ms + 1 WHERE session_id = ?`, session);
    refused(s, `DELETE FROM sessions`);
    refused(s, `UPDATE execution_outbox SET state = 'queued' WHERE state = 'done'`);
    refused(s, `DELETE FROM execution_outbox`);
  });

  it("the adapters' records: an effect is final once settled, an estimate is converted once, a booking is never changed", async () => {
    const { s, done } = await world();
    const [, instance] = [...s.adapters.instances.entries()].find(([name]) => name.endsWith(":hotel"))!;
    const db = instance.sqlite;
    expect(db.prepare(`SELECT state FROM effects WHERE key = ?`).get(done)).toEqual({ state: "succeeded" });
    expect(() => db.prepare(`UPDATE effects SET state = 'failed-no-effect' WHERE key = ?`).run(done)).toThrow();
    expect(() => db.prepare(`DELETE FROM effects`).run()).toThrow();
    expect(() => db.prepare(`UPDATE bookings SET hotel_id = 'h-999'`).run()).toThrow();
    expect(() => db.prepare(`DELETE FROM bookings`).run()).toThrow();
  });
});

describe("a record the object cannot trust refuses, and logs only its class", () => {
  /** Rewrite one stored value below the object, as corruption would: drop the guard, change the row. */
  const corrupt = (s: Project, trigger: string, sql: string, ...params: Array<string | number>) => {
    s.sqlite.exec(`DROP TRIGGER ${trigger}`);
    s.sqlite.prepare(sql).run(...params);
  };

  const cases: Array<[string, (s: Project, surfaceId: string) => void]> = [
    ["a surface's pins that are not a complete pin record", (s, id) => corrupt(s, "surfaces_replace_once", `UPDATE surfaces SET pins_json = ? WHERE surface_id = ?`, JSON.stringify({ composition: "hotel-results" }), id)],
    ["a surface's pins in an unsupported A2UI version", (s, id) => {
      const row = s.sqlite.prepare(`SELECT pins_json FROM surfaces WHERE surface_id = ?`).get(id) as Json;
      corrupt(s, "surfaces_replace_once", `UPDATE surfaces SET pins_json = ? WHERE surface_id = ?`, JSON.stringify({ ...JSON.parse(row.pins_json), messageVersion: "0.8" }), id);
    }],
    ["a surface's issued actions of the wrong shape", (s, id) => corrupt(s, "surfaces_replace_once", `UPDATE surfaces SET actions_json = ? WHERE surface_id = ?`, JSON.stringify([{ name: "reserve", componentId: "reserve", payload: { hotelId: { nested: true } }, carries: [], consequential: true }]), id)],
    ["an approval's pins that do not parse", (s, id) => {
      const a = s.sqlite.prepare(`SELECT approval_id FROM surfaces WHERE surface_id = ?`).get(id) as Json;
      corrupt(s, "approvals_no_update", `UPDATE approvals SET pins_json = 'not json' WHERE approval_id = ?`, a.approval_id);
    }],
    ["a definition whose stored text no longer hashes as recorded", (s) => corrupt(s, "definitions_no_update", `UPDATE definitions SET definition_json = replace(definition_json, 'Hotel results', 'Hotel resultz') WHERE composition = 'hotel-results'`)],
  ];

  for (const [what, damage] of cases) {
    it(`${what}: the action is refused, nothing is committed, and the log names only an error class`, async () => {
      const s = await project(real);
      const a = await s.credential();
      const j = await toConfirmation(s, a.principal);
      damage(s, j.surface.surfaceId);
      lines.length = 0;
      const r = await submit(s, a.principal, j.session, j.reserve);
      expect(r.refusal).toEqual({ code: "authority-unavailable" });
      expect(s.commitments()).toEqual([]);
      const errors = lines.map((l) => JSON.parse(l)).filter((l) => l.event === "error");
      expect(errors.length).toBeGreaterThan(0);
      for (const e of errors) expect(Object.keys(e).sort()).toEqual(expect.arrayContaining(["errorClass", "event"]));
      expect(lines.join("\n")).not.toMatch(/hotel|Hotel|surface-[0-9a-f]|h-10/);
    });
  }
});
