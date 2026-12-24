// Review probe 6 (made from probe 2 by make-trace-probe.py; see that file): the page pinched larger by a real two-finger pinch (touch events, not a scale set from outside), then
// moved under one finger until a card's Remove stands at a chosen place in what is seen: at its left edge, a quarter
// across, in the middle, at its right edge, cut in half by the left edge and by the right edge; in the middle of its
// height, near its bottom and near its top. Then Remove is tapped at one place of the screen: twice, and on to six times.
// Recorded for every sequence: the scale; how far what is seen moved, sideways and up or down, when the question
// opened and again after the second tap; where the removing button then stood from the finger, in px of the screen; what
// each tap reached; what was removed; whether anything stored changed. Also the keyboard (Enter twice on a pinched
// page) and, where the context is not a phone, a mouse double-click.
//   node rv-pinch.mjs <sizes|-> <spreads|-> [cards]       (RV_BASE, RV_LABEL, RV_OBS)
// A size ending in "m" is an emulated phone or tablet (mobile viewport); one ending in "d" a desktop with a touch screen.
import { ACTS, FIVE, REMOVE, args, cdpOf, clicksSeen, differing, dims, frames, launch, listed, note, r1, rect, same, say, seed, shut, stored, touch, watchClicks } from "./rv-lib.mjs";

const sizes = args(2, ["320x568m", "390x844m", "412x915m", "844x390m", "915x412m", "768x1024m", "1024x768m", "1280x720d", "1440x900d"]);
const spreads = args(3, ["1.3", "1.8", "3"]).map(Number);
const cards = args(4, ["0", "1", "2"]).map(Number);
const LABEL = (process.env.RV_LABEL ?? "").padEnd(5);
const browser = await launch();
const total = { tries: 0, asked: 0, removed: 0, sequencesThatRemoved: 0, removedByTwo: 0, movedSideways: 0, changed: 0 };

const seenOf = (page) => page.evaluate(() => { const v = visualViewport; return { scale: v.scale, x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, pageX: v.pageLeft, pageY: v.pageTop }; });
/** Two fingers moved apart about a point of the screen (positions in the page's px from the corner of what is seen, as the browser takes them). */
async function pinch(page, cx, cy, from, to) {
  const cdp = await cdpOf(page);
  const two = (d) => [{ x: cx - d, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + d, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(from) });
  for (let i = 1; i <= 10; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(from + ((to - from) * i) / 10) }); await page.waitForTimeout(12); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await frames(page, 3);
}
/** One finger drawn across the screen and rested before it is lifted, so that nothing is flung. */
async function drag(page, x, y, dx, dy) {
  const cdp = await cdpOf(page);
  const one = (i) => [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8, id: 1, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: one(0) });
  for (let i = 1; i <= 8; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: one(i) }); await page.waitForTimeout(10); }
  await page.waitForTimeout(90);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await frames(page, 2);
}

for (const sized of sizes) for (const spread of spreads) {
  const size = sized.slice(0, -1), mobile = sized.endsWith("m");
  const context = await browser.newContext({ viewport: dims(size), hasTouch: true, isMobile: mobile });
  const page = await context.newPage();
  await page.goto(`${process.env.RV_BASE}/`);
  let clean;
  const seen = { tries: 0, asked: 0, removed: 0, sequencesThatRemoved: 0, removedByTwo: 0, movedSideways: 0, changed: 0, pan: 0, panAfterKeep: 0, least: Infinity, unplaced: 0, scale: 0 };

  /** Seed, load, and pinch: a load shows the whole page again. */
  const fresh = async () => {
    await seed(page); await watchClicks(page); clean = await stored(page);
    // Pinched until the scale is near the one wanted. A pinch that goes too far is undone (fingers together, to the whole
    // page) and tried again with the fingers moved less.
    let ratio = Math.min(2.2, 1.25 + (spread - 1) * 0.6);
    for (let i = 0; i < 24; i++) {
      const v = await seenOf(page);
      if (v.scale > spread * 0.88 && v.scale < spread * 1.2) break;
      const d = Math.min(v.w, v.h) * 0.16;
      if (v.scale > spread) { for (let j = 0; j < 4 && (await seenOf(page)).scale > 1.001; j++) { const w = await seenOf(page); await pinch(page, w.w / 2, w.h / 2, Math.min(w.w, w.h) * 0.3, Math.min(w.w, w.h) * 0.06); } ratio = Math.max(1.08, ratio - 0.06); continue; }
      await pinch(page, v.w / 2, v.h / 2, d, d * ratio);
      if ((await seenOf(page)).scale <= v.scale + 0.001) ratio += 0.04;
    }
    seen.scale = r1((await seenOf(page)).scale);
    await measureSlop();
  };
  const reset = async () => {
    await shut(page);
    if (!same(clean, await stored(page))) await fresh();
    await clicksSeen(page);
  };
  /** Remove's box from the corner of what is seen, in the page's px. */
  const inSeen = async (q) => { const r = await rect(page, q), v = await seenOf(page); return r && { left: r.left - v.x, right: r.right - v.x, top: r.top - v.y, bottom: r.bottom - v.y, v }; };
  /** Draw the page under a finger until Remove's left edge and top are at the wanted place of what is seen. */
  const bring = async (id, wantLeft, wantTop) => {
    // First within reach at all: the browser's own scroll to it, as a person would have scrolled the page there.
    await page.evaluate((q) => document.querySelector(q)?.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }), REMOVE(id));
    await frames(page);
    // A finger must move a little before the page follows it (the slop): that much is added to each move, and learnt
    // from what each move did. An axis along which the page did not follow at all is at its end and is left alone.
    const end = { x: false, y: false };
    for (let i = 0; i < 16; i++) {
      const b = await inSeen(REMOVE(id)); if (!b) return "Remove is not shown";
      const dx = end.x ? 0 : wantLeft(b) - b.left, dy = end.y ? 0 : wantTop(b) - b.top;
      if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) break;
      const lim = 0.4, part = (d, room) => (Math.abs(d) < 1.5 ? 0 : Math.max(-room * lim, Math.min(room * lim, d + (Math.sign(d) * slop.px) / b.v.scale)));
      // One direction at a time: the browser holds a drag that is mostly up or down to that line.
      const mx = part(dx, b.v.w), my = mx ? 0 : part(dy, b.v.h);
      await drag(page, b.v.w / 2 - mx / 2, b.v.h / 2 - my / 2, mx, my);
      const now = await inSeen(REMOVE(id)); if (!now) return "Remove is not shown";
      const [gx, gy] = [now.left - b.left, now.top - b.top];
      if (process.env.RV_DEBUG) console.log(`   move ${i}: want ${r1(dx)},${r1(dy)} dragged ${r1(mx)},${r1(my)} moved ${r1(gx)},${r1(gy)} slop ${r1(slop.px)} scale ${r1(b.v.scale)}`);
      if (mx && Math.abs(gx) < 0.3) end.x = true; else if (mx && Math.abs(mx) < b.v.w * lim - 0.1) slop.px = Math.max(0, Math.min(30, slop.px * 0.4 + 0.6 * (Math.abs(mx) - Math.abs(gx)) * b.v.scale));
      if (my && Math.abs(gy) < 0.3) end.y = true;
    }
    const b = await inSeen(REMOVE(id));
    // Up and down, the page's ends may keep it from the wanted place; sideways it must be there.
    return b && Math.abs(wantLeft(b) - b.left) < 4 ? "" : end.x ? `the page goes no further sideways: ${r1(wantLeft(b) - b.left)} px short` : "not brought there in sixteen moves";
  };
  const slop = { px: 16 };
  const measureSlop = async () => {};

  await fresh();
  if (process.env.RV_SCALE_ONLY) { say(`${sized} wanted ${spread}: pinched to ${seen.scale}`); await context.close(); continue; }
  const across = { "at the left edge": (b) => 3 / b.v.scale, "a quarter across": (b) => (b.v.w - (b.right - b.left)) * 0.25, "in the middle": (b) => (b.v.w - (b.right - b.left)) / 2, "at the right edge": (b) => b.v.w - (b.right - b.left) - 3 / b.v.scale, "cut by the left edge": (b) => -(b.right - b.left) * 0.5, "cut by the right edge": (b) => b.v.w - (b.right - b.left) * 0.5 };
  const down = { "mid-height": (b) => (b.v.h - (b.bottom - b.top)) / 2, "near the bottom": (b) => b.v.h - (b.bottom - b.top) - 4 / b.v.scale, "near the top": (b) => b.v.h * 0.12 };

  for (const card of cards) for (const [ax, wantLeft] of Object.entries(across)) for (const [ay, wantTop] of Object.entries(down)) { if (process.env.RV_ONLY && !process.env.RV_ONLY.split("|").includes(`${ax}/${ay}`)) continue;
    const id = FIVE[card].id;
    const kinds = ay === "mid-height" ? [["tap", 0.5, 0, 70], ["tap", 0.2, 16, 70], ["tap", 0.8, 16, 400], ["Enter twice"], ...(mobile ? [] : [["double-click", 0.5]])] : [["tap", 0.5, 16, 70]];
    for (const [kind, fx, radius, gap] of kinds) {
      await reset();
      const why = await bring(id, wantLeft, wantTop);
      if (why) { seen.unplaced++; note({ size: sized, spread, id, across: ax, down: ay, kind, unplaced: why }); continue; }
      const b = await inSeen(REMOVE(id)), s = b.v.scale;
      // The finger: on the part of Remove that shows.
      const left = Math.max(b.left, 0.5), right = Math.min(b.right, b.v.w - 0.5), top = Math.max(b.top, 0.5), bottom = Math.min(b.bottom, b.v.h - 0.5);
      const x = left + (right - left) * (fx ?? 0.5), y = (top + bottom) / 2;
      if (right - left < 2 || bottom - top < 2) { seen.unplaced++; note({ size: sized, spread, id, across: ax, down: ay, kind, unplaced: "too little of Remove shows" }); continue; }
      const under = await page.evaluate(([q, x, y]) => document.querySelector(q).contains(document.elementFromPoint(x, y)), [REMOVE(id), x + b.v.x, y + b.v.y]);
      if (!under) { seen.unplaced++; note({ size: sized, spread, id, across: ax, down: ay, kind, unplaced: "something lies over Remove there" }); continue; }
      const before = b.v;
      const press = async () => {
        if (kind === "tap") await touch(page, x, y, radius ? radius / s : 0);
        else if (kind === "double-click") await page.mouse.click(x, y);
        else await page.keyboard.press("Enter");
      };
      if (kind === "Enter twice") await page.locator(REMOVE(id)).focus({ preventScroll: true }).catch(() => page.evaluate((q) => document.querySelector(q).focus({ preventScroll: true }), REMOVE(id)));
      const trace = [];
      const tr = async (after) => { const v = await seenOf(page), r = await rect(page, REMOVE(id)); const f = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), c = e?.closest("button, a, input") ?? e?.closest("p, h3, [role=group]") ?? e; const n = (c) => c ? (c.getAttribute("data-testid") ?? `${c.tagName.toLowerCase()}:${(c.textContent ?? "").trim().slice(0, 20)}`) : null; return { under: n(c), focus: n(document.activeElement), scrollY: Math.round(scrollY * 10) / 10 }; }, [x + v.x, y + v.y]); trace.push({ after, seenPageX: r1(v.pageX), seenPageY: r1(v.pageY), offsetY: r1(v.y), scrollY: f.scrollY, removeTopInSeen: r ? r1(r.top - v.y) : null, removeLeftInSeen: r ? r1(r.left - v.x) : null, under: f.under, focus: f.focus }); };
      await tr(0);
      await press();
      await page.waitForTimeout(gap ?? 70); await frames(page);
      await tr(1);
      const asked = (await rect(page, ACTS(id))) !== null;
      const mid = await seenOf(page), a = await inSeen(ACTS(id));
      const pan = r1((mid.pageX - before.pageX) * s), panDown = r1((mid.pageY - before.pageY) * s);
      const aside = a ? r1(Math.max(a.left - x, x - a.right, 0) * s) : null, reach = a ? r1(Math.hypot(Math.max(a.left - x, x - a.right, 0), Math.max(a.top - y, y - a.bottom, 0)) * s) : null;
      const underFinger = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y)?.closest("button, a, input, p, h3") ?? document.elementFromPoint(x, y); return e ? (e.getAttribute("data-testid") ?? (e.textContent ?? "").trim().slice(0, 20)) : null; }, [x + mid.x, y + mid.y]);
      await press();
      await page.waitForTimeout(90); await frames(page);
      await tr(2);
      const afterTwo = await listed(page), end2 = await seenOf(page);
      const panAfterSecond = r1((end2.pageX - mid.pageX) * s);
      for (let i = 0; i < 4; i++) { await press(); await page.waitForTimeout(80); await tr(i + 3); }
      const afterSix = await listed(page), now = await stored(page), clicks = await clicksSeen(page);
      const removedByTwo = FIVE.length - FIVE.filter((p) => afterTwo.includes(p.id)).length, removed = FIVE.length - FIVE.filter((p) => afterSix.includes(p.id)).length;
      const changed = same(clean, now) ? [] : differing(clean, now);
      seen.tries++; if (asked) seen.asked++; seen.removed += removed; seen.removedByTwo += removedByTwo; if (removed) seen.sequencesThatRemoved++; if (changed.length) seen.changed++;
      if (asked) { seen.pan = Math.max(seen.pan, Math.abs(pan)); if (Math.abs(pan) >= 1) seen.movedSideways++; if (aside !== null) seen.least = Math.min(seen.least, aside); seen.panAfterKeep = Math.max(seen.panAfterKeep, Math.abs(panAfterSecond)); }
      note({ size: sized, spread, scale: r1(s), id, across: ax, down: ay, kind, fx, radius, gap, x: r1(x), y: r1(y), asked, pan, panDown, aside, reach, underFinger, panAfterSecond, trace, removedByTwo, removed, clicks, changed });
    }
  }
  say(`${LABEL} ${sized.padEnd(9)} pinched to ${String(seen.scale).padEnd(4)}: ${seen.tries} sequences, ${seen.asked} asked; removed by two presses ${seen.removedByTwo}, by six ${seen.removed} (in ${seen.sequencesThatRemoved} sequences); what is seen moved sideways on asking ${seen.movedSideways} times, by up to ${r1(seen.pan)} px of the screen; the removing button at least ${seen.least === Infinity ? "n/a" : seen.least} px of the screen to the side of the finger; moved sideways after the second press by up to ${r1(seen.panAfterKeep)} px; storage changed after ${seen.changed}; ${seen.unplaced} places not reachable`);
  for (const k of Object.keys(total)) total[k] += seen[k];
  await context.close();
}
say(`${LABEL} TOTAL: ${total.tries} sequences, ${total.asked} asked; removed by two presses ${total.removedByTwo}, by six ${total.removed} in ${total.sequencesThatRemoved} sequences; moved sideways on asking ${total.movedSideways} times; storage changed after ${total.changed}`);
await browser.close();
