/**
 * Follow-up review probes (untracked): B2 (cross-store revocation timing), B3 and B4 (directory transactions).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clearGuards, createProject, disablePerson, enablePerson, grantee, guard, invitePerson, projectPrincipal, revokeTenantAdmin, tenantPerson, type TenantPerson } from "../src/directory";
import { callProject, principalLimits, type InternalRequest } from "../src/internal";
import { Refusal } from "../src/refusals";
import { ISSUER, PRINCIPAL_ENV } from "../test/harness";
import { World, type Person, type Tenant } from "../test/world";

type Json = Record<string, any>;
let w: World;
beforeAll(async () => {
  w = await World.create();
});
afterAll(() => w.dispose({ remove: true }));

const LIMITS = principalLimits(PRINCIPAL_ENV)!;
const identity = (p: Person) => ({ issuer: ISSUER, subject: p.sub, email: p.email });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const D = () => w.a.d1();

async function makeAdmin(t: Tenant, who: Person) {
  await (await D()).prepare(`INSERT INTO tenant_admins (tenant_id, person_id, granted_at) VALUES (?1, ?2, ?3)`).bind(t.tenantId, who.personId, new Date().toISOString()).run();
}
const one = async <T>(sql: string, ...b: unknown[]) => (await (await D()).prepare(sql).bind(...b).first<T>())!;
const all = async <T>(sql: string, ...b: unknown[]) => (await (await D()).prepare(sql).bind(...b).all<T>()).results;
const isAdmin = async (t: Tenant, who: Person) => (await one<{ n: number }>(`SELECT COUNT(*) AS n FROM tenant_admins WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL`, t.tenantId, who.personId)).n === 1;
const person = (who: Person) => one<{ status: string; authz_epoch: number }>(`SELECT status, authz_epoch FROM people WHERE person_id = ?1`, who.personId);
const auditBy = (who: Person) => all<{ op: string; target: string | null; outcome: string }>(`SELECT op, target, outcome FROM directory_audit WHERE actor_person_id = ?1 ORDER BY id`, who.personId);
const auditOn = (who: Person) => all<{ op: string; actor_person_id: string; outcome: string }>(`SELECT op, actor_person_id, outcome FROM directory_audit WHERE target = ?1 ORDER BY id`, who.personId);
const guardRows = async () => (await one<{ n: number }>(`SELECT COUNT(*) AS n FROM directory_guard`)).n;
const fencesFor = (who: Person) => all<{ project_id: string; epoch: number }>(`SELECT project_id, epoch FROM fence_outbox WHERE person_id = ?1`, who.personId);
async function inFlight(t: Tenant, projectId: string, principal: InternalRequest["principal"], op: InternalRequest["op"], body: unknown, extra: Partial<InternalRequest> = {}) {
  return callProject((await w.a.stub(t.tenantId, projectId)) as never, { principal, op, params: {}, body, ...extra });
}
const refusalOf = async (f: () => Promise<unknown>) => {
  try {
    await f();
    return "committed";
  } catch (e) {
    if (e instanceof Refusal) return e.code;
    throw e;
  }
};
/** A D1 handle whose first batch is preceded by `before`: the interleaving point inside a directory operation. */
function interleaved(db: D1Database, before: () => Promise<unknown>): D1Database {
  let first = true;
  return {
    prepare: (q: string) => db.prepare(q),
    batch: async (s: D1PreparedStatement[]) => {
      if (first) {
        first = false;
        await before();
      }
      return db.batch(s);
    },
  } as unknown as D1Database;
}

describe("B2: the principal's age, its stamp, and many in-flight requests", () => {
  it("P1 again: with delivery incomplete, many in-flight requests still commit (now the documented behaviour), and stop once the fence arrives", async () => {
    const t = await w.tenant("b2p1");
    const p = await t.project("b2p1");
    const x = await t.person("x");
    await makeAdmin(t, x);
    const auditor = await t.person("auditor");
    await t.grant(p, auditor, "viewer");
    const db = await D();
    const stale = [] as Array<{ principal: InternalRequest["principal"]; target: NonNullable<InternalRequest["target"]>; z: Person }>;
    for (let i = 0; i < 6; i++) {
      const z = await t.person(`z${i}`);
      stale.push({ principal: await projectPrincipal(db, t.tenantId, p, identity(x)), target: (await grantee(db, t.tenantId, z.personId))!, z });
    }
    const reduced = await revokeTenantAdmin(db, await tenantPerson(db, t.tenantId, identity(t.admin)), x.personId);
    expect(reduced).toMatchObject({ outcome: "changed", changed: true });
    const results = [];
    for (const s of stale) results.push(await inFlight(t, p, s.principal, "grant-role", { role: "approver" }, { params: { person: s.z.personId }, target: s.target }));
    results.push(await inFlight(t, p, stale[0]!.principal, "grant-role", { role: "author" }, { params: { person: stale[0]!.z.personId }, target: stale[0]!.target }));
    console.info("B2/P1 in-flight commits during incomplete delivery:", results.filter((r) => r.ok).length, "of", results.length);
    expect(results.every((r) => r.ok)).toBe(true);
    // The Worker's repeat of the reduction: truthful no-op, and it completes the delivery.
    const repeat = await w.call(t.admin, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${x.personId}`);
    console.info("B2/P1 repeat:", repeat.json.result);
    expect(repeat.json.result).toMatchObject({ outcome: "unchanged", changed: false, complete: true });
    const after = await inFlight(t, p, { ...stale[1]!.principal, readAt: Date.now() }, "grant-role", { role: "viewer" }, { params: { person: stale[1]!.z.personId }, target: stale[1]!.target });
    expect(after.refusal).toEqual({ code: "forbidden" });
  });

  it("P2 again: the stamp precedes the read, so a slow directory read ages the principal; refused by age alone", async () => {
    const t = await w.tenant("b2p2");
    const p = await t.project("b2p2");
    const z = await t.person("z");
    await t.grant(p, z, "author");
    const db = await D();
    const slow = (delay: number, marks: { before: number; after: number }) =>
      ({
        prepare: (q: string) => db.prepare(q),
        batch: async (s: D1PreparedStatement[]) => {
          marks.before = Date.now();
          const res = await db.batch(s);
          await sleep(delay);
          marks.after = Date.now();
          return res;
        },
      }) as unknown as D1Database;
    // Control: read promptly, the request is decided.
    const m0 = { before: 0, after: 0 };
    const prompt = await projectPrincipal(slow(0, m0), t.tenantId, p, identity(z));
    expect(prompt.readAt).toBeLessThanOrEqual(m0.before);
    expect((await inFlight(t, p, prompt, "submit-packaged", { composition: "hotel-results", version: 1 })).ok).toBe(true);
    // The read's answer arrives after longer than the lifetime.
    const m1 = { before: 0, after: 0 };
    const late = await projectPrincipal(slow(LIMITS.lifetimeMs + 500, m1), t.tenantId, p, identity(z));
    console.info("B2/P2 stamp relative to the read:", { stampBeforeRead: late.readAt <= m1.before, ageAtUse: Date.now() - late.readAt });
    expect(late.readAt).toBeLessThanOrEqual(m1.before);
    const r = await inFlight(t, p, late, "submit-packaged", { composition: "hotel-results", version: 2 });
    expect(r.refusal).toEqual({ code: "authority-unavailable" });
    // Negative control: the very same observation with only its stamp made fresh is decided, so age was the reason.
    expect((await inFlight(t, p, { ...late, readAt: Date.now() }, "submit-packaged", { composition: "hotel-results", version: 2 })).ok).toBe(true);
  }, 60_000);

  it("P3 again: lifetime and future tolerance are separate limits", async () => {
    const t = await w.tenant("b2p3");
    const p = await t.project("b2p3");
    const z = await t.person("z");
    await t.grant(p, z, "viewer");
    const pr = await projectPrincipal(await D(), t.tenantId, p, identity(z));
    const at = async (offset: number) => (await inFlight(t, p, { ...pr, readAt: Date.now() + offset }, "definitions", undefined)).refusal?.code ?? "ok";
    const got = { within: await at(LIMITS.futureToleranceMs - 400), beyond: await at(LIMITS.futureToleranceMs + 600), formerlyAccepted: await at(LIMITS.lifetimeMs - 500), old: await at(-LIMITS.lifetimeMs - 200), fresh: await at(-LIMITS.lifetimeMs + 1500) };
    console.info("B2/P3:", LIMITS, got);
    expect(got).toEqual({ within: "ok", beyond: "authority-unavailable", formerlyAccepted: "authority-unavailable", old: "authority-unavailable", fresh: "ok" });
  });

  it("one read, one view: a reduction lands either wholly before the principal's read or wholly after it", async () => {
    const t = await w.tenant("b2c");
    const p = await t.project("b2c");
    const z = await t.person("z");
    await t.grant(p, z, "viewer");
    const other = await t.person("other");
    await t.grant(p, other, "viewer");
    const db = await D();
    const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
    // The reduction (directory step only) lands immediately before the principal's single batch.
    const refused = await refusalOf(() => projectPrincipal(interleaved(db, () => disablePerson(db, actor, z.personId)), t.tenantId, p, identity(z)));
    expect(refused).toBe("forbidden");
    // Another person's principal read after it carries the outstanding fence with the same view.
    const pr = await projectPrincipal(db, t.tenantId, p, identity(other));
    expect(pr.fences).toEqual([{ personId: z.personId, epoch: (await person(z)).authz_epoch }]);
  });
});

describe("B3: two admins removing each other", () => {
  it("the loser is refused: no false success, no fence, no successful audit; exactly one admin is removed", async () => {
    const t = await w.tenant("b3");
    await t.project("b3");
    const b = await t.person("b");
    await makeAdmin(t, b);
    const db = await D();
    const actorA = await tenantPerson(db, t.tenantId, identity(t.admin));
    const bEpoch = (await person(b)).authz_epoch;
    let raced: any;
    // A has read its target (b is an admin); before A's transaction runs, b's removal of A completes through the Worker.
    const outcome = await refusalOf(() => revokeTenantAdmin(interleaved(db, async () => (raced = await w.call(b, "DELETE", `/admin/v1/t/${t.tenantId}/admins/${t.admin.personId}`))), actorA, b.personId));
    const state = { loser: outcome, winner: raced.json.result, bIsAdmin: await isAdmin(t, b), aIsAdmin: await isAdmin(t, t.admin), bEpochUnchanged: (await person(b)).authz_epoch === bEpoch, fencesForB: (await fencesFor(b)).length, auditOnB: (await auditOn(b)).filter((r) => r.op === "admin.revoke"), auditByA: (await auditBy(t.admin)).filter((r) => r.op === "admin.revoke"), guardRows: await guardRows() };
    console.info("B3:", JSON.stringify(state));
    expect(outcome).toBe("forbidden");
    expect(raced.json.result).toMatchObject({ outcome: "changed", changed: true, complete: true });
    expect(state.bIsAdmin).toBe(true);
    expect(state.aIsAdmin).toBe(false);
    expect(state.bEpochUnchanged).toBe(true);
    expect(state.fencesForB).toBe(0);
    expect(state.auditOnB).toEqual([]); // nothing recorded against b as a target: neither ok nor anything else
    expect(state.auditByA).toEqual([{ op: "admin.revoke", target: null, outcome: "forbidden" }]);
    expect(state.guardRows).toBe(0);
  });

  it("the last tenant admin cannot be removed, by themselves or in a race, and the refusal is audited as one", async () => {
    const t = await w.tenant("b3last");
    const db = await D();
    const actor = await tenantPerson(db, t.tenantId, identity(t.admin));
    expect(await refusalOf(() => revokeTenantAdmin(db, actor, t.admin.personId))).toBe("conflict");
    expect(await isAdmin(t, t.admin)).toBe(true);
    expect((await auditBy(t.admin)).filter((r) => r.op === "admin.revoke")).toEqual([{ op: "admin.revoke", target: null, outcome: "conflict" }]);
    expect((await fencesFor(t.admin)).length).toBe(0);
  });
});

describe("B4: the actor's standing is checked in the transaction that writes, for every tenant-level mutation", () => {
  async function scene(name: string) {
    const t = await w.tenant(name);
    await t.project(name);
    const b = await t.person("b");
    const c = await t.person("c");
    const z = await t.person("z");
    const d = await t.person("d");
    await makeAdmin(t, b);
    await makeAdmin(t, c);
    expect((await w.call(t.admin, "POST", `/admin/v1/t/${t.tenantId}/people/${d.personId}/disable`)).json.result.outcome).toBe("changed");
    const db = await D();
    const staleB = await tenantPerson(db, t.tenantId, identity(b));
    const counts = async () => ({ people: (await one<{ n: number }>(`SELECT COUNT(*) AS n FROM people WHERE tenant_id = ?1`, t.tenantId)).n, projects: (await one<{ n: number }>(`SELECT COUNT(*) AS n FROM projects WHERE tenant_id = ?1`, t.tenantId)).n });
    const ops: Array<[string, (a: TenantPerson) => Promise<unknown>]> = [
      ["admin.revoke", (a) => revokeTenantAdmin(db, a, c.personId)],
      ["person.disable", (a) => disablePerson(db, a, z.personId)],
      ["person.enable", (a) => enablePerson(db, a, d.personId)],
      ["person.invite", (a) => invitePerson(db, a, `late.${name}@example.test`)],
      ["project.create", (a) => createProject(db, a, `late-${name}`)],
    ];
    return { t, b, c, z, d, db, staleB, counts, ops };
  }

  it("removal first: each of the five in-flight operations by the removed admin is refused, changes nothing, and is audited as refused", async () => {
    const s = await scene("b4a");
    const before = { counts: await s.counts(), c: await isAdmin(s.t, s.c), z: await person(s.z), d: await person(s.d) };
    expect((await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.b.personId}`)).json.result).toMatchObject({ outcome: "changed", complete: true });
    const outcomes: Record<string, string> = {};
    for (const [name, op] of s.ops) outcomes[name] = await refusalOf(() => op(s.staleB));
    const after = { counts: await s.counts(), c: await isAdmin(s.t, s.c), z: await person(s.z), d: await person(s.d) };
    console.info("B4 removal first:", outcomes, "audit by b:", JSON.stringify(await auditBy(s.b)));
    expect(outcomes).toEqual({ "admin.revoke": "forbidden", "person.disable": "forbidden", "person.enable": "forbidden", "person.invite": "forbidden", "project.create": "forbidden" });
    expect(after).toEqual(before);
    expect((await fencesFor(s.c)).length + (await fencesFor(s.z)).length).toBe(0);
    expect(await auditBy(s.b)).toEqual(s.ops.map(([op]) => ({ op, target: null, outcome: "forbidden" })));
    expect(await guardRows()).toBe(0);
  });

  it("operation first: each commits, is audited ok with its target, and the later removal of the actor undoes none of it", async () => {
    const s = await scene("b4b");
    const outcomes: Record<string, string> = {};
    for (const [name, op] of s.ops) outcomes[name] = await refusalOf(() => op(s.staleB));
    expect(Object.values(outcomes)).toEqual(["committed", "committed", "committed", "committed", "committed"]);
    expect(await isAdmin(s.t, s.c)).toBe(false);
    expect((await person(s.z)).status).toBe("disabled");
    expect((await person(s.d)).status).toBe("active");
    const rows = await auditBy(s.b);
    expect(rows.map((r) => `${r.op}:${r.outcome}:${r.target ? "target" : "none"}`)).toEqual(s.ops.map(([op]) => `${op}:ok:target`));
    expect((await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.b.personId}`)).json.result.outcome).toBe("changed");
  });

  it("a no-op is answered unchanged and audited unchanged; by a removed admin it is refused", async () => {
    const s = await scene("b4c");
    const again = await disablePerson(s.db, s.staleB, s.d.personId);
    expect(again).toMatchObject({ outcome: "unchanged", changed: false });
    expect((await auditBy(s.b)).at(-1)).toEqual({ op: "person.disable", target: s.d.personId, outcome: "unchanged" });
    await w.call(s.t.admin, "DELETE", `/admin/v1/t/${s.t.tenantId}/admins/${s.b.personId}`);
    expect(await refusalOf(() => disablePerson(s.db, s.staleB, s.d.personId))).toBe("forbidden");
    expect(await refusalOf(() => enablePerson(s.db, s.staleB, s.z.personId))).toBe("forbidden");
  });

  it("a target that moved inside the operation is re-read: the second admin's disable is a truthful no-op, with one epoch step and one ok", async () => {
    const s = await scene("b4d");
    const e0 = (await person(s.z)).authz_epoch;
    const r = await disablePerson(interleaved(s.db, () => w.call(s.t.admin, "POST", `/admin/v1/t/${s.t.tenantId}/people/${s.z.personId}/disable`)), s.staleB, s.z.personId);
    console.info("B4 target moved:", { outcome: r.outcome, epoch: r.epoch, auditOnZ: (await auditOn(s.z)).filter((a) => a.op === "person.disable").map((a) => a.outcome) });
    expect(r).toMatchObject({ outcome: "unchanged", changed: false });
    expect((await person(s.z)).authz_epoch).toBe(e0 + 1);
    expect((await auditOn(s.z)).filter((a) => a.op === "person.disable").map((a) => a.outcome)).toEqual(["ok", "unchanged"]);
  });

  it("a duplicate invitation or slug is a refusal (conflict), audited as one, with nothing written", async () => {
    const s = await scene("b4e");
    expect(await refusalOf(() => invitePerson(s.db, s.staleB, s.z.email))).toBe("conflict");
    const n = await s.counts();
    expect(await refusalOf(() => invitePerson(s.db, s.staleB, s.z.email.toUpperCase()))).toBe("conflict");
    expect(await s.counts()).toEqual(n);
    expect((await auditBy(s.b)).map((r) => `${r.op}:${r.outcome}:${r.target}`)).toEqual(["person.invite:conflict:null", "person.invite:conflict:null"]);
  });
});

describe("the guard itself, in the local D1", () => {
  it("a failed guard rolls back statements before and after it in the same batch, and leaves no guard row; a passing one commits and clears", async () => {
    const db = await D();
    const t = await w.tenant("guard");
    const id = (n: number) => `${"0".repeat(31)}${n}`;
    const insert = (n: number) => db.prepare(`INSERT INTO projects (project_id, tenant_id, slug, status, created_at) VALUES (?1, ?2, ?3, 'active', 't')`).bind(id(n) + t.tenantId.slice(0, 0), t.tenantId, `guard-probe-${n}`);
    let message = "";
    try {
      await db.batch([insert(1), guard(db, "target", "1 = 0"), insert(2), clearGuards(db)]);
    } catch (e) {
      message = String((e as Error).message);
    }
    const rows = await all<{ slug: string }>(`SELECT slug FROM projects WHERE tenant_id = ?1 AND slug LIKE 'guard-probe-%'`, t.tenantId);
    console.info("guard failure message:", message.slice(0, 120), "| rows written:", rows.length, "| guard rows:", await guardRows());
    expect(message).toMatch(/CHECK constraint failed: target/);
    expect(rows).toEqual([]);
    expect(await guardRows()).toBe(0);
    await db.batch([insert(3), guard(db, "target", "1 = 1"), clearGuards(db)]);
    expect((await all(`SELECT slug FROM projects WHERE tenant_id = ?1 AND slug = 'guard-probe-3'`, t.tenantId)).length).toBe(1);
    expect(await guardRows()).toBe(0);
  });
});
