// V1 evidence screenshots, from the repository root, with the artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/shots-v1.cjs http://localhost:3315 <outDir> after default,neutral-light
// Contexts: Projects, a project's Build (long name), its Compositions, the Sample. Desktop 1440 × 900, tablet
// 820 × 1180, phone 390 × 844, at a device scale factor of 2. Synthetic: /api is refused.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE, OUT, PREFIX, APPS = "default"] = process.argv.slice(2);
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  for (const appearance of APPS.split(",")) {
    for (const [w, h, tag] of [[1440, 900, "desktop"], [820, 1180, "tablet"], [390, 844, "phone"]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
      await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
      await page.goto(BASE + "/");
      await page.waitForSelector('[data-testid="new-project-name"]');
      if (appearance !== "default") {
        await page.getByTestId("nav-settings").click();
        await page.getByTestId(`theme-${appearance}`).click();
        await page.waitForSelector(`[data-testid="appearance-status"][data-ok="true"]`);
        await page.getByTestId("nav-projects").click();
        await page.waitForSelector('[data-testid="new-project-name"]');
      }
      await page.evaluate(() => document.fonts.ready);
      const shot = async (ctxName) => {
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${OUT}/${PREFIX}-${ctxName}-${tag}${appearance === "default" ? "" : "-" + appearance}.jpg`, type: "jpeg", quality: 82 });
      };
      if (appearance === "default") await shot("projects");
      await page.getByTestId("new-project-name").fill(LONG);
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.waitForSelector('[data-testid="nav-build"]');
      await shot("project-build");
      if (appearance === "default") {
        await page.getByTestId("nav-compositions").click();
        await page.waitForSelector('[data-testid="composition-library"]');
        await shot("project-compositions");
      }
      await page.getByTestId("nav-projects").click();
      await page.getByTestId("nav-library").click();
      await page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
      await page.locator('[data-project-canvas="composer"]').first().waitFor();
      await shot("sample");
      await ctx.close();
    }
  }
  await browser.close();
})();
