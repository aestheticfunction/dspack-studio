// The four places, at desktop width and at 390 px, for both sites: the screenshots of the designer's reading.
// The redesigned artifact, served locally; `/api/models` answers as each site's Worker does. No model is called.
//
//   pnpm --filter composer build:experimental
//   PORT=3316 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs &
//   node <this file> http://localhost:3316 <output directory>          (from the repository's root)
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const { mkdirSync } = require("node:fs");

const [base, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const SITES = {
  public: { models: ["scripted"] },
  pilot: { models: ["scripted", "hosted-ai"], hosted: { available: true, model: "anthropic/claude-haiku-4.5", label: "Claude Haiku 4.5", until: Date.now() + 3_600_000 } },
};
const SIZES = { desktop: { width: 1440, height: 900 }, "390": { width: 390, height: 844 } };

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  for (const [site, answer] of Object.entries(SITES)) {
    for (const [size, viewport] of Object.entries(SIZES)) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: "reduce", baseURL: base });
      const page = await context.newPage();
      await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
      await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
      await page.route(/^http:\/\/localhost:8787/, (route) => route.abort());
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
      const shot = (name, options = {}) => page.screenshot({ path: `${out}/${site}-${size}-${name}.png`, ...options });
      await page.goto("/");
      await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
      await page.locator(".ph-hero__note").scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200); // The showcase's picture draws itself.
      await shot("1-start");
      await page.getByTestId("new-project-open").click();
      await page.getByTestId("new-project-name").fill("Team");
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.getByTestId("build-frame").waitFor();
      for (const [kind, box, n] of [["screen", "build-prompt", "2-new-screen"], ["flow", "build-flow-goal", "3-new-journey"]]) {
        if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
        await page.getByTestId("bw-new").click();
        await page.getByTestId(`build-kind-${kind}`).click();
        await page.getByTestId(box).waitFor();
        await page.waitForTimeout(1200);
        await shot(n);
        await page.getByTestId("build-new-cancel").click();
      }
      // At 390 px the list, opened to reach New…, is still open behind the closed dialog.
      if (await page.locator(".bw-scrim").isVisible()) await page.keyboard.press("Escape");
      await page.locator(".bw-scrim").waitFor({ state: "hidden" });
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("page-visits").waitFor();
      await page.getByTestId("hosted-sends").filter({ hasText: /\w/ }).waitFor();
      await page.waitForTimeout(500);
      await shot("4-settings", { fullPage: true });
      console.log(`${site} ${size}: done`);
      await context.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
