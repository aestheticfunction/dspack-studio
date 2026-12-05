/**
 * The public default build keeps its pre-P2b rendering (independent P2b review B1, N7, N8).
 *
 * Native Spinner and Skeleton exist, but only an experimental build activates them, until a manual screen-reader
 * evaluation is done. In the default build a shadcn/ui v3 surface with a Spinner and Skeletons
 * (ex.orders-table-loading) draws neither natively, as before P2b, and the Preview names both among the components
 * rendered as wireframe. Nothing of the P2b experimental workspace is reachable: no A2UI
 * version selector, no Corpus.
 */
import { expect, test } from "@playwright/test";
import { newProject } from "./support/composer-browser";

test("the default build draws Spinner and Skeleton through wireframe, and offers no A2UI version choice", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Loading states");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  await page.getByTestId("surface-ex.orders-table-loading").click();
  const canvas = page.locator("[data-project-canvas]");
  // The Spinner is drawn by the wireframe stand-in. The example's Skeletons sit in table cells, which the native
  // Table flattens to text, so none is drawn as a component there; neither is drawn natively anywhere.
  await expect(canvas.locator('[data-wireframe="Spinner"]')).toHaveCount(1);
  await expect(canvas.locator('[data-slot="spinner"], [data-slot="skeleton"]')).toHaveCount(0);
  // The catalog's wireframe count is the pre-P2b one (P2b, ungated, had lowered it by two), and names both.
  await expect(page.getByTestId("registry-coverage")).toContainText("16 of 27 components render as wireframe");
  const listed = (await page.getByTestId("registry-coverage").locator("span[title]").getAttribute("title"))!.split(", ");
  expect(listed).toEqual(expect.arrayContaining(["Spinner", "Skeleton"]));
  // Nothing of the experimental workspace.
  await expect(page.getByTestId("a2ui-version-select")).toHaveCount(0);
  for (const id of ["seg-compositions", "seg-playground", "seg-agents", "open-corpus", "version-select"]) await expect(page.getByTestId(id)).toHaveCount(0);
  await expect(page.getByTestId("nav-library")).toHaveCount(0);
});
