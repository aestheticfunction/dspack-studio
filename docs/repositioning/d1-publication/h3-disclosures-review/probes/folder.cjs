// The routes of a project opened from a folder, against the REAL local agent and a copy of the repository's demo
// project, with the hosted model and both local model servers stubbed. OLLAMA_URL is unset and Ollama is set up in
// Settings at SETTINGS, so the agent's own address and the one in Settings differ.
//   node folder.cjs <composer url>      (from the repository root)
const { createServer } = require("node:http"); const { spawn } = require("node:child_process");
const { readFileSync, cpSync, mkdtempSync } = require("node:fs"); const { tmpdir } = require("node:os"); const { join } = require("node:path");
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const contract = JSON.parse(readFileSync("apps/composer/demo-project/acme-ui.dspack.json", "utf8"));
const got = [];
const model = (name, port, list) => new Promise((up) => { const s = createServer(async (q, r) => { const c = []; for await (const x of q) c.push(x); r.setHeader("content-type", "application/json");
  if (q.url === "/api/tags") return r.end(JSON.stringify({ models: list.map((n) => ({ name: n })) })); if (q.url === "/v1/models") return r.end(JSON.stringify({ data: list.map((id) => ({ id })) }));
  const b = JSON.parse(Buffer.concat(c).toString() || "{}"); got.push(`${name}, model ${b.model}`); const content = JSON.stringify(contract.examples[0].surface);
  r.end(JSON.stringify(q.url.startsWith("/v1") ? { model: b.model, choices: [{ message: { role: "assistant", content } }] } : { model: b.model, message: { role: "assistant", content }, done: true })); }); s.listen(port, "127.0.0.1", () => up(s)); });
(async () => {
  const servers = [await model("Ollama at the agent's own address", 11434, ["a"]), await model("Ollama at the address in Settings", 18435, ["a"]), await model("OpenAI-compatible at the address in Settings", 18436, ["m"])];
  const env = { ...process.env, PORT: "8787", ANTHROPIC_API_KEY: "not-a-key" }; delete env.OLLAMA_URL; delete env.OLLAMA_HOST;
  const agent = spawn("node_modules/.bin/tsx", ["src/server.ts"], { cwd: "apps/agent", env, stdio: "ignore", detached: true });
  for (let i = 0; i < 100; i++) { try { if ((await fetch("http://localhost:8787/")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
  const browser = await chromium.launch(); let bad = 0;
  const STORED = { ollama: { baseUrl: "http://localhost:18435", model: "a" }, openai: { baseUrl: "http://localhost:18436/v1", model: "m" } };
  const intent = contract.examples[0].intent;
  try {
    for (const [own, chosen] of [["hosted-ai", "hosted-ai"], ["hosted-ai", "ollama:a"], ["ollama:a", "ollama:a"], ["ollama:a", "hosted-ai"], ["ollama:a", "scripted"], ["ollama:a", "openai:m"], ["openai:m", "openai:m"], ["openai:m", "hosted-ai"], ["openai:m", "ollama:a"]]) {
      const root = mkdtempSync(join(tmpdir(), "h3-review-")); cpSync("apps/composer/demo-project", root, { recursive: true });
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", baseURL: process.argv[2] }); const page = await context.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
      await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3.6e6 } }) }));
      await page.route("**/api/propose", (r) => { got.push("the hosted model"); const p = JSON.parse(r.request().postData()); const json = "$defs" in (p.jsonSchema ?? {}) ? contract.examples[0].surface : { intent, restated: "A screen.", feasible: true, reason: "fits" }; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ json, raw: "", model: "m", usage: null, calls: [] }) }); });
      await page.addInitScript((p) => { localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); if (!localStorage.getItem("composer.providers.v1")) localStorage.setItem("composer.providers.v1", JSON.stringify(p)); }, { ...STORED, active: own });
      await page.goto("/"); await page.locator('[data-testid="app-bar"][data-settled="true"]').waitFor();
      await page.getByTestId("new-project-open").click(); await page.getByTestId("new-source-connect").click(); await page.getByTestId("new-project-connect").click(); await page.getByTestId("project-path").fill(root); await page.getByTestId("connect").click(); await page.getByTestId("build-frame").waitFor({ timeout: 20000 });
      const openNew = async () => { await page.getByTestId("bw-new").click(); await page.getByTestId("build-kind-screen").click(); };
      const settle = async (was) => { for (let i = 0; i < 40 && got.length === was; i++) await page.waitForTimeout(100); await page.waitForTimeout(400); return [...new Set(got.slice(was))].join(" + ") || "no model"; };
      await openNew(); const first = await page.getByTestId("new-sends").innerText(); await page.getByTestId("build-prompt").fill("a screen"); let was = got.length; await page.getByTestId("build-run").click(); await page.getByTestId("bw-try-again").waitFor({ timeout: 15000 }); const firstWent = await settle(was);
      if (chosen !== own) { await openNew(); await page.getByTestId("build-model").selectOption(chosen); await page.getByTestId("build-new-cancel").click(); await page.getByTestId("nav-settings").click(); await page.getByTestId("nav-build").click(); await page.getByTestId("bw-unkept-1").click(); }
      const said = await page.getByTestId("follow-sends").innerText(); was = got.length; await page.getByTestId("bw-try-again").click(); const went = await settle(was);
      const claim = (t) => t.includes("nothing is sent to a model") ? "no model" : t.includes("provider’s servers") ? "the hosted model" : t.includes("agent’s own address") ? "Ollama at the agent's own address" : t.includes("The key you enter") ? "OpenAI-compatible at the address in Settings" : "Ollama at the address in Settings";
      const named = /uses? (\S+?)[.,] /.exec(said)?.[1]; const ok = went.startsWith(claim(said)) && (!named || went === "no model" || went.endsWith(`model ${named}`)) && firstWent.startsWith(claim(first)); if (!ok) bad++;
      console.log(`${ok ? "TRUE " : "FALSE"} a draft of ${own}, then ${chosen} chosen\n      first press: says ${claim(first)}; went to ${firstWent}\n      Try again:   says ${claim(said)}${named ? `, ${named}` : ""}; went to ${went}`);
      await context.close();
    }
  } finally { await browser.close(); process.kill(-agent.pid); servers.forEach((s) => s.close()); }
  console.log(`${bad} false`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
