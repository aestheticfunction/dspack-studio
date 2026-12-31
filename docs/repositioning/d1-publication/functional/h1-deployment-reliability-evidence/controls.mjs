// From the root of the repository, on a clean tree. Each control takes one rule out of the correction, runs the tests, and must see one fail. The files are put back each time.
import { spawnSync } from "node:child_process"; import { readFileSync, writeFileSync } from "node:fs";
const R = `${process.cwd()}/`, CHECK = "apps/composer/scripts/check-pilot-deploy.mjs", CONFIG = "wrangler.composer-pilot.jsonc", FLOW = ".github/workflows/deploy-composer-pilot.yml";
const UNIT = "lib/pilot-deploy.test.mjs", RUN = "lib/pilot-deploy-run.test.mjs";
const flow = readFileSync(R + FLOW, "utf8"); const step = (has) => flow.split(/(?=\n {6}- )/).find((x) => x.includes(has)); const [before, after] = [step("--hostname=before"), step("--hostname=after")];
const ROUTE = '"routes": [{ "pattern": "pilot.aesthetic-function.com", "custom_domain": true, "previews_enabled": false }],\n  "workers_dev": false,';
const C = [
  ["an unconnected hostname passes", UNIT, [CHECK, "if (holders && holders.length !== 1)", "if (false)"]],
  ["another Worker may have it", UNIT, [CHECK, "if (domain.service !== SCRIPT)", "if (false)"]],
  ["another environment may have it", UNIT, [CHECK, '["environment", "production"], ', ""]],
  ["it may be switched off", UNIT, [CHECK, '["enabled", true], ', ""]],
  ["it may have previews", UNIT, [CHECK, ', ["previews_enabled", false]]', "]"]],
  ["the Worker may have another hostname", UNIT, [CHECK, "if (domain.hostname !== PILOT_HOST) problems.push", "if (false) problems.push"]],
  ["the Worker may have a route", UNIT, [CHECK, "for (const route of routes ?? [])", "for (const route of [])"]],
  ["workers.dev may be on", UNIT, [CHECK, "if (addresses && addresses.enabled !== false)", "if (false)"]],
  ["preview addresses may be on", UNIT, [CHECK, "if (addresses && addresses.previews_enabled !== false)", "if (false)"]],
  ["silence about workers.dev means off", UNIT, [CHECK, "addresses.enabled !== false", "addresses.enabled === true"]],
  ["what cannot be read passes", UNIT, [CHECK, "    problems.push(`${what} could not be read (${why})`);\n", ""]],
  ["a first page is the whole list", UNIT, [CHECK, "info?.total_count === result.length && ", ""]],
  ["a filter that did nothing is believed", UNIT, [CHECK, " && result.every((d) => d?.[key] === value)", ""]],
  ["an answer that says it failed is believed", UNIT, [CHECK, "body?.success === true && ", ""]],
  ["an error status is believed", UNIT, [CHECK, "if (res.ok && body", "if (body"]],
  ["it asks without a credential", UNIT, [CHECK, "if (!token || !accountId)", "if (false)"]],
  ["any phase will do", UNIT, [CHECK, '  if (phase !== "before" && phase !== "after") throw new Error(\'phase must be "before" or "after"\');\n  if (!token', "  if (!token"]],
  ["the configuration names the hostname again", UNIT, [CONFIG, '"workers_dev": false,', ROUTE]],
  ["the configuration names the hostname again, and its check allows it", RUN, [CONFIG, '"workers_dev": false,', ROUTE]],
  ["the check before is gone", UNIT, [FLOW, before, ""]],
  ["the check after is gone", UNIT, [FLOW, after, ""]],
  ["the check after is skipped when the deployment failed", UNIT, [FLOW, after, after.replace(/\n\s+if: .*/, "")]],
  ["a failed check is let through", UNIT, [FLOW, "--hostname=before", "--hostname=before || true"]],
  ["a failed check is let through, another way", UNIT, [FLOW, before, before.replace("\n        env:", "\n        continue-on-error: true\n        env:")]],
  ["the check before comes after the deployment", UNIT, [FLOW, before, ""], [FLOW, after, after + before]],
  ["a version that cannot be read is no reason to stop", UNIT, [FLOW, "--active-version)", "--active-version || true)"]],
  ["there is a way round having a version to go back to", UNIT, [FLOW, "        required: true\n", "        required: true\n      first:\n        required: false\n"]],
  ["a deployment turns hosted AI on", RUN, [CONFIG, '"HOSTED_AI": "off"', '"HOSTED_AI": "on"']],
  ["a deployment drops the settings made by hand", RUN, [CONFIG, '"keep_vars": true', '"keep_vars": false']],
  ["a deployment changes the ledger", RUN, [CONFIG, '"new_sqlite_classes": ["PilotLedger"] }]', '"new_sqlite_classes": ["PilotLedger"] }, { "tag": "v2", "renamed_classes": [{ "from": "PilotLedger", "to": "Other" }] }]']],
];
let missed = 0;
for (const [name, file, ...edits] of C) {
  const was = new Map(edits.map(([f]) => [f, readFileSync(R + f, "utf8")]));
  try {
    for (const [f, from, to] of edits) { const t = readFileSync(R + f, "utf8"); if (t.split(from).length !== 2) throw new Error(`an edit must match once: ${name}`); writeFileSync(R + f, t.replace(from, () => to)); }
    const r = spawnSync("npx", ["vitest", "run", file, "--reporter=verbose"], { cwd: R + "apps/composer", env: { ...process.env, NO_COLOR: "1", PILOT_DEPLOY_RUN: "1" }, encoding: "utf8" });
    const failed = r.stdout.split("\n").filter((l) => /^\s+× /.test(l)).map((l) => l.replace(/^.*?test\.mjs > /, "").replace(/ \d+ms$/, "").replace(/^wrangler@4.146.0, deploying [^>]*> /, ""));
    const caught = r.status !== 0 && failed.length > 0; if (!caught) missed += 1;
    console.log(`${caught ? "caught" : "MISSED"}  ${name}\n          ${failed.slice(0, 2).join("\n          ").slice(0, 300)}${failed.length > 2 ? `\n          and ${failed.length - 2} more` : ""}`);
  } finally { for (const [f, t] of was) writeFileSync(R + f, t); }
}
console.log(`${C.length} controls, ${C.length - missed} caught, ${missed} missed`);
