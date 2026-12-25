// The page scrolled to its foot, then "Delete it" pressed six times in place: does what stands under the finger change? node foot.mjs <sizes>
import { ACTING, DELETE, box, frames, held, launch, open, pick, seed } from "./lib.mjs";
const browser = await launch();
for (const size of (process.argv[2] ?? "1080x1920,1440x1600,1440x1200").split(",")) {
  const page = await open(browser, size), out = [];
  for (const id of ["flow.checkout", "flow.returns", "flow.long", "flow.empty"]) for (const own of [true, false]) {
    await seed(page); await pick(page, id);
    if (own) await page.getByTestId(`flow-edit-${id}`).click();
    await page.waitForTimeout(150);
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" })); await frames(page);
    const d = await box(page, DELETE(id));
    if (d.top < 100) { out.push(`${id} ${own ? "own editor" : ""}: "delete" out of view at the foot`); continue; }
    await page.mouse.click((d.left + d.right) / 2, (d.top + d.bottom) / 2); await frames(page);
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" })); await frames(page);
    const a = await box(page, ACTING(id)), row = await box(page, '[data-testid="preview-flows"]'), y0 = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight]);
    if (a.top < 100) { out.push(`${id} ${own ? "own editor" : ""}: "Delete it" out of view at the foot`); continue; }
    await page.evaluate(() => { window.hits = []; document.addEventListener("click", (e) => { const c = e.target.closest("button, a, input, select, textarea"); hits.push(c ? c.getAttribute("data-testid") ?? c.textContent.trim() : "-"); }, true); });
    for (let i = 0; i < 6; i++) await page.mouse.click((a.left + a.right) / 2, (a.top + a.bottom) / 2);
    await frames(page);
    const now = await box(page, '[data-testid="preview-flows"]'), y1 = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight]);
    out.push(`${id} ${own ? "own editor" : ""}: the row moved ${Math.round(now.top - row.top)} px; page ${y0} -> ${y1}; ${(await held(page)).length} left; reached ${JSON.stringify([...new Set(await page.evaluate(() => hits))])}`);
  }
  console.log(size + "\n  " + out.join("\n  "));
  await page.context().close();
}
await browser.close();
