// PDS-D9: at one place there are two states, and each press leads from one to the other or changes nothing. Three to ten presses at one place of the
// screen, from inside and up to 15 px outside every edge of Remove, by mouse and by contacts of 1, 8 and 16 px, 0 to 700 ms apart, with Remove anywhere in
// what is seen: half of the places are in the 60 px below the application bar (or below the top of what is seen). Nothing scrolls the page but the product.
// Recorded for every sequence: every control a press reached; projects removed; whether anything stored differs, or anything was downloaded; and, whenever
// the question has closed, how far Remove then is from where it was pressed. Pseudo-random, with a printed seed.
//   node one-place.mjs <sizes> <sequences per size> [--scale=N] [--text=N] [--zoom=N] [--seed=N] [--no-anchor]
// --scale: the page pinched to N, on an emulated phone or tablet. --no-anchor: the browser does not move the page for what grows or shrinks (as Safari does not)
import { ACTING, REMOVE, box, frames, held, launch, open, r1, tap } from "./lib.mjs";
const args = process.argv.slice(2), opt = (n, d) => Number(args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d);
const [sizes, count, scale, text, zoom, seedOf] = [args[0].split(","), Number(args[1]), opt("scale", 1), opt("text", 1), opt("zoom", 1), opt("seed", 1)];
let s = seedOf * 7919; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, // mulberry32
  pick = (a) => a[Math.floor(rnd() * a.length)], between = (a, b) => a + rnd() * (b - a);
const FIVE = [
  { id: "pds-a", name: "Disposable A", description: "" },
  { id: "pds-b", name: "Disposable B", description: "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons." },
  { id: "pds-c", name: "Disposable C with a longer name than the others have", description: "Short." },
  { id: "pds-d", name: "Disposable D", description: "" },
  { id: "pds-e", name: "Disposable E", description: "Last." },
];
const LABEL = (process.env.PDS_LABEL ?? "").padEnd(5), ANCHOR = !args.includes("--no-anchor"), sum = { asked: 0, presses: 0, removed: 0, other: 0, changed: 0, downloads: 0, closed: 0, off: 0 };
const browser = await launch();
for (const size of sizes) {
  const page = await open(browser, size, { touch: true, projects: FIVE, isMobile: scale !== 1, acceptDownloads: true });
  const cdp = await page.context().newCDPSession(page);
  const css = `${ANCHOR ? "" : "* { overflow-anchor: none !important }"} ${zoom === 1 ? "" : `html { zoom: ${zoom} }`} ${text === 1 ? "" : `.af-card .st-btn { font-size: ${12 * text}px !important } .af-card p, .af-card span, .af-card__title { font-size: ${14 * text}px !important }`}`;
  let downloads = 0; page.on("download", () => downloads++);
  const ready = async () => {
    await page.getByTestId("projects-grid").waitFor(); await page.addStyleTag({ content: css });
    if (scale !== 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
    await page.evaluate(() => { window.__c = []; document.addEventListener("click", (e) => { const t = e.target.closest?.("button, a, input, select, textarea"); window.__c.push(t ? (t.dataset.testid ?? t.textContent.trim()) : ""); }, true); });
    await frames(page, 2);
  };
  await ready();
  const snap = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const clean = await page.evaluate(() => Object.entries(localStorage)), before = await snap();
  const back = async () => { await page.evaluate((e) => { localStorage.clear(); for (const [k, v] of e) localStorage.setItem(k, v); }, clean); await page.reload(); await ready(); };
  const seen = () => page.evaluate(() => { const v = visualViewport; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height }; });
  const it = { asked: 0, presses: 0, removed: 0, other: 0, changed: 0, downloads: 0, closed: 0, off: 0 }; let far = 0; const met = {}, worst = [];
  for (let n = 0; n < count; n++) {
    const { id } = pick(FIVE);
    // Remove brought to its place, from above or from below: on a pinched page that decides which part of the window is seen.
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), rnd() < 0.5 ? 0 : 1e6); await frames(page, 1);
    const r = await box(page, REMOVE(id)), v = await seen(), high = r.bottom - r.top, wide = r.right - r.left;
    const bar = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    const down = rnd() < 0.5 ? between(0, 60) + (scale === 1 ? bar : 0) : between(0, v.h - high * between(0.4, 1));
    const across = Math.max(0, between(-0.3 * wide, v.w - 0.7 * wide));
    if (scale === 1) await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), r.top - down);
    else await page.evaluate(([l, t, w, h]) => {
      const m = document.createElement("i"); m.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;scroll-margin-top:-${getComputedStyle(document.documentElement).scrollPaddingTop}`;
      document.body.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" }); m.remove();
    }, [Math.max(0, r.left - across), r.top + (await page.evaluate(() => scrollY)) - down, v.w - 1, v.h - 1]);
    await frames(page, 2);
    const p = await box(page, REMOVE(id)), was = await seen(), radius = pick(scale === 1 ? [0, 1, 8, 16, 16] : [1, 8, 16, 16]), out = radius ? 15 / scale : 0;
    const x = between(p.left - out, p.right + out) - was.x, y = between(p.top - out, p.bottom + out) - was.y;
    if (!(x > 1 && x < was.w - 1 && y > 1 && y < was.h - 1)) continue;
    const press = () => (radius ? tap(page, x, y, radius === 1 ? 1 : radius / scale, 30) : page.mouse.click(x, y));
    await page.evaluate(() => { window.__c = []; }); downloads = 0;
    const open0 = await page.evaluate(() => [...document.querySelectorAll("[role=group], .af-input[data-testid^=project-rename]")].map((e) => e.getAttribute("aria-label") ?? "a Rename field").join(", ")); // left open by the one before
    const top = async () => { const b = await box(page, REMOVE(id)); return b && b.top - (await seen()).y; }, at = await top();
    await press(); await frames(page, 2);
    if (!(await box(page, ACTING(id)))) { if ((await snap()) !== before || !(await page.getByTestId("projects-grid").isVisible())) await back(); else await page.keyboard.press("Escape"); continue; } // from outside an edge, it reached another control or none
    it.asked++; it.presses++;
    const more = Math.floor(between(2, 10)); let drift = 0;
    for (let k = 0; k < more; k++) {
      const gap = pick([0, 0, 60, 120, 300, 700]); if (gap) await page.waitForTimeout(gap);
      await press(); await frames(page, 2); it.presses++;
      const now = await top(); if (now !== null) { it.closed++; drift = Math.max(drift, Math.abs(now - at)); }
    }
    const clicks = await page.evaluate(() => window.__c), others = clicks.filter((c) => c && c !== `project-delete-${id}` && c !== "Keep it");
    for (const c of clicks) { const k = c.replace(/^project-([\w-]+?)-(pds-\w|[0-9a-f]{8}-.*)$/, "$1") || "no control"; met[k] = (met[k] ?? 0) + 1; }
    const now = await held(page), gone = FIVE.filter((q) => !now.includes(q.id)).length, c = (await snap()) !== before;
    far = Math.max(far, drift); it.removed += gone; if (others.length) it.other++; if (c) it.changed++; it.downloads += downloads; if (drift > 2.5) it.off++;
    if ((others.length || c || gone || drift > 2.5) && worst.length < 2) worst.push({ n, id, radius, from: { x: r1(x + was.x - p.left), y: r1(y + was.y - p.top) }, down: r1(p.top - was.y), more, others: others.slice(0, 3), drift: r1(drift), open: open0 });
    if (c || gone || !(await page.getByTestId("projects-grid").isVisible())) await back(); else for (let i = 0; i < 2 && (await box(page, ACTING(id))); i++) await page.keyboard.press("Escape");
  }
  for (const k of Object.keys(sum)) sum[k] += it[k];
  console.log(`${LABEL} ${size.padEnd(9)} pinched ${scale} text ${text} zoom ${zoom} seed ${seedOf}${ANCHOR ? "" : " no anchoring"}: ${it.asked} sequences asked, ${it.presses} presses; removed ${it.removed}; another control reached in ${it.other}; stored records differ after ${it.changed}; downloads ${it.downloads}; Remove shown again ${it.closed} times, ${r1(far)} px at most from where it was pressed (over 2.5 in ${it.off}); reached: ${JSON.stringify(met)}${worst.length ? ` WORST ${JSON.stringify(worst)}` : ""}`);
  await page.context().close();
}
console.log(`${LABEL} TOTAL pinched ${scale} text ${text} zoom ${zoom} seed ${seedOf}${ANCHOR ? "" : " no anchoring"}: ${JSON.stringify(sum)}`);
await browser.close();
