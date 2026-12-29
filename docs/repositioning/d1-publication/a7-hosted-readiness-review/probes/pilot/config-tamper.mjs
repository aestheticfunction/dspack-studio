/** Review probe C: the pilot deployment guard against a configuration changed one value at a time, and the public configs. */
import { readFileSync } from "node:fs";
import { checkPilotConfig, EXPECTED } from "../scripts/check-pilot-deploy.mjs";
import { readConfig } from "../scripts/check-experimental-deploy.mjs";
import { recorder } from "./harness.mjs";

const r = recorder("C. Deployment boundary: check-pilot-deploy.mjs against tampered configurations");
const root = new URL("../../../", import.meta.url);
const read = (f) => readConfig(new URL(f, root).pathname);
const pilot = read("wrangler.composer-pilot.jsonc");
const publics = { "wrangler.jsonc": read("wrangler.jsonc"), "wrangler.composer-experimental.jsonc": read("wrangler.composer-experimental.jsonc") };
const clone = (o) => JSON.parse(JSON.stringify(o));
r.check("the committed pilot configuration and the two public ones: no problem", checkPilotConfig({ pilot, publics }).length === 0, checkPilotConfig({ pilot, publics }));

const tampers = {
  "HOSTED_AI on": (c) => { c.vars.HOSTED_AI = "on"; },
  "HOSTED_AI on with an end time": (c) => { c.vars.HOSTED_AI = "on"; c.vars.HOSTED_AI_UNTIL = "2027-01-20T15:30:00Z"; },
  "an end time alone": (c) => { c.vars.HOSTED_AI_UNTIL = "2027-01-20T15:30:00Z"; },
  "another model": (c) => { c.vars.HOSTED_MODEL = "anthropic/claude-sonnet-5.6"; },
  "the shared gateway": (c) => { c.vars.HOSTED_GATEWAY = "ds-ai-gateway"; },
  "an extra var (an operator address in the repository)": (c) => { c.vars.PILOT_OPERATOR = "someone@example.test"; },
  "an Access audience in the repository": (c) => { c.vars.ACCESS_AUD = "a".repeat(64); },
  "a workers.dev address": (c) => { c.workers_dev = true; },
  "workers_dev removed (the default is on)": (c) => { delete c.workers_dev; },
  "preview URLs": (c) => { c.preview_urls = true; },
  "preview_urls removed": (c) => { delete c.preview_urls; },
  "previews on the custom domain": (c) => { c.routes[0].previews_enabled = true; },
  "a second route": (c) => { c.routes.push({ pattern: "composer.aesthetic-function.com/pilot/*", zone_name: "aesthetic-function.com" }); },
  "the public hostname": (c) => { c.routes[0].pattern = "composer.aesthetic-function.com"; },
  "a wildcard route": (c) => { c.routes[0] = { pattern: "*.aesthetic-function.com/*", zone_name: "aesthetic-function.com" }; },
  "the Worker no longer first for assets": (c) => { c.assets.run_worker_first = false; },
  "run_worker_first scoped to /api/*": (c) => { c.assets.run_worker_first = ["/api/*"]; },
  "the local-only artifact": (c) => { c.assets.directory = "./apps/composer/out-local"; },
  "the public Worker's entry": (c) => { c.main = "apps/composer/worker/index.mjs"; },
  "the public Worker's name": (c) => { c.name = "dspack-studio-composer"; },
  "logs on": (c) => { c.observability = { enabled: true }; },
  "a tail consumer": (c) => { c.tail_consumers = [{ service: "x" }]; },
  "logpush": (c) => { c.logpush = true; },
  "keep_vars off": (c) => { c.keep_vars = false; },
  "no version metadata": (c) => { delete c.version_metadata; },
  "version metadata under another name": (c) => { c.version_metadata.binding = "VERSION"; },
  "no ledger": (c) => { delete c.durable_objects; },
  "a second Durable Object": (c) => { c.durable_objects.bindings.push({ name: "OTHER", class_name: "Other" }); },
  "a KV namespace": (c) => { c.kv_namespaces = [{ binding: "KV", id: "x" }]; },
  "a D1 database": (c) => { c.d1_databases = [{ binding: "DB", database_id: "x" }]; },
  "a service binding to the public Worker": (c) => { c.services = [{ binding: "PUBLIC", service: "dspack-studio-composer" }]; },
  "a secrets-store binding (a management credential)": (c) => { c.secrets_store_secrets = [{ binding: "CF_API_TOKEN", store_id: "s", secret_name: "token" }]; },
  "a cron trigger": (c) => { c.triggers = { crons: ["* * * * *"] }; },
  "an environment section": (c) => { c.env = { production: { vars: { HOSTED_AI: "on" } } }; },
  "a ledger migration that deletes the class": (c) => { c.migrations.push({ tag: "v2", deleted_classes: ["PilotLedger"] }); },
  "the rate-limit binding of the public Worker": (c) => { c.ratelimits = [{ name: "PROPOSE_RATE_LIMIT", namespace_id: "1001", simple: { limit: 10, period: 60 } }]; },
  "another compatibility date": (c) => { c.compatibility_date = "2027-01-01"; },
};
for (const [name, change] of Object.entries(tampers)) {
  const c = clone(pilot);
  change(c);
  const problems = checkPilotConfig({ pilot: c, publics });
  r.check(`${name}: refused`, problems.length > 0, problems[0]?.slice(0, 140));
}
// the public configs must not name anything of the pilot
for (const [name, change] of Object.entries({
  "the public config gains the ledger": (c) => { c.durable_objects = { bindings: [{ name: "LEDGER", class_name: "PilotLedger" }] }; },
  "the public config points at the pilot's entry": (c) => { c.main = "apps/composer/worker/pilot/index.mjs"; },
  "the public config gains the pilot's hostname": (c) => { c.routes = [{ pattern: "pilot.aesthetic-function.com", custom_domain: true }]; },
  "the public config names the pilot's gateway": (c) => { c.vars = { ...(c.vars ?? {}), HOSTED_GATEWAY: "composer-pilot-a" }; },
})) {
  for (const file of Object.keys(publics)) {
    const p2 = clone(publics); change(p2[file]);
    const problems = checkPilotConfig({ pilot, publics: p2 });
    r.check(`${file}: ${name}: refused`, problems.length > 0, problems[0]?.slice(0, 140));
  }
}
// what the committed public config binds
const pub = publics["wrangler.jsonc"];
r.note(`wrangler.jsonc top-level keys: ${Object.keys(pub).join(", ")}`);
r.check("the public Worker's config has no Durable Object, no version metadata, no pilot var; HOSTED_AI is off", pub.durable_objects === undefined && pub.version_metadata === undefined && pub.migrations === undefined && pub.vars?.HOSTED_AI === "off" && pub.main === "apps/composer/worker/index.mjs", { vars: pub.vars, main: pub.main });
r.note(`pilot config bindings: ${["ai", "assets", "durable_objects", "version_metadata"].map((k) => `${k}=${JSON.stringify(pilot[k])}`).join(" ")}`);
// the public Worker's module graph, by its imports
const src = (f) => readFileSync(new URL(`apps/composer/worker/${f}`, root), "utf8");
const imports = (text) => [...text.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
r.check("worker/index.mjs imports propose.mjs only; propose.mjs and blocks-beta.mjs import nothing from pilot/", imports(src("index.mjs")).join() === "./propose.mjs" && ![...imports(src("propose.mjs")), ...imports(src("blocks-beta.mjs"))].some((i) => i.includes("pilot")), { index: imports(src("index.mjs")), propose: imports(src("propose.mjs")) });
// no Cloudflare management credential in the pilot Worker
const pilotSrc = ["worker.mjs", "ledger.mjs", "access.mjs", "config.mjs", "cost.mjs", "operator.mjs", "refusals.mjs", "index.mjs"].map((f) => src(`pilot/${f}`)).join("\n");
r.check("the pilot Worker's shipped modules name no Cloudflare API host, token or account id, and make no outbound fetch of their own (jose fetches the Access keys)", !/api\.cloudflare\.com|CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID|(?<![.\w])fetch\(/.test(pilotSrc) && (pilotSrc.match(/\.fetch\(/g) ?? []).length === 1 && pilotSrc.includes("env.ASSETS.fetch(request)"), "the one .fetch( is env.ASSETS.fetch(request)");
r.check("the pilot Worker's shipped modules write no log line", !/console\.(log|info|warn|error|debug)/.test(pilotSrc), "");
r.done();
