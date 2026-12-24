// Review probe 1: a project's Remove pressed again at the same place, for real: by mouse (two presses, a double-click,
// four in a row), by tap (in the middle, just inside each edge, and from 3 to 15 px outside each edge, with a narrow and
// a wide contact) and by key (Enter, Space, the numeric Enter; twice, five times, held). Five disposable projects whose
// cards differ in height; each card with its Remove in the middle of the window, right under the application bar, at the
// window's bottom edge, and cut by the bottom edge. After every sequence: what was removed, and whether anything
// the origin stores differs from before.
//   node rv-repeat.mjs <sizes|-> <mouse,touch,keys|-> [cards 0..4]      (RV_BASE, RV_LABEL, RV_OBS)
import { ACTS, FIVE, OWN, REMOVE, REPORTED, args, clicksSeen, differing, dims, frames, launch, listed, note, r1, rect, same, say, seed, shut, stored, touch, watchClicks } from "./rv-lib.mjs";

const sizes = args(2, [...REPORTED, ...OWN]);
const modes = args(3, ["mouse", "touch", "keys"]);
const cards = args(4, ["0", "1", "2", "3", "4"]).map(Number);
const browser = await launch();
const total = { tries: 0, asked: 0, removed: 0, added: 0, changed: 0, sequencesThatRemoved: 0 };

for (const size of sizes) for (const mode of modes) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: mode === "touch" });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`);
  await seed(page);
  await watchClicks(page);
  let clean = await stored(page);
  const seen = { tries: 0, asked: 0, removed: 0, added: 0, changed: 0, sequencesThatRemoved: 0, least: Infinity, within: 0, skipped: 0 };

  const reset = async () => {
    await shut(page);
    if (!same(clean, await stored(page))) { await seed(page); await watchClicks(page); clean = await stored(page); }
    await clicksSeen(page);
  };
  /** Bring the card's Remove to a place in the window; false if the page cannot. */
  const place = async (id, where) => {
    const ok = await page.evaluate(({ q, where }) => {
      const e = document.querySelector(q); if (!e) return false;
      const bar = document.querySelector(".af-top"); const under = bar && getComputedStyle(bar).position === "sticky" ? bar.getBoundingClientRect().bottom : 0;
      const r = e.getBoundingClientRect(), y = r.top + scrollY, h = r.height;
      const to = where === "middle" ? y - (innerHeight - h) / 2 : where === "under the bar" ? y - under - 2 : where === "at the bottom" ? y + h - innerHeight + 2 : y + h * 0.45 - innerHeight; // cut: 45% of it shows
      scrollTo({ top: Math.max(0, to), behavior: "instant" });
      return true;
    }, { q: REMOVE(id), where });
    await frames(page);
    return ok;
  };
  /** A point of Remove (fractions of its box, plus an offset in px), if it is in the window and, when inside, Remove is what is there. */
  const point = async (id, fx, fy, dx = 0, dy = 0) => {
    const r = await rect(page, REMOVE(id)); if (!r) return null;
    const vp = dims(size);
    const bottom = Math.min(r.bottom, vp.height); // the shown part, when the window's edge cuts it
    const x = r.left + (r.right - r.left) * fx + dx, y = r.top + (bottom - r.top) * fy + dy;
    if (x < 0.5 || y < 0.5 || x > vp.width - 0.5 || y > vp.height - 0.5) return null;
    if (!dx && !dy && !(await page.evaluate(([q, x, y]) => document.querySelector(q).contains(document.elementFromPoint(x, y)), [REMOVE(id), x, y]))) return null;
    return { x, y, r };
  };
  /** After the sequence: record, and say how near the removing button was after the first press when that was measured. */
  const done = async (o, p, measured) => {
    await page.waitForTimeout(90);
    const left = await listed(page), now = await stored(page), clicks = await clicksSeen(page);
    const removed = FIVE.filter((q) => !left.includes(q.id)).length, added = left.filter((q) => !FIVE.some((f) => f.id === q)).length, changed = same(clean, now) ? [] : differing(clean, now);
    const asked = clicks[0] === `project-delete-${o.id}` || o.mode === "keys";
    seen.tries++; if (asked) seen.asked++; seen.added += added; seen.removed += removed; if (removed) seen.sequencesThatRemoved++; if (changed.length) seen.changed++;
    if (measured) { seen.least = Math.min(seen.least, measured.aside); if (measured.reach < 16) seen.within++; }
    note({ size, ...o, x: p && r1(p.x), y: p && r1(p.y), asked, clicks, removed, added, changed, ...(measured ?? {}) });
    await reset();
  };
  /** With the question open: how far to the side of the pressed point the removing button is, and how far from it in all. */
  const measure = async (id, p) => {
    const a = await rect(page, ACTS(id)); if (!a) return null;
    const dx = Math.max(a.left - p.x, p.x - a.right, 0), dy = Math.max(a.top - p.y, p.y - a.bottom, 0);
    return { aside: r1(dx), reach: r1(Math.hypot(dx, dy)) };
  };

  for (const card of cards) {
    const id = FIVE[card].id;
    for (const where of ["middle", "under the bar", "at the bottom", "cut by the bottom edge"]) {
      if (mode === "keys" && where !== "middle") continue;
      await reset();
      if (!(await place(id, where))) { seen.skipped++; continue; }
      const full = where === "middle" || where === "at the bottom";

      if (mode === "mouse") {
        const tries = [["two presses", 0, 0.5, 0.5], ["two presses", 80, 0.5, 0.5], ["two presses", 300, 0.5, 0.5], ["two presses", 1200, 0.5, 0.5], ["two presses", 80, 0.04, 0.12], ["two presses", 80, 0.96, 0.88], ["double-click", 0, 0.5, 0.5], ["double-click", 0, 0.9, 0.3], ["four presses", 70, 0.5, 0.5], ["two slow presses", 150, 0.3, 0.6]];
        for (const [kind, gap, fx, fy] of tries) {
          await place(id, where);
          const p = await point(id, fx, fy); if (!p) { seen.skipped++; continue; }
          let m = null;
          if (kind === "double-click") await page.mouse.dblclick(p.x, p.y);
          else if (kind === "two slow presses") for (let i = 0; i < 2; i++) { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(250); await page.mouse.up(); if (!i) { await page.waitForTimeout(gap); m = await measure(id, p); } }
          else for (let i = 0, n = kind === "four presses" ? 4 : 2; i < n; i++) { await page.mouse.click(p.x, p.y); if (i < n - 1 && gap) { await page.waitForTimeout(gap); if (!i) m = await measure(id, p); } }
          await done({ mode, id, where, kind, gap, fx, fy }, p, m);
        }
      }

      if (mode === "touch") {
        const tries = [["middle", 0, 0.5, 0.5, 0, 0, 60], ["middle", 16, 0.5, 0.5, 0, 0, 60], ["middle", 0, 0.5, 0.5, 0, 0, 350], ["middle", 16, 0.5, 0.5, 0, 0, 350]];
        if (full) {
          for (const [edge, fx, fy, sx, sy] of [["left", 0, 0.5, -1, 0], ["right", 1, 0.5, 1, 0], ["top", 0.5, 0, 0, -1], ["bottom", 0.5, 1, 0, 1]]) {
            tries.push([`2 px inside the ${edge} edge`, 0, fx, fy, -2 * sx, -2 * sy, 60]);
            for (const out of [3, 8, 12, 15]) tries.push([`${out} px outside the ${edge} edge`, 16, fx, fy, out * sx, out * sy, 60]);
            for (const out of [3, 8, 12]) tries.push([`${out} px outside the ${edge} edge`, 0, fx, fy, out * sx, out * sy, 60]);
          }
          for (const [corner, fx, fy, sx, sy] of [["top left", 0, 0, -1, -1], ["bottom left", 0, 1, -1, 1], ["top right", 1, 0, 1, -1], ["bottom right", 1, 1, 1, 1]]) tries.push([`9 px outside the ${corner} corner`, 16, fx, fy, 9 * sx, 9 * sy, 60]);
          tries.push(["five taps", 16, 0.5, 0.5, 0, 0, 90], ["five taps 12 px outside the left edge", 16, 0, 0.5, -12, 0, 90]);
        }
        for (const [kind, radius, fx, fy, dx, dy, gap] of tries) {
          await place(id, where);
          const p = await point(id, fx, fy, dx, dy); if (!p) { seen.skipped++; continue; }
          let m = null;
          for (let i = 0, n = kind.startsWith("five") ? 5 : 2; i < n; i++) { await touch(page, p.x, p.y, radius); if (i < n - 1) { await page.waitForTimeout(gap); if (!i) m = await measure(id, p); } }
          await done({ mode, id, where, kind, radius, gap }, p, m);
        }
      }

      if (mode === "keys") {
        for (const kind of ["Enter twice", "Space twice", "NumpadEnter twice", "Enter then Space", "Enter five times", "Space five times", "Enter held", "Space held", "Enter twice 600 ms apart"]) {
          await place(id, where);
          await page.locator(REMOVE(id)).focus();
          const key = kind.split(" ")[0];
          if (kind.endsWith("held")) { for (let i = 0; i < 14; i++) await page.keyboard.down(key); await page.keyboard.up(key); }
          else if (kind === "Enter then Space") { await page.keyboard.press("Enter"); await page.keyboard.press("Space"); }
          else for (let i = 0, n = kind.includes("five") ? 5 : 2; i < n; i++) { await page.keyboard.press(key); if (kind.includes("600") && !i) await page.waitForTimeout(600); }
          await done({ mode, id, where, kind }, null, null);
        }
      }
    }
  }
  say(`${LABEL_()} ${size.padEnd(9)} ${mode.padEnd(5)}: ${seen.tries} sequences, ${seen.asked} of them asked; projects removed ${seen.removed} (in ${seen.sequencesThatRemoved} sequences); storage changed after ${seen.changed} (projects duplicated: ${seen.added}); removing button within 16 px of the pressed point after the first press ${seen.within} times, least distance to the side ${seen.least === Infinity ? "n/a" : seen.least + " px"}; ${seen.skipped} places not reachable`);
  for (const k of Object.keys(total)) total[k] += seen[k];
  await context.close();
}
say(`${LABEL_()} TOTAL: ${total.tries} sequences, ${total.asked} asked, ${total.removed} projects removed in ${total.sequencesThatRemoved} sequences, storage changed after ${total.changed} (projects duplicated: ${total.added})`);
await browser.close();
function LABEL_() { return (process.env.RV_LABEL ?? "").padEnd(5); }
