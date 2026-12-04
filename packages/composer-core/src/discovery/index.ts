/**
 * Discovery rules (S3): the pure part of what an agent is told about compositions and tasks, shared by the local
 * Playground's browser discovery and the server authority's discovery, so that both read a definition and match a
 * task the same way (docs/repositioning/s3).
 *
 * Four things stay separate, and only the first is here:
 * - descriptor construction and matching (this module): a definition and its pins in, a description out; a catalog and
 *   a step requirement in, a selection out. Declarations only: nothing here reads meaning, plans or infers;
 * - local browser authorization (apps/composer/experimental/workspace/discovery.ts, eligibility.ts): this device's
 *   approvals, never a server's authority;
 * - server discovery (apps/authority/src/agent/discovery.ts): what a credential may discover, evaluated in the request;
 * - the MCP transport (apps/authority/src/agent/mcp.ts): messages in and out, delegating to server discovery.
 *
 * Nothing here stores, fetches, authorizes, approves or decides eligibility. Not imported by any default build.
 */
import { describeGuard } from "../compositions/expand";
import type { Pins } from "../compositions/instantiate";
import { requiredSidecarVersion, type CompositionDefinition } from "../compositions/schema";
import type { DiscoveredComposition } from "../tasks/catalog";
import { selectFor, unmetIssues, type StepRequirement, type UnmetIssue } from "../tasks/contract";

type Json = Record<string, any>;

/** The pins a description names: the compatibility an agent can check, never an approval. */
export type DescriptionPins = Pick<Pins, "contractSha256" | "profileSha256" | "toolchainSha256" | "interactionSha256">;

/** What a definition declares, in the form a step requirement is checked against: names and kinds, never values. */
export function declarationsOf(c: CompositionDefinition): Pick<DiscoveredComposition, "data" | "inputs" | "actions"> {
  return {
    data: [...c.parameters, ...c.data].map((p) => {
      const spec = p as Json;
      return { name: String(spec.name), type: String(spec.type), required: !!spec.required, ...(typeof spec.description === "string" ? { description: spec.description } : {}) };
    }),
    inputs: c.inputs.map((i) => ({ name: i.name, kind: i.kind, required: !!i.required, private: !!i.sensitive })),
    actions: c.actions.map((a) => ({ name: a.name, sentFrom: [...a.states], sends: Object.keys(a.payload ?? {}), carriesInputs: [...(a.carries ?? [])], consequential: !!a.consequential, intendedNext: [...(a.leadsTo ?? [])] })),
  };
}

/**
 * The minimum an agent needs about one exact version, from the definition and its pins alone: its reference, title and
 * purpose, its declarations, its states and when each is shown, and its compatibility pins. Synthetic examples only
 * when asked for, and only the scenarios the definition declares as shown (the local evaluation policy). Never a
 * private value, an action's payload value, a diagnostic or an authoring record.
 */
export function describeComposition(c: CompositionDefinition, definitionSha256: string, pins: DescriptionPins, options: { examples?: boolean } = {}): DiscoveredComposition {
  return {
    reference: { composition: c.id, version: c.version, definitionSha256 },
    title: c.name,
    purpose: c.summary,
    compatibility: { compositionsSidecar: requiredSidecarVersion(c), contractSha256: pins.contractSha256, profileSha256: pins.profileSha256, toolchainSha256: pins.toolchainSha256, interactionSha256: pins.interactionSha256 },
    ...declarationsOf(c),
    states: c.states.map((s) => ({ id: s.id, ...(s.title ? { title: s.title } : {}), ...(s.description ? { description: s.description } : {}), purpose: s.purpose, shownWhen: describeGuard(s.guard) })),
    ...(options.examples ? { examples: c.scenarios.filter((s) => s.expect === "ok").map((s) => ({ id: s.id, ...(s.title ? { title: s.title } : {}), data: structuredClone(s.data) as Json, ...(s.state ? { state: s.state } : {}) })) } : {}),
  };
}

/** A candidate for a step, structured: whether it meets the step and, if not, which declarations it lacks. */
export interface StepCandidate {
  reference: DiscoveredComposition["reference"];
  meets: boolean;
  unmet: UnmetIssue[];
}

/**
 * Whether a step can run on a catalog, by `selectFor` (the one selection rule) with its outcome given a closed code:
 * - `none`: nothing in the catalog meets the step;
 * - `ambiguous`: more than one different composition meets a capability step, and the task does not say which;
 * - `private-input-unsupported`: nothing in the catalog meets it, but a version excluded only for declaring a private
 *   input would (`restricted`): the step needs what is not supported.
 * Nothing is chosen in place of a version that does not meet the step.
 */
export type StepReadiness =
  | { ok: true; chosen: DiscoveredComposition["reference"]; candidates: StepCandidate[] }
  | { ok: false; code: "none" | "ambiguous" | "private-input-unsupported"; candidates: StepCandidate[] };

export function stepReadiness(catalog: { compositions: DiscoveredComposition[] }, req: StepRequirement, title: string, restricted: DiscoveredComposition[] = []): StepReadiness {
  const s = selectFor(catalog, req, title);
  const byKey = new Map(catalog.compositions.map((d) => [`${d.reference.composition}@${d.reference.version}`, d]));
  const candidates = s.candidates.map((c) => ({ reference: c.reference, meets: c.meets, unmet: unmetIssues(byKey.get(`${c.reference.composition}@${c.reference.version}`)!, req) }));
  if (s.ok) return { ok: true, chosen: s.chosen.reference, candidates };
  if (new Set(s.candidates.filter((c) => c.meets).map((c) => c.reference.composition)).size > 1) return { ok: false, code: "ambiguous", candidates };
  const wouldMeet = restricted.some((d) => (req.select !== "fixed" || d.reference.composition === req.composition) && unmetIssues(d, req).length === 0);
  return { ok: false, code: wouldMeet ? "private-input-unsupported" : "none", candidates };
}
