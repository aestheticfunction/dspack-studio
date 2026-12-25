// Review probe 2: "delete" pressed again and again at ONE place of the screen, on an artifact built from the candidate.
// For each size, state of the page, place of "delete" in the window, way of pressing and point (the middle, 2 px inside
// each edge, and 6, 12 and 15 px outside each edge), a sequence of 2, 3, 6 or 10 presses, 0 to 1,000 ms apart, held 0, 40
// or 80 ms. A gap of 0 sends every press before any has been answered. Recorded for each: what every press reached,
// whether anything stored changed, which journeys are left, where "Delete it" stood from the pressed box.
// "asked": the first press reached "delete". "wrong": anything stored changed, or a press reached a control other than
// "delete" and "Keep it".
// With RV_AIM=keep the question is first asked by one press in the middle of "delete"; then "Keep it" is aimed at where it
// then stands, and THAT point is pressed again and again (the sequence in which the correction as first made, 8289b1a,
// reached "export catalog"). "asked" is then that the question opened.
//   node pj-repeat.mjs <sizes|-> <states|-> <places|-> <motion|-> [stride]     (RV_BASE, RV_LABEL, RV_OBS, RV_AIM)
// A size ending in "t" is a touch screen (taps and 16 px contacts); otherwise a mouse.
import { ACTS, CLOSE, DELETE, KEEP, MANY, FIVE, REFUND, SIGNUP, ZED, args, asking, clicks, differing, dims, frames, journeysHeld, launch, note, pick, pressTimes, r1, rect, same, say, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["320x568t", "390x844t", "844x390t", "360x740t", "1440x900", "1366x768", "1024x480"]);
const states = args(3, ["plain", "other-editor", "own-editor", "many"]);
const places = args(4, ["natural", "top", "foot"]);
const motion = args(5, ["no-preference"])[0];
const stride = Number(process.argv[6] ?? 1);
const NS = [2, 3, 6, 10], GAPS = [0, 10, 20, 30, 40, 60, 90, 150, 250, 350, 1000], HOLDS = [0, 0, 40, 80];
const POINTS = [["mid", 0, 0, 0], ["in-left", -1, 0, 2], ["in-right", 1, 0, 2], ["in-top", 0, -1, 2], ["in-bottom", 0, 1, 2]];
for (const d of [6, 12, 15]) POINTS.push([`out-left-${d}`, -1, 0, -d], [`out-right-${d}`, 1, 0, -d], [`out-top-${d}`, 0, -1, -d], [`out-bottom-${d}`, 0, 1, -d]);
const browser = await launch();
const total = { tried: 0, asked: 0, wrong: 0, wrongUnasked: 0, least: Infinity };
let turn = 0, seq = 0;
for (const sized of sizes) {
  const touch = sized.endsWith("t"), size = touch ? sized.slice(0, -1) : sized;
  const context = await browser.newContext({ viewport: dims(size), hasTouch: touch, reducedMotion: motion });
  const page = await context.newPage();
  for (const state of states) {
    const journeys = state === "many" ? MANY : FIVE;
    const target = state === "many" ? journeys.at(-1) : [SIGNUP, REFUND, ZED][turn % 3];
    let clean = null;
    const fresh = async () => {
      await seed(page, journeys);
      if (state === "other-editor") { await pick(page, CLOSE.id); await page.locator(`[data-testid="flow-edit-${CLOSE.id}"]`).click(); await page.locator('[data-testid="flow-name"]').fill("typed and not saved"); }
      await pick(page, target.id);
      if (state === "own-editor") { await page.locator(`[data-testid="flow-edit-${target.id}"]`).click(); await page.locator('[data-testid="flow-name"]').fill(`${target.name}, typed and not saved`); }
      await frames(page, 3);
      clean = await stored(page);
    };
    await fresh();
    for (const place of places) for (const how of touch ? ["tap", "contact"] : ["mouse"]) for (const [point, sx, sy, inset] of POINTS) {
      if (turn++ % stride) continue;
      seq++;
      const n = NS[seq % NS.length], gap = GAPS[(seq * 7) % GAPS.length], hold = gap === 0 ? 0 : HOLDS[(seq * 3) % HOLDS.length];
      // Back to a clean page: the question shut, the same journey shown, nothing stored changed.
      if ((await asking(page)).length) { await page.keyboard.press("Escape"); await frames(page); }
      if (!same(clean, await stored(page)) || !(await rect(page, DELETE(target.id))) || (await asking(page)).length) await fresh();
      // "delete" brought to its place in the window, as nearly as the page's ends allow.
      const bar = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
      let r = await rect(page, DELETE(target.id));
      if (place !== "natural") { await page.evaluate(([dy]) => window.scrollBy({ top: dy, behavior: "instant" }), [place === "top" ? r.top - (bar + 6) : r.bottom - (dims(size).height - 6)]); await frames(page); r = await rect(page, DELETE(target.id)); }
      const scrollBefore = await page.evaluate(() => scrollY);
      let askedFirst = null;
      if (process.env.RV_AIM === "keep") {
        await pressTimes(page, how, (r.left + r.right) / 2, (r.top + r.bottom) / 2, 1, 0);
        await page.waitForTimeout(350); // the page may be brought to the question smoothly: wait until it rests
        const k = await rect(page, KEEP(target.id));
        askedFirst = k !== null;
        if (!k) { note({ probe: "repeat", aim: "keep", size, state, place, how, point, notAsked: true }); continue; }
        r = k;
      }
      const x = sx === 0 ? (r.left + r.right) / 2 : sx < 0 ? r.left + inset : r.right - inset;
      const y = sy === 0 ? (r.top + r.bottom) / 2 : sy < 0 ? r.top + inset : r.bottom - inset;
      await clicks(page);
      await pressTimes(page, how, x, y, n, gap, hold);
      await page.waitForTimeout(60);
      const reached = await clicks(page), after = await stored(page), held = await journeysHeld(page);
      const act = await rect(page, ACTS(target.id)), keepBox = await rect(page, KEEP(target.id));
      const first = reached[0]?.c ?? "none";
      const o = {
        probe: "repeat", size, touch, state, place, how, point, n, gap, hold, motion, journey: target.id, at: [r1(x), r1(y)], deleteBox: [r1(r.left), r1(r.top), r1(r.right), r1(r.bottom)],
        reached: reached.map((c) => c.c), asked: askedFirst ?? first === `flow-delete-${target.id}`, aim: process.env.RV_AIM ?? "delete",
        changed: differing(clean, after), gone: journeys.map((j) => j.id).filter((id) => !held.includes(id)),
        open: act !== null, sideways: act ? r1(Math.max(r.left - act.right, act.left - r.right)) : null,
        keepMoved: keepBox ? r1(Math.max(Math.abs(keepBox.left - r.left), Math.abs(keepBox.top - r.top), Math.abs(keepBox.right - r.right), Math.abs(keepBox.bottom - r.bottom))) : null,
        scrolled: r1((await page.evaluate(() => scrollY)) - scrollBefore),
      };
      const other = o.reached.filter((c) => c !== "-" && c !== `flow-delete-${target.id}` && c !== `flow-keep-${target.id}`);
      o.other = other;
      o.wrong = o.changed.length > 0 || (o.asked && other.length > 0);
      total.tried++; total.asked += o.asked ? 1 : 0; total.wrong += o.wrong && o.asked ? 1 : 0; total.wrongUnasked += o.changed.length && !o.asked ? 1 : 0;
      if (o.sideways !== null) total.least = Math.min(total.least, o.sideways);
      note(o);
      if (o.wrong) say(`  WRONG ${JSON.stringify(o)}`);
    }
  }
  await context.close();
}
say(`${process.env.RV_LABEL} [${sizes}] [${states}] [${places}] ${motion}: tried ${total.tried}, asked ${total.asked}, wrong ${total.wrong}, stored changed without asking ${total.wrongUnasked}, least sideways ${total.least}`);
await browser.close();
