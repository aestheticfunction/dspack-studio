/**
 * A6.2-D6: release history for a save.
 * FAILING-FIRST STUB: the signature is final; the body is not written yet.
 */
export interface History {
  previousBases: string[];
  incomplete: boolean;
}
export type RestoredHistory = null | "unreadable" | { file: string; previous: readonly string[]; incomplete: boolean };
export function historyForSave(_saving: string, _restored: RestoredHistory): History {
  throw new Error("A6.2 failing-first stub: not implemented");
}
