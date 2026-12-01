/**
 * Toolchain transitions (B1, decision 138): the authoritative, durable record of which build may authorize, kept in
 * the directory (D1 `toolchain_epochs`), and the account owner's operations on it. None of these is an application
 * route: like the first tenant admin (S0 4.7), a transition is the Cloudflare account owner's act, run as part of a
 * deployment's preflight and activation (docs/repositioning/s1b/README.md section 5, s1c/README.md section 6). The
 * Worker and every project's object only read and enforce it.
 *
 * The ordering:
 *   1. begin(B): records epoch N+1 for build B as `pending`, with its principal bounds and the earliest time it may
 *      activate. From this commit the maintenance barrier is up. Every Worker refuses, for every project, the
 *      operations that can create authority: submissions, validations, approvals, restorations, publications, and
 *      credential issuance and rotation. Reads, withdrawals, revocations and role changes continue.
 *   2. drain: activation is refused until the pending epoch's `not_before`, at least the drain floor after begin (below).
 *      By then no principal read before begin can be used: every object refuses it by age.
 *   3. activate(N+1): in one transaction, the active epoch is retired and N+1 becomes active. A Worker or object
 *      running any other build refuses every project operation from now on; one running build B serves.
 *   Or abandon(N+1): the pending epoch is closed and the barrier lifts, with epoch N still active.
 * Epochs only rise; returning to an earlier build is a new epoch, so nothing approved or published under an earlier
 * epoch counts again (decision 138). A transition that has begun but not activated is described as pending.
 *
 * The drain floor (S1c, the follow-up review's second residual finding). Each epoch records its principal bounds: the
 * longest principal lifetime, and the widest future tolerance, that any Worker of its build may be configured with.
 * A Worker configured beyond its epoch's bounds refuses to serve (directory.ts). The floor is computed from the
 * outgoing and incoming epochs together, never from the incoming configuration alone:
 *
 *     floor = max(lifetime_out, lifetime_in) + 2 * max(tolerance_out, tolerance_in) + margin
 *
 * Why 2 * tolerance. A principal read before begin carries a stamp from its Worker's clock, which may run up to the
 * tolerance ahead (anything further ahead is refused). It is decided at most a lifetime later on the deciding object's
 * clock, which may run up to the tolerance behind. So it can be decided until begin + lifetime + 2 * tolerance in real
 * time. The margin covers the directory commit and the operator's own timing. This assumes:
 *   - every Worker's and object's clock is within the tolerance of true time;
 *   - begin and activate are timed on one operator clock, so their difference is a true duration.
 * Zero, negative and insufficient drains are refused here, and the directory's own schema refuses them too
 * (migrations/d1/0003_s1c.sql). It is a bound verified locally against these assumptions. It is not a production
 * guarantee until the clocks' skew is measured (s1c/README.md, section 6).
 */
import { clearGuards, failedGuard, guard, toolchainOf } from "./directory";
import { recordedBounds, validBounds, type PrincipalBounds } from "./internal";

export const DRAIN_MARGIN_MS = 1_000;

/** The least time between begin and activation, across the outgoing and the incoming epoch. */
export const drainFloorMs = (outgoing: PrincipalBounds, incoming: PrincipalBounds) =>
  Math.max(outgoing.lifetimeMs, incoming.lifetimeMs) + 2 * Math.max(outgoing.toleranceMs, incoming.toleranceMs) + DRAIN_MARGIN_MS;

export class TransitionRefused extends Error {
  constructor(readonly reason: "already-bootstrapped" | "not-bootstrapped" | "pending-exists" | "no-such-pending" | "not-drained" | "drain-too-short" | "bounds") {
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
    if (/drain below its floor/.test(String((error as Error)?.message))) throw new TransitionRefused("drain-too-short");
    throw error;
  }
}

/** The first epoch, active at once: only on a directory that has never had one. */
export async function bootstrapToolchain(db: D1Database, build: string, bounds: PrincipalBounds, nowMs = Date.now()): Promise<{ epoch: 1 }> {
  if (!validBounds(bounds)) throw new TransitionRefused("bounds");
  await run(db, [guard(db, "toolchain", `NOT EXISTS (SELECT 1 FROM toolchain_epochs)`), db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, lifetime_ms, tolerance_ms) VALUES (1, ?1, 'active', ?2, ?2, ?2, ?3, ?4)`).bind(build, nowMs, bounds.lifetimeMs, bounds.toleranceMs), audit(db, "toolchain.bootstrap", "ok", 1)], "already-bootstrapped");
  return { epoch: 1 };
}

/**
 * Begin a transition to `build`, whose Workers will serve within `bounds`: a new, higher epoch, pending. It is a
 * transition even to a build used before (a rollback): every approval and publication made under any other epoch
 * stops counting once it activates. The drain is the floor, or longer if asked; a shorter one is refused.
 */
export async function beginTransition(db: D1Database, build: string, bounds: PrincipalBounds, options: { drainMs?: number; nowMs?: number } = {}): Promise<{ epoch: number; notBeforeMs: number; drainMs: number }> {
  const nowMs = options.nowMs ?? Date.now();
  if (!validBounds(bounds)) throw new TransitionRefused("bounds");
  const active = await db.prepare(`SELECT lifetime_ms, tolerance_ms FROM toolchain_epochs WHERE state = 'active'`).first<{ lifetime_ms: number | null; tolerance_ms: number | null }>();
  if (!active) throw new TransitionRefused("not-bootstrapped");
  const floor = drainFloorMs(recordedBounds(active), bounds);
  const drain = options.drainMs ?? floor;
  if (!Number.isSafeInteger(drain) || drain <= 0 || drain < floor) throw new TransitionRefused("drain-too-short");
  const notBeforeMs = nowMs + drain;
  await run(
    db,
    [
      // The active epoch's bounds are the ones the floor was computed from (an epoch's bounds never change).
      guard(db, "toolchain", `EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'active') AND NOT EXISTS (SELECT 1 FROM toolchain_epochs WHERE state = 'pending')`),
      db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, lifetime_ms, tolerance_ms) SELECT MAX(epoch) + 1, ?1, 'pending', ?2, ?3, ?4, ?5 FROM toolchain_epochs`).bind(build, nowMs, notBeforeMs, bounds.lifetimeMs, bounds.toleranceMs),
      db.prepare(`INSERT INTO directory_audit (at, actor_person_id, op, target, outcome) SELECT ?1, NULL, 'toolchain.begin', CAST(MAX(epoch) AS TEXT), 'ok' FROM toolchain_epochs`).bind(new Date(nowMs).toISOString()),
    ],
    "pending-exists",
  );
  const row = await db.prepare(`SELECT epoch FROM toolchain_epochs WHERE state = 'pending'`).first<{ epoch: number }>();
  return { epoch: row!.epoch, notBeforeMs, drainMs: drain };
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
  const { results } = await db.prepare(`SELECT epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, closed_at_ms, lifetime_ms, tolerance_ms FROM toolchain_epochs ORDER BY epoch`).all();
  return { observed: (() => { try { return toolchainOf(results.filter((r) => r.state === "active" || r.state === "pending")); } catch { return null; } })(), history: results };
}
