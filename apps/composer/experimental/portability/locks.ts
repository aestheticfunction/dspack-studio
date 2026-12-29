/**
 * A6.3b (A6.3-D2, A6.3-D3; A6.3b.md, section 2 rows 2 and 4): the Web Locks a restore and its recovery use.
 *
 * Restore-specific coordination for bounded Pilot A use. Only restores and their recovery take these locks; every other
 * writer of the project list takes none, so nothing here protects against them, and nothing claims to.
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

export const restoreLock = (id: string): string => `composer.experimental.restore.${id}`;
export const REGISTRY_LOCK = "composer.projects.v1";

export interface Locks {
  /** Runs `work` holding `name` exclusively if it is free now. Not free: `work` does not run. */
  ifAvailable<T>(name: string, work: () => Promise<T>): Promise<{ granted: true; value: T } | { granted: false }>;
  /** Waits for `name`, then runs `work` holding it. */
  exclusive<T>(name: string, work: () => Promise<T>): Promise<T>;
}

type LockManagerLike = {
  request(name: string, options: { mode?: "exclusive"; ifAvailable?: boolean }, callback: (lock: unknown) => Promise<unknown> | unknown): Promise<unknown>;
};

export function locksFrom(manager: LockManagerLike): Locks {
  return {
    async ifAvailable<T>(name: string, work: () => Promise<T>) {
      let ran = false;
      let value: T | undefined;
      await manager.request(name, { mode: "exclusive", ifAvailable: true }, async (lock) => {
        if (lock === null) return;
        ran = true;
        value = await work();
      });
      return ran ? { granted: true as const, value: value as T } : { granted: false as const };
    },
    async exclusive<T>(name: string, work: () => Promise<T>) {
      let value: T | undefined;
      await manager.request(name, { mode: "exclusive" }, async () => {
        value = await work();
      });
      return value as T;
    },
  };
}

/** This browser's Web Locks, or null when it has none (or refuses them). */
export function browserLocks(): Locks | null {
  try {
    const manager = typeof navigator !== "undefined" ? (navigator as { locks?: LockManagerLike }).locks : undefined;
    return manager && typeof manager.request === "function" ? locksFrom(manager) : null;
  } catch {
    return null;
  }
}
