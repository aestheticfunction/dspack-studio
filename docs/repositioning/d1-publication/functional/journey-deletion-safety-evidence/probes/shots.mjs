// Pictures of the question and of the words after it: node shots.mjs <out-prefix>
import { ACTING, DELETE, frames, launch, open, pick, sizeOf } from "./lib.mjs";
const out = process.argv[2], browser = await launch();
for (const [size, id, unsaved] of [["1440x900", "flow.checkout", true], ["390x844", "flow.long", false], ["280x653", "flow.checkout", true]]) {
  const page = await open(browser, size, { deviceScaleFactor: 2 });
  await pick(page, id);
  if (unsaved) { await page.getByTestId(`flow-edit-${id}`).click(); await page.getByTestId("flow-name").fill("Check out"); }
  await page.locator(DELETE(id)).scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}-${size}-1-before.png` });
  await page.locator(DELETE(id)).evaluate((e) => e.click()); await frames(page);
  await page.screenshot({ path: `${out}-${size}-2-asked.png` });
  await page.locator(ACTING(id)).click(); await frames(page);
  await page.screenshot({ path: `${out}-${size}-3-deleted.png` });
  await page.context().close();
}
const page = await open(browser, "390x844", { touch: true, isMobile: true, deviceScaleFactor: 2 });
await pick(page, "flow.checkout");
const cdp = await page.context().newCDPSession(page);
await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2.5 });
await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", inline: "center" }), DELETE("flow.checkout")); await page.waitForTimeout(600);
await page.locator(DELETE("flow.checkout")).evaluate((e) => e.click()); await frames(page);
await page.screenshot({ path: `${out}-390x844-pinched-2.5-asked.png` });
await browser.close();
