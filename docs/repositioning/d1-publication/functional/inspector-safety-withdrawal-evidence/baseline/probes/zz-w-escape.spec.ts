// Evidence only (IW-AC4): what Escape does with withdraw-confirm open, before and after the correction; and the order of Tab stops there.
import { expect, frames, note, test, versionOf } from "./lib";
import { openSample, showInspector } from "/home/user/dspack-studio/e2e/workspace";
for (const s of ["390x844", "1440x900"]) test(`escape ${s}`, async ({ page }, info) => {
  const [width, height] = s.split("x").map(Number) as [number, number];
  await page.setViewportSize({ width, height });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/"); await openSample(page); await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await showInspector(page); await page.getByTestId("tab-publish").click(); await page.getByTestId("withdraw").click(); await frames(page);
  const focus = () => page.evaluate(() => (document.activeElement?.textContent ?? "").trim().slice(0, 40));
  const order = [await focus()]; await page.keyboard.press("Shift+Tab"); order.push(await focus()); await page.keyboard.press("Tab"); order.push(await focus());
  await page.keyboard.press("Escape"); await frames(page);
  note({ size: s, v: versionOf(info), order, afterEscape: { confirmation: await page.getByTestId("withdraw-confirm").count(), inspector: await page.getByTestId("composition-library").getAttribute("data-inspector"), standing: await page.getByTestId("version-status").getAttribute("data-standing") } });
});
