/**
 * N2 (independent review): replacement semantics cannot bypass the object's insert-only guarantees. SQLite's
 * `INSERT OR REPLACE` (and `REPLACE`) deletes a conflicting row without firing DELETE triggers, so guarding UPDATE and
 * DELETE alone is not enough. Every guarded table also refuses an insert that would collide with an existing row.
 *
 * Tested in the Worker runtime's own SQLite (workerd, through a test-only object that applies the same migrations),
 * and in Node's SQLite, where the review reproduced the bypass.
 */
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MIGRATIONS } from "../src/project-schema";
// @ts-expect-error: a plain ES module shared with the scripts
import { bundle, RUNTIME } from "../scripts/bundle.mjs";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

/** Rows to collide with: one of each guarded kind. */
const SEED = [
  `INSERT INTO definitions VALUES ('c', 1, 'h1', 'alg', '{"v":1}', 'i', 'b', 'upload', 'p', 1)`,
  `INSERT INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq, toolchain_epoch, build_sha256) VALUES ('v1', 'c', 1, 'h1', '0.9.1', '{}', 1, '[]', '[]', 0, 'p', 2, 1, 'b')`,
  `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES ('a1', 'c', 1, 'h1', '0.9.1', '{}', 'v1', 'approval', 0, 'p', 3, 1, 'b')`,
  `INSERT INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES ('w1', 'c', 1, 'h1', 1, 'p', 'safety', 4)`,
  `INSERT INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'p', 5)`,
  `INSERT INTO principal_fences (person_id, epoch, seq) VALUES ('m', 5, 6)`,
  `INSERT INTO audit (at, actor_kind, op, outcome_code, generation) VALUES ('t', 'person', 'definition.approve', 'forbidden', 0)`,
  `UPDATE meta SET value = '1' WHERE key = 'toolchain_epoch'`,
  // S1c
  `INSERT INTO audiences (audience_id, slug, created_by, seq) VALUES ('au1', 'partners', 'p', 7)`,
  `INSERT INTO publications (publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, build_sha256, pins_json, published_by, seq) VALUES ('pub1', 'c', 1, 'h1', '0.9.1', 'a1', 0, 'au1', 1, 'b', '{}', 'p', 8)`,
  `INSERT INTO credentials (credential_id, label, audience_id, scopes_json, created_by, created_seq, expires_at_ms) VALUES ('cr1', 'agent', 'au1', '["discover"]', 'p', 9, 99)`,
  `INSERT INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES ('cr1', 1, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', NULL, 9)`,
];

/** Each tries to replace or overwrite a guarded row; every one must be refused. */
const ATTACKS: Array<[string, string]> = [
  ["definition, INSERT OR REPLACE", `INSERT OR REPLACE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
  ["definition, REPLACE", `REPLACE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
  ["definition, upsert", `INSERT INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9) ON CONFLICT (composition, version) DO UPDATE SET definition_json = excluded.definition_json`],
  ["definition, INSERT OR IGNORE", `INSERT OR IGNORE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
  ["validation, INSERT OR REPLACE", `INSERT OR REPLACE INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq) VALUES ('v1', 'c', 1, 'h1', '0.9.1', '{}', 0, '[]', '[]', 0, 'p', 9)`],
  ["approval, INSERT OR REPLACE", `INSERT OR REPLACE INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq) VALUES ('a1', 'c', 1, 'h1', '1.0', '{}', 'v1', 'approval', 9, 'p', 9)`],
  ["audit, INSERT OR REPLACE", `INSERT OR REPLACE INTO audit (seq, at, actor_kind, op, outcome_code, generation) VALUES (1, 't', 'person', 'definition.approve', 'ok', 0)`],
  ["withdrawal, INSERT OR REPLACE by id", `INSERT OR REPLACE INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq, restored_generation, restored_by) VALUES ('w1', 'c', 1, 'h1', 1, 'p', 'safety', 4, 2, 'p')`],
  ["withdrawal, a second current one replacing the first", `INSERT OR REPLACE INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES ('w2', 'c', 1, 'h1', 3, 'p', 'other', 9)`],
  ["member, a second live grant replacing the first", `INSERT OR REPLACE INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'x', 9)`],
  ["fence, lowered by replacement", `INSERT OR REPLACE INTO principal_fences (person_id, epoch, seq) VALUES ('m', 1, 9)`],
  ["toolchain epoch, lowered", `UPDATE meta SET value = '0' WHERE key = 'toolchain_epoch'`],
  // S1c
  ["audience, INSERT OR REPLACE", `INSERT OR REPLACE INTO audiences (audience_id, slug, created_by, seq) VALUES ('au1', 'other', 'x', 99)`],
  ["audience, renamed", `UPDATE audiences SET slug = 'other' WHERE audience_id = 'au1'`],
  ["publication, INSERT OR REPLACE", `INSERT OR REPLACE INTO publications (publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, build_sha256, pins_json, published_by, seq) VALUES ('pub1', 'c', 1, 'h1', '1.0', 'a1', 9, 'au1', 9, 'b', '{}', 'x', 99)`],
  ["publication, a second live one replacing the first", `INSERT OR REPLACE INTO publications (publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, build_sha256, pins_json, published_by, seq) VALUES ('pub2', 'c', 1, 'h1', '0.9.1', 'a1', 0, 'au1', 1, 'b', '{}', 'x', 99)`],
  ["publication, approval rebound", `UPDATE publications SET approval_id = 'v1' WHERE publication_id = 'pub1'`],
  ["publication, epoch moved", `UPDATE publications SET toolchain_epoch = 9 WHERE publication_id = 'pub1'`],
  ["publication, DELETE", `DELETE FROM publications`],
  ["credential, INSERT OR REPLACE", `INSERT OR REPLACE INTO credentials (credential_id, label, audience_id, scopes_json, created_by, created_seq, expires_at_ms) VALUES ('cr1', 'agent', 'au1', '["discover","act"]', 'x', 99, 999999)`],
  ["credential, expiry extended", `UPDATE credentials SET expires_at_ms = 999999 WHERE credential_id = 'cr1'`],
  ["credential, scopes widened", `UPDATE credentials SET scopes_json = '["discover","session","act"]' WHERE credential_id = 'cr1'`],
  ["credential, audience moved", `UPDATE credentials SET audience_id = 'au2' WHERE credential_id = 'cr1'`],
  ["credential, DELETE", `DELETE FROM credentials`],
  ["secret, replaced", `INSERT OR REPLACE INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES ('cr1', 1, 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', NULL, 99)`],
  ["secret, a second slot reusing a hash", `INSERT OR REPLACE INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES ('cr1', 2, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', NULL, 99)`],
  ["secret, rewritten", `UPDATE credential_secrets SET secret_sha256 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' WHERE credential_id = 'cr1'`],
  ["secret, DELETE", `DELETE FROM credential_secrets`],
];
const CHECK = [`SELECT definition_sha256 FROM definitions`, `SELECT ok FROM validations`, `SELECT message_version FROM approvals`, `SELECT outcome_code FROM audit`, `SELECT withdrawal_id, restored_generation FROM withdrawals`, `SELECT granted_by FROM members`, `SELECT epoch FROM principal_fences`, `SELECT slug FROM audiences`, `SELECT approval_id, toolchain_epoch, revoked_seq FROM publications`, `SELECT expires_at_ms, scopes_json, audience_id, revoked_seq FROM credentials`, `SELECT slot, secret_sha256, not_after_ms FROM credential_secrets`];
const EXPECTED = [[{ definition_sha256: "h1" }], [{ ok: 1 }], [{ message_version: "0.9.1" }], [{ outcome_code: "forbidden" }], [{ withdrawal_id: "w1", restored_generation: null }], [{ granted_by: "p" }], [{ epoch: 5 }], [{ slug: "partners" }], [{ approval_id: "a1", toolchain_epoch: 1, revoked_seq: null }], [{ expires_at_ms: 99, scopes_json: '["discover"]', audience_id: "au1", revoked_seq: null }], [{ slot: 1, secret_sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", not_after_ms: null }]];
const REFUSED = /insert-only|only rises|UNIQUE|PRIMARY KEY|revoked once|never deleted|deadline once/;

describe("N2 in the Worker runtime's SQLite", () => {
  let mf: Miniflare;
  let dir: string;
  const run = async (statements: string[]) => (await (await mf.dispatchFetch("http://probe.local/", { method: "POST", body: JSON.stringify({ statements }) })).json()) as Array<{ ok: boolean; rows?: unknown[]; error?: string }>;
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "authority-n2-"));
    const { outfile } = await bundle("test/fixtures/sql-probe.ts", join(dir, "probe.mjs"));
    mf = new Miniflare(convertV4MiniflareOptions({ modules: [{ type: "ESModule", path: "probe.mjs", contents: readFileSync(outfile, "utf8") }], compatibilityDate: RUNTIME.compatibilityDate, durableObjects: { PROBE: { className: "Probe", useSQLite: true } } } as never));
    await mf.ready;
    const seeded = await run(SEED);
    expect(seeded.every((r) => r.ok)).toBe(true);
  });
  afterAll(async () => {
    await mf.dispose();
    rmSync(dir, { recursive: true, force: true });
  });

  it("refuses every replacement, upsert and ignored collision, and every row stays as it was", async () => {
    const results = await run(ATTACKS.map(([, s]) => s));
    for (const [i, [name]] of ATTACKS.entries()) expect([name, results[i]!.ok, REFUSED.test(results[i]!.error ?? "")]).toEqual([name, false, true]);
    const after = await run(CHECK);
    expect(after.map((r) => r.rows)).toEqual(EXPECTED);
  });

  it("still allows what the authority does: a new row of each kind, a restoration once, a revocation once, a rising fence", async () => {
    const results = await run([
      `INSERT INTO definitions VALUES ('c', 2, 'h3', 'alg', '{"v":3}', 'i', 'b', 'upload', 'p', 10)`,
      `UPDATE withdrawals SET restored_generation = 2, restored_by = 'p' WHERE withdrawal_id = 'w1'`,
      `UPDATE members SET revoked_seq = 11, revoked_by = 'p' WHERE person_id = 'm'`,
      `UPDATE principal_fences SET epoch = 6, seq = 12 WHERE person_id = 'm'`,
      `UPDATE meta SET value = '2' WHERE key = 'toolchain_epoch'`,
      `INSERT INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'p', 13)`,
      // S1c: a publication revoked once, a credential revoked once, a secret's deadline set once, a new secret slot
      `UPDATE publications SET revoked_seq = 14, revoked_by = 'p', revoke_reason = 'revoked' WHERE publication_id = 'pub1'`,
      `UPDATE credentials SET revoked_seq = 15, revoked_by = 'p' WHERE credential_id = 'cr1'`,
      `UPDATE credential_secrets SET not_after_ms = 50 WHERE credential_id = 'cr1' AND slot = 1`,
      `INSERT INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES ('cr1', 2, 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', NULL, 16)`,
    ]);
    expect(results.map((r) => r.ok)).toEqual([true, true, true, true, true, true, true, true, true, true]);
    // ...and each only once: nothing is revived, un-revoked or extended.
    const again = await run([
      `UPDATE publications SET revoked_seq = NULL, revoke_reason = NULL WHERE publication_id = 'pub1'`,
      `UPDATE publications SET revoked_seq = 99, revoke_reason = 'toolchain' WHERE publication_id = 'pub1'`,
      `UPDATE credentials SET revoked_seq = NULL, revoked_by = NULL WHERE credential_id = 'cr1'`,
      `UPDATE credential_secrets SET not_after_ms = 999999 WHERE credential_id = 'cr1' AND slot = 1`,
    ]);
    for (const r of again) expect([r.ok, REFUSED.test(r.error ?? "")]).toEqual([false, true]);
  });
});

describe("N2 in Node's SQLite (the review's L3, now refused)", () => {
  it("the same attacks are refused there too", () => {
    const db = new DatabaseSync(":memory:");
    for (const m of MIGRATIONS) for (const s of m) db.exec(s);
    for (const s of SEED) db.exec(s);
    for (const [name, s] of ATTACKS) expect([name, (() => { try { db.exec(s); return "accepted"; } catch { return "refused"; } })()]).toEqual([name, "refused"]);
    expect(CHECK.map((q) => db.prepare(q).all().map((r) => ({ ...r })))).toEqual(EXPECTED);
  });
});
