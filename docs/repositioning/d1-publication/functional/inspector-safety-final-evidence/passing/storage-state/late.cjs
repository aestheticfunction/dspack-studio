// Evidence only: no application code. As Playwright's restore does (_restoreDB, coreBundle.js 1.61.1): create the store, add the record, wait for
// the request's success and not for the transaction, close the page. `hold` keeps the transaction open that long after the success.
const { chromium } = require("/home/user/dspack-studio/node_modules/@playwright/test");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const out = {};
  const blank = async (c) => { const p = await c.newPage(); await p.route("**/*", (r) => r.fulfill({ contentType: "text/html", body: "<html></html>" })); await p.goto("http://localhost:3999"); return p; };
  for (const wait of ["request", "transaction"]) for (const hold of [0, 50, 300]) { const seen = {}; for (let i = 0; i < 8; i++) {
    const c = await b.newContext(); const p = await blank(c);
    await p.evaluate(([hold, wait]) => new Promise((done) => { const o = indexedDB.open("d", 1); o.onupgradeneeded = () => o.result.createObjectStore("authority"); o.onsuccess = () => { const t = o.result.transaction("authority", "readwrite"); const s = t.objectStore("authority"); const a = s.add({ approvals: [1] }, "authorization"); const end = performance.now() + hold; const spin = () => { if (performance.now() < end) s.get("x").onsuccess = spin; }; a.onsuccess = () => { spin(); if (wait === "request") done(); }; t.oncomplete = () => done(); }; }), [hold, wait]);
    await p.close(); const q = await blank(c);
    const got = await q.evaluate(() => new Promise((done) => { const o = indexedDB.open("d", 1); o.onupgradeneeded = () => o.result.createObjectStore("authority"); o.onsuccess = () => { const r = o.result.transaction("authority").objectStore("authority").getAll(); r.onsuccess = () => done(r.result.length ? "record kept" : "store there, record missing"); }; }));
    seen[got] = (seen[got] ?? 0) + 1; await c.close(); } out[`waits for the ${wait}, commit held ${hold} ms`] = seen; console.error(wait, hold, JSON.stringify(seen)); }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
