/**
 * Build-time gate preparation (S1a B1), the build half: buildPreparedGates makes the artifact and its lock. Run when
 * the authority is built, in Node; never imported by the authority at runtime, nor by any browser build. See
 * ./index.ts for what the artifact and the lock are, and how they are verified and loaded.
 */
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import addFormats from "ajv-formats";
import { catalogCompanionSchemas, loadProfile, type A2uiVersion } from "@aestheticfunction/dspack-emit";
import { A3_AJV_OPTIONS, a3Schema, catalogAndGates } from "../compositions/gates";
import { COMPOSITIONS_RUNTIME_VERSION, INSTANCE_A2UI_VERSIONS, type Toolchain } from "../compositions/governance";
import { partsOf, PREPARED_GATES_LOCK_SCHEMA, PREPARED_GATES_SCHEMA, sha, type PreparedGatesArtifact, type PreparedGatesLock } from "./index";

type Json = Record<string, any>;

/**
 * Make the artifact and its lock. Deterministic: the same contract, profile, toolchain, compiler and versions give
 * byte-identical output. Refuses generated code that would need any module at runtime (none is provided).
 */
export async function buildPreparedGates(options: {
  contract: Json;
  profileJson: Json;
  toolchain: Toolchain;
  compiler: { ajv: string; ajvFormats: string };
  versions?: readonly A2uiVersion[];
}): Promise<{ artifact: PreparedGatesArtifact; lock: PreparedGatesLock }> {
  const contract = structuredClone(options.contract);
  const profileJson = structuredClone(options.profileJson);
  const versions = [...(options.versions ?? INSTANCE_A2UI_VERSIONS)];
  const profile = loadProfile(profileJson as never);
  const artifact: PreparedGatesArtifact = {
    schema: PREPARED_GATES_SCHEMA,
    versions,
    catalogs: {},
    companions: {},
    gates: { catalogFailures: [], admitted: {}, compileErrors: {} },
    validators: { source: "", exports: {} },
  };
  const scripts: string[] = [];
  for (const version of versions) {
    const { catalog, failures } = catalogAndGates(contract, profile, version);
    artifact.catalogs[version] = catalog;
    artifact.gates.catalogFailures.push(...failures);
    const ajv = new (Ajv2020 as unknown as new (o: object) => any)({ ...A3_AJV_OPTIONS, code: { source: true } });
    (addFormats as unknown as (a: unknown) => void)(ajv);
    const companions = catalogCompanionSchemas(catalog as never) as Json[];
    artifact.companions[version] = companions;
    for (const companion of companions) ajv.addSchema(structuredClone(companion));
    ajv.addSchema(structuredClone(catalog), catalog.$id);
    const commonTypesId = companions[0]?.$id as string | undefined;
    const admitted = Object.keys(catalog.components ?? {});
    artifact.gates.admitted[version] = admitted;
    artifact.gates.compileErrors[version] = {};
    artifact.validators.exports[version] = {};
    const map: Record<string, string> = {};
    admitted.forEach((component, i) => {
      const a3 = a3Schema(catalog.$id, component, commonTypesId);
      // A composed 1.0 schema is named so the generator can export it; its references are absolute, so the name
      // changes nothing it validates.
      const ref = "schema" in a3 ? `urn:composer:gate-a3:${version}:${component}` : a3.ref;
      if ("schema" in a3) ajv.addSchema({ $id: ref, ...a3.schema });
      try {
        ajv.getSchema(ref);
      } catch (error) {
        // As at runtime: a validator that cannot compile is refused where it is first used, with this message.
        artifact.gates.compileErrors[version]![component] = (error instanceof Error ? error.message : String(error));
        return;
      }
      const name = `v${i}`;
      map[name] = ref;
      artifact.validators.exports[version]![component] = name;
    });
    const code = standaloneCode(ajv, map) as string;
    const required = [...code.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
    if (required.length > 0) throw new Error(`buildPreparedGates: the generated validators need modules at runtime (${[...new Set(required)].join(", ")}); none is provided`);
    scripts.push(`v[${JSON.stringify(version)}] = (function () { const module = { exports: {} }; const exports = module.exports;\n${code}\nreturn module.exports; })();`);
  }
  artifact.validators.source = `"use strict";\nconst v = {};\n${scripts.join("\n")}\nreturn v;\n`;

  const toolchain = { lint: options.toolchain.lint, emit: options.toolchain.emit, runtime: COMPOSITIONS_RUNTIME_VERSION };
  const lock: PreparedGatesLock = {
    schema: PREPARED_GATES_LOCK_SCHEMA,
    artifactSha256: await sha(artifact),
    parts: await partsOf(artifact),
    inputs: { contractSha256: await sha(contract), profileSha256: await sha(profileJson), toolchain, versions },
    compiler: { ajv: options.compiler.ajv, ajvFormats: options.compiler.ajvFormats, options: { ...A3_AJV_OPTIONS }, generator: "ajv/dist/standalone" },
  };
  return { artifact, lock };
}

/**
 * What differs between the committed lock and the one these inputs build, one line per value, in the lock's own order:
 * `inputs.toolchain.emit: the lock says "0.9.0", these inputs give "0.10.0"`. For the gate preparation's refusal, which
 * used to print the two artifact digests and so, when only a toolchain pin had moved, the same digest twice. It only
 * describes: whether to refuse is the caller's comparison of the whole lock, unchanged.
 */
export function lockDifferences(committed: unknown, built: unknown): string[] {
  const lines: string[] = [];
  const held = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
  const say = (v: unknown) => (v === undefined ? "nothing" : JSON.stringify(v));
  const walk = (path: string, a: unknown, b: unknown) => {
    if (held(a) && held(b)) {
      for (const key of [...Object.keys(a), ...Object.keys(b).filter((k) => !(k in a))]) walk(path ? `${path}.${key}` : key, a[key], b[key]);
    } else if (JSON.stringify(a) !== JSON.stringify(b)) {
      lines.push(`${path}: the lock says ${say(a)}, these inputs give ${say(b)}`);
    }
  };
  walk("", committed, built);
  return lines;
}
