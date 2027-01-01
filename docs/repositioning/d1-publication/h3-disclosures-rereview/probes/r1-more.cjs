// R-1, what the first review's probes do not cover, against the REAL local agent with stub Ollama servers:
// each claim is held to one expected sentence AND one expected server; folder projects with nothing saved; New journey
// and Settings; an address typed and not saved, then saved while a draft is open; and a saved address elsewhere.
//   node r1-more.cjs <composer url>      (from the repository root)
const { createServer } = require("node:http"); const { spawn } = require("node:child_process");
const { readFileSync, cpSync, mkdtempSync } = require("node:fs"); const { tmpdir } = require("node:os"); const { join } = require("node:path");
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const surfaces = ["packages/contracts/shadcn-v3.dspack.json", "apps/composer/demo-project/acme-ui.dspack.json"].map((f) => JSON.parse(readFileSync(f, "utf8")));
const SHADCN = surfaces[0].examples.find((e) => e.id === "ex.expense-report-form").surface, ACME = surfaces[1].examples[0].surface;
const OTHER = process.env.OTHER_HOST ?? "192.0.2.2"; let answer = SHADCN; const got = []; let bad = 0;
const ollama = (name, host, port) => new Promise((up, no) => { const s = createServer(async (q, r) => { const c = []; for await (const x of q) c.push(x); r.setHeader("content-type", "application/json"); if (q.url === "/api/tags") return r.end(JSON.stringify({ models: [{ name: "found-model" }] })); got.push(name); r.end(JSON.stringify({ model: "m", message: { role: "assistant", content: JSON.stringify(answer) }, done: true })); }); s.once("error", no); s.listen(port, host, () => up(s)); });
const AGENT = "agent's own (another computer)", SAVED = "saved, on this computer", FAR = "saved, on another computer", LOCAL = "localhost:11434";
const start = async (url) => { const env = { ...process.env, PORT: "8787" }; delete env.OLLAMA_HOST; delete env.OLLAMA_URL; if (url) env.OLLAMA_URL = url; const a = spawn("node_modules/.bin/tsx", ["src/server.ts"], { cwd: "apps/agent", env, stdio: "ignore", detached: true }); for (let i = 0; i < 100; i++) { try { if ((await fetch("http://localhost:8787/")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); } return a; };
const stop = async (a) => { process.kill(-a.pid); for (let i = 0; i < 50; i++) { try { await fetch("http://localhost:8787/"); } catch { return; } await new Promise((r) => setTimeout(r, 100)); } };
(async () => {
  const servers = [await ollama(AGENT, OTHER, 18434), await ollama(FAR, OTHER, 18437), await ollama(SAVED, "127.0.0.1", 18435), await ollama(LOCAL, "127.0.0.1", 11434)];
  const browser = await chromium.launch(); let agent = await start(`http://${OTHER}:18434`);
  const open = async (stored, folder) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", baseURL: process.argv[2] }); const page = await context.newPage(); answer = folder ? ACME : SHADCN;
    await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
    await page.addInitScript((p) => { localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); if (p && !localStorage.getItem("composer.providers.v1")) localStorage.setItem("composer.providers.v1", JSON.stringify(p)); }, stored ?? null);
    await page.goto("/"); await page.locator('[data-testid="app-bar"][data-settled="true"]').waitFor(); await page.getByTestId("new-project-open").click();
    if (folder) { const root = mkdtempSync(join(tmpdir(), "h3-r1-")); cpSync("apps/composer/demo-project", root, { recursive: true }); await page.getByTestId("new-source-connect").click(); await page.getByTestId("new-project-connect").click(); await page.getByTestId("project-path").fill(root); await page.getByTestId("connect").click(); }
    else { await page.getByTestId("new-project-name").fill("T"); await page.getByTestId("new-source-shadcn").click(); await page.getByTestId("new-project-create").click(); }
    await page.getByTestId("build-frame").waitFor({ timeout: 20000 }); return { page, context };
  };
  const claimOf = (t) => t.includes("to Ollama at the agent’s own address, which may not be the one in Settings") ? "the agent's own" : t.includes("to the address in Settings") ? "Settings" : "?";
  const says = (what, text, want, went, server) => { const claim = claimOf(text), ok = claim === want && (went === undefined || went === server) && text.includes("If the model there runs on this computer") && !/nothing leaves|on your machine/.test(text); if (!ok) bad++; console.log(`${ok ? "TRUE " : "FALSE"} ${what}: says ${claim}${went === undefined ? "" : `; went to ${went}`}`); };
  const settle = async (page, was) => { for (let i = 0; i < 60 && got.length === was; i++) await page.waitForTimeout(100); await page.waitForTimeout(400); return [...new Set(got.slice(was))].join(" + ") || "nothing"; };
  const openNew = async (page, kind = "screen") => { await page.getByTestId("bw-new").click(); await page.getByTestId(kind === "screen" ? "build-kind-screen" : "build-kind-flow").click(); };
  const said = (page, id) => page.getByTestId(id).innerText();
  const round = async (page, want, server) => {
    await openNew(page, "journey"); await page.getByTestId("build-model").selectOption("ollama:found-model"); says("  New journey", await said(page, "new-sends"), want); await page.getByTestId("build-new-cancel").click();
    await openNew(page); let t = await said(page, "new-sends"); await page.getByTestId("build-prompt").fill("a screen"); let was = got.length; await page.getByTestId("build-run").click(); await page.getByTestId("bw-try-again").waitFor({ timeout: 15000 }); says("  New screen", t, want, await settle(page, was), server);
    await follow(page, want, server); };
  const follow = async (page, want, server) => { let t = await said(page, "follow-sends"), was = got.length; await page.getByTestId("bw-try-again").click(); says("  Try again", t, want, await settle(page, was), server);
    await page.getByTestId("bw-change-prompt").waitFor(); t = await said(page, "follow-sends"); was = got.length; await page.getByTestId("bw-change-prompt").fill("shorter"); await page.getByTestId("build-refine").click(); says("  Change it", t, want, await settle(page, was), server); };
  const settings = async (page, saved) => { await page.getByTestId("nav-settings").click(); const t = await said(page, "local-sends"), field = await page.getByTestId("ollama-url").inputValue(); const ok = saved ? t.includes("to the address set below") && !t.includes("agent’s own") : t.includes("No Ollama address is saved, so an Ollama model is reached at the agent’s own address, which may not be the one shown below.") && !t.includes("to the address set below"); if (!ok) bad++; console.log(`${ok ? "TRUE " : "FALSE"}   Settings (field: ${field || "blank"}): ${saved ? "the address set below" : "no address saved; the agent's own"}`); };
  try {
    console.log("== A folder project, nothing saved, OLLAMA_URL elsewhere"); let o = await open(undefined, true); await round(o.page, "the agent's own", AGENT); await settings(o.page, false); await o.context.close();
    console.log("== A folder project, an address saved"); o = await open({ ollama: { baseUrl: "http://localhost:18435", model: "found-model" }, openai: null, active: "scripted" }, true); await round(o.page, "Settings", SAVED); await settings(o.page, true); await o.context.close();
    console.log("== A browser project: nothing saved, then typed, then saved while the draft is open"); o = await open(); const { page } = o; await round(page, "the agent's own", AGENT); await settings(page, false);
    await page.getByTestId("ollama-url").fill("http://localhost:18435"); await page.getByTestId("ollama-test").click(); await page.getByTestId("ollama-model-found-model").waitFor(); const typed = await said(page, "local-sends"); if (!typed.includes("No Ollama address is saved")) bad++; console.log(`${typed.includes("No Ollama address is saved") ? "TRUE " : "FALSE"}   typed and tested, not saved: Settings still says none is saved`);
    await page.getByTestId("nav-build").click(); await page.locator('[data-testid^="bw-unkept-"]').first().click(); await follow(page, "the agent's own", AGENT);
    await page.getByTestId("nav-settings").click(); await page.getByTestId("ollama-url").fill("http://localhost:18435"); await page.getByTestId("ollama-test").click(); await page.getByTestId("ollama-model-found-model").click(); await settings(page, true);
    await page.getByTestId("nav-build").click(); await page.locator('[data-testid^="bw-unkept-"]').first().click(); console.log("   (saved now)"); await follow(page, "Settings", SAVED); await o.context.close();
    await stop(agent); agent = await start(undefined);
    console.log("== A saved address on another computer, the agent's default local"); o = await open({ ollama: { baseUrl: `http://${OTHER}:18437`, model: "found-model" }, openai: null, active: "ollama:found-model" }); await round(o.page, "Settings", FAR); await settings(o.page, true); await o.context.close();
    console.log("== Nothing saved, the agent's default local"); o = await open(); await round(o.page, "the agent's own", LOCAL); await settings(o.page, false); await o.context.close();
  } finally { await browser.close(); await stop(agent); servers.forEach((s) => s.close()); }
  console.log(`${bad} false`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
