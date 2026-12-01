/**
 * A build's identity (B1): what a toolchain epoch names. It covers everything that decides whether an approval is the
 * same decision: the gate-preparation lock (which binds the contract, the profile, the lint and emitter versions, the
 * runtime version, the compiler and the artifact) and the authority's own decision code version. Two builds with the
 * same identity decide identically; any other difference is a different build, and a transition to it suspends every
 * approval until a person approves again.
 *
 * Pure, and importable in Node: the deployment preflight computes it from the lock it is about to deploy.
 */

/** Raise this whenever a change to apps/authority/src can change what the authority decides. */
export const AUTHORITY_VERSION = "composer-authority/s1b-2";

const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]` : v !== null && typeof v === "object" ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}` : JSON.stringify(v);

export async function buildIdentity(lock: unknown): Promise<string> {
  const text = canonical({ authority: AUTHORITY_VERSION, lock });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
