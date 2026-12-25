// The place first pressed, swept (PJS-AC2, AC4): every gap of CONFIRMATION-SAFETY.md section 6 with every hold, by mouse, tap and a 16 px contact,
// two, three and six presses, inside every edge and up to 15 px outside, "delete" near the top, middle and foot, another journey's editor open below.
// node sweep.mjs <sizes> [scale] [motion] [cpu]   PJS_BASE, PJS_BUILD as lib.mjs. Prints counts per gap, and every case that deleted something or
// reached a control other than "delete" and "Keep it". A press outside "delete" may reach what stands there before anything is asked: only presses
// after the first that asked are counted.
import { ACTING, DELETE, JOURNEYS, box, frames, held, launch, open, pick, seed, stored } from "./lib.mjs";
const [sizes, scale = "1", motion = "no-preference", cpu = "1"] = process.argv.slice(2);
const GAPS = [0, 10, 20, 30, 40, 60, 90, 150, 250, 350, 1000, 3000], HOLDS = [0, 40, 80];
const ID = "flow.checkout", k = Number(scale), EDITED = process.env.OWN ? ID : "flow.returns"; // OWN=1: its own editor open
const browser = await launch();
const seen = (page) => page.evaluate(() => { const v = visualViewport; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop }; });
const tally = {}, wrong = [];
let presses = 0, tried = 0, asked = 0, sidewaysMost = 0, asideLeast = Infinity;
await Promise.all(sizes.split(",").map(async (size) => {
  const page = await open(browser, size, { touch: true, reducedMotion: motion, ...(k > 1 ? { isMobile: true } : {}) });
  const cdp = await page.context().newCDPSession(page);
  if (cpu !== "1") await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(cpu) });
  const fresh = async () => {
    if (k > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 }); // Playwright's own clicks, below, miss on a pinched page
    await seed(page);
    await pick(page, EDITED);
    await page.getByTestId(`flow-edit-${EDITED}`).click();
    await page.getByTestId("flow-name").fill("Typed, and not saved");
    await pick(page, ID);
    if (k > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: k });
    await page.evaluate(() => {
      window.hits = [];
      document.addEventListener("click", (e) => { const c = e.target.closest("button, a, input, select, textarea, summary, label"); hits.push(c ? c.getAttribute("data-testid") ?? c.textContent.trim() : "-"); }, true);
    });
    return stored(page);
  };
  let before = await fresh(), turn = 0;
  const touch = async (x, y, r, hold) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: r, radiusY: r, force: 1, id: 1 }] });
    if (hold) await page.waitForTimeout(hold);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  for (const gap of GAPS) for (const hold of HOLDS) for (const by of ["mouse", "tap", "wide"]) for (const n of gap === 3000 ? [2] : gap === 1000 ? [2, 3] : [2, 3, 6]) {
    if (k > 1 && by === "mouse") continue; // a page is pinched by touch
    turn++;
    const v0 = await seen(page), r0 = await box(page, DELETE(ID)), y0 = await page.evaluate(() => [scrollX, scrollY, document.documentElement.clientWidth, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0]);
    const across = [0, 0.5, 1][turn % 3], down = [0.02, 0.3, 0.6, 0.98, 0.1][turn % 5];
    await page.evaluate(([l, t, w, h]) => {
      const m = document.createElement("i");
      m.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;scroll-margin-top:-${getComputedStyle(document.documentElement).scrollPaddingTop}`;
      document.body.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" }); m.remove();
    }, [Math.max(0, Math.min(r0.left + y0[0] - across * (v0.w - (r0.right - r0.left)), y0[2] - v0.w)), Math.max(0, r0.top + y0[1] - Math.max(down * (v0.h - (r0.bottom - r0.top)), k > 1 ? 0 : y0[3] + 2)), v0.w - 1, v0.h - 1]);
    await frames(page, 2);
    const v = await seen(page), p = await box(page, DELETE(ID));
    const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
    const at = [[cx, cy], [p.left + 1, cy], [p.right - 1, cy], [cx, p.top + 1], [cx, p.bottom - 1], [p.left - 6, cy], [p.right + 6, cy], [cx, p.bottom + 6], [cx, p.top - 6], [p.left - 15, cy], [cx, p.bottom + 15], [p.left - 10, p.bottom + 10]][turn % 12];
    const [x, y] = [Math.min(Math.max(at[0] - v.x, 1), v.w - 1), Math.min(Math.max(at[1] - v.y, 1), v.h - 1)];
    await page.evaluate(() => { hits.length = 0; });
    for (let i = 0; i < n; i++) {
      if (i && gap) await page.waitForTimeout(gap);
      if (by === "mouse") { await page.mouse.move(x, y); await page.mouse.down(); if (hold) await page.waitForTimeout(hold); await page.mouse.up(); }
      else await touch(x, y, by === "wide" ? 16 / k : 1, hold);
      presses++;
    }
    await frames(page, 2);
    tried++;
    const hits = await page.evaluate(() => [...window.hits]);
    const first = hits.indexOf(`flow-delete-${ID}`);
    const after = first < 0 ? [] : hits.slice(first + 1).filter((h) => h !== "-" && !h.startsWith("flow-keep-") && h !== `flow-delete-${ID}`);
    if (first >= 0) { asked++; const t = (tally[gap] ??= { sequences: 0, presses: 0, wrong: 0 }); t.sequences++; t.presses += n; }
    const now = await seen(page), changed = (await stored(page)) !== before, acting = await box(page, ACTING(ID));
    if (first >= 0) sidewaysMost = Math.max(sidewaysMost, Math.abs(now.left - v.left));
    if (acting) asideLeast = Math.min(asideLeast, Math.max(acting.left - p.right, p.left - acting.right));
    if (after.length || changed) { wrong.push({ size, gap, hold, by, n, across, down, at: [Math.round(at[0] - p.left), Math.round(at[1] - p.top)], hits, changed }); if (first >= 0) tally[gap].wrong++; }
    if (after.length || changed || first < 0) before = await fresh();
    else if (acting) await page.keyboard.press("Escape");
    if ((await held(page)).length !== JOURNEYS.length) before = await fresh();
  }
  await page.context().close();
}));
await browser.close();
console.log(JSON.stringify({ sizes, scale, motion, cpu, tried, asked, presses, wrong: wrong.length, sidewaysMost: Math.round(sidewaysMost * 100) / 100, asideLeast: Math.round(asideLeast * 10) / 10 }));
console.log("  per gap (ms): " + Object.entries(tally).map(([g, t]) => `${g}: ${t.wrong}/${t.sequences}`).join(", "));
for (const w of wrong) console.log("  WRONG " + JSON.stringify(w));
