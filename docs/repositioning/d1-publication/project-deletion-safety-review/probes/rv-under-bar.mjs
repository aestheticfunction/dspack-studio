// Review probe 7: Remove pressed again and again at one place when it stands just below the application bar, where
// asking must move the page to bring the question clear of the bar. Six presses, by tap with a finger-wide contact, by
// tap with a narrow one, and by mouse, with Remove's top from 0 to 45 px below the bar's foot. After each press: how far
// the page has moved; at the end: what each press reached, what was removed, which stored records differ.
//   node rv-under-bar.mjs <sizes|-> <touch16,touch1,mouse|-> [cards]      (RV_BASE, RV_LABEL, RV_OBS)
import { FIVE, OWN, REMOVE, REPORTED, args, clicksSeen, differing, dims, frames, launch, listed, note, rect, same, say, seed, shut, stored, touch, watchClicks } from "./rv-lib.mjs";

const sizes = args(2, [...REPORTED, ...OWN]);
const modes = args(3, ["touch16", "touch1", "mouse"]);
const cards = args(4, ["0", "1"]).map(Number);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(5);
const browser = await launch();
const total = { sequences: 0, removed: 0, changed: 0, other: 0 };
const plain = (c) => /^project-delete-|^button:Keep it|^button:Remove it|^project-rv-|^projects-|^div:|^p:|^h\d:|^main|^header|^html|^body|^section|^span:|^\?/.test(c);

for (const size of sizes) for (const mode of modes) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: mode !== "mouse" });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`); await seed(page); await watchClicks(page);
  const clean = await stored(page);
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  const seen = { sequences: 0, removed: 0, changed: 0, other: 0, reached: new Set(), at: [] };
  for (const card of cards) for (let k = 0; k <= 45; k += 3) {
    await shut(page);
    if (!same(clean, await stored(page))) { await seed(page); await watchClicks(page); }
    await clicksSeen(page);
    const id = FIVE[card].id;
    await page.evaluate(([q, pad, k]) => { const r = document.querySelector(q).getBoundingClientRect(); scrollBy(0, r.top - pad - k); }, [REMOVE(id), pad, k]); await frames(page);
    const b = await rect(page, REMOVE(id)); if (!b || Math.abs(b.top - pad - k) > 1.5) continue; // the page's end kept it from the place
    const x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2, y0 = await page.evaluate(() => scrollY), moved = [];
    for (let i = 0; i < 6; i++) {
      if (mode === "mouse") await page.mouse.click(x, y); else await touch(page, x, y, mode === "touch16" ? 16 : 0);
      await page.waitForTimeout(80); moved.push(Math.round(((await page.evaluate(() => scrollY)) - y0) * 10) / 10);
    }
    const clicks = await clicksSeen(page), now = await stored(page), changed = same(clean, now) ? [] : differing(clean, now);
    const removed = FIVE.length - (await listed(page)).filter((q) => FIVE.some((p) => p.id === q)).length;
    const others = clicks.filter((c) => !plain(c)).map((c) => c.replace(/^project-(\w+)-.*/, "$1"));
    seen.sequences++; seen.removed += removed; if (changed.length) seen.changed++; if (others.length) { seen.other++; seen.at.push(k); for (const o of others) seen.reached.add(o); }
    note({ size, mode, card, below: k, pad, moved, clicks, others, removed, changed });
  }
  say(`${LABEL} ${size.padEnd(9)} ${mode.padEnd(7)}: ${seen.sequences} sequences of six presses; projects removed ${seen.removed}; a press reached another control in ${seen.other}${seen.other ? ` (${[...seen.reached].join(", ")}; with Remove's top ${Math.min(...seen.at)} to ${Math.max(...seen.at)} px below the bar's foot)` : ""}; stored records differed after ${seen.changed}`);
  for (const k of Object.keys(total)) total[k] += seen[k];
  await context.close();
}
say(`${LABEL} TOTAL: ${total.sequences} sequences of six presses; projects removed ${total.removed}; a press reached another control in ${total.other}; stored records differed after ${total.changed}`);
await browser.close();
