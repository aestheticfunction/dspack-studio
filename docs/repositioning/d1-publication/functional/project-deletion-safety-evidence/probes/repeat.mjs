// What a repeated press on Remove does: for each size, each card, each page scroll at which Remove is wholly in view (step px apart), one press; where the acting button then
// is; and then the repeated press for real. node repeat.mjs [sizes] [--step=N]   (PDS_BASE names the artifact's server.)
import { ACTING, PROJECTS, REMOVE, SIZES, box, frames, gaps, held, launch, maxScroll, open, r1, scrollTo, seed, tap } from "./lib.mjs";
const args = process.argv.slice(2);
const sizes = args.find((a) => !a.startsWith("--"))?.split(",") ?? SIZES;
const step = Number(args.find((a) => a.startsWith("--step="))?.slice(7) ?? 24);
const browser = await launch();
const version = browser.version();
console.log(`chromium ${version}; ${process.env.PDS_BASE}; page scroll in steps of ${step} px`);
const close = async (page, id) => { // whatever the build offers: leave by pressing elsewhere, then by reload if that is not enough
  await page.keyboard.press("Escape");
  if (await box(page, ACTING(id))) await page.evaluate(() => document.activeElement?.blur());
  if (await box(page, ACTING(id))) await page.reload();
  await page.getByTestId("projects-grid").waitFor();
};
for (const size of sizes) {
  const page = await open(browser, size, { touch: true });
  const H = page.viewportSize().height, W = page.viewportSize().width;
  let places = 0, least = Infinity, overlap = 0, under = 0, moved = 0, sideways = Infinity;
  const spots = [];
  for (const { id } of PROJECTS) {
    const max = await maxScroll(page);
    for (let at = 0; at <= max + step - 1; at += step) {
      await scrollTo(page, Math.min(at, max));
      const p = await box(page, REMOVE(id));
      if (!p || p.top < 0 || p.bottom > H || p.left < 0 || p.right > W) continue;
      const before = await page.evaluate(() => scrollY);
      await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
      await frames(page, 3);
      const a = await box(page, ACTING(id));
      if (!a) throw new Error(`${size} ${id} at ${at}: no acting button`);
      places++;
      const g = gaps(p, a);
      least = Math.min(least, Math.max(g.across, g.down));
      sideways = Math.min(sideways, g.across);
      if (g.across < 0 && g.down < 0) overlap++;
      // of 21 points of the pressed box, how many meet the acting button
      const n = await page.evaluate(({ p, q }) => { let k = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const x = p.left + 1 + ((p.right - p.left - 2) * i) / 6, y = p.top + 1 + ((p.bottom - p.top - 2) * j) / 2; if (document.elementFromPoint(x, y)?.closest(q)) k++; } return k; }, { p, q: ACTING(id) });
      under = Math.max(under, n);
      if ((await page.evaluate(() => scrollY)) !== before) moved++;
      if (spots.length < 1) spots.push({ id, at: Math.min(at, max) });
      await close(page, id);
    }
  }
  // For real, at the first place: mouse and tap, at these gaps between the two presses, at the middle and near each edge of Remove.
  const real = [];
  for (const how of ["mouse", "tap", "tap16"]) for (const gap of [0, 60, 100, 250, 500, 1000, 3000]) for (const fx of gap === 100 ? [0.5, 0.04, 0.96] : [0.5]) {
    await seed(page);
    const { id, at } = spots[0];
    await scrollTo(page, at);
    const p = await box(page, REMOVE(id));
    const [x, y] = [p.left + (p.right - p.left) * fx, (p.top + p.bottom) / 2];
    const press = () => (how === "mouse" ? page.mouse.click(x, y) : tap(page, x, y, how === "tap" ? 1 : 16));
    await press(); if (gap) await page.waitForTimeout(gap); await press();
    await page.waitForTimeout(150);
    real.push({ how, gap, fx, removed: 3 - (await held(page)).length });
  }
  const did = (how) => { const r = real.filter((x) => x.how === how); return `${r.filter((x) => x.removed).length}/${r.length}`; };
  console.log(`${size.padEnd(10)} places ${String(places).padStart(3)}  acting button over the pressed place at ${String(overlap).padStart(3)}  points of 21 under it at most ${String(under).padStart(2)}  least distance ${String(r1(least)).padStart(6)} (sideways ${r1(sideways)})  page moved ${moved}  | pressed twice for real, removed: mouse ${did("mouse")} tap ${did("tap")} tap, 16 px contact ${did("tap16")}`);
  await page.context().close();
}
await browser.close();
