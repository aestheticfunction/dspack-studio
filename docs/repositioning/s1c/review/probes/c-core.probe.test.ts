/**
 * S1c independent review probes (untracked): the object's core over Node's SQLite, with a controlled clock, real
 * interleaving between preparation and commit, and a directory that can fail.
 */
import { createRequire } from "node:module";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { newSecret, parseBearer, sameDigest, secretDigest } from "../src/credential";
import { callProject, type InternalRequest, type ProjectEnv } from "../src/internal";
import { backoffMs, INDEX_RETRY, projectCore, type ObjectContext } from "../src/project";
import type { Engine } from "../src/engine";
import { hex } from "../test/harness";
import { gated, realEngine } from "../test/core";

type Json = Record<string, any>;
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
const DAY = 86_400_000;
let real: Engine;
beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  real = await realEngine();
});
afterEach(() => vi.useRealTimers());

/** One project's object over an in-memory database that outlives the object instance (so a restart can be made). */
function project(engine: Engine) {
  const tenantId = hex();
  const projectId = hex();
  const name = `${tenantId}:${projectId}`;
  const sqlite = new DatabaseSync(":memory:");
  const sql = { exec(q: string, ...params: Array<string | number | null>) { const st = sqlite.prepare(q); const rows = /^\s*SELECT\b/i.test(q) ? st.all(...params) : (st.run(...params), []); return { toArray: () => rows }; } };
  const alarms: number[] = [];
  const storage = { sql, transactionSync<T>(fn: () => T): T { sqlite.exec("BEGIN"); try { const r = fn(); sqlite.exec("COMMIT"); return r; } catch (e) { sqlite.exec("ROLLBACK"); throw e; } }, setAlarm: async (at: number) => void alarms.push(at) };
  const ctx = { id: { name, equals: (o: unknown) => (o as { name?: string })?.name === name }, storage, blockConcurrencyWhile: <T>(fn: () => Promise<T>) => fn() } as unknown as ObjectContext;
  const dir = { failing: false, writes: [] as Array<{ query: string; args: unknown[] }>, attempts: 0 };
  const DIRECTORY = { prepare: (query: string) => ({ bind: (...args: unknown[]) => ({ run: async () => { dir.attempts++; if (dir.failing) throw new Error("directory unavailable"); dir.writes.push({ query, args }); return {}; } }) }) };
  const env = { PROJECTS: { idFromName: (n: string) => ({ name: n }) }, DIRECTORY, PRINCIPAL_TTL_MS: "10000", PRINCIPAL_FUTURE_TOLERANCE_MS: "1000" } as unknown as ProjectEnv;
  const Core = projectCore(() => engine);
  let core = new Core(ctx, env);
  let epoch = 1;
  const toolchain = () => ({ epoch, build: engine.build, transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 });
  const stub = { fetch: (_u: string, init?: RequestInit) => core.fetch(new Request("https://project.internal/", init)) };
  const person = (personId: string, tenantAdmin = false) => ({ kind: "person", tenantId, projectId, personId, epoch: 1, tenantAdmin, fences: [], readAt: Date.now(), toolchain: toolchain() }) as Extract<InternalRequest["principal"], { kind: "person" }>;
  const call = (who: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) => callProject(stub, { principal: { ...who, readAt: Date.now(), toolchain: toolchain() } as InternalRequest["principal"], op, params: {}, body, ...extra });
  const agentCall = (credentialId: string, secretSha256: string, over: Json = {}) => callProject(stub, { principal: { kind: "agent", tenantId, projectId, credentialId, secretSha256, readAt: Date.now(), toolchain: toolchain(), ...over } as never, op: "agent-whoami", params: {}, body: undefined });
  return { sqlite, dir, alarms, tenantId, projectId, person, call, agentCall, setEpoch: (e: number) => (epoch = e), restart: () => (core = new Core(ctx, env)), alarm: () => core.alarm() };
}
const code = (r: { ok: boolean; refusal?: { code: string } }) => (r.ok ? "ok" : r.refusal!.code);

async function scene(engine: Engine = real) {
  const s = project(engine);
  const admin = s.person(hex(), true);
  const pubId = hex();
  for (const role of ["viewer", "author", "approver", "publisher"]) expect((await s.call(admin, "grant-role", { role }, { params: { person: pubId }, target: { personId: pubId, epoch: 1, status: "active" } })).ok).toBe(true);
  const pub = s.person(pubId);
  const audienceId = ((await s.call(pub, "audience-create", { slug: "partners" })).result as Json).audienceId as string;
  const issue = async (expiresAt: number, id = hex()) => {
    const secret = newSecret();
    const r = await s.call(pub, "credential-issue", { label: "agent", audienceId, scopes: ["discover"], expiresAt }, { issued: { credentialId: id, secretSha256: await secretDigest(secret) } });
    return { r, id, secret, sha: await secretDigest(secret) };
  };
  const rotate = async (id: string, overlapSeconds: number) => {
    const secret = newSecret();
    const r = await s.call(pub, "credential-rotate", { overlapSeconds }, { params: { credential: id }, issued: { credentialId: id, secretSha256: await secretDigest(secret) } });
    return { r, secret, sha: await secretDigest(secret) };
  };
  const params = { composition: "hotel-results", version: 1 };
  const approve = async (protocol = "0.9.1") => {
    const sha = ((await s.call(pub, "submit-packaged", { composition: "hotel-results", version: 1 })).result as Json).definitionSha256 as string;
    const validationId = ((await s.call(pub, "validate", { definitionSha256: sha, protocolVersion: protocol }, { params })).result as Json).validationId as string;
    const generation = ((await s.call(pub, "authority", undefined)).authority as Json).generation as number;
    const a = (await s.call(pub, "approve", { definitionSha256: sha, protocolVersion: protocol, validationId, expectedGeneration: generation }, { params })).result as Json;
    return { composition: "hotel-results", version: 1, definitionSha256: sha, protocolVersion: protocol, approvalId: a.approvalId as string, approvalGeneration: a.generation as number, validationId };
  };
  const live = async () => ((await s.call(pub, "credentials", undefined)).result as Json).credentials as Json[];
  return { ...s, admin, pub, pubId, audienceId, issue, rotate, approve, params, live };
}

describe("credential format and comparison (units)", () => {
  it("strict parsing, 256-bit secrets from the runtime's random source, constant-time comparison of digests only", async () => {
    const secrets = Array.from({ length: 2000 }, newSecret);
    expect(new Set(secrets).size).toBe(2000);
    expect(secrets.every((x) => /^[A-Za-z0-9_-]{43}$/.test(x))).toBe(true);
    // 43 base64url characters carry 258 bits; the last character has only 4 significant bits (32 bytes exactly).
    expect(new Set(secrets.map((x) => x[42])).size).toBeLessThanOrEqual(16);
    const seen = new Set(secrets.flatMap((x) => [...x.slice(0, 42)]));
    expect(seen.size).toBe(64);
    const id = hex();
    const good = `Bearer afc_${id}.${secrets[0]}`;
    expect(parseBearer(good)).toEqual({ credentialId: id, secret: secrets[0] });
    for (const bad of [null, "", good + " ", " " + good, good.replace("Bearer ", "Bearer  "), good.replace("Bearer", "bearer"), good.replace("afc_", "AFC_"), good.slice(0, -1), good + "A", good.replace(".", ":"), `Bearer afc_${id.toUpperCase()}.${secrets[0]}`, `${good}\n`, `Bearer afc_${id}.${secrets[0]!.slice(0, 42)}=`]) expect([bad, parseBearer(bad)]).toEqual([bad, null]);
    const d = await secretDigest(secrets[0]!);
    expect(sameDigest(d, d)).toBe(true);
    expect(sameDigest(d, await secretDigest(secrets[1]!))).toBe(false);
    expect(sameDigest(d, d.slice(0, 62))).toBe(false);
    expect(sameDigest(secrets[0]!, secrets[0]!)).toBe(false); // never compares anything but digests
  });
});

describe("exact boundaries on a controlled clock", () => {
  it("expiry at most 90 days ahead, to the millisecond, re-checked at the commit; valid until the millisecond before expiry", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2027, 0, 1);
    vi.setSystemTime(T);
    const s = await scene();
    const got = { atNow: code((await s.issue(T)).r), nowPlus1: code((await s.issue(T + 1)).r), ninetyDays: code((await s.issue(T + 90 * DAY)).r), ninetyDaysPlus1: code((await s.issue(T + 90 * DAY + 1)).r) };
    expect(got).toEqual({ atNow: "invalid-request", nowPlus1: "ok", ninetyDays: "ok", ninetyDaysPlus1: "invalid-request" });
    const c = await s.issue(T + 5 * DAY);
    vi.setSystemTime(T + 5 * DAY - 1);
    expect(code(await s.agentCall(c.id, c.sha))).toBe("ok");
    vi.setSystemTime(T + 5 * DAY);
    expect(code(await s.agentCall(c.id, c.sha))).toBe("unauthenticated");
    expect(code((await s.rotate(c.id, 0)).r)).toBe("ineligible");
    expect((await s.live()).find((x) => x.credentialId === c.id)!.state).toBe("expired");
    // A restart restores nothing.
    s.restart();
    expect(code(await s.agentCall(c.id, c.sha))).toBe("unauthenticated");
  });

  it("rotation: seven days at most, never past the expiry, the old secret to the millisecond, never three live", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2027, 0, 1);
    vi.setSystemTime(T);
    const s = await scene();
    const c = await s.issue(T + 30 * DAY);
    expect(code((await s.rotate(c.id, 7 * 86_400 + 1)).r)).toBe("invalid-request"); // the object itself refuses it
    const r1 = await s.rotate(c.id, 7 * 86_400);
    expect((r1.r.result as Json).previousSecretNotAfter).toBe(T + 7 * DAY);
    expect((r1.r.result as Json).expiresAt).toBe(T + 30 * DAY);
    expect(code((await s.rotate(c.id, 0)).r)).toBe("conflict"); // a third secret during the overlap
    vi.setSystemTime(T + 7 * DAY - 1);
    expect([code(await s.agentCall(c.id, c.sha)), code(await s.agentCall(c.id, r1.sha))]).toEqual(["ok", "ok"]);
    expect(code((await s.rotate(c.id, 0)).r)).toBe("conflict");
    vi.setSystemTime(T + 7 * DAY);
    expect([code(await s.agentCall(c.id, c.sha)), code(await s.agentCall(c.id, r1.sha))]).toEqual(["unauthenticated", "ok"]);
    // After the overlap a further rotation is allowed; with no overlap the previous secret ends at once.
    const r2 = await s.rotate(c.id, 0);
    expect(code(r2.r)).toBe("ok");
    expect([code(await s.agentCall(c.id, c.sha)), code(await s.agentCall(c.id, r1.sha)), code(await s.agentCall(c.id, r2.sha))]).toEqual(["unauthenticated", "unauthenticated", "ok"]);
    // Near the expiry: an overlap longer than what is left ends with the credential, and so does the new secret.
    vi.setSystemTime(T + 30 * DAY - 3600_000);
    const r3 = await s.rotate(c.id, 7 * 86_400);
    expect((r3.r.result as Json).previousSecretNotAfter).toBe(T + 30 * DAY);
    const liveCounts: number[] = [];
    for (const at of [T + 30 * DAY - 1, T + 30 * DAY]) {
      vi.setSystemTime(at);
      liveCounts.push((await s.live()).find((x) => x.credentialId === c.id)!.secrets.filter((x: Json) => x.live).length);
    }
    expect(liveCounts).toEqual([2, 0]);
    expect([code(await s.agentCall(c.id, r2.sha)), code(await s.agentCall(c.id, r3.sha))]).toEqual(["unauthenticated", "unauthenticated"]);
    // Stored: four secret rows, hashes only, every earlier deadline kept.
    const rows = s.sqlite.prepare(`SELECT slot, length(secret_sha256) AS n, not_after_ms FROM credential_secrets WHERE credential_id = ? ORDER BY slot`).all(c.id) as Json[];
    expect(rows.map((x) => [x.slot, x.n, x.not_after_ms])).toEqual([[1, 64, T + 7 * DAY], [2, 64, T + 7 * DAY], [3, 64, T + 30 * DAY], [4, 64, null]]);
  });

  it("revocation ends every secret; both orders against authentication; cross-credential and cross-kind requests are refused", async () => {
    const s = await scene();
    const c = await s.issue(Date.now() + DAY);
    const other = await s.issue(Date.now() + DAY);
    const r = await s.rotate(c.id, 3600);
    const first = await s.agentCall(c.id, c.sha);
    expect(code(first)).toBe("ok");
    expect(first.result).toEqual({ kind: "agent", credentialId: c.id, tenantId: s.tenantId, projectId: s.projectId, audienceId: s.audienceId, scopes: ["discover"], expiresAt: (c.r.result as Json).expiresAt });
    expect(code(await s.agentCall(c.id, other.sha))).toBe("unauthenticated"); // another credential's live secret
    expect(code(await s.agentCall(other.id, r.sha))).toBe("unauthenticated");
    expect(code(await s.agentCall(hex(), c.sha))).toBe("unauthenticated");
    const rv = await s.call(s.admin, "credential-revoke", undefined, { params: { credential: c.id } }); // a tenant admin may stop
    expect(code(rv)).toBe("ok");
    expect((first.authority as Json).sequence).toBeLessThan((rv.result as Json).revokedSeq);
    expect([code(await s.agentCall(c.id, c.sha)), code(await s.agentCall(c.id, r.sha))]).toEqual(["unauthenticated", "unauthenticated"]);
    expect(code(await s.agentCall(other.id, other.sha))).toBe("ok");
    s.restart();
    expect([code(await s.agentCall(c.id, r.sha)), code(await s.agentCall(other.id, other.sha))]).toEqual(["unauthenticated", "ok"]);
    // ID-7 at the object: an agent's principal for any person's operation, and a person's for the agent's.
    const agentPrincipal = { kind: "agent", tenantId: s.tenantId, projectId: s.projectId, credentialId: other.id, secretSha256: other.sha, readAt: Date.now(), toolchain: { epoch: 1, build: real.build, transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 } } as never;
    const asAgent: Record<string, string> = {};
    for (const op of ["credentials", "credential-revoke", "publish", "unpublish", "grant-role", "withdraw", "definitions", "audit", "fence"] as const) asAgent[op] = code(await s.call(agentPrincipal, op, undefined, { params: { credential: other.id } }));
    expect(new Set(Object.values(asAgent))).toEqual(new Set(["forbidden"]));
    expect(code(await s.call(s.pub, "agent-whoami", undefined))).toBe("forbidden");
    expect(code(await s.call(s.admin, "agent-whoami", undefined))).toBe("forbidden");
    // An agent's principal that is stale, from the future, of another build or behind the object's epoch is not decided.
    const stale = { old: code(await s.agentCall(other.id, other.sha, { readAt: Date.now() - 10_001 })), future: code(await s.agentCall(other.id, other.sha, { readAt: Date.now() + 1_500 })), otherBuild: code(await s.agentCall(other.id, other.sha, { toolchain: { epoch: 1, build: "f".repeat(64), transition: false, lifetimeMs: 10_000, toleranceMs: 1_000 } })), narrowerBounds: code(await s.agentCall(other.id, other.sha, { toolchain: { epoch: 1, build: real.build, transition: false, lifetimeMs: 5_000, toleranceMs: 1_000 } })) };
    expect(stale).toEqual({ old: "authority-unavailable", future: "authority-unavailable", otherBuild: "authority-unavailable", narrowerBounds: "authority-unavailable" });
  });
});

describe("ID-4 for publication: decided in the commit, against what happened during its preparation", () => {
  async function held() {
    const g = gated(real);
    const s = await scene(g.engine);
    const what = await s.approve();
    return { g, s, what };
  }
  const pubs = (s: Awaited<ReturnType<typeof scene>>) => s.sqlite.prepare(`SELECT COUNT(*) AS n FROM publications`).get() as { n: number };

  it("the same, with a well-formed request: refused as ineligible at the commit", async () => {
    const { g, s, what } = await held();
    const { validationId: _v, ...restated } = what;
    const h = g.hold();
    const pending = s.call(s.pub, "publish", { ...restated, audienceId: s.audienceId });
    await h.reached;
    const wd = (await s.call(s.pub, "withdraw", { definitionSha256: what.definitionSha256, reasonCode: "other" }, { params: s.params })).result as Json;
    const v = ((await s.call(s.pub, "validate", { definitionSha256: what.definitionSha256, protocolVersion: "0.9.1" }, { params: s.params })).result as Json).validationId;
    expect(code(await s.call(s.pub, "restore", { definitionSha256: what.definitionSha256, protocolVersion: "0.9.1", validationId: v, withdrawalIds: [wd.withdrawalId] }, { params: s.params }))).toBe("ok");
    h.release();
    expect(code(await pending)).toBe("ineligible");
    expect(pubs(s).n).toBe(0);
  });

  it("a withdrawal alone, the publisher's role, a newer epoch, each in the gap; and the other order", async () => {
    for (const [name, between, expected] of [
      ["withdrawal", (s: Awaited<ReturnType<typeof scene>>, what: Json) => s.call(s.pub, "withdraw", { definitionSha256: what.definitionSha256, reasonCode: "other" }, { params: s.params }), "withdrawn"],
      ["role", (s: Awaited<ReturnType<typeof scene>>) => s.call(s.admin, "revoke-role", undefined, { params: { person: s.pubId, role: "publisher" } }), "forbidden"],
      ["epoch", async (s: Awaited<ReturnType<typeof scene>>) => { s.setEpoch(2); const r = await s.call(s.pub, "definitions", undefined); s.setEpoch(1); return r; }, "authority-unavailable"],
    ] as Array<[string, (s: any, what: any) => Promise<any>, string]>) {
      const { g, s, what } = await held();
      const { validationId: _v, ...restated } = what;
      const h = g.hold();
      // The pending request keeps the principal it was read with (epoch 1).
      const principal = { ...s.pub };
      const pending = callProjectWith(s, principal, { ...restated, audienceId: s.audienceId });
      await h.reached;
      expect([name, code(await between(s, what))]).toEqual([name, "ok"]);
      h.release();
      expect([name, code(await pending)]).toEqual([name, expected]);
      expect([name, pubs(s).n]).toEqual([name, 0]);
    }
    // The other order: published, then withdrawn in one step; the audit shows that order.
    const { s, what } = await held();
    const { validationId: _v, ...restated } = what;
    expect(code(await s.call(s.pub, "publish", { ...restated, audienceId: s.audienceId }))).toBe("ok");
    const wd = await s.call(s.pub, "withdraw", { definitionSha256: what.definitionSha256, reasonCode: "other" }, { params: s.params });
    expect((wd.result as Json).publicationsEnded).toBe(1);
    const audit = (s.sqlite.prepare(`SELECT op, outcome_code FROM audit ORDER BY seq DESC LIMIT 3`).all() as Json[]).reverse().map((a) => `${a.op}:${a.outcome_code}`);
    expect(audit).toEqual(["publication.create:ok", "publication.revoke:withdrawn", "definition.withdraw:ok"]);
  });
});
function callProjectWith(s: any, principal: any, body: unknown) {
  // As `call`, but without refreshing the toolchain observation: the principal the request was read with.
  return s.call({ ...principal }, "publish", body);
}

describe("storage: no revival by replacement or rewrite, in Node's SQLite with every migration", () => {
  it("publications, credentials, secrets and audiences refuse replacement, revival, rebinding and deletion", async () => {
    const s = await scene();
    const what = await s.approve();
    const { validationId: _v, ...restated } = what;
    const pub = (await s.call(s.pub, "publish", { ...restated, audienceId: s.audienceId })).result as Json;
    const c = await s.issue(Date.now() + DAY);
    await s.call(s.pub, "unpublish", undefined, { params: { publication: pub.publicationId } });
    await s.call(s.pub, "credential-revoke", undefined, { params: { credential: c.id } });
    const run = (q: string, ...b: Array<string | number | null>) => { try { s.sqlite.prepare(q).run(...b); return "accepted"; } catch (e) { return "refused"; } };
    const attempts = {
      reviveP: run(`UPDATE publications SET revoked_seq = NULL, revoke_reason = NULL WHERE publication_id = ?`, pub.publicationId),
      rebindP: run(`UPDATE OR REPLACE publications SET approval_id = 'x' WHERE publication_id = ?`, pub.publicationId),
      deleteP: run(`DELETE FROM publications WHERE publication_id = ?`, pub.publicationId),
      replaceP: run(`INSERT OR REPLACE INTO publications SELECT publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, build_sha256, pins_json, published_by, seq, NULL, NULL, NULL FROM publications WHERE publication_id = ?`, pub.publicationId),
      reviveC: run(`UPDATE credentials SET revoked_seq = NULL, revoked_by = NULL WHERE credential_id = ?`, c.id),
      extendC: run(`UPDATE credentials SET expires_at_ms = expires_at_ms + 1 WHERE credential_id = ?`, c.id),
      replaceC: run(`INSERT OR REPLACE INTO credentials SELECT credential_id, label, audience_id, scopes_json, created_by, created_seq, expires_at_ms, NULL, NULL FROM credentials WHERE credential_id = ?`, c.id),
      widenScopes: run(`UPDATE credentials SET scopes_json = '["discover","session","act"]' WHERE credential_id = ?`, c.id),
      deleteC: run(`DELETE FROM credentials WHERE credential_id = ?`, c.id),
      swapSecret: run(`UPDATE credential_secrets SET secret_sha256 = ? WHERE credential_id = ?`, "0".repeat(64), c.id),
      replaceSecret: run(`INSERT OR REPLACE INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES (?, 1, ?, NULL, 1)`, c.id, "0".repeat(64)),
      reuseHash: run(`INSERT INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES (?, 9, ?, NULL, 1)`, c.id, c.sha),
      deleteSecret: run(`DELETE FROM credential_secrets WHERE credential_id = ?`, c.id),
      renameAudience: run(`UPDATE audiences SET slug = 'other' WHERE audience_id = ?`, s.audienceId),
      replaceAudience: run(`INSERT OR REPLACE INTO audiences (audience_id, slug, created_by, seq) VALUES (?, 'partners', 'x', 1)`, hex()),
    };
    expect(Object.entries(attempts).filter(([, v]) => v === "accepted").map(([k]) => k)).toEqual([]);
    expect(code(await s.agentCall(c.id, c.sha))).toBe("unauthenticated");
  });
});

describe("N4: bounded, backed-off index delivery; exhaustion is recorded and final; a restart keeps what is pending", () => {
  it("eight attempts on the documented schedule, none before it is due, then exhausted with no further attempt or alarm", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2027, 0, 1);
    vi.setSystemTime(T);
    const s = await scene();
    const baseline = s.dir.attempts;
    s.dir.failing = true;
    const c = await s.issue(T + DAY); // attempt 1 fails in this request
    expect(code(c.r)).toBe("ok");
    expect(code(await s.agentCall(c.id, c.sha))).toBe("ok"); // the object decides whatever the directory does
    const attemptsAt: number[] = [0];
    let now = T;
    const schedule = Array.from({ length: INDEX_RETRY.attempts - 1 }, (_, i) => backoffMs(i + 1));
    for (const wait of schedule) {
      // One millisecond before it is due: nothing is attempted, by a request or by the alarm.
      vi.setSystemTime(now + wait - 1);
      const before = s.dir.attempts;
      await s.alarm();
      await s.call(s.pub, "definitions", undefined);
      expect(s.dir.attempts).toBe(before);
      now += wait;
      vi.setSystemTime(now);
      await s.alarm();
      expect(s.dir.attempts).toBe(before + 1);
      attemptsAt.push(now - T);
      if (attemptsAt.length === 4) s.restart(); // a restart in the middle keeps the row, its count and its time
    }
    const row = s.sqlite.prepare(`SELECT state, attempts FROM index_outbox WHERE subject = ?`).get(c.id) as Json;
    const total = s.dir.attempts - baseline;
    console.info("N4 attempts at (s):", attemptsAt.map((x) => x / 1000).join(", "), "| total", total, "| row", JSON.stringify(row));
    expect(schedule).toEqual([1_000, 4_000, 16_000, 64_000, 256_000, 1_024_000, 3_600_000]);
    expect(total).toBe(8);
    expect(row).toMatchObject({ state: "exhausted", attempts: 8 });
    // Final: more time, more alarms and more requests attempt nothing further, and no alarm is set for it.
    const alarmsBefore = s.alarms.length;
    s.dir.failing = false;
    for (const later of [3_600_000, 86_400_000, 30 * 86_400_000]) {
      vi.setSystemTime(now + later);
      await s.alarm();
      await s.call(s.pub, "definitions", undefined);
    }
    expect(s.dir.attempts - baseline).toBe(8);
    expect(s.alarms.length).toBe(alarmsBefore);
    const authority = (await s.call(s.pub, "authority", undefined)).result as Json;
    expect(authority.directoryIndex).toEqual({ pending: 0, exhausted: 1 });
    const audit = s.sqlite.prepare(`SELECT op, outcome_code, subject_id, actor_kind FROM audit WHERE op = 'index.exhausted'`).all() as Json[];
    expect(audit).toEqual([{ op: "index.exhausted", outcome_code: "exhausted", subject_id: c.id, actor_kind: "directory" }]);
    // The revocation that follows is its own, newer write: it is delivered, and carries the higher sequence.
    const rv = await s.call(s.pub, "credential-revoke", undefined, { params: { credential: c.id } });
    const last = s.dir.writes.at(-1)!;
    expect([last.args[0], last.args[1], last.args[2], last.args[3], last.args[4]]).toEqual([c.id, s.tenantId, s.projectId, (rv.result as Json).revokedSeq, 0]);
    expect(code(await s.agentCall(c.id, c.sha))).toBe("unauthenticated");
  });

  it("revocation while delivery fails is effective at once; a later issuance is not blocked behind a failing row", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const T = Date.UTC(2027, 0, 1);
    vi.setSystemTime(T);
    const s = await scene();
    const a = await s.issue(T + DAY);
    s.dir.failing = true;
    expect(code(await s.call(s.pub, "credential-revoke", undefined, { params: { credential: a.id } }))).toBe("ok");
    expect(code(await s.agentCall(a.id, a.sha))).toBe("unauthenticated");
    s.dir.failing = false;
    const b = await s.issue(T + DAY); // the failed row is not due yet; this one is delivered now
    expect(s.dir.writes.at(-1)!.args[0]).toBe(b.id);
    vi.setSystemTime(T + 1_000);
    await s.alarm();
    const delivered = s.dir.writes.at(-1)!;
    expect([delivered.args[0], delivered.args[4]]).toEqual([a.id, 0]);
    expect((s.sqlite.prepare(`SELECT COUNT(*) AS n FROM index_outbox WHERE state = 'pending'`).get() as Json).n).toBe(0);
  });
});
