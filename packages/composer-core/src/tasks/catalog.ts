/**
 * What a task reads about compositions (S2a): the agent-facing description of an exact composition version, the agent
 * catalog a planner selects from, and an eligibility reason as discovery records it. Declarations only: plain data,
 * no behaviour. Moved from the experimental workspace's discovery.ts and eligibility.ts, which re-export them.
 */
type Json = Record<string, any>;

export const DISCOVERY_SCHEMA = "composer.local-discovery/1";

/** An exact composition version: what an agent holds and asks for. */
export interface CompositionReference {
  composition: string;
  version: number;
  definitionSha256: string;
}

export interface DiscoveredComposition {
  reference: CompositionReference;
  title: string;
  purpose: string;
  compatibility: { compositionsSidecar: string; contractSha256: string; profileSha256: string; toolchainSha256: string; interactionSha256: string };
  data: Array<{ name: string; type: string; required: boolean; description?: string }>;
  inputs: Array<{ name: string; kind: string; required: boolean; private: boolean }>;
  actions: Array<{ name: string; sentFrom: string[]; sends: string[]; carriesInputs: string[]; consequential: boolean; intendedNext: string[] }>;
  states: Array<{ id: string; title?: string; description?: string; purpose: string; shownWhen: string }>;
  /** Only when asked for: synthetic data for local evaluation. */
  examples?: Array<{ id: string; title?: string; data: Json; state?: string }>;
}

/**
 * What an agent is given (Interactive Playground): the eligible exact versions only, in the minimum form above.
 * The excluded versions and why each is excluded are designer diagnostics; they are never part of what an agent
 * selects from, and nothing an agent is given names a draft, a withdrawal or an authoring record.
 */
export interface AgentCatalog {
  schema: typeof DISCOVERY_SCHEMA;
  scope: "local-synthetic";
  published: false;
  authorizationGeneration: number;
  compositions: DiscoveredComposition[];
}

/** Why a version is not eligible for agents, in the words a designer reads (agentEligibility gives them). */
export interface EligibilityReason {
  kind: "status" | "authority" | "withdrawn" | "stale" | "protocol" | "checks" | "safety" | "promotion" | "intent";
  text: string;
}
