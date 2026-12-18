// A6.3 ARCHITECTURE EVIDENCE ONLY. Shared by the experiments in this folder: launches the pre-installed Chromium and
// serves one blank page that loads the bundle of the application's real modules (../prototype/build.mjs) at
// http://localhost:4173, a secure context with its own real localStorage, IndexedDB and Web Locks.
// Nothing is installed and no network is used: every request is answered from memory.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
export const { chromium } = createRequire(import.meta.url)("playwright");
export const here = path.dirname(fileURLToPath(import.meta.url));
export const BUNDLE = process.env.A63_BUNDLE ?? "/tmp/claude-0/s/470327662434/scratchpad/a63/bundle/real.js";
export const ORIGIN = "http://localhost:4173";
const js = readFileSync(BUNDLE, "utf8");

export async function serve(context, origin = ORIGIN) {
  await context.route(`${origin}/**`, (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === "/real.js") return route.fulfill({ contentType: "text/javascript", body: js });
    return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><title>probe</title><script src='/real.js'></script>" });
  });
}
export async function tab(context, log, origin = ORIGIN) {
  const page = await context.newPage();
  page.on("pageerror", (e) => log?.(`[pageerror] ${String(e).slice(0, 300)}`));
  await page.goto(`${origin}/`);
  await page.waitForFunction(() => !!globalThis.real && !!globalThis.proto);
  return page;
}
/** A recorder: prints and keeps every line, then writes them beside the script. */
export function recorder(name) {
  const lines = [];
  const log = (...parts) => {
    const line = parts.map((p) => (typeof p === "string" ? p : JSON.stringify(p))).join(" ");
    lines.push(line);
    console.log(line);
  };
  const done = () => writeFileSync(path.join(here, `${name}.txt`), lines.join("\n") + "\n");
  return { log, done };
}
export const short = (s) => (typeof s === "string" && s.length > 16 ? `${s.slice(0, 12)}…` : s);
