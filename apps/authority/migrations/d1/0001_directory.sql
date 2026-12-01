-- The directory (S1b): who exists, and which project a person can be routed to. Tenant-level identity facts live
-- here (tenants, people, tenant admins); project roles live in each project's Durable Object, which this only indexes.
-- Each statement is on one line, so the file can be applied statement by statement.
CREATE TABLE directory_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO directory_meta (key, value) VALUES ('schema_version', '1');
CREATE TABLE tenants (tenant_id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, status TEXT NOT NULL CHECK (status IN ('active', 'disabled')), created_at TEXT NOT NULL);
CREATE TABLE projects (project_id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants (tenant_id), slug TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('active', 'deleting', 'deleted')), jurisdiction TEXT, created_at TEXT NOT NULL, UNIQUE (tenant_id, slug));
CREATE TABLE people (person_id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants (tenant_id), email_lower TEXT NOT NULL, access_iss TEXT, access_sub TEXT, status TEXT NOT NULL CHECK (status IN ('invited', 'active', 'disabled')), authz_epoch INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, UNIQUE (tenant_id, email_lower), UNIQUE (tenant_id, access_iss, access_sub));
CREATE TABLE tenant_admins (tenant_id TEXT NOT NULL REFERENCES tenants (tenant_id), person_id TEXT NOT NULL REFERENCES people (person_id), granted_at TEXT NOT NULL, revoked_at TEXT);
CREATE UNIQUE INDEX tenant_admins_live ON tenant_admins (tenant_id, person_id) WHERE revoked_at IS NULL;
CREATE TABLE membership_index (project_id TEXT NOT NULL, person_id TEXT NOT NULL, role TEXT NOT NULL, authz_seq INTEGER NOT NULL, PRIMARY KEY (project_id, person_id, role));
CREATE TABLE fence_outbox (project_id TEXT NOT NULL, person_id TEXT NOT NULL, epoch INTEGER NOT NULL, PRIMARY KEY (project_id, person_id));
CREATE TABLE directory_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor_person_id TEXT, op TEXT NOT NULL, target TEXT, outcome TEXT NOT NULL);
CREATE TRIGGER directory_audit_no_update BEFORE UPDATE ON directory_audit BEGIN SELECT RAISE(ABORT, 'directory_audit is insert-only'); END;
CREATE TRIGGER directory_audit_no_delete BEFORE DELETE ON directory_audit BEGIN SELECT RAISE(ABORT, 'directory_audit is insert-only'); END;
