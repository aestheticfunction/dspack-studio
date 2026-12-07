const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const out = {};
  for (const [which, def] of [["before", "http://localhost:3323"], ["after", "http://localhost:3324"]]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(def + "/");
    await page.getByTestId("new-project").waitFor();
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-name").fill("P");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    await page.getByTestId("nav-preview").click();
    await page.getByTestId("registry-shadcn").click();
    const ids = (await page.locator('[data-testid^="surface-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid").replace("surface-", "")))).filter((id) => !id.startsWith("refused-"));
    for (const id of ids) {
      await page.getByTestId(`surface-${id}`).click();
      await page.waitForTimeout(250);
      const cv = page.locator('[data-project-canvas][data-design-system="shadcn"]').first();
      out[`${which}:${id}`] = { aria: await cv.ariaSnapshot(), html: await cv.evaluate((e) => e.innerHTML.replace(/ id="[^"]*"| aria-(labelledby|describedby|controls)="[^"]*"/g, "")) };
    }
    await page.close();
  }
  await browser.close();
  const ids = Object.keys(out).filter((k) => k.startsWith("before:")).map((k) => k.slice(7));
  let same = 0;
  for (const id of ids) {
    const a = out[`before:${id}`], b = out[`after:${id}`];
    const ok = a.aria === b.aria && a.html === b.html;
    if (ok) same++;
    console.log(`${id}: accessibility tree ${a.aria === b.aria ? "identical" : "DIFFERENT"}, markup ${a.html === b.html ? "identical" : "DIFFERENT"}`);
  }
  console.log(`${same} of ${ids.length} shadcn/ui reference surfaces: same accessibility tree and markup before and after`);
})();
