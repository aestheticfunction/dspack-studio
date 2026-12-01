/**
 * What a governor gates with, apart from lint (internal to composer-core; not exported from its public entries).
 *
 * The one definition of how gates are prepared, used three ways:
 *   - by a governor preparing its own (createGovernor without `gates`);
 *   - by prepareGates, a preparation several governors share;
 *   - by the build-time preparation (../prepared), which runs the same catalog step and compiles the same A3
 *     schemas, under the same compiler options, into standalone code.
 */
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { catalogCompanionSchemas, transformFromJson, validateCatalog, type A2uiVersion, type Profile } from "@aestheticfunction/dspack-emit";
import { sha256Hex } from "../blocks/digest";
import type { GateFailure, PreparedGates, Toolchain } from "./governance";

type Json = Record<string, any>;

/** Ajv's options for every gate-A3 validator, wherever it is compiled. */
export const A3_AJV_OPTIONS = Object.freeze({ strict: false, allErrors: true, validateFormats: true });

const ajvFactory = () => {
  const ajv = new (Ajv2020 as unknown as new (o: object) => any)({ ...A3_AJV_OPTIONS });
  (addFormats as unknown as (a: unknown) => void)(ajv);
  return ajv;
};

/** Freeze a JSON-like value and everything in it. */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

export type BranchValidator = ((x: unknown) => boolean) & { errors?: any[] };

/**
 * What a governor gates with, apart from lint: per A2UI version, the catalog the contract and profile give, the
 * catalog gates' failures (A1, A2), and the gate-A3 instance validators, with their companion schemas registered.
 * It holds no authorization state of any kind: no approval, withdrawal, record or result of a check.
 */
export interface GateSet {
  catalogs: Map<A2uiVersion, Json>;
  catalogFailures: GateFailure[];
  branchValidators: Map<A2uiVersion, { admitted: Set<string>; branch(component: string): BranchValidator }>;
}

/** One version's catalog from the contract and profile, and its catalog gates' failures (A1, A2). */
export function catalogAndGates(contract: Json, profile: Profile, version: A2uiVersion): { catalog: Json; failures: GateFailure[] } {
  const catalog = transformFromJson(contract as never, { a2uiVersion: version, profile }).catalog as Json;
  const report = validateCatalog(catalog as never, version);
  const failures: GateFailure[] = [];
  for (const g of report.gates) if (!g.pass) failures.push({ gate: g.name.startsWith("schema-compile") ? "A1" : "A2", version, message: g.detail });
  return { catalog, failures };
}

/**
 * The gate-A3 schema of one component, referenced from its catalog: a 0.9.1 component carries ComponentCommon and
 * closes itself, so its own schema is the validator; a 1.0 component is closed by the envelope, so it is composed
 * with ComponentCommon from the catalog's companion common_types and closed here.
 */
export function a3Schema(catalogId: string, component: string, commonTypesId: string | undefined): { ref: string } | { schema: Json } {
  const ref = `${catalogId}#/components/${component}`;
  return commonTypesId ? { schema: { allOf: [{ $ref: `${commonTypesId}#/$defs/ComponentCommon` }, { $ref: ref }], unevaluatedProperties: false } } : { ref };
}

export function buildGates(contract: Json, profile: Profile, versions: readonly A2uiVersion[], compile: "lazy" | "eager", freeze: boolean): GateSet {
  const catalogs = new Map<A2uiVersion, Json>();
  const catalogFailures: GateFailure[] = [];
  const branchValidators = new Map<A2uiVersion, { admitted: Set<string>; branch(component: string): BranchValidator }>();
  for (const version of versions) {
    const { catalog, failures } = catalogAndGates(contract, profile, version);
    // Shared between governors, a catalog and its companions are frozen, so that no holder can change them for another.
    if (freeze) deepFreeze(catalog);
    catalogs.set(version, catalog);
    catalogFailures.push(...failures);
    const ajv = ajvFactory();
    // A 1.0 catalog references common_types.json beside it; the pinned copy is registered there, offline.
    const companions = catalogCompanionSchemas(catalog as never) as Json[];
    for (const companion of companions) ajv.addSchema(freeze ? deepFreeze(companion) : companion);
    ajv.addSchema(catalog, catalog.$id);
    const commonTypesId = companions[0]?.$id as string | undefined;
    const cache = new Map<string, any>();
    const compileBranch = (component: string) => {
      const a3 = a3Schema(catalog.$id, component, commonTypesId);
      return "schema" in a3 ? ajv.compile(a3.schema) : ajv.getSchema(a3.ref);
    };
    // Compiled ahead of use (compile: "eager"): what compiling gave, or the error it threw, which is thrown again
    // where the validator is first used, exactly as a lazy compile would throw it there.
    const prepared = new Map<string, { validate: any } | { error: unknown }>();
    const admitted = new Set(Object.keys(catalog.components ?? {}));
    if (compile === "eager") {
      for (const component of admitted) {
        try {
          prepared.set(component, { validate: compileBranch(component) });
        } catch (error) {
          prepared.set(component, { error });
        }
      }
    }
    branchValidators.set(version, {
      admitted,
      branch: (component) => {
        if (!cache.has(component)) {
          const ready = prepared.get(component);
          if (ready && "error" in ready) throw ready.error;
          cache.set(component, ready ? ready.validate : compileBranch(component));
        }
        return cache.get(component);
      },
    });
  }
  if (freeze) deepFreeze(catalogFailures);
  return { catalogs, catalogFailures, branchValidators };
}

export const toolchainHash = (toolchain: Toolchain & { runtime: string }) =>
  sha256Hex(JSON.stringify(Object.fromEntries(Object.entries(toolchain).sort(([a], [b]) => a.localeCompare(b)))));

/** The gate sets behind every preparation composer-core issued, keyed by the object it issued. */
export const preparedSets = new WeakMap<PreparedGates, GateSet>();
