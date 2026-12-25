// What one deletion stores, printed whole: PJS_BASE=... node bytes.mjs <journey>. Run on main and on the correction, the two outputs are compared byte for
// byte (bytes.sh). Every record of localStorage; only the three times that opening a project writes are set to 0.
import { ACTING, DELETE, FLOWS_KEY, JOURNEYS, box, frames, launch, open, pick } from "./lib.mjs";
const id = process.argv[2], browser = await launch(), page = await open(browser, "1440x900");
await pick(page, id);
await page.locator(DELETE(id)).click(); await frames(page);
if (await box(page, ACTING(id))) await page.locator(ACTING(id)).click();
await page.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k)).length === n, [FLOWS_KEY, JOURNEYS.length - 1]); await frames(page);
console.log(await page.evaluate(() => Object.keys(localStorage).sort().map((k) => k + " " + localStorage.getItem(k).replace(/"(createdAt|updatedAt|lastOpenedAt)":\d+/g, '"$1":0')).join("\n")));
await browser.close();
