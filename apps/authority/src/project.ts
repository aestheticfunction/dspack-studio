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
import { indexRole, newId, type Fence } from "./directory";
import { HASH_ALG, parseCandidate, SIDECAR_VERSIONS, storedDefinition, type Engine } from "./engine";
import { BARRIER_OPS, OPS, principalLimits, projectName, type InternalRequest, type ProjectEnv } from "./internal";
import { errorClass, log } from "./log";
import { MIGRATIONS, SCHEMA_VERSION } from "./project-schema";
import { HTTP_STATUS, Refusal, refusalBody, type FieldCode } from "./refusals";
import { COMPOSITION_ID, OPAQUE_ID, PROTOCOLS, ROLES, check, read, type Protocol, type Role } from "./schema";
import { Store, type Tx } from "./store";

type Json = Record<string, any>;
type Reader = Pick<Store, "one" | "all"> | Tx;
type Principal = InternalRequest["principal"];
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

/** Who may do what here (S0 4.7, O9): one person may hold several roles; each operation names the ones it needs. */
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
};

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const nat = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** The internal request, exactly. Anything else is refused: only the Worker makes this call. */
function internalRequest(raw: unknown): InternalRequest {
  const bad = () => new Refusal("forbidden");
  if (!isObject(raw)) throw bad();
  const { principal: p, op, params, target } = raw;
  if (!isObject(p) || Object.keys(p).sort().join() !== "epoch,fences,kind,personId,projectId,readAt,tenantAdmin,tenantId,toolchain") throw bad();
  const tc = p.toolchain;
  if (!isObject(tc) || Object.keys(tc).sort().join() !== "build,epoch,transition" || !nat(tc.epoch) || typeof tc.build !== "string" || !/^([0-9a-f]{64})?$/.test(tc.build) || typeof tc.transition !== "boolean") throw bad();
  if (p.kind !== "person" || ![p.tenantId, p.projectId, p.personId].every((x) => typeof x === "string" && OPAQUE_ID.test(x))) throw bad();
  if (!nat(p.epoch) || typeof p.tenantAdmin !== "boolean" || !nat(p.readAt) || !Array.isArray(p.fences) || p.fences.length > 1000) throw bad();
  for (const f of p.fences as unknown[]) if (!isObject(f) || typeof f.personId !== "string" || !OPAQUE_ID.test(f.personId) || !nat(f.epoch)) throw bad();
  if (!(OPS as readonly unknown[]).includes(op)) throw bad();
  if (!isObject(params)) throw bad();
  if (params.composition !== undefined && (typeof params.composition !== "string" || !COMPOSITION_ID.test(params.composition))) throw bad();
  if (params.version !== undefined && (!Number.isSafeInteger(params.version) || params.version < 1)) throw bad();
  if (params.person !== undefined && (typeof params.person !== "string" || !OPAQUE_ID.test(params.person))) throw bad();
  if (params.role !== undefined && !(ROLES as readonly unknown[]).includes(params.role)) throw bad();
  if (params.after !== undefined && !nat(params.after)) throw bad();
  if (target !== undefined && (!isObject(target) || typeof target.personId !== "string" || !OPAQUE_ID.test(target.personId) || !nat(target.epoch) || typeof target.status !== "string")) throw bad();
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

    constructor(
      private readonly ctx: ObjectContext,
      private readonly env: ProjectEnv,
    ) {
      this.store = new Store(ctx.storage.sql, ctx.storage as DurableObjectStorage);
      ctx.blockConcurrencyWhile(async () => this.migrate());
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
        fenced = this.recordFences(req.principal.fences);
        const result = await this.handle(req);
        await this.drainOutbox();
        return Response.json({ ok: true, result, authority: this.counters(this.store), fenced });
      } catch (error) {
        if (error instanceof Refusal) {
          log("refused", { op: req?.op, code: error.code, projectId: req?.principal.projectId, personId: req?.principal.personId });
          return Response.json({ ok: false, refusal: refusalBody(error), fenced }, { status: HTTP_STATUS[error.code] });
        }
        log("error", { op: req?.op, errorClass: errorClass(error) });
        return Response.json({ ok: false, refusal: { code: "authority-unavailable" }, fenced }, { status: 503 });
      }
    }

    async alarm(): Promise<void> {
      if (!this.unavailable) await this.drainOutbox();
    }

    // ---- Identity, fences, standing -------------------------------------------------------------------------

    /** ID-5: this object answers only for the project it was created for, and binds to it on first use. */
    private checkIdentity(p: Principal): void {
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
    private observeToolchain(p: Principal): void {
      const seen = this.seenEpoch(this.store);
      if (p.toolchain.build !== this.engine.build || !Number.isSafeInteger(seen) || p.toolchain.epoch < seen || p.toolchain.epoch < 1) throw new Refusal("authority-unavailable");
      if (p.toolchain.epoch === seen) return;
      this.store.commit((tx) => {
        if (this.seenEpoch(tx) >= p.toolchain.epoch) return;
        tx.run(`UPDATE meta SET value = ? WHERE key = 'toolchain_epoch'`, String(p.toolchain.epoch));
        this.audit(tx, null, "toolchain.observe", {}, "ok");
      });
    }

    /**
     * The principal's standing here, checked in the commit that applies its change (ID-4) and before anything is
     * prepared. In order: the principal's stamp is neither older than its lifetime nor further in the future than the
     * tolerance (B2); it observed this build at the epoch this object holds, and no transition barrier stops this
     * operation (B1); it is not behind this object's fence for that person; and it holds a role the operation needs
     * here, or is a tenant admin where the operation allows one.
     */
    private authorize(r: Reader, p: Principal, op: (typeof OPS)[number]): void {
      const need = NEEDS[op];
      if (!need) return;
      const limits = principalLimits(this.env);
      if (!limits) throw new Refusal("authority-unavailable");
      const now = Date.now();
      if (now - p.readAt > limits.lifetimeMs || p.readAt - now > limits.futureToleranceMs) throw new Refusal("authority-unavailable");
      if (p.toolchain.build !== this.engine.build || p.toolchain.epoch !== this.seenEpoch(r)) throw new Refusal("authority-unavailable");
      if (p.toolchain.transition && BARRIER_OPS.includes(op)) throw new Refusal("authority-unavailable");
      const fence = r.one<{ epoch: number }>(`SELECT epoch FROM principal_fences WHERE person_id = ?`, p.personId);
      if (fence && p.epoch < fence.epoch) throw new Refusal("forbidden");
      if (need.admin && p.tenantAdmin) return;
      if (need.roles.length === 0) throw new Refusal("forbidden");
      const held = r.one<{ n: number }>(`SELECT COUNT(*) AS n FROM members WHERE person_id = ? AND revoked_seq IS NULL AND role IN (${need.roles.map(() => "?").join(", ")})`, p.personId, ...need.roles)!;
      if (held.n === 0) throw new Refusal("forbidden");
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
      const { principal: p, op } = req;
      if (op === "fence") return { recorded: true };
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
      }
    }

    /** Parse a body, refusing (audited) with the server's own field names only. */
    private body<T>(req: InternalRequest, required: Parameters<typeof read>[1], optional?: Parameters<typeof read>[2], def?: DefinitionRow): T {
      try {
        return read<T>(req.body, required, optional);
      } catch (error) {
        if (error instanceof Refusal) this.refuse(req.principal, req.op, { def }, error);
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
      if (!row) this.refuse(req.principal, req.op, {}, new Refusal("unknown"));
      const stored = await storedDefinition(row.definition_json);
      if (stored.sha256 !== row.definition_sha256) {
        log("error", { op: req.op, errorClass: "StoredHashMismatch", projectId: req.principal.projectId });
        this.refuse(req.principal, req.op, { def: row }, new Refusal("authority-unavailable"));
      }
      if (restated !== row.definition_sha256) this.refuse(req.principal, req.op, { def: row }, new Refusal("altered", [{ field: "definitionSha256", code: "mismatch" }]));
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
      return {
        ...this.counters(this.store),
        toolchain: { epoch: this.seenEpoch(this.store), build: this.engine.build },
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
      const p = req.principal;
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
          tx.run(`INSERT INTO directory_outbox (person_id, role, live, seq) VALUES (?, ?, 1, ?)`, target.personId, role, seq);
          return { changed: true, person: target.personId, role, sequence: seq };
        },
      );
    }

    private revokeRole(req: InternalRequest) {
      const p = req.principal;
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
          tx.run(`INSERT INTO directory_outbox (person_id, role, live, seq) VALUES (?, ?, 0, ?)`, person, role, seq);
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
      const p = req.principal;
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
      const p = req.principal;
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
      const p = req.principal;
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
      if (codes.length > 0) this.refuse(req.principal, req.op, { def: row, protocol }, new Refusal("unsafe", codes.map((code) => ({ field: "definition", code: code as FieldCode }))));
    }

    /** AUTH-4, AUTH-5: an approver's explicit request, restating the hash, the A2UI version and the validation. */
    private async approve(req: InternalRequest) {
      const p = req.principal;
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
      const p = req.principal;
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
          return { changed: true, withdrawalId, generation };
        },
      );
    }

    /**
     * AUTH-8: a person's restoration, with a validation begun at or after the withdrawal, and a compare-and-set on
     * the withdrawals they saw. It approves the one A2UI version it was made in, at the new generation; every other
     * version's approval stays voided until approved there.
     */
    private async restore(req: InternalRequest) {
      const p = req.principal;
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

    // ---- The directory follows the object ---------------------------------------------------------------------

    /** Index changes the directory has not taken yet. A failure leaves them for the next request or the alarm. */
    private async drainOutbox(): Promise<void> {
      const projectId = this.store.one<{ value: string }>(`SELECT value FROM meta WHERE key = 'project_id'`)?.value;
      if (!projectId) return;
      const rows = this.store.all<{ id: number; person_id: string; role: string; live: number; seq: number }>(`SELECT id, person_id, role, live, seq FROM directory_outbox WHERE done = 0 ORDER BY id LIMIT 20`);
      for (const r of rows) {
        try {
          await indexRole(this.env.DIRECTORY, projectId, r.person_id, r.role, r.seq, r.live === 1);
          this.store.commit((tx) => tx.run(`UPDATE directory_outbox SET done = 1 WHERE id = ?`, r.id));
          log("directory.index", { projectId, sequence: r.seq, status: 200 });
        } catch (error) {
          this.store.commit((tx) => tx.run(`UPDATE directory_outbox SET attempts = attempts + 1 WHERE id = ?`, r.id));
          log("directory.index", { projectId, sequence: r.seq, status: 503, errorClass: errorClass(error) });
          await this.ctx.storage.setAlarm(Date.now() + 30_000);
          return;
        }
      }
    }
  };
}
