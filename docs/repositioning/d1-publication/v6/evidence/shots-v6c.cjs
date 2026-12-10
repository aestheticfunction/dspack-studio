// Look at the Design system destination: four widths, light and dark, gallery, a component, Rules, Checks.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = "http://localhost:3315";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
async function project(page, source, scheme) {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
  await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  await page.goto(BASE + "/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  if (scheme === "light") {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
  }
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(source === "shadcn" ? "Billing" : "Field ops");
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-frame").waitFor();
  await page.getByTestId("nav-design-system").click();
  await page.getByTestId("ds-gallery").waitFor();
}
const settle = async (page) => { await page.waitForTimeout(1600); };
(async () => {
  const browser = await chromium.launch();
  const which = process.argv[3] ?? "all";
  for (const scheme of ["dark", "light"]) {
    for (const [w, h] of [[1440, 900], [1024, 768], [820, 1180], [390, 844]]) {
      if (which !== "all" && which !== `${w}`) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await project(page, "shadcn", scheme);
      await settle(page);
      await page.screenshot({ path: `${OUT}/gallery-${w}-${scheme}.png` });
      await page.getByTestId("inventory-button").click();
      await page.waitForSelector('[data-testid="ds-treatments"][data-compared="true"]', { timeout: 20000 });
      await settle(page);
      await page.screenshot({ path: `${OUT}/button-${w}-${scheme}.png` });
      const rail = page.getByTestId("ds-rail");
      if (!(await rail.isVisible())) await page.getByTestId("ds-toggle-rail").click();
      await page.getByTestId("nav-governance").click();
      await page.getByTestId("ds-intent-destructive-action").locator("summary").first().click();
      await settle(page);
      await page.screenshot({ path: `${OUT}/rules-${w}-${scheme}.png` });
      if (!(await rail.isVisible())) await page.getByTestId("ds-toggle-rail").click();
      await page.getByTestId("nav-validate").click();
      await page.getByTestId("run-validate").click();
      await settle(page);
      await page.screenshot({ path: `${OUT}/checks-${w}-${scheme}.png` });
      await ctx.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
