// L-2 review: does a Playwright context created from the 1.0 fixture's saved state always hold the authorization record?
//
// e2e/a2ui-version.ts starts every A2UI 1.0 test from `storageState` with IndexedDB (the person's 1.0 approvals).
// Playwright 1.61.1 restores IndexedDB in an internal page (coreBundle.js, StorageScript._restoreDB): it awaits each
// `objectStore.add` request's success, not the transaction's completion, does not close the connection, and then closes
// that page. This probe creates contexts from the very state file the candidate kept from the failing worker
// (l-2-evidence/regression/second-run-failure/fixture-state-worker-5.json) and reads the record back with plain
// IndexedDB from a blank page of the same origin (no application code runs: the application would migrate an absent
// record to an empty one). It counts how often the record is there.
//
// Usage: node idb-restore-stress.mjs <repo with node_modules> <state.json> <contexts> <label> [hold-ms]
//   hold-ms (optional): an added delay, inside the restore page, before each IndexedDB transaction may commit.
//   It is used for the control run that shows what the application does when the record is absent.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const [repo, statePath, countArg, label] = process.argv.slice(2);
const require = createRequire(repo + "/package.json");
const { chromium } = require("@playwright/test");
const N = Number(countArg);
const state = JSON.parse(readFileSync(statePath, "utf8"));
const origin = state.origins[0].origin;
const DB = state.origins[0].indexedDB[0].name;

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const tally = {};
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const context = await browser.newContext({ storageState: statePath });
  await context.route("**/*", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<html></html>" }));
  const page = await context.newPage();
  await page.goto(origin + "/");
  const found = await page.evaluate(async (name) => {
    const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const listed = (await indexedDB.databases()).map((d) => `${d.name}@${d.version}`);
    if (!listed.some((d) => d.startsWith(name + "@"))) return "no database";
    const db = await req(indexedDB.open(name));
    const stores = [...db.objectStoreNames];
    if (!stores.includes("authority")) { db.close(); return `database without the authority store (${stores.join(",")})`; }
    const v = await req(db.transaction("authority", "readonly").objectStore("authority").get("authorization"));
    db.close();
    if (v === undefined) return "the authority store is EMPTY: no authorization record";
    return `record present: generation ${v.generation}, ${v.approvals?.length ?? 0} approvals`;
  }, DB);
  tally[found] = (tally[found] ?? 0) + 1;
  await context.close();
}
await browser.close();
console.log(`${label}: ${N} contexts in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const [k, v] of Object.entries(tally).sort()) console.log(`  ${String(v).padStart(5)}  ${k}`);
