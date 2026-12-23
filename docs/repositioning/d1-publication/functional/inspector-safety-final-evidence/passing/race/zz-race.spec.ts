// Evidence only: the sheet closed, then the version button focused and ArrowUp pressed, with the page's zero timers delayed by 0 to 40 ms:
// how often the menu did not open, with and without waiting for the focus that closing gives back.
import { expect, test } from "./a2ui-version";
import { openSample, showInspector } from "./workspace";
import { appendFileSync } from "node:fs";
for (const wait of [false, true]) test(`race wait=${wait}`, async ({ page }) => {
  test.setTimeout(100_000);
  await page.addInitScript(() => { const t = window.setTimeout; (window as any).__d = 0; (window as any).setTimeout = (f: any, ms?: number, ...a: any[]) => t(f, ms ? ms : (window as any).__d, ...a); localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })); });
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, body: "{}" }));
  await page.setViewportSize({ width: 360, height: 640 }); await page.goto("/"); await openSample(page); await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  const missed: Array<{ d: number; focus: string | null }> = []; let tries = 0;
  for (let d = 0; d <= 40; d += 2) for (let n = 0; n < 2; n++) {
    await page.evaluate(() => void ((window as any).__d = 0)); await showInspector(page); await page.waitForTimeout(60); await page.evaluate((d) => void ((window as any).__d = d), d);
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await expect(page.getByTestId("inspector")).toBeHidden();
    if (wait) await expect(page.getByTestId("toggle-inspector")).toBeFocused();
    await page.getByTestId("version-select").focus(); await page.keyboard.press("ArrowUp"); await page.waitForTimeout(80); tries++;
    if (!(await page.getByTestId("version-menu").isVisible())) missed.push({ d, focus: await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null) });
    else { await page.keyboard.press("Escape"); await page.waitForTimeout(20); if (await page.getByTestId("version-menu").isVisible()) await page.getByTestId("version-select").click(); }
  }
  appendFileSync(process.env.IS_OBS!, JSON.stringify({ wait, tries, missed }) + "\n");
});
