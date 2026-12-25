// Review probe 3: a deletion made on purpose. For each journey, by mouse, tap, Enter and Space, with another journey's
// editor open and something typed into it or not: "delete" is activated once (the question must not change anything
// stored), then "Delete it" is activated once. Recorded: which journeys are left, which stored records changed, the exact
// string then stored for the project's journeys (to be compared with what main stores for the same deletion, RV_MAIN=1:
// there "delete" is activated once and that is all), whether the surfaces listed are the same, whether the other editor
// kept what was typed, where the focus is and what it says. Then the place of "Delete it" is pressed nine more times
// (0, 40 and 150 ms apart by turns): what those presses reached and whether anything more changed.
//   node pj-deliberate.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS, RV_MAIN)
import { createHash } from "node:crypto";
import { ACTS, CLOSE, DELETE, FIVE, FLOWS_KEY, SIGNUP, args, clicks, differing, dims, frames, journeysHeld, launch, note, picture, pick, pressTimes, rect, say, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["390x844", "1440x900"]);
const MAIN = process.env.RV_MAIN === "1";
const shots = process.env.RV_SHOTS;
const browser = await launch();
const total = { tried: 0, exact: 0, wrong: 0, later: 0 };
const surfacesListed = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-your-surfaces"] button, [data-testid="preview-reference-surfaces"] button')].map((b) => b.textContent.trim()));
let turn = 0;
for (const size of sizes) for (const how of ["mouse", "tap", "Enter", "Space"]) for (const other of [false, true]) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: how === "tap" });
  const page = await context.newPage();
  for (const j of FIVE) {
    if (other && j === CLOSE) continue; // the other editor is CLOSE's
    await seed(page);
    if (other) { await pick(page, CLOSE.id); await page.locator(`[data-testid="flow-edit-${CLOSE.id}"]`).click(); await page.locator('[data-testid="flow-name"]').fill("typed in another journey's editor"); }
    await pick(page, j.id);
    await frames(page, 3);
    const before = await stored(page), surfaces = await surfacesListed(page);
    const activate = async (q) => {
      const r = await rect(page, q), [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
      if (how === "mouse" || how === "tap") await pressTimes(page, how, x, y, 1, 0);
      else { await page.locator(q).focus(); await page.keyboard.press(how); await frames(page, 3); }
      return [x, y];
    };
    await activate(DELETE(j.id));
    const o = { probe: "deliberate", size, how, other, journey: j.id, main: MAIN };
    let at = null;
    if (!MAIN) {
      o.changedByAsking = differing(before, await stored(page));
      o.focusAsked = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName);
      if (shots && turn === 0) await picture(page, `${shots}/${size}-question.png`, `${size}: the question about "${j.name}", before "Delete it"`);
      if (how === "Enter" || how === "Space") {
        // By keyboard as a person would: one Tab from "Keep it", which has the focus, then the key.
        await page.keyboard.press("Tab");
        o.tabReached = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
        const r = await rect(page, ACTS(j.id)); at = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
        await page.keyboard.press(how); await frames(page, 3);
      } else at = await activate(ACTS(j.id));
    }
    await page.waitForTimeout(80);
    const after = await stored(page), held = await journeysHeld(page);
    o.gone = FIVE.map((f) => f.id).filter((id) => !held.includes(id));
    o.changed = differing(before, after);
    o.flowsSha = createHash("sha256").update(after.local[FLOWS_KEY] ?? "").digest("hex");
    o.surfacesSame = JSON.stringify(surfaces) === JSON.stringify(await surfacesListed(page));
    o.otherEditor = other ? await page.locator('[data-testid="flow-name"]').inputValue().catch(() => null) : null;
    o.focus = await page.evaluate(() => { const a = document.activeElement; return a === document.body ? "body" : `${a?.getAttribute("role") ?? a?.tagName}: ${(a?.textContent ?? "").trim().slice(0, 90)}`; });
    o.exact = o.gone.length === 1 && o.gone[0] === j.id && o.changed.length === 1 && o.changed[0] === `local:${FLOWS_KEY} changed` && o.surfacesSame && (!other || o.otherEditor === "typed in another journey's editor");
    if (shots && turn === 0 && !MAIN) await picture(page, `${shots}/${size}-deleted.png`, `${size}: after one deliberate "Delete it" on "${j.name}"`);
    if (!MAIN && at && (how === "mouse" || how === "tap")) {
      await clicks(page);
      for (const gap of [0, 40, 150]) await pressTimes(page, how, at[0], at[1], 3, gap);
      o.later = (await clicks(page)).map((c) => c.c);
      o.changedLater = differing(after, await stored(page));
      o.laterWrong = o.later.some((c) => c !== "-") || o.changedLater.length > 0;
      total.later += o.laterWrong ? 1 : 0;
    }
    total.tried++; total.exact += o.exact ? 1 : 0; total.wrong += o.exact ? 0 : 1; turn++;
    note(o);
    if (!o.exact || o.laterWrong) say(`  NOT EXACT ${JSON.stringify(o)}`);
  }
  await context.close();
}
say(`${process.env.RV_LABEL}: deliberate deletions tried ${total.tried}; exactly that journey gone, one record changed, surfaces and the other editor as they were: ${total.exact}; otherwise ${total.wrong}; sequences in which a later press reached a control or changed something: ${total.later}`);
await browser.close();
