// V1 measurements: the header (before) or the application bar (after), on a built experimental artifact.
// From the repository root (so that playwright resolves), with the artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/measure-bar.cjs http://localhost:3315 after after.json
// Ten window sizes; Projects, a project with the long and the short name, and the Sample. Synthetic: /api is refused.
const { chromium } = require("playwright");
const [BASE, LABEL, OUT] = process.argv.slice(2);
const LONG = "Northwind Benefits Enrollment — Employee Self-Service";
const SHORT = "Leave";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const SIZES = [[1920, 1080], [1440, 900], [1400, 900], [1366, 768], [1360, 768], [1280, 800], [1024, 768], [820, 1180], [390, 844], [320, 640]];
const DEST = ["build", "compositions", "preview", "surfaces", "flows", "inventory", "governance", "validate"];
(async () => {
  const browser = await chromium.launch();
  const rows = [];
  const metrics = (page) =>
    page.evaluate((DEST) => {
      const h = document.querySelector('[data-testid="app-bar"]') || document.querySelector("header.af-top");
      const r = h.getBoundingClientRect();
      const tops = DEST.map((d) => document.querySelector(`[data-testid="nav-${d}"]`)).filter(Boolean).map((e) => Math.round(e.getBoundingClientRect().top));
      const chip = document.querySelector('[data-testid="project-context"]');
      const kept = document.querySelector('[data-testid="scope-label"]');
      const frame = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)');
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
      return {
        height: Math.round(r.height),
        rows: h.dataset.rows ?? null,
        compact: h.dataset.compact ?? "",
        position: getComputedStyle(h).position,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        destRows: new Set(tops).size,
        chipWidth: chip ? Math.round(chip.getBoundingClientRect().width) : null,
        keptVisible: vis(kept),
        projectsVisible: vis(document.querySelector('[data-testid="nav-projects"]')),
        frameTop: frame ? Math.round(frame.getBoundingClientRect().top) : null,
        // How far the device marker's text is cut by a clipping box (0: drawn whole).
        keptCut: (() => {
          if (!kept) return null;
          const t = kept.querySelector(".ab-chip__scope, .cl-head__scope") ?? kept;
          const right = t.getBoundingClientRect().right;
          let cut = 0;
          for (let a = t.parentElement; a && a !== document.body && !a.matches("header"); a = a.parentElement)
            if (getComputedStyle(a).overflowX !== "visible") cut = Math.max(cut, right - a.getBoundingClientRect().right);
          return Math.round(cut);
        })(),
      };
    }, DEST);
  for (const [w, hgt] of SIZES) {
    for (const [nk, name] of [["long", LONG], ["short", SHORT]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: hgt } });
      const page = await ctx.newPage();
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
      await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
      await page.goto(BASE + "/");
      await page.waitForSelector('[data-testid="new-project-name"]');
      await page.evaluate(() => document.fonts.ready);
      if (nk === "long") rows.push({ label: LABEL, width: w, height: hgt, context: "projects", name: "", ...(await metrics(page)) });
      await page.getByTestId("new-project-name").fill(name);
      await page.getByTestId("new-source-shadcn").click();
      await page.getByTestId("new-project-create").click();
      await page.waitForSelector('[data-testid="nav-build"]');
      await page.waitForTimeout(300);
      rows.push({ label: LABEL, width: w, height: hgt, context: "project", name: nk, ...(await metrics(page)) });
      if (nk === "long") {
        // The Sample, from Projects.
        await page.getByTestId("nav-projects").click();
        await page.getByTestId("nav-library").click();
        await page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
        await page.locator('[data-project-canvas="composer"]').first().waitFor();
        await page.waitForTimeout(300);
        rows.push({ label: LABEL, width: w, height: hgt, context: "sample", name: "", ...(await metrics(page)) });
      }
      await ctx.close();
    }
  }
  require("fs").writeFileSync(OUT, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log([r.label, r.width, r.context, r.name, r.height, r.rows, r.compact, r.position, r.overflowX, r.destRows, r.chipWidth, r.keptVisible, r.keptCut, r.frameTop].join("\t"));
  await browser.close();
})();
