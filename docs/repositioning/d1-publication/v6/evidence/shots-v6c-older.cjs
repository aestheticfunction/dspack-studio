// The older pages of Design system (catalog table, rule editor, mapper, component page): sideways scroll at each width.
const { chromium } = require("playwright");
const BASE = "http://localhost:3315";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
    await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
    await page.goto(BASE + "/");
    await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-open").click();
    await page.getByTestId("new-project-name").fill("Billing");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-frame").waitFor();
    await page.getByTestId("nav-design-system").click();
    await page.getByTestId("ds-gallery").waitFor();
    const out = { gallery: await sideways(page) };
    for (const [id, name, ready] of [["ds-open-catalog-table", "catalog table", "blocks-catalog"], ["ds-open-rule-editor", "rule editor", "governance-summary"], ["ds-open-mapping", "mapper", null]]) {
      const rail = page.getByTestId("ds-rail");
      if (!(await rail.isVisible())) await page.getByTestId("ds-toggle-rail").click();
      const older = page.getByTestId("ds-older-pages");
      if (!(await older.evaluate((d) => d.open))) await older.locator("summary").click();
      await page.getByTestId(id).click();
      await page.getByTestId("place-older").waitFor();
      if (ready) await page.getByTestId(ready).waitFor();
      await page.waitForTimeout(800);
      out[name] = await sideways(page); await page.screenshot({ path: process.argv[2] + "/older-" + name.replace(/ /g, "-") + "-390.png", fullPage: false }); if (name !== "mapper") { await page.mouse.wheel(0, 700); await page.waitForTimeout(300); await page.screenshot({ path: process.argv[2] + "/older-" + name.replace(/ /g, "-") + "-390-b.png" }); await page.evaluate(() => scrollTo(0, 0)); }
      await page.getByTestId("place-older-back").click();
      await page.getByTestId("ds-frame").waitFor();
    }
    console.log(w, JSON.stringify(out));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
