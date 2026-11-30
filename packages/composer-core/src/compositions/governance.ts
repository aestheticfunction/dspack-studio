/**
 * Compositions (R1a spike): the gates every instance passes, prepared once per
 * contract and profile.
 *
 *   S1 to S3  dspack-gen's lintSurface over the expanded surface, injected
 *             (as blocks/phase.ts injects it) so this package stays free of
 *             the generator at run time;
 *   emit      dspack-emit's emitSurface, with the instance's own surfaceId;
 *   A1, A2    the catalog gates. They read only the catalog, so they run once
 *             per contract, profile and A2UI version and are reused;
 *   A3        every emitted component instance against its own catalog
 *             branch, the algorithm of dspack-emit's gate 3 (validate/ajv.js)
 *             with the validator compiled once instead of on every call.
 *             instantiate.test.ts checks it gives the same verdict, instance by
 *             instance, as dspack-emit's own validateCatalog.
 *
 * A3 runs against the catalog of the protocol version the messages are in
 * (their `version` field), never another: a 0.9 message is not a 1.0 instance.
 * Every version's catalog still passes A1 and A2. A 1.0 instance is checked as
 * the 1.0 envelope composes it (ComponentCommon with the catalog component,
 * closed), with common_types.json registered locally beside the catalog
 * (dspack-emit's catalogCompanionSchemas; nothing is fetched).
 *
 * Caching is what R0-REVIEW A12 asks for: without it the A gates dominate an
 * instantiation (about 27 ms for 0.9.1 and 50 ms more for 1.0, measured).
 */
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import {
  a2uiDialect,
  catalogCompanionSchemas,
  emitSurface,
  extractInstances,
  loadProfile,
  transformFromJson,
  validateCatalog,
  type A2uiVersion,
  type Profile,
} from "@aestheticfunction/dspack-emit";
import { sha256Hex } from "../blocks/digest";
import { messageProtocol } from "../protocol";

export { messageProtocol } from "../protocol";

type Json = Record<string, any>;

/** dspack-gen's LintReport, structurally (core/lint/findings.d.ts). */
export interface LintReport {
  pass: boolean;
  gates: Array<{ gate: string; name?: string; status: string; errors?: string[] }>;
  findings: Array<{ ruleId?: string; level?: string; message?: string; rationale?: string; [k: string]: unknown }>;
}

export interface GateFailure {
  gate: "S1" | "S2" | "S3" | "emit" | "A1" | "A2" | "A3";
  version?: A2uiVersion;
  rule?: string;
  message: string;
}

/**
 * The version of this runtime's own governing behaviour: the pipeline, the attachments, the binding layout
 * and the host's checks. Raise it with any change to what an instance is accepted as, so approvals made
 * under the old behaviour need a re-check (R1A-REVIEW L2).
 */
export const COMPOSITIONS_RUNTIME_VERSION = "r1a-3";

/**
 * What a governor runs: the lint and the emitter by version, as the caller installed them, and this runtime.
 * A change to any of them changes the pins, so every approval made under the old toolchain needs a re-check.
 */
export interface Toolchain {
  lint: string;
  emit: string;
  [other: string]: string;
}

export interface Governor {
  readonly contract: Json;
  readonly profile: Profile;
  readonly contractSha256: string;
  readonly profileSha256: string;
  /** Every part of the toolchain, the runtime included, and its hash (part of every pin). */
  readonly toolchain: Readonly<Toolchain & { runtime: string }>;
  readonly toolchainSha256: string;
  readonly versions: readonly A2uiVersion[];
  /** The A2UI protocol version this governor emits instances in: 0.9.1 unless created otherwise. */
  readonly messageVersion: A2uiVersion;
  lint(surface: unknown): { pass: boolean; failures: GateFailure[]; report: LintReport };
  emit(surface: unknown, surfaceId: string): { ok: true; messages: Json[]; warnings: unknown[] } | { ok: false; failure: GateFailure };
  gates(messages: unknown[]): { pass: boolean; failures: GateFailure[] };
  catalog(version: A2uiVersion): Json;
}

const ajvFactory = () => {
  const ajv = new (Ajv2020 as unknown as new (o: object) => any)({ strict: false, allErrors: true, validateFormats: true });
  (addFormats as unknown as (a: unknown) => void)(ajv);
  return ajv;
};

function fmt(e: { instancePath?: string; message?: string }): string {
  return `${e.instancePath || "/"} ${e.message ?? "invalid"}`;
}

/**
 * The A2UI versions whose catalogs a governor prepares and gates (A1, A2): the
 * same set production's emit seam uses (emit.ts A2UI_VERSIONS). An instance's
 * own messages are gated (A3) against the one of these its protocol version
 * names. Today's messages travel in the v0.9 envelope; the spike claims 0.9.1
 * interoperability only (R0-REVIEW 6.2, PROTOCOL.md).
 */
export const INSTANCE_A2UI_VERSIONS: readonly A2uiVersion[] = ["0.9.1", "1.0"];

/** Freeze a JSON-like value and everything in it. */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

export async function createGovernor(options: {
  contract: Json;
  profileJson: Json;
  lintSurface: (surface: unknown, contract: Json) => LintReport;
  /** The versions of the injected lint and of the emitter (R1A-REVIEW L2). Required. */
  toolchain: Toolchain;
  versions?: readonly A2uiVersion[];
  /**
   * The A2UI protocol version instances are emitted in (dspack-emit's emitSurface({ a2uiVersion })): "0.9.1", the
   * default and what every renderer here reads, or "1.0". It must be one of the gated versions.
   */
  messageVersion?: A2uiVersion;
  /**
   * When each catalog component's instance validator (gate A3) is compiled. "lazy", the default and what every
   * existing caller gets: on its first use, inside whichever call first gates that component. "eager": every
   * component's validator, for every gated A2UI version, while the governor is being created.
   *
   * The validators are the same either way, and so is every verdict, reason and pin: only the moment of
   * compilation moves. A validator that fails to compile still fails where it is first used, with the same error,
   * so a governor that is created eagerly refuses exactly what a lazy one refuses.
   *
   * Eager exists for runtimes that allow code generation only while a module starts (Cloudflare Workers allow
   * `new Function`, which Ajv compiles with, during startup only). Created at startup with "eager", a governor
   * generates no code afterwards, so nothing a request carries is ever compiled
   * (docs/repositioning/s0/runtime-probe/README.md).
   */
  compile?: "lazy" | "eager";
}): Promise<Governor> {
  const given = options.toolchain as Partial<Toolchain> | undefined;
  for (const part of ["lint", "emit"] as const) {
    if (typeof given?.[part] !== "string" || given[part]!.trim() === "") throw new Error(`createGovernor: the toolchain must name the ${part} version`);
  }
  const toolchain = deepFreeze({ ...given, runtime: COMPOSITIONS_RUNTIME_VERSION } as Toolchain & { runtime: string });
  // Snapshots, frozen (R1A-REVIEW H2): the pins below are taken once, so the rules they stand for must not
  // change under the governor. A caller that edits its own contract object afterwards changes nothing here.
  const contract = deepFreeze(structuredClone(options.contract));
  const profileJson = deepFreeze(structuredClone(options.profileJson));
  const compile = options.compile ?? "lazy";
  if (compile !== "lazy" && compile !== "eager") throw new Error(`createGovernor: compile must be "lazy" or "eager"`);
  const versions = options.versions ?? INSTANCE_A2UI_VERSIONS;
  const messageVersion = a2uiDialect(options.messageVersion ?? "0.9.1").a2uiVersion;
  if (!versions.includes(messageVersion)) throw new Error(`createGovernor: messages in A2UI ${messageVersion} would be gated by no catalog (${versions.join(", ")})`);
  const profile = loadProfile(profileJson as never);
  const catalogs = new Map<A2uiVersion, Json>();
  const catalogFailures: GateFailure[] = [];
  const branchValidators = new Map<A2uiVersion, { admitted: Set<string>; branch(component: string): ((x: unknown) => boolean) & { errors?: any[] } }>();
  for (const version of versions) {
    const catalog = transformFromJson(contract as never, { a2uiVersion: version, profile }).catalog as Json;
    catalogs.set(version, catalog);
    const report = validateCatalog(catalog as never, version);
    for (const g of report.gates) if (!g.pass) catalogFailures.push({ gate: g.name.startsWith("schema-compile") ? "A1" : "A2", version, message: g.detail });
    const ajv = ajvFactory();
    // A 1.0 catalog references common_types.json beside it; the pinned copy is registered there, offline.
    const companions = catalogCompanionSchemas(catalog as never) as Json[];
    for (const companion of companions) ajv.addSchema(companion);
    ajv.addSchema(catalog, catalog.$id);
    const commonTypesId = companions[0]?.$id as string | undefined;
    const cache = new Map<string, any>();
    const compileBranch = (component: string) => {
      const ref = `${catalog.$id}#/components/${component}`;
      // 0.9.1 components carry ComponentCommon and close themselves; a 1.0 component is closed by the envelope.
      return commonTypesId
        ? ajv.compile({ allOf: [{ $ref: `${commonTypesId}#/$defs/ComponentCommon` }, { $ref: ref }], unevaluatedProperties: false })
        : ajv.getSchema(ref);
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
  const contractSha256 = await sha256Hex(JSON.stringify(contract));
  const profileSha256 = await sha256Hex(JSON.stringify(profileJson));
  const toolchainSha256 = await sha256Hex(JSON.stringify(Object.fromEntries(Object.entries(toolchain).sort(([a], [b]) => a.localeCompare(b)))));

  return {
    contract,
    profile,
    contractSha256,
    profileSha256,
    toolchain,
    toolchainSha256,
    versions,
    messageVersion,
    catalog: (version) => catalogs.get(version)!,
    lint(surface) {
      const report = options.lintSurface(surface, contract);
      const failures: GateFailure[] = [];
      for (const g of report.gates) {
        if (g.status !== "FAIL" || g.gate === "S3") continue;
        for (const e of g.errors ?? [`${g.gate} failed`]) failures.push({ gate: g.gate as "S1" | "S2", message: e });
      }
      for (const f of report.findings) {
        if (f.level !== "error") continue;
        failures.push({ gate: "S3", rule: f.ruleId as string, message: `${String(f.message)} Rationale: ${String(f.rationale)}` });
      }
      if (!report.pass && failures.length === 0) failures.push({ gate: "S3", message: "the surface did not pass lint" });
      return { pass: report.pass, failures, report };
    },
    emit(surface, surfaceId) {
      try {
        const r = emitSurface(surface as never, contract as never, { profile, surfaceId, a2uiVersion: messageVersion });
        return { ok: true, messages: r.messages as Json[], warnings: r.warnings };
      } catch (error) {
        return { ok: false, failure: { gate: "emit", message: (error instanceof Error ? error.message : String(error)).trim().slice(0, 600) || "refused" } };
      }
    },
    gates(messages) {
      const failures: GateFailure[] = [...catalogFailures];
      const protocol = messageProtocol(messages);
      if ("refused" in protocol) return { pass: false, failures: [...failures, { gate: "A3", message: protocol.refused }] };
      const version = protocol.version;
      if (!versions.includes(version)) {
        return { pass: false, failures: [...failures, { gate: "A3", version, message: `the messages are A2UI ${version}, which this governor does not gate` }] };
      }
      const instances = extractInstances({ messages });
      {
        const v = branchValidators.get(version)!;
        for (const inst of instances) {
          const comp = String(inst.component);
          const where = `${comp}#${String(inst.id)}`;
          if (!v.admitted.has(comp)) {
            failures.push({ gate: "A3", version, message: `${where}: component '${comp}' is not in this catalog` });
            continue;
          }
          const validate = v.branch(comp);
          if (!validate) {
            failures.push({ gate: "A3", version, message: `${where}: could not resolve #/components/${comp}` });
            continue;
          }
          if (!validate(inst)) for (const e of validate.errors ?? []) failures.push({ gate: "A3", version, message: `${where}: ${fmt(e)}` });
        }
      }
      return { pass: failures.length === 0, failures };
    },
  };
}
