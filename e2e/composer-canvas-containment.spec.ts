/**
 * F1: a canvas contains what it draws. At a phone's width a shadcn/ui surface can be wider than the canvas frame (a
 * row of buttons shadcn/ui will not wrap, a form row, a summary line). Before this correction the frame let that
 * content spill out, and the whole page scrolled sideways. The frame now scrolls on its own: the page never does,
 * every part of the surface can still be reached (by scrolling the frame, by tabbing to a control, or, where the
 * overflow holds no control, by focusing the frame itself), and where nothing overflows the frame is what it was.
 *
 * The default build's two canvases: Preview's (`data-project-canvas="composer"`) and Build's result
 * (`data-project-canvas="build"`). See docs/repositioning/d1-publication/f1/F1.md.
 */
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { newProject, scriptedBuild } from "./support/composer-browser";

// Each test walks several surfaces; the guards walk every reference surface of a design system.
test.describe.configure({ timeout: 120_000 });

const PREVIEW = '[data-project-canvas="composer"]';
/**
 * The shadcn/ui reference surfaces wider than the canvas at 390 px. F1 measured three; since S1 (the F2 review) the
 * project-deletion confirmation's actions take a line each when its dialog cannot hold them side by side, so it fits,
 * and the guard below now checks it as a surface that fits.
 */
const WIDE = ["ex.expense-report-form", "ex.order-detail-summary"] as const;

async function preview(page: Page, source: "shadcn" | "astryx", width: number) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  await newProject(page, source, `Canvas ${source}`);
  await page.getByTestId("nav-preview").click();
  await page.getByTestId(`registry-${source}`).click();
}

async function show(page: Page, surface: string) {
  await page.getByTestId(`surface-${surface}`).click();
  const frame = page.locator(PREVIEW);
  await expect(frame).toBeVisible();
  // The surface is drawn once the frame holds more than its own wrapper.
  await expect.poll(() => frame.evaluate((f) => f.querySelectorAll("*").length)).toBeGreaterThan(5);
  return frame;
}

/** A project holding a copy of the project-deletion example whose dialog actions have longer labels, at 390 px. */
async function importRelabelled(page: Page) {
  const dir = new URL("../apps/composer/shadcn-v3-project/", import.meta.url);
  const contract = JSON.parse(readFileSync(new URL("shadcn-ui.dspack.json", dir), "utf8")) as Record<string, any>;
  const profile = JSON.parse(readFileSync(new URL("shadcn-v3.profile.json", dir), "utf8")) as Record<string, unknown>;
  const copy = JSON.parse(JSON.stringify(contract.examples.find((e: any) => e.id === "ex.delete-project-confirmation")));
  copy.id = "ex.long-labels";
  copy.name = "Longer labels";
  const swap = (n: any): void => {
    if (n.component === "alert-dialog-cancel") n.text = "Keep this project for now";
    if (n.component === "alert-dialog-action") n.text = "Delete the project and every deploy";
    for (const c of n.children ?? []) swap(c);
  };
  swap(copy.surface.root);
  contract.examples = [...contract.examples, copy];
  const project = { composerProjectExport: "0.1", exportedAt: new Date(0).toISOString(), name: "Longer labels", description: "Containment", previewRegistry: "shadcn", contract, profile };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "long.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project), "utf8") });
  await expect(page.getByTestId("project-context")).toContainText("Longer labels");
}

/** How far the page and the frame each overflow sideways, how far the frame overflows downwards (a frame that scrolls
 *  sideways could also scroll down; it must not), in px, and where the frame sits. */
function overflow(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const f = document.querySelector(sel) as HTMLElement;
    const d = document.documentElement;
    const r = f.getBoundingClientRect();
    return { page: d.scrollWidth - d.clientWidth, frame: f.scrollWidth - f.clientWidth, down: f.scrollHeight - f.clientHeight, left: r.left, right: r.right, viewport: d.clientWidth };
  }, selector);
}

test("at a phone's width a wide shadcn/ui surface scrolls inside its canvas, and the page never scrolls sideways", async ({ page }) => {
  await preview(page, "shadcn", 390);
  for (const surface of WIDE) {
    await show(page, surface);
    const o = await overflow(page, PREVIEW);
    expect(o.page, `${surface}: the page scrolls sideways`).toBe(0);
    expect(o.frame, `${surface}: the content is wider than the frame, which scrolls`).toBeGreaterThan(0);
    expect(o.down, `${surface}: the frame scrolls down`).toBe(0);
    expect(o.right).toBeLessThanOrEqual(o.viewport);
  }
});

test("all of a wide surface stays reachable: scrolled to its end, the canvas shows the content's right edge", async ({ page }) => {
  await preview(page, "shadcn", 390);
  for (const surface of WIDE) {
    const frame = await show(page, surface);
    const r = await frame.evaluate((f) => {
      f.scrollLeft = f.scrollWidth;
      const inner = f.getBoundingClientRect().right - parseFloat(getComputedStyle(f).borderRightWidth);
      let right = 0;
      for (const e of f.querySelectorAll("*")) right = Math.max(right, e.getBoundingClientRect().right);
      return { right, inner };
    });
    expect(r.right, `${surface}: content beyond the frame's edge cannot be reached`).toBeLessThanOrEqual(r.inner + 0.5);
  }
});

test("tabbing to a control that reaches past the canvas's edge shows all of it, by scrolling the canvas alone", async ({ page }) => {
  // No shipped surface has this any more: since S1 the project-deletion confirmation fits at 390 px, and the expense
  // form's buttons are each wider than the canvas, so no scroll can show one whole. A copy of the project-deletion
  // example with longer action labels does: its dialog is as wide as its longest label, and the card's two buttons
  // above it, stacked at that width, reach past the canvas's edge while each is narrower than the canvas.
  await importRelabelled(page);
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  const frame = await show(page, "ex.long-labels");
  await frame.getByRole("button", { name: "Cancel", exact: true }).focus();
  // Cancel reaches past the edge too, so focusing it scrolled the frame: put the frame back at rest.
  await frame.evaluate((f) => (f.scrollLeft = 0));
  // At rest the next button reaches past the frame's edge: part of it shows, the rest is clipped.
  const confirm = frame.getByRole("button", { name: "Delete project", exact: true });
  const before = await confirm.boundingBox();
  const f = await frame.boundingBox();
  expect(before!.x + before!.width, "the button already fits; this test would prove nothing").toBeGreaterThan(f!.x + f!.width);
  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  const box = await confirm.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(f!.x);
  expect(box!.x + box!.width).toBeLessThanOrEqual(f!.x + f!.width);
  // Only the frame moved: the page did not scroll, and the frame did not scroll down.
  expect(await page.evaluate(() => [window.scrollX, document.documentElement.scrollLeft])).toEqual([0, 0]);
  expect(await frame.evaluate((e) => e.scrollTop)).toBe(0);
  expect(await frame.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
});

test("a canvas that scrolls can be reached and scrolled with the keyboard, and says what it is; one that does not adds no tab stop", async ({ page }) => {
  await preview(page, "shadcn", 390);
  // The order summary's overflow is text: no control inside it would scroll it into view, so the frame takes focus.
  const frame = await show(page, "ex.order-detail-summary");
  await expect(frame).toHaveAttribute("tabindex", "0");
  await expect(frame).toHaveAttribute("role", "region");
  await expect(frame).toHaveAccessibleName(/canvas/i);
  await frame.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => frame.evaluate((f) => f.scrollLeft)).toBeGreaterThan(0);

  // A surface that fits: no tab stop, no region.
  const fits = await show(page, "ex.notification-preferences");
  expect((await overflow(page, PREVIEW)).frame).toBe(0);
  await expect(fits).not.toHaveAttribute("tabindex", /.*/);
  await expect(fits).not.toHaveAttribute("role", /.*/);
});

test("Build's result canvas contains a wide result the same way", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await newProject(page, "shadcn", "Canvas build");
  await scriptedBuild(page, "structured-input", "let people file an expense report");
  const o = await overflow(page, '[data-testid="build-canvas-1"]');
  expect(o.page, "the page scrolls sideways").toBe(0);
  expect(o.frame).toBeGreaterThan(0);
  expect(o.down, "the frame scrolls down").toBe(0);
  await expect(page.getByTestId("build-canvas-1")).toHaveAttribute("tabindex", "0");
});

/**
 * The guard: where nothing overflows, nothing changes. The frame of every reference surface that fits, in both design
 * systems, is not a scroll box at all (a scroll box paints its content snapped to whole pixels, which would move
 * hairlines by a pixel on surfaces that need no correction), offers no tab stop and is no landmark. At 1440 px every
 * surface fits; at 390 px all but the wide ones do. The record compares these frames pixel by pixel with the
 * unfixed build's.
 */
for (const [source, width] of [["shadcn", 1440], ["astryx", 1440], ["shadcn", 390], ["astryx", 390]] as const)
  test(`where nothing overflows, nothing changes: ${source} at ${width} px`, async ({ page }) => {
    await preview(page, source, width);
    const ids = await page.locator('[data-testid^="surface-ex."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.slice("surface-".length)));
    expect(ids.length).toBeGreaterThan(5);
    let checked = 0;
    for (const id of ids) {
      if (width === 390 && (WIDE as readonly string[]).includes(id)) continue;
      const frame = await show(page, id);
      const o = await overflow(page, PREVIEW);
      expect(o.frame, `${id} overflows its frame`).toBe(0);
      expect(o.down, `${id}: the frame scrolls down`).toBe(0);
      expect(await frame.evaluate((f) => [getComputedStyle(f).overflowX, getComputedStyle(f).overflowY]), `${id}: the frame is a scroll box`).toEqual(["visible", "visible"]);
      await expect(frame).not.toHaveAttribute("tabindex", /.*/);
      await expect(frame).not.toHaveAttribute("role", /.*/);
      checked++;
    }
    expect(checked).toBeGreaterThan(2);
  });

test("the frame follows the window: contained at a phone's width, as it was at a desktop's, and back", async ({ page }) => {
  await preview(page, "shadcn", 1440);
  const frame = await show(page, "ex.expense-report-form");
  const state = () => frame.evaluate((f) => ({ overflowX: getComputedStyle(f).overflowX, tabindex: f.getAttribute("tabindex"), page: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  expect(await state()).toEqual({ overflowX: "visible", tabindex: null, page: 0 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(state).toEqual({ overflowX: "auto", tabindex: "0", page: 0 });
  await page.setViewportSize({ width: 1440, height: 844 });
  await expect.poll(state).toEqual({ overflowX: "visible", tabindex: null, page: 0 });
});
