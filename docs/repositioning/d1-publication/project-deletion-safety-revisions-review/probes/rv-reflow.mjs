// Review probe 5: a window whose scrollbars take room (the browser started without Playwright's hidden scrollbars), made
// just tall enough that the page does not scroll until the question makes its card taller. Opening the question can
// then bring a scrollbar in, which narrows the page by its width and moves the cards sideways under the pointer, and at
// some widths changes the number of columns. Remove is pressed twice at one place, by mouse and by tap, at window
// heights from just under the page's height to 48 px over it.
//   node rv-reflow.mjs <widths|-> <mouse,touch|->        (RV_BASE, RV_LABEL, RV_OBS)
import { ACTS, FIVE, ONE, REMOVE, THREE, TWO, args, differing, frames, launch, listed, note, r1, rect, same, say, seed, shut, stored, touch } from "./rv-lib.mjs";

const widths = args(2, ["390", "540", "700", "768", "900", "1024", "1180", "1280", "1366", "1440", "1680", "1920", "2560"]).map(Number);
const modes = args(3, ["mouse", "touch"]);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(5);
const browser = await launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
const total = { tries: 0, asked: 0, removed: 0, barCame: 0, columnsChanged: 0, moved: 0 };

for (const width of widths) for (const mode of modes) {
  const seen = { tries: 0, asked: 0, removed: 0, barCame: 0, columnsChanged: 0, moved: 0, shift: 0, least: Infinity, bar: 0 };
  for (const [name, set] of [["one", ONE], ["two", TWO], ["three", THREE], ["five", FIVE]]) {
    const context = await browser.newContext({ viewport: { width, height: 3000 }, hasTouch: mode === "touch" });
    const page = await context.newPage();
    await page.goto(`${process.env.RV_BASE}/`); await seed(page, set);
    const clean = await stored(page);
    const tall = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight ? document.documentElement.scrollHeight : Math.ceil(document.body.getBoundingClientRect().bottom));
    // The page's own height: the least window height at which it does not scroll.
    let fit = null;
    for (let h = Math.min(tall, 2800); h > 200; h -= 40) { await page.setViewportSize({ width, height: h }); await frames(page, 1); if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) { fit = h; break; } }
    if (fit === null) { await context.close(); continue; }
    for (let h = fit; h < fit + 41; h++) { await page.setViewportSize({ width, height: h }); await frames(page, 1); if (!(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight))) { fit = h; break; } }
    for (const over of [-1, 0, 1, 4, 9, 14, 20, 26, 34, 48]) {
      await page.setViewportSize({ width, height: fit + over }); await frames(page);
      for (const p of set) {
        await shut(page);
        if (!same(clean, await stored(page))) { await seed(page, set); await page.setViewportSize({ width, height: fit + over }); await frames(page); }
        const b = await rect(page, REMOVE(p.id)); if (!b || b.bottom > fit + over || b.top < 0) continue;
        const x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2;
        const state = () => page.evaluate(() => ({ client: document.documentElement.clientWidth, scrolls: document.documentElement.scrollHeight > innerHeight, columns: getComputedStyle(document.querySelector('[data-testid="projects-grid"]')).gridTemplateColumns.split(" ").length }));
        const was = await state();
        if (mode === "mouse") await page.mouse.click(x, y); else await touch(page, x, y, 16);
        await page.waitForTimeout(90); await frames(page);
        const a = await rect(page, ACTS(p.id)), now = await state();
        const keep = await page.evaluate((id) => { const k = [...document.querySelectorAll(`[data-testid="project-${id}"] [role=group] button`)].at(-1); if (!k) return null; const r = k.getBoundingClientRect(); return { left: r.left, right: r.right }; }, p.id);
        const aside = a ? r1(Math.max(a.left - x, x - a.right, 0)) : null, shift = keep ? r1(keep.right - b.right) : null;
        if (mode === "mouse") await page.mouse.click(x, y); else await touch(page, x, y, 16);
        await page.waitForTimeout(90);
        const removed = set.length - (await listed(page)).filter((q) => set.some((s) => s.id === q)).length, changed = same(clean, await stored(page)) ? [] : differing(clean, await stored(page));
        seen.tries++; if (a) seen.asked++; seen.removed += removed; seen.bar = Math.max(seen.bar, width - now.client, width - was.client);
        if (a && now.client < was.client) seen.barCame++; if (a && now.columns !== was.columns) seen.columnsChanged++;
        if (a && shift !== null && Math.abs(shift) >= 0.5) { seen.moved++; seen.shift = Math.max(seen.shift, Math.abs(shift)); }
        if (aside !== null) seen.least = Math.min(seen.least, aside);
        note({ width, height: fit + over, over, mode, projects: name, id: p.id, asked: !!a, barBefore: width - was.client, barAfter: width - now.client, columnsBefore: was.columns, columnsAfter: now.columns, shift, aside, removed, changed });
      }
    }
    await context.close();
  }
  say(`${LABEL} ${String(width).padEnd(5)} ${mode.padEnd(5)}: ${seen.tries} double presses, ${seen.asked} asked; a scrollbar of ${seen.bar} px came in on asking ${seen.barCame} times; the number of columns changed ${seen.columnsChanged} times; the buttons moved sideways ${seen.moved} times, by up to ${seen.shift} px; the removing button at least ${seen.least === Infinity ? "n/a" : seen.least} px to the side of the pressed point; projects removed ${seen.removed}`);
  for (const k of Object.keys(total)) total[k] += seen[k];
}
say(`${LABEL} TOTAL: ${total.tries} double presses, ${total.asked} asked; a scrollbar came in ${total.barCame} times; columns changed ${total.columnsChanged} times; moved sideways ${total.moved} times; projects removed ${total.removed}`);
await browser.close();
