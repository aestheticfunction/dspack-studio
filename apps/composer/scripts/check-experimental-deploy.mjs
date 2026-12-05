/**
 * Guards for the experimental deploy to the composer Worker, under the owner's
 * single-host amendment (docs/blocks/BETA-DEPLOY-PLAN.md; docs/deployment.md,
 * "The invite-only beta"). The deploy-composer-experimental workflow runs it,
 * and so can anyone, from the repository root, once `pnpm install` has run:
 *
 *   node apps/composer/scripts/check-experimental-deploy.mjs
 *     The configs and the artifact. wrangler.jsonc, which Workers Builds
 *     deploys on every merge, and wrangler.composer-experimental.jsonc, which
 *     only the dispatched workflow deploys, are the one composer Worker on its
 *     one hostname. They differ only in the artifact they serve:
 *     apps/composer/out, the default, and apps/composer/out-experimental.
 *     Neither has a workers.dev or Preview URL; both keep the dashboard's vars
 *     and declare exactly one, HOSTED_AI "off", so no deploy can inherit "on"
 *     from an earlier upload (docs/incidents/2026-11-26-hosted-ai-inherited.md). The built artifact is an experimental build that
 *     carries the beta switch.
 *
 *   node apps/composer/scripts/check-experimental-deploy.mjs --access=before|after
 *     Anonymous GET requests to the hostname, for its page, its API and its
 *     static assets, and an anonymous POST to /api/propose, must all be sent
 *     to the Cloudflare Access login, so that none reaches the Worker. The
 *     hostname always exists, so any failure refuses, before a deploy as
 *     after; after a deploy a failing check is retried 50 times, 6 seconds
 *     apart.
 *
 *   node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
 *     The local-only artifact (D1.1b, PD4): apps/composer/out-local, built by
 *     `pnpm --filter composer build:local` for the local demonstration runner
 *     and served by nothing else, must carry every runner marker, so the
 *     markers are known to survive minification; and the experimental artifact
 *     must carry none of them. No config names out-local.
 *
 *   wrangler deployments status --json ... | node apps/composer/scripts/check-experimental-deploy.mjs --active-version
 *     Prints the one version the latest deployment serves at 100%, the
 *     rollback anchor before a deploy, and refuses anything else.
 *
 * The --access and --active-version modes load nothing from node_modules.
 *
 * Exits 1 on any problem, after printing every one.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The wrangler the experimental workflow runs, pinned. */
export const WRANGLER = "wrangler@4.146.0";

/** The one Worker and hostname both configs deploy: the existing composer. */
const WORKER = { name: "dspack-studio-composer", hostname: "composer.aesthetic-function.com" };
const PRODUCTION = { file: "wrangler.jsonc", directory: "./apps/composer/out" };
const EXPERIMENTAL = { file: "wrangler.composer-experimental.jsonc", directory: "./apps/composer/out-experimental" };
/** Everything either config may declare. Anything else (env, other bindings, triggers) is refused. */
const KEYS = ["name", "compatibility_date", "compatibility_flags", "main", "observability", "routes", "workers_dev", "preview_urls", "keep_vars", "vars", "assets", "ai", "ratelimits"];
/** The one var a deploy config declares: hosted generation off, so every ordinary deploy sets it explicitly. */
export const SAFE_VARS = Object.freeze({ HOSTED_AI: "off" });
/** What the experimental artifact must carry: the sidecar envelope key (the e2e positive control) and the switch. */
const ARTIFACT_MARKERS = [
  ["blocksSidecar", "this is not an experimental build"],
  ["reference-not-in-beta", "this build has no beta switch"],
];

/**
 * The connected workspace's client (D1.1b, AC2): strings only the local-only artifact carries, each surviving
 * minification. The deployable experimental artifact, like the default one (check-default-artifact.mjs), carries
 * none of them; the local-only artifact carries all of them, the positive control that makes their absence mean
 * something.
 */
export const RUNNER_MARKERS = Object.freeze(["/runner/v1/", "X-Composer-Runner", "X-Runner-Instance", "Local test authority (synthetic)"]);

/** JSON with every object's keys sorted, so the order a config writes them in never matters. */
const canonical = (value) =>
  JSON.stringify(value, (_key, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));
const same = (a, b) => canonical(a) === canonical(b);

/**
 * Every object in a parsed config is plain. The parser turns a "__proto__" key,
 * escaped or not, into the object's prototype, which Object.keys never shows
 * and wrangler still reads.
 */
function assertPlain(value, at) {
  if (Array.isArray(value)) value.forEach((item, i) => assertPlain(item, `${at}[${i}]`));
  else if (value !== null && typeof value === "object") {
    if (Object.getPrototypeOf(value) !== Object.prototype) throw new Error(`${at}: a "__proto__" key is refused`);
    for (const [key, item] of Object.entries(value)) assertPlain(item, `${at}.${key}`);
  }
}

/** A wrangler JSONC config, comments and trailing commas allowed. */
export function readConfig(path) {
  // Loaded only here, so the --access and --active-version modes run no code from node_modules.
  const ts = createRequire(import.meta.url)("typescript");
  const { config, error } = ts.parseConfigFileTextToJson(path, readFileSync(path, "utf8"));
  if (error || config === undefined) {
    throw new Error(`${path}: ${error ? ts.flattenDiagnosticMessageText(error.messageText, "\n") : "no config"}`);
  }
  assertPlain(config, path);
  return config;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The one version the latest deployment serves at 100%, from
 * `wrangler deployments status --json`. Anything else, a gradual split
 * included, names no single rollback anchor.
 */
export function activeVersion(deployment) {
  const versions = deployment !== null && typeof deployment === "object" && !Array.isArray(deployment) ? deployment.versions : undefined;
  if (!Array.isArray(versions) || versions.length !== 1) throw new Error("the latest deployment does not serve exactly one version");
  const [{ version_id: id, percentage } = {}] = versions;
  if (percentage !== 100 || typeof id !== "string" || !UUID.test(id)) throw new Error("the latest deployment does not serve one version at 100%");
  return id;
}

/** Every way the two configs depart from the one composer Worker, each serving its own artifact. */
export function checkConfigs({ production, experimental }) {
  const problems = [];
  for (const [{ file }, config] of [[PRODUCTION, production], [EXPERIMENTAL, experimental]]) {
    const say = (message) => problems.push(`${file}: ${message}`);
    for (const key of Object.keys(config)) if (!KEYS.includes(key)) say(`declares ${key}, which neither config may (vars belong in the dashboard, kept by keep_vars)`);
    if (config.name !== WORKER.name) say(`name must be ${WORKER.name}: the beta is the composer Worker, never another`);
    if (!same(config.routes, [{ pattern: WORKER.hostname, custom_domain: true, previews_enabled: false }])) {
      say(`its one route must be the custom domain ${WORKER.hostname}, which Cloudflare Access protects, with previews_enabled false, so every deploy turns its custom-domain Preview URLs off`);
    }
    if (config.workers_dev !== false) say("workers_dev must be false: a workers.dev URL would bypass Cloudflare Access");
    if (config.preview_urls !== false) say("preview_urls must be false: a Preview URL would bypass Cloudflare Access");
    if (config.keep_vars !== true) say("keep_vars must be true, so a deploy keeps BLOCKS_BETA and BETA_OPERATOR_LOG as set in the dashboard");
    if (!same(config.vars, SAFE_VARS)) {
      say('vars must be exactly { "HOSTED_AI": "off" }: every deploy then sets hosted generation off explicitly instead of inheriting whatever the latest upload carried (docs/incidents/2026-11-26-hosted-ai-inherited.md); other switches stay in the dashboard');
    }
    const assets = config.assets ?? {};
    if (assets.binding !== "ASSETS" || assets.not_found_handling !== "404-page") say('assets must bind ASSETS with not_found_handling "404-page"');
    if (!same(assets.run_worker_first, ["/api/*"])) say('assets.run_worker_first must be ["/api/*"], so the Worker answers only the API');
  }
  if (production.assets?.directory !== PRODUCTION.directory) {
    problems.push(`${PRODUCTION.file}: assets.directory must stay ${PRODUCTION.directory}, the default artifact: Workers Builds deploys this config on every merge`);
  }
  if (experimental.assets?.directory !== EXPERIMENTAL.directory) problems.push(`${EXPERIMENTAL.file}: assets.directory must be ${EXPERIMENTAL.directory}, the experimental artifact`);
  // Apart from the artifact, the two are the same Worker: the same code, runtime, bindings and limits.
  const artifactless = (key, value) => (key === "assets" && value && typeof value === "object" ? { ...value, directory: undefined } : value);
  for (const key of new Set([...Object.keys(production), ...Object.keys(experimental)])) {
    if (!same(artifactless(key, production[key]), artifactless(key, experimental[key]))) {
      problems.push(`${EXPERIMENTAL.file}: ${key} must equal ${PRODUCTION.file}'s: the two configs are the one composer Worker and differ only in assets.directory`);
    }
  }
  return problems;
}

function chunkFiles(dir) {
  const files = [];
  const walk = (at) => {
    for (const entry of readdirSync(at)) {
      const path = join(at, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (entry.endsWith(".js")) files.push(path);
    }
  };
  const chunks = join(dir, "_next", "static", "chunks");
  if (existsSync(chunks)) walk(chunks);
  return files;
}

/** Every text file an artifact serves: its pages, its chunks and whatever else it ships as text. */
function textFiles(dir) {
  const files = [];
  const walk = (at) => {
    for (const entry of readdirSync(at)) {
      const path = join(at, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|mjs|html|txt|json|css|map)$/.test(entry)) files.push(path);
    }
  };
  if (existsSync(dir)) walk(dir);
  return files;
}

/** The built artifact is an experimental build that carries the beta switch, and no connected client (D1.1b). */
export function checkArtifact(dir) {
  if (!existsSync(dir)) return [`${dir} is missing: run pnpm --filter composer build:experimental first`];
  const problems = [];
  if (!existsSync(join(dir, "index.html"))) problems.push(`${dir}/index.html is missing`);
  const bodies = chunkFiles(dir).map((file) => readFileSync(file, "utf8"));
  for (const [marker, why] of ARTIFACT_MARKERS) {
    if (!bodies.some((body) => body.includes(marker))) problems.push(`no chunk under ${dir}/_next/static/chunks carries ${marker}: ${why}`);
  }
  for (const file of textFiles(dir)) {
    const body = readFileSync(file, "utf8");
    for (const marker of RUNNER_MARKERS) {
      if (body.includes(marker)) problems.push(`${file.slice(dir.length + 1)} carries ${marker}: the local-only connected client, which no deploy may serve (D1.1b)`);
    }
  }
  return problems;
}

/** The local-only artifact carries the connected client: every runner marker, in its chunks (the positive control). */
export function checkLocalArtifact(dir) {
  if (!existsSync(dir)) return [`${dir} is missing: run pnpm --filter composer build:local first`];
  const problems = [];
  if (!existsSync(join(dir, "index.html"))) problems.push(`${dir}/index.html is missing`);
  const bodies = chunkFiles(dir).map((file) => readFileSync(file, "utf8"));
  for (const marker of RUNNER_MARKERS) {
    if (!bodies.some((body) => body.includes(marker))) problems.push(`no chunk under ${dir}/_next/static/chunks carries ${marker}: the marker did not survive the build, so its absence elsewhere proves nothing`);
  }
  return problems;
}

const REDIRECTS = [301, 302, 303, 307, 308];
const PROBE_TIMEOUT_MS = 15_000;
const describe = (error) => String(error?.cause?.code ?? error?.cause?.message ?? (error?.name === "TimeoutError" ? "TimeoutError" : error?.message) ?? error);

/**
 * Sent to the Cloudflare Access login: a redirect to the Access team domain's
 * login path, or to the Access path on the hostname itself. A bare 401 or 403
 * proves nothing: a WAF rule or a bot challenge can stop this runner while
 * other visitors get through.
 */
function accessVerdict(url, method, res) {
  if (REDIRECTS.includes(res.status)) {
    let to;
    try {
      to = new URL(res.headers.get("location") ?? "", url);
    } catch {
      return `${url} redirects to an unreadable location`;
    }
    const own = new URL(url);
    const accessPath = to.protocol === "https:" && to.pathname.startsWith("/cdn-cgi/access/");
    const accessHost = to.hostname.endsWith(".cloudflareaccess.com") || to.hostname === own.hostname;
    return accessPath && accessHost ? null : `${url} redirects to ${to.origin}${to.pathname}, not to the Cloudflare Access login`;
  }
  const mitigated = res.headers.get("cf-mitigated");
  return `${url} answered ${res.status}${mitigated ? ` (cf-mitigated: ${mitigated})` : ""} to an anonymous ${method}, not the Cloudflare Access login`;
}

/**
 * What each check requests: the page, the API and a path under the static
 * assets, then the generation endpoint itself. The POST's body is empty, so a
 * Worker that answered it would refuse it before any model call.
 */
const PROBES = [
  { path: "/", method: "GET" },
  { path: "/api/models", method: "GET" },
  { path: "/_next/static/access-probe", method: "GET" },
  { path: "/api/propose", method: "POST" },
];

/**
 * Anonymous requests for the page, the API, the static assets and a POST to
 * /api/propose must all be sent to the Cloudflare Access login. The hostname
 * always exists, so `phase` "before" (the deploy) refuses any failure at once;
 * "after" retries a failure to reach the page 50 times, 6 seconds apart (about
 * five minutes, longer when a probe hangs to its timeout), then fails. Every
 * probe has a timeout.
 */
export async function checkAccess(baseUrl, { phase, fetchImpl = fetch, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), attempts = 50, delayMs = 6000 } = {}) {
  if (phase !== "before" && phase !== "after") throw new Error('phase must be "before" or "after"');
  const base = baseUrl.replace(/\/+$/, "");
  const probe = ({ path, method }) =>
    fetchImpl(`${base}${path}`, {
      method,
      redirect: "manual",
      credentials: "omit",
      headers: method === "POST" ? { accept: "text/html", "content-type": "application/json" } : { accept: "text/html" },
      ...(method === "POST" ? { body: "{}" } : {}),
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
  let page;
  let failure;
  for (let i = 0; i < (phase === "after" ? attempts : 1); i++) {
    if (i > 0) await wait(delayMs);
    try {
      page = await probe(PROBES[0]);
      break;
    } catch (error) {
      failure = error;
    }
  }
  if (!page) return [`${base} could not be reached ${phase} the deploy (${describe(failure)})`];
  const problems = [];
  const pageVerdict = accessVerdict(`${base}${PROBES[0].path}`, PROBES[0].method, page);
  if (pageVerdict) problems.push(pageVerdict);
  for (const request of PROBES.slice(1)) {
    try {
      const verdict = accessVerdict(`${base}${request.path}`, request.method, await probe(request));
      if (verdict) problems.push(verdict);
    } catch (error) {
      problems.push(`${base}${request.path} could not be reached (${describe(error)})`);
    }
  }
  return problems;
}

async function main(argv) {
  const repo = fileURLToPath(new URL("../../../", import.meta.url));
  if (argv.includes("--active-version")) {
    console.log(activeVersion(JSON.parse(readFileSync(0, "utf8"))));
    return;
  }
  const access = argv.find((a) => a.startsWith("--access="))?.slice("--access=".length);
  if (argv.includes("--local-artifact")) {
    const problems = [...checkLocalArtifact(join(repo, "apps", "composer", "out-local")), ...checkArtifact(join(repo, "apps", "composer", "out-experimental"))];
    if (problems.length > 0) {
      console.error(`check-experimental-deploy: refusing:\n  ${problems.join("\n  ")}`);
      process.exit(1);
    }
    console.log(`check-experimental-deploy: out-local carries all ${RUNNER_MARKERS.length} runner markers; out-experimental carries none`);
    return;
  }
  let problems;
  if (access !== undefined) {
    problems = await checkAccess(`https://${WORKER.hostname}`, { phase: access });
  } else {
    problems = [
      ...checkConfigs({ production: readConfig(join(repo, PRODUCTION.file)), experimental: readConfig(join(repo, EXPERIMENTAL.file)) }),
      ...checkArtifact(join(repo, "apps", "composer", "out-experimental")),
    ];
  }
  if (problems.length > 0) {
    console.error(`check-experimental-deploy: refusing:\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`check-experimental-deploy: ${access !== undefined ? `anonymous requests go to the Cloudflare Access login (${access} the deploy)` : "configs and artifact pass"}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`check-experimental-deploy: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
