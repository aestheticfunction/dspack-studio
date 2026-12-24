// What else the confirmation does, measured the same way on any artifact: the keyboard, leaving it, focus, and more than two presses.
// node behaviour.mjs [sizes]   (PDS_BASE names the artifact's server; loopback only.)
import { ACTING, PROJECTS, REMOVE, box, frames, held, launch, open, seed } from "./lib.mjs";
const sizes = process.argv[2]?.split(",") ?? ["390x844", "1440x900"];
const browser = await launch();
const active = (page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName.toLowerCase());
const asking = async (page, id) => Boolean(await box(page, ACTING(id)));
const snapshot = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
for (const size of sizes) {
  const page = await open(browser, size);
  const id = PROJECTS[1].id;
  const say = (what, result) => console.log(`${size}  ${what.padEnd(66)} ${result}`);
  const again = async () => { await seed(page); await page.locator(REMOVE(id)).scrollIntoViewIfNeeded(); };
  const outcome = async () => { await page.waitForTimeout(120); const h = await held(page); return `removed ${PROJECTS.length - h.length}; asking ${await asking(page, id)}; focus ${await active(page)}`; };
  await again(); await page.locator(REMOVE(id)).click(); say("pressed once by mouse", await outcome());
  for (const key of ["Enter", "Space"]) {
    await again(); await page.locator(REMOVE(id)).focus(); await page.keyboard.press(key); say(`${key} on Remove`, await outcome());
    await page.keyboard.press(key); say(`${key} on Remove, twice`, await outcome());
  }
  await again(); await page.locator(REMOVE(id)).focus();
  for (let i = 0; i < 9; i++) await page.keyboard.down("Enter"); await page.keyboard.up("Enter"); say("Enter held on Remove (9 key-downs)", await outcome());
  let before = await (await again(), snapshot(page));
  await page.locator(REMOVE(id)).click(); await page.keyboard.press("Escape"); say("Escape", `${await outcome()}; data unchanged ${before === (await snapshot(page))}`);
  await again(); before = await snapshot(page); await page.locator(REMOVE(id)).click(); await page.keyboard.press("Tab"); say("Tab, once", `${await outcome()}; data unchanged ${before === (await snapshot(page))}`);
  await again(); before = await snapshot(page); await page.locator(REMOVE(id)).click(); await page.keyboard.press("Shift+Tab"); say("Shift+Tab, once", `${await outcome()}; data unchanged ${before === (await snapshot(page))}`);
  await again(); before = await snapshot(page); await page.locator(REMOVE(id)).click(); await page.locator("#your-projects-h").click(); say("the page pressed elsewhere", `${await outcome()}; data unchanged ${before === (await snapshot(page))}`);
  await again(); await page.locator(REMOVE(id)).click(); await page.locator(ACTING(id)).click(); say("the acting button pressed", await outcome());
  const keys = await page.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)), id); say("records left under the removed project's id", String(keys.length));
  for (const n of [3, 4, 6]) {
    await again(); const p = await box(page, REMOVE(PROJECTS[0].id)); await page.evaluate((y) => scrollBy({ top: y, behavior: "instant" }), p.top - 300); await frames(page, 2);
    const q = await box(page, REMOVE(PROJECTS[0].id));
    for (let i = 0; i < n; i++) { await page.mouse.click((q.left + q.right) / 2, (q.top + q.bottom) / 2); await page.waitForTimeout(100); }
    say(`the first card's Remove pressed ${n} times at one place, 100 ms apart`, `removed ${PROJECTS.length - (await held(page)).length} of 3`);
  }
  await page.context().close();
}
await browser.close();
