// The page pinched larger on an emulated phone or tablet, so that what is seen is a part of the page and can move sideways over it: Remove tapped twice at one place on the screen,
// with Remove at the left edge of what is seen, a quarter across, in the middle, and at the right edge. Says how far what is seen moved sideways between the taps, how near "Remove it"
// came, and what was removed.   node pinched.mjs [sizes] [scales] [which cards, 0 to 2] (PDS_BASE; loopback only)
import { ACTING, PROJECTS, REMOVE, box, frames, held, launch, open, r1, seed, tap } from "./lib.mjs";
const list = (i, d) => process.argv[i]?.split(",") ?? d;
const browser = await launch();
for (const size of list(2, ["320x568", "390x844", "844x390", "768x1024"])) for (const scale of list(3, [1.25, 1.5, 2, 3]).map(Number)) for (const card of list(4, [0, 1]).map(Number)) {
  const page = await open(browser, size, { touch: true, isMobile: true });
  const cdp = await page.context().newCDPSession(page);
  const id = PROJECTS[card].id; const seen = { tries: 0, asked: 0, removed: 0, pan: 0, least: Infinity, under: 0 };
  const view = () => page.evaluate(() => ({ x: visualViewport.offsetLeft, y: visualViewport.offsetTop, w: visualViewport.width, h: visualViewport.height, page: visualViewport.pageLeft }));
  // Positions from the corner of what is seen, in the page's pixels: what the browser's own input takes.
  const at = async (q) => { const b = await box(page, q), v = await view(); return b && { left: b.left - v.x, right: b.right - v.x, top: b.top - v.y, bottom: b.bottom - v.y }; };
  for (const across of [0, 0.25, 0.5, 1]) for (const [fx, fy, radius] of [[0.5, 0.5, 1], [0.1, 0.5, 1], [0.9, 0.5, 16]]) {
    await seed(page); await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
    await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", inline: "center", behavior: "instant" }), REMOVE(id)); await frames(page);
    // Move what is seen sideways, as a finger would, to a mark that is then taken away.
    const v = await view(), b = await box(page, REMOVE(id));
    const left = b.left + (await page.evaluate(() => scrollX)) - 3 - across * (v.w - (b.right - b.left) - 6);
    await page.evaluate(([x, y, w]) => { const m = document.createElement("i"); m.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:1px`; document.body.append(m); m.scrollIntoView({ block: "nearest", inline: "start", behavior: "instant" }); m.remove(); }, [Math.max(0, left), b.top + (await page.evaluate(() => scrollY)), v.w - 1]);
    await frames(page);
    const p = await at(REMOVE(id)), before = await view(), x = p.left + (p.right - p.left) * fx, y = p.top + (p.bottom - p.top) * fy;
    if (x < 1 || y < 1 || x > before.w - 1 || y > before.h - 1) continue;
    seen.tries++; await tap(page, x, y, radius, 30); await page.waitForTimeout(80);
    const a = await at(ACTING(id)); if (!a) continue;
    seen.asked++; const after = await view(); seen.pan = Math.max(seen.pan, Math.abs(after.page - before.page) * scale);
    const aside = scale * (x < a.left ? a.left - x : x > a.right ? x - a.right : 0); seen.least = Math.min(seen.least, aside); if (aside === 0) seen.under++;
    await tap(page, x, y, radius, 30); await page.waitForTimeout(80);
    const left3 = await held(page); seen.removed += PROJECTS.filter((q) => !left3.includes(q.id)).length;
  }
  console.log(`${size.padEnd(8)} pinched ${scale}, ${id}: ${seen.asked} of ${seen.tries} double taps asked, projects removed ${seen.removed}; "Remove it" in the tapped columns ${seen.under} times, at least ${r1(seen.least)} px of the screen aside; what is seen moved sideways by up to ${r1(seen.pan)} px`);
  await page.context().close();
}
await browser.close();
