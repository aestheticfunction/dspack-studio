/**
 * V5-5: Build draws with the workspace's registry, and its pictures are real (docs/repositioning/d1-publication/v5/
 * V5.0.md, section 12, criteria 10 and 11). Experimental build only; agent-free (e2e/v5.ts).
 *
 * - 10 Starting points, results, the artboard, the list and the screen picker draw shadcn/ui's switch, checkbox and
 *      long text as Compositions does (C5's native controls), never as wireframes.
 * - 11 Every thumbnail is live, inert and hidden from assistive technology: nothing inside takes focus and nothing
 *      inside speaks. Only thumbnails near the visible part of the list are mounted; the rest keep their frame.
 *
 * The budget for long journeys (a twelve-step Astryx journey and a twenty-step stress case) is measured on the strip and
 * the overview, which V5-2 adds; its spec lives with them.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, newProject, quietInside, screen, seed, start } from "./v5";

/** The control is drawn by shadcn/ui's own renderer (C5), not as a wireframe. */
async function nativeSwitch(where: Locator) {
  await expect(where.getByRole("switch", { includeHidden: true }).first()).toBeAttached({ timeout: 20_000 });
  await expect(where.locator('[data-wireframe="Switch"]')).toHaveCount(0);
  await expect(where.locator('[data-wireframe="Checkbox"]')).toHaveCount(0);
}

const list = (page: Page) => page.getByTestId("bw-list");

test.describe("V5-5: one registry for Build", () => {
  test("10: a starting point's picture draws the design system's own switch, as Compositions does", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Starters");
    const thumb = page.getByTestId("starter-thumb-ex.notification-preferences");
    await expect(thumb.locator("[data-project-canvas]")).toBeAttached({ timeout: 20_000 });
    await nativeSwitch(thumb);
  });

  test("10: a result is drawn by the same registry: native switch, no wireframe", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Results");
    await page.getByTestId("starter-ex.notification-preferences").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    const canvas = page.getByTestId("build-canvas-1");
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await nativeSwitch(canvas);
  });

  test("10: the artboard, the list's pictures and the screen picker draw with it too", async ({ page }) => {
    await fixtureProject(page, "Everywhere");
    // The list's picture of a kept screen.
    await nativeSwitch(page.getByTestId("bw-screen-ex.kept-notify"));
    // The artboard.
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    const board = page.getByTestId("bw-artboard");
    await expect(board.getByRole("switch").first()).toBeVisible();
    await nativeSwitch(board);
    // The screen picker, from a waiting step.
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(page.getByTestId("bw-step-line")).toContainText("Step 1");
    await page.getByTestId("bw-choose-screen").click();
    const picker = page.getByTestId("bw-picker");
    await expect(picker).toBeVisible();
    await nativeSwitch(picker.getByTestId("bw-pick-ex.kept-notify"));
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
  });
});

test.describe("V5-5: thumbnails are pictures", () => {
  test("11: every thumbnail is inert and hidden; nothing inside takes focus or speaks; Tab never enters one", async ({ page }) => {
    await fixtureProject(page, "Quiet");
    await page.getByTestId("bw-examples").locator("summary").click();
    await expect(list(page).locator('.bw-thumb[data-mounted="true"]').first()).toBeAttached({ timeout: 20_000 });
    // shadcn/ui's delete confirmation draws an Alert, which is a live region where it is used: in a thumbnail it is
    // drawn, and stays quiet. Wait for it, so the check below never runs before the examples are drawn.
    const alerting = list(page).getByTestId("bw-example-ex.delete-project-confirmation").locator('.bw-thumb[data-mounted="true"]');
    await expect(alerting).toContainText("Deleting Northwind Checkout is permanent", { timeout: 20_000 });
    const quiet = await quietInside(page, ".bw-thumb");
    expect(quiet.roots).toBeGreaterThan(4);
    expect(quiet).toMatchObject({ focusable: 0, live: 0, notInert: 0, notHidden: 0 });
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest(".bw-thumb"))).toBe(false);
    }
  });

  test("11: only thumbnails near the visible part of the list are mounted; scrolling mounts the rest", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Many screens");
    const sources = ["ex.invite-teammates-dialog", "ex.notification-preferences", "ex.expense-report-form"];
    const screens = Array.from({ length: 36 }, (_, i) => screen(sources[i % 3]!, `ex.many-${String(i + 1).padStart(2, "0")}`, `Screen ${i + 1}`));
    await seed(page, id, { screens });
    // The kept screens only: the design system's examples are behind their disclosure.
    const thumbs = list(page).locator('[data-testid^="bw-screen-ex.many-"] .bw-thumb');
    await expect(thumbs).toHaveCount(36);
    await expect(list(page).getByTestId("bw-screen-ex.many-01").locator('.bw-thumb[data-mounted="true"]')).toBeAttached({ timeout: 20_000 });
    const mounted = await list(page).locator('[data-testid^="bw-screen-ex.many-"] .bw-thumb[data-mounted="true"]').count();
    expect(mounted).toBeGreaterThan(0);
    expect(mounted).toBeLessThan(36);
    // The last one keeps its frame and is not drawn until it is near.
    const last = list(page).getByTestId("bw-screen-ex.many-36");
    await expect(last.locator(".bw-thumb")).toHaveAttribute("data-mounted", "false");
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator(".bw-thumb")).toHaveAttribute("data-mounted", "true");
  });
});
