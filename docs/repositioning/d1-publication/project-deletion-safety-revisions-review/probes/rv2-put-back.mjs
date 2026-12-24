// Second review, probe 9: what a cancel does to the page and to the focus (PDS-D9 to D11, PDS-AC15). Remove is pressed once,
// with it standing where asking must move the page (just below the application bar, or at the window's bottom edge) or
// where it need not (the middle). Then the question is left in one of several ways, with or without the person having
// scrolled in between, and the probe records: whether the question closed, where Remove stands against where it was
// pressed, how far the cancel itself moved the page, whether Remove is in view, where the focus is, and whether anything
// stored differs. It judges nothing; summarise-put-back.py does, and the same run against the build reviewed before shows
// what is new.
//   node rv2-put-back.mjs <sizes|-> <mouse,touch|-> [cards]      (RV_BASE, RV_LABEL, RV_OBS; RV_PLACES; RV_WAYS)
// RV_NO_ANCHOR=1: the browser does not itself move the page when something above what is seen grows or shrinks (scroll
// anchoring off, as in a browser that has none), so that what the cancel moves is the product's doing alone.
import { ACTS, FIVE, REMOVE, args, cdpOf, differing, dims, frames, launch, note, rect, same, say, seed, shut, stored } from "./rv-lib.mjs";

const sizes = args(2, ["320x568", "390x844", "640x360", "844x390", "1024x768", "1440x900", "500x800", "1920x1080"]);
const modes = args(3, ["mouse", "touch"]);
const cards = args(4, ["0", "2"]).map(Number);
const PLACES = (process.env.RV_PLACES ?? "bar:21,bar:39,mid,bottom").split(",");
const WAYS = (process.env.RV_WAYS ?? "keep,escape,enter,bare,tab,other,scroll+keep,scroll-up+keep,far+escape,far-up+escape,scroll+bare,scroll+tab,there-and-back+keep,arrows+escape,one-px+keep,two-px+keep").split(",");
const LABEL = (process.env.RV_LABEL ?? "").padEnd(8);
const browser = await launch();
const r1 = (n) => (n === null || n === undefined ? null : Math.round(n * 10) / 10);

for (const size of sizes) for (const mode of modes) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: mode === "touch" });
  const page = await context.newPage();
  const NO_ANCHOR = process.env.RV_NO_ANCHOR === "1";
  const seeded = async () => { await seed(page); if (NO_ANCHOR) { await page.addStyleTag({ content: "* { overflow-anchor: none !important }" }); await frames(page); } };
  await page.goto(`${process.env.RV_BASE}/`); await seeded();
  const clean = await stored(page), H = dims(size).height, W = dims(size).width;
  const foot = () => page.evaluate(() => {
    for (let e = document.elementFromPoint(innerWidth / 2, 3); e; e = e.parentElement) if (/sticky|fixed/.test(getComputedStyle(e).position)) return e.getBoundingClientRect().bottom;
    return 0;
  });
  const press = (x, y) => (mode === "mouse" ? page.mouse.click(x, y) : page.touchscreen.tap(x, y));
  // The person scrolls: the wheel, or one finger drawn over the page (slowly, and held at the end, so that nothing coasts).
  const scrollBy = async (dy) => {
    if (mode === "mouse") { await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, dy); }
    else {
      const cdp = await cdpOf(page), x = Math.min(W - 6, 30), y0 = dy > 0 ? H - 40 : 110;
      let left = dy, y = y0;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 3 }] });
      while (Math.abs(left) > 0.5) { const step = Math.sign(left) * Math.min(8, Math.abs(left)); y -= step; left -= step; if (y < 70 || y > H - 5) break; await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y, id: 3 }] }); await page.waitForTimeout(12); }
      await page.waitForTimeout(150);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await page.waitForTimeout(120); await frames(page);
  };
  const state = (id) => page.evaluate(([q, id, bar]) => {
    const e = document.querySelector(q), a = document.activeElement, shown = e && getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().height > 0;
    const r = shown ? e.getBoundingClientRect() : null;
    return {
      open: !!document.querySelector(`[data-testid="project-delete-confirm-${id}"]`), top: r ? r.top : null, y: scrollY, x: scrollX,
      bottom: r ? r.bottom : null,
      inView: r ? r.top >= bar - 0.5 && r.bottom <= innerHeight + 0.5 && e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)) : false,
      focus: a ? (a.getAttribute("data-testid") ?? `${a.tagName.toLowerCase()}:${(a.textContent ?? "").trim().slice(0, 16)}`) : null,
      focusShown: a ? a.matches(":focus-visible") : false,
    };
  }, [REMOVE(id), id, bar]);
  let bar = 0;
  const tally = { tried: 0, asked: 0 };
  for (const card of cards) for (const place of PLACES) for (const way of WAYS) {
    await shut(page); await page.keyboard.press("Escape");
    if (await page.locator('[data-testid^="project-rename-input-"]').count()) await page.keyboard.press("Escape");
    if (!same(clean, await stored(page))) await seeded();
    const id = FIVE[card].id; bar = await foot();
    const [where, n] = place.split(":");
    await page.evaluate(([q, where, n, bar]) => {
      const e = document.querySelector(q), r = e.getBoundingClientRect();
      if (where === "mid") e.scrollIntoView({ block: "center", behavior: "instant" });
      else scrollBy({ top: where === "bar" ? r.top - bar - Number(n) : r.bottom - innerHeight + 2, behavior: "instant" });
    }, [REMOVE(id), where, n, bar]); await frames(page);
    const b = await rect(page, REMOVE(id));
    if (!b || (where === "bar" && Math.abs(b.top - bar - Number(n)) > 1.5) || b.top < bar || b.bottom > H) { note({ size, mode, card, place, way, unplaced: true }); continue; }
    tally.tried++;
    const before = await state(id);
    await press((b.left + b.right) / 2, (b.top + b.bottom) / 2); await frames(page);
    const asked = await state(id);
    if (!asked.open) { note({ size, mode, card, place, way, notAsked: true }); continue; }
    tally.asked++;
    // What the person does before leaving.
    const [first, last] = way.includes("+") ? way.split("+") : [null, way];
    if (first === "scroll") await scrollBy(60);
    if (first === "scroll-up") await scrollBy(-60);
    if (first === "far") await scrollBy(H);
    if (first === "far-up") await scrollBy(-H);
    if (first === "there-and-back") { const y = await page.evaluate(() => scrollY); await scrollBy(60); await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await frames(page); }
    if (first === "arrows") { for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown"); await page.waitForTimeout(250); await frames(page); }
    if (first === "one-px") { await page.evaluate(() => scrollBy({ top: 1, behavior: "instant" })); await frames(page); }
    if (first === "two-px") { await page.evaluate(() => scrollBy({ top: 2, behavior: "instant" })); await frames(page); }
    const mid = await state(id);
    // How the question is left.
    let how = last, aimed = null;
    if (last === "keep") {
      const k = await page.evaluate((id) => { const e = [...document.querySelectorAll(`[data-testid="project-${id}"] [role=group] button`)].find((x) => x.textContent.trim() === "Keep it"); const r = e.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, hit: e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)) }; }, id);
      if (k.hit) await press(k.x, k.y); else { how = "keep (out of view: Escape)"; await page.keyboard.press("Escape"); }
    } else if (last === "escape") await page.keyboard.press("Escape");
    else if (last === "enter") await page.keyboard.press("Enter");
    else if (last === "tab") await page.keyboard.press("Tab");
    else if (last === "bare") {
      // A place in the window that is no control and not the question: the nearest such to the window's left edge, below the bar.
      const p = await page.evaluate(([id, bar]) => {
        const group = document.querySelector(`[data-testid="project-${id}"] [role=group]`);
        for (let y = innerHeight - 6; y > bar + 6; y -= 14) for (const x of [4, innerWidth - 4, innerWidth / 2]) { const e = document.elementFromPoint(x, y); if (e && !group.contains(e) && !e.closest("a, button, input, label, select, textarea")) return { x, y, on: e.tagName.toLowerCase() + (e.className ? "." + String(e.className).split(" ")[0] : "") }; }
        return null;
      }, [id, bar]);
      if (!p) { note({ size, mode, card, place, way, noBarePlace: true }); continue; }
      aimed = p.on; await press(p.x, p.y);
    } else if (last === "other") {
      const p = await page.evaluate(([id, bar]) => {
        for (const e of document.querySelectorAll('[data-testid^="project-rename-"]')) { if (e.getAttribute("data-testid").endsWith(id)) continue; const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (r.top > bar && r.bottom < innerHeight && e.contains(document.elementFromPoint(x, y))) return { x, y, on: e.getAttribute("data-testid") }; }
        return null;
      }, [id, bar]);
      if (!p) { note({ size, mode, card, place, way, noOtherControlInView: true }); continue; }
      aimed = p.on; await press(p.x, p.y);
    }
    await page.waitForTimeout(120); await frames(page);
    const after = await state(id), now = await stored(page);
    note({
      size, mode, card, place, way, how, aimed, bar: r1(bar),
      askingMoved: r1(asked.y - before.y), personMoved: r1(mid.y - asked.y), cancelMoved: r1(after.y - mid.y), sideways: r1(after.x - before.x),
      anchoring: !NO_ANCHOR, removeTop: r1(after.top), removeBottom: r1(after.bottom), windowHeight: H,
      closed: !after.open, off: after.top === null ? null : r1(after.top - before.top), inView: after.inView, focus: after.focus, focusShown: after.focusShown,
      renameOpened: (await page.locator('[data-testid^="project-rename-input-"]').count()) > 0, changed: same(clean, now) ? [] : differing(clean, now),
    });
  }
  say(`${LABEL} ${size.padEnd(9)} ${mode.padEnd(5)}: ${tally.tried} placed, ${tally.asked} asked`);
  await context.close();
}
await browser.close();
