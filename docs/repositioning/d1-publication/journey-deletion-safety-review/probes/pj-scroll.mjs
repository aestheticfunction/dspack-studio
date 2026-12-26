// Review probe 6: scrolling the person does on purpose while a question is open, and the cancel after it. The placement
// revision (8f7819be) keeps the pressed button where it stands on the screen; this asks whether that ever works against
// a scroll the person makes. With "delete" near the foot of the window (the question opens above it) and near the top
// (below it): the question is asked; the page is then scrolled by the wheel, by the keyboard (the focus is on "Keep it")
// and, on a touch screen, by a finger drawn over it; after each, how far the page moved and whether it stayed there
// 500 ms later. Then to both ends of the page and back. Then "Keep it" is pressed where it now stands: whether the button
// stayed under the pointer, where the page is, what five more presses there reached, whether anything stored changed.
//   node pj-scroll.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS, RV_SHOTS)
import { ACTS, DELETE, KEEP, MANY, args, asking, cdpOf, clicks, differing, dims, frames, launch, note, picture, pick, pressTimes, r1, rect, say, scrollOf, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["390x844t", "844x390t", "1024x480", "1440x900"]);
const shots = process.env.RV_SHOTS;
const browser = await launch();
let bad = 0, run = 0;
const j = MANY.at(-1);
for (const sized of sizes) for (const place of ["foot", "top"]) for (const then of ["down", "up"]) {
  const touch = sized.endsWith("t"), size = touch ? sized.slice(0, -1) : sized, { width, height } = dims(size);
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch });
  const page = await context.newPage();
  await seed(page, MANY); await pick(page, j.id);
  const bar = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  let r = await rect(page, DELETE(j.id));
  await page.evaluate(([dy]) => window.scrollBy({ top: dy, behavior: "instant" }), [place === "foot" ? r.bottom - (height - 8) : r.top - (bar + 60)]);
  await frames(page, 3);
  r = await rect(page, DELETE(j.id));
  const before = await stored(page), s0 = await scrollOf(page);
  await pressTimes(page, "mouse", (r.left + r.right) / 2, (r.top + r.bottom) / 2, 1, 0);
  const o = { probe: "scroll", size, touch, place, then, moves: [] };
  const act0 = await rect(page, ACTS(j.id)), k0 = await rect(page, KEEP(j.id)), s1 = await scrollOf(page);
  o.asked = act0 !== null; o.above = act0 ? act0.bottom <= k0.top + 1 : null; o.movedByAsking = r1(s1.y - s0.y);
  o.keepAtPressedPlace = k0 ? r1(Math.max(Math.abs(k0.top - r.top), Math.abs(k0.left - r.left))) : null;
  o.hintAtFirst = await page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-flows"] [role="group"] p')].map((p) => p.textContent).find((t) => t.includes("“Delete it” is")) ?? null);
  const moved = async (what, doIt, want) => {
    const a = await scrollOf(page); await doIt(); await page.waitForTimeout(250);
    const b = await scrollOf(page); await page.waitForTimeout(500);
    const c = await scrollOf(page);
    const m = { what, want, moved: r1(b.y - a.y), later: r1(c.y - a.y), sideways: r1(c.x - a.x), atEnd: c.y <= 0 || c.y >= c.max - 1 };
    m.kept = Math.abs(m.later - m.moved) <= 1; m.went = m.atEnd || (want > 0 ? m.moved > 0 : m.moved < 0);
    o.moves.push(m);
  };
  const sign = then === "down" ? 1 : -1;
  await moved(`wheel ${sign * 90}`, () => page.mouse.wheel(0, sign * 90), sign);
  await moved(`wheel ${-sign * 40}`, () => page.mouse.wheel(0, -sign * 40), -sign);
  await moved(sign > 0 ? "ArrowDown x3" : "ArrowUp x3", async () => { for (let i = 0; i < 3; i++) await page.keyboard.press(sign > 0 ? "ArrowDown" : "ArrowUp"); }, sign);
  if (touch) await moved(`finger drawn ${-sign * 110}`, async () => {
    const cdp = await cdpOf(page), [x, y] = [width / 2, height / 2];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 5 }] });
    for (let i = 1; i <= 10; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - (sign * 110 * i) / 10, id: 5 }] }); await page.waitForTimeout(12); }
    await page.waitForTimeout(90);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }, sign);
  o.focusAfterScrolling = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  // To both ends: nothing holds the page.
  await page.mouse.wheel(0, -100000); await page.waitForTimeout(300); o.reachedTop = (await scrollOf(page)).y === 0;
  await page.mouse.wheel(0, 100000); await page.waitForTimeout(300); const e = await scrollOf(page); o.reachedFoot = e.y >= e.max - 1;
  o.stillAsking = (await asking(page)).join() === j.id;
  o.hintAfterScroll = await page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-flows"] [role="group"] p')].map((p) => p.textContent).find((t) => t.includes("“Delete it” is")) ?? null);
  // Back to where "Keep it" can be seen, by the wheel, as a person would; then press it where it stands.
  let k = await rect(page, KEEP(j.id));
  await page.mouse.wheel(0, k.top - height / 2); await page.waitForTimeout(350);
  k = await rect(page, KEEP(j.id));
  const actNow = await rect(page, ACTS(j.id));
  o.deleteItInViewAfterScrolling = actNow.top >= bar && actNow.bottom <= height;
  const sBefore = await scrollOf(page), h = await page.evaluate(() => document.querySelector('[data-testid="preview-flows"] [role="group"]').getBoundingClientRect().height);
  if (shots && then === "down") await picture(page, `${shots}/${size}-${place}-scrolled.png`, `${size}, "delete" first at the ${place}: scrolled by hand, before "Keep it"`);
  await clicks(page);
  const [x, y] = [(k.left + k.right) / 2, (k.top + k.bottom) / 2];
  await pressTimes(page, "mouse", x, y, 1, 0);
  const d = await rect(page, DELETE(j.id)), sAfter = await scrollOf(page);
  o.closed = (await asking(page)).length === 0;
  o.buttonStayed = d ? r1(Math.max(Math.abs(d.top - k.top), Math.abs(d.left - k.left))) : null;
  o.pageOnCancel = r1(sAfter.y - sBefore.y); o.questionHeight = r1(h);
  await pressTimes(page, "mouse", x, y, 5, 40);
  o.reached = (await clicks(page)).map((c) => c.c);
  o.changed = differing(before, await stored(page));
  o.wrong = [
    !o.asked && "not asked", o.keepAtPressedPlace > 1 && "Keep it not at the pressed place", o.moves.some((m) => !m.went) && "a scroll did not move the page", o.moves.some((m) => !m.kept) && "the page did not stay where it was scrolled",
    o.moves.some((m) => Math.abs(m.sideways) > 0.5) && "moved sideways", !o.reachedTop && "top not reached", !o.reachedFoot && "foot not reached", !o.stillAsking && "the question closed by scrolling",
    !o.closed && "not closed by Keep it", o.buttonStayed > 1 && "the button moved under the pointer on cancel", o.changed.length && "stored changed",
    o.reached.some((c) => c !== `flow-delete-${j.id}` && c !== `flow-keep-${j.id}`) && "a later press reached something else",
  ].filter(Boolean);
  run++; bad += o.wrong.length ? 1 : 0;
  note(o);
  say(`${o.wrong.length ? "NOT OK" : "ok    "} ${size} ${place} ${then}: question ${o.above ? "above" : "below"}; asking moved the page ${o.movedByAsking}; ${o.moves.map((m) => `${m.what}: ${m.moved}${m.kept ? "" : ` then ${m.later}`}`).join("; ")}; on cancel the page moved ${o.pageOnCancel} (question ${o.questionHeight} high), the button ${o.buttonStayed}; hint "${o.hintAtFirst}" -> "${o.hintAfterScroll}"${o.wrong.length ? ` :: ${o.wrong.join("; ")}` : ""}`);
  await context.close();
}
say(`${process.env.RV_LABEL}: cases ${run}, not ok ${bad}`);
await browser.close();
