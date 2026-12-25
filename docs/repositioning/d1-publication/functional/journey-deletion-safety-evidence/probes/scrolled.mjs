// The person scrolls between the presses: node scrolled.mjs <sizes>. "delete" asked near the foot (question above) or near the top (below); the page
// scrolled by hand by dy; then "Keep it", or "Delete it", pressed six times where it now stands, no gap. Lists the controls reached.
import { ACTING, DELETE, box, frames, held, launch, open, pick, seed, stored } from "./lib.mjs";
const browser = await launch();
for (const size of (process.argv[2] ?? "390x844,844x390,1440x900").split(",")) {
  const page = await open(browser, size), H = Number(size.split("x")[1]), out = {};
  let tried = 0, changed = 0;
  for (const mode of ["keep", "delete"]) for (const down of [0.1, 0.5, 0.95]) for (const dy of [-10000, -200, -60, 60, 200, 10000]) {
    await seed(page); await pick(page, "flow.checkout");
    const r = await box(page, DELETE("flow.checkout"));
    await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), r.top - down * (H - 44)); await frames(page);
    await page.locator(DELETE("flow.checkout")).evaluate((e) => e.click()); await frames(page);
    const before = await stored(page);
    await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), dy); await frames(page);
    const b = await box(page, mode === "keep" ? '[data-testid="flow-keep-flow.checkout"]' : ACTING("flow.checkout"));
    const [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    if (y < 100 || y > H - 5) continue; // not in what is seen, or under the bar
    await page.evaluate(() => { window.hits = []; document.addEventListener("click", (e) => { const c = e.target.closest("button, a, input, select, textarea, summary"); hits.push(c ? c.getAttribute("data-testid") ?? c.textContent.trim() : "-"); }, true); });
    for (let i = 0; i < 6; i++) await page.mouse.click(x, y);
    await frames(page); tried++;
    const hits = await page.evaluate(() => [...new Set(hits)]);
    const other = hits.filter((h) => h !== "-" && h !== "flow-keep-flow.checkout" && h !== "flow-delete-flow.checkout" && h !== "flow-delete-confirm-flow.checkout");
    if ((mode === "keep" && (await stored(page)) !== before) || (mode === "delete" && (await held(page)).length !== 3)) { changed++; console.log("  CHANGED", mode, down, dy, hits); }
    for (const h of other) (out[`${mode}: ${h}`] ??= []).push(`${down}/${dy}`);
  }
  console.log(size, JSON.stringify({ tried, changed }), "other controls reached (place/scrolled by):", JSON.stringify(out));
  await page.context().close();
}
await browser.close();
