// Review probe 10: where the focus is after "Delete it" has been pressed once, and after it has been pressed again at
// the same place (PJS-AC7: "the focus is on the words that say what was done, never on the body"). By mouse, by tap, and
// by Enter and Space on the focused button. Also whether the place pressed is inside the words' box or in the blank
// kept under it.
//   node pj-after-focus.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS)
import { ACTS, DELETE, FIVE, args, dims, frames, journeysHeld, launch, note, pick, pressTimes, rect, say, seed } from "./pj-lib.mjs";
const sizes = args(2, ["390x844", "1440x900"]);
const browser = await launch();
const focusNow = (page) => page.evaluate(() => { const a = document.activeElement; return a === document.body ? "body" : (a?.getAttribute("role") ?? a?.getAttribute("data-testid") ?? a?.tagName); });
const tally = {};
for (const size of sizes) for (const by of ["mouse", "tap", "Enter", "Space"]) for (const n of [1, 2, 3, 6]) for (const j of [FIVE[0], FIVE[1], FIVE[4]]) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: by === "tap" });
  const page = await context.newPage();
  await seed(page); await pick(page, j.id);
  await page.locator(DELETE(j.id)).click(); await frames(page, 3);
  const a = await rect(page, ACTS(j.id)), [x, y] = [(a.left + a.right) / 2, (a.top + a.bottom) / 2];
  const o = { probe: "after-focus", size, by, n, journey: j.id, focus: [] };
  if (by === "mouse" || by === "tap") for (let i = 0; i < n; i++) { await pressTimes(page, by, x, y, 1, 0); await page.waitForTimeout(60); o.focus.push(await focusNow(page)); }
  else { await page.keyboard.press("Tab"); for (let i = 0; i < n; i++) { await page.keyboard.press(by); await frames(page, 2); o.focus.push(await focusNow(page)); } }
  const s = await rect(page, '[data-testid="preview-flows"] [role="status"]');
  o.placeInsideWords = s ? x >= s.left && x <= s.right && y >= s.top && y <= s.bottom : null;
  o.said = await page.evaluate(() => document.querySelector('[data-testid="preview-flows"] [role="status"]')?.textContent ?? null);
  const heldNow = await journeysHeld(page); o.gone = FIVE.map((f) => f.id).filter((id) => !heldNow.includes(id));
  note(o);
  const key = `${by}, pressed ${n === 1 ? "once" : "more than once"}`;
  tally[key] ??= { cases: 0, onWords: 0, onBody: 0, other: 0, insideWords: 0 };
  const last = o.focus.at(-1); tally[key].cases++; tally[key].onWords += last === "status" ? 1 : 0; tally[key].onBody += last === "body" ? 1 : 0; tally[key].other += last !== "status" && last !== "body" ? 1 : 0; tally[key].insideWords += o.placeInsideWords ? 1 : 0;
  await context.close();
}
for (const [k, t] of Object.entries(tally)) say(`${process.env.RV_LABEL}: ${k}: ${t.cases} cases; focus at the end on the words ${t.onWords}, on the body ${t.onBody}, elsewhere ${t.other}; the pressed place inside the words' box ${t.insideWords}`);
await browser.close();
