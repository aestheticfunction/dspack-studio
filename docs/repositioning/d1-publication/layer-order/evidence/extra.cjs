const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  for (const [which, def] of [["before", "http://localhost:3323"], ["after", "http://localhost:3324"]]) {
    const ctx = await browser.newContext({ baseURL: def, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("/");
    await page.getByTestId("new-project").waitFor();
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-name").fill("P");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    await page.getByTestId("nav-preview").click();
    await page.getByTestId("registry-shadcn").click();
    for (const s of ["ex.expense-report-form", "ex.order-detail-summary"]) {
      await page.getByTestId(`surface-${s}`).click();
      await page.waitForTimeout(300);
      await page.mouse.move(0, 0);
      await page.locator('[data-project-canvas][data-design-system="shadcn"]').first().screenshot({ path: `${process.argv[2]}/${which}-default-1440-preview-${s}.png` });
    }
    await ctx.close();
  }
  await browser.close();
})();
