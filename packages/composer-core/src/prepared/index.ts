/**
 * Build-time gate preparation (S1a B1): the shared gate preparation of prepareGates, made when the authority is
 * built instead of when it starts, and loaded at startup only after it has been verified against a trusted lock.
 *
 * Built (buildPreparedGates, at build time, in Node):
 *   - each A2UI version's catalog, from the contract and profile, and its catalog gates' results (A1, A2), by the
 *     same step every governor runs (gates.ts catalogAndGates);
 *   - each component's gate-A3 validator, from the same schema (gates.ts a3Schema) under the same Ajv options,
 *     compiled once into standalone code (ajv/dist/standalone);
 *   - the companion schemas those validators were compiled against.
 * That is the artifact. Alongside it, the build makes its lock: the SHA-256 of the whole artifact and of each part,
 * the inputs it was made from (contract, profile, toolchain, versions) and the compiler (Ajv, ajv-formats, options).
 *
 * The lock is the trusted reference, never the artifact. The authority keeps its lock as reviewed source and
 * regenerates it only deliberately; the artifact is build output. An artifact carries no hashes of itself, and
 * nothing in it is believed: loadPreparedGates recomputes every hash from the artifact's own bytes and compares
 * them with the lock. Any difference refuses: a missing, malformed, incompatible or altered artifact is never used,
 * and there is no fallback to compiling at runtime.
 *
 * Loaded (loadPreparedGates, at startup): the generated code is evaluated once, after its bytes are verified, into
 * the validators. The result is a PreparedGates, used through createGovernor({ gates }) exactly as one from
 * prepareGates; governors keep their own message version, profile, emitter, lint and pins. The server's toolchain
 * must name the artifact (`preparedGates: <artifactSha256>`), so the artifact is part of every server pin: a changed
 * artifact makes every approval made under the old one need a person again (decision 125).
 *
 * This module loads; ./build (buildPreparedGates) builds, and only the build imports Ajv's code generator.
 * Not imported by any browser build. Holds no authorization state.
 */
import type { A2uiVersion } from "@aestheticfunction/dspack-emit";
import { sha256Hex } from "../blocks/digest";
import { deepFreeze, preparedSets, toolchainHash, type BranchValidator, type GateSet } from "../compositions/gates";
import { COMPOSITIONS_RUNTIME_VERSION, type GateFailure, type PreparedGates, type Toolchain } from "../compositions/governance";

type Json = Record<string, any>;

export const PREPARED_GATES_SCHEMA = "composer.prepared-gates/1";
export const PREPARED_GATES_LOCK_SCHEMA = "composer.prepared-gates.lock/1";

/** The build output: data and code, and no hash of itself. */
export interface PreparedGatesArtifact {
  schema: typeof PREPARED_GATES_SCHEMA;
  versions: string[];
  catalogs: Record<string, Json>;
  companions: Record<string, Json[]>;
  gates: {
    /** The catalog gates' failures (A1, A2), as validateCatalog reported them at build time. */
    catalogFailures: GateFailure[];
    /** Per version, the components a catalog admits. */
    admitted: Record<string, string[]>;
    /** Per version, a component whose validator could not compile, with the message its first use refuses with. */
    compileErrors: Record<string, Record<string, string>>;
  };
  validators: {
    /** One script: evaluated, it returns each version's validators, by export name. */
    source: string;
    /** Per version, each component's export name. */
    exports: Record<string, Record<string, string>>;
  };
}

/** The trusted reference: what the artifact must be, exactly, and what it was made from. */
export interface PreparedGatesLock {
  schema: typeof PREPARED_GATES_LOCK_SCHEMA;
  artifactSha256: string;
  parts: { catalogs: Record<string, string>; companions: Record<string, string>; gates: string; validators: string };
  inputs: { contractSha256: string; profileSha256: string; toolchain: { lint: string; emit: string; runtime: string }; versions: string[] };
  compiler: { ajv: string; ajvFormats: string; options: Json; generator: "ajv/dist/standalone" };
}

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const SHA = /^[0-9a-f]{64}$/;
export const sha = (value: unknown) => sha256Hex(typeof value === "string" ? value : JSON.stringify(value));

/** The SHA-256 of each part of an artifact, as its lock records them. */
export async function partsOf(artifact: PreparedGatesArtifact): Promise<PreparedGatesLock["parts"]> {
  const catalogs: Record<string, string> = {};
  const companions: Record<string, string> = {};
  for (const v of artifact.versions) {
    catalogs[v] = await sha(artifact.catalogs[v]);
    companions[v] = await sha(artifact.companions[v]);
  }
  return { catalogs, companions, gates: await sha(artifact.gates), validators: await sha(artifact.validators) };
}

function refuse(why: string): never {
  throw new Error(`prepared gates refused: ${why}`);
}

/** The lock, exactly in its shape, or a refusal. */
function validLock(raw: unknown): PreparedGatesLock {
  if (!isObject(raw) || raw.schema !== PREPARED_GATES_LOCK_SCHEMA) refuse("the lock is missing or not a prepared-gates lock");
  const { artifactSha256, parts, inputs, compiler } = raw;
  if (typeof artifactSha256 !== "string" || !SHA.test(artifactSha256)) refuse("the lock names no artifact");
  if (!isObject(parts) || !isObject(parts.catalogs) || !isObject(parts.companions) || typeof parts.gates !== "string" || typeof parts.validators !== "string") refuse("the lock's parts are malformed");
  if (!isObject(inputs) || typeof inputs.contractSha256 !== "string" || typeof inputs.profileSha256 !== "string" || !isObject(inputs.toolchain) || !Array.isArray(inputs.versions)) refuse("the lock's inputs are malformed");
  if (!isObject(compiler)) refuse("the lock names no compiler");
  return raw as unknown as PreparedGatesLock;
}

/** The artifact, exactly in its shape, or a refusal. Nothing in it is believed until its hashes match the lock. */
function validArtifact(raw: unknown): PreparedGatesArtifact {
  if (!isObject(raw) || raw.schema !== PREPARED_GATES_SCHEMA) refuse("the artifact is missing or not a prepared-gates artifact");
  const keys = Object.keys(raw).sort().join(",");
  if (keys !== "catalogs,companions,gates,schema,validators,versions") refuse("the artifact has unexpected or missing parts");
  const { versions, catalogs, companions, gates, validators } = raw;
  if (!Array.isArray(versions) || versions.some((v) => typeof v !== "string")) refuse("the artifact's versions are malformed");
  if (!isObject(catalogs) || !isObject(companions)) refuse("the artifact's catalogs are malformed");
  if (!isObject(gates) || !Array.isArray(gates.catalogFailures) || !isObject(gates.admitted) || !isObject(gates.compileErrors)) refuse("the artifact's gate results are malformed");
  if (!isObject(validators) || typeof validators.source !== "string" || !isObject(validators.exports)) refuse("the artifact's validators are malformed");
  return raw as unknown as PreparedGatesArtifact;
}

/**
 * Verify the artifact against its trusted lock and the caller's own inputs, then load it as a shared gate
 * preparation. Refuses, never falls back: whatever does not match is not used, and nothing is compiled from schemas.
 */
export async function loadPreparedGates(
  artifactInput: unknown,
  lockInput: unknown,
  options: { contract: Json; profileJson: Json; toolchain: Toolchain },
): Promise<PreparedGates> {
  const lock = validLock(lockInput);
  const artifact = validArtifact(artifactInput);

  // Integrity: every hash is recomputed from the artifact's own bytes and compared with the lock, the trusted reference.
  if ((await sha(artifact)) !== lock.artifactSha256) refuse("the artifact is not the one its lock names");
  const parts = await partsOf(artifact);
  if (JSON.stringify(parts) !== JSON.stringify(lock.parts)) refuse("a part of the artifact differs from its lock");

  // Compatibility: the caller's own contract, profile, toolchain and versions must be the ones it was built from.
  const contractSha256 = await sha(options.contract);
  const profileSha256 = await sha(options.profileJson);
  if (contractSha256 !== lock.inputs.contractSha256) refuse("it was built for another contract");
  if (profileSha256 !== lock.inputs.profileSha256) refuse("it was built for another profile");
  const t = options.toolchain;
  if (t.lint !== lock.inputs.toolchain.lint || t.emit !== lock.inputs.toolchain.emit || lock.inputs.toolchain.runtime !== COMPOSITIONS_RUNTIME_VERSION) refuse("it was built under another toolchain");
  if (t.preparedGates !== lock.artifactSha256) refuse("the toolchain does not name this artifact");
  const keys = Object.keys(t).filter((k) => k !== "runtime").sort().join(",");
  if (keys !== "emit,lint,preparedGates") refuse("the toolchain names something the artifact was not built with");
  if (JSON.stringify(artifact.versions) !== JSON.stringify(lock.inputs.versions)) refuse("it was built for other A2UI versions");

  // Load: the verified code, evaluated once, gives every validator. It needs and receives nothing from outside.
  let modules: Record<string, Record<string, BranchValidator>>;
  try {
    modules = new Function(artifact.validators.source)() as Record<string, Record<string, BranchValidator>>;
  } catch {
    refuse("its validators could not be loaded");
  }
  const versions = Object.freeze([...artifact.versions]) as readonly A2uiVersion[];
  const set: GateSet = { catalogs: new Map(), catalogFailures: deepFreeze(structuredClone(artifact.gates.catalogFailures)), branchValidators: new Map() };
  for (const version of versions) {
    set.catalogs.set(version, deepFreeze(structuredClone(artifact.catalogs[version]!)));
    const exportsOf = artifact.validators.exports[version] ?? {};
    const errors = artifact.gates.compileErrors[version] ?? {};
    const admitted = new Set(artifact.gates.admitted[version] ?? []);
    const loaded = new Map<string, BranchValidator>();
    for (const component of admitted) {
      if (component in errors) continue;
      const fn = modules[version]?.[exportsOf[component]!];
      if (typeof fn !== "function") refuse("a validator named in the artifact is missing from its code");
      loaded.set(component, fn);
    }
    set.branchValidators.set(version, {
      admitted,
      branch: (component) => {
        if (component in errors) throw new Error(errors[component]);
        return loaded.get(component)!;
      },
    });
  }
  const gates: PreparedGates = Object.freeze({
    contractSha256,
    profileSha256,
    toolchainSha256: await toolchainHash({ ...t, runtime: COMPOSITIONS_RUNTIME_VERSION } as Toolchain & { runtime: string }),
    versions,
    compile: "eager",
    catalogSha256: Object.freeze({ ...parts.catalogs }),
    artifactSha256: lock.artifactSha256,
  });
  preparedSets.set(gates, set);
  return gates;
}
