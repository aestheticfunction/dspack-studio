// Evidence only: how each corrected confirmation looks, opened by a pointer.
import { expect, frames, test } from "./lib";
import type { Page } from "@playwright/test";
import { openSample, openVersionMenu, showInspector } from "/home/user/dspack-studio/e2e/workspace";
const D = process.env.SHOTS!;
async function go(page: Page, w: number, h: number) { await page.setViewportSize({ width: w, height: h }); await page.route("**/api/**", (r) => r.fulfill({ status: 503, body: "{}" })); await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }))); await page.goto("/"); await openSample(page); await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 }); }
const close = async (page: Page) => { const c = page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }); if (await c.isVisible()) await c.click(); };
for (const [w, h] of [[320, 568], [390, 664], [640, 360], [1440, 900]] as const) test(`look ${w}x${h}`, async ({ page }) => {
  await go(page, w, h); const shot = async (n: string) => { await frames(page, 8); await page.screenshot({ path: `${D}/${n}-${w}x${h}.png` }); };
  await close(page); await openVersionMenu(page); await page.getByTestId("version-withdraw").click(); await shot("menu-withdraw"); await page.getByTestId("withdraw-confirm-button").click();
  await expect(page.getByTestId("approval-withdrawn")).toBeVisible(); await page.getByTestId("restore").scrollIntoViewIfNeeded(); await shot("restore-control"); await page.getByTestId("restore").click(); await shot("restore-tab"); await page.getByTestId("restore-confirm").getByRole("button", { name: "Cancel" }).click();
  await close(page); await openVersionMenu(page); await page.getByTestId("version-restore").click(); await shot("menu-restore"); await page.getByTestId("restore-confirm-button").click(); await expect(page.getByTestId("withdraw")).toBeVisible({ timeout: 30_000 }); await close(page);
  await page.getByTestId("seg-playground").click(); await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click(); await page.getByTestId("pg-mode-inspect").click(); const c = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true }); if (w < 1000 && (await c.isVisible())) await c.click(); await page.getByTestId("pg-conditions-toggle").click(); await page.getByTestId("pg-withdraw").scrollIntoViewIfNeeded(); await shot("playground-control"); await page.getByTestId("pg-withdraw").click(); await shot("playground-asking");
});
