/**
 * A6.2-D4: the strict validator of a compositions section.
 * FAILING-FIRST STUB: the signature is final; the body is not written yet.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { ConvertedFrom, PackagedReferences, PromotedFrom, ReferenceId, Refusal } from "./contract";

export interface ValidItem {
  position: number;
  composition: string;
  versions: Array<{ version: number; finalized: boolean; contentHash: string; definition: CompositionDefinition }>;
  promotedFrom?: PromotedFrom;
  convertedFrom?: ConvertedFrom;
  itemHash: string;
}
export type SectionValidation =
  | { ok: false; refused: [Extract<Refusal, { scope: "section" }>] }
  | { ok: true; reference: ReferenceId; baseSha256: string; previousBases: string[]; previousBasesIncomplete: boolean; items: ValidItem[]; refused: Refusal[] };

export async function validateSection(_section: unknown, _vocabulary: Record<string, unknown>, _packaged: PackagedReferences): Promise<SectionValidation> {
  throw new Error("A6.2 failing-first stub: not implemented");
}
