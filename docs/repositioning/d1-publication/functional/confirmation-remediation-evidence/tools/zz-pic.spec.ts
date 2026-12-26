import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id } from "../confirmations";
import { nextFrames, press, rect } from "./lib";
const own = CONTROLS["Restore approval…"]!; const CANVAS = id("refusal-restore"); const D = process.env.RV_PIC!;
test.use({ deviceScaleFactor: 2 });
test("pictures", async ({ page }) => {
  await own.ready(page, "280x620"); const cdp = await page.context().newCDPSession(page);
  await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await expect(page.getByTestId("toggle-inspector")).toBeFocused();
  await brought(page, CANVAS, 1); const p = (await rect(page, CANVAS))!; const [x, y] = [p.right + 10, (p.top + p.bottom) / 2];
  const mark = () => page.evaluate(([a, b]) => { const m = document.body.appendChild(document.createElement("div")); m.id = "zz-mark"; m.style.cssText = `position:fixed;left:${a! - 12}px;top:${b! - 12}px;width:24px;height:24px;border-radius:50%;border:3px solid #d6006c;box-sizing:border-box;z-index:2147483647;pointer-events:none`; }, [x, y]);
  const shot = async (n: string) => { await mark(); await page.screenshot({ path: `${D}/${n}.png` }); await page.evaluate(() => document.getElementById("zz-mark")!.remove()); };
  await shot("0"); await press(page, cdp, "tap", x, y, 1, 0); await nextFrames(page, 5); await page.waitForTimeout(400); await shot("1");
  await press(page, cdp, "tap", x, y, 1, 0); await nextFrames(page, 5); await page.waitForTimeout(400); await shot("2");
});
