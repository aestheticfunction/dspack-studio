/**
 * What a receipt keeps, and where its item returns (CSA-3; docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md; the contract is
 * CONFIRMATION-SAFETY.md, section 7). Lists of keys only: nothing here knows a page, an example or a step, and nothing is stored.
 *
 * - **The whole item is kept**, with its key and the keys that stood before and after it when it was removed, nearest first. Another receipt that
 *   stood there counts: two neighbours then return in their first order, whichever is put back first.
 * - **It returns directly after the nearest of those before it that is still there; if none is, directly before the nearest of those after it; if none
 *   is, at the end.** No other item is moved. With no change since, that is exactly its old place.
 * - Not a history and not an undo: a receipt is one removed item, put back once or not at all.
 */

export interface Receipt<T> {
  /** Which receipt, for this page: two can hold one key, if an item came to use a held key and was removed too. */
  n: number;
  key: string;
  /** The item as it was, whole. Null until the removal is applied: the receipt's words stand from the press, and nothing can be put back yet. */
  item: T | null;
  /** The keys shown before it, nearest first; then those after it, nearest first. Other receipts are among them. */
  before: readonly string[];
  after: readonly string[];
}

/** Where a receipt's item returns among `live`: the index it is put in at. */
export function placeOf(live: readonly string[], r: Pick<Receipt<unknown>, "before" | "after">): number {
  for (const k of r.before) {
    const at = live.indexOf(k);
    if (at >= 0) return at + 1;
  }
  for (const k of r.after) {
    const at = live.indexOf(k);
    if (at >= 0) return at;
  }
  return live.length;
}

export interface Shown<R extends Receipt<unknown> = Receipt<unknown>> {
  key: string;
  /** Set where the place holds a receipt and not an item. */
  receipt?: R;
}

/**
 * What is shown: the list, with each receipt where its item would return now. The same rule as putting back, applied to the receipts in the order
 * they were taken, so a receipt stands exactly where pressing Put back would put its item.
 */
export function arrange<R extends Receipt<unknown>>(live: readonly string[], receipts: readonly R[]): Shown<R>[] {
  const shown: Shown<R>[] = live.map((key) => ({ key }));
  for (const receipt of receipts) shown.splice(placeOf(shown.map((s) => s.key), receipt), 0, { key: receipt.key, receipt });
  return shown;
}

let taken = 0;
/** A receipt for the item shown at `at`: `item` is the copy to keep, null while the removal is not applied yet. */
export function take<T>(shown: readonly Shown[], at: number, item: T | null): Receipt<T> | null {
  const it = shown[at];
  if (!it || it.receipt) return null;
  return { n: ++taken, key: it.key, item, before: shown.slice(0, at).map((s) => s.key).reverse(), after: shown.slice(at + 1).map((s) => s.key) };
}

/** The list with a receipt's item back in it. Null if its key is in the list all the same: nothing is overwritten or renamed. */
export function putBack<T>(live: readonly T[], keyOf: (item: T) => string, r: Receipt<T>): T[] | null {
  if (r.item === null) return null;
  const keys = live.map(keyOf);
  if (keys.includes(r.key)) return null;
  const next = live.slice();
  next.splice(placeOf(keys, r), 0, r.item);
  return next;
}

/** The keys receipts hold: taken, for a new item's key. */
export const heldKeys = (receipts: readonly Receipt<unknown>[]): string[] => receipts.map((r) => r.key);

/**
 * One list's receipts for this page, for one owner at a time (a draft of a composition of a project). In memory only. Shown another owner, or
 * none, they are gone: the list was left, approved or discarded.
 */
export function holder<R extends Receipt<unknown>>() {
  const none: readonly R[] = [];
  let owner: string | null = null;
  let held = none;
  const heard = new Set<() => void>();
  const tell = () => heard.forEach((f) => f());
  const show = (next: string | null) => {
    if (next === owner) return;
    owner = next;
    if (held === none) return;
    held = none;
    tell();
  };
  return {
    /** The list shown now: `null` for one that has no receipts (not a draft, or nothing). Anything but the owner empties them. */
    show,
    /** What is open now is `within`'s (a project): an owner that is not of it is left, with its receipts. */
    within(of: string) {
      if (owner !== null && !owner.startsWith(`${of}|`)) show(null);
    },
    of: (who: string): readonly R[] => (who === owner ? held : none),
    change(who: string, to: (held: readonly R[]) => readonly R[]) {
      if (who !== owner) return;
      const next = to(held);
      if (next === held) return;
      held = next.length ? next : none;
      tell();
    },
    subscribe(f: () => void) {
      heard.add(f);
      return () => void heard.delete(f);
    },
  };
}
