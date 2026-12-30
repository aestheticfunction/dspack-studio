/**
 * The pilot Worker in the local Worker runtime (workerd, through miniflare): the shipped modules, a real Durable Object
 * with its state on disk, and tokens signed by a key the test made and published at the team's own key address, so they
 * are verified by the code a deployment would run. `restart` is a deployment: other configuration, or other code, over
 * the same state, as a version uploaded then. `rollback` is an earlier version's again, with the upload time it had.
 * Nothing leaves this machine.
 */
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

const HERE = dirname(fileURLToPath(import.meta.url));
export const HOST = "https://pilot.aesthetic-function.com";
export const ISSUER = "https://synthetic-team.cloudflareaccess.com";
export const AUD = "a".repeat(64);
export const OPERATOR = "operator@example.test";
export const ONE = "one@example.test";
export const TWO = "two@example.test";
export const HAIKU = "anthropic/claude-haiku-4.5";
export const HOUR = 3_600_000;

/** A control's change to the shipped code, from controls.mjs; every edit must match exactly once. */
const CONTROL = JSON.parse(process.env.PILOT_CONTROL ?? "[]");

const OPTIONS = { bundle: true, format: "esm", target: "es2022", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], logLevel: "silent", write: false };
async function bundle(entry, edits, extra) {
  const all = [...CONTROL, ...edits];
  const used = new Set();
  const plugin = {
    name: "edits",
    setup: (b) =>
      b.onLoad({ filter: /worker[\\/].*\.mjs$/ }, ({ path }) => {
        let contents = readFileSync(path, "utf8");
        for (const edit of all.filter(([file]) => file === basename(path))) {
          if (contents.split(edit[1]).length !== 2) throw new Error(`an edit must match once: ${edit[0]}: ${edit[1]}`);
          contents = contents.replace(edit[1], () => edit[2]);
          used.add(edit);
        }
        return { contents, loader: "js" };
      }),
  };
  const out = await build({ ...OPTIONS, ...extra, entryPoints: [join(HERE, entry)], plugins: [plugin] });
  // What a mutated bundle leaves out was not tested: only the pure loader below may skip a control's file.
  if (extra.platform !== "node" && entry === "entry.mjs" && all.some((e) => !used.has(e))) throw new Error("an edit named a file the Worker does not contain");
  return out.outputFiles[0].text;
}

/** The pure modules, with the control's edits, for the tests that need no runtime. */
export async function pure(edits = []) {
  const code = await bundle("pure.mjs", edits, { platform: "node" });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const keys = await generateKeyPair("RS256", { extractable: true });
export const otherKeys = await generateKeyPair("RS256", { extractable: true });
const JWKS = JSON.stringify({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: "k", alg: "RS256", use: "sig" }] });

/** A provider's answer, in the shape the binding returns for this model. */
export const answer = (over = {}) => ({ model: "claude-haiku-4-5-20251001", stop_reason: "end_turn", content: [{ type: "text", text: '{"root":{"component":"Text","id":"t"}}' }], usage: { input_tokens: 1000, output_tokens: 500 }, ...over });
/** What that answer costs, in dollars, the 5% on credits included. */
export const ANSWER_USD = (1000 * 1 + 500 * 5) * 1.05 / 1e6;
export const REQUEST = { system: "s", messages: [{ role: "user", content: "a form" }], jsonSchema: { type: "object" } };

/** `versionMetadata` "runtime": the runtime's own version-metadata binding, in place of the one the tests can set. */
export async function pilot({ vars = {}, edits = [], entry = process.env.PILOT_ENTRY ?? "entry.mjs", versionMetadata } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "pilot-"));
  const calls = [];
  const logs = [];
  const provider = { calls, reply: () => ({ result: answer() }), keys: () => JWKS };
  let offset = 0;
  let mf;
  /** The version now running: what it was given, and the metadata Cloudflare would give it. */
  let version;

  const boot = async (nextVars, nextEdits) => {
    const contents = await bundle(entry, nextEdits, { platform: "neutral", external: ["node:*", "cloudflare:*"] });
    const metadata = { id: crypto.randomUUID(), tag: "", timestamp: new Date(now()).toISOString() };
    const bindings = {
      HOSTED_AI: "on",
      HOSTED_AI_UNTIL: until(2 * HOUR),
      HOSTED_MODEL: HAIKU,
      HOSTED_GATEWAY: "composer-pilot-a",
      ACCESS_ISSUER: ISSUER,
      ACCESS_AUD: AUD,
      PILOT_OPERATOR: OPERATOR,
      ...(versionMetadata === "runtime" ? {} : { CF_VERSION_METADATA: metadata }),
      ...nextVars,
    };
    for (const name of Object.keys(bindings)) if (bindings[name] === undefined) delete bindings[name];
    version = { vars: bindings, edits: nextEdits };
    mf = new Miniflare(
      convertV4MiniflareOptions({
        modules: [{ type: "ESModule", path: "pilot.mjs", contents }],
        compatibilityDate: "2026-08-08",
        compatibilityFlags: ["nodejs_compat"],
        durableObjects: { LEDGER: { className: "PilotLedger", useSQLite: true } },
        resourcePersistencePath: dir,
        handleStructuredLogs: (line) => logs.push(line),
        bindings,
        ...(versionMetadata === "runtime" ? { versionMetadata: "CF_VERSION_METADATA" } : {}),
        outboundService: async (request) => {
          if (request.url === `${ISSUER}/cdn-cgi/access/certs`) return new Response(provider.keys(), { headers: { "content-type": "application/json" } });
          if (request.url !== "https://provider.test/run") return new Response("no such place", { status: 599 });
          const call = await request.json();
          calls.push(call);
          const reply = await provider.reply(call, calls.length);
          return new Response(JSON.stringify(reply));
        },
      }),
    );
    if (offset) await mf.dispatchFetch(HOST, { headers: { "x-test-clock": String(offset) } });
  };
  const now = () => Date.now() + offset;
  const until = (ms) => new Date(now() + ms).toISOString().replace(/\.\d{3}Z$/, "Z");

  const token = (email, { key = keys.privateKey, iss = ISSUER, aud = AUD, type = "app", lasts = 6 * HOUR, claims = {} } = {}) => {
    const at = Math.floor(now() / 1000);
    return new SignJWT({ email, type, ...claims }).setProtectedHeader({ alg: "RS256", kid: "k" }).setIssuer(iss).setAudience(aud).setSubject(email ?? "x").setIssuedAt(at - 1).setExpirationTime(at + Math.floor(lasts / 1000)).sign(key);
  };
  const request = async (path, { as, token: given, method = "GET", body, headers = {}, base = HOST } = {}) => {
    const jwt = given ?? (as === undefined ? undefined : await token(as));
    const res = await mf.dispatchFetch(`${base}${path}`, {
      method,
      headers: { ...(jwt === undefined ? {} : { "cf-access-jwt-assertion": jwt }), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    return { status: res.status, json, text };
  };

  await boot(vars, edits);
  const self = {
    provider, logs, dir, token, request, until, now,
    propose: (as = ONE, body = REQUEST, options = {}) => request("/api/propose", { as, method: "POST", body, ...options }),
    models: (as = ONE) => request("/api/models", { as }),
    act: (name, body = {}, options = {}) => request(`/api/pilot/${name}`, { as: OPERATOR, method: "POST", body, headers: { "x-composer-pilot": "operator" }, ...options }),
    open: (email = ONE, over = {}) => self.act("open", { email, code: { [ONE]: "P1", [TWO]: "P2", [OPERATOR]: "A1" }[email], purpose: "pilot", minutes: 90, ...over }),
    status: async () => (await self.act("status")).json,
    async advance(ms) {
      offset += ms;
      await mf.dispatchFetch(HOST, { headers: { "x-test-clock": String(offset) } });
    },
    /** The version now running, to roll back to later; and when it was uploaded. */
    get version() {
      return version;
    },
    get uploaded() {
      return version.vars.CF_VERSION_METADATA.timestamp;
    },
    /** A rollback: an earlier version exactly as it was, its settings, its end time and its upload time included. */
    rollback: (to) => self.restart(to.vars, to.edits),
    /** A deployment: this configuration and code from now on, uploaded now, the ledger as it was. */
    async restart(nextVars = vars, nextEdits = edits) {
      await mf.dispose();
      await boot(nextVars, nextEdits);
    },
    /** Rows of the gateway's log for these calls, as the operator's script sends them. */
    log: (which = calls, over = () => ({})) => which.map((call, i) => ({ id: `log-${call.options.gateway.metadata.call}`, at: new Date(now()).toISOString(), model: "anthropic/claude-haiku-4.5", status: 200, cost: (1000 * 1 + 500 * 5) / 1e6, call: call.options.gateway.metadata.call, ...over(call, i) })),
    /** Every byte the runtime stored. */
    stored() {
      const files = [];
      const walk = (at) => readdirSync(at).forEach((f) => (statSync(join(at, f)).isDirectory() ? walk(join(at, f)) : files.push(readFileSync(join(at, f)))));
      walk(dir);
      return Buffer.concat(files).toString("latin1");
    },
    async stop() {
      await mf.dispose();
      rmSync(dir, { recursive: true, force: true });
    },
  };
  return self;
}
