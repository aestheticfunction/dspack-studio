/**
 * D1.1a remediation, after the independent designer-first review (docs/repositioning/d1-publication/d11a-review):
 *
 * - C1: "Create draft" is reachable whenever a composition has no draft and the authoring rules permit one, also
 *   when another next step holds the primary action (a version not approved for the previewed A2UI version, a
 *   withdrawn version). It is offered in the version-actions menu, beside the status on wider screens and in the
 *   inspector's head on a phone. Creating a draft approves, restores and changes nothing else.
 * - C2: at 1280 × 800 the canvas frame starts within 200 px for every sample composition, approved and draft,
 *   checked or not, with either panel, in both A2UI versions and with text wider than this browser draws it.
 *
 * Runs at A2UI 0.9.1 and 1.0 (e2e/a2ui-version.ts). The C1 cases that must not start from the 1.0 fixture's
 * approvals turn them off and choose 1.0 themselves, so they are the same in both projects.
 */
import type { Page } from "@playwright/test";
import { A2UI_VERSION_KEY, expect, test } from "./a2ui-version";
import { chooseVersion } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const lib = (page: Page) => page.getByTestId("composition-library");
const primary = (page: Page) => page.locator('[data-primary="true"]');

async function openLibrary(page: Page, options: { a2ui?: string } = {}) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(
    ([d, k, v]) => {
      localStorage.setItem("composer.experimental.workspace.onboarding", d);
      if (v) sessionStorage.setItem(k, v);
    },
    [DISMISSED, A2UI_VERSION_KEY, options.a2ui ?? ""] as const,
  );
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/** The version menu, where it is at this width: beside the status, or in the inspector's head on a phone. */
async function openVersionMenu(page: Page) {
  if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  const menu = page.getByTestId("version-menu");
  await expect(menu).toBeVisible();
  if ((await menu.getAttribute("open")) === null) await menu.locator("summary").click();
  return menu;
}

/** The drafts stored on this device, as "id@version". */
const storedDrafts = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("composer.experimental.workspace.drafts");
    const drafts = raw ? ((JSON.parse(raw) as { data?: { drafts?: Array<{ id: string; version: number }> } }).data?.drafts ?? []) : [];
    return drafts.map((d) => `${d.id}@${d.version}`);
  });

/**
 * Create a draft from the version menu and prove it is a real, editable draft: it is on screen as a draft, it is
 * stored, and an edit to its name is applied and kept. Returns the draft's number.
 */
async function createFromMenuAndEdit(page: Page, from: number) {
  const menu = await openVersionMenu(page);
  const create = menu.getByTestId("version-create-draft");
  await expect(create).toHaveText(`Create draft from v${from}`);
  await create.click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  const n = Number(await page.getByTestId("version-select").inputValue());
  expect(n).toBeGreaterThan(from);
  expect(await storedDrafts(page)).toContain(`hotel-results@${n}`);
  await page.getByTestId("tab-design").click();
  const name = page.getByTestId("edit-name");
  await expect(name).toBeEditable();
  await name.fill("Hotel results, compact");
  await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results, compact");
  await page.reload();
  await page.getByTestId("nav-library").click();
  await expect(page.getByTestId("version-select")).toHaveValue(String(n));
  await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results, compact");
  return n;
}

test.describe("C1: Create draft is reachable whenever a composition has no draft", () => {
  test.describe("without the 1.0 fixture's approvals", () => {
    test.use({ packagedApproval: false });

    test("a fresh profile previewing A2UI 1.0 creates a real, editable draft from the version menu, and approves nothing", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page, { a2ui: "1.0" });
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(primary(page)).toHaveAttribute("data-testid", "primary-approve-protocol");
      const n = await createFromMenuAndEdit(page, 4);
      await expect(primary(page)).toHaveCount(1);
      // The source is as it was: still not approved for A2UI 1.0, still approved in the sample for 0.9.1.
      await chooseVersion(page, 4);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(page.getByTestId("version-status")).toHaveText("Approved in the sample for A2UI 0.9.1 · not for A2UI 1.0");
      // One draft per composition: the menu no longer offers another.
      const menu = await openVersionMenu(page);
      await expect(menu.getByTestId("version-create-draft")).toHaveCount(0);
      expect(await storedDrafts(page)).toEqual([`hotel-results@${n}`]);
    });

    test("a withdrawn version without a draft: Create draft from the menu, and the version stays withdrawn", async ({ page, a2uiVersion }) => {
      test.skip(a2uiVersion !== "0.9.1", "Withdrawal applies to a version approved for the A2UI version on screen; at 1.0 without approvals there is none.");
      await page.setViewportSize({ width: 1440, height: 900 });
      await openLibrary(page);
      if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
      await page.getByTestId("tab-publish").click();
      await page.getByTestId("withdraw").click();
      await page.getByTestId("withdraw-confirm-button").click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(primary(page)).toHaveAttribute("data-testid", "primary-restore");
      const n = await createFromMenuAndEdit(page, 4);
      await chooseVersion(page, 4);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(page.getByTestId("version-status")).toHaveText("Approval withdrawn on this device");
      expect(await storedDrafts(page)).toEqual([`hotel-results@${n}`]);
    });
  });

  test("an ordinary approved version: the primary action and the menu both create the one draft; then neither offers another", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await expect(primary(page)).toHaveAttribute("data-testid", "create-draft");
    const menu = await openVersionMenu(page);
    await expect(menu.getByTestId("version-create-draft")).toHaveText("Create draft from v4");
    await expect(page.locator("[data-primary]")).toHaveCount(1);
    const n = await createFromMenuAndEdit(page, 4);
    expect(n).toBe(5);
  });

  test("a composition that already has a draft: no Create draft anywhere, on any of its approved versions", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await page.getByTestId("create-draft").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    for (const v of [4, 3, 1]) {
      await chooseVersion(page, v);
      await expect(page.getByTestId("create-draft")).toHaveCount(0);
      const menu = await openVersionMenu(page);
      await expect(menu.getByTestId("version-create-draft")).toHaveCount(0);
      await page.keyboard.press("Escape");
    }
    expect(await storedDrafts(page)).toEqual(["hotel-results@5"]);
  });

  for (const [w, h] of [
    [820, 1180],
    [390, 844],
  ] as const) {
    test(`at ${w} px the version menu, in the inspector's head, creates the draft, by keyboard`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      await expect(lib(page)).toHaveAttribute("data-layout", "narrow");
      const menu = await openVersionMenu(page);
      const create = menu.getByTestId("version-create-draft");
      expect((await create.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await create.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      expect(await storedDrafts(page)).toEqual(["hotel-results@5"]);
      await expect(page.getByTestId("edit-name")).toBeEditable();
    });
  }
});
