/**
 * Who a person is: only a Cloudflare Access token whose signature verifies counts (ID-1). No header, cookie value or
 * body field is believed. The token's issuer and audience must be exactly the configured ones, its algorithm RS256,
 * it must not have expired, it must be an application token (`type: "app"`) for a person (a non-empty `sub`, an
 * email, and no `common_name`, which marks a service token).
 *
 * The trust root (N1). The keys are only ever the issuer's published keys, `<issuer>/cdn-cgi/access/certs`, fetched by
 * jose. Nothing in this build accepts keys from configuration: there is no setting that adds or replaces a key, and
 * none that skips verification. The local tests serve their own generated keys from that same issuer address through
 * the local runtime's outbound handler (test/harness.ts), so the code that verifies is this code, unchanged.
 *
 * Key rotation and caching (independent review, section 6). jose fetches the issuer's key set once per isolate and
 * keeps it for `cacheMaxAge`. A token signed by a key it does not hold triggers a refetch, at most once per
 * `cooldownDuration`. So a newly published key is accepted after at most one cooldown, and a withdrawn key is still
 * accepted from the cache until the cache expires or a refetch replaces it (up to `cacheMaxAge`). If the keys cannot
 * be fetched, every token is refused.
 *
 * Missing or malformed configuration refuses everything (ID-6).
 */
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessEnv {
  ACCESS_ISSUER?: string;
  ACCESS_AUD?: string;
}

export interface AccessConfig {
  issuer: string;
  audience: string;
  keys: JWTVerifyGetKey;
}

export interface Identity {
  issuer: string;
  subject: string;
  email: string;
}

/** How long the issuer's keys are kept, and how soon an unknown key id may refetch them. */
export const KEY_CACHE = { cacheMaxAge: 10 * 60_000, cooldownDuration: 30_000 } as const;

const ISSUER = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const AUDIENCE = /^[0-9a-f]{64}$/;
let cached: { key: string; config: AccessConfig } | null = null;

export function accessConfig(env: AccessEnv): AccessConfig | null {
  const { ACCESS_ISSUER: issuer, ACCESS_AUD: audience } = env;
  if (typeof issuer !== "string" || !ISSUER.test(issuer) || typeof audience !== "string" || !AUDIENCE.test(audience)) return null;
  const key = `${issuer}|${audience}`;
  if (cached?.key === key) return cached.config;
  const keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`), KEY_CACHE);
  cached = { key, config: { issuer, audience, keys } };
  return cached.config;
}

/** The verified person behind a request, or null. Never throws, and never says why. */
export async function verifyPerson(request: Request, config: AccessConfig): Promise<Identity | null> {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || token.length > 8192) return null;
  try {
    const { payload } = await jwtVerify(token, config.keys, { issuer: config.issuer, audience: config.audience, algorithms: ["RS256"], requiredClaims: ["exp", "iat", "sub"] });
    if (payload.type !== "app" || "common_name" in payload) return null;
    if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 200) return null;
    if (typeof payload.email !== "string" || payload.email.length === 0 || payload.email.length > 254) return null;
    return { issuer: config.issuer, subject: payload.sub, email: payload.email.toLowerCase() };
  } catch {
    return null;
  }
}
