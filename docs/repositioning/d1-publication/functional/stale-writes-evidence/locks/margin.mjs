// How long must a lock be kept after a write for the next holder, in another process, to read it? Full Chromium. Three pages take turns
// at one record of SIZE characters; each keeps the lock MS after writing. Lost: two turns that wrote the same number.
import { createRequire } from "node:module";
import http from "node:http";
const require = createRequire(new URL("../../../../../../package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const server = http.createServer((_, res) => { res.setHeader("content-type", "text/html"); res.end("<!doctype html><title>probe</title>"); }).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", headless: true });
console.log(`Chromium ${browser.version()}; load average ${require("node:os").loadavg()[0].toFixed(1)} on ${require("node:os").cpus().length} cores`);
const BUDGET = Number(process.env.BUDGET ?? 9000);
for (const size of (process.env.SIZES ?? "2000,20000").split(",").map(Number)) for (const ms of (process.env.HOLDS ?? "0,2,5,15,30,125").split(",").map(Number)) {
  const ctx = await browser.newContext(); const pages = [];
  for (let i = 0; i < 3; i++) { const p = await ctx.newPage(); await p.goto(url); pages.push(p); }
  await pages[0].evaluate((s) => localStorage.setItem("r", "0:" + "x".repeat(s)), size); await new Promise((r) => setTimeout(r, 200));
  const out = await Promise.all(pages.map((p) => p.evaluate(async ({ size, ms, until }) => {
    const pad = "x".repeat(size), wrote = [], end = performance.now() + until;
    while (performance.now() < end) await navigator.locks.request("turn", async () => {
      const t = localStorage.getItem("r"); const next = Number(t.slice(0, t.indexOf(":"))) + 1; localStorage.setItem("r", `${next}:${pad}`); wrote.push(next);
      if (ms) await new Promise((r) => setTimeout(r, ms));
    });
    return wrote;
  }, { size, ms, until: ms === 0 ? 1500 : BUDGET })));
  const all = out.flat(); console.log(JSON.stringify({ record: size, "kept after writing, ms": ms, turns: all.length, lost: all.length - new Set(all).size }));
  await ctx.close();
}
await browser.close(); server.close();
