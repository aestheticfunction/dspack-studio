// "Delete it" and "Keep it", each pressed again and again where it stands (PJS-AC5, AC7): node after.mjs <delete|keep> <sizes> [scale] [motion] [cpu]
// Every gap of CONFIRMATION-SAFETY.md section 6; holds, contacts and counts in turn; "delete" near the top, middle and foot; its own or another
// journey's editor open. "delete": exactly that journey goes, compared with what main stores for the same deletion (filter, stringify), and no later press
// reaches a control. "keep": nothing stored changes; every other control reached is listed.
import { ACTING, DELETE, FLOWS_KEY, JOURNEYS, box, frames, launch, open, pick, seed } from "./lib.mjs";
const [mode, sizes, scale = "1", motion = "no-preference", cpu = "1"] = process.argv.slice(2);
const GAPS = [0, 10, 20, 30, 40, 60, 90, 150, 250, 350, 1000, 3000], k = Number(scale);
const browser = await launch(), wrong = [], also = {}, tally = {};
let tried = 0;
const all = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((q) => [q, localStorage.getItem(q)])));
const seen = (page) => page.evaluate(() => { const v = visualViewport; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height }; });
await Promise.all(sizes.split(",").map(async (size) => {
  const page = await open(browser, size, { touch: true, reducedMotion: motion, ...(k > 1 ? { isMobile: true } : {}) });
  const cdp = await page.context().newCDPSession(page);
  if (cpu !== "1") await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(cpu) });
  let turn = 0;
  for (const gap of GAPS) for (const n of gap >= 1000 ? [2] : [2, 3, 6]) for (const own of [true, false]) {
    turn++;
    const j = JOURNEYS[[0, 2, 1][turn % 3]], editor = own ? j.id : JOURNEYS[3].id, hold = [0, 40, 80][(turn >> 1) % 3], by = k > 1 ? ["tap", "wide"][turn % 2] : ["mouse", "tap", "wide"][(turn >> 2) % 3], down = [0.05, 0.5, 0.95][(turn >> 1) % 3];
    if (k > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 }); // Playwright's own clicks, below, miss on a pinched page
    await seed(page);
    await pick(page, editor);
    await page.getByTestId(`flow-edit-${editor}`).click();
    await page.getByTestId("flow-name").fill("Typed, and not saved");
    if (!own) await pick(page, j.id);
    if (k > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: k });
    await page.evaluate(() => { window.hits = []; document.addEventListener("click", (e) => { const c = e.target.closest("button, a, input, select, textarea, summary, label"); hits.push(c ? c.getAttribute("data-testid") ?? c.textContent.trim() : "-"); }, true); });
    const before = await all(page), v0 = await seen(page), r0 = await box(page, DELETE(j.id));
    const [sx, sy, bar] = await page.evaluate(() => [scrollX, scrollY, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0]);
    // On a pinched page, brought so that both buttons can be in what is seen.
    await page.evaluate(([l, t, w, h]) => { const m = document.createElement("i"); m.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;scroll-margin-top:-${getComputedStyle(document.documentElement).scrollPaddingTop}`; document.body.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" }); m.remove(); }, [Math.max(0, r0.right + sx - v0.w), Math.max(0, r0.top + sy - Math.max(down * (v0.h - (r0.bottom - r0.top)), k > 1 ? 0 : bar + 2)), v0.w - 1, v0.h - 1]);
    await frames(page, 2);
    await page.locator(DELETE(j.id)).evaluate((e) => e.click()); // asked, without moving the page
    await frames(page, 2);
    await page.evaluate(() => { hits.length = 0; });
    const v = await seen(page), b = await box(page, mode === "keep" ? `[data-testid="flow-keep-${j.id}"]` : ACTING(j.id));
    const x = (b.left + b.right) / 2 - v.x, y = (b.top + b.bottom) / 2 - v.y;
    if (!(x > 0 && x < v.w && y > 0 && y < v.h)) continue; // outside what is seen
    for (let i = 0; i < n; i++) {
      if (i && gap) await page.waitForTimeout(gap);
      if (by === "mouse") { await page.mouse.move(x, y); await page.mouse.down(); if (hold) await page.waitForTimeout(hold); await page.mouse.up(); }
      else { const r = by === "wide" ? 16 / k : 1; await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: r, radiusY: r, force: 1, id: 1 }] }); if (hold) await page.waitForTimeout(hold); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    }
    await frames(page, 2);
    const hits = await page.evaluate(() => [...window.hits]), after = await all(page);
    const left = JSON.stringify(JOURNEYS.filter((f) => f !== j));
    const want = mode === "keep" ? before : { ...before, [FLOWS_KEY]: left };
    const canon = (o) => JSON.stringify(Object.keys(o).sort().map((q) => [q, q === FLOWS_KEY ? JSON.stringify(JSON.parse(o[q]).map((f) => ({ id: f.id, name: f.name, description: f.description, steps: f.steps }))) : o[q]]));
    const typed = await page.evaluate(() => document.querySelector('[data-testid="flow-name"]')?.value ?? null);
    const typedOk = typed === (mode === "delete" && own ? null : "Typed, and not saved");
    const other = hits.filter((h) => h !== "-" && !(mode === "keep" ? h.startsWith("flow-keep-") || h === `flow-delete-${j.id}` : h === `flow-delete-confirm-${j.id}`));
    const once = mode === "keep" || hits.filter((h) => h.startsWith("flow-delete-confirm-")).length === 1;
    tried++;
    (tally[gap] ??= [0, 0])[1]++;
    if (canon(after) !== canon(want) || !typedOk || !once || (mode === "delete" && other.length)) { tally[gap][0]++; wrong.push({ size, gap, n, hold, by, own, down, j: j.id, hits, typed }); }
    for (const h of mode === "keep" ? other : []) also[h] = (also[h] ?? 0) + 1;
  }
  await page.context().close();
}));
await browser.close();
console.log(JSON.stringify({ mode, sizes, scale, motion, cpu, tried, wrong: wrong.length }) + "\n  per gap (ms): " + Object.entries(tally).map(([g, t]) => `${g}: ${t[0]}/${t[1]}`).join(", "));
if (mode === "keep") console.log("  other controls reached: " + JSON.stringify(also));
for (const w of wrong) console.log("  WRONG " + JSON.stringify(w));
