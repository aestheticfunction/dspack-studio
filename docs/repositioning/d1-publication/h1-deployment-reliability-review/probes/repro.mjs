// Independent reproduction (reviewer's own harness). Runs the real pinned wrangler `deploy` against a loopback server
// that records every request ON THE WIRE itself, answering with the candidate's stand-in. Configs are read from git
// objects: the baseline's (eb54539a) and the candidate's (a9c5c57a). Nothing but 127.0.0.1 is reachable by the tool.
import { execFile, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const CAND = process.argv[2];
const { cloudflare } = await import(join(CAND, "apps/composer/worker/pilot/test/cloudflare.mjs"));
const strip = (t) => JSON.parse(t.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n"));
const show = (rev) => strip(execFileSync("git", ["-C", CAND, "show", `${rev}:wrangler.composer-pilot.jsonc`], { encoding: "utf8" }));
const dir = mkdtempSync(join(tmpdir(), "rv-"));
mkdirSync(join(dir, "assets")); writeFileSync(join(dir, "assets", "index.html"), "<!doctype html><title>x</title>");
const run = (file, args, opts) => new Promise((r) => execFile(file, args, { timeout: 150000, ...opts }, (e, so, se) => r({ code: e ? (e.code ?? 1) : 0, text: so + "\n" + se })));
const found = await run("npx", ["--yes", "--package", "wrangler@4.146.0", "--call", "command -v wrangler"], { cwd: dir });
const tool = found.text.split("\n").find((l) => l.endsWith("/wrangler")).trim();
const ver = await run(tool, ["--version"], { cwd: dir, env: { PATH: process.env.PATH, HOME: dir } });
console.log("tool:", ver.text.trim().split("\n").pop());
async function once(label, rev, worldOpts = {}) {
  const world = cloudflare(worldOpts); const wire = [];
  const server = createServer((req, res) => { const ch = []; req.on("data", (c) => ch.push(c)); req.on("end", async () => {
    const body = Buffer.concat(ch).toString("latin1");
    const r = await world.fetchImpl(req.url, { method: req.method, body });
    wire.push({ method: req.method, path: req.url.replace(/^.*?\/accounts\/[^/]+/, ""), status: r.status, auth: req.headers.authorization, body });
    res.writeHead(r.status, { "content-type": "application/json" }); res.end(await r.text()); }); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const c = show(rev); const file = join(dir, `${label}.json`);
  writeFileSync(file, JSON.stringify({ ...c, main: join(CAND, c.main), assets: { ...c.assets, directory: join(dir, "assets") } }));
  const env = { PATH: process.env.PATH, HOME: dir, CI: "1", NO_COLOR: "1", WRANGLER_SEND_METRICS: "false", CLOUDFLARE_API_TOKEN: "not-a-token", CLOUDFLARE_ACCOUNT_ID: "acct", CLOUDFLARE_API_BASE_URL: `http://127.0.0.1:${server.address().port}/client/v4`, HTTPS_PROXY: "http://127.0.0.1:9", HTTP_PROXY: "http://127.0.0.1:9", NO_PROXY: "127.0.0.1" };
  const r = await run(tool, ["deploy", "--config", file], { cwd: dir, env });
  await new Promise((d) => server.close(d));
  console.log(`\n=== ${label} (config of ${rev}; world ${JSON.stringify(worldOpts)})`);
  console.log("exit code:", r.code, "| new version live:", world.deployed, "| config names routes:", JSON.stringify(c.routes ?? null));
  console.log("writes on the wire:"); for (const w of wire.filter((w) => w.method !== "GET")) console.log(`  ${w.method} ${w.path.split("?")[0]} -> ${w.status}`);
  console.log("reads on the wire:"); for (const p of [...new Set(wire.filter((w) => w.method === "GET").map((w) => `${w.path} -> ${w.status}`))]) console.log("  GET", p);
  console.log("hostname-changing requests:", wire.filter((w) => w.method !== "GET" && /domains|routes/.test(w.path)).length);
  const err = r.text.split("\n").filter((l) => /ERROR|partially|failed|No access|not rolled back|Deployed|Uploaded|warn|WARN|dashboard/i.test(l)); console.log("tool said:\n  " + err.join("\n  "));
  const up = wire.find((w) => w.method === "POST" && w.path.split("?")[0].endsWith("/versions"));
  if (up) { const m = JSON.parse(/name="metadata"[^]*?\r\n\r\n([^]*?)\r\n--/.exec(up.body)[1]); console.log("upload metadata:", JSON.stringify({ bindings: m.bindings.map((b) => `${b.name}:${b.type}${b.text !== undefined ? "=" + JSON.stringify(b.text) : ""}`), keep_bindings: m.keep_bindings, migrations: m.migrations ?? null, keep_assets: m.keep_assets, compatibility_date: m.compatibility_date, observability: m.observability })); }
  return { r, wire, world };
}
await once("A-baseline-narrow-token", "eb54539a");
await once("B-candidate-narrow-token", "a9c5c57a");
await once("C-baseline-with-hostname-right", "eb54539a", { hostnames: true });
// Reviewer's extra worlds for the candidate config: does the tool, naming no hostname, try to REMOVE what it finds?
await once("D-candidate-world-has-extra-domain-and-route", "a9c5c57a", { domains: [{ id: "d1", zone_id: "z1", zone_name: "aesthetic-function.com", hostname: "pilot.aesthetic-function.com", service: "dspack-studio-composer-pilot", environment: "production", cert_id: "c1", previews_enabled: false, enabled: true }, { id: "d2", zone_id: "z1", zone_name: "aesthetic-function.com", hostname: "another.aesthetic-function.com", service: "dspack-studio-composer-pilot", environment: "production", cert_id: "c2", previews_enabled: false, enabled: true }], routes: [{ id: "r1", pattern: "aesthetic-function.com/pilot/*", zone_name: "aesthetic-function.com" }] });
