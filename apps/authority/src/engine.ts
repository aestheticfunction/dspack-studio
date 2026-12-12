/**
 * The authority's engine (S1b): the governed pipeline from composer-core, over the one server-bundled contract,
 * profile and packaged compositions (O1), reached through packages/contracts so that no app imports another.
 *
 * Built once, at startup (module scope, inside the Worker's startup phase, where the runtime allows the little code
 * generation that remains): the gate preparation built with the authority (generated/prepared-gates.json), loaded
 * only once it verifies against the authority's own trusted lock (prepared-gates.lock.json), and both governors
 * under the server's toolchain, which names that artifact. If it does not verify, startup fails: there is no
 * fallback to compiling at runtime.
 *
 * The definition hash is the one Composer computes (S0 4.4): the candidate is parsed by `loadCompositions` against
 * the server's contract exactly as the workspace's `validated()` does, the stored text is `JSON.stringify` of what
 * the loader returns, and the hash is the SHA-256 of that text (`sha256:loader-json/1`).
 */
import { lintSurface } from "@aestheticfunction/dspack-gen/core";
import { createGovernor, loadCompositions, pinsFor, recheck, type CompositionDefinition, type Governor, type LintReport, type Pins, type ScenarioResult, type Toolchain } from "@dspack-studio/composer-core/compositions";
import { loadPreparedGates } from "@dspack-studio/composer-core/prepared";
import contractDoc from "@dspack-studio/contracts/astryx.dspack.json";
import profileDoc from "@dspack-studio/contracts/astryx.profile.json";
import sidecarDoc from "@dspack-studio/contracts/astryx.compositions.json";
import { buildIdentity } from "./build";
import type { Protocol } from "./schema";

type Json = Record<string, any>;

/** The lint and emitter versions the authority resolves; a test checks them against the installed packages. */
export const TOOLCHAIN = { lint: "0.5.0", emit: "0.10.0" } as const;
export const HASH_ALG = "sha256:loader-json/1";
export const SIDECAR_VERSIONS = ["0.2", "0.3"] as const;

export interface Engine {
  /** This build's identity (build.ts): what a toolchain epoch must name for this build to authorize anything (B1). */
  build: string;
  governors: Record<Protocol, Governor>;
  toolchain: Toolchain;
  /** The sidecar reference and contract digest a candidate must name. */
  reference: Json;
  baseSha256: string;
  /** The packaged compositions, as the loader reads them from the bundled sidecar. */
  packaged: CompositionDefinition[];
  /** A server validation: the check of one stored definition at one A2UI version, under the current pins. */
  validate(definition: CompositionDefinition, protocol: Protocol): Promise<Validation>;
  /** The server's current pins for a stored definition at one A2UI version. */
  currentPins(definition: CompositionDefinition, protocol: Protocol): Promise<Pins>;
}

export interface Validation {
  ok: boolean;
  pins: Pins;
  scenarios: ScenarioEvidence[];
}

const lint = (surface: unknown, contract: Json) => lintSurface(surface as never, contract as never) as unknown as LintReport;

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The engine, from the built gate preparation and its lock, under this build's source identity (build.ts). Throws
 * (startup fails) if the artifact does not verify, or if the build has no source identity.
 */
export async function createEngine(artifact: unknown, lock: unknown, source: string | null): Promise<Engine> {
  const toolchain: Toolchain = { ...TOOLCHAIN, preparedGates: (lock as { artifactSha256: string }).artifactSha256 };
  const gates = await loadPreparedGates(artifact, lock, { contract: contractDoc as Json, profileJson: profileDoc as Json, toolchain });
  const make = (messageVersion: Protocol) => createGovernor({ contract: contractDoc as Json, profileJson: profileDoc as Json, lintSurface: lint, toolchain, messageVersion, gates });
  const governors = { "0.9.1": await make("0.9.1"), "1.0": await make("1.0") };
  const loaded = await loadCompositions(sidecarDoc as Json, { baseContract: contractDoc as Json });
  if (loaded.binding !== "ok" || loaded.disabled.length > 0) throw new Error("the packaged compositions do not load against the packaged contract");
  const engine: Engine = {
    build: await buildIdentity(lock, source),
    governors,
    toolchain,
    reference: (sidecarDoc as Json).reference,
    baseSha256: (sidecarDoc as Json).baseSha256,
    packaged: loaded.usable,
    validate: (definition, protocol) => validate(engine, definition, protocol),
    currentPins: (definition, protocol) => pinsFor(governors[protocol], definition),
  };
  return engine;
}

export type Parsed = { ok: true; definition: CompositionDefinition; text: string; sha256: string; interactionSha256: string } | { ok: false };

/**
 * A candidate as the server reads it: through the loader, against the server's own contract reference and digest
 * (never the client's), in the sidecar version the client declared. The reasons the loader gives are not returned:
 * they can quote the candidate.
 */
export async function parseCandidate(engine: Engine, sidecarVersion: string, definition: unknown): Promise<Parsed> {
  const status = (definition as Json)?.status;
  const probe = { compositionsSidecar: sidecarVersion, status, reference: engine.reference, baseSha256: engine.baseSha256, blocks: [], compositions: [definition] };
  const loaded = await loadCompositions(probe, { baseContract: contractDoc as Json });
  if (loaded.usable.length !== 1) return { ok: false };
  const parsed = loaded.usable[0]!;
  const text = JSON.stringify(parsed);
  const pins = await pinsFor(engine.governors["0.9.1"], parsed);
  return { ok: true, definition: parsed, text, sha256: await sha256Hex(text), interactionSha256: pins.interactionSha256 };
}

/** A stored definition, read back from its stored text; its hash is recomputed from that text (AUTH-3). */
export async function storedDefinition(text: string): Promise<{ definition: CompositionDefinition; sha256: string }> {
  return { definition: JSON.parse(text) as CompositionDefinition, sha256: await sha256Hex(text) };
}

/** What a validation keeps of a scenario: the declared id and codes. Never the engine's reason text. */
export interface ScenarioEvidence {
  id: string;
  expect: "ok" | "refused";
  outcome: "ok" | "refused";
  matches: boolean;
  stage?: string;
  rules?: string[];
}

const RULE_ID = /^[a-z0-9][a-z0-9.\-]{0,99}$/;
const STAGES = ["data", "state", "expand", "lint", "emit", "attach", "layout", "gates"];

export function scenarioEvidence(s: ScenarioResult): ScenarioEvidence {
  return {
    id: s.id,
    expect: s.expect,
    outcome: s.outcome,
    matches: s.matches,
    ...(s.stage && STAGES.includes(s.stage) ? { stage: s.stage } : {}),
    ...(s.rules ? { rules: s.rules.filter((r) => RULE_ID.test(r)) } : {}),
  };
}

async function validate(engine: Pick<Engine, "governors">, definition: CompositionDefinition, protocol: Protocol): Promise<Validation> {
  const governor = engine.governors[protocol];
  const r = await recheck(governor, definition);
  return { ok: r.ok, pins: r.approval?.pins ?? (await pinsFor(governor, definition)), scenarios: r.scenarios.map(scenarioEvidence) };
}
