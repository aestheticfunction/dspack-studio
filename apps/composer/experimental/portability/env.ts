/**
 * A6.2: what this build packages for each composable reference, and how it opens a definition under one, for the
 * planner (`receivingEnv`) and the saver (`packagedReferences`). Read from the workspace's own bindings; nothing here
 * reads storage, and nothing calls it until A6.3 wires saving and restoring.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { bindingFor, definitionIssues } from "../workspace/runtime";
import type { WorkspaceContext } from "../workspace/context";
import type { PackagedReference, PackagedReferences, ReferenceId } from "./contract";
import type { PlanEnv } from "./plan";

/** The binding a project on this reference uses. Only its reference id is read: no project is named or created. */
const bindingOf = (referenceId: ReferenceId) => bindingFor({ kind: "project", id: "a6-2-packaged", name: "", referenceId } satisfies WorkspaceContext);

function packagedOf(referenceId: ReferenceId): PackagedReference {
  const b = bindingOf(referenceId);
  const reference = b.reference as { name: string; dspack: string; version: string };
  return { name: reference.name, label: b.label, version: reference.version, dspack: reference.dspack, baseSha256: b.baseSha256 };
}

export function packagedReferences(): PackagedReferences {
  return { astryx: packagedOf("astryx"), shadcn: packagedOf("shadcn") };
}

/**
 * The receiving build: its packaged references, and whether a definition opens under the reference's packaged
 * contract (the same loader the workspace uses, `definitionIssues`). No check is run and no evidence is written.
 */
export function receivingEnv(): PlanEnv {
  return {
    packaged: packagedReferences(),
    opens: async (definition: CompositionDefinition, reference: ReferenceId) => (await definitionIssues(definition, bindingOf(reference))).length === 0,
  };
}
