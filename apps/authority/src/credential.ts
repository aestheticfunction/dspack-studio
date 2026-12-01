/**
 * Agent credentials (S1c, O13): their one format, their secrets and how they are compared. The shapes only; the
 * authority over a credential (whether it exists, is live, unexpired, and holds that secret) is the project's object's
 * alone (project.ts), decided inside its commit.
 *
 * A credential is `afc_<credentialId>.<secret>`.
 *   - The id is 32 lowercase hex characters. It is public: it routes the request and names the credential in logs
 *     and audit.
 *   - The secret is 256 bits from the runtime's cryptographic random source, written as 43 base64url characters.
 *
 * The secret is generated in the Worker, which returns it to the publisher once, on issuance or rotation. The object
 * receives and stores only its SHA-256. A presented secret is hashed in the Worker, and the hashes are compared in
 * constant time. A 256-bit random secret needs no slow hash.
 */

export const CREDENTIAL_ID = /^[0-9a-f]{32}$/;

/** `Authorization: Bearer afc_<id>.<secret>`, exactly: one scheme, one space, one credential, nothing else. */
const BEARER = /^Bearer afc_([0-9a-f]{32})\.([A-Za-z0-9_-]{43})$/;
const BEARER_LENGTH = "Bearer afc_".length + 32 + 1 + 43;

/** The presented credential, or null for anything not in the exact format (the caller answers `unauthenticated`). */
export function parseBearer(header: string | null): { credentialId: string; secret: string } | null {
  if (header === null || header.length !== BEARER_LENGTH) return null;
  const m = header.match(BEARER);
  return m ? { credentialId: m[1]!, secret: m[2]! } : null;
}

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

/** A new secret: 32 bytes from the cryptographic random source. */
export function newSecret(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export const credentialText = (credentialId: string, secret: string) => `afc_${credentialId}.${secret}`;

/** The SHA-256 of a secret, as hex: the only form in which a secret is ever stored or passed to the object. */
export async function secretDigest(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const hexBytes = (hex: string) => Uint8Array.from({ length: hex.length / 2 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));

/**
 * Whether two 64-character hex digests are equal, compared in constant time: the runtime's `timingSafeEqual` where it
 * exists (the Worker runtime), otherwise an accumulate-every-byte comparison. Both are always 32 bytes here.
 */
export function sameDigest(a: string, b: string): boolean {
  if (!/^[0-9a-f]{64}$/.test(a) || !/^[0-9a-f]{64}$/.test(b)) return false;
  const x = hexBytes(a);
  const y = hexBytes(b);
  const subtle = crypto.subtle as SubtleCrypto & { timingSafeEqual?: (p: ArrayBufferView, q: ArrayBufferView) => boolean };
  if (typeof subtle.timingSafeEqual === "function") return subtle.timingSafeEqual(x, y);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}
