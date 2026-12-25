// Review probe 1: the defect at the baseline. On an artifact built from main, "delete" in Preview is activated ONCE, by
// mouse, by tap, by Enter and by Space, on each of the review's journeys; with and without that journey's editor open and
// something typed into it. Recorded: whether the journey is gone, which stored records changed, where the focus went,
// whether the editor and what was typed survived, and what four further presses at the same place reached.
//   node pj-baseline.mjs <sizes|-> <shots dir|->     (RV_BASE, RV_LABEL, RV_OBS)
import { ACTS, DELETE, FIVE, FLOWS_KEY, args, clicks, differing, dims, frames, journeysHeld, launch, note, picture, pick, pressTimes, rect, say, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["390x844", "1440x900"]);
const shots = process.argv[3] && process.argv[3] !== "-" ? process.argv[3] : null;
const browser = await launch();
const total = { tried: 0, deleted: 0, asked: 0 };
for (const size of sizes) for (const how of ["mouse", "tap", "Enter", "Space"]) for (const editor of [false, true]) {
  const context = await browser.newContext({ viewport: dims(size), hasTouch: how === "tap" });
  const page = await context.newPage();
  for (const j of FIVE) {
    await seed(page);
    await pick(page, j.id);
    if (editor) {
      await page.locator(`[data-testid="flow-edit-${j.id}"]`).click();
      await page.locator('[data-testid="flow-name"]').fill(`${j.name} (typed, not saved)`);
    }
    await frames(page);
    const before = await stored(page), held = await journeysHeld(page);
    const r = await rect(page, DELETE(j.id));
    const [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    await clicks(page);
    const first = shots && size === sizes[0] && how === "mouse" && !editor && j === FIVE[0];
    if (first) await picture(page, `${shots}/${size}-before.png`, `${size}: before one mouse press on "delete" of "${j.name}"`);
    if (how === "mouse" || how === "tap") await pressTimes(page, how, x, y, 1, 0);
    else { await page.locator(DELETE(j.id)).focus(); await page.keyboard.press(how); await frames(page, 3); }
    const after = await stored(page), now = await journeysHeld(page);
    const o = {
      probe: "baseline", size, how, editor, journey: j.id,
      deleted: !now.includes(j.id), gone: held.filter((id) => !now.includes(id)), changed: differing(before, after),
      asked: (await rect(page, ACTS(j.id))) !== null,
      focus: await page.evaluate(() => (document.activeElement === document.body ? "body" : (document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "?"))),
      editorOpen: (await page.locator('[data-testid="flow-editor"]').count()) > 0,
      first: await clicks(page),
    };
    if (first) await picture(page, `${shots}/${size}-after.png`, `${size}: after ONE mouse press on "delete" of "${j.name}"`);
    if (how === "mouse" || how === "tap") { await pressTimes(page, how, x, y, 4, 60); o.fourMore = await clicks(page); o.afterFourMore = await journeysHeld(page); }
    total.tried++; total.deleted += o.deleted ? 1 : 0; total.asked += o.asked ? 1 : 0;
    note(o);
  }
  await context.close();
}
say(`${process.env.RV_LABEL}: one activation of "delete": tried ${total.tried}, journey deleted ${total.deleted}, a question asked ${total.asked}`);
await browser.close();
