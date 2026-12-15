/**
 * Where the import's disclosure lands on screen (A6a.md section 6, D4): for each width, opens the Projects page, clicks
 * Import as a person would (Playwright scrolls it into view first, as a person must on a phone), imports a 0.1 file
 * with or without a populated compositions section, and prints the scroll position at the click and after Build
 * opens, and the notice's (or the experimental warning's) top and bottom edges in the viewport.
 *
 *   node measure.cjs <default|experimental> <baseURL> <0|1 (with compositions)>
 */
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const repo = join(__dirname, "../../../../../..");
const ref = (f) => JSON.parse(readFileSync(join(repo, "apps/composer/shadcn-v3-project", f), "utf8"));
const [build, base, withComp] = process.argv.slice(2);
function file(name) {
  const f = { composerProjectExport: "0.1", exportedAt: "2026-12-15T00:00:00.000Z", name, description: "", previewRegistry: "shadcn", contract: ref("shadcn-ui.dspack.json"), profile: ref("shadcn-v3.profile.json") };
  if (withComp === "1") f.compositions = { items: [{ definition: { id: "x" } }] };
  return f;
}
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[390, 844], [320, 640], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
    const page = await context.newPage();
    if (build === "experimental") {
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
    }
    await page.goto(base);
    await page.getByTestId("import-project").waitFor();
    const btn = await page.getByTestId("import-project").boundingBox();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
    const yBefore = await page.evaluate(() => window.scrollY);
    await chooser.setFiles({ name: "c.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file("Checkout copy"))) });
    await page.getByTestId("project-context").filter({ hasText: "Checkout copy" }).waitFor();
    await page.waitForTimeout(500);
    const id = build === "experimental" ? (withComp === "1" ? "notice-import-warning" : "notice") : "notice";
    const r = await page.evaluate((id) => { const el = document.querySelector(`[data-testid="${id}"]`); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; }, id);
    console.log(build, withComp, `${w}x${h}`, "importBtnTop", Math.round(btn.y), "scrollAtClick", yBefore, "scrollAfter", await page.evaluate(() => window.scrollY), id, JSON.stringify(r), "vh", h);
    await context.close();
  }
  await browser.close();
})();
