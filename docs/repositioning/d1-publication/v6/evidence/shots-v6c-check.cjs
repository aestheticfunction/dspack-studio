// The owner's V6c checks: Sonner (represented, forbidden by a rule for every screen), Astryx Dialog (drawn natively, no
// specimen), the gallery's note and Astryx's gallery after the corrections.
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
  const page = await ctx.newPage();
  await project(page, "shadcn");
  const sonner = page.getByTestId("inventory-sonner");
  await sonner.scrollIntoViewIfNeeded();
  await page.getByTestId("ds-gallery-note").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${OUT}/sonner-card-1440-dark.png` });
  await page.getByTestId("inventory-sonner").click();
  await page.getByTestId("ds-specimen-refusal").waitFor();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/sonner-page-1440-dark.png` });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page2 = await ctx2.newPage();
  await project(page2, "astryx");
  await page2.waitForTimeout(1600);
  await page2.screenshot({ path: `${OUT}/astryx-gallery-1440-dark.png` });
  await page2.getByTestId("inventory-dialog").click();
  await page2.getByTestId("ds-specimen-refusal").waitFor();
  await page2.waitForTimeout(1200);
  await page2.screenshot({ path: `${OUT}/astryx-dialog-1440-dark.png` });
  await ctx2.close();
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
