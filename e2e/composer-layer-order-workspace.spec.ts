/**
 * The stylesheet's cascade-layer order, in the experimental workspace: what the correction must leave alone.
 *
 * The default-build half (composer-layer-order.spec.ts) checks the order and shadcn/ui's computed style. Here the
 * correction's guards are checked where the experimental workspace adds its own pages and its own sheet:
 *
 * - Astryx and the application's chrome do not change: Projects, the Sample's gallery and an Astryx composition.
 * - On a shadcn/ui page only shadcn/ui's canvases change, and a container of one changes only its size.
 * - The experimental package's controls do not change: their utilities are prefixed (`sf:`) and unlayered, so they
 *   outrank every layer whatever the order. Moving them into the layers belongs to the package's consolidation, not
 *   to this correction.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { CORRECTED_ORDER, PREVIOUS_ORDER, compareWithOrder, followsCanvas, layerOrder, type Comparison } from "./support/layer-order";
import { openCorpus, openNewProject, openSample } from "./workspace";

/** The previous order took effect and was undone (the canary), and nothing moved on its own between the shipped reads. */
function held(c: Comparison) {
  expect(c.canary).toEqual({ pair: ["utilities", "reset"], shipped: "utilities", emulated: "reset", restored: "utilities" });
  expect(c.unsettled).toEqual([]);
}

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function start(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
}

test("the experimental build declares the same five layers, in the corrected order", async ({ page }) => {
  await start(page);
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  expect(await layerOrder(page)).toEqual([...CORRECTED_ORDER]);
});

test("the layer order changes nothing on Projects, on the Sample's Astryx composition or in its gallery", async ({ page }) => {
  await start(page);
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  // Projects' picture of the Sample mounts after the bar settles and draws three Astryx screens: compare it drawn.
  const show = page.getByTestId("projects-showcase");
  await expect(show).toHaveAttribute("data-state", "shown", { timeout: 30_000 });
  await expect(show.locator("[data-project-canvas]")).toHaveCount(3, { timeout: 30_000 });
  await expect
    .poll(() => show.locator("[data-project-canvas]").evaluateAll((els) => els.every((e) => (e.textContent ?? "").trim() !== "")), { timeout: 20_000 })
    .toBe(true);
  const projects = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(projects.elements).toBeGreaterThan(50);
  held(projects);
  expect(projects.changes).toEqual([]);

  // The Sample opens on an Astryx composition.
  await openSample(page);
  await expect(page.locator('[data-project-canvas="composer"]').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  const canvas = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(canvas.elements).toBeGreaterThan(100);
  held(canvas);
  expect(canvas.changes).toEqual([]);

  // Its gallery, with every thumbnail drawn.
  await page.getByTestId("gallery-open").click();
  await expect(page.getByTestId("composition-gallery")).toBeVisible();
  await expect(page.locator('[data-testid^="gallery-thumb-"][data-state="loading"]')).toHaveCount(0, { timeout: 30_000 });
  const gallery = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(gallery.elements).toBeGreaterThan(100);
  held(gallery);
  expect(gallery.changes).toEqual([]);
});

test("on Build's first visit to a shadcn/ui project only shadcn/ui's starting-point pictures change", async ({ page }) => {
  await start(page);
  await page.getByTestId("nav-projects").click();
  await openNewProject(page);
  await page.getByTestId("new-project-name").fill("Layers");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.locator('[data-testid^="starter-thumb-"]').first()).toBeVisible();
  const build = await compareWithOrder(page, PREVIOUS_ORDER);
  held(build);
  const { changes } = build;
  expect(changes.filter((c) => c.scope === "shadcn").length).toBeGreaterThan(0);
  expect(changes.filter((c) => c.scope !== "shadcn" && !followsCanvas(c))).toEqual([]);
});

test("the design system's examples: shadcn/ui's canvas changes, the prefixed package's controls do not", async ({ page }) => {
  await start(page);
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await openCorpus(page);
  await page.getByTestId("corpus-reference").selectOption("shadcn");
  await page.getByTestId("corpus-surface").selectOption("ex.notification-preferences");
  const corpus = page.getByTestId("corpus-canvas");
  await expect(corpus.getByRole("switch")).toHaveCount(3);
  const examples = await compareWithOrder(page, PREVIOUS_ORDER);
  held(examples);
  const { changes } = examples;
  expect(changes.filter((c) => c.scope === "shadcn" && !c.sf).length).toBeGreaterThan(0);
  expect(changes.filter((c) => c.sf)).toEqual([]);
  expect(changes.filter((c) => c.scope !== "shadcn" && !followsCanvas(c))).toEqual([]);
});

// V5 (V5.md, sections 4 and 5): the comparison counts only what the order changes. Exact-head CI on V5 once saw a closed
// list in Build's sidebar read 0 px in the shipped snapshot and 614 px in the other, with its height unchanged: a read
// that was not yet settled, not the cascade. A value that moves under the shipped order on its own is not counted. The
// tests above, which require shadcn/ui's canvases to change, show that what the order does change is still counted.
test("the comparison does not count a value that changes on its own, under the same order", async ({ page }) => {
  await page.setContent(`<div data-testid="moving" style="height: 0"></div><div data-testid="still" style="height: 10px"></div>`);
  await page.evaluate(() => {
    const e = document.querySelector<HTMLElement>('[data-testid="moving"]')!;
    let n = 0;
    const tick = () => {
      e.style.height = `${++n}px`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const { elements, changes } = await compareWithOrder(page, PREVIOUS_ORDER);
  expect(elements).toBe(2);
  expect(changes).toEqual([]);
});
