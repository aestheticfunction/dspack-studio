// Astryx's gallery, a gap's page, shadcn/ui's Badge (variants the renderer draws alike) and the component Inspector.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = "http://localhost:3315";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
async function project(page, source) {
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
  await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  await page.goto(BASE + "/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(source === "shadcn" ? "Billing" : "Field ops");
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-frame").waitFor();
  await page.getByTestId("nav-design-system").click();
  await page.getByTestId("ds-gallery").waitFor();
}
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  let page = await ctx.newPage();
  await project(page, "astryx");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/astryx-gallery-1440-dark.png` });
  await page.getByTestId("inventory-selectable-card").click();
  await page.waitForSelector('[data-testid="ds-treatments"][data-compared="true"]', { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/astryx-selectable-card-1440-dark.png` });
  await page.close();
  page = await ctx.newPage();
  await project(page, "shadcn");
  await page.getByTestId("inventory-tooltip").click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/gap-tooltip-1440-dark.png` });
  await page.getByTestId("nav-inventory").click().catch(() => {});
  await page.getByTestId("ds-gallery").waitFor();
  await page.getByTestId("inventory-badge").click();
  await page.waitForSelector('[data-testid="ds-treatments"][data-compared="true"]', { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/badge-1440-dark.png` });
  await page.getByTestId("ds-technical").locator("summary").click();
  await page.getByTestId("ds-technical").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/badge-technical-1440-dark.png` });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
