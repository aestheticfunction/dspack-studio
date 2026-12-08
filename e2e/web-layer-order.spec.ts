/**
 * The cascade-layer order in apps/web, checked separately from Composer's correction (guard 4 of the correction's
 * record, docs/repositioning/d1-publication/layer-order/LAYER-ORDER.md).
 *
 * apps/web imports Astryx's sheets in its layout and shadcn/ui's compiled sheet later, from app/design-system.tsx, so by
 * first declaration its order is already `reset < astryx-base < astryx-theme < properties < theme < utilities`: shadcn/ui's
 * utilities outrank Astryx's reset there, and the correction (which only Composer's layout imports) leaves apps/web as
 * it is. These tests pin both facts: the order, and shadcn/ui's computed style on the studio's shadcn/ui canvas, which
 * Composer's corrected statement, declared first, would not change either.
 */
import { expect, test, type Page } from "@playwright/test";
import { CORRECTED_ORDER, PREVIOUS_ORDER, computed, layerOrder, settle, shadcnStyles } from "./support/layer-order";

const CANVAS = "section[data-canvas][data-design-system=shadcn]";

async function shadcnReplay(page: Page) {
  await page.goto("/");
  await page.getByTestId("scenario-project-deletion").click();
  await page.getByTestId("view-canvas").click();
  await page.getByTestId("design-system-shadcn").click();
  await page.getByTestId("view-replay").click();
  await page.getByTestId("scrubber").focus();
  await page.keyboard.press("End");
  await expect(page.locator(CANVAS).locator("button").first()).toBeVisible();
}

test("apps/web declares Astryx's layers before shadcn/ui's, so shadcn/ui's utilities already come after the reset", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("scenario-project-deletion")).toBeVisible();
  const order = await layerOrder(page);
  expect(order).toEqual(["reset", "astryx-base", "astryx-theme", "properties", "theme", "utilities"]);
  // What the correction requires of Composer holds here by import order: utilities after reset and astryx-base, and
  // properties (the fallback values) below utilities.
  expect(order.indexOf("utilities")).toBeGreaterThan(order.indexOf("reset"));
  expect(order.indexOf("utilities")).toBeGreaterThan(order.indexOf("astryx-base"));
  expect(order.indexOf("properties")).toBeLessThan(order.indexOf("utilities"));
});

test("the studio's shadcn/ui canvas draws an outline button as shadcn/ui specifies, and Composer's statement would not change it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await shadcnReplay(page);
  // Button, outline variant: "h-9 px-4 py-2 text-sm font-medium border border-input".
  const outline = await computed(page, `${CANVAS} button.border-input`, ["padding-top", "padding-left", "font-size", "line-height", "font-weight", "border-top-width", "border-top-style", "height"]);
  expect(outline).toEqual({ "padding-top": "8px", "padding-left": "16px", "font-size": "14px", "line-height": "20px", "font-weight": "500", "border-top-width": "1px", "border-top-style": "solid", height: "36px" });

  await settle(page);
  const drawn = await shadcnStyles(page);
  expect(drawn.length).toBeGreaterThan(10);
  await page.evaluate((order) => {
    const st = document.createElement("style");
    st.textContent = `@layer ${order.join(", ")};`;
    document.head.insertBefore(st, document.head.firstChild);
  }, [...CORRECTED_ORDER]);
  expect(await shadcnStyles(page)).toEqual(drawn);
});

test("the negative control: Composer's previous order, declared first, would restyle the studio's shadcn/ui canvas", async ({ page }) => {
  // The comparison above is sensitive: the order Composer had before the correction puts the reset after shadcn/ui's
  // utilities, and the same canvas then loses its padding, borders and type.
  await page.setViewportSize({ width: 1440, height: 900 });
  await shadcnReplay(page);
  await settle(page);
  const drawn = await shadcnStyles(page);
  await page.evaluate((order) => {
    const st = document.createElement("style");
    st.textContent = `@layer ${order.join(", ")};`;
    document.head.insertBefore(st, document.head.firstChild);
  }, [...PREVIOUS_ORDER]);
  const previous = await shadcnStyles(page);
  expect(previous.filter((s, i) => s !== drawn[i]).length).toBeGreaterThan(0);
  expect(await computed(page, `${CANVAS} button.border-input`, ["padding-left", "border-top-width"])).toEqual({ "padding-left": "0px", "border-top-width": "0px" });
});
