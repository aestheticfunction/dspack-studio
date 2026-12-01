/**
 * O2 (decision 124): the effective ordering of tenant-admin revocation, person disablement and in-flight project
 * operations across the two stores, each race in both orders.
 *
 * "In flight" is made deterministic: the test performs the Worker's two steps itself, with the Worker's own code
 * (directory.ts against the local D1, internal.ts against the project's object), and puts the other change between
 * them. The reductions themselves go through the Worker's routes, fan-out included, unless a test says otherwise.
 *
 * The guarantee under test (directory.ts, and docs/repositioning/s1b/README.md):
 *   - a reduction is effective for every new request at its directory commit;
 *   - a request that read the directory before it is refused by any object that holds the reduction's fence, and is
 *     ordered before the fence (and audited so) by an object that does not hold it yet;
 *   - when the reduction answers `complete`, every project holds the fence;
 *   - when it does not, the window at a project without the fence closes at the next request routed there, or when
 *     the reduction is repeated, and never lasts longer than PRINCIPAL_TTL_MS after the request read the directory.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disablePerson, grantee, projectPrincipal, tenantPerson } from "../src/directory";
import { callProject, PRINCIPAL_TTL_MS, type InternalRequest } from "../src/internal";
import { ISSUER } from "./harness";
import { World, type Person, type Tenant } from "./world";

let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });

/** A second tenant admin, added the only way one can be: the account owner's directory statement (S0 4.7). */
async function makeAdmin(t: Tenant, who: Person) {
  const db = await w.a.d1();
  await db.prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(t.tenantId, who.personId, new Date().toISOString()).run();
}

async function setup(name: string) {
  const t = await w.tenant(name);
  const p = await t.project("race");
  const other = await t.project("race-other");
  const x = await t.person("x");
  await makeAdmin(t, x);
  const z = await t.person("z");
  const auditor = await t.person("auditor");
  for (const proj of [p, other]) await t.grant(proj, auditor, "viewer");
  return { t, p, other, x, z, auditor };
}

async function inFlight(t: Tenant, projectId: string, principal: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) {
  return callProject((await w.a.stub(t.tenantId, projectId)) as never, { principal, op, params: {}, body, ...extra });
}

async function auditOps(t: Tenant, projectId: string, auditor: Person) {
  const r = await w.call(auditor, "GET", t.path(projectId, "audit"));
  return (r.json.result.audit as any[]).map((a) => `${a.op}:${a.outcome_code}${a.subject_id ? `:${a.subject_id.slice(0, 6)}` : ""}`);
}

describe("tenant-admin revocation and an in-flight role grant", () => {
  it("revocation first: the grant, decided on the admin's old standing, is refused at the object", async () => {
    const { t, p, x, z, auditor } = await setup("rev-first");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x));
    expect(principal.tenantAdmin).toBe(true);
    const target = (await grantee(db, t.tenantId, z.personId))!;
    // Meanwhile, the first admin removes x as a tenant admin.
    const revoke = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${x.personId}`);
    expect(revoke.json.result).toMatchObject({ changed: true, complete: true, fenced: 2, of: 2 });
    const r = await inFlight(t, p, principal, "grant-role", { role: "approver" }, { params: { person: z.personId }, target });
    expect(r.refusal).toEqual({ code: "forbidden" });
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
    const ops = await auditOps(t, p, auditor);
    expect(ops.indexOf(`fence:ok:${x.personId.slice(0, 6)}`)).toBeGreaterThanOrEqual(0);
    expect(ops.indexOf(`fence:ok:${x.personId.slice(0, 6)}`)).toBeLessThan(ops.indexOf(`role.grant:forbidden:${z.personId.slice(0, 6)}`));
    // And a new request from x is refused by the directory.
    expect((await w.call(x, "PUT", t.path(p, `members/${z.personId}`), { role: "approver" })).status).toBe(403);
  });

  it("grant first: it is ordered before the revocation, audited so, and x can grant nothing afterwards", async () => {
    const { t, p, x, z, auditor } = await setup("grant-first");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x));
    const target = (await grantee(db, t.tenantId, z.personId))!;
    const r = await inFlight(t, p, principal, "grant-role", { role: "viewer" }, { params: { person: z.personId }, target });
    expect(r.ok).toBe(true);
    const revoke = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${x.personId}`);
    expect(revoke.json.result).toMatchObject({ changed: true, complete: true });
    const ops = await auditOps(t, p, auditor);
    expect(ops.indexOf(`role.grant:ok:${z.personId.slice(0, 6)}`)).toBeLessThan(ops.indexOf(`fence:ok:${x.personId.slice(0, 6)}`));
    // The grant made before the revocation stands (it can be revoked like any other).
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(200);
    // The same in-flight principal cannot be used again.
    const again = await inFlight(t, p, principal, "grant-role", { role: "author" }, { params: { person: z.personId }, target });
    expect(again.refusal).toEqual({ code: "forbidden" });
  });

  it("the last tenant admin cannot be removed", async () => {
    const t = await w.tenant("last-admin");
    const r = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${t.admin.personId}`);
    expect(r.json.refusal).toEqual({ code: "conflict" });
  });
});

describe("person disablement and an in-flight role grant to that person", () => {
  it("disablement first: the grant, decided against the person as they were, is refused", async () => {
    const { t, p, x, z } = await setup("dis-first");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x));
    const target = (await grantee(db, t.tenantId, z.personId))!;
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result).toMatchObject({ changed: true, complete: true });
    const r = await inFlight(t, p, principal, "grant-role", { role: "approver" }, { params: { person: z.personId }, target });
    expect(r.refusal).toEqual({ code: "conflict" });
    // Enabled again, z has no role from the refused grant.
    await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`);
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
  });

  it("grant first: the role stands, suspended while z is disabled, and usable again when z is enabled", async () => {
    const { t, p, x, z } = await setup("grant-then-dis");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x));
    const target = (await grantee(db, t.tenantId, z.personId))!;
    expect((await inFlight(t, p, principal, "grant-role", { role: "viewer" }, { params: { person: z.personId }, target })).ok).toBe(true);
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result).toMatchObject({ changed: true, complete: true });
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
    await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/enable`);
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(200);
  });

  it("a tenant admin cannot be disabled while an admin", async () => {
    const { t, x } = await setup("dis-admin");
    const r = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${x.personId}/disable`);
    expect(r.json.refusal).toEqual({ code: "conflict" });
  });
});

describe("person disablement and an in-flight change by that person", () => {
  async function withApprover(name: string) {
    const s = await setup(name);
    await s.t.grant(s.p, s.z, "approver");
    await s.t.grant(s.p, s.z, "author");
    const sha = (await w.call(s.z, "POST", s.t.path(s.p, "candidates/packaged"), { composition: "hotel-results", version: 1 })).json.result.definitionSha256;
    return { ...s, sha };
  }

  it("disablement first: the change is refused at the object", async () => {
    const { t, p, z, sha, auditor } = await withApprover("chg-dis-first");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(z));
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result.complete).toBe(true);
    const r = await inFlight(t, p, principal, "withdraw", { definitionSha256: sha, reasonCode: "other" }, { params: { composition: "hotel-results", version: 1 } });
    expect(r.refusal).toEqual({ code: "forbidden" });
    const st = await w.call(auditor, "GET", t.path(p, "authority"));
    expect(st.json.result.withdrawals).toEqual([]);
  });

  it("change first: it stands, ordered before the fence", async () => {
    const { t, p, z, sha, auditor } = await withApprover("chg-first");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(z));
    const r = await inFlight(t, p, principal, "withdraw", { definitionSha256: sha, reasonCode: "other" }, { params: { composition: "hotel-results", version: 1 } });
    expect(r.ok).toBe(true);
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result.complete).toBe(true);
    const ops = await auditOps(t, p, auditor);
    expect(ops.indexOf("definition.withdraw:ok")).toBeLessThan(ops.indexOf(`fence:ok:${z.personId.slice(0, 6)}`));
  });
});

describe("an incomplete delivery: the documented window, and what bounds it", () => {
  it("before the fence reaches a project, an in-flight request is decided there; the next request routed there closes the window", async () => {
    const { t, p, other, z, auditor } = await setup("window");
    await t.grant(p, z, "author");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(z));
    // The directory step alone, as if every object had been unreachable for the fan-out.
    const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
    const reduced = await disablePerson(db, actor, z.personId);
    expect(reduced.fences.map((f) => f.projectId).sort()).toEqual([p, other].sort());
    // Effective for every new request at once: the directory refuses z.
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
    // The window: an in-flight request that read the directory before the reduction is still decided here.
    const during = await inFlight(t, p, { ...principal, readAt: Date.now() }, "submit-packaged", { composition: "hotel-results", version: 1 });
    expect(during.ok).toBe(true);
    // Bounded in time: a principal older than PRINCIPAL_TTL_MS is refused, fence or no fence.
    const old = await inFlight(t, p, { ...principal, readAt: Date.now() - PRINCIPAL_TTL_MS - 1 }, "submit-packaged", { composition: "hotel-results", version: 2 });
    expect(old.refusal).toEqual({ code: "authority-unavailable" });
    // Closed by the next request routed to the project, whoever makes it: it carries the outstanding fence.
    expect((await w.call(auditor, "GET", t.path(p, "definitions"))).status).toBe(200);
    const after = await inFlight(t, p, { ...principal, readAt: Date.now() }, "submit-packaged", { composition: "hotel-results", version: 2 });
    expect(after.refusal).toEqual({ code: "forbidden" });
    const outbox = await db.prepare(`SELECT project_id FROM fence_outbox WHERE person_id = ?1`).bind(z.personId).all<{ project_id: string }>();
    expect(outbox.results.map((r) => r.project_id)).toEqual([other]);
    // Repeating the reduction changes nothing in the directory and completes the delivery.
    const repeat = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(repeat.json.result).toMatchObject({ changed: false, complete: true, fenced: 1, of: 1 });
    const left = await db.prepare(`SELECT COUNT(*) AS n FROM fence_outbox WHERE person_id = ?1`).bind(z.personId).first<{ n: number }>();
    expect(left!.n).toBe(0);
  });

  it("a principal from the future, beyond the same bound, is refused too", async () => {
    const { t, p, auditor } = await setup("future");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(auditor));
    const r = await inFlight(t, p, { ...principal, readAt: Date.now() + PRINCIPAL_TTL_MS + 1000 }, "definitions", undefined);
    expect(r.refusal).toEqual({ code: "authority-unavailable" });
  });

  it("a fence only rises: an older fence delivered late changes nothing", async () => {
    const { t, p, z, auditor } = await setup("rise");
    await t.grant(p, z, "viewer");
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    const epoch = off.json.result.epoch as number;
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(auditor));
    const late = await inFlight(t, p, { ...principal, fences: [{ personId: z.personId, epoch: epoch - 1 }] }, "definitions", undefined);
    expect(late.ok).toBe(true);
    const ops = await auditOps(t, p, auditor);
    expect(ops.filter((o) => o.startsWith("fence:"))).toHaveLength(1);
  });
});

