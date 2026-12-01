-- S1b remediation (independent review B1, B3, B4). Each statement is on one line.
-- directory_guard: a directory write's preconditions, checked inside its own batch (one D1 transaction). A guard row
-- whose condition is false violates its named CHECK, which aborts and rolls back the whole batch; a batch that
-- commits deletes its guard rows, so the table is always empty between transactions.
CREATE TABLE directory_guard (reason TEXT NOT NULL, ok INTEGER NOT NULL, CONSTRAINT standing CHECK (reason <> 'standing' OR ok = 1), CONSTRAINT target CHECK (reason <> 'target' OR ok = 1), CONSTRAINT last_admin CHECK (reason <> 'last-admin' OR ok = 1), CONSTRAINT toolchain CHECK (reason <> 'toolchain' OR ok = 1));
-- toolchain_epochs: the authoritative record of which build may authorize, and since when (B1). Epochs only rise;
-- at most one is active and at most one pending; a state only moves forward; nothing is deleted.
CREATE TABLE toolchain_epochs (epoch INTEGER PRIMARY KEY, build_sha256 TEXT NOT NULL, state TEXT NOT NULL CHECK (state IN ('pending', 'active', 'retired', 'abandoned')), recorded_at_ms INTEGER NOT NULL, not_before_ms INTEGER NOT NULL, activated_at_ms INTEGER, closed_at_ms INTEGER);
CREATE UNIQUE INDEX toolchain_one_active ON toolchain_epochs (state) WHERE state = 'active';
CREATE UNIQUE INDEX toolchain_one_pending ON toolchain_epochs (state) WHERE state = 'pending';
CREATE TRIGGER toolchain_epochs_rise BEFORE INSERT ON toolchain_epochs WHEN NEW.epoch <= (SELECT COALESCE(MAX(epoch), 0) FROM toolchain_epochs) BEGIN SELECT RAISE(ABORT, 'toolchain epochs only rise'); END;
CREATE TRIGGER toolchain_epochs_forward BEFORE UPDATE ON toolchain_epochs WHEN NOT ((OLD.state = 'pending' AND NEW.state IN ('active', 'abandoned')) OR (OLD.state = 'active' AND NEW.state = 'retired')) OR NEW.epoch IS NOT OLD.epoch OR NEW.build_sha256 IS NOT OLD.build_sha256 OR NEW.recorded_at_ms IS NOT OLD.recorded_at_ms OR NEW.not_before_ms IS NOT OLD.not_before_ms BEGIN SELECT RAISE(ABORT, 'toolchain states only move forward'); END;
CREATE TRIGGER toolchain_epochs_no_delete BEFORE DELETE ON toolchain_epochs BEGIN SELECT RAISE(ABORT, 'toolchain epochs are never deleted'); END;
-- N2: replacement semantics (INSERT OR REPLACE, REPLACE) delete the conflicting row without firing DELETE triggers.
CREATE TRIGGER directory_audit_no_replace BEFORE INSERT ON directory_audit WHEN NEW.id IS NOT NULL AND EXISTS (SELECT 1 FROM directory_audit WHERE id = NEW.id) BEGIN SELECT RAISE(ABORT, 'directory_audit is insert-only'); END;
