/**
 * B3 and B4 (independent review): the directory's own writes are ordered against the actor's standing inside the
 * same transaction, and their answers and audit say what actually committed.
 *
 * Races are made deterministic as the review's probes made them: the test holds a request at the point where the
 * Worker has already checked the actor (a `TenantPerson` read from the directory), commits the other change through
 * the Worker, then lets the held request run its directory write with the Worker's own code (directory.ts). The
 * review's exact scenario for B3 interleaves inside the write itself, between its read and its batch.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createProject, disablePerson, enablePerson, invitePerson, revokeTenantAdmin, tenantPerson, type TenantPerson } from "../src/directory";
import { ISSUER } from "./harness";
import { World, type Person, type Tenant } from "./world";

let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });

async function makeAdmin(t: Tenant, who: Person) {
  const db = await w.a.d1();
  await db.prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(t.tenantId, who.personId, new Date().toISOString()).run();
}
async function isAdmin(t: Tenant, who: Person) {
  const db = await w.a.d1();
  return (await db.prepare(`SELECT COUNT(*) AS n FROM tenant_admins WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL`).bind(t.tenantId, who.personId).first<{ n: number }>())!.n === 1;
}
async function directoryAudit(t: Tenant, actor: Person) {
  const db = await w.a.d1();
  return (await db.prepare(`SELECT op, target, outcome FROM directory_audit WHERE actor_person_id = ?1 ORDER BY id`).bind(actor.personId).all<{ op: string; target: string | null; outcome: string }>()).results;
}
async function state(who: Person) {
  const db = await w.a.d1();
  return db.prepare(`SELECT status, authz_epoch FROM people WHERE person_id = ?1`).bind(who.personId).first<{ status: string; authz_epoch: number }>();
}
async function outbox(who: Person) {
  const db = await w.a.d1();
  return (await db.prepare(`SELECT project_id, epoch FROM fence_outbox WHERE person_id = ?1`).bind(who.personId).all()).results;
}
const refusalOf = async (p: Promise<unknown>) => p.then(() => "ok", (e: { code?: string }) => e.code ?? String(e));

describe("B3: two admins removing each other (the review's exact scenario)", () => {
  it("the loser's write commits nothing, is refused, and is audited as a refusal: no fence, no epoch change, no success row", async () => {
    const t = await w.tenant("b3");
    await t.project("b3");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const db = await w.a.d1();
    const actorA = await tenantPerson(db, t.tenantId, identity(t.admin));
    const bBefore = await state(b);
    const outboxBefore = await outbox(b);
    // A's removal of B has read its target; before its transaction runs, B's removal of A completes through the Worker.
    let raced: Awaited<ReturnType<typeof w.call>> | undefined;
    let first = true;
    const interleaved = {
      prepare: (q: string) => db.prepare(q),
      batch: async (s: D1PreparedStatement[]) => {
        if (first) {
          first = false;
          raced = await w.call(b, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${t.admin.personId}`);
        }
        return db.batch(s);
      },
    } as unknown as D1Database;
    expect(await refusalOf(revokeTenantAdmin(interleaved, actorA, b.personId))).toBe("forbidden");
    expect(raced!.json.result).toMatchObject({ outcome: "changed", changed: true });
    // B is still a tenant admin, untouched: same epoch, no new fence.
    expect(await isAdmin(t, b)).toBe(true);
    expect(await state(b)).toEqual(bBefore);
    expect(await outbox(b)).toEqual(outboxBefore);
    // The insert-only directory audit says what happened: A's attempt was refused; no "admin.revoke ... ok" for B.
    expect((await directoryAudit(t, t.admin)).filter((a) => a.op === "admin.revoke")).toEqual([{ op: "admin.revoke", target: null, outcome: "forbidden" }]);
  });

  it("both at once through the Worker: exactly one succeeds, the other is refused, and the tenant keeps an admin", async () => {
    const t = await w.tenant("b3-both");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const [ab, ba] = await Promise.all([w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${b.personId}`), w.call(b, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${t.admin.personId}`)]);
    const outcomes = [ab, ba].map((r) => (r.status === 200 ? r.json.result.outcome : r.json.refusal.code)).sort();
    expect(outcomes).toEqual(["changed", "forbidden"]);
    expect([await isAdmin(t, t.admin), await isAdmin(t, b)].filter(Boolean)).toHaveLength(1);
  });

  it("the last admin is protected inside the transaction: the last one cannot be removed, by anyone", async () => {
    const t = await w.tenant("b3-last");
    const r = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${t.admin.personId}`);
    expect(r.json.refusal).toEqual({ code: "conflict" });
    expect(await isAdmin(t, t.admin)).toBe(true);
    expect(await directoryAudit(t, t.admin)).toEqual([{ op: "admin.revoke", target: null, outcome: "conflict" }]);
  });

  it("two admins disabling the same person at once: one change, one `unchanged`; one fence set, one success row", async () => {
    const t = await w.tenant("b3-same");
    await t.project("b3-same");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const z = await t.person("z");
    const before = await state(z);
    const [r1, r2] = await Promise.all([w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`), w.call(b, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`)]);
    expect([r1.json.result.outcome, r2.json.result.outcome].sort()).toEqual(["changed", "unchanged"]);
    expect((await state(z))!.authz_epoch).toBe(before!.authz_epoch + 1);
    const db = await w.a.d1();
    const rows = (await db.prepare(`SELECT outcome FROM directory_audit WHERE op = 'person.disable' AND target = ?1 ORDER BY outcome`).bind(z.personId).all<{ outcome: string }>()).results.map((r) => r.outcome);
    expect(rows).toEqual(["ok", "unchanged"]);
  });

  it("a target that moved between the write's read and its transaction is decided again: one change, one `unchanged` (deterministic)", async () => {
    const t = await w.tenant("b3-moved");
    await t.project("b3-moved");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const z = await t.person("z");
    const before = await state(z);
    const db = await w.a.d1();
    const actorA = await tenantPerson(db, t.tenantId, identity(t.admin));
    // A's disablement of z has read z; before its transaction runs, b disables z through the Worker.
    let raced: Awaited<ReturnType<typeof w.call>> | undefined;
    let first = true;
    const interleaved = {
      prepare: (q: string) => db.prepare(q),
      batch: async (st: D1PreparedStatement[]) => {
        if (first) {
          first = false;
          raced = await w.call(b, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
        }
        return db.batch(st);
      },
    } as unknown as D1Database;
    const mine = await disablePerson(interleaved, actorA, z.personId);
    expect(raced!.json.result.outcome).toBe("changed");
    expect(mine.outcome).toBe("unchanged");
    expect((await state(z))!.authz_epoch).toBe(before!.authz_epoch + 1);
    const rows = (await db.prepare(`SELECT outcome FROM directory_audit WHERE op = 'person.disable' AND target = ?1 ORDER BY id`).bind(z.personId).all<{ outcome: string }>()).results.map((r) => r.outcome);
    expect(rows).toEqual(["ok", "unchanged"]);
  });

  it("a no-op is answered `unchanged`, distinct from a change and from a refusal, and resumes outstanding delivery", async () => {
    const t = await w.tenant("b3-noop");
    await t.project("b3-noop");
    const z = await t.person("z");
    const first = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(first.json.result).toMatchObject({ outcome: "changed", changed: true, complete: true });
    const again = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(again.status).toBe(200);
    expect(again.json.result).toMatchObject({ outcome: "unchanged", changed: false, complete: true });
    expect(again.json.result.epoch).toBe(first.json.result.epoch);
    const enable = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`);
    expect(enable.json.result).toMatchObject({ outcome: "changed", changed: true });
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`)).json.result).toMatchObject({ outcome: "unchanged", changed: false });
  });
});

describe("B4: a removed admin's in-flight directory operations (the review's P4), in both orders", () => {
  /** A tenant with admins a (bootstrap) and b, an extra admin c, a disabled person d and an active person e. */
  async function setup(name: string) {
    const t = await w.tenant(name);
    await t.project(`${name}-p`);
    const b = await t.person("b");
    const c = await t.person("c");
    const d = await t.person("d");
    const e = await t.person("e");
    await makeAdmin(t, b);
    await makeAdmin(t, c);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${d.personId}/disable`)).json.result.changed).toBe(true);
    const db = await w.a.d1();
    // b's requests have passed the Worker's check and are waiting to write.
    const staleB = await tenantPerson(db, t.tenantId, identity(b));
    expect(staleB.tenantAdmin).toBe(true);
    return { t, b, c, d, e, db, staleB };
  }
  const operations = (db: D1Database, staleB: TenantPerson, s: { c: Person; d: Person; e: Person }) => ({
    "remove another admin": () => revokeTenantAdmin(db, staleB, s.c.personId),
    "enable a disabled person": () => enablePerson(db, staleB, s.d.personId, w.build),
    "disable a person": () => disablePerson(db, staleB, s.e.personId),
    invite: () => invitePerson(db, staleB, `late.${Date.now()}.${Math.random().toString(36).slice(2)}@example.test`, w.build),
    "create a project": () => createProject(db, staleB, `late-${Math.random().toString(36).slice(2, 10)}`, w.build),
  });

  it("removal first: every one of b's in-flight writes is refused, changes nothing, and is audited as refused", async () => {
    const s = await setup("b4-first");
    const removed = await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.b.personId}`);
    expect(removed.json.result).toMatchObject({ outcome: "changed", complete: true });
    const projectsBefore = (await s.db.prepare(`SELECT COUNT(*) AS n FROM projects WHERE tenant_id = ?1`).bind(s.t.tenantId).first<{ n: number }>())!.n;
    const peopleBefore = (await s.db.prepare(`SELECT COUNT(*) AS n FROM people WHERE tenant_id = ?1`).bind(s.t.tenantId).first<{ n: number }>())!.n;
    for (const [name, run] of Object.entries(operations(s.db, s.staleB, s))) expect([name, await refusalOf(run())]).toEqual([name, "forbidden"]);
    expect(await isAdmin(s.t, s.c)).toBe(true);
    expect((await state(s.d))!.status).toBe("disabled");
    expect((await state(s.e))!.status).toBe("active");
    expect(await outbox(s.e)).toEqual([]);
    expect((await s.db.prepare(`SELECT COUNT(*) AS n FROM projects WHERE tenant_id = ?1`).bind(s.t.tenantId).first<{ n: number }>())!.n).toBe(projectsBefore);
    expect((await s.db.prepare(`SELECT COUNT(*) AS n FROM people WHERE tenant_id = ?1`).bind(s.t.tenantId).first<{ n: number }>())!.n).toBe(peopleBefore);
    expect((await directoryAudit(s.t, s.b)).map((a) => a.outcome)).toEqual(["forbidden", "forbidden", "forbidden", "forbidden", "forbidden"]);
  });

  it("the actor's standing changed in any way (disabled, then enabled again) also orders the in-flight write out", async () => {
    const t = await w.tenant("b4-epoch");
    const b = await t.person("b");
    const e = await t.person("e");
    await makeAdmin(t, b);
    const db = await w.a.d1();
    const staleB = await tenantPerson(db, t.tenantId, identity(b));
    // b is an admin again with a different epoch (removed and re-added by the account owner).
    await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${b.personId}`);
    await makeAdmin(t, b);
    expect(await refusalOf(disablePerson(db, staleB, e.personId))).toBe("forbidden");
    expect((await state(e))!.status).toBe("active");
  });

  it("writes first: each of b's writes commits and is audited ok, then b's removal commits after them", async () => {
    const s = await setup("b4-second");
    const ops = operations(s.db, s.staleB, s);
    // Enable first (it raises d's epoch), and leave removing c last, so b remains an admin for the others.
    for (const name of ["enable a disabled person", "disable a person", "invite", "create a project", "remove another admin"] as const) expect([name, await refusalOf(ops[name]())]).toEqual([name, "ok"]);
    expect(await isAdmin(s.t, s.c)).toBe(false);
    expect((await state(s.d))!.status).toBe("active");
    expect((await state(s.e))!.status).toBe("disabled");
    const removed = await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.b.personId}`);
    expect(removed.json.result).toMatchObject({ outcome: "changed" });
    expect((await directoryAudit(s.t, s.b)).map((a) => `${a.op}:${a.outcome}`)).toEqual(["person.enable:ok", "person.disable:ok", "person.invite:ok", "project.create:ok", "admin.revoke:ok"]);
  });
});
