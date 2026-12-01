/**
 * The directory (D1): tenants, projects, people and tenant admins (tenant-level identity facts), an index of project
 * roles, and the fence outbox. It finds who a person is in a tenant and which project's object a request goes to.
 * It is never the last word on a project role: each project's object decides that, and either store can refuse.
 *
 * The ordering of tenant-level reductions (O2, decision 124). Disabling a person, or removing a tenant admin:
 *   1. one directory transaction lowers their standing, raises their authorization epoch, and writes a fence for
 *      every active project of the tenant to the fence outbox;
 *   2. the Worker then delivers each fence to its project's object, which records it in its own transaction;
 *   3. a fence the Worker could not deliver stays in the outbox, and is delivered with the next request to that
 *      project, before that request is decided.
 * Every request reads the directory (nothing is cached), so a request that reads it after step 1 is refused there.
 * A request that read it before step 1 carries the old epoch: an object that holds the fence refuses it, and an
 * object that does not hold it yet orders it before the fence. When the reduction answers `complete`, every project
 * holds the fence, so no request under the old standing can change anything afterwards. When it answers
 * `incomplete`, the projects without the fence (their objects were unreachable) can still accept one such in-flight
 * request until the fence arrives, which it does with the next request to them, or when the reduction is repeated.
 */
import type { Identity } from "./auth";
import { Refusal } from "./refusals";

export interface Fence {
  personId: string;
  epoch: number;
}

/** A person resolved in a tenant from verified facts. */
export interface TenantPerson {
  tenantId: string;
  personId: string;
  epoch: number;
  tenantAdmin: boolean;
}

/** What the Worker hands a project's object: built only from the directory, never from the request. */
export interface Principal extends TenantPerson {
  kind: "person";
  projectId: string;
  /** Fences still in the outbox for this project, applied by the object before it decides anything. */
  fences: Fence[];
  /** When the directory was read (ms). The object refuses a principal older than PRINCIPAL_TTL_MS (internal.ts). */
  readAt: number;
}

export const newId = () => crypto.randomUUID().replaceAll("-", "");
const now = () => new Date().toISOString();

const PERSON = `SELECT p.person_id, p.status, p.authz_epoch, EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL) AS admin FROM people p JOIN tenants t ON t.tenant_id = p.tenant_id AND t.status = 'active' WHERE p.tenant_id = ?1 AND p.access_iss = ?2 AND p.access_sub = ?3`;

interface PersonRow {
  person_id: string;
  status: string;
  authz_epoch: number;
  admin: number;
}

/**
 * A person invited by email is bound to their Access subject at their first verified sign-in to the tenant. After
 * that, only the subject is used. A person whose subject changes has no standing until an admin binds it again.
 */
async function bindOnFirstSignIn(db: D1Database, tenantId: string, identity: Identity): Promise<void> {
  await db
    .prepare(`UPDATE people SET access_iss = ?1, access_sub = ?2, status = 'active', authz_epoch = authz_epoch + 1 WHERE tenant_id = ?3 AND email_lower = ?4 AND status = 'invited' AND access_sub IS NULL AND NOT EXISTS (SELECT 1 FROM people q WHERE q.tenant_id = ?3 AND q.access_iss = ?1 AND q.access_sub = ?2)`)
    .bind(identity.issuer, identity.subject, tenantId, identity.email)
    .run();
}

async function personRowFor(db: D1Database, tenantId: string, identity: Identity): Promise<PersonRow | null> {
  return db.prepare(PERSON).bind(tenantId, identity.issuer, identity.subject).first<PersonRow>();
}

/** The active person behind a verified identity, in a tenant. Anything else is `forbidden`, saying nothing more. */
export async function tenantPerson(db: D1Database, tenantId: string, identity: Identity): Promise<TenantPerson> {
  let row = await personRowFor(db, tenantId, identity);
  if (!row) {
    await bindOnFirstSignIn(db, tenantId, identity);
    row = await personRowFor(db, tenantId, identity);
  }
  if (!row || row.status !== "active") throw new Refusal("forbidden");
  return { tenantId, personId: row.person_id, epoch: row.authz_epoch, tenantAdmin: row.admin === 1 };
}

/** The principal for a project: the person, the project (active, in that tenant), and its undelivered fences. */
export async function projectPrincipal(db: D1Database, tenantId: string, projectId: string, identity: Identity): Promise<Principal> {
  const person = await tenantPerson(db, tenantId, identity);
  const [project, fences] = await db.batch([
    db.prepare(`SELECT project_id FROM projects WHERE tenant_id = ?1 AND project_id = ?2 AND status = 'active'`).bind(tenantId, projectId),
    db.prepare(`SELECT person_id, epoch FROM fence_outbox WHERE project_id = ?1`).bind(projectId),
  ]);
  if ((project!.results as unknown[]).length !== 1) throw new Refusal("forbidden");
  return { kind: "person", ...person, projectId, fences: (fences!.results as Array<{ person_id: string; epoch: number }>).map((f) => ({ personId: f.person_id, epoch: f.epoch })), readAt: Date.now() };
}

/** Remove the fences an object has recorded from the outbox (a later, higher fence for the same person stays). */
export async function fencesDelivered(db: D1Database, projectId: string, fences: Fence[]): Promise<void> {
  if (fences.length === 0) return;
  await db.batch(fences.map((f) => db.prepare(`DELETE FROM fence_outbox WHERE project_id = ?1 AND person_id = ?2 AND epoch <= ?3`).bind(projectId, f.personId, f.epoch)));
}

/** The person a role is granted to, as the directory has them now: who, their epoch, and whether they can sign in. */
export async function grantee(db: D1Database, tenantId: string, personId: string): Promise<{ personId: string; epoch: number; status: string } | null> {
  const row = await db.prepare(`SELECT person_id, authz_epoch, status FROM people WHERE tenant_id = ?1 AND person_id = ?2`).bind(tenantId, personId).first<{ person_id: string; authz_epoch: number; status: string }>();
  return row ? { personId: row.person_id, epoch: row.authz_epoch, status: row.status } : null;
}

/**
 * Every tenant this verified identity is a person in, whether they are an admin there, and the projects the
 * directory's index lists for them (an index only: each project's object decides). Binds pending invitations first.
 */
export async function whoami(db: D1Database, identity: Identity): Promise<Array<{ tenantId: string; personId: string; status: string; tenantAdmin: boolean; projects: Array<{ projectId: string; roles: string[] }> }>> {
  await db
    .prepare(`UPDATE people SET access_iss = ?1, access_sub = ?2, status = 'active', authz_epoch = authz_epoch + 1 WHERE email_lower = ?3 AND status = 'invited' AND access_sub IS NULL AND NOT EXISTS (SELECT 1 FROM people q WHERE q.tenant_id = people.tenant_id AND q.access_iss = ?1 AND q.access_sub = ?2)`)
    .bind(identity.issuer, identity.subject, identity.email)
    .run();
  const { results } = await db
    .prepare(`SELECT p.tenant_id, p.person_id, p.status, EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL) AS admin FROM people p JOIN tenants t ON t.tenant_id = p.tenant_id AND t.status = 'active' WHERE p.access_iss = ?1 AND p.access_sub = ?2 ORDER BY p.tenant_id`)
    .bind(identity.issuer, identity.subject)
    .all<{ tenant_id: string; person_id: string; status: string; admin: number }>();
  const out = [];
  for (const r of results) {
    const projects = r.status !== "active" ? [] : (await db.prepare(`SELECT m.project_id, m.role FROM membership_index m JOIN projects j ON j.project_id = m.project_id AND j.tenant_id = ?1 AND j.status = 'active' WHERE m.person_id = ?2 ORDER BY m.project_id, m.role`).bind(r.tenant_id, r.person_id).all<{ project_id: string; role: string }>()).results;
    const byProject = new Map<string, string[]>();
    for (const m of projects) byProject.set(m.project_id, [...(byProject.get(m.project_id) ?? []), m.role]);
    out.push({ tenantId: r.tenant_id, personId: r.person_id, status: r.status, tenantAdmin: r.admin === 1, projects: [...byProject].map(([projectId, roles]) => ({ projectId, roles })) });
  }
  return out;
}

// ---- Tenant administration (tenant admins only; the caller has checked) ------------------------------------------

function audit(db: D1Database, actor: string, op: string, target: string | null, outcome: string) {
  return db.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) VALUES (?1, ?2, ?3, ?4, ?5)`).bind(now(), actor, op, target, outcome);
}

export async function createProject(db: D1Database, actor: TenantPerson, slug: string): Promise<{ projectId: string }> {
  const exists = await db.prepare(`SELECT 1 FROM projects WHERE tenant_id = ?1 AND slug = ?2`).bind(actor.tenantId, slug).first();
  if (exists) throw new Refusal("conflict", [{ field: "slug", code: "unexpected" }]);
  const projectId = newId();
  await db.batch([db.prepare(`INSERT INTO projects (project_id, tenant_id, slug, status, created_at) VALUES (?1, ?2, ?3, 'active', ?4)`).bind(projectId, actor.tenantId, slug, now()), audit(db, actor.personId, "project.create", projectId, "ok")]);
  return { projectId };
}

export async function invitePerson(db: D1Database, actor: TenantPerson, email: string): Promise<{ personId: string }> {
  const lower = email.toLowerCase();
  const exists = await db.prepare(`SELECT 1 FROM people WHERE tenant_id = ?1 AND email_lower = ?2`).bind(actor.tenantId, lower).first();
  if (exists) throw new Refusal("conflict", [{ field: "email", code: "unexpected" }]);
  const personId = newId();
  await db.batch([db.prepare(`INSERT INTO people (person_id, tenant_id, email_lower, status, created_at) VALUES (?1, ?2, ?3, 'invited', ?4)`).bind(personId, actor.tenantId, lower, now()), audit(db, actor.personId, "person.invite", personId, "ok")]);
  return { personId };
}

async function requirePerson(db: D1Database, tenantId: string, personId: string): Promise<void> {
  const row = await db.prepare(`SELECT 1 FROM people WHERE tenant_id = ?1 AND person_id = ?2`).bind(tenantId, personId).first();
  if (!row) throw new Refusal("unknown");
}

/**
 * A reduction of a person's tenant-level standing (disabling them, or removing them as a tenant admin), in one
 * directory transaction: the change, a raised epoch, a fence for every active project of the tenant, and the audit.
 * Returns the fences to deliver. Repeating a reduction that has already happened changes nothing in the directory
 * and returns the fences still undelivered, so a repeat completes an incomplete delivery.
 *
 * Neither can lock the tenant out: the last tenant admin cannot be removed, and a tenant admin cannot be disabled
 * (remove them as an admin first). Adding a tenant admin is not an application operation at all (S0 4.7: the
 * Cloudflare account owner does it, with a documented directory statement).
 */
const LIVE_ADMINS = `SELECT COUNT(*) FROM tenant_admins b JOIN people q ON q.person_id = b.person_id WHERE b.tenant_id = ?1 AND b.revoked_at IS NULL AND q.status = 'active'`;

async function reduce(db: D1Database, actor: TenantPerson, personId: string, op: "person.disable" | "admin.revoke"): Promise<{ changed: boolean; epoch: number; fences: Array<{ projectId: string; epoch: number }> }> {
  const target = await db
    .prepare(`SELECT p.status, EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL) AS admin, (SELECT COUNT(*) FROM tenant_admins b JOIN people q ON q.person_id = b.person_id WHERE b.tenant_id = ?1 AND b.revoked_at IS NULL AND q.status = 'active') AS admins FROM people p WHERE p.tenant_id = ?1 AND p.person_id = ?2`)
    .bind(actor.tenantId, personId)
    .first<{ status: string; admin: number; admins: number }>();
  if (!target) throw new Refusal("unknown");
  const changes = op === "person.disable" ? target.status !== "disabled" : target.admin === 1;
  if (changes && op === "person.disable" && target.admin === 1) throw new Refusal("conflict");
  if (changes && op === "admin.revoke" && target.admins <= 1) throw new Refusal("conflict");
  if (changes) {
    const statements = [
      op === "person.disable"
        ? db.prepare(`UPDATE people SET status = 'disabled', authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2 AND status <> 'disabled'`).bind(actor.tenantId, personId)
        : db.prepare(`UPDATE people SET authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2 AND EXISTS (SELECT 1 FROM tenant_admins WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL) AND (${LIVE_ADMINS}) > 1`).bind(actor.tenantId, personId),
    ];
    // Conditional again inside the transaction, so two removals at once cannot leave the tenant without an admin.
    if (op === "admin.revoke") statements.push(db.prepare(`UPDATE tenant_admins SET revoked_at = ?3 WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL AND (${LIVE_ADMINS}) > 1`).bind(actor.tenantId, personId, now()));
    statements.push(
      db
        .prepare(`INSERT INTO fence_outbox (project_id, person_id, epoch) SELECT project_id, ?2, (SELECT authz_epoch FROM people WHERE person_id = ?2) FROM projects WHERE tenant_id = ?1 AND status = 'active' ON CONFLICT (project_id, person_id) DO UPDATE SET epoch = MAX(epoch, excluded.epoch)`)
        .bind(actor.tenantId, personId),
      audit(db, actor.personId, op, personId, "ok"),
    );
    await db.batch(statements);
  }
  const epoch = (await db.prepare(`SELECT authz_epoch FROM people WHERE person_id = ?1`).bind(personId).first<{ authz_epoch: number }>())!.authz_epoch;
  const { results } = await db.prepare(`SELECT project_id, epoch FROM fence_outbox WHERE person_id = ?1`).bind(personId).all<{ project_id: string; epoch: number }>();
  return { changed: changes, epoch, fences: results.map((r) => ({ projectId: r.project_id, epoch: r.epoch })) };
}

export const disablePerson = (db: D1Database, actor: TenantPerson, personId: string) => reduce(db, actor, personId, "person.disable");
export const revokeTenantAdmin = (db: D1Database, actor: TenantPerson, personId: string) => reduce(db, actor, personId, "admin.revoke");

/** Raising standing needs no fence: the new epoch only makes later requests carry it. */
export async function enablePerson(db: D1Database, actor: TenantPerson, personId: string): Promise<{ changed: boolean; epoch: number }> {
  await requirePerson(db, actor.tenantId, personId);
  const [changed] = await db.batch([
    db.prepare(`UPDATE people SET status = CASE WHEN access_sub IS NULL THEN 'invited' ELSE 'active' END, authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2 AND status = 'disabled'`).bind(actor.tenantId, personId),
    audit(db, actor.personId, "person.enable", personId, "ok"),
  ]);
  return { changed: (changed!.meta.changes ?? 0) > 0, epoch: (await db.prepare(`SELECT authz_epoch FROM people WHERE person_id = ?1`).bind(personId).first<{ authz_epoch: number }>())!.authz_epoch };
}

/** The directory follows the object: the role index, written after the object's change, and only an index. */
export async function indexRole(db: D1Database, projectId: string, personId: string, role: string, sequence: number, live: boolean): Promise<void> {
  if (live) {
    await db.prepare(`INSERT INTO membership_index (project_id, person_id, role, authz_seq) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (project_id, person_id, role) DO UPDATE SET authz_seq = MAX(authz_seq, excluded.authz_seq)`).bind(projectId, personId, role, sequence).run();
  } else {
    await db.prepare(`DELETE FROM membership_index WHERE project_id = ?1 AND person_id = ?2 AND role = ?3 AND authz_seq <= ?4`).bind(projectId, personId, role, sequence).run();
  }
}
