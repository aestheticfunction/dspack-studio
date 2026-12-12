/**
 * What the Worker runtime test runs, identically in Node and in the Worker: the governed engine over Composer's
 * packaged Astryx contract, profile and six packaged compositions, checked at both A2UI versions (12 checks).
 *
 * Each check is reduced to a canonical result: its verdict, every scenario as recheck reports it (outcome, match,
 * refusing stage and rules, and the reason text), all eight pins, and the SHA-256 of the exact messages each
 * scenario emits under a fixed surface id (or its refusal). Two runtimes agree only if these are byte-identical.
 */
import { lintSurface } from "@aestheticfunction/dspack-gen/core";
import { createGovernor, instantiate, loadCompositions, prepareGates, recheck, type CompositionDefinition, type Governor, type LintReport, type Toolchain } from "@dspack-studio/composer-core/compositions";
import { loadPreparedGates } from "@dspack-studio/composer-core/prepared";
import contractDoc from "../../../apps/composer/astryx-project/astryx.dspack.json";
import profileDoc from "../../../apps/composer/astryx-project/astryx.profile.json";
import sidecar from "../../../apps/composer/experimental/compositions/astryx.compositions.json";

type Json = Record<string, any>;

/** The lint and emitter versions this package resolves; the test checks them against the installed packages. */
export const TOOLCHAIN = { lint: "0.5.0", emit: "0.10.0" } as const;
export const VERSIONS = ["0.9.1", "1.0"] as const;
export type Version = (typeof VERSIONS)[number];
export type Governors = Record<Version, Governor>;

const lint = (surface: unknown, contract: Json) => lintSurface(surface as never, contract as never) as unknown as LintReport;

export function governorFor(version: Version, compile: "lazy" | "eager", contract: Json = contractDoc as Json): Promise<Governor> {
  return createGovernor({ contract, profileJson: profileDoc as Json, lintSurface: lint, toolchain: { ...TOOLCHAIN }, messageVersion: version, compile });
}

/** Both governors, one after the other. */
export async function governors(compile: "lazy" | "eager", contract?: Json): Promise<Governors> {
  return { "0.9.1": await governorFor("0.9.1", compile, contract), "1.0": await governorFor("1.0", compile, contract) };
}

/**
 * Both governors sharing one gate preparation (S1a's startup optimization): the catalogs, catalog gates and
 * validators are prepared once, and each governor uses them for its own A2UI version.
 */
export async function sharedGovernors(compile: "lazy" | "eager", contract: Json = contractDoc as Json): Promise<Governors> {
  const gates = await prepareGates({ contract, profileJson: profileDoc as Json, toolchain: { ...TOOLCHAIN }, compile });
  const make = (messageVersion: Version) => createGovernor({ contract, profileJson: profileDoc as Json, lintSurface: lint, toolchain: { ...TOOLCHAIN }, messageVersion, gates });
  return { "0.9.1": await make("0.9.1"), "1.0": await make("1.0") };
}

/** The server's toolchain: the lint and emitter, and the build-time gate preparation its lock names. */
export function serverToolchain(lock: { artifactSha256: string }): Toolchain {
  return { ...TOOLCHAIN, preparedGates: lock.artifactSha256 };
}

/**
 * Both governors sharing the gate preparation built at build time (S1a B1), loaded only once it verifies against its
 * trusted lock. Under the server's toolchain, which names the artifact. Refuses (throws) rather than compile.
 */
export async function builtGovernors(artifact: unknown, lock: unknown, contract: Json = contractDoc as Json): Promise<Governors> {
  const toolchain = serverToolchain(lock as { artifactSha256: string });
  const gates = await loadPreparedGates(artifact, lock, { contract, profileJson: profileDoc as Json, toolchain });
  const make = (messageVersion: Version) => createGovernor({ contract, profileJson: profileDoc as Json, lintSurface: lint, toolchain, messageVersion, gates });
  return { "0.9.1": await make("0.9.1"), "1.0": await make("1.0") };
}

/** Both governors prepared at runtime, each on its own, under a given toolchain (the comparison for the server's pins). */
export async function governorsUnder(toolchain: Toolchain, compile: "lazy" | "eager" = "lazy"): Promise<Governors> {
  const make = (messageVersion: Version) => createGovernor({ contract: contractDoc as Json, profileJson: profileDoc as Json, lintSurface: lint, toolchain, messageVersion, compile });
  return { "0.9.1": await make("0.9.1"), "1.0": await make("1.0") };
}

/** Both governors, with every synchronous part of their creation (all schema compilation) before the first await. */
export async function governorsTogether(compile: "lazy" | "eager"): Promise<Governors> {
  const [a, b] = await Promise.all([governorFor("0.9.1", compile), governorFor("1.0", compile)]);
  return { "0.9.1": a, "1.0": b };
}

/** The packaged compositions, as the experimental workspace loads them. */
export async function packaged(contract: Json = contractDoc as Json): Promise<CompositionDefinition[]> {
  return (await loadCompositions(sidecar as Json, { baseContract: contract })).usable;
}

/**
 * A What-if contract (the workspace's own "four options" rule edit), for the comparison's sensitivity control. As in
 * the workspace, it changes the governor's rules only: the compositions stay bound to the packaged contract.
 */
export function whatIfContract(): Json {
  const doc = structuredClone(contractDoc) as Json;
  const rule = (doc.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives");
  rule!.requiredSubComponents[0].min = 4;
  return doc;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface CheckResult {
  ok: boolean;
  scenarios: unknown[];
  pins: unknown;
  messagesSha256: Record<string, string>;
}

/** Every packaged check at every A2UI version, canonically. An exception is recorded, never thrown. */
export async function runChecks(govs: Governors, cs: CompositionDefinition[]): Promise<Record<string, CheckResult | { error: string }>> {
  const out: Record<string, CheckResult | { error: string }> = {};
  for (const v of VERSIONS) {
    for (const c of cs) {
      const key = `${c.id}@${c.version}/${v}`;
      try {
        const g = govs[v];
        const r = await recheck(g, c);
        const messagesSha256: Record<string, string> = {};
        for (const [i, s] of c.scenarios.entries()) {
          const shown = await instantiate(g, c, { surfaceId: `s1a-${c.id}-${c.version}-${i + 1}`, data: s.data, state: s.state });
          messagesSha256[s.id] = await sha256(JSON.stringify(shown.ok ? shown.instance.messages : { refused: shown.stage, reason: shown.reason }));
        }
        out[key] = { ok: r.ok, scenarios: r.scenarios, pins: r.approval?.pins ?? null, messagesSha256 };
      } catch (error) {
        out[key] = { error: String((error as Error)?.message ?? error).slice(0, 300) };
      }
    }
  }
  return out;
}

export { countCodeGeneration } from "./codegen-counter";
