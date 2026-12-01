/**
 * Toolchain transitions (B1, decision 138): the authoritative, durable record of which build may authorize, kept in
 * the directory (D1 `toolchain_epochs`), and the account owner's operations on it. None of these is an application
 * route: like the first tenant admin (S0 4.7), a transition is the Cloudflare account owner's act, run as part of a
 * deployment's preflight and activation (docs/repositioning/s1b/README.md, section 5). The Worker and every project's
 * object only read and enforce it.
 *
 * The ordering:
 *   1. begin(B): records epoch N+1 for build B as `pending`, with the earliest time it may activate. From this commit
 *      the maintenance barrier is up: every Worker refuses the operations that can create authority (submissions,
 *      validations, approvals, restorations) for every project. Reads, withdrawals and role changes continue.
 *   2. drain: activation is refused until the pending epoch's `not_before`, which begin sets to at least a principal's
 *      lifetime plus the future tolerance plus a margin after begin. By then no principal read before begin can be
 *      used: every object refuses it by age.
 *   3. activate(N+1): in one transaction, the active epoch is retired and N+1 becomes active. A Worker or object
 *      running any other build refuses every project operation from now on; one running build B serves.
 *   Or abandon(N+1): the pending epoch is closed and the barrier lifts, with epoch N still active.
 * Epochs only rise; returning to an earlier build is a new epoch, so nothing approved under an earlier epoch counts
 * again (decision 138). A transition that has begun but not activated is described as pending, never as applied.
 */
import { clearGuards, failedGuard, guard, toolchainOf } from "./directory";

export const DRAIN_MARGIN_MS = 1_000;

/** The least time a pending transition must wait before it may activate, for a given principal lifetime and tolerance. */
export const drainMs = (lifetimeMs: number, futureToleranceMs: number) => lifetimeMs + futureToleranceMs + DRAIN_MARGIN_MS;

export class TransitionRefused extends Error {
  constructor(readonly reason: "already-bootstrapped" | "not-bootstrapped" | "pending-exists" | "no-such-pending" | "not-drained") {
    super(`toolchain transition refused: ${reason}`);
  }
}

const audit = (db: D1Database, op: string, outcome: string, epoch: number | null) =>
  db.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) VALUES (?1, NULL, ?2, ?3, ?4)`).bind(new Date().toISOString(), op, epoch === null ? null : String(epoch), outcome);

async function run(db: D1Database, statements: D1PreparedStatement[], reason: TransitionRefused["reason"]): Promise<void> {
  try {
    await db.batch([...statements, clearGuards(db)]);
  } catch (error) {
    if (failedGuard(error) === "toolchain") throw new TransitionRefused(reason);
    throw error;
  }
}

/** The first epoch, active at once: only on a directory that has never had one. */
export async function bootstrapToolchain(db: D1Database, build: string, nowMs = Date.now()): Promise<{ epoch: 1 }> {
  await run(db, [guard(db, "toolchain", `NOT EXISTS (SELECT 1 FROM toolchain_epochs)`), db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms) VALUES (1, ?1, 'active', ?2, ?2, ?2)`).bind(build, nowMs), audit(db, "toolchain.bootstrap", "ok", 1)], "already-bootstrapped");
  return { epoch: 1 };
}

/**
 * Begin a transition to `build`: a new, higher epoch, pending. It is a transition even to a build used before (a
 * rollback): every approval made under any other epoch stops counting once it activates.
 */
export async function beginTransition(db: D1Database, build: string, drain: number, nowMs = Date.now()): Promise<{ epoch: number; notBeforeMs: number }> {
  const notBeforeMs = nowMs + drain;
  await run(
    db,
    [
      guard(db, "toolchain", `EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'active') AND NOT EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'pending')`),
      db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms) SELECT MAX(epoch) + 1, ?1, 'pending', ?2, ?3 FROM toolchain_epochs`).bind(build, nowMs, notBeforeMs),
      db.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) SELECT ?1, NULL, 'toolchain.begin', CAST(MAX(epoch) AS TEXT), 'ok' FROM toolchain_epochs`).bind(new Date(nowMs).toISOString()),
    ],
    "pending-exists",
  );
  const row = await db.prepare(`SELECT epoch FROM toolchain_epochs WHERE state = 'pending'`).first<{ epoch: number }>();
  return { epoch: row!.epoch, notBeforeMs };
}

/** Activate a pending transition, once drained. One transaction: the old epoch retired, the new one active. */
export async function activateTransition(db: D1Database, epoch: number, nowMs = Date.now()): Promise<{ epoch: number }> {
  const pending = await db.prepare(`SELECT not_before_ms FROM toolchain_epochs WHERE epoch = ?1 AND state = 'pending'`).bind(epoch).first<{ not_before_ms: number }>();
  if (!pending) throw new TransitionRefused("no-such-pending");
  if (nowMs < pending.not_before_ms) throw new TransitionRefused("not-drained");
  await run(
    db,
    [
      guard(db, "toolchain", `EXISTS (SELECT 1 FROM toolchain_epochs WHERE epoch = ?1 AND state = 'pending' AND not_before_ms <= ?2) AND EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'active')`, epoch, nowMs),
      db.prepare(`UPDATE toolchain_epochs SET state = 'retired', closed_at_ms = ?1 WHERE state = 'active'`).bind(nowMs),
      db.prepare(`UPDATE toolchain_epochs SET state = 'active', activated_at_ms = ?2 WHERE epoch = ?1 AND state = 'pending'`).bind(epoch, nowMs),
      audit(db, "toolchain.activate", "ok", epoch),
    ],
    "no-such-pending",
  );
  return { epoch };
}

/** Abandon a pending transition (a deployment that will not go ahead): the barrier lifts, the active epoch stays. */
export async function abandonTransition(db: D1Database, epoch: number, nowMs = Date.now()): Promise<void> {
  await run(db, [guard(db, "toolchain", `EXISTS (SELECT 1 FROM toolchain_epochs WHERE epoch = ?1 AND state = 'pending')`, epoch), db.prepare(`UPDATE toolchain_epochs SET state = 'abandoned', closed_at_ms = ?2 WHERE epoch = ?1 AND state = 'pending'`).bind(epoch, nowMs), audit(db, "toolchain.abandon", "ok", epoch)], "no-such-pending");
}

/** The state as an operator reads it: the active epoch, the pending one if any. */
export async function toolchainState(db: D1Database) {
  const { results } = await db.prepare(`SELECT epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, closed_at_ms FROM toolchain_epochs ORDER BY epoch`).all();
  return { observed: (() => { try { return toolchainOf(results.filter((r) => r.state === "active" || r.state === "pending")); } catch { return null; } })(), history: results };
}
