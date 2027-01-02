// Where a request really goes, against the REAL local agent (apps/agent), with every model server a stub that records.
// Nothing outside this machine is called. The agent is started with OLLAMA_URL set to OTHER, a server at this
// container's own network address: it stands for "another computer" in the page's words.
//
//   node real-agent.cjs <composer url> <agent's OLLAMA_URL or "unset">      (from the repository root)
const { createServer } = require("node:http");
const { spawn } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const [url, ollamaUrl] = process.argv.slice(2);
const surface = JSON.parse(readFileSync("packages/contracts/shadcn-v3.dspack.json", "utf8")).examples.find((e) => e.id === "ex.expense-report-form").surface;
const got = [];
/** An Ollama that lists `models` and answers every chat with a screen that passes. */
const ollama = (name, host, port, models) =>
  new Promise((up) => {
    const s = createServer(async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      res.setHeader("content-type", "application/json");
      if (req.url === "/api/tags") return res.end(JSON.stringify({ models: models.map((m) => ({ name: m })) }));
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      got.push({ server: name, at: `http://${host}:${port}`, path: req.url, model: body.model, text: JSON.stringify(body) });
      res.end(JSON.stringify({ model: body.model, message: { role: "assistant", content: JSON.stringify(surface) }, done: true, prompt_eval_count: 1, eval_count: 1 }));
    });
    s.listen(port, host, () => up(s));
  });
(async () => {
  const other = new URL(ollamaUrl === "unset" ? "http://127.0.0.1:11434" : ollamaUrl);
  const servers = [await ollama(ollamaUrl === "unset" ? "this computer, :11434" : "OTHER COMPUTER", other.hostname, Number(other.port), ["found-model"])];
  if (ollamaUrl !== "unset") servers.push(await ollama("this computer, :11434", "127.0.0.1", 11434, ["home-model"]));
  const env = { ...process.env, PORT: "8787" };
  delete env.OLLAMA_URL; delete env.OLLAMA_HOST;
  if (ollamaUrl !== "unset") env.OLLAMA_URL = ollamaUrl;
  const agent = spawn("node_modules/.bin/tsx", ["src/server.ts"], { cwd: "apps/agent", env, stdio: "ignore", detached: true });
  for (let i = 0; i < 100; i++) { try { if ((await fetch("http://localhost:8787/")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
  const browser = await chromium.launch();
  const fails = [];
  try {
    const open = async (providers) => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", baseURL: url });
      const page = await context.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
      await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) })); // public Composer, hosted AI off
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
      if (providers) await page.addInitScript((p) => localStorage.getItem("composer.providers.v1") || localStorage.setItem("composer.providers.v1", JSON.stringify(p)), providers);
      await page.goto("/");
      await page.locator('[data-testid="app-bar"][data-settled="true"]').waitFor();
      await page.getByTestId("new-project-open").click();
      await page.getByTestId("new-project-name").fill("Team");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.getByTestId("build-frame").waitFor();
      return { page, context };
    };
    const openNew = async (page) => { await page.getByTestId("bw-new").click(); await page.getByTestId("build-kind-screen").click(); };
    const settingsShows = async (page) => {
      await page.getByTestId("nav-settings").click();
      const v = await page.getByTestId("ollama-url").inputValue();
      await page.getByTestId("nav-build").click();
      return v;
    };
    const check = (what, said, shows, hit) => {
      const names = said.includes("the address in Settings") && !said.includes("which may not be the one in Settings");
      const went = [...new Set(hit.map((g) => `${g.at} (${g.server}), ${g.model}`))];
      const ok = !names || hit.every((g) => g.at.replace("127.0.0.1", "localhost") === shows.replace("127.0.0.1", "localhost"));
      if (!ok) fails.push(what);
      console.log(`\n${ok ? "TRUE " : "FALSE"} ${what}\n   the page says:   ${said}\n   Settings shows:  ${shows}\n   it went to:      ${went.join("; ") || "nothing"}${hit.length ? `\n   the request was in it: ${hit.some((g) => g.text.includes("MY-OWN-WORDS"))}` : ""}`);
    };
    for (const [name, providers] of [["no local provider was ever set up in Settings", undefined], ["Ollama was set up in Settings, at localhost", { ollama: { baseUrl: "http://localhost:11434", model: "home-model" }, openai: null, active: "scripted" }], ["Ollama was set up in Settings with the address left blank (the agent then tries its own)", { ollama: { baseUrl: "", model: "found-model" }, openai: null, active: "scripted" }]]) {
      console.log(`\n== ${name}; the model is then chosen in New…'s own menu ==`);
      const { page, context } = await open(providers);
      const shows = await settingsShows(page);
      await openNew(page);
      const offered = await page.getByTestId("build-model").locator("option").allInnerTexts();
      console.log(`   New… offers: ${offered.join(" | ")}`);
      await page.getByTestId("build-model").selectOption("ollama:found-model");
      await page.getByTestId("build-prompt").fill("MY-OWN-WORDS an expense report form");
      let said = await page.getByTestId("new-sends").innerText();
      let was = got.length;
      await page.getByTestId("build-run").click();
      await page.locator('[data-testid="build-turn-1"][data-state="passed"]').waitFor({ timeout: 20000 });
      check("New screen, Draft it", said, shows, got.slice(was));
      said = await page.getByTestId("follow-sends").innerText();
      was = got.length;
      await page.getByTestId("bw-try-again").click();
      await page.getByTestId("bw-unkept-2").waitFor();
      await page.waitForTimeout(500);
      check("Try again on that draft", said, shows, got.slice(was));
      await page.getByTestId("bw-unkept-1").click().catch(() => {});
      await page.waitForTimeout(300);
      await page.getByTestId("nav-build").click();
      await page.locator('[data-testid^="bw-unkept-"]').first().click();
      said = await page.getByTestId("follow-sends").innerText();
      was = got.length;
      await page.getByTestId("bw-change-prompt").fill("MY-OWN-WORDS shorter title");
      await page.getByTestId("build-refine").click();
      for (let i = 0; i < 60 && got.length === was; i++) await page.waitForTimeout(100);
      check("Change it on that draft", said, shows, got.slice(was));
      await context.close();
      const o = await open(providers ? { ...providers, active: "ollama:found-model" } : { ollama: null, openai: null, active: "ollama:found-model" });
      await o.page.locator('[data-testid^="bw-home-journey-"]').first().click();
      said = await o.page.getByTestId("outline-sends").innerText();
      was = got.length;
      await o.page.getByTestId("flow-plan-accept").click();
      for (let i = 0; i < 80 && got.length === was; i++) await o.page.waitForTimeout(100);
      check("A ready-made outline, Create the journey and draft its steps", said, shows, got.slice(was));
      await o.context.close();
    }
  } finally {
    await browser.close();
    process.kill(-agent.pid);
    servers.forEach((s) => s.close());
  }
  console.log(`\n${fails.length ? `${fails.length} FALSE: ${fails.join("; ")}` : "every sentence was true"}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
