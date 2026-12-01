/**
 * A build's identity (B1, decision 138; derived since S1c): what a toolchain epoch names. Two builds with the same
 * identity decide identically. Any other difference is a different build, and a transition to it suspends every
 * approval and publication until a person decides again.
 *
 * The identity covers the build's source digest and its gate-preparation lock.
 *   - The source digest is computed by the bundler (scripts/bundle.mjs) from every file the Worker bundles: this
 *     code, composer-core's rules, the contract, the profile, the gate preparation, the dependencies. It also covers
 *     the directory's migrations, the bundler's version and options, and the runtime settings. The bundler writes it
 *     into the bundle.
 *   - The lock binds the contract, the profile, the lint and emitter versions, the runtime version, the compiler and
 *     the artifact.
 *
 * Nothing in it is raised by hand. A change that can alter what the authority decides cannot keep the same identity,
 * because the identity changes with any byte of the code that decides. The policy that follows is deliberately broad:
 * any change to anything bundled is a new build. There is no "compatible build" exemption (docs/repositioning/s1c,
 * section 6).
 *
 * Pure, and importable in Node: a deployment preflight computes the identity of the bundle it is about to deploy.
 */

declare const __AUTHORITY_SOURCE_SHA256__: string | undefined;

/** The identity scheme. It changes only if what an identity covers changes. */
export const BUILD_SCHEME = "composer-authority-build/2";

const DIGEST = /^[0-9a-f]{64}$/;

/** This bundle's source digest, written by the bundler; null when this code was not built by it (then nothing starts). */
export const SOURCE_SHA256: string | null = typeof __AUTHORITY_SOURCE_SHA256__ === "string" && DIGEST.test(__AUTHORITY_SOURCE_SHA256__) ? __AUTHORITY_SOURCE_SHA256__ : null;

const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]` : v !== null && typeof v === "object" ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}` : JSON.stringify(v);

export async function buildIdentity(lock: unknown, source: string | null): Promise<string> {
  if (typeof source !== "string" || !DIGEST.test(source)) throw new Error("this build has no source identity");
  const text = canonical({ scheme: BUILD_SCHEME, source, lock });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
