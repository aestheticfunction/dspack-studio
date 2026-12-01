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
];

export const SCHEMA_VERSION = MIGRATIONS.length;
