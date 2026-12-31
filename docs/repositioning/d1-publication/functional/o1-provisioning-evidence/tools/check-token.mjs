#!/usr/bin/env node
/**
 * Checks what a Cloudflare API token can READ, from your own machine. It only sends GET requests, and changes nothing.
 * The token is typed at a hidden prompt: it is never shown, saved or sent anywhere but api.cloudflare.com.
 *
 *   node check-token.mjs dspack-studio dspack-studio-composer
 *   node check-token.mjs --may-read-all-workers dspack-studio dspack-studio-composer
 *
 * Name the Workers the token should reach. It must read those, and must be refused everything else tried here.
 */
import readline from "node:readline";
const API = "https://api.cloudflare.com/client/v4";
const ALL = ["dspack-studio", "dspack-studio-composer", "af-site", "regular-superhero", "dspack-studio-composer-pilot"];
const readsAll = process.argv.includes("--may-read-all-workers"); // for a token that also holds the account's "Workers Scripts Read"
const allowed = process.argv.slice(2).filter((a) => a !== "--may-read-all-workers");
if (allowed.length === 0 || allowed.some((w) => !ALL.includes(w))) { console.error(`Name one or more of: ${ALL.join(", ")}`); process.exit(2); }

function ask(question, hidden) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(answer.trim()); });
    if (hidden) rl._writeToOutput = () => {};
  });
}
const token = await ask("Token (hidden): ", true);
if (!token) { console.error("No token was typed."); process.exit(2); }
async function get(path) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(API + path, { headers: { authorization: `Bearer ${token}` } });
    const body = await res.json().catch(() => null);
    // Too many requests is not an answer: wait and ask again.
    if (res.status === 429 && tries < 6) { await new Promise((r) => setTimeout(r, 10_000)); continue; }
    return { ok: res.ok && body?.success === true, refused: res.status === 401 || res.status === 403, missing: res.status === 404, status: res.status, result: body?.result };
  }
}
let bad = 0;
const say = (good, text) => { if (!good) bad++; console.log(`${good ? "ok  " : "FAIL"} ${text}`); };

const verdict = (r) => (r.ok ? "READABLE, and should not be" : r.refused ? "refused" : r.missing ? "not found" : "NO CLEAR ANSWER");

const accounts = await get("/accounts");
if (!accounts.ok && !accounts.refused) { console.error(`Cloudflare did not answer clearly (${accounts.status}). Nothing was checked; try again.`); process.exit(2); }
let account = accounts.ok ? accounts.result?.[0]?.id : undefined;
console.log(`info can find the account by itself: ${account ? "yes" : "no"}`);
account ??= await ask("Cloudflare account ID: ", false);
const A = `/accounts/${account}`;

for (const w of allowed) {
  const versions = await get(`${A}/workers/scripts/${w}/versions?per_page=1`);
  const items = Array.isArray(versions.result) ? versions.result : versions.result?.items;
  for (const [what, r] of [
    ["the Worker", await get(`${A}/workers/services/${w}`)],
    ["its settings", await get(`${A}/workers/scripts/${w}/settings`)],
    ["its deployments", await get(`${A}/workers/scripts/${w}/deployments`)],
    ["its versions", versions],
    ["one version", items?.[0] ? await get(`${A}/workers/workers/${w}/versions/${items[0].id}`) : { ok: false, status: "none" }],
    ["its bindings", await get(`${A}/workers/services/${w}/environments/production/bindings`)],
    ["its routes", await get(`${A}/workers/services/${w}/environments/production/routes?show_zonename=true`)],
    ["its domains", await get(`${A}/workers/domains/records?page=0&per_page=5&service=${w}&environment=production`)],
    ["its schedules", await get(`${A}/workers/scripts/${w}/schedules`)],
  ]) say(r.ok, `${w}: reads ${what} (${r.status})`);
}
for (const w of ALL.filter((x) => !allowed.includes(x))) {
  const r = await get(`${A}/workers/scripts/${w}/settings`);
  if (readsAll && r.ok) console.log(`note ${w}: its settings can be read (${r.status}). Expected with Workers Scripts Read; this check cannot show that it cannot change them`);
  else say(r.refused || r.missing, `${w}: ${verdict(r)} (${r.status})`);
}
// "Account Settings: Read", which lets a workflow find the account by itself, also lets a token list these two. It cannot change them.
const known = new Set(accounts.ok && account ? ["Access applications", "AI gateways"] : []);
for (const [what, path] of [["API tokens", "/tokens"], ["Access applications", "/access/apps"], ["AI gateways", "/ai-gateway/gateways"], ["AI credit", "/ai-gateway/billing/credit-balance"], ["subscriptions", "/subscriptions"]]) {
  const r = await get(A + path);
  if (r.ok && Array.isArray(r.result) && r.result.length === 0) console.log(`note ${what}: an empty list, so nothing can be seen (${r.status})`);
  else if (r.ok && known.has(what)) console.log(`note ${what}: can be listed, ${Array.isArray(r.result) ? r.result.length : "?"} found (${r.status}). Known, read only`);
  else say(r.refused, `${what}: ${verdict(r)} (${r.status})`);
}
console.log(bad === 0 ? "\nALL AS EXPECTED" : `\n${bad} NOT AS EXPECTED: stop and report these lines`);
process.exit(bad === 0 ? 0 : 1);
