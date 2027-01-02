// Independent acceptance review of SW-1 (PR #211). Written by the reviewer; it shares no code with the candidate's
// stale-writes-evidence/locks/ scripts, which were not read before this was written.
//
// Question: does holding a Web Lock make "read localStorage, then write it" one step across tabs?
// N tabs of one browser context, one origin, each in its own renderer process (checked), each doing ROUNDS times:
//   navigator.locks.request(name, () => { n = read(); write(n + 1) ; optionally keep the lock HOLD ms })
// Every increment that is not in the final value was lost: a tab was given the lock and still read the value from
// before the last holder wrote.
//
// usage: node turns.mjs <chromium|shell> [tabs=3] [rounds=700]
import { createServer } from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright") // the container's own Playwright, whose browsers are in /opt/pw-browsers;

const which = process.argv[2] ?? "chromium";
const TABS = Number(process.argv[3] ?? 3);
const ROUNDS = Number(process.argv[4] ?? 700);
const exe = which === "shell" ? "/opt/pw-browsers/chromium_headless_shell" : "/opt/pw-browsers/chromium";

const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>probe</title>"));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: exe, headless: true });
console.log(`browser: ${which} ${browser.version()} (${exe})`);
const context = await browser.newContext();
const pages = [];
for (let i = 0; i < TABS; i++) {
  const p = await context.newPage();
  await p.goto(origin);
  pages.push(p);
}
const cdp = await browser.newBrowserCDPSession();
const info = await cdp.send("SystemInfo.getProcessInfo");
console.log(`renderer processes: ${info.processInfo.filter((p) => p.type === "renderer").length} for ${TABS} tabs`);

async function trial({ size, hold, busy = 0 }) {
  await pages[0].evaluate((size) => localStorage.setItem("n", "0:" + "x".repeat(size)), size);
  // every tab has seen the starting value before any of them begins
  for (const p of pages) await p.waitForFunction(() => (localStorage.getItem("n") ?? "").startsWith("0:"));
  const startAt = Date.now() + 400;
  const t0 = Date.now();
  await Promise.all(
    pages.map((p) =>
      p.evaluate(
        async ({ rounds, size, hold, busy, startAt }) => {
          const pad = "x".repeat(size);
          await new Promise((r) => setTimeout(r, Math.max(0, startAt - Date.now())));
          for (let i = 0; i < rounds; i++) {
            const turn = navigator.locks.request("probe.lock", async () => {
              const n = Number((localStorage.getItem("n") ?? "0:").split(":")[0]);
              localStorage.setItem("n", `${n + 1}:${pad}`);
              if (hold > 0) await new Promise((r) => setTimeout(r, hold));
            });
            // `busy`: the tab asks for the lock and is then busy (one long task), so that the lock is given, and the last
            // holder's write arrives, while its main thread is not free.
            if (busy > 0) { const until = performance.now() + Math.random() * busy; while (performance.now() < until); }
            await turn;
          }
        },
        { rounds: ROUNDS, size, hold, busy, startAt },
      ),
    ),
  );
  const ms = Date.now() - t0;
  // let the last write reach every tab, then read it from each
  await new Promise((r) => setTimeout(r, 300));
  const finals = await Promise.all(pages.map((p) => p.evaluate(() => Number(localStorage.getItem("n").split(":")[0]))));
  const made = TABS * ROUNDS;
  const lost = made - Math.max(...finals);
  console.log(`size ${String(size).padStart(7)}  hold ${String(hold).padStart(3)} ms  busy ≤${String(busy).padStart(3)} ms  turns ${made}  lost ${String(lost).padStart(5)}  (${((100 * lost) / made).toFixed(1)}%)  final seen by tabs ${finals.join("/")}  ${ms} ms`);
}

const plan = JSON.parse(process.env.PLAN ?? "null") ?? [
  { size: 200, hold: 0 },
  { size: 20_000, hold: 0 },
  { size: 200_000, hold: 0 },
];
for (const t of plan) await trial(t);
await browser.close();
server.close();
