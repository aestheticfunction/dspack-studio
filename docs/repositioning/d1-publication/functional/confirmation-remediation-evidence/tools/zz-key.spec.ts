import { test, expect } from "../a2ui-version";
import { CONTROLS, cancel } from "../confirmations";
import { nextFrames, note } from "./lib";
const own = CONTROLS["Restore approval…"]!;
for (const settle of [false, true]) test(`the menu by key, settled ${settle}`, async ({ page }) => {
  test.setTimeout(120_000);
  await own.ready(page, "300x580");
  await page.evaluate(() => void (document.head.appendChild(document.createElement("style")).textContent = "body * { letter-spacing: 1px !important; }"));
  let opened = 0; const lost: unknown[] = [];
  for (let i = 0; i < 20; i++) {
    if (await page.getByTestId("inspector").isVisible()) await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByTestId("inspector")).toBeHidden();
    if (settle && i) await expect(page.getByTestId("toggle-inspector")).toBeFocused();
    await page.getByTestId("version-select").focus();
    await page.keyboard.press("ArrowUp"); await nextFrames(page, 6);
    if (await page.getByTestId("version-restore").count()) { opened++; await page.keyboard.press("Enter"); await expect(page.locator(own.safe)).toBeFocused(); await cancel(page, own); }
    else lost.push(await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName));
  }
  note({ settle, opened, lost });
});
