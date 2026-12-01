/**
 * The directory (D1): tenants, projects, people and tenant admins (tenant-level identity facts), the toolchain epochs
 * (which build may authorize), an index of project roles, and the fence outbox. It finds who a person is in a tenant
 * and which project's object a request goes to. It is never the last word on a project role: each project's object
 * decides that, and either store can refuse.
 *
 * Directory writes (B3, B4). Every administrative write is one D1 batch, which D1 runs as one transaction. The batch
 * re-checks, inside that transaction, everything the write depends on: the actor is still an active tenant admin at
 * the authorization epoch the request read (so a removal, disablement or any other change of the actor's standing
 * committed before it orders it out), the target is still as it was read, and the tenant keeps an admin. A failed
 * check aborts the whole batch (directory_guard's named constraints): nothing is changed, fenced or audited as done.
 * A write that has nothing to change is answered `unchanged`, never as done. A refusal is answered as a refusal, and
 * audited as one, in a separate row.
 *
 * The ordering of tenant-level reductions (O2, decision 124). Disabling a person, or removing a tenant admin:
 *   1. one directory transaction lowers their standing, raises their authorization epoch, and writes a fence for
 *      every active project of the tenant to the fence outbox;
 *   2. the Worker then delivers each fence to its project's object, which records it in its own transaction;
 *   3. a fence the Worker could not deliver stays in the outbox, and is delivered with the next request to that
 *      project, before that request is decided, or when the reduction is repeated.
 * Every request reads the directory in one batch, with the time stamped before that read. A request that reads it
 * after step 1 is refused there. Requests that read it before step 1 carry the old epoch: an object that holds the
 * fence refuses every one of them, and an object that does not hold it yet decides each of them, ordered before the
 * fence, until the fence arrives or each request's principal outlives its lifetime. When the reduction answers
 * `complete`, every project holds the fence. When it does not, any number of in-flight requests can still be decided
 * at the projects without it, within that bound (docs/repositioning/s1b/README.md, section 4).
 */
import type { Identity } from "./auth";
import { recordedBounds, type PrincipalLimits } from "./internal";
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

/** The authoritative toolchain state, as one request read it (B1). */
export interface ToolchainObservation {
  /** The active epoch, and the build it names. */
  epoch: number;
  build: string;
  /** A transition is pending: the maintenance barrier is up. */
  transition: boolean;
  /** The active epoch's principal bounds (S1c): no Worker or object of its build may be configured beyond them. */
  lifetimeMs: number;
  toleranceMs: number;
}

/** What the Worker hands a project's object: built only from the directory, never from the request. */
export interface Principal extends TenantPerson {
  kind: "person";
  projectId: string;
  /** Fences still in the outbox for this project, applied by the object before it decides anything. */
  fences: Fence[];
  /** When the directory read began (ms), stamped before it. The object bounds how long a principal may be used. */
  readAt: number;
  toolchain: ToolchainObservation;
}

export const newId = () => crypto.randomUUID().replaceAll("-", "");
const now = () => new Date().toISOString();

const PERSON = `SELECT p.person_id, p.status, p.authz_epoch, EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL) AS admin FROM people p JOIN tenants t ON t.tenant_id = p.tenant_id AND t.status = 'active' WHERE p.tenant_id = ?1 AND p.access_iss = ?2 AND p.access_sub = ?3`;
/** First verified sign-in binds an invitation to the subject; after that only the subject is used. */
const BIND = `UPDATE people SET access_iss = ?2, access_sub = ?3, status = 'active', authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND email_lower = ?4 AND status = 'invited' AND access_sub IS NULL AND NOT EXISTS (SELECT 1 FROM people q WHERE q.tenant_id = ?1 AND q.access_iss = ?2 AND q.access_sub = ?3)`;
const TOOLCHAIN = `SELECT epoch, build_sha256, state, lifetime_ms, tolerance_ms FROM toolchain_epochs WHERE state IN ('active', 'pending') ORDER BY epoch`;

interface PersonRow {
  person_id: string;
  status: string;
  authz_epoch: number;
  admin: number;
}

function personOf(tenantId: string, rows: unknown[]): TenantPerson {
  const row = rows[0] as PersonRow | undefined;
  if (!row || row.status !== "active") throw new Refusal("forbidden");
  return { tenantId, personId: row.person_id, epoch: row.authz_epoch, tenantAdmin: row.admin === 1 };
}

/**
 * The toolchain state a request observed. No active epoch, or an unreadable one, refuses (fail closed). Given this
 * Worker's configured principal limits, it also refuses when they exceed the active epoch's recorded bounds: the drain
 * that brought the epoch in was computed from those bounds, so a Worker configured beyond them must not serve (S1c).
 */
export function toolchainOf(rows: unknown[], limits?: PrincipalLimits): ToolchainObservation {
  const all = rows as Array<{ epoch: number; build_sha256: string; state: string; lifetime_ms?: number | null; tolerance_ms?: number | null }>;
  const active = all.filter((r) => r.state === "active");
  if (active.length !== 1 || !Number.isSafeInteger(active[0]!.epoch) || active[0]!.epoch < 1 || !/^[0-9a-f]{64}$/.test(active[0]!.build_sha256)) throw new Refusal("authority-unavailable");
  const bounds = recordedBounds(active[0]!);
  if (limits && (limits.lifetimeMs > bounds.lifetimeMs || limits.futureToleranceMs > bounds.toleranceMs)) throw new Refusal("authority-unavailable");
  return { epoch: active[0]!.epoch, build: active[0]!.build_sha256, transition: all.some((r) => r.state === "pending"), lifetimeMs: bounds.lifetimeMs, toleranceMs: bounds.toleranceMs };
}

/** The active person behind a verified identity, in a tenant. Anything else is `forbidden`, saying nothing more. */
export async function tenantPerson(db: D1Database, tenantId: string, identity: Identity): Promise<TenantPerson> {
  const [, person] = await db.batch([db.prepare(BIND).bind(tenantId, identity.issuer, identity.subject, identity.email), db.prepare(PERSON).bind(tenantId, identity.issuer, identity.subject)]);
  return personOf(tenantId, person!.results);
}

/**
 * The principal for a project, from one directory read (one batch, so one consistent view): the person, the project
 * (active, in that tenant), its undelivered fences, and the toolchain state. The time is stamped before the read, so
 * the principal's age counts from before anything it says was observed (B2).
 */
export async function projectPrincipal(db: D1Database, tenantId: string, projectId: string, identity: Identity, limits: PrincipalLimits): Promise<Principal> {
  const readAt = Date.now();
  const [, person, project, fences, toolchain] = await db.batch([
    db.prepare(BIND).bind(tenantId, identity.issuer, identity.subject, identity.email),
    db.prepare(PERSON).bind(tenantId, identity.issuer, identity.subject),
    db.prepare(`SELECT project_id FROM projects WHERE tenant_id = ?1 AND project_id = ?2 AND status = 'active'`).bind(tenantId, projectId),
    db.prepare(`SELECT person_id, epoch FROM fence_outbox WHERE project_id = ?1`).bind(projectId),
    db.prepare(TOOLCHAIN),
  ]);
  const who = personOf(tenantId, person!.results);
  if ((project!.results as unknown[]).length !== 1) throw new Refusal("forbidden");
  return {
    kind: "person",
    ...who,
    projectId,
    fences: (fences!.results as Array<{ person_id: string; epoch: number }>).map((f) => ({ personId: f.person_id, epoch: f.epoch })),
    readAt,
    toolchain: toolchainOf(toolchain!.results, limits),
  };
}

/** The toolchain state alone (the fan-out's principal carries it; a fence needs no particular toolchain). */
export async function readToolchain(db: D1Database): Promise<ToolchainObservation | null> {
  try {
    return toolchainOf((await db.prepare(TOOLCHAIN).all()).results);
  } catch {
    return null;
  }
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
    const projects = r.status !== "active" ? [] : (await db.prepare(`SELECT m.project_id, m.role FROM membership_index m JOIN projects j ON j.project_id = m.project_id AND j.tenant_id = ?1 AND j.status = 'active' WHERE m.person_id = ?2 AND m.live = 1 ORDER BY m.project_id, m.role`).bind(r.tenant_id, r.person_id).all<{ project_id: string; role: string }>()).results;
    const byProject = new Map<string, string[]>();
    for (const m of projects) byProject.set(m.project_id, [...(byProject.get(m.project_id) ?? []), m.role]);
    out.push({ tenantId: r.tenant_id, personId: r.person_id, status: r.status, tenantAdmin: r.admin === 1, projects: [...byProject].map(([projectId, roles]) => ({ projectId, roles })) });
  }
  return out;
}

// ---- Tenant administration: every write re-checks its actor and its target inside its own transaction -------------

function audit(db: D1Database, actor: string | null, op: string, target: string | null, outcome: string) {
  return db.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) VALUES (?1, ?2, ?3, ?4, ?5)`).bind(now(), actor, op, target, outcome);
}

/** The actor is still an active tenant admin of this tenant, at the authorization epoch the request read (B4). */
function guardStanding(db: D1Database, actor: TenantPerson) {
  return db
    .prepare(`INSERT INTO directory_guard (reason, ok) SELECT 'standing', EXISTS (SELECT 1 FROM people p JOIN tenants t ON t.tenant_id = p.tenant_id AND t.status = 'active' JOIN tenant_admins a ON a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL WHERE p.tenant_id = ?1 AND p.person_id = ?2 AND p.status = 'active' AND p.authz_epoch = ?3)`)
    .bind(actor.tenantId, actor.personId, actor.epoch);
}

export function guard(db: D1Database, reason: "target" | "last-admin" | "toolchain", condition: string, ...binds: unknown[]) {
  return db.prepare(`INSERT INTO directory_guard (reason, ok) SELECT '${reason}', CASE WHEN (${condition}) THEN 1 ELSE 0 END`).bind(...binds);
}

export const clearGuards = (db: D1Database) => db.prepare(`DELETE FROM directory_guard`);

/** Why a guarded batch was refused, read from the guard that failed (its constraint's name), or null. */
export function failedGuard(error: unknown): "standing" | "target" | "last_admin" | "toolchain" | "unique" | null {
  const message = String((error as Error)?.message ?? error);
  const m = message.match(/CHECK constraint failed: (standing|target|last_admin|toolchain)\b/);
  if (m) return m[1] as "standing" | "target" | "last_admin" | "toolchain";
  if (/UNIQUE constraint failed/.test(message)) return "unique";
  return null;
}

/**
 * Run one guarded administrative batch. If a guard fails, nothing in it was written: the refusal is audited in its own
 * row (with no target: an id a request named is not stored unless it resolved) and thrown. Anything else is rethrown.
 */
async function guarded(db: D1Database, actor: TenantPerson, op: string, statements: D1PreparedStatement[], onUnique?: () => Refusal): Promise<"committed" | "target-moved"> {
  try {
    await db.batch([guardStanding(db, actor), ...statements, clearGuards(db)]);
    return "committed";
  } catch (error) {
    const failed = failedGuard(error);
    if (failed === "target") return "target-moved";
    const refusal = failed === "standing" ? new Refusal("forbidden") : failed === "last_admin" ? new Refusal("conflict") : failed === "toolchain" ? new Refusal("authority-unavailable") : failed === "unique" && onUnique ? onUnique() : null;
    if (!refusal) throw error;
    await audit(db, actor.personId, op, null, refusal.code).run();
    throw refusal;
  }
}

/** A no-op is still the actor's decision: their standing is checked in a transaction, and the outcome audited as such. */
async function unchanged(db: D1Database, actor: TenantPerson, op: string, target: string): Promise<void> {
  await guarded(db, actor, op, [audit(db, actor.personId, op, target, "unchanged")]);
}

/**
 * The tenant-level build policy (S1c, the follow-up review's third residual finding). A tenant-level write that raises
 * standing or creates something (a project, an invitation, re-enabling a person) is applied only by the build the
 * active toolchain epoch names, checked inside its own transaction. A Worker of any other build, older or not yet
 * activated, refuses it. Such a write binds no toolchain epoch, so a pending transition's barrier does not stop it.
 * Reductions (disabling a person, removing a tenant admin) are never stopped by build or barrier: stopping is always
 * allowed.
 */
const activeBuild = (db: D1Database, build: string) => guard(db, "toolchain", `EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'active' AND build_sha256 = ?1)`, build);

export async function createProject(db: D1Database, actor: TenantPerson, slug: string, build: string): Promise<{ changed: true; projectId: string }> {
  const projectId = newId();
  await guarded(db, actor, "project.create", [activeBuild(db, build), db.prepare(`INSERT INTO projects (project_id, tenant_id, slug, status, created_at) VALUES (?1, ?2, ?3, 'active', ?4)`).bind(projectId, actor.tenantId, slug, now()), audit(db, actor.personId, "project.create", projectId, "ok")], () => new Refusal("conflict", [{ field: "slug", code: "unexpected" }]));
  return { changed: true, projectId };
}

export async function invitePerson(db: D1Database, actor: TenantPerson, email: string, build: string): Promise<{ changed: true; personId: string }> {
  const personId = newId();
  await guarded(db, actor, "person.invite", [activeBuild(db, build), db.prepare(`INSERT INTO people (person_id, tenant_id, email_lower, status, created_at) VALUES (?1, ?2, ?3, 'invited', ?4)`).bind(personId, actor.tenantId, email.toLowerCase(), now()), audit(db, actor.personId, "person.invite", personId, "ok")], () => new Refusal("conflict", [{ field: "email", code: "unexpected" }]));
  return { changed: true, personId };
}

interface TargetRow {
  status: string;
  authz_epoch: number;
  admin: number;
}

async function targetOf(db: D1Database, tenantId: string, personId: string): Promise<TargetRow> {
  const row = await db.prepare(`SELECT p.status, p.authz_epoch, EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = p.tenant_id AND a.person_id = p.person_id AND a.revoked_at IS NULL) AS admin FROM people p WHERE p.tenant_id = ?1 AND p.person_id = ?2`).bind(tenantId, personId).first<TargetRow>();
  if (!row) throw new Refusal("unknown");
  return row;
}

/** The target is exactly as it was read: the same status, epoch and admin standing. */
const targetAsRead = (db: D1Database, tenantId: string, personId: string, t: TargetRow) =>
  guard(db, "target", `EXISTS (SELECT 1 FROM people p WHERE p.tenant_id = ?1 AND p.person_id = ?2 AND p.status = ?3 AND p.authz_epoch = ?4 AND EXISTS (SELECT 1 FROM tenant_admins a WHERE a.tenant_id = ?1 AND a.person_id = ?2 AND a.revoked_at IS NULL) = ?5)`, tenantId, personId, t.status, t.authz_epoch, t.admin);

const LIVE_ADMINS = `SELECT COUNT(*) FROM tenant_admins b JOIN people q ON q.person_id = b.person_id WHERE b.tenant_id = ?1 AND b.revoked_at IS NULL AND q.status = 'active'`;

export interface Reduction {
  /** "changed": this request lowered the person's standing. "unchanged": it already was lower; nothing was written. */
  outcome: "changed" | "unchanged";
  changed: boolean;
  epoch: number;
  /** Every fence still outstanding for that person, to deliver now (a repeat resumes an incomplete delivery). */
  fences: Array<{ projectId: string; epoch: number }>;
}

/**
 * A reduction of a person's tenant-level standing (disabling them, or removing them as a tenant admin). Read the
 * target, then, in one transaction: the actor's standing, the target unchanged since that read, the tenant keeping an
 * admin, the change, a raised epoch, a fence for every active project, and the audit. If the target moved meanwhile,
 * read it again and decide again (once more at most). If there is nothing to change, answer `unchanged`.
 *
 * Neither can lock the tenant out: the last tenant admin cannot be removed, and a tenant admin cannot be disabled
 * (remove them as an admin first). Adding a tenant admin is not an application operation at all (S0 4.7: the
 * Cloudflare account owner does it, with a documented directory statement).
 */
async function reduce(db: D1Database, actor: TenantPerson, personId: string, op: "person.disable" | "admin.revoke"): Promise<Reduction> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = await targetOf(db, actor.tenantId, personId);
    const applies = op === "person.disable" ? t.status !== "disabled" : t.admin === 1;
    if (!applies) {
      await unchanged(db, actor, op, personId);
      return { outcome: "unchanged", changed: false, epoch: t.authz_epoch, fences: await outstanding(db, personId) };
    }
    if (op === "person.disable" && t.admin === 1) {
      await audit(db, actor.personId, op, personId, "conflict").run();
      throw new Refusal("conflict");
    }
    const statements = [targetAsRead(db, actor.tenantId, personId, t)];
    if (op === "admin.revoke") statements.push(guard(db, "last-admin", `(${LIVE_ADMINS}) > 1`, actor.tenantId));
    statements.push(
      op === "person.disable"
        ? db.prepare(`UPDATE people SET status = 'disabled', authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2`).bind(actor.tenantId, personId)
        : db.prepare(`UPDATE people SET authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2`).bind(actor.tenantId, personId),
    );
    if (op === "admin.revoke") statements.push(db.prepare(`UPDATE tenant_admins SET revoked_at = ?3 WHERE tenant_id = ?1 AND person_id = ?2 AND revoked_at IS NULL`).bind(actor.tenantId, personId, now()));
    statements.push(
      db
        .prepare(`INSERT INTO fence_outbox (project_id, person_id, epoch) SELECT project_id, ?2, (SELECT authz_epoch FROM people WHERE person_id = ?2) FROM projects WHERE tenant_id = ?1 AND status = 'active' ON CONFLICT (project_id, person_id) DO UPDATE SET epoch = MAX(epoch, excluded.epoch)`)
        .bind(actor.tenantId, personId),
      audit(db, actor.personId, op, personId, "ok"),
    );
    if ((await guarded(db, actor, op, statements)) === "committed") {
      return { outcome: "changed", changed: true, epoch: t.authz_epoch + 1, fences: await outstanding(db, personId) };
    }
  }
  throw new Refusal("conflict");
}

async function outstanding(db: D1Database, personId: string): Promise<Array<{ projectId: string; epoch: number }>> {
  const { results } = await db.prepare(`SELECT project_id, epoch FROM fence_outbox WHERE person_id = ?1`).bind(personId).all<{ project_id: string; epoch: number }>();
  return results.map((r) => ({ projectId: r.project_id, epoch: r.epoch }));
}

export const disablePerson = (db: D1Database, actor: TenantPerson, personId: string) => reduce(db, actor, personId, "person.disable");
export const revokeTenantAdmin = (db: D1Database, actor: TenantPerson, personId: string) => reduce(db, actor, personId, "admin.revoke");

/** Raising standing needs no fence: the new epoch only makes later requests carry it. */
export async function enablePerson(db: D1Database, actor: TenantPerson, personId: string, build: string): Promise<{ outcome: "changed" | "unchanged"; changed: boolean; epoch: number }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = await targetOf(db, actor.tenantId, personId);
    if (t.status !== "disabled") {
      await unchanged(db, actor, "person.enable", personId);
      return { outcome: "unchanged", changed: false, epoch: t.authz_epoch };
    }
    const done = await guarded(db, actor, "person.enable", [
      activeBuild(db, build),
      targetAsRead(db, actor.tenantId, personId, t),
      db.prepare(`UPDATE people SET status = CASE WHEN access_sub IS NULL THEN 'invited' ELSE 'active' END, authz_epoch = authz_epoch + 1 WHERE tenant_id = ?1 AND person_id = ?2`).bind(actor.tenantId, personId),
      audit(db, actor.personId, "person.enable", personId, "ok"),
    ]);
    if (done === "committed") return { outcome: "changed", changed: true, epoch: t.authz_epoch + 1 };
  }
  throw new Refusal("conflict");
}

/**
 * The directory follows the object (N4): the role index and the credential locators, written after the object's
 * change, and only indexes. Each write carries the sequence of the object change it reflects, and is applied only if
 * it is newer than what the index holds. A revocation is a tombstone (`live = 0`), never a deletion. So a write that
 * is late, repeated or out of order never overwrites a newer one. The schema refuses any update that does not move
 * forward (migrations/d1/0003_s1c.sql). An index can delay access, never grant it: the project's object decides.
 */
export async function indexRole(db: D1Database, projectId: string, personId: string, role: string, sequence: number, live: boolean): Promise<void> {
  await db
    .prepare(`INSERT INTO membership_index (project_id, person_id, role, authz_seq, live) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (project_id, person_id, role) DO UPDATE SET authz_seq = excluded.authz_seq, live = excluded.live WHERE excluded.authz_seq > membership_index.authz_seq`)
    .bind(projectId, personId, role, sequence, live ? 1 : 0)
    .run();
}

export async function indexCredential(db: D1Database, tenantId: string, projectId: string, credentialId: string, sequence: number, live: boolean): Promise<void> {
  await db
    .prepare(`INSERT INTO credential_locators (credential_id, tenant_id, project_id, authz_seq, live) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (credential_id) DO UPDATE SET authz_seq = excluded.authz_seq, live = excluded.live WHERE excluded.authz_seq > credential_locators.authz_seq AND credential_locators.tenant_id = excluded.tenant_id AND credential_locators.project_id = excluded.project_id`)
    .bind(credentialId, tenantId, projectId, sequence, live ? 1 : 0)
    .run();
}

/** An agent's credential, as the Worker resolves it to route: where it lives, from the locator, if live there. */
export interface AgentPrincipal {
  kind: "agent";
  tenantId: string;
  projectId: string;
  credentialId: string;
  /** The SHA-256 of the presented secret. The secret itself never leaves the Worker. */
  secretSha256: string;
  readAt: number;
  toolchain: ToolchainObservation;
}

/**
 * The routing read for an agent's request, in one batch: the toolchain state, and the credential's locator if it is
 * live and its project and tenant are active. The toolchain is checked first, so an unavailable authority answers the
 * same whatever the credential. A missing, revoked-in-the-index or unroutable credential is null: the caller answers
 * `unauthenticated`, exactly as for a wrong secret.
 */
export async function agentRoute(db: D1Database, credentialId: string, limits: PrincipalLimits): Promise<{ readAt: number; toolchain: ToolchainObservation; locator: { tenantId: string; projectId: string } | null }> {
  const readAt = Date.now();
  const [toolchain, locator] = await db.batch([
    db.prepare(TOOLCHAIN),
    db
      .prepare(`SELECT l.tenant_id, l.project_id FROM credential_locators l JOIN projects j ON j.project_id = l.project_id AND j.tenant_id = l.tenant_id AND j.status = 'active' JOIN tenants t ON t.tenant_id = l.tenant_id AND t.status = 'active' WHERE l.credential_id = ?1 AND l.live = 1`)
      .bind(credentialId),
  ]);
  const observed = toolchainOf(toolchain!.results, limits);
  const row = (locator!.results as Array<{ tenant_id: string; project_id: string }>)[0];
  return { readAt, toolchain: observed, locator: row ? { tenantId: row.tenant_id, projectId: row.project_id } : null };
}
