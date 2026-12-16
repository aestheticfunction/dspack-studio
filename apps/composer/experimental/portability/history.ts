/**
 * A6.2-D6: release history for a save.
 *
 * `saving` is this build's packaged base digest for the bound reference. `restored` is what the project's restore
 * record holds of the file the project came from (A6.3 defines that record): nothing, for a project never restored;
 * "unreadable", when the record cannot be read; or the file's own digest, its history and its flag.
 *
 * An entry is a digest an earlier save of the lineage stated as its own. Each is listed once, in order of first
 * appearance, so returning to a digest already listed adds nothing. At most eight: beyond them the first and the latest
 * seven are kept and the flag is set. History that cannot be read is never guessed: no entries, and the flag. The flag,
 * once set, is carried by every later save. The history is bounded, unsigned and as recorded in the copy: not a travel
 * log, and not a claim about which build made, checked or finalized any composition.
 */
import { HISTORY_LIMIT } from "./contract";

export interface History {
  previousBases: string[];
  incomplete: boolean;
}
export type RestoredHistory = null | "unreadable" | { file: string; previous: readonly string[]; incomplete: boolean };

export function historyForSave(saving: string, restored: RestoredHistory): History {
  if (restored === null) return { previousBases: [], incomplete: false };
  if (restored === "unreadable") return { previousBases: [], incomplete: true };
  const listed = restored.file === saving ? [...restored.previous] : [...restored.previous, restored.file];
  const distinct = [...new Set(listed)];
  if (distinct.length <= HISTORY_LIMIT) return { previousBases: distinct, incomplete: restored.incomplete };
  return { previousBases: [distinct[0]!, ...distinct.slice(distinct.length - (HISTORY_LIMIT - 1))], incomplete: true };
}
