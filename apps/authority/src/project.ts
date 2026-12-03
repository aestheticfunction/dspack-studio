/**
 * One project's authority (S1b): a SQLite-backed Durable Object, the authoritative store for the project's roles,
 * definitions, validations, approvals, withdrawals and audit (O2). The Worker reaches it only through
 * internal.ts, with a principal built from the directory.
 *
 * Every operation has three phases (S0 6.1). Prepare: read, parse, run the engine, with awaits; nothing that
 * authorizes is written. Commit: one synchronous transaction (store.ts) that re-checks the principal's standing
 * (its age, its fence, its role here), re-checks what was prepared, applies one change, raises the sequence (and
 * the generation, for withdrawals and restorations), and writes the audit row. Respond. A refused operation writes
 * its audit row in its own commit, and the change is never applied.
 *
 * What is stored about a request is closed: server-generated ids, names the stored definition declares, codes from
 * closed sets, numbers. The engine's reason text is never stored or returned (engine.ts scenarioEvidence).
 */
import { lastWithdrawalGeneration, safetyIssues, withdrawalFor, type AuthorityRecord } from "@dspack-studio/composer-core/authority";
import { PIN_FIELDS, requiredSidecarVersion, type CompositionDefinition, type Pins } from "@dspack-studio/composer-core/compositions";
import { sameDigest } from "./credential";
import { indexCredential, indexRole, newId, type AgentPrincipal, type Fence } from "./directory";
import { HASH_ALG, parseCandidate, SIDECAR_VERSIONS, storedDefinition, type Engine } from "./engine";
import { AGENT_OPS, BARRIER_OPS, OPS, principalLimits, projectName, type InternalRequest, type Op, type ProjectEnv } from "./internal";
import { errorClass, log } from "./log";
import { MIGRATIONS, SCHEMA_VERSION } from "./project-schema";
import { HTTP_STATUS, Refusal, refusalBody, type FieldCode } from "./refusals";
import { COMPOSITION_ID, CREDENTIAL_LIMITS, OPAQUE_ID, PROTOCOLS, ROLES, SCOPES, check, read, type Protocol, type Role, type Scope } from "./schema";
import { Store, type Tx } from "./store";
import { COMMITMENT_KEY, Execution, RECOVERY, recoveryFloor, type Core } from "./execution";
import { Discovery } from "./agent/discovery";
import { TOOL_NAMES } from "./tasks";

type Json = Record<string, any>;
type Reader = Pick<Store, "one" | "all"> | Tx;
type Principal = Extract<InternalRequest["principal"], { kind: "person" }>;
type AuditAt = { def?: DefinitionRow; protocol?: Protocol; subject?: string; role?: Role };

interface DefinitionRow {
  composition: string;
  version: number;
  definition_sha256: string;
  definition_json: string;
  origin: string;
  submitted_seq: number;
  hash_alg: string;
}
interface ValidationRow {
  validation_id: string;
  composition: string;
  version: number;
  definition_sha256: string;
  message_version: string;
  pins_json: string;
  ok: number;
  run_generation: number;
  toolchain_epoch: number | null;
}
interface ApprovalRow {
  toolchain_epoch: number | null;
  approval_id: string;
  message_version: string;
  pins_json: string;
  generation: number;
  kind: string;
  validation_id: string;
  seq: number;
}
interface PublicationRow {
  publication_id: string;
  composition: string;
  version: number;
  definition_sha256: string;
  message_version: string;
  approval_id: string;
  approval_generation: number;
  audience_id: string;
  toolchain_epoch: number;
  seq: number;
  revoked_seq: number | null;
  revoke_reason: string | null;
}
interface CredentialRow {
  credential_id: string;
  label: string;
  audience_id: string;
  scopes_json: string;
  created_seq: number;
  expires_at_ms: number;
  revoked_seq: number | null;
}
interface SecretRow {
  slot: number;
  secret_sha256: string;
  not_after_ms: number | null;
  created_seq: number;
}
interface WithdrawalRow {
  withdrawal_id: string;
  composition: string;
  version: number;
  definition_sha256: string;
  generation: number;
  reason_code: string;
  seq: number;
  restored_generation: number | null;
}

/** The pins as stored: every field, in the one fixed order. */
export const pinsJson = (p: Pins) => JSON.stringify(Object.fromEntries(PIN_FIELDS.map((k) => [k, p[k]])));

/**
 * Who may do what here (S0 4.7, O9): one person may hold several roles; each operation names the ones it needs. A
 * tenant admin may also stop things (withdraw, revoke a publication, revoke a credential) without a project role:
 * stopping is never blocked by state. `null`: not a person's operation (a fence; an agent's request, ID-7).
 */
const NEEDS: Record<(typeof OPS)[number], { roles: Role[]; admin?: true } | null> = {
  "grant-role": { roles: [], admin: true },
  "revoke-role": { roles: [], admin: true },
  submit: { roles: ["author"] },
  "submit-packaged": { roles: ["author"] },
  validate: { roles: ["author", "approver"] },
  approve: { roles: ["approver"] },
  withdraw: { roles: ["approver"], admin: true },
  restore: { roles: ["approver"] },
  definitions: { roles: [...ROLES] },
  authority: { roles: [...ROLES] },
  audit: { roles: [...ROLES] },
  fence: null,
  "audience-create": { roles: ["publisher"] },
  publish: { roles: ["publisher"] },
  unpublish: { roles: ["publisher"], admin: true },
  publications: { roles: [...ROLES] },
  "credential-issue": { roles: ["publisher"] },
  "credential-rotate": { roles: ["publisher"] },
  "credential-revoke": { roles: ["publisher"], admin: true },
  credentials: { roles: ["publisher"], admin: true },
  "agent-whoami": null,
  // S2b: an agent's operations check their scope instead; a person reads and settles commitments as an approver.
  "agent-versions": null,
  "agent-catalog": null,
  "session-open": null,
  "session-end": null,
  "surface-issue": null,
  "tool-call": null,
  "action-submit": null,
  "commitment-read": null,
  "completeness-read": null,
  // S3: discovery and the MCP endpoint check the discover scope instead (and the session scope, for completeness).
  "discovery-compositions": null,
  "discovery-reference": null,
  "discovery-tasks": null,
  "discovery-task": null,
  "mcp-standing": null,
  "mcp-completeness": null,
  commitments: { roles: ["approver"] },
  "commitment-settle": { roles: ["approver"] },
};

/** Audit operation names: closed. */
const AUDIT_OP: Record<(typeof OPS)[number], string> = {
  "grant-role": "role.grant",
  "revoke-role": "role.revoke",
  submit: "definition.submit",
  "submit-packaged": "definition.submit-packaged",
  validate: "definition.validate",
  approve: "definition.approve",
  withdraw: "definition.withdraw",
  restore: "definition.restore",
  definitions: "read.definitions",
  authority: "read.authority",
  audit: "read.audit",
  fence: "fence",
  "audience-create": "audience.create",
  publish: "publication.create",
  unpublish: "publication.revoke",
  publications: "read.publications",
  "credential-issue": "credential.issue",
  "credential-rotate": "credential.rotate",
  "credential-revoke": "credential.revoke",
  credentials: "read.credentials",
  "agent-whoami": "agent.whoami",
  "agent-versions": "agent.versions",
  "agent-catalog": "agent.catalog",
  "session-open": "session.open",
  "session-end": "session.end",
  "surface-issue": "surface.issue",
  "tool-call": "tool.call",
  "action-submit": "action.submit",
  "commitment-read": "commitment.read",
  "completeness-read": "completeness.read",
  "discovery-compositions": "discovery.compositions",
  "discovery-reference": "discovery.reference",
  "discovery-tasks": "discovery.tasks",
  "discovery-task": "discovery.task",
  "mcp-standing": "mcp.standing",
  "mcp-completeness": "completeness.read",
  commitments: "read.commitments",
  "commitment-settle": "commitment.settle",
};

/**
 * How long the index outbox keeps trying a directory write (N4): a bounded number of attempts, each later than the
 * last (1 s, 4 s, 16 s, ... at most an hour apart; about 83 minutes in all), then recorded as exhausted.
 */
export const INDEX_RETRY = { attempts: 8, baseMs: 1_000, factor: 4, maxMs: 3_600_000 } as const;
export const backoffMs = (attempts: number) => Math.min(INDEX_RETRY.baseMs * INDEX_RETRY.factor ** Math.max(0, attempts - 1), INDEX_RETRY.maxMs);

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const nat = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** The internal request, exactly. Anything else is refused: only the Worker makes this call. */
function internalRequest(raw: unknown): InternalRequest {
  const bad = () => new Refusal("forbidden");
  if (!isObject(raw)) throw bad();
  const { principal: p, op, params, target, issued } = raw;
  if (!isObject(p) || !(OPS as readonly unknown[]).includes(op)) throw bad();
  const tc = p.toolchain;
  if (!isObject(tc) || Object.keys(tc).sort().join() !== "build,epoch,lifetimeMs,toleranceMs,transition" || !nat(tc.epoch) || typeof tc.build !== "string" || !/^([0-9a-f]{64})?$/.test(tc.build) || typeof tc.transition !== "boolean" || !nat(tc.lifetimeMs) || !nat(tc.toleranceMs)) throw bad();
  // ID-7: an agent's principal reaches only the agent operations, and a person's never does.
  const agentOp = AGENT_OPS.includes(op as Op);
  if (p.kind === "person") {
    if (agentOp || Object.keys(p).sort().join() !== "epoch,fences,kind,personId,projectId,readAt,tenantAdmin,tenantId,toolchain") throw bad();
    if (![p.tenantId, p.projectId, p.personId].every((x) => typeof x === "string" && OPAQUE_ID.test(x))) throw bad();
    if (!nat(p.epoch) || typeof p.tenantAdmin !== "boolean" || !nat(p.readAt) || !Array.isArray(p.fences) || p.fences.length > 1000) throw bad();
    for (const f of p.fences as unknown[]) if (!isObject(f) || typeof f.personId !== "string" || !OPAQUE_ID.test(f.personId) || !nat(f.epoch)) throw bad();
  } else if (p.kind === "agent") {
    if (!agentOp || Object.keys(p).sort().join() !== "credentialId,kind,projectId,readAt,secretSha256,tenantId,toolchain") throw bad();
    if (![p.tenantId, p.projectId, p.credentialId].every((x) => typeof x === "string" && OPAQUE_ID.test(x))) throw bad();
    if (typeof p.secretSha256 !== "string" || !/^[0-9a-f]{64}$/.test(p.secretSha256) || !nat(p.readAt)) throw bad();
  } else {
    throw bad();
  }
  if (!isObject(params)) throw bad();
  if (params.composition !== undefined && (typeof params.composition !== "string" || !COMPOSITION_ID.test(params.composition))) throw bad();
  if (params.version !== undefined && (!Number.isSafeInteger(params.version) || params.version < 1)) throw bad();
  for (const k of ["person", "publication", "credential", "session"] as const) if (params[k] !== undefined && (typeof params[k] !== "string" || !OPAQUE_ID.test(params[k]))) throw bad();
  if (params.tool !== undefined && !TOOL_NAMES.includes(params.tool)) throw bad();
  if (params.key !== undefined && (typeof params.key !== "string" || !COMMITMENT_KEY.test(params.key))) throw bad();
  if (params.protocol !== undefined && !(PROTOCOLS as readonly unknown[]).includes(params.protocol)) throw bad();
  if (params.status !== undefined && !["pending", "succeeded", "failed", "unknown"].includes(params.status)) throw bad();
  if (params.role !== undefined && !(ROLES as readonly unknown[]).includes(params.role)) throw bad();
  if (params.after !== undefined && !nat(params.after)) throw bad();
  if (target !== undefined && (!isObject(target) || typeof target.personId !== "string" || !OPAQUE_ID.test(target.personId) || !nat(target.epoch) || typeof target.status !== "string")) throw bad();
  // Issuance and rotation carry the Worker's new secret, as its hash only; nothing else does.
  const needsSecret = op === "credential-issue" || op === "credential-rotate";
  if (needsSecret !== (issued !== undefined)) throw bad();
  if (issued !== undefined && (!isObject(issued) || Object.keys(issued).sort().join() !== "credentialId,secretSha256" || typeof issued.credentialId !== "string" || !OPAQUE_ID.test(issued.credentialId) || typeof issued.secretSha256 !== "string" || !/^[0-9a-f]{64}$/.test(issued.secretSha256))) throw bad();
  return raw as unknown as InternalRequest;
}

/**
 * What the object needs from its runtime: its own id and storage, and the bindings. The Durable Object wrapper
 * (project-object.ts) passes the real ones; a test can pass the same shapes over another SQLite.
 */
export interface ObjectContext {
  id: { equals(other: unknown): boolean };
  storage: Pick<DurableObjectStorage, "sql" | "transactionSync" | "setAlarm">;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
}

export function projectCore(engine: () => Engine) {
  return class ProjectCore {
    private readonly store: Store;
    private unavailable = false;
    private readonly exec: Execution;
    private readonly discovery: Discovery;

    constructor(
      private readonly ctx: ObjectContext,
      private readonly env: ProjectEnv,
    ) {
      this.store = new Store(ctx.storage.sql, ctx.storage as DurableObjectStorage);
      const self = this;
      const core: Core = {
        store: this.store,
        get engine() {
          return engine();
        },
        env,
        bound: () => self.bound(),
        seenEpoch: (r) => this.seenEpoch(r),
        nextSequence: (tx) => this.nextSequence(tx),
        counters: (r) => this.counters(r),
        observeToolchain: (a) => this.observeToolchain(a),
        authenticate: (r, a) => this.authenticate(r, a),
        definitionRow: (r, c, v) => this.definitionRow(r, c, v),
        record: (r) => this.record(r),
        standing: (r, row, protocol, pins) => this.standing(r, row as DefinitionRow, protocol, pins),
        publicationState: (r, pub, pins) => this.publicationState(r, pub, pins),
        setAlarm: (at) => this.ctx.storage.setAlarm(at),
        auditPerson: (tx, personId, op, subject, outcome) => this.audit(tx, { personId } as Principal, op, { subject }, outcome),
      };
      this.exec = new Execution(core);
      this.discovery = new Discovery(core, this.exec);
      // Every wake of the object re-arms the alarm from both queues (decision 184).
      ctx.blockConcurrencyWhile(async () => {
        this.migrate();
        if (!this.unavailable) await this.exec.rearm();
      });
    }

    /** The tenant and project this object is bound to, once bound (ID-5). */
    private bound(): { tenantId: string; projectId: string } | null {
      const rows = this.store.all<{ key: string; value: string }>(`SELECT key, value FROM meta WHERE key IN ('tenant_id', 'project_id')`);
      const tenantId = rows.find((b) => b.key === "tenant_id")?.value;
      const projectId = rows.find((b) => b.key === "project_id")?.value;
      return tenantId && projectId ? { tenantId, projectId } : null;
    }

    /** Forward-only migrations, before any request. An unknown or unreadable schema version refuses everything. */
    private migrate(): void {
      try {
        const hasMeta = this.store.one<{ n: number }>(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'meta'`)!.n === 1;
        const stored = hasMeta ? this.store.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'schema_version'`)?.value : "0";
        const version = typeof stored === "string" && /^\d{1,6}$/.test(stored) ? Number(stored) : NaN;
        if (!Number.isInteger(version) || version > SCHEMA_VERSION || (hasMeta && version === 0)) {
          this.unavailable = true;
          log("error", { errorClass: "SchemaVersion" });
          return;
        }
        for (let v = version; v < SCHEMA_VERSION; v++) {
          this.store.migrate([...MIGRATIONS[v]!, `INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '${v + 1}')`]);
        }
      } catch (error) {
        this.unavailable = true;
        log("error", { errorClass: errorClass(error) });
      }
    }

    async fetch(request: Request): Promise<Response> {
      let fenced = false;
      let req: InternalRequest | undefined;
      try {
        if (this.unavailable) throw new Refusal("authority-unavailable");
        req = internalRequest(await request.json());
        this.checkIdentity(req.principal);
        fenced = req.principal.kind === "person" ? this.recordFences(req.principal.fences) : false;
        const result = await this.handle(req);
        // B3: the request's change is committed; a failure while draining the directory queue is that queue's, and
        // neither turns a committed result into a refusal nor skips the re-arm.
        try {
          await this.drainOutbox();
        } catch (error) {
          log("error", { op: "directory.index", errorClass: errorClass(error) });
        }
        await this.exec.rearm();
        return Response.json({ ok: true, result, authority: this.counters(this.store), fenced });
      } catch (error) {
        if (error instanceof Refusal) {
          log("refused", { op: req ? AUDIT_OP[req.op] : undefined, code: error.code, projectId: req?.principal.projectId, personId: req?.principal.kind === "person" ? req.principal.personId : undefined });
          return Response.json({ ok: false, refusal: refusalBody(error), fenced }, { status: HTTP_STATUS[error.code] });
        }
        log("error", { op: req?.op, errorClass: errorClass(error) });
        return Response.json({ ok: false, refusal: { code: "authority-unavailable" }, fenced }, { status: 503 });
      }
    }

    /** Consecutive alarm runs in which something failed (B3); a clean run resets it. In memory: a new instance starts at 0. */
    private failedRuns = 0;

    /**
     * One alarm serves both queues: the directory index (N4) and execution (S2b). Which goes first alternates between
     * runs, so that neither starves the other; each handles a bounded number of due rows; the alarm is set again for
     * whatever remains (decision 184).
     *
     * B3 of the S2b review: each queue's failure is its own (the queues after it still run), each row's failure is its
     * own (see Execution.rowFailed), and the alarm is set again on every exit. After a run in which anything failed the
     * next run is at least a recovery floor away, doubling with consecutive failed runs (RECOVERY), so that a failure
     * that cannot even be recorded never becomes an immediate rescheduling loop. If setting the alarm from the queues
     * fails, a plain alarm at the floor is set; if that fails too, the handler throws and the platform retries it.
     * The one exit with no alarm is an object whose schema is unavailable: it refuses everything and processes nothing.
     */
    async alarm(): Promise<void> {
      if (this.unavailable) return;
      let failed = 0;
      const step = async (op: string, run: () => unknown) => {
        try {
          await run();
        } catch (error) {
          failed++;
          log("error", { op, errorClass: errorClass(error) });
        }
      };
      try {
        let turn = 0;
        await step("alarm.turn", () => {
          turn = Number(this.store.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'alarm_turn'`)?.value ?? "0");
          this.store.commit((tx) => tx.run(`UPDATE meta SET value = ? WHERE key = 'alarm_turn'`, String((turn + 1) % 2)));
        });
        const directory = () => step("directory.index", () => this.drainOutbox());
        // Within the execution queue, a person's authorized settlement intent is completed before dispatch, so that a
        // recovered intent is not overtaken by the dispatch it was authorized to settle.
        const execution = async () => {
          await step("commitment.settle", () => this.exec.drainSettlements());
          await step("execution.dispatch", () => this.exec.drainExecution());
        };
        if (turn % 2 === 0) {
          await directory();
          await execution();
        } else {
          await execution();
          await directory();
        }
      } finally {
        failed += this.exec.takeFailures();
        this.failedRuns = failed > 0 ? this.failedRuns + 1 : 0;
        const floor = recoveryFloor(this.failedRuns);
        try {
          await this.exec.rearm(floor);
        } catch (error) {
          log("error", { op: "alarm.rearm", errorClass: errorClass(error) });
          await this.ctx.storage.setAlarm(Date.now() + Math.max(floor, RECOVERY.baseMs));
        }
      }
    }

    // ---- Identity, fences, standing -------------------------------------------------------------------------

    /** ID-5: this object answers only for the project it was created for, and binds to it on first use. */
    private checkIdentity(p: { tenantId: string; projectId: string }): void {
      if (!this.ctx.id.equals(this.env.PROJECTS.idFromName(projectName(p.tenantId, p.projectId)))) throw new Refusal("forbidden");
      let bound = this.store.all<{ key: string; value: string }>(`SELECT key, value FROM meta WHERE key IN ('tenant_id', 'project_id')`);
      if (bound.length === 0) {
        this.store.commit((tx) => {
          tx.run(`INSERT OR IGNORE INTO meta (key, value) VALUES ('tenant_id', ?), ('project_id', ?)`, p.tenantId, p.projectId);
        });
        bound = this.store.all(`SELECT key, value FROM meta WHERE key IN ('tenant_id', 'project_id')`);
      }
      const value = (k: string) => bound.find((b) => b.key === k)?.value;
      if (value("tenant_id") !== p.tenantId || value("project_id") !== p.projectId) throw new Refusal("forbidden");
    }

    /** Fences carried from the directory's outbox, recorded before anything is decided. Only ever raises one. */
    private recordFences(fences: Fence[]): boolean {
      if (fences.length === 0) return false;
      this.store.commit((tx) => {
        for (const f of fences) {
          const current = tx.one<{ epoch: number }>(`SELECT epoch FROM principal_fences WHERE person_id = ?`, f.personId);
          if (current && current.epoch >= f.epoch) continue;
          const seq = this.nextSequence(tx);
          if (current) tx.run(`UPDATE principal_fences SET epoch = ?, seq = ? WHERE person_id = ?`, f.epoch, seq, f.personId);
          else tx.run(`INSERT INTO principal_fences (person_id, epoch, seq) VALUES (?, ?, ?)`, f.personId, f.epoch, seq);
          this.audit(tx, null, "fence", { subject: f.personId }, "ok");
        }
      });
      return true;
    }

    /** The highest toolchain epoch this object has seen (0: none yet). It only rises. */
    private seenEpoch(r: Reader): number {
      const v = r.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'toolchain_epoch'`)?.value;
      return v !== undefined && /^\d{1,15}$/.test(v) ? Number(v) : Number.NaN;
    }

    /**
     * The toolchain epoch the request observed in the directory (B1). This object serves only its own build, only the
     * directory's active epoch for it, and never an epoch older than one it has already seen; it records a newer one,
     * in its own transaction, before deciding anything. The directory is the authority for which epoch is current:
     * an object that slept through transitions learns the current epoch from the first request after them.
     */
    private observeToolchain(p: Principal | AgentPrincipal): void {
      const seen = this.seenEpoch(this.store);
      if (p.toolchain.build !== this.engine.build || !Number.isSafeInteger(seen) || p.toolchain.epoch < seen || p.toolchain.epoch < 1) throw new Refusal("authority-unavailable");
      if (p.toolchain.epoch === seen) return;
      this.store.commit((tx) => {
        if (this.seenEpoch(tx) >= p.toolchain.epoch) return;
        tx.run(`UPDATE meta SET value = ? WHERE key = 'toolchain_epoch'`, String(p.toolchain.epoch));
        this.audit(tx, null, "toolchain.observe", {}, "ok");
        // AUTH-11: a publication made under an earlier epoch stopped standing with its approval when the epoch changed.
        // It is also ended here, explicitly and durably, before anything is decided under the new epoch.
        this.endPublications(tx, null, `toolchain_epoch < ?`, [p.toolchain.epoch], "toolchain");
      });
    }

    /** End every live publication matching `where`, each with its own sequence and audit row. Never revives one. */
    private endPublications(tx: Tx, p: Principal | null, where: string, params: Array<string | number>, reason: "revoked" | "withdrawn" | "toolchain"): number {
      const live = tx.all<{ publication_id: string }>(`SELECT publication_id FROM publications WHERE revoked_seq IS NULL AND ${where} ORDER BY seq`, ...params);
      for (const { publication_id } of live) {
        const seq = this.nextSequence(tx);
        tx.run(`UPDATE publications SET revoked_seq = ?, revoked_by = ?, revoke_reason = ? WHERE publication_id = ?`, seq, p?.personId ?? null, reason, publication_id);
        this.audit(tx, p, "publication.revoke", { subject: publication_id }, reason === "revoked" ? "ok" : reason);
      }
      return live.length;
    }

    /**
     * The principal's standing here, checked in the commit that applies its change (ID-4) and before anything is
     * prepared. In order: the principal's stamp is neither older than its lifetime nor further in the future than the
     * tolerance (B2); it observed this build at the epoch this object holds, and no transition barrier stops this
     * operation (B1); it is not behind this object's fence for that person; and it holds a role the operation needs
     * here, or is a tenant admin where the operation allows one.
     */
    private authorize(r: Reader, p: Principal, op: Op): void {
      const need = NEEDS[op];
      if (!need) return;
      this.fresh(r, p);
      if (p.toolchain.transition && BARRIER_OPS.includes(op)) throw new Refusal("authority-unavailable");
      const fence = r.one<{ epoch: number }>(`SELECT epoch FROM principal_fences WHERE person_id = ?`, p.personId);
      if (fence && p.epoch < fence.epoch) throw new Refusal("forbidden");
      if (need.admin && p.tenantAdmin) return;
      if (need.roles.length === 0) throw new Refusal("forbidden");
      const held = r.one<{ n: number }>(`SELECT COUNT(*) AS n FROM members WHERE person_id = ? AND revoked_seq IS NULL AND role IN (${need.roles.map(() => "?").join(", ")})`, p.personId, ...need.roles)!;
      if (held.n === 0) throw new Refusal("forbidden");
    }

    /**
     * The checks every principal, a person's or an agent's, passes in the commit that uses it. Its stamp is neither
     * older than its lifetime nor further in the future than the tolerance (B2). This object's configured limits are
     * within the active epoch's recorded bounds, which the transition's drain was computed from (S1c). And it observed
     * this build at the epoch this object holds (B1).
     */
    private fresh(r: Reader, p: Principal | AgentPrincipal): void {
      const limits = principalLimits(this.env);
      if (!limits || limits.lifetimeMs > p.toolchain.lifetimeMs || limits.futureToleranceMs > p.toolchain.toleranceMs) throw new Refusal("authority-unavailable");
      const now = Date.now();
      if (now - p.readAt > limits.lifetimeMs || p.readAt - now > limits.futureToleranceMs) throw new Refusal("authority-unavailable");
      if (p.toolchain.build !== this.engine.build || p.toolchain.epoch !== this.seenEpoch(r)) throw new Refusal("authority-unavailable");
    }

    // ---- Counters and audit ---------------------------------------------------------------------------------

    private counters(r: Reader): { generation: number; sequence: number } {
      const rows = r.all<{ key: string; value: string }>(`SELECT key, value FROM meta WHERE key IN ('generation', 'sequence')`);
      const get = (k: string) => Number(rows.find((x) => x.key === k)!.value);
      return { generation: get("generation"), sequence: get("sequence") };
    }

    private nextSequence(tx: Tx): number {
      const seq = this.counters(tx).sequence + 1;
      tx.run(`UPDATE meta SET value = ? WHERE key = 'sequence'`, String(seq));
      return seq;
    }

    private nextGeneration(tx: Tx): number {
      const generation = this.counters(tx).generation + 1;
      tx.run(`UPDATE meta SET value = ? WHERE key = 'generation'`, String(generation));
      return generation;
    }

    /** One audit row. Only server ids, the stored definition's own reference, and closed codes. */
    private audit(tx: Tx, p: Principal | null, op: string, at: AuditAt, outcome: string): void {
      tx.run(
        `INSERT INTO audit (at, actor_kind, actor_id, op, subject_id, role, composition, version, definition_sha256, message_version, outcome_code, generation, toolchain_epoch) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        new Date().toISOString(),
        p ? "person" : "directory",
        p?.personId ?? null,
        op,
        at.subject ?? null,
        at.role ?? null,
        at.def?.composition ?? null,
        at.def?.version ?? null,
        at.def?.definition_sha256 ?? null,
        at.protocol ?? null,
        outcome,
        this.counters(tx).generation,
        this.seenEpoch(tx),
      );
    }

    /** Refuse in the prepare phase: the audit row in its own commit, then the refusal. */
    private refuse(p: Principal, op: (typeof OPS)[number], at: AuditAt, refusal: Refusal): never {
      this.store.commit((tx) => this.audit(tx, p, AUDIT_OP[op], at, refusal.code));
      throw refusal;
    }

    /**
     * The commit: standing and `check` (which only reads, and may refuse), then `apply` (which writes) and the
     * audit, all in one synchronous transaction. A refusal commits only its audit row.
     */
    private decide<T>(p: Principal, op: (typeof OPS)[number], at: (tx: Tx) => AuditAt, check: (tx: Tx) => void, apply: (tx: Tx) => T & { changed: boolean }): T {
      const outcome = this.store.commit((tx) => {
        const where = at(tx);
        try {
          this.authorize(tx, p, op);
          check(tx);
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          this.audit(tx, p, AUDIT_OP[op], where, error.code);
          return { refusal: error };
        }
        const result = apply(tx);
        this.audit(tx, p, AUDIT_OP[op], where, result.changed ? "ok" : "unchanged");
        return { result };
      });
      if ("refusal" in outcome) throw outcome.refusal;
      if (outcome.result.changed) log("changed", { op: AUDIT_OP[op], projectId: p.projectId, personId: p.personId, ...this.counters(this.store) });
      return outcome.result;
    }

    // ---- Operations -----------------------------------------------------------------------------------------

    private async handle(req: InternalRequest): Promise<unknown> {
      const { principal, op } = req;
      if (op === "fence") return { recorded: true };
      if (principal.kind === "agent") return this.agent(req, principal);
      const p = principal;
      // Before anything is read or prepared: a principal without standing learns nothing, not even what exists.
      try {
        this.observeToolchain(p);
        this.authorize(this.store, p, op);
      } catch (error) {
        if (error instanceof Refusal) this.refuse(p, op, req.target ? { subject: req.target.personId } : {}, error);
        throw error;
      }
      switch (op) {
        case "definitions":
          return this.definitions();
        case "authority":
          return this.authorityState();
        case "audit":
          return this.auditAfter(req.params.after ?? 0);
        case "grant-role":
          return this.grantRole(req);
        case "revoke-role":
          return this.revokeRole(req);
        case "submit":
          return this.submit(req);
        case "submit-packaged":
          return this.submitPackaged(req);
        case "validate":
          return this.validate(req);
        case "approve":
          return this.approve(req);
        case "withdraw":
          return this.withdraw(req);
        case "restore":
          return this.restore(req);
        case "audience-create":
          return this.createAudience(req);
        case "publish":
          return this.publish(req);
        case "unpublish":
          return this.unpublish(req);
        case "publications":
          return this.publications();
        case "credential-issue":
          return this.issueCredential(req);
        case "credential-rotate":
          return this.rotateCredential(req);
        case "credential-revoke":
          return this.revokeCredential(req);
        case "credentials":
          return this.credentials();
        case "commitments":
          return this.exec.commitments(req.params.status);
        case "commitment-settle":
          return this.settle(req);
      }
      throw new Refusal("invalid-request");
    }

    /** An agent's operation (S2b): each authenticates, checks its scope and its session in the commit that uses them. */
    private async agent(req: InternalRequest, a: AgentPrincipal): Promise<unknown> {
      const { params } = req;
      switch (req.op) {
        case "agent-whoami":
          return this.agentWhoami(a);
        case "agent-versions":
          return this.exec.versions(a);
        case "agent-catalog":
          if (!params.protocol) throw new Refusal("unknown");
          return this.exec.catalog(a, params.protocol);
        case "session-open":
          return this.exec.openSession(a, req.body);
        case "session-end":
          return this.exec.endSession(a, params.session);
        case "surface-issue":
          return this.exec.issueSurface(a, params.session, req.body);
        case "tool-call":
          return this.exec.callTool(a, params.session, params.tool, req.body);
        case "action-submit":
          return this.exec.submitAction(a, params.session, req.body);
        case "commitment-read":
          return this.exec.readCommitment(a, params.session, params.key);
        case "completeness-read":
          return this.exec.completeness(a, params.session);
        // S3: discovery, and the MCP endpoint's standing and completeness (the same operations, the same gates)
        case "discovery-compositions":
          return this.discovery.compositions(a, params.protocol);
        case "discovery-reference":
          return this.discovery.checkReference(a, req.body);
        case "discovery-tasks":
          return this.discovery.tasks(a);
        case "discovery-task":
          return this.discovery.checkTask(a, params.task, req.body);
        case "mcp-standing":
          return this.discovery.standing(a);
        case "mcp-completeness":
          return this.exec.completeness(a, params.session, "mcp");
      }
      throw new Refusal("invalid-request");
    }

    /**
     * A person's settlement of an unknown or pending commitment (S2b, decision 179; B1 of the S2b review). The request is
     * read strictly first: only `succeeded` or `failed`, restating `pending` or `unknown`. Then one commit, the ordering
     * point, re-checks the person's standing (an approver), finds the commitment, checks the status they saw and that no
     * other settlement is open, and records a durable settlement intent with its actor. Only an authorized intent touches
     * the adapter: a fence for `failed`, a read of the key's status for `succeeded`. The outcome is then applied only with
     * the adapter's evidence. Everything refused before the intent leaves the adapter and the commitment unchanged.
     */
    private async settle(req: InternalRequest) {
      const p = req.principal as Principal;
      const key = req.params.key;
      const STATUSES = ["pending", "unknown", "succeeded", "failed"];
      const b = this.body<{ status: string; expectedStatus: "pending" | "unknown" | "succeeded" | "failed" }>(req, { status: (v) => (typeof v !== "string" ? "type" : null), expectedStatus: (v) => (typeof v !== "string" ? "type" : STATUSES.includes(v) ? null : "range") });
      if (!key) this.refuse(p, req.op, {}, new Refusal("unknown-key"));
      // Only a final outcome can be requested; anything else is refused before any commit or adapter call.
      if (b.status !== "succeeded" && b.status !== "failed") this.refuse(p, req.op, { subject: key }, new Refusal("invalid-outcome"));
      const requested = b.status as "succeeded" | "failed";
      const intent = this.decide<{ settlementId: string; key: string; requested: string; sequence: number }>(
        p,
        req.op,
        () => ({ subject: key }),
        (tx) => {
          this.exec.settlementCheck(tx, key!, b.expectedStatus);
        },
        (tx) => ({ changed: true, ...this.exec.settlementAuthorize(tx, p.personId, key!, requested, b.expectedStatus as "pending" | "unknown") }),
      );
      // The intent is durable; the alarm completes it if this request ends before it does.
      await this.exec.rearm();
      return { accepted: true, ...(await this.exec.settlementComplete(intent.settlementId)) };
    }

    /** Parse a body, refusing (audited) with the server's own field names only. */
    private body<T>(req: InternalRequest, required: Parameters<typeof read>[1], optional?: Parameters<typeof read>[2], def?: DefinitionRow): T {
      try {
        return read<T>(req.body, required, optional);
      } catch (error) {
        if (error instanceof Refusal) this.refuse(req.principal as Principal, req.op, { def }, error);
        throw error;
      }
    }

    private definitionRow(r: Reader, composition: string, version: number): DefinitionRow | undefined {
      return r.one<DefinitionRow>(`SELECT composition, version, definition_sha256, definition_json, origin, submitted_seq, hash_alg FROM definitions WHERE composition = ? AND version = ?`, composition, version);
    }

    /** The stored definition the path selects, its hash recomputed from its stored text (AUTH-3), and the client's restated hash. */
    private async target(req: InternalRequest, restated: string): Promise<{ row: DefinitionRow; definition: CompositionDefinition }> {
      const { composition, version } = req.params;
      const row = composition && version ? this.definitionRow(this.store, composition, version) : undefined;
      const p = req.principal as Principal;
      if (!row) this.refuse(p, req.op, {}, new Refusal("unknown"));
      const stored = await storedDefinition(row.definition_json);
      if (stored.sha256 !== row.definition_sha256) {
        log("error", { op: AUDIT_OP[req.op], errorClass: "StoredHashMismatch", projectId: p.projectId });
        this.refuse(p, req.op, { def: row }, new Refusal("authority-unavailable"));
      }
      if (restated !== row.definition_sha256) this.refuse(p, req.op, { def: row }, new Refusal("altered", [{ field: "definitionSha256", code: "mismatch" }]));
      return { row, definition: stored.definition };
    }

    private record(r: Reader): AuthorityRecord {
      const withdrawals = r.all<WithdrawalRow>(`SELECT withdrawal_id, composition, version, definition_sha256, generation, reason_code, seq, restored_generation FROM withdrawals`);
      return {
        version: 2,
        generation: this.counters(r).generation,
        withdrawn: withdrawals.filter((w) => w.restored_generation === null).map((w) => ({ composition: w.composition, version: w.version, compositionSha256: w.definition_sha256, origin: "device" as const, generation: w.generation, withdrawnAt: "" })),
        history: withdrawals.filter((w) => w.restored_generation !== null).map((w) => ({ composition: w.composition, version: w.version, compositionSha256: w.definition_sha256, withdrawnGeneration: w.generation, restoredGeneration: w.restored_generation! })),
      };
    }

    /**
     * Whether a person's approval of this exact definition stands in one A2UI version (AUTH-6, decision 138): it is not
     * withdrawn, the approval was recorded at or after its latest withdrawal (current or restored), its pins are the
     * server's current pins, and it was made under the current toolchain epoch. An approval made under any other epoch
     * never counts again, even when the build returns to the same pins (a rollback is a new epoch): a person approves
     * again. A packaged approval never counts (AUTH-10): only rows written here do. Every row is kept.
     */
    private standing(r: Reader, row: DefinitionRow, protocol: Protocol, pins: string): { state: "approved" | "withdrawn" | "needs-recheck" | "voided" | "none"; approvalId?: string; generation?: number } {
      const record = this.record(r);
      const ref = { id: row.composition, version: row.version };
      if (withdrawalFor(record, ref, row.definition_sha256)) return { state: "withdrawn" };
      const since = lastWithdrawalGeneration(record, ref, row.definition_sha256);
      const epoch = this.seenEpoch(r);
      const rows = r.all<ApprovalRow>(`SELECT approval_id, message_version, pins_json, generation, kind, validation_id, seq, toolchain_epoch FROM approvals WHERE composition = ? AND version = ? AND definition_sha256 = ? AND message_version = ? ORDER BY generation DESC, seq DESC`, row.composition, row.version, row.definition_sha256, protocol);
      const live = rows.filter((a) => a.generation >= since);
      const current = live.find((a) => a.pins_json === pins && a.toolchain_epoch === epoch);
      if (current) return { state: "approved", approvalId: current.approval_id, generation: current.generation };
      if (live.length > 0) return { state: "needs-recheck" };
      return { state: rows.length > 0 ? "voided" : "none" };
    }

    private definitions() {
      const rows = this.store.all<DefinitionRow>(`SELECT composition, version, definition_sha256, definition_json, origin, submitted_seq, hash_alg FROM definitions ORDER BY composition, version`);
      return { definitions: rows.map((d) => ({ composition: d.composition, version: d.version, definitionSha256: d.definition_sha256, hashAlg: d.hash_alg, origin: d.origin, submittedSeq: d.submitted_seq, definition: JSON.parse(d.definition_json) })) };
    }

    private async authorityState() {
      const rows = this.store.all<DefinitionRow>(`SELECT composition, version, definition_sha256, definition_json, origin, submitted_seq, hash_alg FROM definitions ORDER BY composition, version`);
      const pins = new Map<string, string>();
      for (const d of rows) for (const v of PROTOCOLS) pins.set(`${d.composition}@${d.version}/${v}`, pinsJson(await this.engine.currentPins(JSON.parse(d.definition_json), v)));
      // Everything below is read without an await, so it is one consistent state.
      const withdrawals = this.store.all<WithdrawalRow>(`SELECT withdrawal_id, composition, version, definition_sha256, generation, reason_code, seq, restored_generation FROM withdrawals ORDER BY seq`);
      const index = this.store.all<{ state: string; n: number }>(`SELECT state, COUNT(*) AS n FROM index_outbox WHERE state IN ('pending', 'exhausted') GROUP BY state`);
      return {
        ...this.counters(this.store),
        toolchain: { epoch: this.seenEpoch(this.store), build: this.engine.build },
        // N4: index writes not yet delivered, and those that exhausted their attempts (unresolved; the object still decides).
        directoryIndex: { pending: index.find((x) => x.state === "pending")?.n ?? 0, exhausted: index.find((x) => x.state === "exhausted")?.n ?? 0 },
        definitions: rows.map((d) => ({
          composition: d.composition,
          version: d.version,
          definitionSha256: d.definition_sha256,
          protocols: Object.fromEntries(PROTOCOLS.map((v) => [v, this.standing(this.store, d, v, pins.get(`${d.composition}@${d.version}/${v}`)!)])),
        })),
        withdrawals: withdrawals.map((w) => ({ withdrawalId: w.withdrawal_id, composition: w.composition, version: w.version, definitionSha256: w.definition_sha256, generation: w.generation, reasonCode: w.reason_code, restoredGeneration: w.restored_generation })),
      };
    }

    private auditAfter(after: number) {
      const rows = this.store.all<Json>(`SELECT seq, at, actor_kind, actor_id, op, subject_id, role, composition, version, definition_sha256, message_version, outcome_code, generation, toolchain_epoch FROM audit WHERE seq > ? ORDER BY seq LIMIT 100`, after);
      return { audit: rows };
    }

    private get engine(): Engine {
      return engine();
    }

    // Roles

    private grantRole(req: InternalRequest) {
      const p = req.principal as Principal;
      const { role } = this.body<{ role: Role }>(req, { role: check.role });
      const target = req.target;
      if (!target || target.personId !== req.params.person) this.refuse(p, req.op, {}, new Refusal("unknown"));
      if (target.status !== "active" && target.status !== "invited") this.refuse(p, req.op, { subject: target.personId, role }, new Refusal("conflict"));
      return this.decide(
        p,
        req.op,
        () => ({ subject: target.personId, role }),
        (tx) => {
          // The grant is decided against the person as the directory had them when it was read: a later reduction of
          // their standing (a fence) orders this grant after it, and refuses it.
          const fence = tx.one<{ epoch: number }>(`SELECT epoch FROM principal_fences WHERE person_id = ?`, target.personId);
          if (fence && target.epoch < fence.epoch) throw new Refusal("conflict");
        },
        (tx) => {
          const live = tx.one(`SELECT 1 AS x FROM members WHERE person_id = ? AND role = ? AND revoked_seq IS NULL`, target.personId, role);
          if (live) return { changed: false, person: target.personId, role };
          const seq = this.nextSequence(tx);
          tx.run(`INSERT INTO members (person_id, role, granted_by, granted_seq) VALUES (?, ?, ?, ?)`, target.personId, role, p.personId, seq);
          tx.run(`INSERT INTO index_outbox (kind, subject, role, live, seq) VALUES ('role', ?, ?, 1, ?)`, target.personId, role, seq);
          return { changed: true, person: target.personId, role, sequence: seq };
        },
      );
    }

    private revokeRole(req: InternalRequest) {
      const p = req.principal as Principal;
      const { person, role } = req.params as { person?: string; role?: Role };
      if (!person || !role) this.refuse(p, req.op, {}, new Refusal("invalid-request"));
      return this.decide(
        p,
        req.op,
        (tx) => (tx.one(`SELECT 1 AS x FROM members WHERE person_id = ?`, person) ? { subject: person, role } : { role }),
        () => {},
        (tx) => {
          const live = tx.one<{ granted_seq: number }>(`SELECT granted_seq FROM members WHERE person_id = ? AND role = ? AND revoked_seq IS NULL`, person, role);
          if (!live) return { changed: false, role };
          const seq = this.nextSequence(tx);
          tx.run(`UPDATE members SET revoked_seq = ?, revoked_by = ? WHERE person_id = ? AND role = ? AND granted_seq = ?`, seq, p.personId, person, role, live.granted_seq);
          tx.run(`INSERT INTO index_outbox (kind, subject, role, live, seq) VALUES ('role', ?, ?, 0, ?)`, person, role, seq);
          return { changed: true, person, role, sequence: seq };
        },
      );
    }

    // Definitions

    private sameReference(reference: unknown): boolean {
      const canon = (v: unknown): string => (isObject(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v));
      return canon(reference) === canon(this.engine.reference);
    }

    private async submit(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ sidecarVersion: string; reference: Json; baseSha256: string; definition: Json; expectedSha256?: string }>(
        req,
        { sidecarVersion: (v) => (typeof v !== "string" ? "type" : (SIDECAR_VERSIONS as readonly string[]).includes(v) ? null : "range"), reference: check.obj, baseSha256: check.sha, definition: check.obj },
        { expectedSha256: check.sha },
      );
      if (!this.sameReference(b.reference) || b.baseSha256 !== this.engine.baseSha256) this.refuse(p, req.op, {}, new Refusal("unsupported-contract"));
      if (b.definition.status !== "approved") this.refuse(p, req.op, {}, new Refusal("not-final", [{ field: "definition", code: "range" }]));
      const parsed = await parseCandidate(this.engine, b.sidecarVersion, b.definition);
      if (!parsed.ok) this.refuse(p, req.op, {}, new Refusal("invalid-definition"));
      if (b.expectedSha256 !== undefined && b.expectedSha256 !== parsed.sha256) this.refuse(p, req.op, {}, new Refusal("altered", [{ field: "expectedSha256", code: "mismatch" }]));
      return this.store_(p, req, parsed, "upload");
    }

    /** AUTH-10: a packaged sample enters as a candidate through the same path, in its final form, with no approval. */
    private async submitPackaged(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ composition: string; version: number }>(req, { composition: check.composition, version: (v) => (Number.isSafeInteger(v) && (v as number) >= 1 ? null : "type") });
      const found = this.engine.packaged.find((c) => c.id === b.composition && c.version === b.version);
      if (!found) this.refuse(p, req.op, {}, new Refusal("unknown"));
      // As approveDraft does: the status is the final form's, and is data only here (O4).
      const final = { ...structuredClone(found), status: "approved" as const };
      const parsed = await parseCandidate(this.engine, requiredSidecarVersion(final), final);
      if (!parsed.ok) this.refuse(p, req.op, {}, new Refusal("invalid-definition"));
      return this.store_(p, req, parsed, "packaged");
    }

    /** AUTH-2: (composition, version) names one definition for ever. The same one again changes nothing. */
    private store_(p: Principal, req: InternalRequest, parsed: Extract<Awaited<ReturnType<typeof parseCandidate>>, { ok: true }>, origin: "upload" | "packaged") {
      const { definition: d } = parsed;
      return this.decide(
        p,
        req.op,
        (tx) => {
          const existing = this.definitionRow(tx, d.id, d.version);
          return existing ? { def: existing } : {};
        },
        (tx) => {
          const existing = this.definitionRow(tx, d.id, d.version);
          if (existing && existing.definition_sha256 !== parsed.sha256) throw new Refusal("version-conflict");
        },
        (tx) => {
          const result = { composition: d.id, version: d.version, definitionSha256: parsed.sha256, hashAlg: HASH_ALG };
          if (this.definitionRow(tx, d.id, d.version)) return { changed: false, ...result };
          const seq = this.nextSequence(tx);
          tx.run(
            `INSERT INTO definitions (composition, version, definition_sha256, hash_alg, definition_json, interaction_sha256, base_sha256, origin, submitted_by, submitted_seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            d.id,
            d.version,
            parsed.sha256,
            HASH_ALG,
            parsed.text,
            parsed.interactionSha256,
            this.engine.baseSha256,
            origin,
            p.personId,
            seq,
          );
          return { changed: true, ...result };
        },
      );
    }

    // Validation: evidence, never an approval (AUTH-4)

    private async validate(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ definitionSha256: string; protocolVersion: Protocol }>(req, { definitionSha256: check.sha, protocolVersion: check.protocol });
      const { row, definition } = await this.target(req, b.definitionSha256);
      // The generation the validation began at: a withdrawal after this makes it unusable for a restoration.
      const began = this.counters(this.store).generation;
      const v = await this.engine.validate(definition, b.protocolVersion);
      const codes = v.scenarios.length === 0 ? ["no-scenarios"] : v.scenarios.filter((s) => !s.matches).map(() => "mismatch");
      return this.decide(
        p,
        req.op,
        () => ({ def: row, protocol: b.protocolVersion }),
        () => {},
        (tx) => {
          const validationId = newId();
          const seq = this.nextSequence(tx);
          tx.run(
            `INSERT INTO validations (validation_id, composition, version, definition_sha256, message_version, pins_json, ok, scenarios_json, issue_codes_json, run_generation, requested_by, seq, toolchain_epoch, build_sha256) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            validationId,
            row.composition,
            row.version,
            row.definition_sha256,
            b.protocolVersion,
            pinsJson(v.pins),
            v.ok ? 1 : 0,
            JSON.stringify(v.scenarios),
            JSON.stringify(codes),
            began,
            p.personId,
            seq,
            this.seenEpoch(tx),
            this.engine.build,
          );
          return { changed: true, validationId, ok: v.ok, protocolVersion: b.protocolVersion, runGeneration: began, scenarios: v.scenarios, pins: v.pins };
        },
      );
    }

    /** A validation that can support an approval or restoration of this definition, in this protocol, now. */
    private usableValidation(tx: Tx, validationId: string, row: DefinitionRow, protocol: Protocol, pins: string, since: number): void {
      const v = tx.one<ValidationRow>(`SELECT validation_id, composition, version, definition_sha256, message_version, pins_json, ok, run_generation, toolchain_epoch FROM validations WHERE validation_id = ?`, validationId);
      if (!v || v.composition !== row.composition || v.version !== row.version || v.definition_sha256 !== row.definition_sha256 || v.message_version !== protocol) throw new Refusal("not-validated", [{ field: "validationId", code: "unknown" }]);
      if (v.ok !== 1) throw new Refusal("not-validated");
      if (v.pins_json !== pins || v.toolchain_epoch !== this.seenEpoch(tx)) throw new Refusal("stale-validation");
      if (v.run_generation < since) throw new Refusal("stale-validation");
    }

    private unsafe(req: InternalRequest, row: DefinitionRow, definition: CompositionDefinition, protocol: Protocol): void {
      const codes = [...new Set(safetyIssues(definition).map((i) => i.code))];
      if (codes.length > 0) this.refuse(req.principal as Principal, req.op, { def: row, protocol }, new Refusal("unsafe", codes.map((code) => ({ field: "definition", code: code as FieldCode }))));
    }

    /** AUTH-4, AUTH-5: an approver's explicit request, restating the hash, the A2UI version and the validation. */
    private async approve(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ definitionSha256: string; protocolVersion: Protocol; validationId: string; expectedGeneration: number }>(req, { definitionSha256: check.sha, protocolVersion: check.protocol, validationId: check.id, expectedGeneration: check.nat });
      const { row, definition } = await this.target(req, b.definitionSha256);
      this.unsafe(req, row, definition, b.protocolVersion);
      const pins = pinsJson(await this.engine.currentPins(definition, b.protocolVersion));
      return this.decide(
        p,
        req.op,
        () => ({ def: row, protocol: b.protocolVersion }),
        (tx) => {
          const record = this.record(tx);
          const ref = { id: row.composition, version: row.version };
          if (withdrawalFor(record, ref, row.definition_sha256)) throw new Refusal("withdrawn");
          this.usableValidation(tx, b.validationId, row, b.protocolVersion, pins, lastWithdrawalGeneration(record, ref, row.definition_sha256));
          if (b.expectedGeneration !== record.generation) throw new Refusal("conflict", [{ field: "expectedGeneration", code: "mismatch" }]);
        },
        (tx) => {
          const standing = this.standing(tx, row, b.protocolVersion, pins);
          if (standing.state === "approved") return { changed: false, approvalId: standing.approvalId!, generation: standing.generation!, protocolVersion: b.protocolVersion };
          const approvalId = newId();
          const generation = this.counters(tx).generation;
          const seq = this.nextSequence(tx);
          tx.run(
            `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES (?, ?, ?, ?, ?, ?, ?, 'approval', ?, ?, ?, ?, ?)`,
            approvalId,
            row.composition,
            row.version,
            row.definition_sha256,
            b.protocolVersion,
            pins,
            b.validationId,
            generation,
            p.personId,
            seq,
            this.seenEpoch(tx),
            this.engine.build,
          );
          return { changed: true, approvalId, generation, protocolVersion: b.protocolVersion };
        },
      );
    }

    /** AUTH-7: a withdrawal of the exact definition, in every A2UI version. Never blocked by state. */
    private async withdraw(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ definitionSha256: string; reasonCode: string }>(req, { definitionSha256: check.sha, reasonCode: check.reason });
      const { row } = await this.target(req, b.definitionSha256);
      return this.decide(
        p,
        req.op,
        () => ({ def: row }),
        () => {},
        (tx) => {
          const current = tx.one<WithdrawalRow>(`SELECT withdrawal_id, generation FROM withdrawals WHERE composition = ? AND version = ? AND restored_generation IS NULL`, row.composition, row.version);
          if (current) return { changed: false, withdrawalId: current.withdrawal_id, generation: current.generation };
          const withdrawalId = newId();
          const generation = this.nextGeneration(tx);
          const seq = this.nextSequence(tx);
          tx.run(`INSERT INTO withdrawals (withdrawal_id, composition, version, definition_sha256, generation, withdrawn_by, reason_code, seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, withdrawalId, row.composition, row.version, row.definition_sha256, generation, p.personId, b.reasonCode, seq);
          // AUTH-11: every publication of this definition, in every A2UI version, ends with the withdrawal, in the same
          // transaction. A restoration approves again; it never brings a publication back.
          const ended = this.endPublications(tx, p, `composition = ? AND version = ?`, [row.composition, row.version], "withdrawn");
          return { changed: true, withdrawalId, generation, publicationsEnded: ended };
        },
      );
    }

    /**
     * AUTH-8: a person's restoration, with a validation begun at or after the withdrawal, and a compare-and-set on
     * the withdrawals they saw. It approves the one A2UI version it was made in, at the new generation; every other
     * version's approval stays voided until approved there.
     */
    private async restore(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ definitionSha256: string; protocolVersion: Protocol; validationId: string; withdrawalIds: string[] }>(req, { definitionSha256: check.sha, protocolVersion: check.protocol, validationId: check.id, withdrawalIds: check.ids });
      const { row, definition } = await this.target(req, b.definitionSha256);
      this.unsafe(req, row, definition, b.protocolVersion);
      const pins = pinsJson(await this.engine.currentPins(definition, b.protocolVersion));
      return this.decide(
        p,
        req.op,
        () => ({ def: row, protocol: b.protocolVersion }),
        (tx) => {
          const current = tx.all<WithdrawalRow>(`SELECT withdrawal_id, generation FROM withdrawals WHERE composition = ? AND version = ? AND restored_generation IS NULL`, row.composition, row.version);
          if (current.length === 0) throw new Refusal("not-withdrawn");
          const seen = new Set(b.withdrawalIds);
          if (seen.size !== b.withdrawalIds.length || seen.size !== current.length || !current.every((w) => seen.has(w.withdrawal_id))) throw new Refusal("conflict", [{ field: "withdrawalIds", code: "mismatch" }]);
          this.usableValidation(tx, b.validationId, row, b.protocolVersion, pins, Math.max(...current.map((w) => w.generation)));
        },
        (tx) => {
          const generation = this.nextGeneration(tx);
          const seq = this.nextSequence(tx);
          for (const id of b.withdrawalIds) tx.run(`UPDATE withdrawals SET restored_generation = ?, restored_by = ? WHERE withdrawal_id = ?`, generation, p.personId, id);
          const approvalId = newId();
          tx.run(
            `INSERT INTO approvals (approval_id, composition, version, definition_sha256, message_version, pins_json, validation_id, kind, generation, approved_by, seq, toolchain_epoch, build_sha256) VALUES (?, ?, ?, ?, ?, ?, ?, 'restoration', ?, ?, ?, ?, ?)`,
            approvalId,
            row.composition,
            row.version,
            row.definition_sha256,
            b.protocolVersion,
            pins,
            b.validationId,
            generation,
            p.personId,
            seq,
            this.seenEpoch(tx),
            this.engine.build,
          );
          return { changed: true, approvalId, generation, protocolVersion: b.protocolVersion };
        },
      );
    }

    // ---- Publication (AUTH-11, O5) ----------------------------------------------------------------------------

    /** An audience: who a publication is for, and the one audience a credential serves. It grants nothing by itself. */
    private createAudience(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ slug: string }>(req, { slug: check.slug });
      return this.decide(
        p,
        req.op,
        () => ({}),
        (tx) => {
          if (tx.one(`SELECT 1 AS x FROM audiences WHERE slug = ?`, b.slug)) throw new Refusal("conflict", [{ field: "slug", code: "unexpected" }]);
        },
        (tx) => {
          const audienceId = newId();
          const seq = this.nextSequence(tx);
          tx.run(`INSERT INTO audiences (audience_id, slug, created_by, seq) VALUES (?, ?, ?, ?)`, audienceId, b.slug, p.personId, seq);
          return { changed: true, audienceId, slug: b.slug, sequence: seq };
        },
      );
    }

    /**
     * AUTH-11: a publisher's explicit publication of one exact, approved definition, in one A2UI version, for one
     * audience. The request restates everything it binds: the definition (composition, version, hash), the A2UI version,
     * the approval (id and generation) and the audience. Prepare recomputes the stored hash and the current pins. The
     * commit then decides, with nothing awaited between the check and the change:
     *   - the person still holds `publisher` (ID-4);
     *   - no transition barrier is up;
     *   - the definition is not withdrawn;
     *   - the approval named is the one that stands now, for this definition and A2UI version, under the current pins
     *     and the current toolchain epoch;
     *   - the audience is this project's.
     * Publishing never approves anything, and nothing is substituted: a newer approval or definition is never published
     * in place of the one named.
     */
    private async publish(req: InternalRequest) {
      const p = req.principal as Principal;
      const b = this.body<{ composition: string; version: number; definitionSha256: string; protocolVersion: Protocol; approvalId: string; approvalGeneration: number; audienceId: string }>(req, {
        composition: check.composition,
        version: check.version,
        definitionSha256: check.sha,
        protocolVersion: check.protocol,
        approvalId: check.id,
        approvalGeneration: check.nat,
        audienceId: check.id,
      });
      const { row, definition } = await this.target({ ...req, params: { ...req.params, composition: b.composition, version: b.version } }, b.definitionSha256);
      this.unsafe(req, row, definition, b.protocolVersion);
      const pins = pinsJson(await this.engine.currentPins(definition, b.protocolVersion));
      return this.decide(
        p,
        req.op,
        () => ({ def: row, protocol: b.protocolVersion }),
        (tx) => {
          if (!tx.one(`SELECT 1 AS x FROM audiences WHERE audience_id = ?`, b.audienceId)) throw new Refusal("unknown", [{ field: "audienceId", code: "unknown" }]);
          const standing = this.standing(tx, row, b.protocolVersion, pins);
          if (standing.state === "withdrawn") throw new Refusal("withdrawn");
          if (standing.state === "needs-recheck") throw new Refusal("needs-recheck");
          if (standing.state !== "approved" || standing.approvalId !== b.approvalId) throw new Refusal("ineligible", [{ field: "approvalId", code: "mismatch" }]);
          if (standing.generation !== b.approvalGeneration) throw new Refusal("conflict", [{ field: "approvalGeneration", code: "mismatch" }]);
        },
        (tx) => {
          const live = tx.one<{ publication_id: string; seq: number }>(`SELECT publication_id, seq FROM publications WHERE composition = ? AND version = ? AND message_version = ? AND audience_id = ? AND revoked_seq IS NULL`, row.composition, row.version, b.protocolVersion, b.audienceId);
          const epoch = this.seenEpoch(tx);
          if (live) {
            const same = tx.one(`SELECT 1 AS x FROM publications WHERE publication_id = ? AND approval_id = ?`, live.publication_id, b.approvalId);
            // One live publication per definition, A2UI version and audience: the same one again changes nothing.
            if (!same) throw new Refusal("conflict");
            return { changed: false, publicationId: live.publication_id, approvalId: b.approvalId, toolchainEpoch: epoch };
          }
          const publicationId = newId();
          const seq = this.nextSequence(tx);
          tx.run(
            `INSERT INTO publications (publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, build_sha256, pins_json, published_by, seq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            publicationId,
            row.composition,
            row.version,
            row.definition_sha256,
            b.protocolVersion,
            b.approvalId,
            b.approvalGeneration,
            b.audienceId,
            epoch,
            this.engine.build,
            pins,
            p.personId,
            seq,
          );
          return { changed: true, publicationId, approvalId: b.approvalId, toolchainEpoch: epoch, sequence: seq };
        },
      );
    }

    /** A publication's revocation: durable, once. A repeat changes nothing. Stopping is never barred. */
    private unpublish(req: InternalRequest) {
      const p = req.principal as Principal;
      const id = req.params.publication;
      if (!id) this.refuse(p, req.op, {}, new Refusal("invalid-request"));
      return this.decide(
        p,
        req.op,
        (tx) => (tx.one(`SELECT 1 AS x FROM publications WHERE publication_id = ?`, id) ? { subject: id } : {}),
        (tx) => {
          if (!tx.one(`SELECT 1 AS x FROM publications WHERE publication_id = ?`, id)) throw new Refusal("unknown");
        },
        (tx) => {
          const ended = this.endPublications(tx, p, `publication_id = ?`, [id], "revoked");
          const row = tx.one<{ revoked_seq: number }>(`SELECT revoked_seq FROM publications WHERE publication_id = ?`, id)!;
          return { changed: ended > 0, publicationId: id, revokedSeq: row.revoked_seq };
        },
      );
    }

    /**
     * Whether a publication stands now: not revoked, and its approval is still the one that stands for its definition
     * and A2UI version, under the current pins and epoch. A withdrawal, a restoration (a new approval), a reapproval
     * or a toolchain transition (a new epoch) each leaves it standing never again.
     */
    private publicationState(r: Reader, pub: PublicationRow, pins: string): "live" | "revoked" | "void" {
      if (pub.revoked_seq !== null) return "revoked";
      const def = this.definitionRow(r, pub.composition, pub.version);
      if (!def || def.definition_sha256 !== pub.definition_sha256 || pub.toolchain_epoch !== this.seenEpoch(r)) return "void";
      const standing = this.standing(r, def, pub.message_version as Protocol, pins);
      return standing.state === "approved" && standing.approvalId === pub.approval_id ? "live" : "void";
    }

    private async publications() {
      const pubs = this.store.all<PublicationRow>(`SELECT publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, seq, revoked_seq, revoke_reason FROM publications ORDER BY seq`);
      const pins = new Map<string, string>();
      for (const pub of pubs) {
        const key = `${pub.composition}@${pub.version}/${pub.message_version}`;
        const def = this.definitionRow(this.store, pub.composition, pub.version);
        if (def && !pins.has(key)) pins.set(key, pinsJson(await this.engine.currentPins(JSON.parse(def.definition_json), pub.message_version as Protocol)));
      }
      // Everything below is read without an await, so it is one consistent state.
      const audiences = this.store.all<{ audience_id: string; slug: string; seq: number }>(`SELECT audience_id, slug, seq FROM audiences ORDER BY seq`);
      return {
        ...this.counters(this.store),
        audiences: audiences.map((a) => ({ audienceId: a.audience_id, slug: a.slug, seq: a.seq })),
        publications: this.store.all<PublicationRow>(`SELECT publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, seq, revoked_seq, revoke_reason FROM publications ORDER BY seq`).map((pub) => ({
          publicationId: pub.publication_id,
          composition: pub.composition,
          version: pub.version,
          definitionSha256: pub.definition_sha256,
          protocolVersion: pub.message_version,
          approvalId: pub.approval_id,
          approvalGeneration: pub.approval_generation,
          audienceId: pub.audience_id,
          toolchainEpoch: pub.toolchain_epoch,
          seq: pub.seq,
          state: this.publicationState(this.store, pub, pins.get(`${pub.composition}@${pub.version}/${pub.message_version}`) ?? ""),
          revokedSeq: pub.revoked_seq,
          revokeReason: pub.revoke_reason,
        })),
      };
    }

    // ---- Agent credentials (O13, ID-4, ID-7) -------------------------------------------------------------------

    private credentialRow(r: Reader, id: string): CredentialRow | undefined {
      return r.one<CredentialRow>(`SELECT credential_id, label, audience_id, scopes_json, created_seq, expires_at_ms, revoked_seq FROM credentials WHERE credential_id = ?`, id);
    }

    private secrets(r: Reader, id: string): SecretRow[] {
      return r.all<SecretRow>(`SELECT slot, secret_sha256, not_after_ms, created_seq FROM credential_secrets WHERE credential_id = ? ORDER BY slot`, id);
    }

    /**
     * Issuance, by a publisher: one credential, for this tenant and project and one of its audiences, with closed,
     * explicit scopes and an expiry at most 90 days ahead. The Worker generated its secret; only the hash arrives here.
     * The directory's locator follows through the outbox: until it is written, the credential cannot be routed.
     */
    private issueCredential(req: InternalRequest) {
      const p = req.principal as Principal;
      const issued = req.issued!;
      const b = this.body<{ label: string; audienceId: string; scopes: Scope[]; expiresAt: number }>(req, { label: check.slug, audienceId: check.id, scopes: check.scopes, expiresAt: check.nat });
      const inRange = (now: number) => b.expiresAt > now && b.expiresAt <= now + CREDENTIAL_LIMITS.maxLifetimeMs;
      if (!inRange(Date.now())) this.refuse(p, req.op, {}, new Refusal("invalid-request", [{ field: "expiresAt", code: "range" }]));
      return this.decide(
        p,
        req.op,
        () => ({ subject: issued.credentialId }),
        (tx) => {
          if (!inRange(Date.now())) throw new Refusal("invalid-request", [{ field: "expiresAt", code: "range" }]);
          if (!tx.one(`SELECT 1 AS x FROM audiences WHERE audience_id = ?`, b.audienceId)) throw new Refusal("unknown", [{ field: "audienceId", code: "unknown" }]);
          if (this.credentialRow(tx, issued.credentialId)) throw new Refusal("conflict");
        },
        (tx) => {
          const scopes = SCOPES.filter((s) => b.scopes.includes(s));
          const seq = this.nextSequence(tx);
          tx.run(`INSERT INTO credentials (credential_id, label, audience_id, scopes_json, created_by, created_seq, expires_at_ms) VALUES (?, ?, ?, ?, ?, ?, ?)`, issued.credentialId, b.label, b.audienceId, JSON.stringify(scopes), p.personId, seq, b.expiresAt);
          tx.run(`INSERT INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES (?, 1, ?, NULL, ?)`, issued.credentialId, issued.secretSha256, seq);
          tx.run(`INSERT INTO index_outbox (kind, subject, live, seq) VALUES ('credential', ?, 1, ?)`, issued.credentialId, seq);
          return { changed: true, credentialId: issued.credentialId, label: b.label, audienceId: b.audienceId, scopes, expiresAt: b.expiresAt, sequence: seq };
        },
      );
    }

    /**
     * Rotation, by a publisher: a new secret, and the current one kept for an overlap of at most seven days. Rotation
     * never extends the credential's expiry: the old secret's deadline is the earlier of the overlap's end and the
     * credential's expiry. At most two secrets are ever live, so a rotation during another's overlap is refused.
     */
    private rotateCredential(req: InternalRequest) {
      const p = req.principal as Principal;
      const id = req.params.credential!;
      const issued = req.issued!;
      const b = this.body<{ overlapSeconds: number }>(req, { overlapSeconds: check.overlap });
      return this.decide(
        p,
        req.op,
        (tx) => (this.credentialRow(tx, id) ? { subject: id } : {}),
        (tx) => {
          const c = this.credentialRow(tx, id);
          if (!c) throw new Refusal("unknown");
          const now = Date.now();
          if (c.revoked_seq !== null || now >= c.expires_at_ms) throw new Refusal("ineligible");
          const live = this.secrets(tx, id).filter((s) => s.not_after_ms === null || now < s.not_after_ms);
          if (live.length !== 1 || live[0]!.not_after_ms !== null) throw new Refusal("conflict");
        },
        (tx) => {
          const c = this.credentialRow(tx, id)!;
          const current = this.secrets(tx, id).find((s) => s.not_after_ms === null)!;
          const deadline = Math.min(Date.now() + b.overlapSeconds * 1000, c.expires_at_ms);
          const seq = this.nextSequence(tx);
          tx.run(`UPDATE credential_secrets SET not_after_ms = ? WHERE credential_id = ? AND slot = ?`, deadline, id, current.slot);
          tx.run(`INSERT INTO credential_secrets (credential_id, slot, secret_sha256, not_after_ms, created_seq) VALUES (?, ?, ?, NULL, ?)`, id, current.slot + 1, issued.secretSha256, seq);
          return { changed: true, credentialId: id, previousSecretNotAfter: deadline, expiresAt: c.expires_at_ms, sequence: seq };
        },
      );
    }

    /** Revocation: every secret of the credential stops at once, in this commit. The locator follows. Never barred. */
    private revokeCredential(req: InternalRequest) {
      const p = req.principal as Principal;
      const id = req.params.credential!;
      return this.decide(
        p,
        req.op,
        (tx) => (this.credentialRow(tx, id) ? { subject: id } : {}),
        (tx) => {
          if (!this.credentialRow(tx, id)) throw new Refusal("unknown");
        },
        (tx) => {
          const c = this.credentialRow(tx, id)!;
          if (c.revoked_seq !== null) return { changed: false, credentialId: id, revokedSeq: c.revoked_seq };
          const seq = this.nextSequence(tx);
          tx.run(`UPDATE credentials SET revoked_seq = ?, revoked_by = ? WHERE credential_id = ?`, seq, p.personId, id);
          tx.run(`INSERT INTO index_outbox (kind, subject, live, seq) VALUES ('credential', ?, 0, ?)`, id, seq);
          return { changed: true, credentialId: id, revokedSeq: seq };
        },
      );
    }

    /** The credentials, as a publisher or tenant admin may see them: never a secret, never a hash. */
    private credentials() {
      const now = Date.now();
      const rows = this.store.all<CredentialRow>(`SELECT credential_id, label, audience_id, scopes_json, created_seq, expires_at_ms, revoked_seq FROM credentials ORDER BY created_seq`);
      return {
        ...this.counters(this.store),
        credentials: rows.map((c) => ({
          credentialId: c.credential_id,
          label: c.label,
          audienceId: c.audience_id,
          scopes: JSON.parse(c.scopes_json) as string[],
          createdSeq: c.created_seq,
          expiresAt: c.expires_at_ms,
          revokedSeq: c.revoked_seq,
          state: c.revoked_seq !== null ? "revoked" : now >= c.expires_at_ms ? "expired" : "live",
          secrets: this.secrets(this.store, c.credential_id).map((s) => ({ slot: s.slot, notAfter: s.not_after_ms, createdSeq: s.created_seq, live: c.revoked_seq === null && now < c.expires_at_ms && (s.not_after_ms === null || now < s.not_after_ms) })),
        })),
      };
    }

    /**
     * An agent's credential, decided in one synchronous commit (ID-4). The principal is fresh, this build at this
     * object's epoch (as for a person). The credential is this project's, not revoked and not expired, and the presented
     * secret's hash equals one of its live secrets. Every stored secret is compared, in constant time, whichever
     * matches. Every failure is the same `unauthenticated`: unknown, expired, revoked, rotated out, or a wrong secret.
     */
    private authenticate(r: Reader, a: AgentPrincipal): CredentialRow {
      this.fresh(r, a);
      const now = Date.now();
      const c = this.credentialRow(r, a.credentialId);
      let match = false;
      for (const s of this.secrets(r, a.credentialId)) {
        const equal = sameDigest(s.secret_sha256, a.secretSha256);
        const live = s.not_after_ms === null || now < s.not_after_ms;
        match = (equal && live) || match;
      }
      if (!c || c.revoked_seq !== null || now >= c.expires_at_ms || !match) throw new Refusal("unauthenticated");
      return c;
    }

    /** GET /agent/v1/whoami: the only agent operation in S1c. It proves authentication and grants nothing. */
    private agentWhoami(a: AgentPrincipal) {
      this.observeToolchain(a);
      const c = this.store.commit((tx) => this.authenticate(tx, a));
      return { kind: "agent", credentialId: c.credential_id, tenantId: a.tenantId, projectId: a.projectId, audienceId: c.audience_id, scopes: JSON.parse(c.scopes_json) as string[], expiresAt: c.expires_at_ms };
    }

    // ---- The directory follows the object ---------------------------------------------------------------------

    /**
     * Index changes the directory has not taken yet (N4). Every row is attempted when it is due. A delivered row is
     * done. A failed one is tried again later, backing off, for a bounded number of attempts. A row that exhausts them
     * is recorded as exhausted, with an audit row naming only the server's own id and a closed code. Delivery order
     * does not matter: each write applies only if it is newer than what the index holds (directory.ts). An undelivered
     * index can only delay access; the object decides.
     */
    private async drainOutbox(): Promise<void> {
      const bound = this.store.all<{ key: string; value: string }>(`SELECT key, value FROM meta WHERE key IN ('tenant_id', 'project_id')`);
      const tenantId = bound.find((b) => b.key === "tenant_id")?.value;
      const projectId = bound.find((b) => b.key === "project_id")?.value;
      if (!tenantId || !projectId) return;
      const rows = this.store.all<{ id: number; kind: string; subject: string; role: string | null; live: number; seq: number; attempts: number }>(`SELECT id, kind, subject, role, live, seq, attempts FROM index_outbox WHERE state = 'pending' AND next_attempt_ms <= ? ORDER BY id LIMIT 20`, Date.now());
      for (const r of rows) {
        try {
          if (r.kind === "role") await indexRole(this.env.DIRECTORY, projectId, r.subject, r.role!, r.seq, r.live === 1);
          else await indexCredential(this.env.DIRECTORY, tenantId, projectId, r.subject, r.seq, r.live === 1);
          this.store.commit((tx) => tx.run(`UPDATE index_outbox SET state = 'done' WHERE id = ? AND state = 'pending'`, r.id));
          log("directory.index", { projectId, sequence: r.seq, status: 200 });
        } catch (error) {
          const attempts = r.attempts + 1;
          const exhausted = attempts >= INDEX_RETRY.attempts;
          this.store.commit((tx) => {
            const still = tx.one(`SELECT 1 AS x FROM index_outbox WHERE id = ? AND state = 'pending'`, r.id);
            if (!still) return;
            tx.run(`UPDATE index_outbox SET attempts = ?, next_attempt_ms = ?, state = ? WHERE id = ?`, attempts, Date.now() + backoffMs(attempts), exhausted ? "exhausted" : "pending", r.id);
            if (exhausted) this.audit(tx, null, "index.exhausted", { subject: r.subject, role: (r.role ?? undefined) as Role | undefined }, "exhausted");
          });
          log("directory.index", { projectId, sequence: r.seq, status: 503, ...(exhausted ? { code: "exhausted" } : {}), errorClass: errorClass(error) });
          break;
        }
      }
      // The next attempt of whatever is still pending is set by the caller, for both queues (Execution.rearm).
    }
  };
}
