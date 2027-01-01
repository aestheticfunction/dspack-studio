// When New… opens, before anything is pressed: is the line saying what is sent wholly on screen, and above the button
// that sends? The redesigned artifact served locally; `/api/models` as the pilot answers with a session, and a local
// model set in this browser on a public answer. No model is called.
//
//   PORT=3316 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs &
//   node <this file> http://localhost:3316          (from the repository's root; CHROMIUM may name the browser)
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const pilot = { models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3600000 } };
const SITES = [
  ["pilot, hosted", pilot, null],
  ["a local model", { models: ["scripted"] }, { ollama: { baseUrl: "http://localhost:11434", model: "qwen3:30b" }, openai: null, active: "ollama:qwen3:30b" }],
];
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  let failed = 0;
  let checked = 0;
  for (const [who, answer, providers] of SITES) {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 390, height: 667 }]) {
      for (const firstRun of [false, true]) {
        const context = await browser.newContext({ viewport, reducedMotion: "reduce", baseURL: process.argv[2] });
        const page = await context.newPage();
        await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
        await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
        await page.route(/^http:\/\/localhost:8787/, (r) => r.abort());
        if (!firstRun) await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
        if (providers) await page.addInitScript((p) => localStorage.setItem("composer.providers.v1", JSON.stringify(p)), providers);
        await page.goto("/");
        await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
        await page.getByTestId("new-project-open").click();
        await page.getByTestId("new-project-name").fill("Team");
        await page.getByTestId("new-source-shadcn").click();
        await page.getByTestId("new-project-create").click();
        await page.getByTestId("build-frame").waitFor();
        for (const [kind, press] of [["screen", "build-run"], ["flow", "flow-plan-run"]]) {
          if (firstRun && kind === "screen") await page.getByTestId("build-tour-start").click();
          else {
            if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
            await page.getByTestId("bw-new").click();
            await page.getByTestId(`build-kind-${kind}`).click();
          }
          await page.getByTestId(press).waitFor();
          await page.waitForTimeout(900);
          const line = await page.getByTestId("new-sends").boundingBox();
          const button = await page.getByTestId(press).boundingBox();
          const ok = !!line && !!button && line.y >= 0 && line.y + line.height <= button.y && button.y + button.height <= viewport.height;
          checked++;
          if (!ok) failed++;
          console.log(`${ok ? "ok  " : "NOT "} ${who} | ${viewport.width}x${viewport.height}${firstRun ? " first run" : ""} | New ${kind === "flow" ? "journey" : "screen"} | line ${Math.round(line.y)}-${Math.round(line.y + line.height)}, button ${Math.round(button.y)}-${Math.round(button.y + button.height)}`);
          await page.getByTestId("build-new-cancel").click();
        }
        await context.close();
      }
    }
  }
  console.log(`${checked - failed} of ${checked}: the line is wholly on screen, above the button, before anything is pressed`);
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
