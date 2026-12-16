/**
 * A6.2-D4: the stage-zero restore planner. It says what a restore of a project file WOULD write, and why anything
 * would be refused. It restores nothing: it reads no storage, opens no database, calls no network, mints no project
 * id, runs no design check, evaluates no promotion gate, approval, withdrawal or eligibility, and writes no evidence.
 * Its report's state is the literal "planned"; A6.3's restore record is a different type, written only after a
 * restore's payload is read back.
 *
 * 1. The file level is the shared project parser's, unchanged (`parseProjectImport`): a file it refuses is refused in
 *    its words and nothing is planned. Its treatment of the rest of the file is unchanged too: it ignores unknown
 *    outer fields, so a fabricated outer `approvals` or `authority` record is never read, here or there.
 * 2. The section is read from the same text the parser accepted, exactly as the experimental import reads block
 *    provenance today (app/state.tsx), and validated strictly (validate.ts). A refused section leaves the project
 *    planned unbound, with its vocabulary and journeys.
 * 3. Each accepted version is the record parser's definition with the legacy status put back from `finalized`. It is
 *    opened under the receiving build's packaged contract (`env.opens`); a version that opens carries this build's
 *    runtime identity (`compositionPins`), for information, never compared with a content hash or an approval. A
 *    version that does not open is planned and kept, `opens: false`, with no identity.
 * 4. Provenance is planned as the copy recorded it: a promotion entry makes the receiving gate applicable and can
 *    never satisfy it; a conversion entry is planned without a project (A6.3 writes the new project's id).
 *
 * The project's vocabulary (kept-screen sources included), its journeys and its block provenance are carried as the
 * existing import reads them, so A6.3's restore can use the existing paths without leaving anything out.
 */
import { compositionPins, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { parseProjectImport } from "../../app/project-portability";
import type { Flow } from "../../app/flows";
import type { ProjectVocab } from "../../app/projects";
import type { Conversion, Promotion } from "../workspace/storage";
import { isObject, own, type PackagedReferences, type ReferenceId, type Refusal } from "./contract";
import { validateSection } from "./validate";

export interface PlanEnv {
  /** The receiving build's packaged references. */
  packaged: PackagedReferences;
  /** Whether a definition opens under the receiving build's packaged contract for the reference. */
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
  /** This build's name for the reference. */
  system: string;
  /** By base digest: the saving build's packaged contract against this build's. */
  packagedVersion: "same" | "different";
  /** The travelling vocabulary's `version` against this build's packaged one. */
  upstreamVersion: "same" | "different" | "not-stated";
  /** The travelling vocabulary's `dspack` against this build's packaged one. */
  dspackFormat: "same" | "different" | "not-stated";
  /** As recorded in the copy: unsigned, bounded, not covered by any hash. */
  copy: { baseSha256: string; version: string | null; dspack: string | null; previousBases: string[]; previousBasesIncomplete: boolean };
  here: { baseSha256: string; version: string; dspack: string };
}
export type RestorePlan =
  | { ok: false; error: string }
  | {
      ok: true;
      /** From the shared parser, unchanged. Planned, not created: there is no project id. */
      project: { name: string; description: string; vocab: ProjectVocab; flows: Flow[]; blockProvenance?: unknown };
      /** The binding the new project would get; null when there is no section or it was refused. */
      binding: { reference: ReferenceId } | null;
      /** What a writer would write. No entry names a project. */
      records: { promotions: Promotion[]; versions: CompositionDefinition[]; drafts: CompositionDefinition[]; conversions: Array<Omit<Conversion, "project">> };
      report: {
        state: "planned";
        section: "absent" | "refused" | "accepted";
        release: Release | null;
        compositions: Array<{ composition: string; name: string; promoted: boolean; converted: boolean; versions: PlannedVersion[] }>;
        refused: Refusal[];
      };
    };

const stated = (v: unknown): string | null => (typeof v === "string" ? v : null);
const compare = (copy: string | null, here: string): "same" | "different" | "not-stated" => (copy === null ? "not-stated" : copy === here ? "same" : "different");

export async function planRestore(text: string, env: PlanEnv): Promise<RestorePlan> {
  const parsed = parseProjectImport(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  // The parser has accepted this text, so it is JSON; the section is read from it, and nothing else of it is.
  const raw: unknown = JSON.parse(text);
  const file = isObject(raw) ? raw : {};
  const blockProvenance = file.blockProvenance;
  const project = { name: parsed.name, description: parsed.description, vocab: parsed.vocab, flows: parsed.flows, ...(blockProvenance && typeof blockProvenance === "object" ? { blockProvenance } : {}) };
  const unbound = (section: "absent" | "refused", refused: Refusal[]): RestorePlan => ({
    ok: true,
    project,
    binding: null,
    records: { promotions: [], versions: [], drafts: [], conversions: [] },
    report: { state: "planned", section, release: null, compositions: [], refused },
  });
  if (!own(file, "compositions")) return unbound("absent", []);

  const contract = parsed.vocab.contract as Record<string, unknown>;
  const checked = await validateSection(file.compositions, contract, env.packaged);
  if (!checked.ok) return unbound("refused", checked.refused);

  const reference = checked.reference;
  const here = env.packaged[reference];
  const copyVersion = stated(contract.version);
  const copyDspack = stated(contract.dspack);
  const release: Release = {
    system: here.name,
    packagedVersion: checked.baseSha256 === here.baseSha256 ? "same" : "different",
    upstreamVersion: compare(copyVersion, here.version),
    dspackFormat: compare(copyDspack, here.dspack),
    copy: { baseSha256: checked.baseSha256, version: copyVersion, dspack: copyDspack, previousBases: checked.previousBases, previousBasesIncomplete: checked.previousBasesIncomplete },
    here: { baseSha256: here.baseSha256, version: here.version, dspack: here.dspack },
  };

  const records: Extract<RestorePlan, { ok: true }>["records"] = { promotions: [], versions: [], drafts: [], conversions: [] };
  const compositions: Extract<RestorePlan, { ok: true }>["report"]["compositions"] = [];
  for (const item of checked.items) {
    const versions: PlannedVersion[] = [];
    for (const v of item.versions) {
      const opens = await env.opens(v.definition, reference);
      versions.push({ version: v.version, finalized: v.finalized, contentHash: v.contentHash, identity: opens ? (await compositionPins(v.definition)).compositionSha256 : null, opens });
      (v.finalized ? records.versions : records.drafts).push(v.definition);
    }
    if (item.promotedFrom) records.promotions.push({ composition: item.composition, ...item.promotedFrom });
    if (item.convertedFrom) records.conversions.push({ composition: item.composition, ...item.convertedFrom });
    compositions.push({ composition: item.composition, name: item.versions[item.versions.length - 1]!.definition.name, promoted: !!item.promotedFrom, converted: !!item.convertedFrom, versions });
  }
  return { ok: true, project, binding: { reference }, records, report: { state: "planned", section: "accepted", release, compositions, refused: checked.refused } };
}
