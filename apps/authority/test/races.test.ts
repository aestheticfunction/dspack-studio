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
import { disablePerson, grantee, projectPrincipal, revokeTenantAdmin, tenantPerson } from "../src/directory";
import { callProject, PRINCIPAL_LIMITS, principalLimits, type InternalRequest } from "../src/internal";

const PRINCIPAL_TTL_MS = PRINCIPAL_LIMITS.lifetimeMs.default;
const SHORT = { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PRINCIPAL_TTL_MS: "1000", PRINCIPAL_FUTURE_TOLERANCE_MS: "0" };
/** The configured limits of the default world (harness PRINCIPAL_ENV), which its toolchain epoch records as bounds. */
const LIMITS_OF_TEST = principalLimits(PRINCIPAL_ENV)!;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
import { AUD, ISSUER, PRINCIPAL_ENV } from "./harness";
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
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x), LIMITS_OF_TEST);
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
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x), LIMITS_OF_TEST);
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
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x), LIMITS_OF_TEST);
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
    const principal = await projectPrincipal(db, t.tenantId, p, identity(x), LIMITS_OF_TEST);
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
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(z), LIMITS_OF_TEST);
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result.complete).toBe(true);
    const r = await inFlight(t, p, principal, "withdraw", { definitionSha256: sha, reasonCode: "other" }, { params: { composition: "hotel-results", version: 1 } });
    expect(r.refusal).toEqual({ code: "forbidden" });
    const st = await w.call(auditor, "GET", t.path(p, "authority"));
    expect(st.json.result.withdrawals).toEqual([]);
  });

  it("change first: it stands, ordered before the fence", async () => {
    const { t, p, z, sha, auditor } = await withApprover("chg-first");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(z), LIMITS_OF_TEST);
    const r = await inFlight(t, p, principal, "withdraw", { definitionSha256: sha, reasonCode: "other" }, { params: { composition: "hotel-results", version: 1 } });
    expect(r.ok).toBe(true);
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(off.json.result.complete).toBe(true);
    const ops = await auditOps(t, p, auditor);
    expect(ops.indexOf("definition.withdraw:ok")).toBeLessThan(ops.indexOf(`fence:ok:${z.personId.slice(0, 6)}`));
  });
});

describe("an incomplete delivery: the documented window, and what bounds it (B2)", () => {
  /** A removed admin's in-flight requests: each read the directory on its own, before the removal (the review's P1). */
  async function manyInFlight(name: string) {
    const s = await setup(name);
    const targets: Person[] = [];
    for (let i = 0; i < 6; i++) targets.push(await s.t.person(`z${i}`));
    const db = await w.a.d1();
    const stale = [] as Array<{ principal: InternalRequest["principal"]; target: NonNullable<InternalRequest["target"]>; z: Person }>;
    for (const z of targets) stale.push({ principal: await projectPrincipal(db, s.t.tenantId, s.p, identity(s.x), LIMITS_OF_TEST), target: (await grantee(db, s.t.tenantId, z.personId))!, z });
    const grantAll = async () => {
      const results = [];
      for (const r of stale) results.push(await inFlight(s.t, s.p, r.principal, "grant-role", { role: "approver" }, { params: { person: r.z.personId }, target: r.target }));
      // And the very same principal, again, for other roles.
      for (const role of ["author", "publisher"]) results.push(await inFlight(s.t, s.p, stale[0]!.principal, "grant-role", { role }, { params: { person: stale[0]!.z.personId }, target: stale[0]!.target }));
      return results;
    };
    return { ...s, db, stale, grantAll };
  }

  it("delivery incomplete: every in-flight request that read the directory before the removal can still commit, not just one", async () => {
    const s = await manyInFlight("many-incomplete");
    // The directory step alone, as if the project's object had been unreachable for the fan-out.
    const actor = await tenantPerson(s.db, s.t.tenantId, identity(s.t.admin));
    expect((await revokeTenantAdmin(s.db, actor, s.x.personId)).outcome).toBe("changed");
    // New requests by x are refused by the directory at once.
    expect((await w.call(s.x, "PUT", s.t.path(s.p, `members/${s.stale[0]!.z.personId}`), { role: "viewer" })).status).toBe(403);
    // Eight decisions, from seven principals of six separate requests, all commit while the fence has not arrived.
    const results = await s.grantAll();
    expect(results.map((r) => r.ok)).toEqual([true, true, true, true, true, true, true, true]);
    // The next request routed to the project carries the fence; from then on, every one of them is refused.
    expect((await w.call(s.auditor, "GET", s.t.path(s.p, "definitions"))).status).toBe(200);
    for (const r of s.stale) expect((await inFlight(s.t, s.p, { ...r.principal, readAt: Date.now() }, "grant-role", { role: "viewer" }, { params: { person: r.z.personId }, target: r.target })).refusal).toEqual({ code: "forbidden" });
  });

  it("delivery complete: the same in-flight requests are all refused", async () => {
    const s = await manyInFlight("many-complete");
    const removed = await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.x.personId}`);
    expect(removed.json.result).toMatchObject({ outcome: "changed", complete: true });
    const results = await s.grantAll();
    expect(results.map((r) => r.refusal?.code)).toEqual(Array(8).fill("forbidden"));
  });

  it("the window at one project, and what closes it: the age bound, the next routed request, a repeated reduction", async () => {
    const { t, p, other, z, auditor } = await setup("window");
    await t.grant(p, z, "author");
    const db = await w.a.d1();
    const principal = await projectPrincipal(db, t.tenantId, p, identity(z), LIMITS_OF_TEST);
    const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
    const reduced = await disablePerson(db, actor, z.personId);
    expect(reduced.fences.map((f) => f.projectId).sort()).toEqual([p, other].sort());
    expect((await w.call(z, "GET", t.path(p, "definitions"))).status).toBe(403);
    expect((await inFlight(t, p, { ...principal, readAt: Date.now() }, "submit-packaged", { composition: "hotel-results", version: 1 })).ok).toBe(true);
    const old = await inFlight(t, p, { ...principal, readAt: Date.now() - PRINCIPAL_TTL_MS - 1 }, "submit-packaged", { composition: "hotel-results", version: 2 });
    expect(old.refusal).toEqual({ code: "authority-unavailable" });
    expect((await w.call(auditor, "GET", t.path(p, "definitions"))).status).toBe(200);
    expect((await inFlight(t, p, { ...principal, readAt: Date.now() }, "submit-packaged", { composition: "hotel-results", version: 2 })).refusal).toEqual({ code: "forbidden" });
    const outbox = await db.prepare(`SELECT project_id FROM fence_outbox WHERE person_id = ?1`).bind(z.personId).all<{ project_id: string }>();
    expect(outbox.results.map((r) => r.project_id)).toEqual([other]);
    const repeat = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    expect(repeat.json.result).toMatchObject({ outcome: "unchanged", changed: false, complete: true, fenced: 1, of: 1 });
    const left = await db.prepare(`SELECT COUNT(*) AS n FROM fence_outbox WHERE person_id = ?1`).bind(z.personId).first<{ n: number }>();
    expect(left!.n).toBe(0);
  });

  it("the age counts from before the directory read: a slow read cannot extend it (the review's P2)", async () => {
    const short = await World.create({ env: { ...SHORT } });
    try {
      const t = await short.tenant("p2");
      const p = await t.project("p2");
      const z = await t.person("z");
      await t.grant(p, z, "author");
      const db = await short.a.d1();
      // The Worker's own read, with its batch answered late, as a slow directory would.
      const slow = { prepare: (q: string) => db.prepare(q), batch: async (st: D1PreparedStatement[]) => { const r = await db.batch(st); await sleep(Number(SHORT.PRINCIPAL_TTL_MS) + 300); return r; } } as unknown as D1Database;
      const late = await projectPrincipal(slow, t.tenantId, p, identity(z), principalLimits(SHORT)!);
      const stub = await short.a.stub(t.tenantId, p);
      expect((await callProject(stub as never, { principal: late, op: "submit-packaged", params: {}, body: { composition: "hotel-results", version: 1 } })).refusal).toEqual({ code: "authority-unavailable" });
      // The control: the same request, read promptly, is decided.
      const prompt = await projectPrincipal(db, t.tenantId, p, identity(z), principalLimits(SHORT)!);
      expect((await callProject(stub as never, { principal: prompt, op: "submit-packaged", params: {}, body: { composition: "hotel-results", version: 1 } })).ok).toBe(true);
    } finally {
      await short.dispose({ remove: true });
    }
  }, 30_000);

  it("a stamp in the future is accepted only within the narrow tolerance (the review's P3)", async () => {
    const { t, p, auditor } = await setup("future");
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(auditor), LIMITS_OF_TEST);
    const tolerance = PRINCIPAL_LIMITS.futureToleranceMs.default;
    expect((await inFlight(t, p, { ...principal, readAt: Date.now() + PRINCIPAL_TTL_MS - 500 }, "definitions", undefined)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await inFlight(t, p, { ...principal, readAt: Date.now() + tolerance + 500 }, "definitions", undefined)).refusal).toEqual({ code: "authority-unavailable" });
    expect((await inFlight(t, p, { ...principal, readAt: Date.now() + tolerance - 500 }, "definitions", undefined)).ok).toBe(true);
  });

  it("a fence only rises: an older fence delivered late changes nothing", async () => {
    const { t, p, z, auditor } = await setup("rise");
    await t.grant(p, z, "viewer");
    const off = await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${z.personId}/disable`);
    const epoch = off.json.result.epoch as number;
    const principal = await projectPrincipal(await w.a.d1(), t.tenantId, p, identity(auditor), LIMITS_OF_TEST);
    const late = await inFlight(t, p, { ...principal, fences: [{ personId: z.personId, epoch: epoch - 1 }] }, "definitions", undefined);
    expect(late.ok).toBe(true);
    const ops = await auditOps(t, p, auditor);
    expect(ops.filter((o) => o.startsWith("fence:"))).toHaveLength(1);
  });
});

