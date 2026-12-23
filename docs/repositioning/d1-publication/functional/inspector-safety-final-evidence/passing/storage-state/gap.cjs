// Evidence only: no application code. A context is made from the fixture's saved approvals, a blank page of that origin is opened,
// and the stored record is read. Playwright 1.61.1 and the pre-installed Chromium, as in the tests.
const { chromium } = require("/home/user/dspack-studio/node_modules/@playwright/test");
const fs = require("node:fs");
const [, , state, label, secs = "95", par = "4"] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  const origin = JSON.parse(fs.readFileSync(state, "utf8")).origins[0].origin; const end = Date.now() + secs * 1000; let n = 0, k = 0; const GAPS = [0, 500, 1000, 1500, 1800, 1900, 1950, 2000, 2050, 2100, 2200, 2500, 3000, 5000]; const by = {}; const missing = [];
  await Promise.all(Array.from({ length: +par }, async () => { while (Date.now() < end) {
    const c = await b.newContext({ storageState: state }); const gap = GAPS[(k++) % GAPS.length]; const p = await c.newPage(); await p.route("**/*", (r) => r.fulfill({ contentType: "text/html", body: "<html></html>" })); await p.waitForTimeout(gap); await p.goto(origin);
    const got = await p.evaluate(() => new Promise((done) => { let made = false; const o = indexedDB.open("composer.experimental.workspace", 1); o.onupgradeneeded = () => { made = true; }; o.onerror = () => done("error " + o.error); o.onsuccess = () => { const d = o.result; const s = [...d.objectStoreNames]; if (!s.length) return done({ made, stores: 0 }); const q = d.transaction(s[0]).objectStore(s[0]).getAll(); q.onsuccess = () => done({ made, stores: s.length, records: q.result.length, length: JSON.stringify(q.result).length }); }; }));
    n++; (by[gap] ??= [0, 0])[0]++; if (!(got.records >= 1)) by[gap][1]++; if (!(got.records >= 1)) missing.push({ n, at: new Date().toISOString(), got }); await c.close(); } }));
  console.log(JSON.stringify({ label, chromium: b.version(), tries: n, missing: missing.length, triesAndMissingByGapMs: by, first: missing.slice(0, 5) })); await b.close();
})();
