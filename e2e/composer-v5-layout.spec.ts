/**
 * V5: Build's shell (docs/repositioning/d1-publication/v5/V5.0.md, criteria 7, 8, 12 and 15). Experimental build only;
 * agent-free (e2e/v5.ts).
 *
 * V5-1:
 * - 7 The list, the Inspector and journey navigation are reachable at 1440, 1024, 820 and 390 px.
 * - 8 Build has Compositions' three layouts and panel behaviour: both panels may be open at 1440; one at a time from
 *     900 (the Inspector by default); below 900 a panel is a modal sheet (role="dialog", aria-modal) over a scrim that
 *     keeps Tab inside and gives focus back on Escape. The panel toggles end the toolbar.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, noSidewaysScroll } from "./v5";

const WIDTHS = [
  { width: 1440, height: 900, layout: "wide" },
  { width: 1024, height: 768, layout: "medium" },
  { width: 820, height: 1180, layout: "narrow" },
  { width: 390, height: 844, layout: "narrow" },
] as const;

const frame = (page: Page) => page.getByTestId("build-frame");
const toggle = (page: Page, panel: "list" | "inspector") => page.getByTestId(`bw-toggle-${panel}`);
const panel = (page: Page, which: "list" | "inspector") => page.getByTestId(which === "list" ? "bw-list" : "bw-inspector");

/** Open a panel if it is closed. */
async function open(page: Page, which: "list" | "inspector") {
  if ((await toggle(page, which).getAttribute("aria-expanded")) !== "true") await toggle(page, which).click();
  await expect(panel(page, which)).toBeVisible();
}

test.describe("V5-1: the same three layouts as Compositions", () => {
  for (const size of WIDTHS) {
    test(`7, 8: at ${size.width} px the list, the Inspector and the journey are reachable (${size.layout})`, async ({ page }) => {
      await fixtureProject(page, `Reach ${size.width}`, size);
      await expect(frame(page)).toHaveAttribute("data-layout", size.layout);
      // The panel toggles end the toolbar.
      const toolbar = page.getByTestId("build-toolbar");
      const last = toolbar.locator("button:visible").last();
      await expect(last).toHaveAttribute("data-testid", "bw-toggle-inspector");
      await expect(toolbar.locator("button:visible").nth(-2)).toHaveAttribute("data-testid", "bw-toggle-list");

      await open(page, "list");
      await page.getByTestId("bw-journey-flow.onboard").click();
      // At narrow widths, choosing in the sheet closes it and shows the choice.
      if (size.layout === "narrow") await expect(panel(page, "list")).toBeHidden();
      await expect(page.getByTestId("bw-step-line")).toContainText("Step 1");
      await open(page, "inspector");
      await expect(panel(page, "inspector")).toContainText("in “Bring a new customer on board”");
      expect(await noSidewaysScroll(page)).toBe(true);
    });
  }

  test("8: at 1440 px both panels are open beside the stage", async ({ page }) => {
    await fixtureProject(page, "Wide");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(panel(page, "list")).toBeVisible();
    await expect(panel(page, "inspector")).toBeVisible();
    await expect(panel(page, "list")).not.toHaveAttribute("role", "dialog");
    const [list, stage, inspector] = await Promise.all([panel(page, "list").boundingBox(), page.getByTestId("bw-stage").boundingBox(), panel(page, "inspector").boundingBox()]);
    expect(list!.x + list!.width).toBeLessThanOrEqual(stage!.x + 1);
    expect(stage!.x + stage!.width).toBeLessThanOrEqual(inspector!.x + 1);
    // The frame fills the window below the bars: the page itself does not scroll.
    expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= window.innerHeight + 1)).toBe(true);
  });

  test("8: at 1024 px one panel at a time, the Inspector by default", async ({ page }) => {
    await fixtureProject(page, "Medium", { width: 1024, height: 768 });
    // Nothing is chosen yet, so the stage has the whole width.
    await expect(panel(page, "inspector")).toBeHidden();
    await expect(panel(page, "list")).toBeHidden();
    await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-journey-flow.onboard").click();
    // Choosing something shows it in the Inspector, which takes the list's place.
    await expect(panel(page, "inspector")).toBeVisible();
    await expect(panel(page, "list")).toBeHidden();
    await expect(toggle(page, "list")).toHaveAttribute("aria-expanded", "false");
    await toggle(page, "list").click();
    await expect(panel(page, "list")).toBeVisible();
    await expect(panel(page, "inspector")).toBeHidden();
    await expect(toggle(page, "inspector")).toHaveAttribute("aria-expanded", "false");
  });

  for (const size of WIDTHS.filter((s) => s.layout === "narrow")) {
    test(`8: at ${size.width} px a panel is a modal sheet that keeps Tab inside and gives focus back on Escape`, async ({ page }) => {
      await fixtureProject(page, `Sheet ${size.width}`, size);
      for (const which of ["list", "inspector"] as const) {
        await toggle(page, which).click();
        const sheet = panel(page, which);
        await expect(sheet).toHaveAttribute("role", "dialog");
        await expect(sheet).toHaveAttribute("aria-modal", "true");
        await expect(sheet).toHaveAccessibleName(which === "list" ? "Build" : /./);
        await expect(page.locator(".bw-scrim")).toBeVisible();
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press("Tab");
          expect(await sheet.evaluate((el) => el.contains(document.activeElement)), `Tab ${i + 1} stays in the ${which} sheet`).toBe(true);
        }
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        await expect(toggle(page, which)).toBeFocused();
      }
      expect(await noSidewaysScroll(page)).toBe(true);
    });
  }
});
