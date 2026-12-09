const { chromium } = require("playwright");
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const widths = () => ({ page: `${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}` });
(async () => {
  const browser = await chromium.launch();
  for (const [which, def, exp] of [["before", "http://localhost:3323", "http://localhost:3321"], ["after", "http://localhost:3324", "http://localhost:3322"]]) {
    // Default build, Preview.
    let ctx = await browser.newContext({ baseURL: def, viewport: { width: 390, height: 844 } });
    let page = await ctx.newPage();
    await page.goto("/");
    await page.getByTestId("new-project").waitFor();
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-name").fill("P");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    await page.getByTestId("nav-preview").click();
    await page.getByTestId("registry-shadcn").click();
    for (const s of ["ex.delete-project-confirmation", "ex.order-detail-summary", "ex.expense-report-form"]) {
      await page.getByTestId(`surface-${s}`).click();
      await page.waitForTimeout(300);
      console.log(which, "default preview", s, JSON.stringify(await page.evaluate(widths)));
    }
    await ctx.close();
    // Experimental, Build from the delete-project starter.
    ctx = await browser.newContext({ baseURL: exp, viewport: { width: 390, height: 844 } });
    page = await ctx.newPage();
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto("/");
    await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
    await page.getByTestId("nav-projects").dispatchEvent("click");
    await page.getByTestId("new-project-open").click();
    await page.getByTestId("new-project-name").fill("P");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    console.log(which, "exp build first-run", JSON.stringify(await page.evaluate(widths)));
    await page.getByTestId("starter-ex.delete-project-confirmation").click();
    await page.getByTestId("build-canvas-1").waitFor({ timeout: 30000 });
    await page.waitForTimeout(400);
    console.log(which, "exp build delete-project", JSON.stringify(await page.evaluate(widths)), await page.getByTestId("build-canvas-1").evaluate((e) => `${Math.round(e.getBoundingClientRect().width)} ${e.clientWidth}/${e.scrollWidth} ${getComputedStyle(e).overflowX}`));
    await page.getByTestId("build-canvas-1").screenshot({ path: `${process.argv[2]}/${which}-exp-390-build-dpc.png` });
    await ctx.close();
  }
  await browser.close();
})();
