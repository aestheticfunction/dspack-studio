// Ways to make "read, compare, write" one step across tabs, using only Web Locks and localStorage. TABS pages (each its own process)
// each take N turns at one record. A turn reads the counter, adds one, writes it back. Two pages that write the same number = one lost write.
//   plain      hold the lock, read and write, let go
//   hold:MS    the same, and keep the lock MS after writing
//   announced  before letting go, hold a second lock whose NAME carries what was written; whoever comes next reads the names
//              (navigator.locks.query) and, if its own copy of the record is older than that, writes nothing and waits until it has it
import { createRequire } from "node:module";
import http from "node:http";
const require = createRequire(new URL("../../../../../../package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const server = http.createServer((_, res) => { res.setHeader("content-type", "text/html"); res.end("<!doctype html><title>probe</title>"); }).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;
const TABS = 3;
const which = (process.env.ONLY ?? "plain,hold:25,hold:100,announced").split(",");
const sizes = (process.env.SIZES ?? "200,20000,200000").split(",").map(Number);
for (const exe of (process.env.EXES ?? "chromium,chromium_headless_shell").split(",")) {
  const browser = await chromium.launch({ executablePath: `/opt/pw-browsers/${exe}`, headless: true });
  console.log(`== ${exe} ${browser.version()}`);
  for (const size of sizes) for (const way of which) {
    const n = way.startsWith("hold") ? Math.floor(3000 / (Number(way.slice(5)) + 1) / TABS) : Number(process.env.N ?? 700);
    const ctx = await browser.newContext(); const pages = [];
    for (let i = 0; i < TABS; i++) { const p = await ctx.newPage(); await p.goto(url); pages.push(p); }
    await pages[0].evaluate((s) => localStorage.setItem("r", "0:" + "x".repeat(s)), size);
    await new Promise((r) => setTimeout(r, 250));
    const t0 = Date.now();
    const out = await Promise.all(pages.map((p) => p.evaluate(async ({ size, n, way }) => {
      const pad = "x".repeat(size), wrote = []; let behind = 0, longest = 0, letGo = null;
      const at = () => { const t = localStorage.getItem("r"); return Number(t.slice(0, t.indexOf(":"))); };
      for (let i = 0; i < n; i++) await navigator.locks.request("turn", async () => {
        if (way === "announced") {
          const said = Math.max(0, ...(await navigator.locks.query()).held.filter((l) => l.name.startsWith("wrote:")).map((l) => Number(l.name.slice(6))));
          if (at() < said) { behind++; const t = performance.now(); while (at() < said) await new Promise((r) => setTimeout(r, 0)); longest = Math.max(longest, performance.now() - t); }
          const next = at() + 1; localStorage.setItem("r", `${next}:${pad}`); wrote.push(next);
          const old = letGo; await new Promise((granted) => void navigator.locks.request(`wrote:${next}`, () => new Promise((free) => { letGo = free; granted(); }))); old?.();
          return;
        }
        const next = at() + 1; localStorage.setItem("r", `${next}:${pad}`); wrote.push(next);
        if (way.startsWith("hold:")) await new Promise((r) => setTimeout(r, Number(way.slice(5))));
      });
      return { wrote, behind, longest };
    }, { size, n, way })));
    const all = out.flatMap((o) => o.wrote);
    console.log(JSON.stringify({ record: size, way, turns: all.length, lost: all.length - new Set(all).size, ...(way === "announced" ? { "turns that found their copy behind": out.reduce((a, o) => a + o.behind, 0), "longest wait ms": Number(Math.max(...out.map((o) => o.longest)).toFixed(1)) } : {}), ms: Date.now() - t0 }));
    await ctx.close();
  }
  await browser.close();
}
server.close();
