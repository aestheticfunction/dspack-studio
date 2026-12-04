/**
 * Durable execution in a project's object (S2b; docs/repositioning/s2b/DESIGN.md; decisions 176 to 186): governed
 * sessions, issued surfaces, the task's non-consequential tools, action acceptance, durable commitments with their
 * business-operation lock, the execution outbox and its dispatch to the synthetic adapters, reconciliation, a
 * person's settlement, and task completeness from the server's own records.
 *
 * Every operation is prepare, commit, respond (S0 6.1). Prepare may await (hashing, instantiation, an adapter's
 * answer) and writes nothing that authorizes. The commit is one synchronous transaction that re-checks, in order: the
 * agent principal (fresh, this build, this epoch), the credential (this project's, live, the secret matches), the
 * operation's scope, and the session (the credential's own, not ended, not expired, of the current epoch); then
 * whatever the operation itself depends on, as of now. A refusal is a closed code with an allowlisted detail.
 *
 * The shared rules decide (S2a): `parseActionMessage` reads the renderer's message against the issued surface's
 * recorded facts, and `judgeAction` judges it against state rebuilt from this object's own rows, validated first and
 * frozen. A favourable judgment is one input to the commit, never authorization by itself.
 *
 * Never stored, logged or returned: a client's values or field names, an issued literal, the accepted values, a
 * reason string, a tool's free-text input or summary, a private value (decision 182).
 */
import { canonical, confirmationCanonical, shows, visibleText } from "./confirmation";
import { contractFor, type ConfirmationContract } from "./confirmation-contracts";
import { lastWithdrawalGeneration, safetyIssues, withdrawalFor, type AuthorityRecord } from "@dspack-studio/composer-core/authority";
import { deepFreeze, instantiate, judgeAction, judgeSettle, parseActionMessage, PIN_FIELDS, type ActionEvent, type ActionRefusal, type ActionState, type BoundAction, type CompositionDefinition, type Instance, type IssuedSurface, type MessageIssue, type Outcome, type Pins } from "@dspack-studio/composer-core/compositions";
import { evaluateCompletion, type SessionRecord } from "@dspack-studio/composer-core/tasks";
import { callAdapter, type AdapterAnswer, type AdapterEnv, type AdapterOperation } from "./adapter";
import { newId, type AgentPrincipal } from "./directory";
import { sha256Hex, storedDefinition, type Engine } from "./engine";
import { errorClass, log } from "./log";
import { Refusal, type RefusalCode, type RefusalDetail } from "./refusals";
import { check, PROTOCOLS, read, type Protocol, type Scope } from "./schema";
import type { Store, Tx } from "./store";
import { operationEntityJson, stepsFor, taskFor, type ServerTask, type ToolRow, materialOf } from "./tasks";

type Json = Record<string, any>;
type Reader = Pick<Store, "one" | "all"> | Tx;

// ---- Configuration and bounds ---------------------------------------------------------------------------------

/** Durations, each configurable within fixed limits for the synthetic pilot's tests; anything else refuses execution. */
export const EXECUTION_LIMITS = {
  SESSION_TTL_MS: { default: 86_400_000, min: 1_000, max: 86_400_000 },
  SURFACE_TTL_MS: { default: 900_000, min: 1_000, max: 900_000 },
  EXECUTION_LEASE_MS: { default: 30_000, min: 100, max: 300_000 },
  EXECUTION_TIMEOUT_MS: { default: 10_000, min: 50, max: 60_000 },
  EXECUTION_BACKOFF_BASE_MS: { default: 1_000, min: 10, max: 60_000 },
  EXECUTION_BACKOFF_MAX_MS: { default: 3_600_000, min: 10, max: 3_600_000 },
  EXECUTION_FIRST_DISPATCH_MS: { default: 0, min: 0, max: 60_000 },
} as const;
type LimitName = keyof typeof EXECUTION_LIMITS;
export type ExecutionConfig = Record<LimitName, number>;

/** Fixed bounds (decision 184). */
export const BOUNDS = { attempts: 8, duePerAlarm: 5, openPerProject: 100, sessionsPerCredential: 20, recordsPerSession: 200, surfacesPerSession: 200, references: 10, backoffFactor: 4 } as const;

export type ExecutionEnv = AdapterEnv & { [K in LimitName]?: string };

export function executionConfig(env: Partial<Record<LimitName, string>>): ExecutionConfig | null {
  const out = {} as ExecutionConfig;
  for (const [name, spec] of Object.entries(EXECUTION_LIMITS) as Array<[LimitName, { default: number; min: number; max: number }]>) {
    const raw = env[name];
    if (raw === undefined) out[name] = spec.default;
    else if (typeof raw === "string" && /^\d{1,9}$/.test(raw) && Number(raw) >= spec.min && Number(raw) <= spec.max) out[name] = Number(raw);
    else return null;
  }
  return out.EXECUTION_BACKOFF_MAX_MS >= out.EXECUTION_BACKOFF_BASE_MS ? out : null;
}

/**
 * B3 of the S2b review: after an alarm run in which something failed, the next run waits at least this long, doubling
 * with each consecutive failed run up to the maximum, so that a persistent failure never reschedules immediately.
 */
export const RECOVERY = { baseMs: 1_000, maxMs: 60_000 } as const;
export const recoveryFloor = (failedRuns: number) => (failedRuns <= 0 ? 0 : Math.min(RECOVERY.baseMs * 2 ** (failedRuns - 1), RECOVERY.maxMs));

export const executionBackoff = (cfg: ExecutionConfig, attempts: number) => Math.min(cfg.EXECUTION_BACKOFF_BASE_MS * BOUNDS.backoffFactor ** Math.max(0, attempts - 1), cfg.EXECUTION_BACKOFF_MAX_MS);

/** A commitment key: the server's surface id, the declared action and the issued component (composer-core idempotencyKey). */
export const COMMITMENT_KEY = /^surface-[0-9a-f]{32}\/[a-z][a-z0-9_]{0,63}\/[A-Za-z0-9_-]{1,128}$/;

// ---- Rows -----------------------------------------------------------------------------------------------------

export interface CredentialRow {
  credential_id: string;
  audience_id: string;
  scopes_json: string;
  expires_at_ms: number;
}
export interface DefinitionRow {
  composition: string;
  version: number;
  definition_sha256: string;
  definition_json: string;
}
export interface PublicationRow {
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
interface SessionRow {
  session_id: string;
  credential_id: string;
  audience_id: string;
  message_version: Protocol;
  task_id: string | null;
  task_version: number | null;
  toolchain_epoch: number;
  created_seq: number;
  expires_at_ms: number;
  ended_seq: number | null;
}
interface ReferenceRow {
  session_id: string;
  ordinal: number;
  composition: string;
  version: number;
  definition_sha256: string;
  publication_id: string;
  step: string | null;
}
interface SurfaceRow {
  surface_id: string;
  session_id: string;
  ordinal: number;
  composition: string;
  version: number;
  definition_sha256: string;
  message_version: Protocol;
  envelope: string;
  catalog_id: string;
  approval_id: string;
  approval_generation: number;
  publication_id: string;
  toolchain_epoch: number;
  issued_generation: number;
  pins_json: string;
  state_id: string;
  step: string | null;
  actions_json: string;
  inputs_json: string;
  issued_seq: number;
  expires_at_ms: number;
  replaced_seq: number | null;
}
interface CommitmentRow {
  key: string;
  operation_id: string;
  attempt: number;
  session_id: string;
  surface_id: string;
  credential_id: string;
  composition: string;
  version: number;
  definition_sha256: string;
  approval_id: string;
  message_version: string;
  action: string;
  component_id: string;
  adapter: string;
  status: Outcome;
  accepted_seq: number;
}
interface OutboxRow {
  key: string;
  adapter: string;
  state: "queued" | "invoking" | "scheduled" | "done" | "dead";
  attempts: number;
  next_attempt_ms: number;
  lease_until_ms: number | null;
  last_code: string | null;
}

const SESSION_COLS = `session_id, credential_id, audience_id, message_version, task_id, task_version, toolchain_epoch, created_seq, expires_at_ms, ended_seq`;
const SURFACE_COLS = `surface_id, session_id, ordinal, composition, version, definition_sha256, message_version, envelope, catalog_id, approval_id, approval_generation, publication_id, toolchain_epoch, issued_generation, pins_json, state_id, step, actions_json, inputs_json, issued_seq, expires_at_ms, replaced_seq`;
const COMMITMENT_COLS = `key, operation_id, attempt, session_id, surface_id, credential_id, composition, version, definition_sha256, approval_id, message_version, action, component_id, adapter, status, accepted_seq`;
export const PUBLICATION_COLS = `publication_id, composition, version, definition_sha256, message_version, approval_id, approval_generation, audience_id, toolchain_epoch, seq, revoked_seq, revoke_reason`;
const TOOL_COLS = `id, session_id, tool, ok, code, output_json, entity_key, commitment_key, seq`;

/** The gates every agent operation passes, as agent/discovery.ts uses them (S3). */
export type Gate = Pick<Execution, "authenticateFirst" | "decide">;

/**
 * The scopes carrying a declared task out needs, by the execution routes' own checks below (S3 remediation): `session`
 * to open its session, issue its surfaces, call its tools and read its records, and `act` to relay its actions, the
 * consequential one among them. The discover scope implies neither.
 */
export function scopesFor(task: ServerTask): Scope[] {
  const needs: Scope[] = ["session"];
  if (Object.values(task.contract.steps).some((s) => s.actions.length > 0)) needs.push("act");
  return needs;
}

/** What the execution layer needs from the object (project.ts). */
export interface Core {
  store: Store;
  engine: Engine;
  env: ExecutionEnv;
  bound(): { tenantId: string; projectId: string } | null;
  seenEpoch(r: Reader): number;
  nextSequence(tx: Tx): number;
  counters(r: Reader): { generation: number; sequence: number };
  observeToolchain(a: AgentPrincipal): void;
  authenticate(r: Reader, a: AgentPrincipal): CredentialRow;
  definitionRow(r: Reader, composition: string, version: number): DefinitionRow | undefined;
  record(r: Reader): AuthorityRecord;
  standing(r: Reader, row: DefinitionRow, protocol: Protocol, pins: string): { state: string; approvalId?: string; generation?: number };
  publicationState(r: Reader, pub: PublicationRow, pins: string): "live" | "revoked" | "void";
  setAlarm(at: number): Promise<void>;
  /** A person's audit row, for an actor recorded earlier (a settlement intent finalized later). */
  auditPerson(tx: Tx, personId: string, op: string, subject: string, outcome: string): void;
}

export const pinsText = (p: Pins) => JSON.stringify(Object.fromEntries(PIN_FIELDS.map((k) => [k, p[k]])));

// ---- Strict reading of stored records (decision 181) ------------------------------------------------------------

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
class Corrupt extends Error {}
function corrupt(what: string): never {
  throw new Corrupt(what);
}

/** A pin record from storage: every field present, of its type and format, in a supported A2UI version. */
function pinsFrom(text: string): Pins {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    corrupt("pins");
  }
  if (!isObject(v) || Object.keys(v).length !== PIN_FIELDS.length) corrupt("pins");
  const p = v as Json;
  for (const k of ["contractSha256", "profileSha256", "toolchainSha256", "interactionSha256", "compositionSha256"]) if (typeof p[k] !== "string" || !/^[0-9a-f]{64}$/.test(p[k])) corrupt("pins");
  if (typeof p.composition !== "string" || !Number.isSafeInteger(p.version) || p.version < 1 || !(PROTOCOLS as readonly unknown[]).includes(p.messageVersion)) corrupt("pins");
  return deepFreeze({ ...p }) as unknown as Pins;
}

function actionsFrom(text: string): BoundAction[] {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    corrupt("actions");
  }
  if (!Array.isArray(v) || v.length > 200) corrupt("actions");
  return (v as unknown[]).map((a: unknown) => {
    if (!isObject(a) || typeof a.name !== "string" || typeof a.componentId !== "string" || typeof a.consequential !== "boolean" || !isObject(a.payload) || !Array.isArray(a.carries) || !a.carries.every((c: unknown) => typeof c === "string")) corrupt("actions");
    for (const x of Object.values(a.payload as Json)) if (!["string", "number", "boolean"].includes(typeof x)) corrupt("actions");
    return { name: a.name, componentId: a.componentId, payload: { ...(a.payload as Json) }, carries: [...(a.carries as string[])], consequential: a.consequential } as BoundAction;
  });
}


// ---- What a refusal carries ---------------------------------------------------------------------------------

/** The judgment's refusal as an agent receives it: the code and the allowlisted detail only. */
function refusalOf(r: ActionRefusal, own: (key: string) => boolean): Refusal {
  switch (r.code) {
    case "stale":
      return new Refusal("stale", [], 0, { reason: "surface" });
    case "duplicate":
      return new Refusal("duplicate", [], 0, { reason: r.reason, ...(own(r.key) ? { key: r.key, status: r.status } : {}) });
    case "locked":
      return new Refusal("locked", [], 0, own(r.key) ? { key: r.key, status: r.status } : {});
    case "withdrawn":
      return new Refusal("withdrawn", [], 0, { reason: r.reason });
    case "needs-recheck":
      return new Refusal("needs-recheck", [], 0, { reason: r.reason });
    case "needs-confirmation":
      return new Refusal("needs-confirmation");
    case "unauthorized":
      return new Refusal("unauthorized");
    case "payload-mismatch":
      // Never the issued literal (`expected`), never the client's keys.
      return new Refusal("payload-mismatch", [], 0, { reason: r.reason });
    case "invalid-input":
      return new Refusal("invalid-input", [], 0, { inputs: r.issues.map((i) => ({ ...i })) as RefusalDetail["inputs"] });
  }
}

function messageRefusal(issue: MessageIssue): Refusal {
  return new Refusal(issue.code, [], 0, { reason: issue.reason, ...("field" in issue ? { field: issue.field } : {}), ...("count" in issue ? { count: issue.count } : {}) });
}

/** Whether an expanded instance would put a private value on screen (O7, decision 177): declared or drawn as a password. */
export function privateInInstance(instance: Pick<Instance, "inputs" | "expansion">): boolean {
  if (instance.inputs.some((i) => i.sensitive)) return true;
  let found = false;
  const visit = (n: unknown) => {
    if (found || !n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(visit);
    const o = n as Json;
    if (o.component === "text-input" && isObject(o.props) && o.props.type === "password") found = true;
    for (const v of Object.values(o)) if (typeof v === "object") visit(v);
  };
  visit(instance.expansion);
  return found;
}

const catalogOf = (messages: Json[]): string | undefined => {
  for (const m of messages) {
    const id = (m as { createSurface?: { catalogId?: unknown } }).createSurface?.catalogId;
    if (typeof id === "string") return id;
  }
  return undefined;
};

type AgentResult<T> = { result: T } | { refusal: Refusal };

export class Execution {
  constructor(private readonly core: Core) {}

  /** Rows whose processing threw in the current alarm run (B3): the run's re-arm then keeps a recovery floor. */
  private rowFailures = 0;

  /** The failures since the last call, and reset: the alarm reads it once per run. */
  takeFailures(): number {
    const n = this.rowFailures;
    this.rowFailures = 0;
    return n;
  }

  private get store() {
    return this.core.store;
  }

  private config(): ExecutionConfig {
    const c = executionConfig(this.core.env);
    if (!c) throw new Refusal("authority-unavailable");
    return c;
  }

  // ---- The commit every agent operation goes through ------------------------------------------------------

  private audit(tx: Tx, credentialId: string | null, op: string, sessionId: string | null, subject: string | null, outcome: string): void {
    tx.run(`INSERT INTO agent_audit (at, credential_id, op, session_id, subject_id, outcome_code, generation, toolchain_epoch) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, new Date().toISOString(), credentialId, op, sessionId, subject, outcome, this.core.counters(tx).generation, this.core.seenEpoch(tx));
  }

  /**
   * Authenticate, then the scope. A refused scope is audited and answered as a value, so that the commit recording it
   * completes (a refusal thrown inside the commit would roll its own audit row back); the caller throws it afterwards.
   * An unauthenticated principal throws here and writes nothing.
   */
  private standing(tx: Tx, a: AgentPrincipal, scope: Scope | null, op: string, sessionId: string | null): CredentialRow | Refusal {
    const c = this.core.authenticate(tx, a);
    if (scope !== null && !(JSON.parse(c.scopes_json) as string[]).includes(scope)) {
      this.audit(tx, c.credential_id, op, sessionId, null, "forbidden");
      return new Refusal("forbidden");
    }
    return c;
  }

  /** The same, inside a commit that goes on to read: the scope was already decided, and recorded, by authenticateFirst. */
  private principal(tx: Tx, a: AgentPrincipal, scope: Scope | null, op: string, sessionId: string | null): CredentialRow {
    const c = this.standing(tx, a, scope, op, sessionId);
    if (c instanceof Refusal) throw c;
    return c;
  }

  /**
   * One agent commit. `check` reads and may throw a refusal (audited, nothing else written); `apply` writes and returns
   * a result or a refusal it has recorded (an action's code-only record). Unauthenticated principals write nothing.
   * The one gate for every agent operation, discovery's included (agent/discovery.ts, S3).
   */
  decide<T>(a: AgentPrincipal, scope: Scope | null, op: string, sessionId: string | null, check: (tx: Tx, c: CredentialRow) => unknown, apply: (tx: Tx, c: CredentialRow, checked: any) => AgentResult<T> & { subject?: string; outcome?: string }): T {
    let audited: Refusal | null = null;
    const out = this.store.commit((tx): AgentResult<T> => {
      const c = this.standing(tx, a, scope, op, sessionId);
      if (c instanceof Refusal) return { refusal: c };
      let checked: unknown;
      try {
        checked = check(tx, c);
      } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        this.audit(tx, c.credential_id, op, sessionId, null, error.code);
        audited = error;
        return { refusal: error };
      }
      const r = apply(tx, c, checked);
      // What happened, never "ok" for something that did not: a refusal's code, or the operation's own outcome.
      this.audit(tx, c.credential_id, op, sessionId, r.subject ?? null, "refusal" in r ? r.refusal.code : (r.outcome ?? "ok"));
      return r;
    });
    if ("refusal" in out) {
      log("refused", { op, code: out.refusal.code, projectId: a.projectId });
      throw out.refusal;
    }
    void audited;
    return out.result;
  }

  /** Before anything is read or prepared: the principal authenticates. A principal without standing learns nothing. */
  authenticateFirst(a: AgentPrincipal, scope: Scope | null, op: string): void {
    this.core.observeToolchain(a);
    const c = this.store.commit((tx) => this.standing(tx, a, scope, op, null));
    if (c instanceof Refusal) {
      log("refused", { op, code: c.code, projectId: a.projectId });
      throw c;
    }
  }

  private sessionRow(r: Reader, id: string): SessionRow | undefined {
    return r.one<SessionRow>(`SELECT ${SESSION_COLS} FROM sessions WHERE session_id = ?`, id);
  }

  /** The credential's own session, whatever its state: unknown to any other credential. */
  private owned(r: Reader, c: CredentialRow, id: string | undefined): SessionRow {
    const s = id ? this.sessionRow(r, id) : undefined;
    if (!s || s.credential_id !== c.credential_id || s.audience_id !== c.audience_id) throw new Refusal("unknown", [{ field: "session", code: "unknown" }]);
    return s;
  }

  /** The credential's own session, live now: not ended, not expired, of the current toolchain epoch. */
  private live(r: Reader, c: CredentialRow, id: string | undefined): SessionRow {
    const s = this.owned(r, c, id);
    if (s.ended_seq !== null) throw new Refusal("expired", [], 0, { reason: "ended" });
    if (Date.now() >= s.expires_at_ms) throw new Refusal("expired", [], 0, { reason: "session" });
    if (s.toolchain_epoch !== this.core.seenEpoch(r)) throw new Refusal("expired", [], 0, { reason: "toolchain" });
    return s;
  }

  private publication(r: Reader, id: string): PublicationRow | undefined {
    return r.one<PublicationRow>(`SELECT ${PUBLICATION_COLS} FROM publications WHERE publication_id = ?`, id);
  }

  /** A stored definition, its hash recomputed from its stored text (AUTH-3). */
  private async definition(composition: string, version: number, sha?: string): Promise<{ row: DefinitionRow; definition: CompositionDefinition }> {
    const row = this.core.definitionRow(this.store, composition, version);
    if (!row) throw new Refusal("unknown", [{ field: "references", code: "unknown" }]);
    const stored = await storedDefinition(row.definition_json);
    if (stored.sha256 !== row.definition_sha256) {
      log("error", { errorClass: "StoredHashMismatch" });
      throw new Refusal("authority-unavailable");
    }
    if (sha !== undefined && sha !== row.definition_sha256) throw new Refusal("altered", [{ field: "definitionSha256", code: "mismatch" }]);
    return { row, definition: stored.definition };
  }

  // ---- Versions and catalogs (any scope) ------------------------------------------------------------------

  versions(a: AgentPrincipal) {
    this.authenticateFirst(a, null, "agent.versions");
    return { interface: "composer.agent-interface/1", authority: "server", protocolVersions: [...PROTOCOLS], default: "0.9.1" };
  }

  catalog(a: AgentPrincipal, protocol: Protocol) {
    this.authenticateFirst(a, null, "agent.catalog");
    return { protocolVersion: protocol, catalog: this.core.engine.governors[protocol].catalog(protocol as never) };
  }

  // ---- Sessions (session scope) ---------------------------------------------------------------------------

  async openSession(a: AgentPrincipal, raw: unknown) {
    const op = "session.open";
    this.authenticateFirst(a, "session", op);
    // The barrier, before anything is prepared; the commit checks it again.
    if (a.toolchain.transition) throw new Refusal("authority-unavailable");
    const cfg = this.config();
    const b = read<{ protocolVersion: Protocol; references: unknown; task?: unknown }>(raw, { protocolVersion: check.protocol, references: (v) => (!Array.isArray(v) ? "type" : v.length < 1 || v.length > BOUNDS.references ? "range" : null) }, { task: check.obj });
    const refs = (b.references as unknown[]).map((r, i) => {
      try {
        return read<{ composition: string; version: number; definitionSha256: string }>(r, { composition: check.composition, version: check.version, definitionSha256: check.sha });
      } catch {
        throw new Refusal("invalid-request", [{ field: `references`, code: "format" }], 0, { count: i });
      }
    });
    if (new Set(refs.map((r) => `${r.composition}@${r.version}`)).size !== refs.length) throw new Refusal("invalid-request", [{ field: "references", code: "unexpected" }]);
    let task: ServerTask | null = null;
    if (b.task !== undefined) {
      const t = read<{ id: string; version: number }>(b.task, { id: check.composition, version: check.version });
      task = taskFor(t.id, t.version);
      if (!task) throw new Refusal("unknown", [{ field: "task", code: "unknown" }]);
    }
    // Prepare: each exact reference, its stored definition, its current pins, and O7 on its declarations.
    const prepared: Array<{ ref: (typeof refs)[number]; row: DefinitionRow; definition: CompositionDefinition; pins: string }> = [];
    for (const ref of refs) {
      const { row, definition } = await this.definition(ref.composition, ref.version, ref.definitionSha256);
      if (definition.inputs.some((i) => i.sensitive)) throw new Refusal("private-input-unsupported", [{ field: "references", code: "private-unmasked" }]);
      if (safetyIssues(definition).length > 0) throw new Refusal("unsafe", [{ field: "references", code: "unexpected" }]);
      prepared.push({ ref, row, definition, pins: pinsText(await this.core.engine.currentPins(definition, b.protocolVersion)) });
    }
    const steps = task ? stepsFor(task, prepared) : prepared.map(() => "");
    return this.decide(
      a,
      "session",
      op,
      null,
      (tx, c) => {
        if (a.toolchain.transition) throw new Refusal("authority-unavailable");
        const open = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM sessions WHERE credential_id = ? AND ended_seq IS NULL AND expires_at_ms > ?`, c.credential_id, Date.now())!.n;
        if (open >= BOUNDS.sessionsPerCredential) throw new Refusal("capacity", [], 0, { reason: "session" });
        // Each reference: unchanged, and published to this credential's audience in this A2UI version, standing now.
        return prepared.map((p) => {
          const row = this.core.definitionRow(tx, p.ref.composition, p.ref.version);
          if (!row || row.definition_sha256 !== p.row.definition_sha256) throw new Refusal("altered", [{ field: "references", code: "mismatch" }]);
          const pubs = tx.all<PublicationRow>(`SELECT ${PUBLICATION_COLS} FROM publications WHERE composition = ? AND version = ? AND message_version = ? AND audience_id = ? AND revoked_seq IS NULL ORDER BY seq DESC`, row.composition, row.version, b.protocolVersion, c.audience_id);
          const live = pubs.find((pub) => this.core.publicationState(tx, pub, p.pins) === "live");
          if (!live) throw new Refusal("not-published", [{ field: "references", code: "unknown" }]);
          return live.publication_id;
        });
      },
      (tx, c, publicationIds: string[]) => {
        const sessionId = newId();
        const seq = this.core.nextSequence(tx);
        const expires = Math.min(Date.now() + cfg.SESSION_TTL_MS, c.expires_at_ms);
        tx.run(`INSERT INTO sessions (session_id, credential_id, audience_id, message_version, task_id, task_version, toolchain_epoch, created_seq, expires_at_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, sessionId, c.credential_id, c.audience_id, b.protocolVersion, task?.contract.id ?? null, task?.contract.version ?? null, this.core.seenEpoch(tx), seq, expires);
        prepared.forEach((p, i) => tx.run(`INSERT INTO session_references (session_id, ordinal, composition, version, definition_sha256, publication_id, step) VALUES (?, ?, ?, ?, ?, ?, ?)`, sessionId, i + 1, p.ref.composition, p.ref.version, p.row.definition_sha256, publicationIds[i]!, steps[i] || null));
        return {
          subject: sessionId,
          result: { sessionId, protocolVersion: b.protocolVersion, expiresAt: expires, task: task ? { id: task.contract.id, version: task.contract.version } : null, references: prepared.map((p, i) => ({ composition: p.ref.composition, version: p.ref.version, definitionSha256: p.row.definition_sha256, step: steps[i] || null })) },
        };
      },
    );
  }

  endSession(a: AgentPrincipal, sessionId: string | undefined) {
    const op = "session.end";
    this.authenticateFirst(a, "session", op);
    return this.decide(
      a,
      "session",
      op,
      sessionId ?? null,
      (tx, c) => this.owned(tx, c, sessionId),
      (tx, _c, s: SessionRow) => {
        if (s.ended_seq !== null) return { subject: s.session_id, result: { sessionId: s.session_id, ended: true, changed: false } };
        const seq = this.core.nextSequence(tx);
        tx.run(`UPDATE sessions SET ended_seq = ?, end_code = 'ended' WHERE session_id = ?`, seq, s.session_id);
        return { subject: s.session_id, result: { sessionId: s.session_id, ended: true, changed: true } };
      },
    );
  }

  // ---- Surfaces (session scope) ---------------------------------------------------------------------------

  async issueSurface(a: AgentPrincipal, sessionId: string | undefined, raw: unknown) {
    const op = "surface.issue";
    this.authenticateFirst(a, "session", op);
    if (a.toolchain.transition) throw new Refusal("authority-unavailable");
    const cfg = this.config();
    const b = read<{ reference: unknown; data?: Json; state?: string; parameters?: Json }>(raw, { reference: check.obj }, { data: check.obj, state: (v) => (typeof v === "string" && /^[a-z][a-z0-9-]{0,39}$/.test(v) ? null : "format"), parameters: check.obj });
    const ref = read<{ composition: string; version: number; definitionSha256: string }>(b.reference, { composition: check.composition, version: check.version, definitionSha256: check.sha });
    // Prepare: the session's own reference, its stored definition and pins, and the governed instance (O7 on it).
    const pre = this.store.commit((tx) => {
      const c = this.principal(tx, a, "session", op, sessionId ?? null);
      const s = this.live(tx, c, sessionId);
      const r = tx.one<ReferenceRow>(`SELECT session_id, ordinal, composition, version, definition_sha256, publication_id, step FROM session_references WHERE session_id = ? AND composition = ? AND version = ?`, s.session_id, ref.composition, ref.version);
      if (!r || r.definition_sha256 !== ref.definitionSha256) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }]);
      return { s, r };
    });
    const { row, definition } = await this.definition(ref.composition, ref.version, ref.definitionSha256);
    const protocol = pre.s.message_version;
    const pins = pinsText(await this.core.engine.currentPins(definition, protocol));
    // Before the engine runs: the publication the session was opened under still stands (the commit checks it again).
    const bound = this.publication(this.store, pre.r.publication_id);
    if (!bound || this.core.publicationState(this.store, bound, pins) !== "live") throw new Refusal("not-published");
    const surfaceId = `surface-${newId()}`;
    /** The governed instance for this input, with the checks every issued surface passes. */
    const emit = async (input: { data?: Json; state?: string; parameters?: Json }) => {
      const made = await instantiate(this.core.engine.governors[protocol], definition, { surfaceId, ...(input.data ? { data: input.data } : {}), ...(input.state ? { state: input.state } : {}), ...(input.parameters ? { parameters: input.parameters } : {}) });
      // The engine's reason text is dropped here: a stage code only.
      if (!made.ok) throw new Refusal(made.stage as RefusalCode);
      const instance = made.instance;
      if (privateInInstance(instance)) throw new Refusal("private-input-unsupported");
      const envelope = (instance.messages[0] as { version?: unknown } | undefined)?.version;
      const catalogId = catalogOf(instance.messages);
      if (typeof envelope !== "string" || typeof catalogId !== "string" || pinsText(instance.pins) !== pins) throw new Refusal("authority-unavailable");
      return { instance, envelope, catalogId };
    };
    let { instance, envelope, catalogId } = await emit(b);
    const identityOf = () => ({ surfaceId, composition: ref.composition, version: ref.version, definitionSha256: row.definition_sha256, state: instance.state });
    // B2: a surface carrying any consequential action is a confirmation surface. It is issued only under a reviewed
    // confirmation contract for exactly this task, definition and state (confirmation-contracts.ts), and only from what
    // the server's records say.
    const task = taskFor(pre.s.task_id, pre.s.task_version);
    const contractQuery = { task: task ? { id: task.contract.id, version: task.contract.version, action: task.operation.action } : null, composition: ref.composition, version: ref.version, definitionSha256: row.definition_sha256, actions: definition.actions, state: instance.state };
    let contract: ConfirmationContract | null = null;
    let confirmation: { canonical: string; sha256: string } | null = null;
    if (instance.actions.some((x) => x.consequential)) {
      contract = contractFor(contractQuery);
      if (!task || !contract) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }], 0, { reason: "contract" });
      // No parameters, and no data but the contract's: its material data and the context its template never reads.
      if (b.parameters && Object.keys(b.parameters).length > 0) throw new Refusal("ineligible", [{ field: "parameters", code: "unexpected" }], 0, { reason: "contract" });
      const allowed = [...contract.material, ...contract.context];
      if (Object.keys(b.data ?? {}).some((k) => !allowed.includes(k))) throw new Refusal("ineligible", [{ field: "data", code: "unexpected" }], 0, { reason: "contract" });
      const c = task.operation.confirm(this.store, { sessionId: pre.s.session_id, issuedSeq: Number.MAX_SAFE_INTEGER });
      if ("refusal" in c) throw new Refusal("ineligible", [], 0, { reason: c.refusal });
      // The task's snapshot supplies exactly the contract's material data.
      if (canonical(Object.keys(c.snapshot.data).sort()) !== canonical([...contract.material].sort())) throw new Refusal("authority-unavailable");
      // The agent's data states exactly the server's material data; the agent never determines what is confirmed.
      if (Object.entries(c.snapshot.data).some(([k, v]) => canonical(b.data?.[k]) !== canonical(v))) throw new Refusal("ineligible", [{ field: "data", code: "mismatch" }], 0, { reason: "confirmation" });
      // The surface a person sees is built again from the server's own values, in the contract's state.
      const context = Object.fromEntries(Object.entries(b.data ?? {}).filter(([k]) => contract!.context.includes(k)));
      ({ instance, envelope, catalogId } = await emit({ data: { ...context, ...structuredClone(c.snapshot.data) }, state: contract.state }));
      if (contractFor({ ...contractQuery, state: instance.state }) !== contract) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }], 0, { reason: "contract" });
      // A consistency check only (confirmation.ts): each material detail appears somewhere in the emitted strings.
      const text = visibleText(instance.messages);
      if (c.snapshot.shown.some((t) => !shows(text, t))) throw new Refusal("ineligible", [{ field: "reference", code: "mismatch" }], 0, { reason: "confirmation" });
      const canon = confirmationCanonical(task, contract, identityOf(), c.snapshot);
      confirmation = { canonical: canon, sha256: await sha256Hex(canon) };
    }
    const identity = identityOf();
    return this.decide(
      a,
      "session",
      op,
      sessionId ?? null,
      (tx, c) => {
        if (a.toolchain.transition) throw new Refusal("authority-unavailable");
        const s = this.live(tx, c, sessionId);
        const r = tx.one<ReferenceRow>(`SELECT session_id, ordinal, composition, version, definition_sha256, publication_id, step FROM session_references WHERE session_id = ? AND composition = ? AND version = ?`, s.session_id, ref.composition, ref.version);
        const current = this.core.definitionRow(tx, ref.composition, ref.version);
        if (!r || !current || current.definition_sha256 !== row.definition_sha256) throw new Refusal("ineligible", [{ field: "reference", code: "unknown" }]);
        // The publication the session was opened under, standing now: never another, never revived.
        const pub = this.publication(tx, r.publication_id);
        if (!pub || this.core.publicationState(tx, pub, pins) !== "live") throw new Refusal("not-published");
        const shown = tx.one<SurfaceRow>(`SELECT ${SURFACE_COLS} FROM surfaces WHERE session_id = ? AND replaced_seq IS NULL`, s.session_id);
        if (shown && tx.one(`SELECT 1 AS x FROM commitments WHERE surface_id = ? AND status IN ('pending', 'unknown')`, shown.surface_id)) throw new Refusal("outcome-pending");
        const count = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM surfaces WHERE session_id = ?`, s.session_id)!.n;
        if (count >= BOUNDS.surfacesPerSession) throw new Refusal("capacity", [], 0, { reason: "surface" });
        if (confirmation) {
          // The records may have changed since the preparation: the snapshot is derived again, here, and must be the same.
          const c = task!.operation.confirm(tx, { sessionId: s.session_id, issuedSeq: Number.MAX_SAFE_INTEGER });
          if ("refusal" in c) throw new Refusal("ineligible", [], 0, { reason: c.refusal });
          if (confirmationCanonical(task!, contract!, identity, c.snapshot) !== confirmation.canonical) throw new Refusal("ineligible", [], 0, { reason: "confirmation" });
        }
        return { s, r, pub, count };
      },
      (tx, _c, k: { s: SessionRow; r: ReferenceRow; pub: PublicationRow; count: number }) => {
        const seq = this.core.nextSequence(tx);
        tx.run(`UPDATE surfaces SET replaced_seq = ? WHERE session_id = ? AND replaced_seq IS NULL`, seq, k.s.session_id);
        const expires = Math.min(Date.now() + cfg.SURFACE_TTL_MS, k.s.expires_at_ms);
        const actions = instance.actions.map((x) => ({ name: x.name, componentId: x.componentId, payload: { ...x.payload }, carries: [...x.carries], consequential: x.consequential }));
        const inputs = instance.inputs.map((i) => ({ name: i.name, componentId: i.componentId, sensitive: i.sensitive }));
        tx.run(
          `INSERT INTO surfaces (${SURFACE_COLS}, emitted_sha256, confirmation_json, confirmation_sha256) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
          surfaceId,
          k.s.session_id,
          k.count + 1,
          ref.composition,
          ref.version,
          row.definition_sha256,
          protocol,
          envelope,
          catalogId,
          k.pub.approval_id,
          k.pub.approval_generation,
          k.pub.publication_id,
          this.core.seenEpoch(tx),
          this.core.counters(tx).generation,
          pins,
          instance.state,
          k.r.step,
          JSON.stringify(actions),
          JSON.stringify(inputs),
          seq,
          expires,
          instance.emittedSha256,
          confirmation?.canonical ?? null,
          confirmation?.sha256 ?? null,
        );
        return {
          subject: surfaceId,
          result: {
            surfaceId,
            protocolVersion: protocol,
            state: instance.state,
            expiresAt: expires,
            messages: instance.messages,
            // The expected actions, by declared name and issued component: never a value.
            actions: instance.actions.map((x) => ({ name: x.name, componentId: x.componentId, consequential: x.consequential, sends: Object.keys(x.payload), carries: [...x.carries] })),
          },
        };
      },
    );
  }

  // ---- Tools (session scope) ------------------------------------------------------------------------------

  async callTool(a: AgentPrincipal, sessionId: string | undefined, toolName: string | undefined, raw: unknown) {
    const op = "tool.call";
    this.authenticateFirst(a, "session", op);
    const s0 = this.store.commit((tx) => this.live(tx, this.principal(tx, a, "session", op, sessionId ?? null), sessionId));
    const task = taskFor(s0.task_id, s0.task_version);
    const tool = task && toolName ? task.tools[toolName] : undefined;
    if (!tool) throw new Refusal("unknown", [{ field: "tool", code: "unknown" }]);
    const input = read<Json>(raw ?? {}, tool.input.required, tool.input.optional);
    // Every task tool writes a record a later step depends on (a search, a hold and its booking intent, a check), so
    // a tool call needs what a surface needs: each publication the session was opened under, standing now. The pins
    // are prepared here; the commit checks the standing. Reading a commitment, completeness, ending the session and a
    // person's settlement do not depend on it.
    const pinsFor = new Map<string, string>();
    for (const r of this.store.all<ReferenceRow>(`SELECT session_id, ordinal, composition, version, definition_sha256, publication_id, step FROM session_references WHERE session_id = ? ORDER BY ordinal`, s0.session_id)) {
      const { definition } = await this.definition(r.composition, r.version, r.definition_sha256);
      pinsFor.set(r.publication_id, pinsText(await this.core.engine.currentPins(definition, s0.message_version)));
    }
    let snapshot: { converted: string[] } | null = null;
    if (tool.reads) {
      const bound = this.core.bound()!;
      try {
        const st = await callAdapter(this.core.env, bound.tenantId, bound.projectId, tool.reads, { op: "state" });
        if (!Array.isArray((st as Json).converted)) throw new Error("state");
        snapshot = { converted: ((st as Json).converted as unknown[]).filter((x): x is string => typeof x === "string") };
      } catch (error) {
        log("error", { op, errorClass: errorClass(error) });
        throw new Refusal("authority-unavailable");
      }
    }
    return this.decide(
      a,
      "session",
      op,
      sessionId ?? null,
      (tx, c) => {
        const s = this.live(tx, c, sessionId);
        const n = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM tool_records WHERE session_id = ?`, s.session_id)!.n;
        if (n >= BOUNDS.recordsPerSession) throw new Refusal("capacity", [], 0, { reason: "session" });
        for (const r of tx.all<{ publication_id: string }>(`SELECT publication_id FROM session_references WHERE session_id = ?`, s.session_id)) {
          const pub = this.publication(tx, r.publication_id);
          if (!pub || this.core.publicationState(tx, pub, pinsFor.get(r.publication_id) ?? "") !== "live") throw new Refusal("not-published");
        }
        return s;
      },
      (tx, _c, s: SessionRow) => {
        const seq = this.core.nextSequence(tx);
        const records = tx.all<ToolRow>(`SELECT ${TOOL_COLS} FROM tool_records WHERE session_id = ? AND commitment_key IS NULL ORDER BY seq, id`, s.session_id);
        const r = tool.run({ input, records, adapter: snapshot, tx, sessionId: s.session_id, seq, newId, today: new Date().toISOString().slice(0, 10) });
        tx.run(`INSERT INTO tool_records (session_id, tool, ok, code, output_json, entity_key, commitment_key, seq) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`, s.session_id, tool.name, r.ok ? 1 : 0, r.ok ? null : r.code, JSON.stringify(r.ok ? r.output : {}), r.ok ? (r.entityKey ?? null) : null, seq);
        return { subject: tool.name, outcome: r.ok ? "ok" : r.code, result: r.ok ? { tool: tool.name, ok: true, result: r.answer } : { tool: tool.name, ok: false, code: r.code } };
      },
    );
  }

  // ---- Actions (act scope) --------------------------------------------------------------------------------

  /** The state judgeAction reads, rebuilt from this object's rows, validated, and frozen (decision 181). */
  private stateFor(tx: Tx, surface: SurfaceRow, definition: CompositionDefinition, governed: Pins, session: SessionRow): { issued: IssuedSurface; state: ActionState } {
    const row = this.core.definitionRow(tx, surface.composition, surface.version);
    if (!row || row.definition_sha256 !== surface.definition_sha256) corrupt("definition");
    const record = this.core.record(tx);
    const ref = { id: surface.composition, version: surface.version };
    const open = tx.one<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE surface_id = ?`, surface.surface_id);
    const standing = this.core.standing(tx, row!, surface.message_version, pinsText(governed));
    // The surface's own approval must exist and be a complete pin record, whether or not it still stands.
    const own = tx.one<{ pins_json: string }>(`SELECT pins_json FROM approvals WHERE approval_id = ?`, surface.approval_id);
    if (!own) corrupt("approval");
    const ownPins = pinsFrom(own!.pins_json);
    const approval: Pins | null = standing.state === "approved" && standing.approvalId === surface.approval_id ? ownPins : null;
    const commitments = tx.all<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE session_id = ?`, session.session_id);
    const withdrawn = withdrawalFor(record, ref, surface.definition_sha256) !== undefined;
    const shownBeforeWithdrawal = surface.issued_generation < lastWithdrawalGeneration(record, ref, surface.definition_sha256);
    if (typeof withdrawn !== "boolean" || typeof shownBeforeWithdrawal !== "boolean") corrupt("boolean");
    const facts = (c: CommitmentRow) => ({ key: c.key, composition: c.composition, action: c.action, componentId: c.component_id, status: c.status });
    const issued: IssuedSurface = deepFreeze({ surfaceId: surface.surface_id, composition: surface.composition, pins: pinsFrom(surface.pins_json), actions: actionsFrom(surface.actions_json) });
    const state: ActionState = deepFreeze({
      definition: structuredClone({ id: definition.id, version: definition.version, actions: definition.actions, inputs: definition.inputs }),
      open: open ? facts(open) : null,
      withdrawn,
      shownBeforeWithdrawal,
      approval,
      governed: pinsFrom(pinsText(governed)),
      commitments: commitments.map(facts),
    });
    return { issued, state };
  }

  async submitAction(a: AgentPrincipal, sessionId: string | undefined, message: unknown) {
    const op = "action.submit";
    this.authenticateFirst(a, "act", op);
    const cfg = this.config();
    // Prepare: the session's current surface, as recorded; the message read against it; what the judgment needs.
    const pre = this.store.commit((tx) => {
      const c = this.principal(tx, a, "act", op, sessionId ?? null);
      const s = this.live(tx, c, sessionId);
      return { s, current: tx.one<SurfaceRow>(`SELECT ${SURFACE_COLS} FROM surfaces WHERE session_id = ? AND replaced_seq IS NULL`, s.session_id) };
    });
    const parsed = parseActionMessage(message, pre.current ? { surfaceId: pre.current.surface_id, envelope: pre.current.envelope, catalogId: pre.current.catalog_id } : null);
    let prepared: { definition: CompositionDefinition; governed: Pins; operation?: { id: string; entity: string; details: Json }; confirmation?: { json: string; sha256: string } } | null = null;
    const event: ActionEvent | null = parsed.ok ? parsed.event : null;
    const task = taskFor(pre.s.task_id, pre.s.task_version);
    if (event && pre.current && event.surfaceId === pre.current.surface_id) {
      const { definition } = await this.definition(pre.current.composition, pre.current.version, pre.current.definition_sha256);
      const governed = await this.core.engine.currentPins(definition, pre.current.message_version);
      prepared = { definition, governed };
      const bound = (() => {
        try {
          return actionsFrom(pre.current!.actions_json).find((x) => x.name === event.name && x.componentId === event.sourceComponentId);
        } catch {
          return undefined;
        }
      })();
      if (bound?.consequential && task && task.operation.action === bound.name) {
        const d = task.operation.derive(this.store, { sessionId: pre.s.session_id, payload: bound.payload, issuedSeq: pre.current.issued_seq });
        if ("entity" in d) {
          const entity = operationEntityJson(d.entity);
          const bound_ = this.core.bound()!;
          const id = await sha256Hex(JSON.stringify({ scheme: "composer.operation/1", namespace: { tenantId: bound_.tenantId, projectId: bound_.projectId }, kind: task.operation.kind, entity: JSON.parse(entity) }));
          prepared.operation = { id, entity, details: d.details };
        }
        // B2: the stored confirmation's digest is computed here, where hashing can wait; the commit compares both.
        const stored = this.store.one<{ confirmation_json: string | null }>(`SELECT confirmation_json FROM surfaces WHERE surface_id = ?`, pre.current.surface_id);
        if (stored?.confirmation_json) prepared.confirmation = { json: stored.confirmation_json, sha256: await sha256Hex(stored.confirmation_json) };
      }
    }
    const result = this.decide(
      a,
      "act",
      op,
      sessionId ?? null,
      (tx, c) => {
        const s = this.live(tx, c, sessionId);
        const n = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM action_records WHERE session_id = ?`, s.session_id)!.n;
        if (n >= BOUNDS.recordsPerSession) throw new Refusal("capacity", [], 0, { reason: "session" });
        return s;
      },
      (tx, c, s: SessionRow) => this.accept(tx, c, s, parsed, event, prepared, task, cfg, a.toolchain.transition),
    );
    if ((result as { commitment?: unknown }).commitment) await this.rearm();
    return result;
  }

  /** The acceptance commit's body: the checks in the design's order, then the records. */
  private accept(tx: Tx, c: CredentialRow, s: SessionRow, parsed: ReturnType<typeof parseActionMessage>, event: ActionEvent | null, prepared: { definition: CompositionDefinition; governed: Pins; operation?: { id: string; entity: string; details: Json }; confirmation?: { json: string; sha256: string } } | null, task: ServerTask | null, cfg: ExecutionConfig, transition: boolean): AgentResult<Json> & { subject?: string } {
    const seq = this.core.nextSequence(tx);
    const current = tx.one<SurfaceRow>(`SELECT ${SURFACE_COLS} FROM surfaces WHERE session_id = ? AND replaced_seq IS NULL`, s.session_id);
    const own = (key: string) => !!tx.one(`SELECT 1 AS x FROM commitments WHERE key = ? AND session_id = ?`, key, s.session_id);
    const bound = current && event && event.surfaceId === current.surface_id ? (() => actionsFrom(current.actions_json).find((x) => x.name === event.name && x.componentId === event.sourceComponentId))() : undefined;
    const record = (accepted: boolean, code: string, detail: RefusalDetail = {}, extra: { present?: string[]; key?: string; operation?: string; material?: Json | null } = {}) => {
      tx.run(
        `INSERT INTO action_records (session_id, surface_id, action, component_id, accepted, code, reason, field_codes_json, present_json, commitment_key, operation_id, seq, material_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s.session_id,
        current && event?.surfaceId === current.surface_id ? current.surface_id : null,
        bound ? bound.name : null,
        bound ? bound.componentId : null,
        accepted ? 1 : 0,
        code,
        detail.reason ?? null,
        JSON.stringify((detail.inputs ?? []).map((i) => ({ input: i.input, code: i.code }))),
        JSON.stringify(extra.present ?? []),
        extra.key ?? null,
        extra.operation ?? null,
        seq,
        extra.material ? JSON.stringify(extra.material) : null,
      );
    };
    const refuse = (r: Refusal) => {
      record(false, r.code, r.detail);
      return { refusal: r, subject: current?.surface_id };
    };
    if (!parsed.ok) return refuse(messageRefusal(parsed.issue));
    const e = event!;
    // 1. The surface: the session's current one, not expired. Another surface is the rules' `stale`.
    if (current && e.surfaceId === current.surface_id && Date.now() >= current.expires_at_ms) return refuse(new Refusal("expired", [], 0, { reason: "surface" }));
    // 2. The barrier: no consequential acceptance while a transition is pending.
    if (bound?.consequential && transition) return refuse(new Refusal("authority-unavailable"));
    // 3. The shared rules, over state rebuilt from the server's records.
    let judged: ReturnType<typeof judgeAction>;
    if (!current || e.surfaceId !== current.surface_id || !prepared) {
      judged = judgeAction(current ? deepFreeze({ surfaceId: current.surface_id, composition: current.composition, pins: pinsFrom(current.pins_json), actions: actionsFrom(current.actions_json) }) : null, null, e);
    } else {
      const { issued, state } = this.stateFor(tx, current, prepared.definition, prepared.governed, s);
      judged = judgeAction(issued, state, e);
    }
    if (!judged.accepted) return refuse(refusalOf(judged.refusal, own));
    const surface = current!;
    // 4. Live authority: the surface's publication still stands, and it was issued under this epoch.
    const pub = this.publication(tx, surface.publication_id);
    if (!pub || this.core.publicationState(tx, pub, pinsText(prepared!.governed)) !== "live") return refuse(new Refusal("not-published"));
    if (surface.toolchain_epoch !== this.core.seenEpoch(tx)) return refuse(new Refusal("expired", [], 0, { reason: "toolchain" }));
    const present = Object.entries(judged.values).filter(([, v]) => v !== "").map(([k]) => k);
    if (!judged.action.consequential) {
      // B2: an allowlisted material value (the estimate's project details) is kept, validated, for the confirmation.
      const allow = task && surface.step ? task.material?.[`${surface.step}/${judged.action.name}`] : undefined;
      record(true, "accepted", {}, { present, material: allow ? materialOf(allow, judged.values) : null });
      return { subject: surface.surface_id, result: { accepted: true, action: judged.action.name, consequential: false, inputs: present } };
    }
    // 5. Consequential: the task's adapter, the operation from server records, capacity, and the operation lock.
    if (!task || task.operation.action !== judged.action.name || surface.step === null || !(task.contract.steps[surface.step]?.actions ?? []).some((x) => x.name === judged.action.name && x.consequential)) return refuse(new Refusal("no-adapter"));
    // B2: the reviewed confirmation contract, found again for the surface's own definition and state. A surface with no
    // contract in the registry now (never one, or one since removed) executes nothing.
    const contract = contractFor({ task: { id: task.contract.id, version: task.contract.version, action: task.operation.action }, composition: surface.composition, version: surface.version, definitionSha256: surface.definition_sha256, actions: prepared!.definition.actions, state: surface.state_id });
    if (!contract || contract.action.name !== judged.action.name) return refuse(new Refusal("ineligible", [], 0, { reason: "contract" }));
    const derived = task.operation.derive(tx, { sessionId: s.session_id, payload: judged.action.payload, issuedSeq: surface.issued_seq });
    if ("refusal" in derived) return refuse(new Refusal("ineligible", [], 0, { reason: derived.refusal }));
    // B2: what this acceptance would execute is exactly what the surface confirmed under that contract, derived again in
    // this commit, and the stored confirmation is the one its digest names (hashed in the preparation, from the same
    // immutable row).
    const confirmed = tx.one<{ confirmation_json: string | null; confirmation_sha256: string | null }>(`SELECT confirmation_json, confirmation_sha256 FROM surfaces WHERE surface_id = ?`, surface.surface_id)!;
    const now = confirmationCanonical(task, contract, { surfaceId: surface.surface_id, composition: surface.composition, version: surface.version, definitionSha256: surface.definition_sha256, state: surface.state_id }, derived.snapshot);
    const digest = prepared!.confirmation;
    if (!confirmed.confirmation_json || !confirmed.confirmation_sha256 || !digest || confirmed.confirmation_json !== now || digest.json !== confirmed.confirmation_json || digest.sha256 !== confirmed.confirmation_sha256) return refuse(new Refusal("ineligible", [], 0, { reason: "confirmation" }));
    if (!prepared!.operation || operationEntityJson(derived.entity) !== prepared!.operation.entity) return refuse(new Refusal("conflict"));
    const operationId = prepared!.operation.id;
    const open = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM commitments WHERE status IN ('pending', 'unknown')`)!.n;
    if (open >= BOUNDS.openPerProject) return refuse(new Refusal("capacity", [], 0, { reason: "operation" }));
    const lock = tx.one<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE operation_id = ? AND status IN ('pending', 'unknown', 'succeeded')`, operationId);
    if (lock) return refuse(new Refusal("duplicate", [], 0, { reason: "operation", ...(lock.session_id === s.session_id ? { key: lock.key, status: lock.status } : {}) }));
    const key = judged.commitment!.key;
    const attempt = tx.one<{ n: number }>(`SELECT COUNT(*) AS n FROM commitments WHERE operation_id = ?`, operationId)!.n + 1;
    if (!tx.one(`SELECT 1 AS x FROM operations WHERE operation_id = ?`, operationId)) tx.run(`INSERT INTO operations (operation_id, kind, entity_json, created_seq) VALUES (?, ?, ?, ?)`, operationId, task.operation.kind, prepared!.operation.entity, seq);
    const generation = this.core.counters(tx).generation;
    tx.run(
      `INSERT INTO commitments (key, operation_id, attempt, session_id, surface_id, credential_id, composition, version, definition_sha256, approval_id, approval_generation, publication_id, message_version, action, component_id, payload_json, adapter, status, accepted_seq, accepted_generation, confirmation_sha256) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
      key,
      operationId,
      attempt,
      s.session_id,
      surface.surface_id,
      c.credential_id,
      surface.composition,
      surface.version,
      surface.definition_sha256,
      surface.approval_id,
      surface.approval_generation,
      surface.publication_id,
      surface.message_version,
      judged.action.name,
      judged.action.componentId,
      // The adapter executes exactly the confirmed parameters.
      JSON.stringify(derived.details),
      task.operation.adapter,
      seq,
      generation,
      confirmed.confirmation_sha256,
    );
    tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, 'pending', 'acceptance', NULL, NULL, ?)`, key, seq);
    tx.run(`INSERT INTO execution_outbox (key, adapter, state, attempts, next_attempt_ms, accepted_seq) VALUES (?, ?, 'queued', 0, ?, ?)`, key, task.operation.adapter, Date.now() + cfg.EXECUTION_FIRST_DISPATCH_MS, seq);
    record(true, "accepted", {}, { present, key, operation: operationId });
    return { subject: key, result: { accepted: true, action: judged.action.name, consequential: true, inputs: present, commitment: { key, status: "pending", attempt } } };
  }

  // ---- Reads (session scope) ------------------------------------------------------------------------------

  /** A commitment of the credential's own session, by its key: what is known of its outcome. */
  readCommitment(a: AgentPrincipal, sessionId: string | undefined, key: string | undefined) {
    const op = "commitment.read";
    this.authenticateFirst(a, "session", op);
    return this.decide(
      a,
      "session",
      op,
      sessionId ?? null,
      (tx, c) => {
        const s = this.owned(tx, c, sessionId);
        const row = key ? tx.one<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE key = ? AND session_id = ?`, key, s.session_id) : undefined;
        if (!row) throw new Refusal("unknown-key");
        return row;
      },
      (tx, _c, row: CommitmentRow) => ({ subject: row.key, result: this.commitmentView(tx, row) }),
    );
  }

  private commitmentView(r: Reader, row: CommitmentRow) {
    const history = r.all<{ status: string; source: string; seq: number }>(`SELECT status, source, seq FROM commitment_history WHERE key = ? ORDER BY id`, row.key);
    const result = r.one<{ output_json: string }>(`SELECT output_json FROM tool_records WHERE commitment_key = ? AND ok = 1 ORDER BY seq DESC LIMIT 1`, row.key);
    return { key: row.key, status: row.status, attempt: row.attempt, action: row.action, history, ...(row.status === "succeeded" && result ? { result: JSON.parse(result.output_json) } : {}) };
  }

  /**
   * Task completeness, from this session's own records only (decision 186). Through MCP (S3) the endpoint's own scope,
   * discover, is needed too, before the session scope and the session's ownership are checked as for the HTTP route.
   */
  completeness(a: AgentPrincipal, sessionId: string | undefined, via: "http" | "mcp" = "http") {
    const op = "completeness.read";
    if (via === "mcp") this.authenticateFirst(a, "discover", op);
    this.authenticateFirst(a, "session", op);
    return this.decide(
      a,
      "session",
      op,
      sessionId ?? null,
      (tx, c) => {
        const s = this.owned(tx, c, sessionId);
        const task = taskFor(s.task_id, s.task_version);
        if (!task) throw new Refusal("unknown", [{ field: "task", code: "unknown" }]);
        return { s, task };
      },
      (tx, _c, k: { s: SessionRow; task: ServerTask }) => {
        const { records, owned } = this.trace(tx, k.s);
        const completeness = evaluateCompletion(k.task.contract, { session: k.s.session_id, records }, { ended: k.s.ended_seq !== null ? "ended" : null }, { owns: (key) => owned.has(key), admissible: (key) => this.executedAsConfirmed(tx, key) });
        return { subject: k.s.session_id, result: { sessionId: k.s.session_id, task: { id: k.task.contract.id, version: k.task.contract.version }, completeness } };
      },
    );
  }

  /**
   * B2: whether a succeeded commitment executed exactly what its confirmation bound. Its digest must be the one stored on
   * the surface it was accepted from, and the adapter's answer must name every confirmed parameter with its confirmed
   * value. Anything else is not evidence of completion, whatever its status says.
   */
  private executedAsConfirmed(r: Reader, key: string): boolean {
    const c = r.one<{ surface_id: string; payload_json: string; confirmation_sha256: string }>(`SELECT surface_id, payload_json, confirmation_sha256 FROM commitments WHERE key = ?`, key);
    if (!c) return false;
    const s = r.one<{ confirmation_sha256: string | null }>(`SELECT confirmation_sha256 FROM surfaces WHERE surface_id = ?`, c.surface_id);
    if (!s || s.confirmation_sha256 === null || s.confirmation_sha256 !== c.confirmation_sha256) return false;
    const answer = r.one<{ output_json: string }>(`SELECT output_json FROM tool_records WHERE commitment_key = ? AND ok = 1 ORDER BY seq DESC LIMIT 1`, key);
    // Settled succeeded by a person from the adapter's own status, with no answer: the digest is the evidence.
    if (!answer) return true;
    const out = JSON.parse(answer.output_json) as Json;
    const details = JSON.parse(c.payload_json) as Json;
    return Object.entries(details).every(([k, v]) => !(k in out) || canonical(out[k]) === canonical(v));
  }

  /**
   * The session's records in the shared evaluator's shapes, built from the server's own rows. Context is rebuilt from
   * the issued surface's own payload, with `[present]` for each carried input that was present: never a value.
   */
  trace(r: Reader, s: SessionRow): { records: SessionRecord[]; owned: Set<string> } {
    type Row = { seq: number; order: number; record: Json };
    const rows: Row[] = [];
    const refs = r.all<ReferenceRow>(`SELECT session_id, ordinal, composition, version, definition_sha256, publication_id, step FROM session_references WHERE session_id = ? ORDER BY ordinal`, s.session_id);
    for (const ref of refs) if (ref.step) rows.push({ seq: s.created_seq, order: 0, record: { kind: "discovered", step: ref.step, title: ref.composition, chosen: { composition: ref.composition, version: ref.version, definitionSha256: ref.definition_sha256 }, why: [], considered: 1, generation: 0, excluded: [] } });
    const surfaces = new Map(r.all<SurfaceRow>(`SELECT ${SURFACE_COLS} FROM surfaces WHERE session_id = ?`, s.session_id).map((x) => [x.surface_id, x]));
    for (const x of surfaces.values()) rows.push({ seq: x.issued_seq, order: 1, record: { kind: "surface", reference: { composition: x.composition, version: x.version, definitionSha256: x.definition_sha256 }, title: x.composition, state: x.state_id, stateTitle: x.state_id, surfaceId: x.surface_id, cause: "start", components: 0, shownWhen: "", messages: [], ...(x.step ? { step: x.step } : {}) } });
    const actions = r.all<{ surface_id: string | null; action: string | null; component_id: string | null; accepted: number; code: string; present_json: string; commitment_key: string | null; seq: number; id: number }>(`SELECT id, surface_id, action, component_id, accepted, code, present_json, commitment_key, seq FROM action_records WHERE session_id = ? ORDER BY seq, id`, s.session_id);
    for (const x of actions) {
      const surface = x.surface_id ? surfaces.get(x.surface_id) : undefined;
      if (!surface || !x.action || !x.component_id) {
        rows.push({ seq: x.seq, order: 2, record: { kind: "action", reference: { composition: "", version: 0, definitionSha256: "" }, label: null, event: { name: x.action ?? "", surfaceId: x.surface_id ?? "", sourceComponentId: x.component_id ?? "", context: {} }, accepted: false, code: x.code, consequential: false } });
        continue;
      }
      const bound = actionsFrom(surface.actions_json).find((b) => b.name === x.action && b.componentId === x.component_id);
      const present = JSON.parse(x.present_json) as string[];
      const context: Json = { ...(bound?.payload ?? {}) };
      for (const name of bound?.carries ?? []) context[name] = present.includes(name) ? "[present]" : "";
      rows.push({ seq: x.seq, order: 2, record: { kind: "action", reference: { composition: surface.composition, version: surface.version, definitionSha256: surface.definition_sha256 }, label: null, event: { name: x.action, surfaceId: surface.surface_id, sourceComponentId: x.component_id, context }, accepted: x.accepted === 1, ...(x.accepted === 1 ? {} : { code: x.code }), consequential: !!bound?.consequential, ...(x.commitment_key ? { key: x.commitment_key } : {}) } });
    }
    const task = taskFor(s.task_id, s.task_version);
    for (const t of r.all<ToolRow>(`SELECT ${TOOL_COLS} FROM tool_records WHERE session_id = ? ORDER BY seq, id`, s.session_id)) {
      const output = JSON.parse(t.output_json) as Json;
      const input: Json = t.commitment_key ? { idempotencyKey: t.commitment_key } : t.entity_key ? { [t.tool === "get_estimate" ? "estimateId" : "hotelId"]: t.entity_key } : {};
      const tool = t.commitment_key ? (task?.contract.consequential.tool ?? t.tool) : t.tool;
      rows.push({ seq: t.seq, order: 3, record: { kind: "tool", tool, input, summary: "", ok: t.ok === 1, ...(t.ok === 1 ? { output } : {}) } });
    }
    const commitments = r.all<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE session_id = ?`, s.session_id);
    const owned = new Set(commitments.map((x) => x.key));
    const byKey = new Map(commitments.map((x) => [x.key, x]));
    for (const h of r.all<{ id: number; key: string; status: Outcome; source: string; seq: number }>(`SELECT h.id, h.key, h.status, h.source, h.seq FROM commitment_history h JOIN commitments c ON c.key = h.key WHERE c.session_id = ? ORDER BY h.seq, h.id`, s.session_id)) {
      const x = byKey.get(h.key)!;
      rows.push({ seq: h.seq, order: 4, record: { kind: "commitment", key: h.key, action: x.action, reference: { composition: x.composition, version: x.version, definitionSha256: x.definition_sha256 }, status: h.status, note: h.source === "reconciliation" ? "Reconciled by key." : h.source } });
    }
    rows.sort((p, q) => p.seq - q.seq || p.order - q.order);
    return { records: rows.map((x, i) => ({ n: i + 1, ...x.record }) as SessionRecord), owned };
  }

  // ---- Dispatch, reconciliation and recovery (the alarm; no principal) ---------------------------------------

  /**
   * The next time anything in either queue is due, and the alarm set for it. Every wake of the object re-arms it.
   *
   * B3: `floorMs` is the recovery floor after a run in which something failed: the alarm is then never earlier. With an
   * invalid execution setting nothing in the execution queue can progress: it fails closed (nothing is claimed or sent,
   * and the log says so) and arms only a slow re-check, once per RECOVERY.maxMs, never "now", so that a corrected
   * setting resumes the queue on its own; the directory queue is armed as before.
   */
  async rearm(floorMs = 0): Promise<void> {
    const now = Date.now();
    // The index queue keeps its own floor of a second between attempts (S1c); execution is due when it is due.
    const index = this.store.one<{ at: number | null }>(`SELECT MIN(next_attempt_ms) AS at FROM index_outbox WHERE state = 'pending'`)?.at;
    const execution = this.store.one<{ at: number | null }>(`SELECT MIN(at) AS at FROM (SELECT next_attempt_ms AS at FROM execution_outbox WHERE state IN ('queued', 'scheduled') UNION ALL SELECT lease_until_ms AS at FROM execution_outbox WHERE state = 'invoking' UNION ALL SELECT lease_until_ms AS at FROM settlements WHERE state = 'authorized')`)?.at;
    const pending = execution !== null && execution !== undefined;
    const valid = executionConfig(this.core.env) !== null;
    if (pending && !valid) log("error", { op: "execution.config", code: "invalid" });
    const due = [...(index !== null && index !== undefined ? [Math.max(index, now + 1_000)] : []), ...(pending ? [valid ? Math.max(execution, now) : now + RECOVERY.maxMs] : [])];
    if (due.length > 0) await this.core.setAlarm(Math.max(Math.min(...due), now + floorMs));
  }

  /**
   * B3: arm the alarm in the same synchronous turn as the commit just made, so that the runtime writes the alarm with
   * that commit (Durable Object writes with no await between them are submitted together). Called directly after each
   * commit that changes what the queues hold; a crash after that commit can no longer leave a row with no alarm.
   */
  private armNow(): void {
    this.rearm().catch((error) => log("error", { op: "execution.arm", errorClass: errorClass(error) }));
  }

  /**
   * At most BOUNDS.duePerAlarm due commitments, the longest due first, then the oldest accepted (decision 184; B3: a
   * row that failed is due again only after its backoff, so rows that keep failing never hold the batch against rows
   * that have waited longer). For each: claim it with a lease;
   * from the second attempt, ask the adapter by key first; call it only if it has never seen the key; record what it
   * says in one commit. Dispatch depends on no credential, publication or approval: the commitment is a fact (O6).
   */
  async drainExecution(): Promise<number> {
    const cfg = executionConfig(this.core.env);
    const bound = this.core.bound();
    if (!cfg || !bound) return 0;
    const now = Date.now();
    const due = this.store.all<OutboxRow>(`SELECT key, adapter, state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE (state IN ('queued', 'scheduled') AND next_attempt_ms <= ?) OR (state = 'invoking' AND lease_until_ms <= ?) ORDER BY CASE WHEN state = 'invoking' THEN lease_until_ms ELSE next_attempt_ms END, accepted_seq LIMIT ?`, now, now, BOUNDS.duePerAlarm);
    for (const row of due) {
      // B3: one row's failure is that row's; the rows after it are still attempted in this run.
      try {
        await this.dispatchOne(row.key, cfg, bound);
      } catch (error) {
        this.rowFailed(row.key, error, cfg);
      }
    }
    return due.length;
  }

  /** One due row: claim it with a lease, ask or call the adapter, record what it says. */
  private async dispatchOne(key: string, cfg: ExecutionConfig, bound: { tenantId: string; projectId: string }): Promise<void> {
    const claimed = this.store.commit((tx) => {
      const r = tx.one<OutboxRow>(`SELECT key, adapter, state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`, key);
      const t = Date.now();
      if (!r || !((r.state === "queued" || r.state === "scheduled") ? r.next_attempt_ms <= t : r.state === "invoking" && (r.lease_until_ms ?? 0) <= t)) return null;
      const c = tx.one<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE key = ?`, r.key);
      if (!c) corrupt("commitment");
      if (c!.status === "succeeded" || c!.status === "failed") {
        tx.run(`UPDATE execution_outbox SET state = 'done' WHERE key = ?`, r.key);
        return null;
      }
      const attempts = r.attempts + 1;
      tx.run(`UPDATE execution_outbox SET state = 'invoking', attempts = ?, lease_until_ms = ? WHERE key = ?`, attempts, t + cfg.EXECUTION_LEASE_MS, r.key);
      const details = tx.one<{ payload_json: string; entity_json: string; kind: string }>(`SELECT c.payload_json, o.entity_json, o.kind FROM commitments c JOIN operations o ON o.operation_id = c.operation_id WHERE c.key = ?`, r.key)!;
      return { attempts, commitment: c!, operation: { kind: details.kind, operationId: c!.operation_id, entity: JSON.parse(details.entity_json), details: JSON.parse(details.payload_json) } as AdapterOperation };
    });
    // The claim's lease is armed with the claim: a crash during the call is recovered when the lease ends.
    this.armNow();
    if (!claimed) return;
    let answer: AdapterAnswer | null = null;
    let source: "adapter" | "reconciliation" = "adapter";
    try {
      if (claimed.attempts > 1) {
        // Ask first: an effect that happened, and whose answer was lost, is found by its key and never repeated.
        const asked = await this.withTimeout(callAdapter(this.core.env, bound.tenantId, bound.projectId, claimed.commitment.adapter, { op: "status", key: claimed.commitment.key }), cfg);
        if (asked.state !== "never-seen") {
          answer = asked;
          source = "reconciliation";
        }
      }
      if (!answer) answer = await this.withTimeout(callAdapter(this.core.env, bound.tenantId, bound.projectId, claimed.commitment.adapter, { op: "invoke", key: claimed.commitment.key, operation: claimed.operation }), cfg);
    } catch (error) {
      log("execution.dispatch", { projectId: bound.projectId, status: 503, errorClass: errorClass(error) });
      answer = null;
    }
    this.recordOutcome(claimed.commitment.key, claimed.attempts, answer, source, cfg);
    this.armNow();
  }

  /**
   * B3: a row whose processing threw. Storage damage (a stored value that does not parse, a row that is missing) can
   * never succeed: the row is dead with the code `corrupt`, and its commitment, if still open, is unknown and locked,
   * never failed, with an audit row. Anything else is treated as transient: a row whose call may be in flight keeps its
   * lease (the next attempt asks the adapter by key first), any other is attempted again after its backoff, and the
   * usual bound on attempts applies. If even that cannot be recorded, the run's recovery floor still applies.
   */
  private rowFailed(key: string, error: unknown, cfg: ExecutionConfig): void {
    this.rowFailures++;
    const corruption = error instanceof Corrupt || error instanceof SyntaxError || error instanceof TypeError;
    log("error", { op: "execution.row", code: corruption ? "corrupt" : "error", errorClass: errorClass(error) });
    try {
      this.store.commit((tx) => {
        const r = tx.one<OutboxRow>(`SELECT key, adapter, state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`, key);
        if (!r || r.state === "done" || r.state === "dead") return;
        const c = tx.one<{ status: string; session_id: string }>(`SELECT status, session_id FROM commitments WHERE key = ?`, key);
        // Every failure counts as an attempt, so that no row retries forever.
        const attempts = r.attempts + 1;
        const lock = (code: string) => {
          tx.run(`UPDATE execution_outbox SET state = 'dead', attempts = ?, lease_until_ms = NULL, last_code = ? WHERE key = ?`, attempts, code, key);
          if (!c || (c.status !== "pending" && c.status !== "unknown")) return;
          const seq = this.core.nextSequence(tx);
          if (c.status === "pending") tx.run(`UPDATE commitments SET status = 'unknown' WHERE key = ?`, key);
          tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, 'unknown', 'exhausted', ?, NULL, ?)`, key, code, seq);
          tx.run(`INSERT INTO agent_audit (at, credential_id, op, session_id, subject_id, outcome_code, generation, toolchain_epoch) VALUES (?, NULL, 'execution.exhausted', ?, ?, ?, ?, ?)`, new Date().toISOString(), c.session_id, key, code, this.core.counters(tx).generation, this.core.seenEpoch(tx));
        };
        if (corruption) return lock("corrupt");
        if (attempts >= BOUNDS.attempts) return lock("error");
        const at = Date.now() + executionBackoff(cfg, attempts);
        // A row whose call may have happened stays invoking: when its lease ends, the next attempt asks the adapter
        // by key before anything else. Raising the attempt also means a late answer from the earlier call is ignored.
        if (r.state === "invoking") tx.run(`UPDATE execution_outbox SET attempts = ?, lease_until_ms = ?, last_code = 'error' WHERE key = ?`, attempts, at, key);
        else tx.run(`UPDATE execution_outbox SET state = 'scheduled', attempts = ?, next_attempt_ms = ?, last_code = 'error' WHERE key = ?`, attempts, at, key);
      });
      this.armNow();
    } catch (again) {
      log("error", { op: "execution.row", code: "unrecorded", errorClass: errorClass(again) });
    }
  }

  private withTimeout<T>(p: Promise<T>, cfg: ExecutionConfig): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), cfg.EXECUTION_TIMEOUT_MS);
      p.then(
        (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        (e) => {
          clearTimeout(timer);
          reject(e);
        },
      );
    });
  }

  /**
   * A success is evidence only for the commitment's own entity, applied with exactly the confirmed parameters (B2 of the
   * S2b review): an effect with another hotel, other dates, another price or another project is not this commitment's.
   */
  private sameEntity(answer: AdapterAnswer, entity: Json, details: Json): boolean {
    if (answer.state !== "succeeded" || !isObject(answer.result)) return false;
    const r = answer.result;
    const same = (keys: string[]) => keys.every((k) => r[k] === details[k]);
    if ("estimateId" in entity) return r.estimateId === entity.estimateId && typeof r.projectId === "string" && /^P-\d{4,6}$/.test(r.projectId) && same(["projectName", "owner", "startDate"]);
    return r.intentId === entity.intentId && typeof r.reservationId === "string" && /^R-\d{4,6}$/.test(r.reservationId) && same(["hotelId", "checkIn", "checkOut", "guests", "nights", "total", "currency"]);
  }

  /**
   * The adapter's allowlisted result, as the session's tool record keeps it: what the adapter says it applied, field by
   * field (sameEntity has already required each to equal the confirmed parameter). Completeness compares it with the
   * commitment's own parameters again, so the two records stay independent evidence.
   */
  private resultOutput(answer: Extract<AdapterAnswer, { state: "succeeded" }>, entity: Json): Json {
    const r = answer.result;
    if ("estimateId" in entity) return { estimateId: String(r.estimateId), projectId: String(r.projectId), projectName: String(r.projectName), owner: String(r.owner), startDate: String(r.startDate) };
    return { hotelId: String(r.hotelId), status: "reserved", reservationId: String(r.reservationId), checkIn: String(r.checkIn), checkOut: String(r.checkOut), guests: Number(r.guests), nights: Number(r.nights), total: Number(r.total), currency: String(r.currency) };
  }

  /** One commit: the adapter's answer moves the commitment along its lifecycle, or the row is scheduled again. */
  private recordOutcome(key: string, attempts: number, answer: AdapterAnswer | null, source: "adapter" | "reconciliation", cfg: ExecutionConfig): void {
    this.store.commit((tx) => {
      const c = tx.one<CommitmentRow & { payload_json: string }>(`SELECT ${COMMITMENT_COLS}, payload_json FROM commitments WHERE key = ?`, key)!;
      const o = tx.one<{ entity_json: string }>(`SELECT entity_json FROM operations WHERE operation_id = ?`, c.operation_id)!;
      const entity = JSON.parse(o.entity_json) as Json;
      const details = JSON.parse(c.payload_json) as Json;
      const outbox = tx.one<OutboxRow>(`SELECT key, adapter, state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`, key)!;
      if (outbox.state !== "invoking" || outbox.attempts !== attempts) return;
      if (c.status === "succeeded" || c.status === "failed") {
        tx.run(`UPDATE execution_outbox SET state = 'done' WHERE key = ?`, key);
        return;
      }
      const seq = this.core.nextSequence(tx);
      const tool = (ok: boolean, code: string | null, output: Json) => tx.run(`INSERT INTO tool_records (session_id, tool, ok, code, output_json, entity_key, commitment_key, seq) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`, c.session_id, c.adapter, ok ? 1 : 0, code, JSON.stringify(output), key, seq);
      const move = (status: Outcome, evidence: string | null) => {
        if (c.status !== status) {
          tx.run(`UPDATE commitments SET status = ? WHERE key = ?`, status, key);
          tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, ?, ?, ?, NULL, ?)`, key, status, source, evidence, seq);
        }
      };
      if (answer && answer.state === "succeeded" && this.sameEntity(answer, entity, details)) {
        tool(true, null, this.resultOutput(answer, entity));
        move("succeeded", "succeeded");
        tx.run(`UPDATE execution_outbox SET state = 'done', last_code = NULL WHERE key = ?`, key);
        return;
      }
      if (answer && (answer.state === "failed-no-effect" || answer.state === "fenced")) {
        // Proven no effect: the adapter says so for this key. The lock is released; the outcome is final.
        tool(false, answer.state === "fenced" ? "fenced" : "no-effect", {});
        // A fence is only ever a person's authorized settlement (B1): the outcome is theirs, and so is the history row.
        const fencer = answer.state === "fenced" ? tx.one<{ settlement_id: string; actor_id: string; state: string }>(`SELECT settlement_id, actor_id, state FROM settlements WHERE key = ? AND requested = 'failed' ORDER BY authorized_seq DESC LIMIT 1`, key) : undefined;
        if (fencer) {
          tx.run(`UPDATE commitments SET status = 'failed' WHERE key = ?`, key);
          tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, 'failed', 'person', 'fenced', ?, ?)`, key, fencer.actor_id, seq);
          if (fencer.state === "authorized") {
            tx.run(`UPDATE settlements SET state = 'applied', evidence = 'fenced', finalized_seq = ? WHERE settlement_id = ?`, seq, fencer.settlement_id);
            this.core.auditPerson(tx, fencer.actor_id, "commitment.settle.finalize", key, "applied");
          }
        } else move("failed", answer.state);
        tx.run(`UPDATE execution_outbox SET state = 'done', last_code = ? WHERE key = ?`, answer.state, key);
        return;
      }
      // Anything else is not evidence of either outcome: a timeout, an error, in progress, or another entity.
      const code = !answer ? "no-answer" : answer.state === "succeeded" ? "wrong-entity" : answer.state === "in-progress" ? "in-progress" : "no-answer";
      if (code === "wrong-entity") tool(false, "wrong-entity", {});
      move("unknown", null);
      if (attempts >= BOUNDS.attempts) {
        tx.run(`UPDATE execution_outbox SET state = 'dead', last_code = ? WHERE key = ?`, code, key);
        tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, 'unknown', 'exhausted', ?, NULL, ?)`, key, code, seq);
        tx.run(`INSERT INTO agent_audit (at, credential_id, op, session_id, subject_id, outcome_code, generation, toolchain_epoch) VALUES (?, NULL, 'execution.exhausted', ?, ?, 'exhausted', ?, ?)`, new Date().toISOString(), c.session_id, key, this.core.counters(tx).generation, this.core.seenEpoch(tx));
      } else {
        tx.run(`UPDATE execution_outbox SET state = 'scheduled', next_attempt_ms = ?, lease_until_ms = NULL, last_code = ? WHERE key = ?`, Date.now() + executionBackoff(cfg, attempts), code, key);
      }
    });
  }

  // ---- A person's view and settlement (approver) -----------------------------------------------------------

  commitments(status: Outcome | undefined) {
    const rows = this.store.all<CommitmentRow & { state: string | null; attempts: number | null; last_code: string | null; kind: string }>(
      `SELECT c.key, c.operation_id, c.attempt, c.session_id, c.surface_id, c.credential_id, c.composition, c.version, c.definition_sha256, c.approval_id, c.message_version, c.action, c.component_id, c.adapter, c.status, c.accepted_seq, x.state, x.attempts, x.last_code, o.kind FROM commitments c JOIN operations o ON o.operation_id = c.operation_id LEFT JOIN execution_outbox x ON x.key = c.key ${status ? "WHERE c.status = ?" : ""} ORDER BY c.accepted_seq LIMIT 100`,
      ...(status ? [status] : []),
    );
    return {
      ...this.core.counters(this.store),
      commitments: rows.map((c) => {
        const st = this.store.one<{ settlement_id: string; requested: string; state: string; actor_id: string }>(`SELECT settlement_id, requested, state, actor_id FROM settlements WHERE key = ? ORDER BY authorized_seq DESC LIMIT 1`, c.key);
        return { key: c.key, status: c.status, attempt: c.attempt, operationId: c.operation_id, kind: c.kind, composition: c.composition, version: c.version, protocolVersion: c.message_version, action: c.action, sessionId: c.session_id, credentialId: c.credential_id, acceptedSeq: c.accepted_seq, dispatch: { state: c.state, attempts: c.attempts, lastCode: c.last_code }, settlement: st ? { settlementId: st.settlement_id, requested: st.requested, state: st.state, actorId: st.actor_id } : null };
      }),
    };
  }

  /**
   * B1 (the S2b review). A person's settlement has three steps, and the first is the ordering point:
   *   1. authorize: in the person's own commit (project.ts decide, which re-checks their standing), the commitment is
   *      found, its status must be the one they saw and still open, no other settlement may be open for it, and a durable
   *      settlement intent is recorded with its actor. Nothing has touched the adapter yet; a request refused here leaves
   *      the adapter and the queued commitment exactly as they were.
   *   2. evidence: only for an authorized intent, the adapter is asked. A requested `failed` fences the key (the adapter
   *      records that it will never take effect, unless it already has); a requested `succeeded` only reads its status.
   *   3. finalize: one commit applies the outcome the evidence supports, or records that it had none, or that the
   *      commitment had already reached a final outcome. The person's word alone never moves a commitment.
   * An intent whose request ended between the steps is completed by the alarm (drainSettlements): fencing and reading
   * are idempotent, so it is repeated safely. A role revoked after step 1 does not undo an authorized intent.
   */
  settlementCheck(tx: Tx, key: string, expected: string): CommitmentRow {
    const c = tx.one<CommitmentRow>(`SELECT ${COMMITMENT_COLS} FROM commitments WHERE key = ?`, key);
    if (!c) throw new Refusal("unknown-key");
    if (c.status === "succeeded" || c.status === "failed") throw new Refusal("conflict", [], 0, { reason: "status" });
    if (c.status !== expected) throw new Refusal("conflict", [{ field: "expectedStatus", code: "mismatch" }]);
    if (tx.one(`SELECT 1 AS x FROM settlements WHERE key = ? AND state = 'authorized'`, key)) throw new Refusal("conflict", [], 0, { reason: "settlement" });
    return c;
  }

  settlementAuthorize(tx: Tx, personId: string, key: string, requested: "succeeded" | "failed", expected: "pending" | "unknown"): { settlementId: string; key: string; requested: string; sequence: number } {
    const cfg = this.config();
    const seq = this.core.nextSequence(tx);
    const settlementId = newId();
    tx.run(`INSERT INTO settlements (settlement_id, key, requested, expected_status, actor_id, authorized_seq, lease_until_ms, attempts, state) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'authorized')`, settlementId, key, requested, expected, personId, seq, Date.now() + cfg.EXECUTION_LEASE_MS);
    return { settlementId, key, requested, sequence: seq };
  }

  /** Step 2: the adapter's evidence for an authorized intent. Throws when the adapter cannot be reached. */
  async settlementEvidence(settlementId: string): Promise<AdapterAnswer | null> {
    const st = this.store.one<{ key: string; requested: string; state: string }>(`SELECT key, requested, state FROM settlements WHERE settlement_id = ?`, settlementId);
    if (!st || st.state !== "authorized") return null;
    const c = this.store.one<CommitmentRow & { payload_json: string }>(`SELECT ${COMMITMENT_COLS}, payload_json FROM commitments WHERE key = ?`, st.key)!;
    const o = this.store.one<{ entity_json: string; kind: string }>(`SELECT entity_json, kind FROM operations WHERE operation_id = ?`, c.operation_id)!;
    const bound = this.core.bound()!;
    if (st.requested === "failed") return callAdapter(this.core.env, bound.tenantId, bound.projectId, c.adapter, { op: "fence", key: c.key, operation: { kind: o.kind, operationId: c.operation_id, entity: JSON.parse(o.entity_json), details: JSON.parse(c.payload_json) } });
    return callAdapter(this.core.env, bound.tenantId, bound.projectId, c.adapter, { op: "status", key: c.key });
  }

  /** Step 3: one commit. Idempotent: a finalized intent answers what it became. */
  settlementFinalize(settlementId: string, answer: AdapterAnswer): Json {
    return this.store.commit((tx) => {
      const st = tx.one<{ settlement_id: string; key: string; requested: "succeeded" | "failed"; actor_id: string; state: string; evidence: string | null }>(`SELECT settlement_id, key, requested, actor_id, state, evidence FROM settlements WHERE settlement_id = ?`, settlementId)!;
      const c = tx.one<CommitmentRow & { payload_json: string }>(`SELECT ${COMMITMENT_COLS}, payload_json FROM commitments WHERE key = ?`, st.key)!;
      const view = (outcome: string, evidence: string | null) => ({ settlementId, key: st.key, requested: st.requested, outcome, status: tx.one<{ status: Outcome }>(`SELECT status FROM commitments WHERE key = ?`, st.key)!.status, evidence });
      if (st.state !== "authorized") return view(st.state, st.evidence);
      const seq = this.core.nextSequence(tx);
      const close = (state: "applied" | "no-evidence" | "superseded", evidence: string) => {
        tx.run(`UPDATE settlements SET state = ?, evidence = ?, finalized_seq = ? WHERE settlement_id = ?`, state, evidence, seq, settlementId);
        this.core.auditPerson(tx, st.actor_id, "commitment.settle.finalize", st.key, state);
      };
      if (c.status === "succeeded" || c.status === "failed") {
        close("superseded", c.status);
        return view("superseded", c.status);
      }
      const o = tx.one<{ entity_json: string }>(`SELECT entity_json FROM operations WHERE operation_id = ?`, c.operation_id)!;
      const entity = JSON.parse(o.entity_json) as Json;
      const details = JSON.parse(c.payload_json) as Json;
      const evidence = st.requested === "failed" ? answer.state === "fenced" || answer.state === "failed-no-effect" : this.sameEntity(answer, entity, details);
      if (!evidence) {
        // No evidence for the requested outcome: nothing changes. An ambiguous outcome stays unknown, and locked.
        close("no-evidence", answer.state);
        return view("no-evidence", answer.state);
      }
      tx.run(`UPDATE commitments SET status = ? WHERE key = ?`, st.requested, c.key);
      tx.run(`INSERT INTO commitment_history (key, status, source, evidence, actor_id, seq) VALUES (?, ?, 'person', ?, ?, ?)`, c.key, st.requested, answer.state, st.actor_id, seq);
      if (st.requested === "succeeded" && answer.state === "succeeded") tx.run(`INSERT INTO tool_records (session_id, tool, ok, code, output_json, entity_key, commitment_key, seq) VALUES (?, ?, 1, NULL, ?, NULL, ?, ?)`, c.session_id, c.adapter, JSON.stringify(this.resultOutput(answer, entity)), c.key, seq);
      const x = tx.one<OutboxRow>(`SELECT key, adapter, state, attempts, next_attempt_ms, lease_until_ms, last_code FROM execution_outbox WHERE key = ?`, c.key);
      if (x && x.state !== "done" && x.state !== "dead") tx.run(`UPDATE execution_outbox SET state = 'done', last_code = 'settled' WHERE key = ?`, c.key);
      close("applied", answer.state);
      return view("applied", answer.state);
    });
  }

  /** Steps 2 and 3 for an authorized intent; when the adapter cannot be reached, the alarm completes it later. */
  async settlementComplete(settlementId: string): Promise<Json> {
    let answer: AdapterAnswer | null = null;
    try {
      answer = await this.withTimeout(this.settlementEvidence(settlementId), this.config());
    } catch (error) {
      log("error", { op: "commitment.settle", errorClass: errorClass(error) });
    }
    if (!answer) {
      const st = this.store.one<{ key: string; requested: string; state: string; evidence: string | null }>(`SELECT key, requested, state, evidence FROM settlements WHERE settlement_id = ?`, settlementId)!;
      const status = this.store.one<{ status: Outcome }>(`SELECT status FROM commitments WHERE key = ?`, st.key)!.status;
      // Still open: its outcome is pending. Already closed (by the alarm, or an earlier completion): what it became.
      return { settlementId, key: st.key, requested: st.requested, outcome: st.state === "authorized" ? "pending" : st.state, status, evidence: st.state === "authorized" ? null : st.evidence };
    }
    return this.settlementFinalize(settlementId, answer);
  }

  /** Authorized intents whose request ended before finalizing, after their lease: at most five per run (the alarm). */
  async drainSettlements(): Promise<number> {
    const cfg = executionConfig(this.core.env);
    if (!cfg || !this.core.bound()) return 0;
    const due = this.store.all<{ settlement_id: string }>(`SELECT settlement_id FROM settlements WHERE state = 'authorized' AND lease_until_ms <= ? ORDER BY lease_until_ms, authorized_seq LIMIT ?`, Date.now(), BOUNDS.duePerAlarm);
    for (const { settlement_id } of due) {
      // B3: one intent's failure is that intent's; the intents and the rows after it are still attempted.
      try {
        const claimed = this.store.commit((tx) => {
          const r = tx.one<{ key: string; actor_id: string; lease_until_ms: number; attempts: number; state: string }>(`SELECT key, actor_id, lease_until_ms, attempts, state FROM settlements WHERE settlement_id = ?`, settlement_id);
          if (!r || r.state !== "authorized" || r.lease_until_ms > Date.now()) return false;
          // Bounded like dispatch: an intent that never obtained evidence is closed with none. Nothing about the
          // commitment changes; an ambiguous outcome stays unknown and locked, and the intent stays on record.
          if (r.attempts >= BOUNDS.attempts) {
            tx.run(`UPDATE settlements SET state = 'no-evidence', evidence = 'exhausted', finalized_seq = ? WHERE settlement_id = ?`, this.core.nextSequence(tx), settlement_id);
            this.core.auditPerson(tx, r.actor_id, "commitment.settle.finalize", r.key, "no-evidence");
            return false;
          }
          tx.run(`UPDATE settlements SET attempts = ?, lease_until_ms = ? WHERE settlement_id = ?`, r.attempts + 1, Date.now() + cfg.EXECUTION_LEASE_MS, settlement_id);
          return true;
        });
        this.armNow();
        if (claimed) await this.settlementComplete(settlement_id);
      } catch (error) {
        this.rowFailures++;
        log("error", { op: "commitment.settle", code: "error", errorClass: errorClass(error) });
      }
    }
    return due.length;
  }
}
