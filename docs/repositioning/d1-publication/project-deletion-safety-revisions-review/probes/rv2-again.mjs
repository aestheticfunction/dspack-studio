// Second review, probe 8: a card's Remove pressed again and again at one place of the screen, with the state recorded
// after every press: whether the question is open, where Remove stands against where it stood when first pressed, how far
// the page has moved, what the press reached, whether the card is lifted, and where the focus is. At the end: what was
// removed, which stored records differ, what was downloaded. Written for the review of PDS-TR-1; it shares the first
// review's library, which is unedited, and nothing with the candidate's probes.
//   node rv2-again.mjs <sizes|-> <touch16,touch1,mouse|-> [cards]      (RV_BASE, RV_LABEL, RV_OBS)
// A mode "touchN" is a contact of N px radius (touch1 is Playwright's own tap).
// By the environment:
//   RV_PLACES   where Remove stands before the first press: mid | bottom | bar:N (its top N px below the application bar's foot)
//   RV_AIMS     where the presses go, against Remove's box before the first press: c | in:FX:FY | above:D:FX | below:D:FX | left:D:FY | right:D:FY
//   RV_OTHER    what else is open when Remove is first pressed: none | question:prev | question:next | rename:prev | rename:next | rename:same
//               (another card's question; a Rename field on the card before, on the card after, or on the card itself)
//   RV_MOTION   no-preference (the default, as most people have it) | reduce
//   RV_CSS_ZOOM a CSS zoom on the root element, as the candidate's sweep sets it (0.5)
//   RV_BROWSER_ZOOM  a browser's own zoom, emulated: the window's CSS size divided by it, and that many device pixels to a CSS pixel
//   RV_PRESSES  how many (6);  RV_GAP  ms between them (80);  RV_HOVER  ms the mouse rests on the place before its first press (300)
//   RV_NUDGE    after the first press has asked, the page is moved by this many px under the person's hand (the wheel, or one
//               finger drawn slowly over the page), and the presses go on at the same place of the screen
import { FIVE, OWN, REMOVE, REPORTED, args, clicksSeen, differing, dims, frames, launch, listed, note, rect, same, say, seed, shut, stored, touch, watchClicks } from "./rv-lib.mjs";

const env = (k, d) => (process.env[k] ?? d).split(",").filter(Boolean);
const sizes = args(2, [...REPORTED, ...OWN]);
const modes = args(3, ["touch16", "touch1", "mouse"]);
const cards = args(4, ["0", "1", "2"]).map(Number);
const PLACES = env("RV_PLACES", "mid"), AIMS = env("RV_AIMS", "c"), OTHERS = env("RV_OTHER", "none");
const MOTION = process.env.RV_MOTION ?? "no-preference", CSS_ZOOM = Number(process.env.RV_CSS_ZOOM ?? 1), BROWSER_ZOOM = Number(process.env.RV_BROWSER_ZOOM ?? 1);
const PRESSES = Number(process.env.RV_PRESSES ?? 6), GAP = Number(process.env.RV_GAP ?? 80), HOVER = Number(process.env.RV_HOVER ?? 300), NUDGE = Number(process.env.RV_NUDGE ?? 0);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(8);
const browser = await launch();
const r1 = (n) => (n === null ? null : Math.round(n * 10) / 10);
// What a press may reach without being a press on another control: Remove, the question's own two buttons, or no control.
const own = (c) => /^project-delete-|^button:Keep it|^button:Remove it/.test(c);
const control = (c) => !own(c) && !/^project-rv-|^projects-|^div:|^p:|^h\d:|^main|^header|^html|^body|^section|^span:|^\?|^ul|^li|^footer|^nav/.test(c);
const total = { sequences: 0, asked: 0, removed: 0, changed: 0, other: 0, away: 0, downloads: 0 };

for (const size of sizes) for (const mode of modes) {
  const d = dims(size);
  const viewport = BROWSER_ZOOM === 1 ? d : { width: Math.round(d.width / BROWSER_ZOOM), height: Math.round(d.height / BROWSER_ZOOM) };
  const context = await browser.newContext({ viewport, deviceScaleFactor: BROWSER_ZOOM, hasTouch: mode !== "mouse", reducedMotion: MOTION, acceptDownloads: true });
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  let downloads = 0; page.on("download", () => downloads++);
  const prepare = async () => {
    await seed(page);
    if (CSS_ZOOM !== 1) { await page.addStyleTag({ content: `html { zoom: ${CSS_ZOOM} }` }); await frames(page); }
    await watchClicks(page);
  };
  await page.goto(`${process.env.RV_BASE}/`); await prepare();
  const clean = await stored(page);
  // The application bar's foot as it is on the screen (the root's scroll-padding is its height at a zoom of 1 only).
  const foot = () => page.evaluate(() => {
    for (let e = document.elementFromPoint(innerWidth / 2, 3); e; e = e.parentElement) if (/sticky|fixed/.test(getComputedStyle(e).position)) return e.getBoundingClientRect().bottom;
    return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  });
  const seen = { sequences: 0, asked: 0, removed: 0, changed: 0, other: 0, away: 0, downloads: 0, far: 0, reached: new Set() };
  for (const card of cards) for (const other of OTHERS) for (const place of PLACES) for (const aim of AIMS) {
    await shut(page); await page.keyboard.press("Escape");
    if (!same(clean, await stored(page))) await prepare();
    await clicksSeen(page); downloads = 0;
    const id = FIVE[card].id;
    // What else is open.
    let otherId = null;
    if (other !== "none") {
      const [what, which] = other.split(":"), o = FIVE[card + (which === "prev" ? -1 : which === "same" ? 0 : 1)];
      if (!o) continue;
      otherId = o.id;
      await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(o.id)); await frames(page);
      if (mode === "mouse") await page.locator(`[data-testid="project-${what === "question" ? "delete" : "rename"}-${o.id}"]`).click();
      else await page.locator(`[data-testid="project-${what === "question" ? "delete" : "rename"}-${o.id}"]`).tap();
      await frames(page);
    }
    // Where Remove stands.
    const bar = await foot();
    const [where, n] = place.split(":");
    await page.evaluate(([q, where, n, bar]) => {
      const e = document.querySelector(q), r = e.getBoundingClientRect();
      if (where === "mid") e.scrollIntoView({ block: "center", behavior: "instant" });
      else scrollBy({ top: where === "bar" ? r.top - bar - Number(n) : r.bottom - innerHeight + 2, behavior: "instant" });
    }, [REMOVE(id), where, n, bar]); await frames(page);
    const b = await rect(page, REMOVE(id));
    if (!b) { note({ size, mode, card, other, place, aim, unplaced: "Remove is not shown" }); continue; }
    if (where === "bar" && Math.abs(b.top - bar - Number(n)) > 1.5) { note({ size, mode, card, other, place, aim, unplaced: "the page's end keeps Remove from the place" }); continue; }
    const [how, p, q] = aim.split(":"), w = b.right - b.left, h = b.bottom - b.top;
    const [x, y] = how === "c" ? [b.left + w / 2, b.top + h / 2]
      : how === "in" ? [b.left + w * Number(p), b.top + h * Number(q)]
      : how === "above" ? [b.left + w * Number(q), b.top - Number(p)]
      : how === "below" ? [b.left + w * Number(q), b.bottom + Number(p)]
      : how === "left" ? [b.left - Number(p), b.top + h * Number(q)]
      : [b.right + Number(p), b.top + h * Number(q)];
    if (y < bar + 1 || y > viewport.height - 1 || x < 1 || x > viewport.width - 1) { note({ size, mode, card, other, place, aim, unplaced: "the place is under the bar or outside the window" }); continue; }
    const state = () => page.evaluate(([q, id]) => {
      const e = document.querySelector(q), cardOf = document.querySelector(`[data-testid="project-${id}"]`), a = document.activeElement;
      const shown = e && getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().height > 0;
      return {
        open: !!document.querySelector(`[data-testid="project-delete-confirm-${id}"]`), top: shown ? e.getBoundingClientRect().top : null, y: scrollY, x: scrollX,
        lift: cardOf ? getComputedStyle(cardOf).transform : null,
        focus: a ? (a.getAttribute("data-testid") ?? `${a.tagName.toLowerCase()}:${(a.textContent ?? "").trim().slice(0, 16)}`) : null,
      };
    }, [REMOVE(id), id]);
    if (mode === "mouse") { await page.mouse.move(x, y); await page.waitForTimeout(HOVER); }
    const before = await state(), steps = [];
    for (let i = 0; i < PRESSES; i++) {
      const lift = (await state()).lift;
      if (mode === "mouse") await page.mouse.click(x, y); else await touch(page, x, y, mode === "touch1" ? 0 : Number(mode.slice(5)));
      await page.waitForTimeout(GAP);
      const s = await state();
      steps.push({ reached: await clicksSeen(page), open: s.open, off: s.top === null ? null : r1(s.top - before.top), moved: r1(s.y - before.y), sideways: r1(s.x - before.x), lift: lift === "none" ? 0 : lift, focus: s.focus });
      if (i === 0 && NUDGE && s.open) {
        if (mode === "mouse") { await page.mouse.wheel(0, NUDGE); await page.mouse.move(x, y); }
        else {
          // One finger drawn over the page, away from the card's buttons, slowly, and held before it lifts so that nothing coasts.
          const fx = Math.max(4, Math.min(viewport.width - 4, x < viewport.width / 2 ? viewport.width - 12 : 12)), fy = NUDGE > 0 ? viewport.height - 30 : Math.max(bar + 40, 110), n = 16 + Math.abs(NUDGE);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: fx, y: fy, id: 5 }] });
          for (let k = 1; k <= n; k++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: fx, y: fy - Math.sign(NUDGE) * k, id: 5 }] }); await page.waitForTimeout(10); }
          await page.waitForTimeout(160);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        }
        await page.waitForTimeout(200);
        steps[0].nudged = r1((await state()).y - s.y);
      }
    }
    await page.waitForTimeout(120);
    const now = await stored(page), changed = same(clean, now) ? [] : differing(clean, now);
    const removed = FIVE.length - (await listed(page)).filter((k) => FIVE.some((f) => f.id === k)).length;
    const asked = steps[0].open && steps[0].reached.some((c) => c === `project-delete-${id}`);
    // After it had asked: a press that reached a control which is neither Remove nor the question's own.
    const others = asked ? steps.slice(1).flatMap((s) => s.reached.filter(control)).map((c) => c.replace(/^project-(\w+)-.*/, "$1")) : [];
    // Each time Remove is shown again after a cancel: how far it stands from where it was pressed.
    const offs = steps.filter((s, i) => i > 0 && !s.open && s.off !== null).map((s) => Math.abs(s.off)), far = offs.length ? Math.max(...offs) : 0;
    seen.sequences++; if (asked) seen.asked++; seen.removed += removed; if (changed.length) seen.changed++; seen.downloads += downloads;
    if (others.length) { seen.other++; for (const o of others) seen.reached.add(o); }
    if (asked && far > 1) seen.away++; if (asked) seen.far = Math.max(seen.far, far);
    note({ size, mode, card, other, otherId, place, aim, nudge: NUDGE, motion: MOTION, cssZoom: CSS_ZOOM, browserZoom: BROWSER_ZOOM, bar: r1(bar), x: r1(x), y: r1(y), asked, steps, others, far: r1(far), removed, changed, downloads });
    if (mode === "mouse") await page.mouse.move(2, viewport.height - 2);
  }
  say(`${LABEL} ${size.padEnd(9)} ${mode.padEnd(7)}: ${seen.sequences} sequences of ${PRESSES} presses, ${seen.asked} whose first press asked; projects removed ${seen.removed}; after asking, a press reached another control in ${seen.other}${seen.other ? ` (${[...seen.reached].join(", ")})` : ""}; stored records differed after ${seen.changed}; downloads ${seen.downloads}; Remove shown again more than 1 px from where it was pressed in ${seen.away} (at most ${r1(seen.far)} px)`);
  for (const k of Object.keys(total)) total[k] += seen[k];
  await context.close();
}
say(`${LABEL} TOTAL: ${JSON.stringify(total)}`);
await browser.close();
