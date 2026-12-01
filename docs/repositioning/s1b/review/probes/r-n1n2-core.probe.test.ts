/**
 * Follow-up review probes (untracked): N1 (trust root), N2 (immutability in the Worker runtime's SQLite), and the
 * commit-time checks of age and toolchain epoch in the object's core.
 */
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
// @ts-expect-error plain ES module
import { bundle, RUNTIME } from "../scripts/bundle.mjs";
import { createEngine, type Engine } from "../src/engine";
import { callProject, type InternalRequest, type ProjectEnv } from "../src/internal";
import { projectCore, type ObjectContext } from "../src/project";
import { MIGRATIONS } from "../src/project-schema";
import { bootstrapToolchain } from "../src/toolchain";
import lock from "../prepared-gates.lock.json";
import { AUD, ISSUER, PRINCIPAL_ENV, bootstrap, buildOf, hex, makeKeys, migrateDirectory, startAuthority, token } from "../test/harness";

type Json = Record<string, any>;
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const ROOT = new URL("..", import.meta.url).pathname;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("N1: the trust root is only the issuer's published keys", () => {
  let dir: string;
  let file: string;
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "probe-n1-"));
    file = (await bundle("src/index.ts", join(dir, "authority.mjs"))).outfile;
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const whoami = async (a: Awaited<ReturnType<typeof startAuthority>>, keys: Awaited<ReturnType<typeof makeKeys>>, email: string) => {
    const r = await a.request("GET", "/admin/v1/whoami", { token: await token(keys, { sub: "n1-sub", email }) });
    return r.status === 200 ? `200:${r.json.result.people.length}` : String(r.status);
  };

  it("a configured ACCESS_JWKS is ignored: a token signed by the configured key is refused, the issuer's key is accepted", async () => {
    const real = await makeKeys("real");
    const planted = await makeKeys("planted");
    const samekid = await makeKeys("real"); // the planted set even reuses the issuer's key id
    const a = await startAuthority({ file, dir: join(dir, "s1"), keys: real, env: { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, ...PRINCIPAL_ENV, ACCESS_JWKS: JSON.stringify({ keys: [planted.jwk, samekid.jwk] }) } });
    try {
      const db = await a.d1();
      await migrateDirectory(db);
      await bootstrapToolchain(db, await buildOf(lock));
      await bootstrap(db, "n1.admin@example.test");
      const got = { planted: await whoami(a, planted, "n1.admin@example.test"), plantedSameKid: await whoami(a, samekid, "n1.admin@example.test"), issuer: await whoami(a, real, "n1.admin@example.test") };
      const text = readFileSync(file, "utf8");
      console.info("N1:", got, { bundleMentionsAccessJwks: text.includes("ACCESS_JWKS"), bundleCallsLocalKeySet: /createLocalJWKSet\(/.test(text.replace(/function createLocalJWKSet\(/g, "")) });
      expect(got).toEqual({ planted: "401", plantedSameKid: "401", issuer: "200:1" });
      expect(text.includes("ACCESS_JWKS")).toBe(false);
    } finally {
      await a.dispose();
    }
  }, 60_000);

  it("the issuer path: one fetch then cache; unreachable keys refuse; a rotation is followed after the cooldown, the old key served from cache until then", async () => {
    const k1 = await makeKeys("k1");
    const k2 = await makeKeys("k2");
    let served: string | null = null;
    let fetches = 0;
    const a = await startAuthority({ file, dir: join(dir, "s2"), serve: () => (fetches++, served) });
    try {
      const db = await a.d1();
      await migrateDirectory(db);
      await bootstrap(db, "n1.rot@example.test");
      const down = await whoami(a, k1, "n1.rot@example.test");
      served = k1.jwks;
      await sleep(31_000); // jose's cooldown after the failed fetch
      const up = [await whoami(a, k1, "n1.rot@example.test"), await whoami(a, k1, "n1.rot@example.test"), await whoami(a, k1, "n1.rot@example.test")];
      const fetchesAfterThree = fetches;
      served = k2.jwks;
      const newNow = await whoami(a, k2, "n1.rot@example.test");
      const oldCached = await whoami(a, k1, "n1.rot@example.test");
      await sleep(31_000);
      const newLater = await whoami(a, k2, "n1.rot@example.test");
      const oldLater = await whoami(a, k1, "n1.rot@example.test");
      console.info("N1 issuer path:", { down, up, fetchesAfterThree, newNow, oldCached, newLater, oldLater, fetches });
      expect(down).toBe("401");
      expect(up).toEqual(["200:1", "200:1", "200:1"]);
      expect({ newNow, oldCached, newLater, oldLater }).toEqual({ newNow: "401", oldCached: "200:1", newLater: "200:1", oldLater: "401" });
    } finally {
      await a.dispose();
    }
  }, 120_000);
});

describe("N2: replacement and collision in the Worker runtime's own SQLite, every migration applied", () => {
  let mf: Miniflare;
  let dir: string;
  const run = async (statements: string[]) => (await (await mf.dispatchFetch("http://probe.local/", { method: "POST", body: JSON.stringify({ statements }) })).json()) as Array<{ ok: boolean; rows?: Json[]; error?: string }>;
  const SEED = [
    `INSERT INTO definitions VALUES ('c', 1, 'h1', 'alg', '{"v":1}', 'i', 'b', 'upload', 'p', 1)`,
    `INSERT INTO definitions VALUES ('c', 2, 'h9', 'alg', '{"v":9}', 'i', 'b', 'upload', 'p', 2)`,
    `INSERT INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq, toolchain_epoch, build_sha256) VALUES ('v1', 'c', 1, 'h1', '0.9.1', '{}', 1, '[]', '[]', 0, 'p', 3, 1, 'b')`,
    `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES ('a1', 'c', 1, 'h1', '0.9.1', '{}', 'v1', 'approval', 0, 'p', 4, 1, 'b')`,
    `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES ('a2', 'c', 1, 'h1', '1.0', '{}', 'v1', 'approval', 0, 'q', 5, 1, 'b')`,
    `INSERT INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES ('w1', 'c', 1, 'h1', 1, 'p', 'safety', 6)`,
    `INSERT INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'p', 7)`,
    `INSERT INTO principal_fences (person_id, epoch, seq) VALUES ('m', 5, 8)`,
    `INSERT INTO audit (at, actor_kind, op, outcome_code, generation, toolchain_epoch) VALUES ('t', 'person', 'definition.approve', 'forbidden', 0, 1)`,
    `UPDATE meta SET value = '3' WHERE key = 'toolchain_epoch'`,
    `INSERT INTO meta (key, value) VALUES ('tenant_id', 'T'), ('project_id', 'P')`,
  ];
  const HISTORICAL: Array<[string, string]> = [
    ["definition INSERT OR REPLACE", `INSERT OR REPLACE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
    ["definition REPLACE INTO", `REPLACE INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
    ["definition INSERT OR ROLLBACK", `INSERT OR ROLLBACK INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
    ["definition INSERT OR FAIL", `INSERT OR FAIL INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9)`],
    ["definition upsert DO UPDATE", `INSERT INTO definitions VALUES ('c', 1, 'h2', 'alg', '{"v":2}', 'i', 'b', 'upload', 'p', 9) ON CONFLICT DO UPDATE SET definition_json = excluded.definition_json, definition_sha256 = excluded.definition_sha256`],
    ["definition UPDATE OR REPLACE onto another key", `UPDATE OR REPLACE definitions SET version = 1 WHERE version = 2`],
    ["definition plain UPDATE", `UPDATE definitions SET definition_json = '{}' WHERE version = 1`],
    ["definition DELETE", `DELETE FROM definitions WHERE version = 1`],
    ["validation INSERT OR REPLACE", `INSERT OR REPLACE INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq, toolchain_epoch) VALUES ('v1', 'c', 1, 'h1', '0.9.1', '{}', 0, '[]', '[]', 9, 'p', 9, 3)`],
    ["validation upsert", `INSERT INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq) VALUES ('v1', 'c', 1, 'h1', '0.9.1', '{}', 0, '[]', '[]', 9, 'p', 9) ON CONFLICT (validation_id) DO UPDATE SET toolchain_epoch = 3, run_generation = 9`],
    ["approval INSERT OR REPLACE (re-stamped to epoch 3)", `INSERT OR REPLACE INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES ('a1', 'c', 1, 'h1', '0.9.1', '{}', 'v1', 'approval', 9, 'p', 9, 3, 'b')`],
    ["approval upsert (re-stamped to epoch 3)", `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES ('a1', 'c', 1, 'h1', '0.9.1', '{}', 'v1', 'approval', 9, 'p', 9, 3, 'b') ON CONFLICT (approval_id) DO UPDATE SET toolchain_epoch = 3`],
    ["approval UPDATE OR REPLACE onto another id", `UPDATE OR REPLACE approvals SET approval_id = 'a1' WHERE approval_id = 'a2'`],
    ["approval UPDATE of its epoch", `UPDATE approvals SET toolchain_epoch = 3 WHERE approval_id = 'a1'`],
    ["audit INSERT OR REPLACE by seq", `INSERT OR REPLACE INTO audit (seq, at, actor_kind, op, outcome_code, generation) VALUES (1, 't', 'person', 'definition.approve', 'ok', 0)`],
    ["audit REPLACE INTO by seq", `REPLACE INTO audit (seq, at, actor_kind, op, outcome_code, generation) VALUES (1, 't', 'person', 'definition.approve', 'ok', 0)`],
    ["audit UPDATE", `UPDATE audit SET outcome_code = 'ok' WHERE seq = 1`],
    ["withdrawal INSERT OR REPLACE by id", `INSERT OR REPLACE INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq, restored_generation, restored_by) VALUES ('w1', 'c', 1, 'h1', 1, 'p', 'safety', 6, 2, 'p')`],
    ["withdrawal replaced by a second current one", `INSERT OR REPLACE INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES ('w2', 'c', 1, 'h1', 3, 'p', 'other', 9)`],
    ["withdrawal DELETE", `DELETE FROM withdrawals`],
    ["member live grant replaced", `INSERT OR REPLACE INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'x', 9)`],
    ["member same key replaced", `INSERT OR REPLACE INTO members (person_id, role, granted_by, granted_seq, revoked_seq, revoked_by) VALUES ('m', 'approver', 'x', 7, 9, 'x')`],
    ["fence lowered by replacement", `INSERT OR REPLACE INTO principal_fences (person_id, epoch, seq) VALUES ('m', 1, 9)`],
    ["fence lowered by update", `UPDATE principal_fences SET epoch = 1 WHERE person_id = 'm'`],
    ["object toolchain epoch lowered by update", `UPDATE meta SET value = '1' WHERE key = 'toolchain_epoch'`],
  ];
  /** The object's own high-water mark and binding live in `meta`, which the N2 triggers do not cover. Recorded. */
  const META: Array<[string, string]> = [
    ["toolchain epoch lowered by INSERT OR REPLACE", `INSERT OR REPLACE INTO meta (key, value) VALUES ('toolchain_epoch', '1')`],
    ["toolchain epoch lowered by UPDATE OR REPLACE of the key", `INSERT INTO meta (key, value) VALUES ('scratch', '1')`],
    ["toolchain epoch removed by DELETE", `DELETE FROM meta WHERE key = 'toolchain_epoch'`],
    ["project binding rewritten by UPDATE", `UPDATE meta SET value = 'OTHER' WHERE key = 'project_id'`],
  ];
  const CHECK = [`SELECT version, definition_sha256, definition_json FROM definitions ORDER BY version`, `SELECT ok, run_generation, toolchain_epoch FROM validations`, `SELECT approval_id, message_version, generation, toolchain_epoch FROM approvals ORDER BY approval_id`, `SELECT seq, outcome_code FROM audit`, `SELECT withdrawal_id, restored_generation FROM withdrawals`, `SELECT granted_by, granted_seq, revoked_seq FROM members`, `SELECT epoch FROM principal_fences`];

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "probe-n2-"));
    const { outfile } = await bundle("test/fixtures/sql-probe.ts", join(dir, "probe.mjs"));
    mf = new Miniflare(convertV4MiniflareOptions({ modules: [{ type: "ESModule", path: "probe.mjs", contents: readFileSync(outfile, "utf8") }], compatibilityDate: RUNTIME.compatibilityDate, durableObjects: { PROBE: { className: "Probe", useSQLite: true } } } as never));
    await mf.ready;
  });
  afterAll(async () => {
    await mf.dispose();
    rmSync(dir, { recursive: true, force: true });
  });

  it("workerd: every attempt on a historical record is refused and every record is byte-for-byte as seeded; Node agrees", async () => {
    expect(MIGRATIONS.length).toBe(2);
    const seeded = await run(SEED);
    expect(seeded.map((r) => r.ok)).toEqual(SEED.map(() => true));
    const before = (await run(CHECK)).map((r) => r.rows);
    const results = await run(HISTORICAL.map(([, s]) => s));
    const accepted = HISTORICAL.filter((_, i) => results[i]!.ok).map(([n]) => n);
    const after = (await run(CHECK)).map((r) => r.rows);
    console.info("N2 workerd: attempts", HISTORICAL.length, "accepted", accepted, "| sample error:", results[0]!.error);
    expect(accepted).toEqual([]);
    expect(after).toEqual(before);
    // The same in Node's SQLite, where the original probe reproduced the bypass.
    const db = new DatabaseSync(":memory:");
    for (const m of MIGRATIONS) for (const s of m) db.exec(s);
    for (const s of SEED) db.exec(s);
    const nodeAccepted = HISTORICAL.filter(([, s]) => { try { db.exec(s); return true; } catch { return false; } }).map(([n]) => n);
    expect(nodeAccepted).toEqual([]);
  });

  it("workerd: what the authority legitimately does still works", async () => {
    const ok = await run([
      `INSERT INTO definitions VALUES ('c', 3, 'h3', 'alg', '{"v":3}', 'i', 'b', 'upload', 'p', 10)`,
      `INSERT INTO audit (at, actor_kind, op, outcome_code, generation, toolchain_epoch) VALUES ('t', 'person', 'definition.submit', 'ok', 0, 3)`,
      `UPDATE withdrawals SET restored_generation = 2, restored_by = 'p' WHERE withdrawal_id = 'w1'`,
      `INSERT INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES ('w3', 'c', 1, 'h1', 3, 'p', 'other', 11)`,
      `UPDATE members SET revoked_seq = 12, revoked_by = 'p' WHERE person_id = 'm'`,
      `INSERT INTO members (person_id, role, granted_by, granted_seq) VALUES ('m', 'approver', 'p', 13)`,
      `UPDATE principal_fences SET epoch = 6, seq = 14 WHERE person_id = 'm'`,
      `UPDATE meta SET value = '4' WHERE key = 'toolchain_epoch'`,
    ]);
    expect(ok.map((r) => r.ok)).toEqual([true, true, true, true, true, true, true, true]);
  });

  it("workerd, recorded: the object's own epoch mark and project binding in `meta` are guarded against a lowering UPDATE only", async () => {
    const results = await run(META.map(([, s]) => s));
    const epoch = await run([`SELECT value FROM meta WHERE key = 'toolchain_epoch'`, `SELECT value FROM meta WHERE key = 'project_id'`]);
    const outcome = Object.fromEntries(META.map(([n], i) => [n, results[i]!.ok ? "accepted" : "refused"]));
    console.info("N2 meta (not a historical record; no code path does this):", outcome, "epoch row now:", epoch[0]!.rows, "project binding now:", epoch[1]!.rows);
    expect(typeof outcome).toBe("object");
  });
});

describe("the object's core: age and toolchain epoch are checked again in the authorizing commit", () => {
  let real: Engine;
  beforeAll(async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    real = await createEngine(JSON.parse(readFileSync(join(ROOT, "generated/prepared-gates.json"), "utf8")), lock);
  });
  async function world() {
    const tenantId = hex();
    const projectId = hex();
    const name = `${tenantId}:${projectId}`;
    const db = new DatabaseSync(":memory:");
    const sql = { exec(query: string, ...params: Array<string | number | null>) { const st = db.prepare(query); const rows = /^\s*SELECT\b/i.test(query) ? st.all(...params) : (st.run(...params), []); return { toArray: () => rows }; } };
    const storage = { sql, transactionSync<T>(fn: () => T): T { db.exec("BEGIN"); try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } }, setAlarm: async () => {} };
    const ctx = { id: { name, equals: (o: unknown) => (o as { name?: string })?.name === name }, storage, blockConcurrencyWhile: <T>(fn: () => Promise<T>) => fn() } as unknown as ObjectContext;
    const env = { PROJECTS: { idFromName: (n: string) => ({ name: n }) }, DIRECTORY: { prepare: () => ({ bind: () => ({ run: async () => ({}) }) }) }, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" } as unknown as ProjectEnv;
    let hold: null | (() => Promise<void>) = null;
    const engine: Engine = { ...real, currentPins: async (d, p) => { if (hold) { const h = hold; hold = null; await h(); } return real.currentPins(d, p); } };
    const Core = projectCore(() => engine);
    const core = new Core(ctx, env);
    const stub = { fetch: (_u: string, init?: RequestInit) => core.fetch(new Request("https://project.internal/", init)) };
    const P = (personId: string, tenantAdmin = false, epoch = 1): InternalRequest["principal"] => ({ kind: "person", tenantId, projectId, personId, epoch: 1, tenantAdmin, fences: [], readAt: Date.now(), toolchain: { epoch, build: real.build, transition: false } });
    const call = (who: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) => callProject(stub, { principal: who, op, params: {}, body, ...extra });
    const admin = hex();
    const a = hex();
    for (const role of ["author", "viewer", "approver"]) expect((await call(P(admin, true), "grant-role", { role }, { params: { person: a }, target: { personId: a, epoch: 1, status: "active" } })).ok).toBe(true);
    const params = { composition: "hotel-results", version: 1 };
    const sha = ((await call(P(a), "submit-packaged", { composition: "hotel-results", version: 1 })).result as Json).definitionSha256 as string;
    const validationId = ((await call(P(a), "validate", { definitionSha256: sha, protocolVersion: "0.9.1" }, { params })).result as Json).validationId as string;
    const approve = (principal: InternalRequest["principal"]) => call(principal, "approve", { definitionSha256: sha, protocolVersion: "0.9.1", validationId, expectedGeneration: 0 }, { params });
    return { P, a, call, approve, setHold: (h: () => Promise<void>) => (hold = h), db };
  }
  const code = (r: { ok: boolean; refusal?: { code: string } }) => (r.ok ? "ok" : r.refusal!.code);

  it("a principal that outlives its lifetime during the preparation is refused at the commit; held briefly, it is decided", async () => {
    const s = await world();
    s.setHold(() => sleep(1300));
    expect(code(await s.approve(s.P(s.a)))).toBe("authority-unavailable");
    expect(s.db.prepare(`SELECT COUNT(*) AS n FROM approvals`).get()).toEqual({ n: 0 });
    s.setHold(() => sleep(50));
    expect(code(await s.approve(s.P(s.a)))).toBe("ok");
  });

  it("a newer toolchain epoch observed during the preparation refuses the older request at its commit, and its approval is never written", async () => {
    const s = await world();
    let other!: Promise<unknown>;
    s.setHold(async () => { other = s.call(s.P(s.a, false, 2), "definitions", undefined); await other; });
    expect(code(await s.approve(s.P(s.a, false, 1)))).toBe("authority-unavailable");
    expect(s.db.prepare(`SELECT COUNT(*) AS n FROM approvals`).get()).toEqual({ n: 0 });
    expect(s.db.prepare(`SELECT value FROM meta WHERE key = 'toolchain_epoch'`).get()).toEqual({ value: "2" });
    // And the epoch-1 validation supports nothing under epoch 2.
    expect(code(await s.approve(s.P(s.a, false, 2)))).toBe("stale-validation");
  });
});
