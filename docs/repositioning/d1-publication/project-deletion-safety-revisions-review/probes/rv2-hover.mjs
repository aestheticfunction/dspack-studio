// Second review, probe 10: what a project's card does under the pointer (PDS-D13), with motion as most people have it and
// with reduced motion asked for: whether it lifts, and what still shows which card the pointer is over. The same is read
// from a card of another kind on the same page, an example's, which is meant to lift as before.
//   node rv2-hover.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS)
import { FIVE, args, dims, frames, launch, note, say, seed } from "./rv-lib.mjs";
const sizes = args(2, ["390x844", "768x1024", "1440x900"]);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(8);
const browser = await launch();
const read = (page, q) => page.evaluate((q) => {
  const e = document.querySelector(q); if (!e) return null;
  const s = getComputedStyle(e), b = getComputedStyle(e, "::before"), r = e.getBoundingClientRect();
  return { transform: s.transform, top: Math.round(r.top * 100) / 100, border: s.borderTopColor, background: s.backgroundColor, mark: b.opacity, transition: s.transitionDuration, hovered: e.matches(":hover") };
}, q);
for (const size of sizes) for (const motion of ["no-preference", "reduce"]) {
  const context = await browser.newContext({ viewport: dims(size), reducedMotion: motion });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`); await seed(page);
  const kinds = [["a project's card", `[data-testid="project-${FIVE[0].id}"]`], ["another card on the page", await page.evaluate(() => { const e = [...document.querySelectorAll(".af-card")].find((c) => !c.matches('[data-testid^="project-rv-"]')); if (!e) return null; e.setAttribute("data-rv-other", "1"); return '[data-rv-other="1"]'; })]];
  for (const [kind, q] of kinds) {
    if (!q) { say(`${LABEL} ${size} ${motion}: ${kind}: none on the page`); continue; }
    await page.mouse.move(1, 1); await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), q); await frames(page);
    await page.waitForTimeout(350);
    const rest = await read(page, q), box = await page.locator(q).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 12); await page.waitForTimeout(500);
    const over = await read(page, q);
    const lifted = over.transform !== "none" && over.transform !== "matrix(1, 0, 0, 1, 0, 0)";
    note({ size, motion, kind, rest, over, lifted });
    say(`${LABEL} ${size.padEnd(9)} ${motion.padEnd(13)} ${kind.padEnd(24)}: under the pointer ${over.hovered}; lifts ${lifted ? `yes (${over.transform}; its top ${rest.top} -> ${over.top})` : `no (its top ${rest.top} -> ${over.top})`}; border ${rest.border} -> ${over.border}; background ${rest.background} -> ${over.background}; corner mark ${rest.mark} -> ${over.mark}; transition ${over.transition}`);
  }
  await context.close();
}
await browser.close();
