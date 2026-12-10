// V6d screens: Agents and the Playground in the shell, at four widths, dark and light. 1x JPEG, as V6c's.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = process.argv[3] || "http://localhost:3315";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 });

async function open(browser, w, h, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto(BASE + "/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  if (scheme === "light") {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
  }
  if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").click();
  await page.getByTestId("nav-library").click();
  await page.waitForSelector('[data-testid="app-bar"][data-context="sample"]');
  await page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
  return { ctx, page };
}
async function drawn(page) {
  await page.waitForSelector('[data-testid="discovery-eligible-hotel-results-1"] [data-thumbnail-phase="drawn"]', { timeout: 20000 });
  await page.waitForTimeout(1200);
}

(async () => {
  const browser = await chromium.launch();
  const sizes = { 1440: 900, 1024: 768, 820: 1180, 390: 844 };
  for (const [w, schemes] of [[1440, ["dark", "light"]], [1024, ["dark"]], [820, ["dark"]], [390, ["dark", "light"]]]) {
    for (const scheme of schemes) {
      const sfx = scheme === "light" ? "-light" : "";
      const { ctx, page } = await open(browser, w, sizes[w], scheme);
      // Agents.
      await page.getByTestId("seg-agents").click();
      await drawn(page);
      await shot(page, `01-agents-${w}${sfx}`);
      if (w === 1440 && scheme === "dark") {
        // More open, after a resolution.
        await page.getByTestId("agents-more-hotel-results-1").click();
        await page.getByTestId("discovery-resolve-hotel-results-1").click();
        await page.waitForSelector('[data-testid="discovery-resolution"][data-ok="true"]');
        await page.getByTestId("agents-more-hotel-results-1").click();
        await page.waitForTimeout(300);
        await shot(page, `02-agents-more-${w}`);
        await page.keyboard.press("Escape");
        // Not yet.
        await page.getByTestId("agents-not-yet").scrollIntoViewIfNeeded();
        await page.waitForTimeout(800);
        await shot(page, `03-agents-not-yet-${w}`);
      }
      if (w === 390 && scheme === "dark") {
        await page.getByTestId("agents-not-yet").scrollIntoViewIfNeeded();
        await page.waitForTimeout(800);
        await shot(page, `03-agents-not-yet-${w}`);
      }
      // The Playground, choosing a task.
      await page.getByTestId("seg-playground").click();
      await page.waitForSelector('[data-testid="pg-task-reserve-hotel"]', { timeout: 20000 });
      await page.waitForTimeout(600);
      await shot(page, `04-playground-${w}${sfx}`);
      if (w === 1440 && scheme === "dark") {
        // A blocked task: its way out now names Compositions.
        await page.getByTestId("pg-task-convert-estimate").scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await shot(page, `05-playground-fix-in-compositions-${w}`);
      }
      await ctx.close();
    }
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
