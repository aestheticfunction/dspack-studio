// V6d survey: the sample's three destinations as they are, before V6d, run against the experimental build of main's
// code (bbffc92). Its light pass set only the browser's colour scheme, which Composer does not follow (its appearance is
// its own setting), so its light captures are dark; the record keeps the dark ones (screens-v6d/before/), as PNG to JPEG
// quality 82 at one CSS pixel per pixel. Usage: node shots-v6d-before.cjs <out folder> [base URL].
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = process.argv[3] || "http://localhost:3315";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
    for (const scheme of ["dark", "light"]) {
      if (w !== 1440 && scheme === "light") continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme });
      const page = await ctx.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
      await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
      await page.goto(BASE + "/");
      await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
      if (!(await page.getByTestId("nav-library").isVisible())) await page.getByTestId("nav-projects").click();
      await page.getByTestId("nav-library").click();
      await page.waitForSelector('[data-testid="app-bar"][data-context="sample"]');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/compositions-${w}-${scheme}.png`, fullPage: false });
      for (const seg of ["playground", "agents"]) {
        const b = page.getByTestId(`seg-${seg}`);
        if (await b.isVisible()) await b.click(); else { console.log("seg hidden", seg, w); continue; }
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${OUT}/${seg}-${w}-${scheme}.png`, fullPage: false });
        if (seg === "agents") await page.screenshot({ path: `${OUT}/${seg}-${w}-${scheme}-full.png`, fullPage: true });
      }
      await ctx.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
