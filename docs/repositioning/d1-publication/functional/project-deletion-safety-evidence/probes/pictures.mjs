// The cards before Remove is pressed and with the question open, one picture each. node pictures.mjs <folder> <label> [sizes]   (PDS_BASE; loopback only)
import { ACTING, PROJECTS, REMOVE, frames, launch, open } from "./lib.mjs";
const [folder, label, sizes = "320x568,390x844,1440x900"] = process.argv.slice(2);
const browser = await launch();
for (const size of sizes.split(",")) {
  const page = await open(browser, size, { deviceScaleFactor: 2 });
  const id = PROJECTS[1].id;
  await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(id));
  await page.mouse.move(1, 1); await page.waitForTimeout(400);
  await page.screenshot({ path: `${folder}/${label}-${size}-before.png` });
  await page.locator(REMOVE(id)).click(); await page.locator(ACTING(id)).waitFor(); await frames(page);
  await page.mouse.move(1, 1); await page.waitForTimeout(400);
  await page.screenshot({ path: `${folder}/${label}-${size}-asked.png` });
  await page.context().close();
}
await browser.close();
