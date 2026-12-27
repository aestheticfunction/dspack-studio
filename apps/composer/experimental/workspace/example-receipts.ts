/**
 * The receipts of examples removed from the draft that is shown (CSA-3; docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md, RR-D4):
 * in memory, for this page, for one draft of one composition of one project at a time. Nothing is stored. The Library says which draft is shown
 * (library.tsx), and the bar which project is open (shell/project-chip.tsx); the examples' editor takes and gives back (editors.tsx).
 */
import type { CompositionDefinition, Scenario } from "@dspack-studio/composer-core/compositions";
import type { Pressed } from "../confirm/receipt";
import { holder, type Receipt } from "../confirm/receipts";

export interface GoneExample extends Receipt<Scenario> {
  /** What it was called when it was removed. */
  name: string;
  /** Its Remove, and where its row stood, as it was pressed. */
  pressed: Pressed | null;
  /** Being put back: nothing is left to press. */
  busy?: boolean;
  refused?: { why: string; n: number } | null;
}

export const exampleReceipts = holder<GoneExample>();
/** Whose they are: the project (or the Sample), the composition and the draft's version. */
export const receiptsOwner = (context: string, composition: string, version: number) => `${context}|${composition}@${version}`;

/**
 * Why a removed example may not return to this draft as it is now, in words the person can act on (CONFIRMATION-SAFETY.md, section 7). It returns
 * whole or not at all: nothing is overwritten, renamed or adapted. Null when it may. The loader accepts two examples with one id, so this looks
 * first; it refuses a state it does not know, and this says which.
 */
export function cannotReturn(draft: Pick<CompositionDefinition, "scenarios" | "states">, gone: Scenario): string | null {
  if (draft.scenarios.some((s) => s.id === gone.id)) return `Not put back: another example now uses its id, “${gone.id}”. Nothing was changed or overwritten. Remove that example, and this one can be put back.`;
  if (gone.state !== undefined && !draft.states.some((s) => s.id === gone.state)) return `Not put back: it is shown in the state “${gone.state}”, and this draft no longer has a state of that name. Nothing was changed. Add a state named “${gone.state}”, or rename one to it, and it can be put back.`;
  return null;
}
/** The values a removed example gives for data fields this draft no longer has. It returns with them, unchanged. */
export function valuesWithoutField(draft: Pick<CompositionDefinition, "data">, gone: Scenario): string[] {
  const declared = new Set((draft.data as Array<{ name: string }>).map((f) => f.name));
  return Object.keys(gone.data).filter((k) => !declared.has(k));
}
