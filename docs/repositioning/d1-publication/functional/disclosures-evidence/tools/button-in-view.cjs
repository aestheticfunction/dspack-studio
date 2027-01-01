// Where each dialog's main button ends, on a 390 px phone at two heights, for a pilot session and a local model.
// Run from the repository's root against a served artifact on port 3316, with CHROMIUM set (see shots.cjs).
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const pilot = { models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3600000 } };
const local = { models: ["scripted"] };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  for (const [who, answer, providers] of [["pilot", pilot, null], ["ollama", local, { ollama: { baseUrl: "http://localhost:11434", model: "qwen3:30b" }, openai: null, active: "ollama:qwen3:30b" }]]) {
    for (const height of [844, 667]) for (const tour of [false, true]) {
      const context = await browser.newContext({ viewport: { width: 390, height }, reducedMotion: "reduce", baseURL: "http://localhost:3316" });
      const page = await context.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
      await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
      await page.route(/^http:\/\/localhost:8787/, (r) => r.abort());
      if (!tour) await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
      if (providers) await page.addInitScript((p) => localStorage.setItem("composer.providers.v1", JSON.stringify(p)), providers);
      await page.goto("/");
      await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
      await page.getByTestId("new-project-open").click();
      await page.getByTestId("new-project-name").fill("Team");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.getByTestId("build-frame").waitFor();
      const out = [];
      for (const [kind, press] of [["screen", "build-run"], ["flow", "flow-plan-run"]]) {
        if (tour && kind === "screen") await page.getByTestId("build-tour-start").click();
        else {
          if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
          await page.getByTestId("bw-new").click();
          await page.getByTestId(`build-kind-${kind}`).click();
        }
        await page.getByTestId(press).waitFor();
        await page.waitForTimeout(900);
        const box = await page.getByTestId(press).boundingBox();
        out.push(`${kind}: button bottom ${Math.round(box.y + box.height)} of ${height}${box.y + box.height <= height ? "" : " OUT OF VIEW until scrolled"}`);
        await page.getByTestId("build-new-cancel").click();
      }
      console.log(`${who} 390x${height}${tour ? " first-run card" : ""} | ${out.join(" | ")}`);
      await context.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
