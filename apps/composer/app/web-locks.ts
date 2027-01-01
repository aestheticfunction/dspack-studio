/**
 * The browser's Web Locks, as this build uses them, and the one lock on the list of projects.
 *
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md, sections 4 and 5). Taken out of the restore's own module, which
 * still names what a restore uses and gives these on, so that the application can reach them without reaching the restore.
 *
 * **Every writer of the list of projects in this build takes `REGISTRY_LOCK`**: create, rename, open, duplicate and remove
 * (project-list.ts), beside restores and their recovery, which were its first. A tab of another build, such as the public
 * interface before this one, takes none. No other record is written under a lock.
 *
 * **The list's lock is let go a little after the work is done** (`SETTLE_MS`), while whoever asked goes on at once. In
 * Chromium a tab that is given a lock can still read what was stored before the last holder wrote: with the lock alone, 6 of
 * 100 changes made one straight after another were lost at the size of a list, and none once it was held a little longer.
 * No specification promises what a tab reads then, so this is a margin over what was measured, and not a proof.
 */

export const REGISTRY_LOCK = "composer.projects.v1";
/** How long the list's lock is kept after its holder's work: six times the longest a list-sized write took to arrive (21 ms). */
export const SETTLE_MS = 125;

export interface Locks {
  /** Runs `work` holding `name` exclusively if it is free now. Not free: `work` does not run. */
  ifAvailable<T>(name: string, work: () => Promise<T>): Promise<{ granted: true; value: T } | { granted: false }>;
  /**
   * Waits for `name`, then runs `work` holding it. With `giveUpAfter`, rejects with a `TimeoutError` when it was not
   * given in that time, and `work` never runs. **Never waited for by a holder of the same name: that would wait for ever.**
   */
  exclusive<T>(name: string, work: () => Promise<T>, options?: { giveUpAfter?: number }): Promise<T>;
}

type LockManagerLike = {
  request(name: string, options: { mode?: "exclusive"; ifAvailable?: boolean; signal?: AbortSignal }, callback: (lock: unknown) => Promise<unknown> | unknown): Promise<unknown>;
};

const settle = () => new Promise<void>((r) => setTimeout(r, SETTLE_MS));

export function locksFrom(manager: LockManagerLike): Locks {
  /** Every lock but the list's is let go as soon as the work is done, and whoever asked goes on once it has been. */
  const take = async (name: string, options: Parameters<LockManagerLike["request"]>[1], work: (lock: unknown) => Promise<void>) => {
    if (name !== REGISTRY_LOCK) return void (await manager.request(name, options, work));
    await new Promise<void>((done, failed) => {
      const asked = manager.request(name, options, async (lock) => {
        await work(lock);
        done();
        if (lock !== null) await settle();
      });
      asked.catch(failed);
    });
  };
  return {
    async ifAvailable<T>(name: string, work: () => Promise<T>) {
      let ran = false;
      let value: T | undefined;
      await take(name, { mode: "exclusive", ifAvailable: true }, async (lock) => {
        if (lock === null) return;
        ran = true;
        value = await work();
      });
      return ran ? { granted: true as const, value: value as T } : { granted: false as const };
    },
    async exclusive<T>(name: string, work: () => Promise<T>, options: { giveUpAfter?: number } = {}) {
      let value: T | undefined;
      // A timer of its own: some browsers with Web Locks have no `AbortSignal.timeout`, and without it would take no turn.
      const waiting = new AbortController();
      const timer = options.giveUpAfter === undefined ? undefined : setTimeout(() => waiting.abort(new DOMException(`"${name}" was not given in time`, "TimeoutError")), options.giveUpAfter);
      try {
        await take(name, { mode: "exclusive", ...(timer !== undefined ? { signal: waiting.signal } : {}) }, async () => {
          clearTimeout(timer);
          value = await work();
        });
      } finally {
        clearTimeout(timer);
      }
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
