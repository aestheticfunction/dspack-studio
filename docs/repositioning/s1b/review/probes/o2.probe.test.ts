/**
 * Independent review probes for O2 (untracked; not part of the PR). Each test states what it observes; none asserts
 * "secure", they assert the behaviour actually found so the review can cite it.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disablePerson, enablePerson, grantee, invitePerson, createProject, projectPrincipal, revokeTenantAdmin, tenantPerson } from "../src/directory";
import { callProject, PRINCIPAL_TTL_MS, type InternalRequest } from "../src/internal";
import { ISSUER } from "../test/harness";
import { World, type Person, type Tenant } from "../test/world";

let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function makeAdmin(t: Tenant, who: Person) {
  const db = await w.a.d1();
  await db.prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(t.tenantId, who.personId, new Date().toISOString()).run();
}
async function isAdmin(t: Tenant, who: Person) {
  const db = await w.a.d1();
  return (await db.prepare(`SELECT COUNT(*) AS n FROM tenant_admins WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL`).bind(t.tenantId, who.personId).first<{ n: number }>())!.n === 1;
}
async function inFlight(t: Tenant, projectId: string, principal: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) {
  return callProject((await w.a.stub(t.tenantId, projectId)) as never, { principal, op, params: {}, body, ...extra });
}
async function members(t: Tenant, projectId: string, auditor: Person) {
  const r = await w.call(auditor, "GET", t.path(projectId, "audit"));
  return (r.json.result.audit as any[]).filter((a) => a.op === "role.grant" && a.outcome_code === "ok").length;
}

describe("P1: incomplete delivery is not limited to one in-flight request", () => {
  it("N stale principals of a removed admin, and one principal reused, all commit at an unfenced object", async () => {
    const t = await w.tenant("p1");
    const p = await t.project("p1");
    const x = await t.person("x");
    await makeAdmin(t, x);
    const auditor = await t.person("auditor");
    await t.grant(p, auditor, "viewer");
    const targets = [] as Person[];
    for (let i = 0; i < 6; i++) targets.push(await t.person(`z${i}`));
    const db = await w.a.d1();
    // Six requests by x read the directory (each its own read), before the reduction.
    const stale = [] as Array<{ principal: InternalRequest["principal"]; target: NonNullable<InternalRequest["target"]>; z: Person }>;
    for (const z of targets) stale.push({ principal: await projectPrincipal(db, t.tenantId, p, identity(x)), target: (await grantee(db, t.tenantId, z.personId))!, z });
    const before = await members(t, p, auditor);
    // The reduction's directory step alone (fan-out did not reach the object).
    const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
    const reduced = await revokeTenantAdmin(db, actor, x.personId);
    expect(reduced.changed).toBe(true);
    expect(await isAdmin(t, x)).toBe(false);
    // New requests by x are refused by the directory.
    expect((await w.call(x, "PUT", t.path(p, `members/${targets[0]!.personId}`), { role: "viewer" })).status).toBe(403);
    // Every in-flight request still commits. No request to the project is routed through the Worker in between.
    const results = [];
    for (const s of stale) results.push(await inFlight(t, p, s.principal, "grant-role", { role: "approver" }, { params: { person: s.z.personId }, target: s.target }));
    // And the very same principal, a second and third time, for other roles.
    results.push(await inFlight(t, p, stale[0]!.principal, "grant-role", { role: "author" }, { params: { person: stale[0]!.z.personId }, target: stale[0]!.target }));
    results.push(await inFlight(t, p, stale[0]!.principal, "grant-role", { role: "publisher" }, { params: { person: stale[0]!.z.personId }, target: stale[0]!.target }));
    console.info("P1 results ok:", results.map((r) => r.ok));
    expect(results.every((r) => r.ok)).toBe(true);
    // Closing the window (a routed request carries the fence), then counting what was committed after the reduction.
    expect((await w.call(auditor, "GET", t.path(p, "definitions"))).status).toBe(200);
    const after = await members(t, p, auditor);
    console.info("P1 grants committed after the directory reduction:", after - before);
    expect(after - before).toBe(8);
    const again = await inFlight(t, p, { ...stale[0]!.principal, readAt: Date.now() }, "grant-role", { role: "viewer" }, { params: { person: stale[0]!.z.personId }, target: stale[0]!.target });
    expect(again.refusal).toEqual({ code: "forbidden" });
  });
});

describe("P2: where the age bound starts", () => {
  it("readAt is stamped after the directory reads: a person observation older than the bound is still accepted", async () => {
    const t = await w.tenant("p2");
    const p = await t.project("p2");
    const z = await t.person("z");
    await t.grant(p, z, "author");
    const db = await w.a.d1();
    let reducedAt = 0;
    // The Worker's own projectPrincipal, with the second directory read (the batch) delayed, as a slow D1 would.
    const slow = {
      prepare: (q: string) => db.prepare(q),
      batch: async (s: D1PreparedStatement[]) => {
        // Between the person read and the project/fence read: the reduction lands (directory step only), then delay.
        // The fence rows are removed to model the object having been unreachable AND the read racing the insert is
        // not needed: we simply take the batch result as the Worker would have a moment before the reduction.
        const res = await db.batch(s);
        const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
        await disablePerson(db, actor, z.personId);
        reducedAt = Date.now();
        await sleep(PRINCIPAL_TTL_MS + 500);
        return res;
      },
    } as unknown as D1Database;
    const principal = await projectPrincipal(slow, t.tenantId, p, identity(z));
    const r = await inFlight(t, p, principal, "submit-packaged", { composition: "hotel-results", version: 1 });
    const elapsed = Date.now() - reducedAt;
    console.info("P2 decided", elapsed, "ms after the reduction's directory commit; ok =", r.ok, "readAt - reducedAt =", principal.readAt - reducedAt);
    expect(elapsed).toBeGreaterThan(PRINCIPAL_TTL_MS);
    expect(r.ok).toBe(true);
  }, 60_000);

  it("a principal dated up to the bound in the future is accepted (so skew can extend the window toward 2x)", async () => {
    const t = await w.tenant("p3");
    const p = await t.project("p3");
    const z = await t.person("z");
    await t.grant(p, z, "viewer");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(z));
    const r = await inFlight(t, p, { ...principal, readAt: Date.now() + PRINCIPAL_TTL_MS - 500 }, "definitions", undefined);
    expect(r.ok).toBe(true);
  });
});

describe("P4: directory-level administration in flight", () => {
  it("a removed tenant admin's in-flight tenant operations still commit (no standing re-check in the directory write)", async () => {
    const t = await w.tenant("p4");
    await t.project("p4");
    const b = await t.person("b");
    const c = await t.person("c");
    const d = await t.person("d");
    await makeAdmin(t, b);
    await makeAdmin(t, c);
    const db = await w.a.d1();
    // d is disabled by the first admin.
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${d.personId}/disable`)).json.result.changed).toBe(true);
    // b's requests have passed the Worker's check (tenantPerson + requireAdmin) and are awaiting their next step.
    const staleB = await tenantPerson(db, t.tenantId, identity(b));
    expect(staleB.tenantAdmin).toBe(true);
    // Meanwhile b is removed as a tenant admin, delivery complete.
    const removed = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${b.personId}`);
    expect(removed.json.result).toMatchObject({ changed: true, complete: true });
    expect(await isAdmin(t, b)).toBe(false);
    // b's in-flight operations now run their directory writes.
    const r1 = await revokeTenantAdmin(db, staleB, c.personId);
    const r2 = await enablePerson(db, staleB, d.personId);
    const r3 = await invitePerson(db, staleB, `late.${Date.now()}@example.test`);
    const r4 = await createProject(db, staleB, `late-${Date.now()}`.slice(0, 20));
    console.info("P4:", { revokeC: r1.changed, cStillAdmin: await isAdmin(t, c), enableD: r2.changed, invited: !!r3.personId, project: !!r4.projectId });
    expect(r1.changed).toBe(true);
    expect(await isAdmin(t, c)).toBe(false);
    expect(r2.changed).toBe(true);
    expect((await w.call(d, "GET", "/admin/v1/whoami")).json.result.people[0].status).toBe("active");
  });

  it("two admins removing each other: the loser is answered changed:true and audited ok, though nothing changed", async () => {
    const t = await w.tenant("p5");
    const p = await t.project("p5");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const db = await w.a.d1();
    const actorA = await tenantPerson(db, t.tenantId, identity(t.admin));
    // A's reduce(): its pre-read has happened; before its batch runs, B's removal of A completes through the Worker.
    let raced: any;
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
    const loser = await revokeTenantAdmin(interleaved, actorA, b.personId);
    expect(raced.json.result.changed).toBe(true);
    const bIsAdmin = await isAdmin(t, b);
    const audit = (await db.prepare(`SELECT op, target, outcome FROM directory_audit WHERE op = 'admin.revoke' AND target = ?1`).bind(b.personId).all<{ op: string; target: string; outcome: string }>()).results;
    const outbox = (await db.prepare(`SELECT project_id, epoch FROM fence_outbox WHERE person_id = ?1`).bind(b.personId).all()).results;
    const bEpoch = (await db.prepare(`SELECT authz_epoch FROM people WHERE person_id = ?1`).bind(b.personId).first<{ authz_epoch: number }>())!.authz_epoch;
    console.info("P5:", { loserAnswer: { changed: loser.changed, epoch: loser.epoch, fences: loser.fences.length }, bIsAdmin, audit, outbox, bEpoch, p });
    expect(loser.changed).toBe(true); // reported as applied
    expect(bIsAdmin).toBe(true); // but B is still a tenant admin
    expect(audit).toHaveLength(1); // and the insert-only directory audit says "admin.revoke ... ok"
  });
});

describe("P6: ordering controls that should hold", () => {
  it("a never-used project's object is fenced by the fan-out, and refuses a stale principal on its first decision", async () => {
    const t = await w.tenant("p6");
    const p = await t.project("p6");
    const fresh = await t.project("p6-fresh"); // its object has never been addressed
    const z = await t.person("z");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, fresh, identity(z));
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result).toMatchObject({ changed: true, complete: true, fenced: 2, of: 2 });
    const r = await inFlight(t, fresh, principal, "definitions", undefined);
    expect(r.refusal).toEqual({ code: "forbidden" });
    void p;
  });

  it("disable, enable, disable: a principal read while enabled is refused after the second disablement", async () => {
    const t = await w.tenant("p7");
    const p = await t.project("p7");
    const z = await t.person("z");
    await t.grant(p, z, "viewer");
    const db = await w.a.d1();
    const e0 = await projectPrincipal(db, t.tenantId, p, identity(z));
    await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`);
    const e2 = await projectPrincipal(db, t.tenantId, p, identity(z));
    expect(e2.epoch).toBe(e0.epoch + 2);
    // The principal from before the first disablement stays refused although z is enabled again.
    expect((await inFlight(t, p, { ...e0, readAt: Date.now() }, "definitions", undefined)).refusal).toEqual({ code: "forbidden" });
    expect((await inFlight(t, p, e2, "definitions", undefined)).ok).toBe(true);
    const off2 = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off2.json.result.complete).toBe(true);
    expect((await inFlight(t, p, { ...e2, readAt: Date.now() }, "definitions", undefined)).refusal).toEqual({ code: "forbidden" });
  });

  it("the fence op and the object are not reachable through any public route or a forged internal body", async () => {
    const t = await w.tenant("p8");
    const p = await t.project("p8");
    const z = await t.person("z");
    const forged = { principal: { kind: "person", tenantId: t.tenantId, projectId: p, personId: z.personId, epoch: 99, tenantAdmin: true, fences: [], readAt: Date.now() }, op: "grant-role", params: { person: z.personId }, target: { personId: z.personId, epoch: 99, status: "active" }, body: { role: "approver" } };
    for (const path of [t.path(p, "fence"), t.path(p, "members/" + z.personId), "/", "/project.internal/", t.path(p, "candidates")]) {
      const r = await w.a.request(path.includes("members") ? "PUT" : "POST", path, { token: await z.token(), raw: JSON.stringify({ schema: "composer.authority/1", ...forged }), headers: { "content-type": "application/json" } });
      expect(r.status).toBeGreaterThanOrEqual(400);
    }
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
  });
});
