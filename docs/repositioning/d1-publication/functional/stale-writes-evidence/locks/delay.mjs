// How long after page A wrote a record does page B (another process) still read the old one? A stamps the time; B polls.
// performance.timeOrigin + performance.now() is the same wall clock in both pages.
import { createRequire } from "node:module";
import http from "node:http";
const require = createRequire(new URL("../../../../../../package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const server = http.createServer((_, res) => { res.setHeader("content-type", "text/html"); res.end("<!doctype html><title>probe</title>"); }).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", headless: true });
const sys = await browser.newBrowserCDPSession();
console.log("browser", browser.version());
for (const size of [100, 2_000, 20_000, 100_000, 500_000]) {
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage(); await a.goto(url); await b.goto(url);
  const procs = (await sys.send("SystemInfo.getProcessInfo")).processInfo.filter((p) => p.type === "renderer").length;
  const n = Number(process.env.N ?? 200);
  await a.evaluate(() => localStorage.setItem("r", "0|0|"));
  await new Promise((r) => setTimeout(r, 200));
  const watch = b.evaluate(async (n) => {
    const now = () => performance.timeOrigin + performance.now(); const lag = []; let last = 0; const c = new MessageChannel();
    const tick = () => new Promise((r) => { c.port1.onmessage = r; c.port2.postMessage(0); });
    localStorage.getItem("r");
    while (last < n) { await tick(); const t = localStorage.getItem("r"); const i = t.indexOf("|"), k = Number(t.slice(0, i)); if (k !== last) { last = k; lag.push(now() - Number(t.slice(i + 1, t.indexOf("|", i + 1)))); } }
    return lag;
  }, n);
  await a.evaluate(async ({ n, size }) => { const pad = "x".repeat(size); for (let k = 1; k <= n; k++) { localStorage.setItem("r", `${k}|${performance.timeOrigin + performance.now()}|${pad}`); await new Promise((r) => setTimeout(r, 15 + size / 20000)); } }, { n, size });
  const lag = (await watch).sort((x, y) => x - y); const q = (p) => lag[Math.min(lag.length - 1, Math.floor(p * lag.length))].toFixed(2);
  console.log(JSON.stringify({ size, renderers: procs, seen: lag.length, "ms until the other page reads it": { p50: q(0.5), p90: q(0.9), p99: q(0.99), max: lag.at(-1).toFixed(2) } }));
  await ctx.close();
}
await browser.close(); server.close();
