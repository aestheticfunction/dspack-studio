/**
 * Guards for the Pilot A deployment (A7, H-6; docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md). The
 * deploy-composer-pilot workflow runs each mode, and so can anyone, from the repository root. None changes anything.
 *
 *   node apps/composer/scripts/check-pilot-deploy.mjs
 *     wrangler.composer-pilot.jsonc is exactly the reviewed configuration: off, no hostname and no other address, the
 *     Worker first, the closed lists' baseline and gateway, the ledger, the version's upload time, no log. The public Composer's two configs name
 *     none of it. The artifact is the experimental build, with no local-only client.
 *
 *   node apps/composer/scripts/check-pilot-deploy.mjs --hostname=before|after      (CLOUDFLARE_API_TOKEN; CLOUDFLARE_ACCOUNT_ID)
 *     Read at Cloudflare, by GET: the pilot's hostname belongs to the pilot's Worker, without previews, and nothing else
 *     leads to it. The configuration names no hostname, because the deploy tool sets one that it names again in every
 *     deployment, and the pilot's token has no right to (run 52855770672). It is connected by hand, once, and a
 *     deployment that finds it anywhere else is refused. What cannot be read is refused too.
 *
 *   node apps/composer/scripts/check-pilot-deploy.mjs --access=before|after
 *     Anonymous requests go to the Cloudflare Access login: the public hostname's own check, asked about this one. It
 *     holds before the first deploy too. The zone's wildcard record already sends every name to Cloudflare, so Access
 *     can answer for this one before any Worker does, and nothing is deployed until it does.
 *
 *   node apps/composer/scripts/check-pilot-deploy.mjs --off      (CLOUDFLARE_API_TOKEN; CLOUDFLARE_ACCOUNT_ID)
 *     The active version and the latest upload have HOSTED_AI "off": verify-hosted-ai-off.mjs's own check, asked about
 *     this Worker. The public Worker's check is unchanged and still covers only the public Worker.
 *
 * Exits 1 on any problem, after printing every one.
 */
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BASELINE, GATEWAYS, PILOT_HOST, VERSION_BINDING } from "../worker/pilot/config.mjs";
import { checkAccess, checkArtifact, readConfig } from "./check-experimental-deploy.mjs";
import { checkEffectiveConfig } from "./verify-hosted-ai-off.mjs";

export const FILE = "wrangler.composer-pilot.jsonc";
export const SCRIPT = "dspack-studio-composer-pilot";
const PUBLIC = ["wrangler.jsonc", "wrangler.composer-experimental.jsonc"];

/** Everything the pilot's config may say. */
export const EXPECTED = Object.freeze({
  name: SCRIPT,
  compatibility_date: "2026-08-08",
  compatibility_flags: ["nodejs_compat"],
  main: "apps/composer/worker/pilot/index.mjs",
  observability: { enabled: false },
  workers_dev: false,
  preview_urls: false,
  keep_vars: true,
  vars: { HOSTED_AI: "off", HOSTED_AI_UNTIL: "", HOSTED_MODEL: BASELINE, HOSTED_GATEWAY: GATEWAYS[0] },
  assets: { directory: "./apps/composer/out-experimental", not_found_handling: "404-page", binding: "ASSETS", run_worker_first: true },
  ai: { binding: "AI" },
  version_metadata: { binding: VERSION_BINDING },
  durable_objects: { bindings: [{ name: "LEDGER", class_name: "PilotLedger" }] },
  migrations: [{ tag: "v1", new_sqlite_classes: ["PilotLedger"] }],
});

const canonical = (value) => JSON.stringify(value, (_key, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));

/** Every way the pilot's config departs from the reviewed one, and every mention of the pilot in a public config. */
export function checkPilotConfig({ pilot, publics }) {
  const problems = [];
  for (const key of new Set([...Object.keys(EXPECTED), ...Object.keys(pilot)])) {
    if (canonical(pilot[key]) !== canonical(EXPECTED[key])) problems.push(`${FILE}: ${key} is ${canonical(pilot[key]) ?? "absent"}, not ${canonical(EXPECTED[key]) ?? "absent"}`);
  }
  for (const [file, config] of Object.entries(publics)) {
    for (const mark of [SCRIPT, PILOT_HOST, "worker/pilot", "PilotLedger", GATEWAYS[0]]) if (canonical(config).includes(mark)) problems.push(`${file}: names ${mark}, which only the pilot's own Worker may`);
  }
  return problems;
}

/** Access in front of the pilot, before a deploy and after it. */
export const checkPilotAccess = (phase, options = {}) => checkAccess(`https://${PILOT_HOST}`, { ...options, phase });

const API = "https://api.cloudflare.com/client/v4";

/** Where the pilot's Worker answers, before a deploy and after it: every way it is not its one hostname and nothing else. */
export async function checkPilotHostname(phase, { fetchImpl = fetch, token, accountId } = {}) {
  if (phase !== "before" && phase !== "after") throw new Error('phase must be "before" or "after"');
  if (!token || !accountId) throw new Error("reading the hostname needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID");
  const problems = [];
  const read = async (what, path, usable) => {
    let why;
    try {
      const res = await fetchImpl(`${API}/accounts/${accountId}/workers/${path}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) });
      const body = await res.json().catch(() => undefined);
      if (res.ok && body?.success === true && usable(body)) return body.result;
      why = `${res.status}${res.ok ? ", and not an answer to what was asked" : ""}`;
    } catch (error) {
      why = error instanceof Error ? error.message : String(error);
    }
    problems.push(`${what} could not be read (${why})`);
    return undefined;
  };
  /** The whole list, and only what was asked for: a filter that did nothing, or a further page, is not an answer. */
  const all = (key, value) => ({ result, result_info: info }) => Array.isArray(result) && info?.total_count === result.length && result.every((d) => d?.[key] === value);

  const holders = await read(`who has ${PILOT_HOST}`, `domains/records?hostname=${PILOT_HOST}`, all("hostname", PILOT_HOST));
  if (holders && holders.length !== 1) problems.push(`${PILOT_HOST} is not connected to one Worker but to ${holders.length}; connect it to ${SCRIPT} by hand first (PILOT-A-OPERATIONS.md, section 2)`);
  for (const domain of holders ?? []) {
    if (domain.service !== SCRIPT) problems.push(`${PILOT_HOST} belongs to ${domain.service}, not to ${SCRIPT}`);
    for (const [key, value] of [["environment", "production"], ["enabled", true], ["previews_enabled", false]]) if (domain[key] !== value) problems.push(`${PILOT_HOST}: ${key} is ${JSON.stringify(domain[key])}, not ${JSON.stringify(value)}`);
  }
  const own = await read(`the hostnames of ${SCRIPT}`, `domains/records?page=0&per_page=50&service=${SCRIPT}`, all("service", SCRIPT));
  for (const domain of own ?? []) if (domain.hostname !== PILOT_HOST) problems.push(`${SCRIPT} also answers ${domain.hostname}`);
  const routes = await read(`the routes of ${SCRIPT}`, `services/${SCRIPT}/environments/production/routes?show_zonename=true`, ({ result }) => Array.isArray(result));
  for (const route of routes ?? []) problems.push(`${SCRIPT} has a route, ${route?.pattern}`);
  const addresses = await read(`the other addresses of ${SCRIPT}`, `services/${SCRIPT}/environments/production/subdomain`, ({ result }) => result !== null && typeof result === "object");
  if (addresses && addresses.enabled !== false) problems.push(`${SCRIPT} may have a workers.dev address (enabled is ${JSON.stringify(addresses.enabled)})`);
  if (addresses && addresses.previews_enabled !== false) problems.push(`${SCRIPT} may have preview addresses (previews_enabled is ${JSON.stringify(addresses.previews_enabled)})`);
  return { problems, facts: problems.length > 0 ? [] : [`${PILOT_HOST} belongs to ${SCRIPT}, without previews`, `${SCRIPT} has no other hostname, no route, no workers.dev address and no preview address`] };
}

async function main(argv) {
  const repo = fileURLToPath(new URL("../../../", import.meta.url));
  const access = argv.find((a) => a.startsWith("--access="))?.slice("--access=".length);
  const hostname = argv.find((a) => a.startsWith("--hostname="))?.slice("--hostname=".length);
  let done = "config and artifact pass";
  let problems;
  if (access !== undefined) {
    problems = await checkPilotAccess(access);
    done = `anonymous requests go to the Cloudflare Access login (${access} the deploy)`;
  } else if (hostname !== undefined) {
    const result = await checkPilotHostname(hostname, { token: process.env.CLOUDFLARE_API_TOKEN, accountId: process.env.CLOUDFLARE_ACCOUNT_ID });
    result.facts.forEach((fact) => console.log(`ok   ${fact}`));
    problems = result.problems;
    done = `the pilot answers on its one hostname (${hostname} the deploy)`;
  } else if (argv.includes("--off")) {
    const result = await checkEffectiveConfig({ token: process.env.CLOUDFLARE_API_TOKEN, accountId: process.env.CLOUDFLARE_ACCOUNT_ID, script: SCRIPT });
    result.facts.forEach((fact) => console.log(`ok   ${fact}`));
    problems = result.problems;
    done = "hosted AI is off on the pilot's Worker";
  } else {
    const read = (file) => readConfig(join(repo, file));
    problems = [...checkPilotConfig({ pilot: read(FILE), publics: Object.fromEntries(PUBLIC.map((file) => [file, read(file)])) }), ...checkArtifact(join(repo, "apps", "composer", "out-experimental"))];
  }
  if (problems.length > 0) {
    console.error(`check-pilot-deploy: refusing:\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`check-pilot-deploy: ${done}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`check-pilot-deploy: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
