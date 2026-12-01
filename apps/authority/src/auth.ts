/**
 * Who a person is: only a Cloudflare Access token whose signature verifies counts (ID-1). No header, cookie value or
 * body field is believed. The token's issuer and audience must be exactly the configured ones, its algorithm RS256,
 * it must not have expired, it must be an application token (`type: "app"`) for a person (a non-empty `sub`, an
 * email, and no `common_name`, which marks a service token).
 *
 * The keys: in a deployment, the team's published keys (`<issuer>/cdn-cgi/access/certs`), fetched by jose. Locally,
 * and only where ACCESS_JWKS is configured, a key set given in configuration: the tests generate their own signing
 * keys and serve them this way, so the verification code is the real one. There is no switch that skips
 * verification. The proposed configuration (wrangler.jsonc) sets no ACCESS_JWKS.
 *
 * Missing or malformed configuration refuses everything (ID-6).
 */
import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JSONWebKeySet, type JWTVerifyGetKey } from "jose";

export interface AccessEnv {
  ACCESS_ISSUER?: string;
  ACCESS_AUD?: string;
  ACCESS_JWKS?: string;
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

const ISSUER = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const AUDIENCE = /^[0-9a-f]{64}$/;
let cached: { key: string; config: AccessConfig } | null = null;

export function accessConfig(env: AccessEnv): AccessConfig | null {
  const { ACCESS_ISSUER: issuer, ACCESS_AUD: audience, ACCESS_JWKS: jwks } = env;
  if (typeof issuer !== "string" || !ISSUER.test(issuer) || typeof audience !== "string" || !AUDIENCE.test(audience)) return null;
  const key = `${issuer}|${audience}|${jwks ?? ""}`;
  if (cached?.key === key) return cached.config;
  let keys: JWTVerifyGetKey;
  if (jwks !== undefined) {
    try {
      const set = JSON.parse(jwks) as JSONWebKeySet;
      if (!Array.isArray(set?.keys) || set.keys.length === 0) return null;
      keys = createLocalJWKSet(set);
    } catch {
      return null;
    }
  } else {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  }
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
