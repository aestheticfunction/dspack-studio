// V6d screens, local-only: the connected Publish tab against the local demonstration runner (loopback, synthetic,
// reset before each shot). Hotel results v4: approved for A2UI 0.9.1 only, published to concierge-test. 1x JPEG.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 });

async function reset() {
  const r = await fetch(`${HARNESS}/harness/v1/reset`, { method: "POST", headers: { "X-Composer-Harness": "1", Origin: HARNESS, "content-type": "application/json" }, body: "{}" });
  if (r.status !== 200) throw new Error(`reset ${r.status}`);
}

async function settle(page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60000 });
}

async function openV4(browser, w, h, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto(BASE + "/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  if (scheme === "light") {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
  }
  if ((await page.getByTestId("app-bar").getAttribute("data-context")) !== "sample") {
    if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").click();
    await page.getByTestId("nav-library").click();
    await page.waitForSelector('[data-testid="app-bar"][data-context="sample"]');
  }
  await page.getByTestId("version-status").waitFor();
  await settle(page);
  const lib = page.getByTestId("composition-library");
  const item = page.getByTestId("library-item-hotel-results");
  if ((await lib.getAttribute("data-library")) !== "open" || !(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await settle(page);
  const button = page.getByTestId("version-select");
  if ((await button.getAttribute("data-version")) !== "4") {
    if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
    await page.getByTestId("version-option-4").click();
  }
  await page.waitForSelector('[data-testid="version-select"][data-version="4"]');
  await settle(page);
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
  await page.getByTestId("connected-panel").waitFor();
  await page.waitForTimeout(800);
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();
  for (const [w, h, scheme] of [[1440, 900, "dark"], [1440, 900, "light"], [390, 844, "dark"], [390, 844, "light"]]) {
    await reset();
    const { ctx, page } = await openV4(browser, w, h, scheme);
    const sfx = scheme === "light" ? "-light" : "";
    await page.getByTestId("connected-approved-for").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shot(page, `06-connected-publish-${w}${sfx}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
