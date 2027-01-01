/**
 * Review harness (independent acceptance review of H4, PR #209), written for this review. Two instances of the shipped
 * pilot Worker ("a" and "b") and one ledger, in workerd (miniflare), with the ledger's storage on disk; Access-shaped
 * tokens signed by keys made here; a synthetic provider in this process. Faults come from outside the shipped code:
 * an instance's calls to the ledger (wrap.mjs), and SQLite triggers put into the ledger's own database (`sql`).
 * `a` and `b` name the checkout each instance's code is bundled from, so one of them can be the version before the count.
 * Nothing leaves this machine, and no model is called.
 */
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

const SCRATCH = process.env.REVIEW_SCRATCH ?? "/tmp/claude-0/s/425751300576/scratchpad";
export const CAND = join(SCRATCH, "cand/apps/composer/review-probes/wrap.mjs");
export const BASE = join(SCRATCH, "base/apps/composer/review-probes/wrap.mjs");
export const HOST = "https://pilot.aesthetic-function.com";
export const ISSUER = "https://review-team.cloudflareaccess.com";
export const AUD = "c".repeat(64);
export const OP = "owner@review.test";
export const P1 = "p1@review.test";
export const P2 = "p2@review.test";
export const P3 = "p3@review.test";
export const HAIKU = "anthropic/claude-haiku-4.5";
export const MIN = 60_000;
export const HOUR = 60 * MIN;
/** A pilot request's own time in the candidate: two calls of 45 s and 30 s of grace. */
export const ITS_TIME = 120_000;

const keys = await generateKeyPair("RS256", { extractable: true });
const JWKS = JSON.stringify({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: "review", alg: "RS256", use: "sig" }] });

const bundles = new Map();
/** `mutate`: [[find, replace], ...] applied to the SHIPPED code in the bundle, each exactly once. Only for this review's own negative controls. */
async function bundle(entry, mutate = []) {
  const key = entry + JSON.stringify(mutate);
  if (!bundles.has(key)) {
    if (!existsSync(entry)) throw new Error(`no such entry: ${entry}`);
    const out = await build({ entryPoints: [entry], bundle: true, format: "esm", target: "es2022", platform: "neutral", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], external: ["node:*", "cloudflare:*"], logLevel: "silent", write: false });
    let text = out.outputFiles[0].text;
    for (const [find, replace] of mutate) {
      if (text.split(find).length !== 2) throw new Error(`a mutation must match exactly once (${text.split(find).length - 1}): ${find}`);
      text = text.replace(find, () => replace);
    }
    bundles.set(key, text);
  }
  return bundles.get(key);
}
const ENV_MUTATE = JSON.parse(process.env.REVIEW_MUTATE ?? "[]");

export const good = (over = {}) => ({ model: "claude-haiku-4-5-20251001", stop_reason: "end_turn", content: [{ type: "text", text: '{"root":{"component":"Text","id":"t"}}' }], usage: { input_tokens: 1000, output_tokens: 500 }, ...over });
export const PROSE = { result: good({ content: [{ type: "text", text: "Here you are:" }] }) };
export const BODY = { system: "s", messages: [{ role: "user", content: "a form" }], jsonSchema: { type: "object" } };
/** What `good()` costs in dollars, the 5% included. */
export const GOOD_USD = (1000 * 1050 + 500 * 5250) / 1e9;

export async function pilot({ a = CAND, b = CAND, vars = {}, mutate = ENV_MUTATE } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "review-h4-"));
  let offset = 0;
  const now = () => Date.now() + offset;
  const stamp = (ms = now()) => new Date(ms).toISOString();
  const until = (ms) => stamp(now() + ms).replace(/\.\d{3}Z$/, "Z");
  const provider = { calls: [], reply: async () => ({ result: good() }) };
  let mf;
  let current;
  let code = { a, b, mutate };

  async function boot(nextVars = {}, meta) {
    const bindings = {
      HOSTED_AI: "on", HOSTED_AI_UNTIL: until(2 * HOUR), HOSTED_MODEL: HAIKU, HOSTED_GATEWAY: "composer-pilot-a",
      ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD, PILOT_OPERATOR: OP,
      CF_VERSION_METADATA: meta ?? { id: crypto.randomUUID(), tag: "", timestamp: stamp() },
      ...nextVars,
    };
    for (const k of Object.keys(bindings)) if (bindings[k] === undefined || bindings[k] === null) delete bindings[k];
    current = { vars: { ...bindings }, code: { ...code } };
    const outboundService = async (request) => {
      if (request.url === `${ISSUER}/cdn-cgi/access/certs`) return new Response(JWKS, { headers: { "content-type": "application/json" } });
      if (request.url !== "https://provider.test/run") return new Response("nowhere", { status: 599 });
      const call = await request.json();
      provider.calls.push(call);
      const reply = await provider.reply(call, provider.calls.length);
      return new Response(JSON.stringify(reply));
    };
    const common = { compatibilityDate: "2026-08-08", compatibilityFlags: ["nodejs_compat"], bindings, outboundService };
    mf = new Miniflare(convertV4MiniflareOptions({
      resourcePersistencePath: dir,
      unsafeInspectDurableObjects: true,
      workers: [
        { name: "a", modules: [{ type: "ESModule", path: "pilot.mjs", contents: await bundle(code.a, code.a === BASE ? [] : code.mutate) }], durableObjects: { LEDGER: { className: "PilotLedger", useSQLite: true } }, ...common },
        // `code.varsB`: instance b alone runs with these settings, to stand for an instance of another version during a deployment.
        { name: "b", modules: [{ type: "ESModule", path: "pilot.mjs", contents: await bundle(code.b, code.b === BASE ? [] : code.mutate) }], durableObjects: { LEDGER: { className: "PilotLedger", scriptName: "a" } }, ...common, bindings: { ...bindings, ...(code.varsB ?? {}) } },
      ],
    }));
    for (const via of ["a", "b"]) await control(via, { "x-clock": String(offset), "x-faults": "{}" });
  }
  const fetchVia = async (via, url, init) => (await mf.getWorker(via)).fetch(url, init);
  const control = async (via, headers) => JSON.parse(await (await fetchVia(via, "https://review-control.test/", { headers })).text());

  const token = (email) => {
    const at = Math.floor(now() / 1000);
    return new SignJWT({ email, type: "app" }).setProtectedHeader({ alg: "RS256", kid: "review" }).setIssuer(ISSUER).setAudience(AUD).setSubject(`sub-${email}`).setIssuedAt(at - 1).setExpirationTime(at + 6 * 3600).sign(keys.privateKey);
  };
  const request = async (path, { as, via = "a", method = "GET", body, headers = {} } = {}) => {
    const t = as === undefined ? undefined : await token(as);
    let res;
    try {
      res = await fetchVia(via, `${HOST}${path}`, {
        method,
        headers: { ...(t === undefined ? {} : { "cf-access-jwt-assertion": t }), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
        ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
      });
    } catch (error) {
      // The Worker threw and answered nothing. On Cloudflare that is an error page (a 500); here the runtime hands the exception over.
      return { status: 500, json: undefined, text: "", threw: String(error?.message ?? error) };
    }
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = undefined; }
    return { status: res.status, json, text };
  };
  await boot(vars);
  const codes = { [P1]: "P1", [P2]: "P2", [P3]: "P3", [OP]: "A1" };
  const self = {
    provider, dir, now, stamp, until, request,
    propose: (as = P1, via = "a", body = BODY, o = {}) => request("/api/propose", { as, via, method: "POST", body, ...o }),
    models: (as = P1, via = "a") => request("/api/models", { as, via }),
    act: (name, body = {}, o = {}) => request(`/api/pilot/${name}`, { as: OP, method: "POST", body, headers: { "x-composer-pilot": "operator" }, ...o }),
    open: (email = P1, over = {}) => self.act("open", { email, code: codes[email] ?? "Z9", purpose: "pilot", minutes: 90, ...over }),
    status: async (via = "a") => (await self.act("status", {}, { via })).json,
    /** What `status` says of a person's latest session (or the nth): [requests, refused, stopRule, uncounted]. */
    async count(person = "P1", nth = -1) {
      const s = (await self.status()).sessions.filter((x) => x.code === person).at(nth);
      return s === undefined ? undefined : [s.requests, s.refused, s.stopRule, s.uncounted];
    },
    /** paused, and the findings, as `status` gives them. */
    async state() {
      const { paused, findings } = await self.status();
      return { paused, findings };
    },
    reconcile: async (...accept) => (await self.act("reconcile", { entries: self.logRows(), accept })),
    async advance(ms) { offset += ms; for (const via of ["a", "b"]) await control(via, { "x-clock": String(offset) }); },
    /** This instance's calls to the ledger fail so from now on; {} to undo. */
    faults: (via, f) => control(via, { "x-faults": JSON.stringify(f) }),
    /** The ledger methods this instance has called since it was last asked. */
    seen: async (via) => (await control(via, { "x-forget": "1" })).seen,
    /** SQL inside the ledger's own database, from outside the shipped code. */
    sql: async (query, ...values) => (await mf.unsafeGetDurableObjectStorage("a", "PilotLedger", { name: "pilot-a" })).exec(query, ...values),
    /** Ends the ledger's instance in memory; the next call starts it again from what is stored. */
    evict: () => mf.unsafeEvictDurableObject("a", "PilotLedger", { name: "pilot-a" }),
    /** A table of the ledger, whole. */
    table: (name) => self.sql(`SELECT * FROM "${name}"`),
    get version() { return current; },
    /** A deployment: configuration and code over the same stored state, uploaded now. Every instance and the ledger start afresh. */
    async deploy(nextVars = vars, nextCode = {}) { await mf.dispose(); code = { ...code, ...nextCode }; await boot(nextVars); },
    /** A rollback: an earlier version exactly as it was, code, settings and upload time. */
    async rollback(to) { await mf.dispose(); code = { ...to.code }; await boot(to.vars, to.vars.CF_VERSION_METADATA); },
    logRows: (calls = provider.calls, over = () => ({})) => calls.map((c, i) => ({ id: `row-${c.options.gateway.metadata.call}`, at: stamp(), model: HAIKU, status: 200, cost: (1000 * 1 + 500 * 5) / 1e6, call: c.options.gateway.metadata.call, ...over(c, i) })),
    async stop() { await mf.dispose(); rmSync(dir, { recursive: true, force: true }); },
  };
  return self;
}

/** The provider's next answers wait until the returned function is called. */
export function gate(p, reply = () => ({ result: good() })) {
  let release;
  const open = new Promise((r) => (release = r));
  p.provider.reply = async (...given) => (await open, reply(...given));
  return release;
}
export const all = (n, send) => Promise.all(Array.from({ length: n }, (_, i) => send(i)));
export const until = async (what, ms = 15_000) => {
  const end = Date.now() + ms;
  for (;;) {
    if (await what()) return true;
    if (Date.now() > end) return false;
    await new Promise((r) => setTimeout(r, 25));
  }
};

/** Every check prints one line; the process exits 1 if any failed. */
export function recorder(title) {
  let failed = 0, passed = 0;
  console.log(`# ${title}`);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const check = (name, ok, detail = "") => {
    if (ok) passed += 1; else failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail === "" ? "" : `  [${typeof detail === "string" ? detail : JSON.stringify(detail)}]`}`);
    return ok;
  };
  /** Passes when `got` equals `want`; prints what was got either way. */
  const is = (name, got, want) => check(name, same(got, want), same(got, want) ? got : { got, want });
  const section = (s) => console.log(`\n## ${s}`);
  const note = (s) => console.log(`     ${s}`);
  const done = () => { console.log(`\n${passed} checks passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; };
  return { check, is, section, note, done };
}
