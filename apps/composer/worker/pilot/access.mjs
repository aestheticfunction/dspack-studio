/**
 * Who is asking (H-1). Cloudflare Access signs one token for each person it admits and sends it with every request;
 * this verifies that token again here, so that an Access policy edited, removed or bypassed opens nothing by itself.
 *
 * Verified with jose against the team's published keys: RS256 only, this application's audience, this team's issuer,
 * not expired, and a person's token, never a service token's. Any failure is one answer, nobody. What this cannot see
 * is a sign-in withdrawn a moment ago: the signature stays good until it expires. Withdrawing is therefore the
 * ledger's act as well (ledger.mjs, revoke), and that one is immediate.
 */
import { createRemoteJWKSet, jwtVerify } from "jose";

const HEADER = "cf-access-jwt-assertion";
const ISSUER = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const AUDIENCE = /^[0-9a-f]{64}$/;
const MAX_TOKEN = 8192;

const keySets = new Map();
function keysOf(issuer) {
  let keys = keySets.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`), { cacheMaxAge: 10 * 60_000, cooldownDuration: 30_000 });
    keySets.set(issuer, keys);
  }
  return keys;
}

/** Whether this deployment knows which Access application to trust. Without it, nobody is anybody. */
export const accessConfigured = (env) => ISSUER.test(env?.ACCESS_ISSUER ?? "") && AUDIENCE.test(env?.ACCESS_AUD ?? "");

const address = (value) => (typeof value === "string" && value.includes("@") ? value.trim().toLowerCase() : undefined);

/** The verified address of the person asking, or undefined. */
export async function personOf(request, env, now) {
  const token = request.headers.get(HEADER);
  if (!accessConfigured(env) || !token || token.length > MAX_TOKEN) return undefined;
  try {
    const { payload } = await jwtVerify(token, keysOf(env.ACCESS_ISSUER), {
      issuer: env.ACCESS_ISSUER,
      audience: env.ACCESS_AUD,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub"],
      currentDate: new Date(now),
    });
    if (payload.type !== "app" || payload.common_name !== undefined || typeof payload.sub !== "string" || payload.sub === "") return undefined;
    return address(payload.email);
  } catch {
    return undefined;
  }
}

/** Whether a verified person is the one operator this deployment names. */
export const isOperator = (person, env) => person !== undefined && person === address(env?.PILOT_OPERATOR);
