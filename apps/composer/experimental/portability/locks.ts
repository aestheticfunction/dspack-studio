/**
 * A6.3b (A6.3-D2, A6.3-D3; A6.3b.md, section 2 rows 2 and 4): the Web Locks a restore and its recovery use.
 *
 * `restoreLock` is a restore's own. Since SW-1 the list's lock is also taken by every other writer of the project list in this
 * build (app/project-list.ts), and it and the browser's Web Locks are in app/web-locks.ts; they are given on here.
 *
 * - `restoreLock(id)` is held by a restore for its whole life, and by the sweep and both recovery actions for all of
 *   their destructive work. Destructive work never starts on having merely seen the lock free: it runs inside it.
 * - `REGISTRY_LOCK` is taken around a restore's own two writes of the project list only, and Finish restoring's: adding
 *   the project (its commit), and then opening it (shell/projects-home.tsx). The restore lets go of it in between, and
 *   of its own lock before the opening, so neither is ever asked for by a holder of it.
 *
 * Without Web Locks (`browserLocks()` answers null) there is no reliable way to tell a live restore from an abandoned
 * one: no restore starts, nothing is cleaned up and no recovery action is offered (RD-2).
 */

export { browserLocks, locksFrom, REGISTRY_LOCK, type Locks } from "../../app/web-locks";
export const restoreLock = (id: string): string => `composer.experimental.restore.${id}`;
