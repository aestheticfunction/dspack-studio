// Reviewer's own negative controls, beyond the author's thirty. Run from the root of a clean scratch copy of a9c5c57a.
import { spawnSync } from "node:child_process"; import { readFileSync, writeFileSync } from "node:fs";
const R = `${process.cwd()}/`, CHECK = "apps/composer/scripts/check-pilot-deploy.mjs", FLOW = ".github/workflows/deploy-composer-pilot.yml", CI = ".github/workflows/ci.yml", CONFIG = "wrangler.composer-pilot.jsonc";
const UNIT = "lib/pilot-deploy.test.mjs lib/hosted-ai-safety.test.mjs lib/experimental-deploy.test.mjs", RUN = "lib/pilot-deploy-run.test.mjs";
const C = [
  ["the deploy command names the hostname on its command line (--domain), past the config guard", UNIT, [FLOW, "deploy --config wrangler.composer-pilot.jsonc\n", "deploy --config wrangler.composer-pilot.jsonc --domain pilot.aesthetic-function.com\n"]],
  ["the deploy command adds a route on its command line (--route)", UNIT, [FLOW, "deploy --config wrangler.composer-pilot.jsonc\n", "deploy --config wrangler.composer-pilot.jsonc --route 'aesthetic-function.com/x/*'\n"]],
  ["the hostname checks use another secret than the pilot's", UNIT, [FLOW, "          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN_PILOT }}\n          CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}\n        run: node apps/composer/scripts/check-pilot-deploy.mjs --hostname=before", "          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}\n          CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}\n        run: node apps/composer/scripts/check-pilot-deploy.mjs --hostname=before"]],
  ["the job gets write permission", UNIT, [FLOW, "      contents: read\n", "      contents: write\n"]],
  ["the workflow may run from any branch", UNIT, [FLOW, " && github.ref == 'refs/heads/main'", ""]],
  ["the workflow runs on push as well", UNIT, [FLOW, "on:\n  workflow_dispatch:", "on:\n  push:\n  workflow_dispatch:"]],
  ["the protected environment is dropped", UNIT, [FLOW, "    environment: composer-pilot\n", ""]],
  ["the token reaches the tool's install step", UNIT, [FLOW, "        run: npx --yes wrangler@4.146.0 --version", "        env:\n          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN_PILOT }}\n        run: npx --yes wrangler@4.146.0 --version"]],
  ["the deploy tool is unpinned in the deploy step", UNIT, [FLOW, "run: npx --yes wrangler@4.146.0 deploy", "run: npx --yes wrangler@latest deploy"]],
  ["the check script writes: a POST slips into the hostname read", UNIT, [CHECK, "{ headers: { authorization: `Bearer ${token}` }, signal", "{ method: \"POST\", headers: { authorization: `Bearer ${token}` }, signal"]],
  ["the per-Worker hostname list is asked for production only (another environment's hostname unseen)", UNIT, [CHECK, "per_page=50&service=${SCRIPT}`", "per_page=50&service=${SCRIPT}&environment=production`"]],
  ["the per-Worker hostname list is not asked at all (reviewer's finding F-1's neighbour)", UNIT, [CHECK, "for (const domain of own ?? []) if", "for (const domain of []) if"]],
  ["the CI rehearsal step is removed, so the real tool is never run", UNIT, [CI, "        run: PILOT_DEPLOY_RUN=1 pnpm --filter composer exec vitest run lib/pilot-deploy-run.test.mjs\n", "        run: 'true'\n"]],
  ["the pilot's config gains an environment with a route", UNIT, [CONFIG, '"workers_dev": false,', '"env": { "x": { "routes": [{ "pattern": "pilot.aesthetic-function.com", "custom_domain": true }] } },\n  "workers_dev": false,']],
  ["workers.dev is turned on by the config", RUN, [CONFIG, '"workers_dev": false,', '"workers_dev": true,']],
  ["previews are turned on by the config", RUN, [CONFIG, '"preview_urls": false,', '"preview_urls": true,']],
];
let missed = 0;
for (const [name, files, ...edits] of C) {
  const was = new Map(edits.map(([f]) => [f, readFileSync(R + f, "utf8")]));
  try {
    for (const [f, from, to] of edits) { const t = readFileSync(R + f, "utf8"); if (t.split(from).length !== 2) throw new Error(`an edit must match once: ${name}`); writeFileSync(R + f, t.replace(from, () => to)); }
    const r = spawnSync("npx", ["vitest", "run", ...files.split(" "), "--reporter=verbose"], { cwd: R + "apps/composer", env: { ...process.env, NO_COLOR: "1", PILOT_DEPLOY_RUN: "1" }, encoding: "utf8" });
    const failed = r.stdout.split("\n").filter((l) => /^\s+× /.test(l)).map((l) => l.replace(/^\s+× /, "").replace(/ \d+ms$/, ""));
    const caught = r.status !== 0 && failed.length > 0; if (!caught) missed += 1;
    console.log(`${caught ? "caught" : "MISSED"}  ${name}${failed.length ? "\n          " + failed.slice(0, 2).join("\n          ").slice(0, 320) + (failed.length > 2 ? `\n          and ${failed.length - 2} more` : "") : ""}`);
  } catch (e) { console.log(`ERROR   ${name}: ${e.message}`); } finally { for (const [f, t] of was) writeFileSync(R + f, t); }
}
console.log(`${C.length} controls, ${C.length - missed} caught, ${missed} missed`);
