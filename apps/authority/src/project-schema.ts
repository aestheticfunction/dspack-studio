/**
 * The project object's schema (S0 4.3, the S1b tables), as numbered, forward-only migrations applied at
 * construction before any request is served. A stored schema version this code does not know (newer, or unreadable)
 * makes the object refuse everything (ID-6).
 *
 * Every table belongs to one project, because the database does. Insert-only tables abort any UPDATE or DELETE.
 * `withdrawals` allows exactly one update per row, once: its restoration. `members`, `publications` and `credentials`
 * allow exactly one: their revocation. A credential secret gets its deadline once. `principal_fences` only rises.
 * No authority record is ever deleted; only the index outbox, an operational queue, changes freely.
 */
const insertOnly = (table: string) => [
  `CREATE TRIGGER ${table}_no_update BEFORE UPDATE ON ${table} BEGIN SELECT RAISE(ABORT, '${table} is insert-only'); END`,
  `CREATE TRIGGER ${table}_no_delete BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT, '${table} is insert-only'); END`,
];

/** An insert that would collide with an existing row is refused, whatever its conflict clause (N2). */
const noReplace = (table: string, collides: string) =>
  `CREATE TRIGGER ${table}_no_replace BEFORE INSERT ON ${table} WHEN EXISTS (SELECT 1 FROM ${table} WHERE ${collides}) BEGIN SELECT RAISE(ABORT, '${table} is insert-only'); END`;

export const MIGRATIONS: string[][] = [
  // 1: S1b
  [
    `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `CREATE TABLE definitions (composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, hash_alg TEXT NOT NULL, definition_json TEXT NOT NULL, interaction_sha256 TEXT NOT NULL, base_sha256 TEXT NOT NULL, origin TEXT NOT NULL CHECK (origin IN ('upload', 'packaged')), submitted_by TEXT NOT NULL, submitted_seq INTEGER NOT NULL, PRIMARY KEY (composition, version))`,
    ...insertOnly("definitions"),
    `CREATE TABLE validations (validation_id TEXT PRIMARY KEY, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, message_version TEXT NOT NULL, pins_json TEXT NOT NULL, ok INTEGER NOT NULL CHECK (ok IN (0, 1)), scenarios_json TEXT NOT NULL, issue_codes_json TEXT NOT NULL, run_generation INTEGER NOT NULL, requested_by TEXT NOT NULL, seq INTEGER NOT NULL)`,
    ...insertOnly("validations"),
    `CREATE TABLE approvals (approval_id TEXT PRIMARY KEY, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, message_version TEXT NOT NULL, pins_json TEXT NOT NULL, validation_id TEXT NOT NULL REFERENCES validations (validation_id), kind TEXT NOT NULL CHECK (kind IN ('approval', 'restoration')), generation INTEGER NOT NULL, approved_by TEXT NOT NULL, seq INTEGER NOT NULL)`,
    ...insertOnly("approvals"),
    `CREATE TABLE withdrawals (withdrawal_id TEXT PRIMARY KEY, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, generation INTEGER NOT NULL, withdrawn_by TEXT NOT NULL, reason_code TEXT NOT NULL, seq INTEGER NOT NULL, restored_generation INTEGER, restored_by TEXT)`,
    `CREATE UNIQUE INDEX withdrawals_current ON withdrawals (composition, version) WHERE restored_generation IS NULL`,
    `CREATE TRIGGER withdrawals_restore_once BEFORE UPDATE ON withdrawals WHEN OLD.restored_generation IS NOT NULL OR NEW.restored_generation IS NULL OR NEW.restored_by IS NULL OR NEW.withdrawal_id IS NOT OLD.withdrawal_id OR NEW.composition IS NOT OLD.composition OR NEW.version IS NOT OLD.version OR NEW.definition_sha256 IS NOT OLD.definition_sha256 OR NEW.generation IS NOT OLD.generation OR NEW.withdrawn_by IS NOT OLD.withdrawn_by OR NEW.reason_code IS NOT OLD.reason_code OR NEW.seq IS NOT OLD.seq BEGIN SELECT RAISE(ABORT, 'a withdrawal is restored once, and nothing else changes'); END`,
    `CREATE TRIGGER withdrawals_no_delete BEFORE DELETE ON withdrawals BEGIN SELECT RAISE(ABORT, 'withdrawals are never deleted'); END`,
    `CREATE TABLE members (person_id TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('viewer', 'author', 'approver', 'publisher')), granted_by TEXT NOT NULL, granted_seq INTEGER NOT NULL, revoked_seq INTEGER, revoked_by TEXT, PRIMARY KEY (person_id, role, granted_seq))`,
    `CREATE UNIQUE INDEX members_live ON members (person_id, role) WHERE revoked_seq IS NULL`,
    `CREATE TRIGGER members_revoke_once BEFORE UPDATE ON members WHEN OLD.revoked_seq IS NOT NULL OR NEW.revoked_seq IS NULL OR NEW.revoked_by IS NULL OR NEW.person_id IS NOT OLD.person_id OR NEW.role IS NOT OLD.role OR NEW.granted_by IS NOT OLD.granted_by OR NEW.granted_seq IS NOT OLD.granted_seq BEGIN SELECT RAISE(ABORT, 'a role is revoked once, and nothing else changes'); END`,
    `CREATE TRIGGER members_no_delete BEFORE DELETE ON members BEGIN SELECT RAISE(ABORT, 'members are never deleted'); END`,
    `CREATE TABLE principal_fences (person_id TEXT PRIMARY KEY, epoch INTEGER NOT NULL, seq INTEGER NOT NULL)`,
    `CREATE TRIGGER principal_fences_rise BEFORE UPDATE ON principal_fences WHEN NEW.epoch < OLD.epoch OR NEW.person_id IS NOT OLD.person_id BEGIN SELECT RAISE(ABORT, 'a fence only rises'); END`,
    `CREATE TRIGGER principal_fences_no_delete BEFORE DELETE ON principal_fences BEGIN SELECT RAISE(ABORT, 'fences are never deleted'); END`,
    `CREATE TABLE audit (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor_kind TEXT NOT NULL CHECK (actor_kind IN ('person', 'directory')), actor_id TEXT, op TEXT NOT NULL, subject_id TEXT, role TEXT, composition TEXT, version INTEGER, definition_sha256 TEXT, message_version TEXT, outcome_code TEXT NOT NULL, generation INTEGER NOT NULL)`,
    ...insertOnly("audit"),
    `CREATE TABLE directory_outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, person_id TEXT NOT NULL, role TEXT NOT NULL, live INTEGER NOT NULL CHECK (live IN (0, 1)), seq INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)))`,
    `INSERT INTO meta (key, value) VALUES ('generation', '0'), ('sequence', '0')`,
  ],
  // 2: S1b remediation. B1: validations, approvals and the audit carry the toolchain epoch they were made under, and the
  // object records the highest epoch it has seen. N2: replacement semantics (INSERT OR REPLACE, REPLACE) delete the
  // conflicting row without firing DELETE triggers, so every guarded table also refuses an insert that would collide.
  [
    `ALTER TABLE validations ADD COLUMN toolchain_epoch INTEGER`,
    `ALTER TABLE validations ADD COLUMN build_sha256 TEXT`,
    `ALTER TABLE approvals ADD COLUMN toolchain_epoch INTEGER`,
    `ALTER TABLE approvals ADD COLUMN build_sha256 TEXT`,
    `ALTER TABLE audit ADD COLUMN toolchain_epoch INTEGER`,
    `INSERT INTO meta (key, value) VALUES ('toolchain_epoch', '0')`,
    noReplace("definitions", "composition = NEW.composition AND version = NEW.version"),
    noReplace("validations", "validation_id = NEW.validation_id"),
    noReplace("approvals", "approval_id = NEW.approval_id"),
    noReplace("audit", "NEW.seq IS NOT NULL AND seq = NEW.seq"),
    noReplace("withdrawals", "withdrawal_id = NEW.withdrawal_id OR (NEW.restored_generation IS NULL AND composition = NEW.composition AND version = NEW.version AND restored_generation IS NULL)"),
    noReplace("members", "(person_id = NEW.person_id AND role = NEW.role AND granted_seq = NEW.granted_seq) OR (NEW.revoked_seq IS NULL AND person_id = NEW.person_id AND role = NEW.role AND revoked_seq IS NULL)"),
    noReplace("principal_fences", "person_id = NEW.person_id"),
    `CREATE TRIGGER meta_toolchain_rises BEFORE UPDATE ON meta WHEN OLD.key = 'toolchain_epoch' AND CAST(NEW.value AS INTEGER) < CAST(OLD.value AS INTEGER) BEGIN SELECT RAISE(ABORT, 'the toolchain epoch only rises'); END`,
  ],
  // 3: S1c. Audiences and publications (AUTH-11, O5); agent credentials and their secrets, as hashes only (O13); the
  // sequence-aware index outbox (N4), which replaces the S1b outbox and carries its undelivered rows over.
  [
    `CREATE TABLE audiences (audience_id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL, seq INTEGER NOT NULL)`,
    ...insertOnly("audiences"),
    noReplace("audiences", "audience_id = NEW.audience_id OR slug = NEW.slug"),
    `CREATE TABLE publications (publication_id TEXT PRIMARY KEY, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, message_version TEXT NOT NULL, approval_id TEXT NOT NULL REFERENCES approvals (approval_id), approval_generation INTEGER NOT NULL, audience_id TEXT NOT NULL REFERENCES audiences (audience_id), toolchain_epoch INTEGER NOT NULL, build_sha256 TEXT NOT NULL, pins_json TEXT NOT NULL, published_by TEXT NOT NULL, seq INTEGER NOT NULL, revoked_seq INTEGER, revoked_by TEXT, revoke_reason TEXT CHECK (revoke_reason IS NULL OR revoke_reason IN ('revoked', 'withdrawn', 'toolchain')))`,
    `CREATE UNIQUE INDEX publications_live ON publications (composition, version, message_version, audience_id) WHERE revoked_seq IS NULL`,
    `CREATE TRIGGER publications_revoke_once BEFORE UPDATE ON publications WHEN OLD.revoked_seq IS NOT NULL OR NEW.revoked_seq IS NULL OR NEW.revoke_reason IS NULL OR NEW.publication_id IS NOT OLD.publication_id OR NEW.composition IS NOT OLD.composition OR NEW.version IS NOT OLD.version OR NEW.definition_sha256 IS NOT OLD.definition_sha256 OR NEW.message_version IS NOT OLD.message_version OR NEW.approval_id IS NOT OLD.approval_id OR NEW.approval_generation IS NOT OLD.approval_generation OR NEW.audience_id IS NOT OLD.audience_id OR NEW.toolchain_epoch IS NOT OLD.toolchain_epoch OR NEW.build_sha256 IS NOT OLD.build_sha256 OR NEW.pins_json IS NOT OLD.pins_json OR NEW.published_by IS NOT OLD.published_by OR NEW.seq IS NOT OLD.seq BEGIN SELECT RAISE(ABORT, 'a publication is revoked once, and nothing else changes'); END`,
    `CREATE TRIGGER publications_no_delete BEFORE DELETE ON publications BEGIN SELECT RAISE(ABORT, 'publications are never deleted'); END`,
    noReplace("publications", "publication_id = NEW.publication_id OR (NEW.revoked_seq IS NULL AND composition = NEW.composition AND version = NEW.version AND message_version = NEW.message_version AND audience_id = NEW.audience_id AND revoked_seq IS NULL)"),
    `CREATE TABLE credentials (credential_id TEXT PRIMARY KEY, label TEXT NOT NULL, audience_id TEXT NOT NULL REFERENCES audiences (audience_id), scopes_json TEXT NOT NULL, created_by TEXT NOT NULL, created_seq INTEGER NOT NULL, expires_at_ms INTEGER NOT NULL, revoked_seq INTEGER, revoked_by TEXT)`,
    `CREATE TRIGGER credentials_revoke_once BEFORE UPDATE ON credentials WHEN OLD.revoked_seq IS NOT NULL OR NEW.revoked_seq IS NULL OR NEW.revoked_by IS NULL OR NEW.credential_id IS NOT OLD.credential_id OR NEW.label IS NOT OLD.label OR NEW.audience_id IS NOT OLD.audience_id OR NEW.scopes_json IS NOT OLD.scopes_json OR NEW.created_by IS NOT OLD.created_by OR NEW.created_seq IS NOT OLD.created_seq OR NEW.expires_at_ms IS NOT OLD.expires_at_ms BEGIN SELECT RAISE(ABORT, 'a credential is revoked once, and nothing else changes'); END`,
    `CREATE TRIGGER credentials_no_delete BEFORE DELETE ON credentials BEGIN SELECT RAISE(ABORT, 'credentials are never deleted'); END`,
    noReplace("credentials", "credential_id = NEW.credential_id"),
    `CREATE TABLE credential_secrets (credential_id TEXT NOT NULL REFERENCES credentials (credential_id), slot INTEGER NOT NULL CHECK (slot >= 1), secret_sha256 TEXT NOT NULL UNIQUE CHECK (length(secret_sha256) = 64), not_after_ms INTEGER, created_seq INTEGER NOT NULL, PRIMARY KEY (credential_id, slot))`,
    `CREATE TRIGGER credential_secrets_deadline_once BEFORE UPDATE ON credential_secrets WHEN OLD.not_after_ms IS NOT NULL OR NEW.not_after_ms IS NULL OR NEW.credential_id IS NOT OLD.credential_id OR NEW.slot IS NOT OLD.slot OR NEW.secret_sha256 IS NOT OLD.secret_sha256 OR NEW.created_seq IS NOT OLD.created_seq BEGIN SELECT RAISE(ABORT, 'a secret gets its deadline once, and nothing else changes'); END`,
    `CREATE TRIGGER credential_secrets_no_delete BEFORE DELETE ON credential_secrets BEGIN SELECT RAISE(ABORT, 'secrets are never deleted'); END`,
    noReplace("credential_secrets", "(credential_id = NEW.credential_id AND slot = NEW.slot) OR secret_sha256 = NEW.secret_sha256"),
    `CREATE TABLE index_outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL CHECK (kind IN ('role', 'credential')), subject TEXT NOT NULL, role TEXT, live INTEGER NOT NULL CHECK (live IN (0, 1)), seq INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_attempt_ms INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'done', 'exhausted')))`,
    `INSERT INTO index_outbox (kind, subject, role, live, seq, attempts) SELECT 'role', person_id, role, live, seq, attempts FROM directory_outbox WHERE done = 0 ORDER BY id`,
    `DROP TABLE directory_outbox`,
  ],
  // 4: S2b. Sessions, surfaces, action and tool records (task memory is rebuilt from them), booking intents, business operations,
  // commitments and their history, the execution outbox and the agent audit (s2b/DESIGN.md, section 1). No table holds
  // an action's context values, a carried input's value, a client's field name, a tool's free-text input or a reason.
  [
    `CREATE TABLE sessions (session_id TEXT PRIMARY KEY, credential_id TEXT NOT NULL REFERENCES credentials (credential_id), audience_id TEXT NOT NULL REFERENCES audiences (audience_id), message_version TEXT NOT NULL CHECK (message_version IN ('0.9.1', '1.0')), task_id TEXT, task_version INTEGER, toolchain_epoch INTEGER NOT NULL, created_seq INTEGER NOT NULL, expires_at_ms INTEGER NOT NULL, ended_seq INTEGER, end_code TEXT, CHECK ((task_id IS NULL) = (task_version IS NULL)))`,
    `CREATE TRIGGER sessions_end_once BEFORE UPDATE ON sessions WHEN OLD.ended_seq IS NOT NULL OR NEW.ended_seq IS NULL OR NEW.end_code IS NULL OR NEW.session_id IS NOT OLD.session_id OR NEW.credential_id IS NOT OLD.credential_id OR NEW.audience_id IS NOT OLD.audience_id OR NEW.message_version IS NOT OLD.message_version OR NEW.task_id IS NOT OLD.task_id OR NEW.task_version IS NOT OLD.task_version OR NEW.toolchain_epoch IS NOT OLD.toolchain_epoch OR NEW.created_seq IS NOT OLD.created_seq OR NEW.expires_at_ms IS NOT OLD.expires_at_ms BEGIN SELECT RAISE(ABORT, 'a session ends once, and nothing else changes'); END`,
    `CREATE TRIGGER sessions_no_delete BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'sessions are never deleted'); END`,
    noReplace("sessions", "session_id = NEW.session_id"),
    `CREATE TABLE session_references (session_id TEXT NOT NULL REFERENCES sessions (session_id), ordinal INTEGER NOT NULL, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, publication_id TEXT NOT NULL REFERENCES publications (publication_id), step TEXT, PRIMARY KEY (session_id, ordinal))`,
    ...insertOnly("session_references"),
    noReplace("session_references", "session_id = NEW.session_id AND ordinal = NEW.ordinal"),
    `CREATE TABLE surfaces (surface_id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES sessions (session_id), ordinal INTEGER NOT NULL, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, message_version TEXT NOT NULL, envelope TEXT NOT NULL, catalog_id TEXT NOT NULL, approval_id TEXT NOT NULL REFERENCES approvals (approval_id), approval_generation INTEGER NOT NULL, publication_id TEXT NOT NULL REFERENCES publications (publication_id), toolchain_epoch INTEGER NOT NULL, issued_generation INTEGER NOT NULL, pins_json TEXT NOT NULL, state_id TEXT NOT NULL, step TEXT, actions_json TEXT NOT NULL, inputs_json TEXT NOT NULL, emitted_sha256 TEXT NOT NULL, issued_seq INTEGER NOT NULL, expires_at_ms INTEGER NOT NULL, replaced_seq INTEGER, confirmation_json TEXT, confirmation_sha256 TEXT, CHECK ((confirmation_json IS NULL) = (confirmation_sha256 IS NULL)), UNIQUE (session_id, ordinal))`,
    `CREATE UNIQUE INDEX surfaces_current ON surfaces (session_id) WHERE replaced_seq IS NULL`,
    `CREATE TRIGGER surfaces_replace_once BEFORE UPDATE ON surfaces WHEN OLD.replaced_seq IS NOT NULL OR NEW.replaced_seq IS NULL OR NEW.surface_id IS NOT OLD.surface_id OR NEW.session_id IS NOT OLD.session_id OR NEW.ordinal IS NOT OLD.ordinal OR NEW.composition IS NOT OLD.composition OR NEW.version IS NOT OLD.version OR NEW.definition_sha256 IS NOT OLD.definition_sha256 OR NEW.message_version IS NOT OLD.message_version OR NEW.envelope IS NOT OLD.envelope OR NEW.catalog_id IS NOT OLD.catalog_id OR NEW.approval_id IS NOT OLD.approval_id OR NEW.approval_generation IS NOT OLD.approval_generation OR NEW.publication_id IS NOT OLD.publication_id OR NEW.toolchain_epoch IS NOT OLD.toolchain_epoch OR NEW.issued_generation IS NOT OLD.issued_generation OR NEW.pins_json IS NOT OLD.pins_json OR NEW.state_id IS NOT OLD.state_id OR NEW.step IS NOT OLD.step OR NEW.actions_json IS NOT OLD.actions_json OR NEW.inputs_json IS NOT OLD.inputs_json OR NEW.emitted_sha256 IS NOT OLD.emitted_sha256 OR NEW.issued_seq IS NOT OLD.issued_seq OR NEW.expires_at_ms IS NOT OLD.expires_at_ms OR NEW.confirmation_json IS NOT OLD.confirmation_json OR NEW.confirmation_sha256 IS NOT OLD.confirmation_sha256 BEGIN SELECT RAISE(ABORT, 'a surface is replaced once, and nothing else changes'); END`,
    `CREATE TRIGGER surfaces_no_delete BEFORE DELETE ON surfaces BEGIN SELECT RAISE(ABORT, 'surfaces are never deleted'); END`,
    noReplace("surfaces", "surface_id = NEW.surface_id OR (session_id = NEW.session_id AND ordinal = NEW.ordinal) OR (NEW.replaced_seq IS NULL AND session_id = NEW.session_id AND replaced_seq IS NULL)"),
    `CREATE TABLE action_records (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL REFERENCES sessions (session_id), surface_id TEXT, action TEXT, component_id TEXT, accepted INTEGER NOT NULL CHECK (accepted IN (0, 1)), code TEXT NOT NULL, reason TEXT, field_codes_json TEXT NOT NULL, present_json TEXT NOT NULL, commitment_key TEXT, operation_id TEXT, seq INTEGER NOT NULL, material_json TEXT)`,
    ...insertOnly("action_records"),
    noReplace("action_records", "NEW.id IS NOT NULL AND id = NEW.id"),
    `CREATE TABLE tool_records (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL REFERENCES sessions (session_id), tool TEXT NOT NULL, ok INTEGER NOT NULL CHECK (ok IN (0, 1)), code TEXT, output_json TEXT NOT NULL, entity_key TEXT, commitment_key TEXT, seq INTEGER NOT NULL)`,
    ...insertOnly("tool_records"),
    noReplace("tool_records", "NEW.id IS NOT NULL AND id = NEW.id"),
    `CREATE TABLE booking_intents (intent_id TEXT PRIMARY KEY, details_key TEXT NOT NULL, ordinal INTEGER NOT NULL, hotel_id TEXT NOT NULL, check_in TEXT NOT NULL, check_out TEXT NOT NULL, guests INTEGER NOT NULL, created_session TEXT NOT NULL, created_seq INTEGER NOT NULL, UNIQUE (details_key, ordinal))`,
    ...insertOnly("booking_intents"),
    noReplace("booking_intents", "intent_id = NEW.intent_id OR (details_key = NEW.details_key AND ordinal = NEW.ordinal)"),
    `CREATE TABLE operations (operation_id TEXT PRIMARY KEY CHECK (length(operation_id) = 64), kind TEXT NOT NULL, entity_json TEXT NOT NULL, created_seq INTEGER NOT NULL)`,
    ...insertOnly("operations"),
    noReplace("operations", "operation_id = NEW.operation_id"),
    `CREATE TABLE commitments (key TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES operations (operation_id), attempt INTEGER NOT NULL CHECK (attempt >= 1), session_id TEXT NOT NULL REFERENCES sessions (session_id), surface_id TEXT NOT NULL REFERENCES surfaces (surface_id), credential_id TEXT NOT NULL, composition TEXT NOT NULL, version INTEGER NOT NULL, definition_sha256 TEXT NOT NULL, approval_id TEXT NOT NULL, approval_generation INTEGER NOT NULL, publication_id TEXT NOT NULL, message_version TEXT NOT NULL, action TEXT NOT NULL, component_id TEXT NOT NULL, payload_json TEXT NOT NULL, adapter TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'succeeded', 'failed')), accepted_seq INTEGER NOT NULL, accepted_generation INTEGER NOT NULL, confirmation_sha256 TEXT NOT NULL, UNIQUE (operation_id, attempt))`,
    // O8: at most one commitment holds an operation's lock. Failed (always a proven no-effect failure) never does.
    `CREATE UNIQUE INDEX commitments_operation_lock ON commitments (operation_id) WHERE status IN ('pending', 'unknown', 'succeeded')`,
    `CREATE UNIQUE INDEX commitments_surface_once ON commitments (surface_id)`,
    // COM-4: a terminal outcome never changes; only pending and unknown move, and only forward; nothing else changes.
    `CREATE TRIGGER commitments_lifecycle BEFORE UPDATE ON commitments WHEN OLD.status IN ('succeeded', 'failed') OR NOT (NEW.status IN ('succeeded', 'failed', 'unknown')) OR NEW.key IS NOT OLD.key OR NEW.operation_id IS NOT OLD.operation_id OR NEW.attempt IS NOT OLD.attempt OR NEW.session_id IS NOT OLD.session_id OR NEW.surface_id IS NOT OLD.surface_id OR NEW.credential_id IS NOT OLD.credential_id OR NEW.composition IS NOT OLD.composition OR NEW.version IS NOT OLD.version OR NEW.definition_sha256 IS NOT OLD.definition_sha256 OR NEW.approval_id IS NOT OLD.approval_id OR NEW.approval_generation IS NOT OLD.approval_generation OR NEW.publication_id IS NOT OLD.publication_id OR NEW.message_version IS NOT OLD.message_version OR NEW.action IS NOT OLD.action OR NEW.component_id IS NOT OLD.component_id OR NEW.payload_json IS NOT OLD.payload_json OR NEW.adapter IS NOT OLD.adapter OR NEW.accepted_seq IS NOT OLD.accepted_seq OR NEW.accepted_generation IS NOT OLD.accepted_generation OR NEW.confirmation_sha256 IS NOT OLD.confirmation_sha256 BEGIN SELECT RAISE(ABORT, 'a commitment only moves forward, a terminal outcome never changes, and nothing else changes'); END`,
    `CREATE TRIGGER commitments_no_delete BEFORE DELETE ON commitments BEGIN SELECT RAISE(ABORT, 'commitments are never deleted'); END`,
    noReplace("commitments", "key = NEW.key OR (operation_id = NEW.operation_id AND attempt = NEW.attempt) OR surface_id = NEW.surface_id OR (NEW.status IN ('pending', 'unknown', 'succeeded') AND operation_id = NEW.operation_id AND status IN ('pending', 'unknown', 'succeeded'))"),
    `CREATE TABLE commitment_history (id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL REFERENCES commitments (key), status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'succeeded', 'failed')), source TEXT NOT NULL CHECK (source IN ('acceptance', 'adapter', 'reconciliation', 'exhausted', 'person')), evidence TEXT, actor_id TEXT, seq INTEGER NOT NULL)`,
    ...insertOnly("commitment_history"),
    noReplace("commitment_history", "NEW.id IS NOT NULL AND id = NEW.id"),
    `CREATE TABLE execution_outbox (key TEXT PRIMARY KEY REFERENCES commitments (key), adapter TEXT NOT NULL, state TEXT NOT NULL CHECK (state IN ('queued', 'invoking', 'scheduled', 'done', 'dead')), attempts INTEGER NOT NULL DEFAULT 0, next_attempt_ms INTEGER NOT NULL, lease_until_ms INTEGER, last_code TEXT, accepted_seq INTEGER NOT NULL)`,
    `CREATE TRIGGER execution_outbox_no_delete BEFORE DELETE ON execution_outbox BEGIN SELECT RAISE(ABORT, 'outbox rows are never deleted'); END`,
    `CREATE TRIGGER execution_outbox_final BEFORE UPDATE ON execution_outbox WHEN OLD.state IN ('done', 'dead') OR NEW.key IS NOT OLD.key OR NEW.adapter IS NOT OLD.adapter OR NEW.attempts < OLD.attempts OR NEW.accepted_seq IS NOT OLD.accepted_seq BEGIN SELECT RAISE(ABORT, 'an outbox row only moves forward, and a finished one never changes'); END`,
    // B1 (the S2b review): a person's settlement is first a durable, authorized intent, with its actor; only then may the
    // adapter be asked or fenced. One open intent per commitment; it moves forward once and keeps its actor.
    `CREATE TABLE settlements (settlement_id TEXT PRIMARY KEY, key TEXT NOT NULL REFERENCES commitments (key), requested TEXT NOT NULL CHECK (requested IN ('succeeded', 'failed')), expected_status TEXT NOT NULL CHECK (expected_status IN ('pending', 'unknown')), actor_id TEXT NOT NULL, authorized_seq INTEGER NOT NULL, lease_until_ms INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL CHECK (state IN ('authorized', 'applied', 'no-evidence', 'superseded')), evidence TEXT, finalized_seq INTEGER)`,
    `CREATE UNIQUE INDEX settlements_open ON settlements (key) WHERE state = 'authorized'`,
    `CREATE TRIGGER settlements_forward BEFORE UPDATE ON settlements WHEN OLD.state <> 'authorized' OR NEW.settlement_id IS NOT OLD.settlement_id OR NEW.key IS NOT OLD.key OR NEW.requested IS NOT OLD.requested OR NEW.expected_status IS NOT OLD.expected_status OR NEW.actor_id IS NOT OLD.actor_id OR NEW.authorized_seq IS NOT OLD.authorized_seq OR NEW.attempts < OLD.attempts BEGIN SELECT RAISE(ABORT, 'a settlement intent only moves forward, once, and keeps its actor'); END`,
    `CREATE TRIGGER settlements_no_delete BEFORE DELETE ON settlements BEGIN SELECT RAISE(ABORT, 'settlements are never deleted'); END`,
    noReplace("settlements", "settlement_id = NEW.settlement_id OR (NEW.state = 'authorized' AND key = NEW.key AND state = 'authorized')"),
    `CREATE TABLE agent_audit (seq INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, credential_id TEXT, op TEXT NOT NULL, session_id TEXT, subject_id TEXT, outcome_code TEXT NOT NULL, generation INTEGER NOT NULL, toolchain_epoch INTEGER NOT NULL)`,
    ...insertOnly("agent_audit"),
    noReplace("agent_audit", "NEW.seq IS NOT NULL AND seq = NEW.seq"),
    `INSERT INTO meta (key, value) VALUES ('alarm_turn', '0')`,
  ],
];

export const SCHEMA_VERSION = MIGRATIONS.length;
