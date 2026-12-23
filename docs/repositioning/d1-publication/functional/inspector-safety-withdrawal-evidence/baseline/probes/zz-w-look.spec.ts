// Evidence only: pictures of Withdraw approval… and its confirmation.
import { expect, frames, test } from "./lib";
import { openSample, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.use({ deviceScaleFactor: 2 });
for (const s of ["320x568", "844x390", "1440x900"]) test(`look ${s}`, async ({ page }) => {
  const [width, height] = s.split("x").map(Number) as [number, number];
  await page.setViewportSize({ width, height });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/"); await openSample(page); await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await showInspector(page); await page.getByTestId("tab-publish").click();
  await page.getByTestId("withdraw").evaluate((e) => e.scrollIntoView({ block: "center" })); await frames(page);
  const clip = width > 1000 ? { x: width - 340, y: 60, width: 340, height: height - 60 } : undefined;
  await page.screenshot({ path: `${process.env.SHOTS}/${s}-control.png`, clip });
  await page.getByTestId("withdraw").click(); await frames(page);
  await page.screenshot({ path: `${process.env.SHOTS}/${s}-confirmation.png`, clip });
});
