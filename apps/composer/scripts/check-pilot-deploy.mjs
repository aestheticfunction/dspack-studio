/**
 * Guards for the Pilot A deployment (A7, H-6; docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md). The
 * deploy-composer-pilot workflow runs each mode, and so can anyone, from the repository root. None changes anything.
 *
 *   node apps/composer/scripts/check-pilot-deploy.mjs
 *     wrangler.composer-pilot.jsonc is exactly the reviewed configuration: off, one hostname, no other address, the
 *     Worker first, the closed lists' baseline and gateway, the ledger, the version's upload time, no log. The public Composer's two configs name
 *     none of it. The artifact is the experimental build, with no local-only client.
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
  routes: [{ pattern: PILOT_HOST, custom_domain: true, previews_enabled: false }],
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

async function main(argv) {
  const repo = fileURLToPath(new URL("../../../", import.meta.url));
  const access = argv.find((a) => a.startsWith("--access="))?.slice("--access=".length);
  let done = "config and artifact pass";
  let problems;
  if (access !== undefined) {
    problems = await checkPilotAccess(access);
    done = `anonymous requests go to the Cloudflare Access login (${access} the deploy)`;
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
