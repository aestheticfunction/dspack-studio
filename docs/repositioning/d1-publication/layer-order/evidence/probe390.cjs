const { chromium } = require("playwright");
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
(async () => {
  const browser = await chromium.launch();
  for (const [which, base] of [["before", "http://localhost:3321"], ["after", "http://localhost:3322"]]) {
    const ctx = await browser.newContext({ baseURL: base, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto("/");
    await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
    if ((await page.getByTestId("app-bar").getAttribute("data-context")) !== "sample") {
      if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").dispatchEvent("click");
      await page.getByTestId("nav-library").dispatchEvent("click");
    }
    const lib = page.getByTestId("composition-library");
    if ((await page.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await page.getByTestId("seg-compositions").click();
    if ((await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("open-corpus").click();
    await page.getByTestId("corpus").waitFor();
    await page.getByTestId("corpus-reference").selectOption("shadcn");
    await page.waitForFunction(() => { const s = document.querySelector('[data-testid="corpus-surface"]'); return s && !s.disabled && s.options.length > 3; });
    for (const s of ["ex.delete-project-confirmation", "ex.order-detail-summary"]) {
      await page.getByTestId("corpus-surface").selectOption(s);
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const cv = document.querySelector('[data-testid="corpus-canvas"]');
        const scrollers = [];
        for (let a = cv; a; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (a.scrollWidth > a.clientWidth + 1 && cs.overflowX !== "visible") scrollers.push(`${a.tagName.toLowerCase()}${a.dataset.testid ? "#" + a.dataset.testid : ""}.${(a.className || "").toString().split(" ")[0]} ${a.clientWidth}/${a.scrollWidth} ${cs.overflowX}`);
        }
        return { page: `${document.documentElement.clientWidth}/${document.documentElement.scrollWidth}`, canvas: Math.round(cv.getBoundingClientRect().width), scrollers };
      });
      console.log(which, s, JSON.stringify(r));
    }
    await page.getByTestId("corpus-surface").selectOption("ex.delete-project-confirmation");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${process.argv[2]}/${which}-exp-390-corpus-dpc-page.png` });
    await ctx.close();
  }
  await browser.close();
})();
