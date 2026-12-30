/**
 * Review harness (independent acceptance review of PR #207), written for this review and not derived from the candidate's
 * test harness beyond what the runtime requires. Runs the shipped pilot Worker and its Durable Object in workerd (miniflare)
 * with storage on disk; signs Access-shaped tokens with keys made here; a synthetic provider in this process. Nothing
 * leaves this machine, and no model is called.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

const HERE = dirname(fileURLToPath(import.meta.url));
export const HOST = "https://pilot.aesthetic-function.com";
export const ISSUER = "https://review-team.cloudflareaccess.com";
export const AUD = "b".repeat(64);
export const OP = "owner@review.test";
export const P1 = "p1@review.test";
export const P2 = "p2@review.test";
export const P3 = "p3@review.test";
export const HAIKU = "anthropic/claude-haiku-4.5";
export const MIN = 60_000;
export const HOUR = 60 * MIN;

export const keys = await generateKeyPair("RS256", { extractable: true });
export const strangerKeys = await generateKeyPair("RS256", { extractable: true });
export const publicJwk = { ...(await exportJWK(keys.publicKey)), kid: "review", alg: "RS256", use: "sig" };
const JWKS = JSON.stringify({ keys: [publicJwk] });

let bundled;
async function bundle() {
  if (!bundled) {
    const out = await build({ entryPoints: [join(HERE, "wrap.mjs")], bundle: true, format: "esm", target: "es2022", platform: "neutral", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], external: ["node:*", "cloudflare:*"], logLevel: "silent", write: false });
    bundled = out.outputFiles[0].text;
    // The review's own negative controls: REVIEW_MUTATE='[["find","replace"],...]' changes the SHIPPED code in the bundle, each exactly once,
    // to show that a probe fails when the rule it probes is taken away. Never set for the review's findings.
    for (const [find, replace] of JSON.parse(process.env.REVIEW_MUTATE ?? "[]")) {
      if (bundled.split(find).length !== 2) throw new Error(`a mutation must match exactly once: ${find}`);
      bundled = bundled.replace(find, () => replace);
    }
  }
  return bundled;
}

export const usage = (i = 1000, o = 500) => ({ input_tokens: i, output_tokens: o });
export const good = (over = {}) => ({ model: "claude-haiku-4-5-20251001", stop_reason: "end_turn", content: [{ type: "text", text: '{"root":{"component":"Text","id":"t"}}' }], usage: usage(), ...over });
/** nanodollars of a Haiku 4.5 call */
export const haikuNanos = (i, o) => i * 1050 + o * 5250;
export const BODY = { system: "s", messages: [{ role: "user", content: "a form" }], jsonSchema: { type: "object" } };

export async function pilot({ vars = {}, metadata } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "review-pilot-"));
  let offset = 0;
  const now = () => Date.now() + offset;
  const stamp = (ms = now()) => new Date(ms).toISOString();
  const until = (ms) => stamp(now() + ms).replace(/\.\d{3}Z$/, "Z");
  const provider = { calls: [], reply: async () => ({ result: good() }), jwks: () => JWKS, certsFetched: 0 };
  let mf;
  let current;

  async function boot(nextVars = {}, meta) {
    const bindings = {
      HOSTED_AI: "on", HOSTED_AI_UNTIL: until(2 * HOUR), HOSTED_MODEL: HAIKU, HOSTED_GATEWAY: "composer-pilot-a",
      ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PILOT_OPERATOR: OP,
      CF_VERSION_METADATA: meta === undefined ? { id: crypto.randomUUID(), tag: "", timestamp: stamp() } : meta,
      ...nextVars,
    };
    // meta "runtime": the local runtime's own version-metadata binding in place of a value set here (still not Cloudflare's).
    const runtimeMeta = meta === "runtime";
    if (runtimeMeta) delete bindings.CF_VERSION_METADATA;
    for (const k of Object.keys(bindings)) if (bindings[k] === undefined || bindings[k] === null) delete bindings[k];
    current = { vars: { ...bindings } };
    mf = new Miniflare(convertV4MiniflareOptions({
      modules: [{ type: "ESModule", path: "pilot.mjs", contents: await bundle() }],
      compatibilityDate: "2026-08-08", compatibilityFlags: ["nodejs_compat"],
      durableObjects: { LEDGER: { className: "PilotLedger", useSQLite: true } },
      resourcePersistencePath: dir,
      bindings,
      ...(runtimeMeta ? { versionMetadata: "CF_VERSION_METADATA" } : {}),
      outboundService: async (request) => {
        if (request.url === `${ISSUER}/cdn-cgi/access/certs`) { provider.certsFetched += 1; return new Response(provider.jwks(), { headers: { "content-type": "application/json" } }); }
        if (request.url !== "https://provider.test/run") return new Response("nowhere", { status: 599 });
        const call = await request.json();
        provider.calls.push(call);
        const reply = await provider.reply(call, provider.calls.length);
        return new Response(JSON.stringify(reply));
      },
    }));
    await control({ "x-clock": String(offset), "x-worker": "{}" });
  }
  const control = (headers) => mf.dispatchFetch("https://review-control.test/", { headers }).then((r) => r.text());

  const token = (email, { key = keys.privateKey, iss = ISSUER, aud = AUD, type = "app", lasts = 6 * HOUR, claims = {}, header = {}, sub, iatBack = 1 } = {}) => {
    const at = Math.floor(now() / 1000);
    const jwt = new SignJWT({ ...(email === undefined ? {} : { email }), ...(type === null ? {} : { type }), ...claims }).setProtectedHeader({ alg: "RS256", kid: "review", ...header });
    if (iss !== null) jwt.setIssuer(iss);
    if (aud !== null) jwt.setAudience(aud);
    if (sub !== null) jwt.setSubject(sub ?? `sub-${email}`);
    if (iatBack !== null) jwt.setIssuedAt(at - iatBack);
    if (lasts !== null) jwt.setExpirationTime(at + Math.floor(lasts / 1000));
    return jwt.sign(key);
  };
  const request = async (path, { as, jwt, method = "GET", body, headers = {}, base = HOST } = {}) => {
    const t = jwt ?? (as === undefined ? undefined : await token(as));
    const res = await mf.dispatchFetch(`${base}${path}`, {
      method,
      headers: { ...(t === undefined ? {} : { "cf-access-jwt-assertion": t }), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, json, text, headers: Object.fromEntries(res.headers) };
  };
  await boot(vars, metadata);
  const self = {
    provider, dir, now, stamp, until, token, request, control,
    propose: (as = P1, body = BODY, o = {}) => request("/api/propose", { as, method: "POST", body, ...o }),
    models: (as = P1, o = {}) => request("/api/models", { as, ...o }),
    act: (name, body = {}, o = {}) => request(`/api/pilot/${name}`, { as: OP, method: "POST", body, headers: { "x-composer-pilot": "operator" }, ...o }),
    open: (email = P1, over = {}) => self.act("open", { email, code: { [P1]: "P1", [P2]: "P2", [P3]: "P3", [OP]: "A1" }[email] ?? "Z9", purpose: "pilot", minutes: 90, ...over }),
    status: async () => (await self.act("status")).json,
    async advance(ms) { offset += ms; await control({ "x-clock": String(offset) }); },
    /** The Worker alone answers with this env from now on; the ledger keeps the runtime's bindings. {} to undo. */
    workerOnly: (env) => control({ "x-worker": JSON.stringify(env) }),
    get version() { return current; },
    /** A deployment: new configuration over the same stored state, uploaded now unless `meta` says otherwise. */
    async deploy(nextVars = vars, meta) { await mf.dispose(); await boot(nextVars, meta); },
    /** A rollback: an earlier version exactly as it was, with the upload time it had. */
    async rollback(to) { await mf.dispose(); await boot(to.vars, to.vars.CF_VERSION_METADATA ?? null); },
    logRows: (calls = provider.calls, over = () => ({})) => calls.map((c, i) => ({ id: `row-${c.options.gateway.metadata.call}`, at: stamp(), model: HAIKU, status: 200, cost: (1000 * 1 + 500 * 5) / 1e6, call: c.options.gateway.metadata.call, ...over(c, i) })),
    async stop() { await mf.dispose(); rmSync(dir, { recursive: true, force: true }); },
  };
  return self;
}

/** A tiny recorder: every check prints one line; the process exits 1 if any failed. */
export function recorder(title) {
  let failed = 0, passed = 0;
  console.log(`# ${title}`);
  const check = (name, ok, detail = "") => {
    if (ok) passed += 1; else failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail === "" ? "" : `  [${typeof detail === "string" ? detail : JSON.stringify(detail)}]`}`);
    return ok;
  };
  const section = (s) => console.log(`\n## ${s}`);
  const note = (s) => console.log(`     ${s}`);
  const done = () => { console.log(`\n${passed} checks passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; };
  return { check, section, note, done };
}
