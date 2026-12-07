/**
 * The stylesheet's cascade-layer order, in the default build (production).
 *
 * Composer's layout imports shadcn/ui's compiled sheet (layers `properties`, `theme`, `utilities`) before Astryx's
 * `reset.css` (`reset`) and `astryx.css` (`astryx-base`). By first declaration that made the order
 * `properties < theme < utilities < reset < astryx-base`, so Astryx's reset (`:where(*){border:0 solid}`, a transparent
 * button background, inherited type and no padding on form controls) beat every shadcn/ui utility on a shadcn/ui
 * canvas. The correction declares `@layer properties, theme, reset, astryx-base, utilities;` before the imports: only
 * `utilities` moves, and `properties` (Tailwind's fallback values for browsers without `@property`) stays first.
 *
 * These tests check the order itself, the computed style shadcn/ui's classes ask for on a text field, a button, a card
 * and a card heading (padding, type size, line height, weight, borders and backgrounds, not only paint), and that the
 * order changes nothing outside shadcn/ui's canvases: not Astryx, not the application's chrome. See
 * docs/repositioning/d1-publication/layer-order/LAYER-ORDER.md.
 */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";
import { CORRECTED_ORDER, PREVIOUS_ORDER, compareWithOrder, computed, emulateFallbackPath, followsCanvas, layerOrder, settle, shadcnStyles } from "./support/layer-order";

const CANVAS = '[data-project-canvas][data-design-system="shadcn"]';

async function previewReference(page: Page, source: "shadcn" | "astryx", surface: string) {
  await page.goto("/");
  await newProject(page, source, `Layers ${source}`);
  await page.getByTestId("nav-preview").click();
  await page.getByTestId(`registry-${source}`).click();
  await page.getByTestId(`surface-${surface}`).click();
  await expect(page.locator("[data-project-canvas]").first()).toBeVisible();
}

test("the document declares the five layers in the corrected order", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  expect(await layerOrder(page)).toEqual([...CORRECTED_ORDER]);
});

test("shadcn/ui's utilities draw a text field, a button, a card and its heading as shadcn/ui specifies", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  const canvas = page.locator(CANVAS);
  await expect(canvas.locator("input").first()).toBeVisible();

  // TextField, catalog size md: "h-9 px-3 py-1 text-sm border border-input".
  const field = await computed(page, `${CANVAS} input`, ["padding-top", "padding-right", "padding-bottom", "padding-left", "font-size", "line-height", "border-top-width", "border-top-style", "height"]);
  expect(field).toEqual({ "padding-top": "4px", "padding-right": "12px", "padding-bottom": "4px", "padding-left": "12px", "font-size": "14px", "line-height": "20px", "border-top-width": "1px", "border-top-style": "solid", height: "36px" });

  // Button, default variant and size: "h-9 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground".
  const primary = `${CANVAS} button.bg-primary`;
  const button = await computed(page, primary, ["padding-top", "padding-left", "font-size", "line-height", "font-weight", "background-color", "color"]);
  // The theme's tokens, as the browser resolves them on this canvas.
  const tokens = await canvas.evaluate((e) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--primary)";
    probe.style.color = "var(--primary-foreground)";
    e.appendChild(probe);
    const cs = getComputedStyle(probe);
    const out = { primary: cs.backgroundColor, fg: cs.color };
    probe.remove();
    return out;
  });
  expect(tokens.primary).not.toBe("rgba(0, 0, 0, 0)");
  expect(button).toEqual({ "padding-top": "8px", "padding-left": "16px", "font-size": "14px", "line-height": "20px", "font-weight": "500", "background-color": tokens.primary, color: tokens.fg });

  // Card: "rounded-xl border shadow p-6".
  const card = await computed(page, `${CANVAS} div.rounded-xl.border`, ["border-top-width", "border-top-style", "padding-top"]);
  expect(card).toEqual({ "border-top-width": "1px", "border-top-style": "solid", "padding-top": "24px" });

  // The card's heading, Text h3: "text-lg font-semibold tracking-tight".
  const heading = await computed(page, `${CANVAS} h3`, ["font-size", "line-height", "font-weight"]);
  expect(heading).toEqual({ "font-size": "18px", "line-height": "28px", "font-weight": "600" });
});

test("the layer order changes shadcn/ui's canvas and nothing else on a shadcn/ui page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  const { elements, changes } = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(elements).toBeGreaterThan(100);
  // The comparison is sensitive: the previous order really does change the canvas.
  expect(changes.filter((c) => c.scope === "shadcn").length).toBeGreaterThan(0);
  // Outside the canvas, only what follows its content: a container's height, and the used position of what sits below.
  expect(changes.filter((c) => c.scope !== "shadcn" && !followsCanvas(c))).toEqual([]);
});

test("the layer order changes nothing on Projects or on an Astryx surface in Preview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  const projects = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(projects.elements).toBeGreaterThan(50);
  expect(projects.changes).toEqual([]);

  await previewReference(page, "astryx", "ex.signup-basic");
  const preview = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(preview.elements).toBeGreaterThan(100);
  expect(preview.changes).toEqual([]);
});

/**
 * `properties` holds Tailwind's fallback values for browsers without `@property`, inside an `@supports` rule that only
 * those browsers match. It must stay below `utilities`, or its `*` rule would reset the values the utilities set
 * (shadows, rings, border style, type). Only Chromium is available here, so the fallback path is emulated: its rules
 * are applied unconditionally, in their layer, and shadcn/ui's canvas must not change. Under the statement first
 * proposed in C5's record, which moved `properties` above `utilities`, the same emulation does change it; the control
 * here moves only `properties`, so that is the one difference.
 */
test("the @supports fallback path, emulated, leaves shadcn/ui's canvas as drawn: properties stays below utilities", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await previewReference(page, "shadcn", "ex.delete-project-confirmation");
  await settle(page);
  const drawn = await shadcnStyles(page);
  expect(drawn.length).toBeGreaterThan(10);
  const { moved, matched } = await emulateFallbackPath(page);
  expect(moved).toBeGreaterThan(0);
  expect(matched.every((m) => !m)).toBe(true);
  expect(await shadcnStyles(page)).toEqual(drawn);

  // The negative control: the same five layers with only `properties` moved above `utilities`, as the statement C5's
  // record first proposed did. The fallback values then override what the utilities set.
  await page.evaluate(() => {
    const st = document.createElement("style");
    st.textContent = "@layer theme, reset, astryx-base, utilities, properties;";
    document.head.insertBefore(st, document.head.firstChild);
  });
  const rejected = await shadcnStyles(page);
  expect(rejected.filter((s, i) => s !== drawn[i]).length).toBeGreaterThan(0);
});
