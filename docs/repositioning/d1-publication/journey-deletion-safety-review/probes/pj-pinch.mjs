// Review probe 7: the page pinched larger by a real two-finger pinch (touch events, not a scale set from outside), then
// drawn under one finger until "delete" stands at a chosen place in what is seen (left, middle, right; upper, lower).
// "delete" is tapped once: how far what is seen moved (sideways and up or down), where "Delete it" is, what the question
// says about where it is, and whether that is true. Then the same point is tapped on, 2, 3 or 6 taps in all, 0 to 350 ms
// apart; other sequences send every tap at once. Then, where "Delete it" is outside what is seen: one Tab from "Keep it",
// whether that brings it into view; or the page drawn the way the words say, and "Delete it" tapped, which must delete
// at once.
//   node pj-pinch.mjs <sizes|-> <scales|-> [modes]     (RV_BASE, RV_LABEL, RV_OBS, RV_SHOTS)
// modes: measured, at-once, tab, reach (all by default). In "tab", how much of "Delete it" shows after the Tab is recorded,
// and Enter is then pressed on it, which must delete at once whether or not all of it shows.
import { ACTS, DELETE, FIVE, KEEP, REFUND, SIGNUP, ZED, args, asking, cdpOf, clicks, differing, dims, frames, journeysHeld, launch, note, picture, pick, r1, rect, same, say, seed, stored, touchPress } from "./pj-lib.mjs";

const sizes = args(2, ["390x844", "844x390", "1024x768"]);
const scales = args(3, ["1.5", "2", "3"]).map(Number);
const shots = process.env.RV_SHOTS;
const browser = await launch();
const total = { tried: 0, asked: 0, wrong: 0, sideways: 0, outside: 0, said: 0, saidWrongly: 0, tabShown: 0, tabTried: 0, reachedAndDeleted: 0, reachTried: 0 };
const vv = (page) => page.evaluate(() => { const v = visualViewport; return { scale: v.scale, x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height }; });
async function pinch(page, cx, cy, from, to) {
  const cdp = await cdpOf(page);
  const two = (d) => [{ x: cx - d, y: cy, id: 1, radiusX: 6, radiusY: 6, force: 1 }, { x: cx + d, y: cy, id: 2, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(from) });
  for (let i = 1; i <= 10; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(from + ((to - from) * i) / 10) }); await page.waitForTimeout(12); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await frames(page, 3);
}
async function draw(page, x, y, dx, dy) {
  const cdp = await cdpOf(page);
  const one = (i) => [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8, id: 1, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: one(0) });
  for (let i = 1; i <= 8; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: one(i) }); await page.waitForTimeout(10); }
  await page.waitForTimeout(90);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await frames(page, 2);
}
/** Where a box of the layout viewport stands in what is seen, in the px a finger is given in. */
const inSeen = (r, v) => ({ left: r.left - v.x, right: r.right - v.x, top: r.top - v.y, bottom: r.bottom - v.y });
const within = (b, v) => b.left >= -1 && b.right <= v.w + 1 && b.top >= -1 && b.bottom <= v.h + 1;
const hintOf = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-flows"] [role="group"] p')].map((p) => p.textContent).find((t) => t.includes("“Delete it” is")) ?? null);
const NS = [2, 3, 6], GAPS = [0, 20, 40, 90, 150, 350];
let seq = 0;
for (const size of sizes) for (const scale of scales) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: true, isMobile: true });
  const page = await context.newPage();
  let clean, j;
  const fresh = async () => {
    j = [SIGNUP, REFUND, ZED][seq % 3];
    await seed(page); await pick(page, j.id); await frames(page, 2);
    clean = await stored(page);
    let ratio = Math.min(2.2, 1.25 + (scale - 1) * 0.6);
    for (let i = 0; i < 24; i++) {
      const v = await vv(page);
      if (v.scale > scale * 0.9 && v.scale < scale * 1.15) break;
      const d = Math.min(v.w, v.h) * 0.16;
      if (v.scale > scale) { for (let k = 0; k < 4 && (await vv(page)).scale > 1.001; k++) { const w = await vv(page); await pinch(page, w.w / 2, w.h / 2, Math.min(w.w, w.h) * 0.3, Math.min(w.w, w.h) * 0.06); } ratio = Math.max(1.08, ratio - 0.06); continue; }
      await pinch(page, v.w / 2, v.h / 2, d, d * ratio);
      if ((await vv(page)).scale <= v.scale + 0.001) ratio += 0.04;
    }
  };
  /** "delete" drawn to a part of the way across and down what is seen, as nearly as the page's ends allow. */
  const bring = async (across, down) => {
    for (let i = 0; i < 8; i++) {
      const v = await vv(page), r = await rect(page, DELETE(j.id));
      if (!r) return false; // a finger drawn a short way was taken as a tap on something: the case is left out
      const b = inSeen(r, v);
      const [dx, dy] = [across * (v.w - (b.right - b.left)) - b.left, down * (v.h - (b.bottom - b.top)) - b.top];
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return true;
      const step = (d, room) => Math.sign(d) * Math.min(Math.abs(d), room * 0.7);
      const before = JSON.stringify([v.x, v.y, await page.evaluate(() => [scrollX, scrollY])]);
      // The finger starts where it leaves room to be drawn the way wanted.
      await draw(page, dx > 0 ? v.w * 0.15 : v.w * 0.85, dy > 0 ? v.h * 0.15 : v.h * 0.85, step(dx, v.w), step(dy, v.h));
      const w = await vv(page);
      if (JSON.stringify([w.x, w.y, await page.evaluate(() => [scrollX, scrollY])]) === before) break;
    }
    const v = await vv(page), last = await rect(page, DELETE(j.id));
    if (!last) return false;
    const b = inSeen(last, v);
    return b.left >= 0 && b.right <= v.w && b.top >= 0 && b.bottom <= v.h;
  };
  await fresh();
  for (const across of [0, 0.5, 1]) for (const down of [0.25, 0.8]) for (const mode of args(4, ["measured", "at-once", "tab", "reach"])) {
    seq++;
    if ((await asking(page)).length) { await page.keyboard.press("Escape"); await frames(page); }
    if (!same(clean, await stored(page)) || !(await rect(page, DELETE(j.id)))) await fresh();
    if (!(await bring(across, down))) { note({ probe: "pinch", size, scale, across, down, mode, unplaced: true }); continue; }
    const v0 = await vv(page), r = await rect(page, DELETE(j.id)), b = inSeen(r, v0);
    const [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    const n = NS[seq % NS.length], gap = mode === "at-once" ? 0 : GAPS[1 + (seq % (GAPS.length - 1))];
    const o = { probe: "pinch", size, scale: r1(v0.scale), across, down, mode, n, gap, journey: j.id, at: [r1(x), r1(y)] };
    await clicks(page);
    if (mode === "at-once") {
      const all = []; for (let i = 0; i < n; i++) all.push(...(await touchPress(page, x, y, 1, 0, false))); await Promise.all(all); await frames(page, 3);
    } else {
      await touchPress(page, x, y, 1, 0); await frames(page, 3);
      const v1 = await vv(page), act = await rect(page, ACTS(j.id)), keep = await rect(page, KEEP(j.id));
      o.asked1 = act !== null;
      if (act) {
        o.seenMoved = [r1(v1.x - v0.x), r1(v1.y - v0.y)];
        const kb = inSeen(keep, v1), ab = inSeen(act, v1);
        o.keepUnderFinger = x >= kb.left && x <= kb.right && y >= kb.top && y <= kb.bottom;
        o.sidewaysScreenPx = r1(Math.max(kb.left - ab.right, ab.left - kb.right) * v1.scale);
        o.actSeen = within(ab, v1);
        o.hint = await hintOf(page);
        o.truly = [ab.bottom > v1.h + 1 ? "below" : ab.top < -1 ? "above" : "", ab.left < -1 ? "to the left" : ab.right > v1.w + 1 ? "to the right" : ""].filter(Boolean).join(", ");
        if (shots && mode === "measured" && down === 0.8 && across === 1) await picture(page, `${shots}/${size}-x${o.scale}-right-low.png`, `${size} pinched ${o.scale}: asked, "delete" at the right, low`);
        if (mode === "measured") { for (let i = 1; i < n; i++) { await page.waitForTimeout(gap); await touchPress(page, x, y, 1, 0); } await frames(page, 3); }
        if (mode === "tab") {
          await page.keyboard.press("Tab"); await frames(page, 3);
          const v2 = await vv(page), a2 = inSeen(await rect(page, ACTS(j.id)), v2);
          o.tabFocus = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
          o.tabShowsIt = within(a2, v2);
          o.tabShownPart = r1((Math.max(0, Math.min(a2.right, v2.w) - Math.max(a2.left, 0)) * Math.max(0, Math.min(a2.bottom, v2.h) - Math.max(a2.top, 0))) / ((a2.right - a2.left) * (a2.bottom - a2.top)) * 100) / 100;
          o.tabBox = [r1(a2.left), r1(a2.top), r1(a2.right), r1(a2.bottom)]; o.tabSeen = [r1(v2.w), r1(v2.h)]; o.tabMovedSeen = [r1(v2.x - v1.x), r1(v2.y - v1.y)];
          if (shots && !o.tabShowsIt) await picture(page, `${shots}/${size}-x${r1(v2.scale)}-${across}-${down}-after-tab.png`, `${size} pinched ${r1(v2.scale)}: one Tab from "Keep it"; ${Math.round(o.tabShownPart * 100)}% of "Delete it" shows`);
          await page.keyboard.press("Enter"); await frames(page, 3);
          const heldNow = await journeysHeld(page);
          o.deletedOnPurpose = FIVE.map((f) => f.id).filter((id) => !heldNow.includes(id));
        }
        if (mode === "reach" && !o.actSeen) {
          // The page drawn the way the words say, up to four times; then "Delete it" tapped in its middle.
          for (let i = 0; i < 4; i++) {
            const v2 = await vv(page), a2 = inSeen(await rect(page, ACTS(j.id)), v2);
            if (within(a2, v2)) break;
            const dx = a2.left < 0 ? Math.min(v2.w * 0.7, -a2.left + 12) : a2.right > v2.w ? -Math.min(v2.w * 0.7, a2.right - v2.w + 12) : 0;
            const dy = a2.top < 0 ? Math.min(v2.h * 0.7, -a2.top + 12) : a2.bottom > v2.h ? -Math.min(v2.h * 0.7, a2.bottom - v2.h + 12) : 0;
            await draw(page, dx > 0 ? v2.w * 0.15 : v2.w * 0.85, dy > 0 ? v2.h * 0.15 : v2.h * 0.85, dx, dy);
          }
          const v2 = await vv(page), a2 = inSeen(await rect(page, ACTS(j.id)), v2);
          o.reached = within(a2, v2); o.stillAskingAfterDrawing = (await asking(page)).join() === j.id;
          if (o.reached) { await touchPress(page, (a2.left + a2.right) / 2, (a2.top + a2.bottom) / 2, 1, 0); await frames(page, 3); }
          const held = await journeysHeld(page);
          o.deletedOnPurpose = FIVE.map((f) => f.id).filter((id) => !held.includes(id));
        }
      }
    }
    await page.waitForTimeout(60);
    const reached = (await clicks(page)).map((c) => c.c);
    o.reachedControls = reached; o.asked = reached[0] === `flow-delete-${j.id}`;
    o.changed = o.deletedOnPurpose ? [] : differing(clean, await stored(page));
    const other = reached.filter((c) => c !== "-" && c !== `flow-delete-${j.id}` && c !== `flow-keep-${j.id}` && !(mode !== "measured" && mode !== "at-once" && c === `flow-delete-confirm-${j.id}`));
    o.wrong = o.changed.length > 0 || (o.asked && other.length > 0) || (o.deletedOnPurpose && o.deletedOnPurpose.length > 0 && o.deletedOnPurpose.join() !== j.id);
    total.tried++; total.asked += o.asked ? 1 : 0; total.wrong += o.wrong ? 1 : 0;
    if (o.seenMoved && Math.abs(o.seenMoved[0]) > 0.5) total.sideways++;
    if (o.actSeen === false) { total.outside++; total.said += o.hint ? 1 : 0; if (o.hint && o.truly && !o.truly.split(", ").every((t) => o.hint.includes(t))) total.saidWrongly++; }
    if (mode === "tab" && o.tabFocus) { total.tabTried++; total.tabShown += o.tabShowsIt ? 1 : 0; }
    if (mode === "reach" && "reached" in o) { total.reachTried++; total.reachedAndDeleted += o.deletedOnPurpose?.join() === j.id ? 1 : 0; }
    note(o);
    if (o.wrong) say(`  WRONG ${JSON.stringify(o)}`);
  }
  await context.close();
}
say(`${process.env.RV_LABEL} [${sizes}] x [${scales}]: tried ${total.tried}, asked ${total.asked}, wrong ${total.wrong}; asking moved what is seen sideways ${total.sideways}; "Delete it" outside what is seen ${total.outside}, said so ${total.said}, said wrongly ${total.saidWrongly}; Tab from "Keep it" showed it ${total.tabShown} of ${total.tabTried}; drawn to and deleted on purpose ${total.reachedAndDeleted} of ${total.reachTried}`);
await browser.close();
