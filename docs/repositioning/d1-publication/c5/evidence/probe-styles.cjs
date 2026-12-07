const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const base = `http://127.0.0.1:${process.argv[2]}`;
  await page.route("**/api/**", (r) => (r.request().url().endsWith("/api/models") ? r.fulfill({ json: { models: ["scripted"] } }) : r.fulfill({ status: 503, body: "" })));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto(base + "/");
  await page.locator('[data-testid="app-bar"][data-settled="true"]').waitFor();
  if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").click();
  await page.getByTestId("nav-library").click();
  await page.locator('[data-testid="app-bar"][data-context="sample"]').waitFor();
  await page.waitForTimeout(1500);
  if ((await page.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await page.getByTestId("seg-compositions").click();
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("open-corpus").click();
  await page.getByTestId("corpus-reference").selectOption("shadcn");
  await page.getByTestId("corpus-surface").selectOption(process.argv[3] || "ex.notification-preferences");
  await page.waitForTimeout(800);
  const out = await page.getByTestId("corpus-canvas").evaluate((frame) => {
    const pick = (sel) => [...frame.querySelectorAll(sel)].slice(0, 2).map((el) => { const c = getComputedStyle(el); return { sel, cls: el.className.slice(0, 80), bg: c.backgroundColor, bc: c.borderTopColor, bw: c.borderTopWidth, bs: c.borderTopStyle, w: c.width, h: c.height, shadow: c.boxShadow.slice(0, 60) }; });
    const vars = getComputedStyle(frame);
    return { vars: ["--primary", "--input", "--border", "--background", "--ring", "--color-primary", "--tw-border-style"].map((v) => `${v}=${vars.getPropertyValue(v)}`), rows: [...pick('[data-slot="switch"]'), ...pick('[data-slot="switch-thumb"]'), ...pick('[data-slot="radio-group-item"]'), ...pick('[data-slot="checkbox"]'), ...pick('[data-slot="textarea"]'), ...pick("select"), ...pick('[data-slot="separator"]')] };
  });
  console.log(JSON.stringify(out, null, 1));
  await page.getByTestId("corpus-canvas").screenshot({ path: process.argv[4] || "/dev/null" });
  await browser.close();
})();
