/**
 * Write operations the browser can settle after losing an answer.
 *
 * A write route that carries an `opId` claims it at the moment it writes. `settle` answers whether that operation
 * was applied, and if it was not, fences it so that it never can be. A delayed or still-queued copy of the request
 * that arrives later is refused before it writes. Both run inside the agent's single JavaScript thread, and each
 * write route reaches its write synchronously from the claim, so nothing interleaves between the check and the
 * write. After settling, reading the project back is therefore conclusive.
 *
 * What this does not cover: the record lives in this process. If the agent restarts, earlier operations are no
 * longer known, but a request in flight to the old process died with it, so the file on disk is the whole truth.
 * The browser reads it back after settling in every case. The record keeps the most recent operations and drops
 * the oldest beyond a fixed bound.
 */
const LIMIT = 5000;
const applied = new Set<string>();
const fenced = new Set<string>();

function remember(set: Set<string>, opId: string) {
  set.add(opId);
  if (set.size > LIMIT) set.delete(set.values().next().value as string);
}

/** The operation id a write request carries: undefined when it sends none, null when it is malformed. */
export function operationId(body: Record<string, unknown>): string | undefined | null {
  const opId = body.opId;
  if (opId === undefined) return undefined;
  return typeof opId === "string" && /^[A-Za-z0-9-]{8,64}$/.test(opId) ? opId : null;
}

/** True when this operation already wrote: a retry or a duplicate delivery, which must not write again. */
export function alreadyApplied(opId: string | undefined): boolean {
  return opId !== undefined && applied.has(opId);
}

/**
 * Call immediately before the write, in the same synchronous run as it. False for an operation already settled as
 * not applied, which must not write; otherwise the operation is recorded as applied.
 */
export function claimWrite(opId: string | undefined): boolean {
  if (opId === undefined) return true;
  if (fenced.has(opId)) return false;
  remember(applied, opId);
  return true;
}

/** Whether the operation was applied. If it was not, it is fenced and can no longer be. */
export function settle(opId: string): { applied: boolean } {
  if (applied.has(opId)) return { applied: true };
  remember(fenced, opId);
  return { applied: false };
}

/** JSON with object keys in a fixed order: two equal documents compare equal however they were built. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v as Record<string, unknown>).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  );
}
