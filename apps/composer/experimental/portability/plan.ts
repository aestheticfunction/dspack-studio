/**
 * A6.2-D4: the stage-zero restore planner.
 * FAILING-FIRST STUB: the signature is final; the body is not written yet.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import type { Flow } from "../../app/flows";
import type { ProjectVocab } from "../../app/projects";
import type { Conversion, Promotion } from "../workspace/storage";
import type { PackagedReferences, ReferenceId, Refusal } from "./contract";

export interface PlanEnv {
  packaged: PackagedReferences;
  opens(definition: CompositionDefinition, reference: ReferenceId): Promise<boolean>;
}
export interface PlannedVersion {
  version: number;
  finalized: boolean;
  contentHash: string;
  identity: string | null;
  opens: boolean;
}
export interface Release {
  system: string;
  packagedVersion: "same" | "different";
  upstreamVersion: "same" | "different" | "not-stated";
  dspackFormat: "same" | "different" | "not-stated";
  copy: { baseSha256: string; version: string | null; dspack: string | null; previousBases: string[]; previousBasesIncomplete: boolean };
  here: { baseSha256: string; version: string; dspack: string };
}
export type RestorePlan =
  | { ok: false; error: string }
  | {
      ok: true;
      project: { name: string; description: string; vocab: ProjectVocab; flows: Flow[]; blockProvenance?: unknown };
      binding: { reference: ReferenceId } | null;
      records: { promotions: Promotion[]; versions: CompositionDefinition[]; drafts: CompositionDefinition[]; conversions: Array<Omit<Conversion, "project">> };
      report: {
        state: "planned";
        section: "absent" | "refused" | "accepted";
        release: Release | null;
        compositions: Array<{ composition: string; name: string; promoted: boolean; converted: boolean; versions: PlannedVersion[] }>;
        refused: Refusal[];
      };
    };

export async function planRestore(_text: string, _env: PlanEnv): Promise<RestorePlan> {
  throw new Error("A6.2 failing-first stub: not implemented");
}
