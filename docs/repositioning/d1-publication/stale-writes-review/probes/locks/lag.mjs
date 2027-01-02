// Independent acceptance review of SW-1 (PR #211). Reviewer's own script.
//
// How late does one tab's localStorage write become readable in another tab (another renderer process)?
//  A. idle reader: the writer stamps each write with the time; the reader's `storage` event says when it could read it.
//  B. busy reader: the reader's main thread is kept busy for BUSY ms by one long task that began before the write.
//     Three things were queued in the reader before the write: a timer, a message, and (by the test driver) a real
//     mouse press. Each reads localStorage when it runs. Did it read the writer's value or the one from before?
//     This is the question "how long is the same moment when the reading tab is not idle".
//
// usage: node lag.mjs <chromium|shell>
import { createServer } from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const which = process.argv[2] ?? "chromium";
const exe = which === "shell" ? "/opt/pw-browsers/chromium_headless_shell" : "/opt/pw-browsers/chromium";
const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>probe</title><button id=b style='position:fixed;left:0;top:0;width:200px;height:200px'>b</button>"));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
console.log(`browser: ${which} ${browser.version()}`);
const context = await browser.newContext();
const writer = await context.newPage();
const reader = await context.newPage();
await writer.goto(origin);
await reader.goto(origin);

// A. idle reader
for (const size of [200, 2_000, 20_000, 100_000, 500_000]) {
  await reader.evaluate(() => {
    window.lags = [];
    window.onstorage = (e) => {
      if (e.key !== "lag") return;
      const sent = Number(e.newValue.split(":")[0]);
      window.lags.push(performance.timeOrigin + performance.now() - sent);
    };
  });
  const N = size >= 100_000 ? 150 : 400;
  await writer.evaluate(
    async ({ size, N }) => {
      const pad = "x".repeat(size);
      for (let i = 0; i < N; i++) {
        localStorage.setItem("lag", `${performance.timeOrigin + performance.now()}:${i}:${pad}`);
        await new Promise((r) => setTimeout(r, 12 + Math.random() * 10));
      }
    },
    { size, N },
  );
  await new Promise((r) => setTimeout(r, 300));
  const lags = (await reader.evaluate(() => window.lags)).sort((a, b) => a - b);
  const q = (p) => lags[Math.min(lags.length - 1, Math.floor(p * lags.length))].toFixed(1);
  console.log(`A idle reader  size ${String(size).padStart(6)}  n ${lags.length}/${N}  median ${q(0.5)} ms  p95 ${q(0.95)}  p99 ${q(0.99)}  max ${lags[lags.length - 1].toFixed(1)}`);
}

// B. busy reader
for (const busy of [50, 200, 1000, 2500]) {
  let stale = { timer: 0, message: 0, press: 0, microtask: 0 };
  const TRIALS = 12;
  for (let t = 0; t < TRIALS; t++) {
    await writer.evaluate(() => localStorage.setItem("busy", "before"));
    await reader.waitForFunction(() => localStorage.getItem("busy") === "before");
    await reader.evaluate((busy) => {
      window.saw = {};
      document.getElementById("b").onmousedown = () => (window.saw.press = localStorage.getItem("busy"));
      const ch = new MessageChannel();
      ch.port1.onmessage = () => (window.saw.message = localStorage.getItem("busy"));
      // the long task starts 60 ms from now, so that the driver's calls below are already on their way
      setTimeout(() => {
        setTimeout(() => (window.saw.timer = localStorage.getItem("busy")), 0);
        ch.port2.postMessage(1);
        const until = performance.now() + busy;
        while (performance.now() < until);
        Promise.resolve().then(() => (window.saw.microtask = localStorage.getItem("busy")));
      }, 60);
    }, busy);
    await new Promise((r) => setTimeout(r, 80)); // the reader is now inside its long task
    await writer.evaluate(() => localStorage.setItem("busy", "after"));
    const press = reader.mouse.click(50, 50); // arrives while the reader is busy
    await press;
    await new Promise((r) => setTimeout(r, 100));
    const saw = await reader.evaluate(() => window.saw);
    for (const k of Object.keys(stale)) if (saw[k] === "before") stale[k]++;
    if (saw.press === undefined) stale.press = NaN;
  }
  console.log(`B reader busy ${String(busy).padStart(4)} ms, write made ~20 ms into it: read the OLD value in  microtask ${stale.microtask}/${TRIALS}  timer ${stale.timer}/${TRIALS}  message ${stale.message}/${TRIALS}  mouse press ${stale.press}/${TRIALS}`);
}
await browser.close();
server.close();
