/**
 * V4.0: the four conditions of the independent V1–V3 checkpoint review
 * (docs/repositioning/d1-publication/v1-v3-review/REVIEW.md, section 5.2), closed before V4's first feature commit.
 * Experimental build only. Agent-free and local: every request to /api is refused except the model list, which offers
 * only the scripted Build.
 *
 * - C1 Every version action is reachable from the version menu, with the Inspector closed: a draft's menu discards it,
 *   through a modal confirmation that starts on "Keep the draft" and gives focus back; an approved version that has a
 *   newer draft opens it.
 * - C2 A draft's status is short ("Draft · checks pass"): where the work is kept is the application bar's to say. An
 *   approval keeps its qualifier ("Approved on this device for A2UI 0.9.1"). The Approval section inside Checks does
 *   not send a person to Checks.
 * - C3 The toolbar owns the status, Run checks and Approve. The Inspector's authoring foot is gone; what only it said
 *   (what is left before approval, and the fix it offered) is where the status opens. On a phone, where the Inspector
 *   is a modal sheet over the toolbar, the sheet carries the toolbar's one next step.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { buildIsOpen, chooseVersion, confirmApproval, createDraft, openNewProject, openSample, openVersionMenu, showInspector } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

async function start(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
}

const lib = (page: Page) => page.getByTestId("composition-library");
const status = (page: Page) => page.getByTestId("version-status");
const primary = (page: Page) => page.locator('[data-testid="version-bar"] [data-primary="true"]');
const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

async function sample(page: Page, composition = "hotel-results") {
  await start(page);
  await openSample(page);
  await settled(page);
  if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await settled(page);
}

async function closeInspector(page: Page) {
  if ((await lib(page).getAttribute("data-inspector")) !== "open") return;
  if ((await lib(page).getAttribute("data-layout")) === "narrow") await page.keyboard.press("Escape");
  else await page.getByTestId("toggle-inspector").click();
  await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
}

/** The status sentence's lines, counted from its height (it is one flex item). */
const statusLines = (page: Page) =>
  page.evaluate(() => {
    const s = document.querySelector<HTMLElement>('[data-testid="version-status"] > span:last-child');
    return s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0;
  });

test.describe("C1: every version action is in the version menu", () => {
  test("a draft's menu discards it, with the Inspector closed, through a modal confirmation that keeps and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await sample(page);
    expect(await createDraft(page)).toBe(5);
    await closeInspector(page);
    await openVersionMenu(page);
    const discard = page.getByTestId("version-discard");
    await expect(discard).toHaveText("Discard draft v5…");
    await expect(discard).toHaveAttribute("role", "menuitem");
    await discard.click();
    const dialog = page.getByRole("dialog", { name: "Discard draft v5?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("data-testid", "discard-confirm");
    await expect(dialog).toContainText("Its changes and examples are removed from this device. The approved versions are not affected. This cannot be undone here.");
    // The safe choice is where focus starts; the destructive one is named for exactly what it removes.
    await expect(dialog.getByRole("button", { name: "Keep the draft" })).toBeFocused();
    await expect(page.getByTestId("discard-confirm-button")).toHaveText("Discard draft v5");
    const scan = await new AxeBuilder({ page }).include('[data-testid="discard-confirm"]').withTags(TAGS).analyze();
    expect(scan.violations.map((v) => `${v.id} (${v.help})`)).toEqual([]);
    // Escape keeps the draft and gives focus back to the version menu's button.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("version-select")).toBeFocused();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    // From the keyboard: the menu's last item is the action, and Enter asks first.
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await expect(page.getByTestId("version-discard")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.getByTestId("discard-confirm-button").click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("authoring-notice")).toContainText("Draft v5 discarded. The approved versions are unchanged.");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "4");
    await expect(page.locator("#cl-canvas-title")).toBeFocused();
    await openVersionMenu(page);
    await expect(page.getByTestId("version-option-5")).toHaveCount(0);
    await expect(page.getByTestId("version-create-draft")).toHaveText("Create draft from v4");
  });

  test("an approved version with a newer draft opens it from its version menu, and offers no second draft", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await sample(page);
    expect(await createDraft(page)).toBe(5);
    await closeInspector(page);
    await chooseVersion(page, 4);
    // Still no primary action on the approved version (decision 69); the draft is one step away, in the menu.
    await expect(primary(page)).toHaveCount(0);
    await openVersionMenu(page);
    await expect(page.getByTestId("version-create-draft")).toHaveCount(0);
    const open = page.getByTestId("version-open-draft");
    await expect(open).toHaveText("Open draft v5");
    await open.click();
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    await expect(status(page)).toHaveAttribute("data-standing", "draft");
    await expect(page.getByTestId("version-select")).toBeFocused();
  });
});

test.describe("C2: one short draft status, and approvals keep their qualifier", () => {
  test("a draft says 'Draft' and its checks; an approval says where it holds; at 1024 px with the Inspector open the draft's status is one line", async ({ page, a2uiVersion }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await sample(page);
    await createDraft(page);
    await expect(status(page)).toHaveText("Draft · not checked");
    await page.getByTestId("draft-run-checks").click();
    await expect(status(page)).toHaveText("Draft · checks pass");
    await page.setViewportSize({ width: 1024, height: 768 });
    // Below 1440 px one side panel stays open (decision 18). The page applies that once it hears of the resize, which
    // on a slow runner comes after this test's next read: wait for it, then open the Inspector and measure.
    await expect(lib(page)).toHaveAttribute("data-layout", "medium");
    await expect.poll(async () => (await lib(page).getAttribute("data-library")) === "open" && (await lib(page).getAttribute("data-inspector")) === "open").toBe(false);
    await showInspector(page);
    await expect(lib(page)).toHaveAttribute("data-inspector", "open");
    await expect(lib(page)).toHaveAttribute("data-library", "closed");
    await expect.poll(() => statusLines(page)).toBe(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect(status(page)).toHaveText(`Approved on this device for A2UI ${a2uiVersion}`);
  });

  test("on a phone the short draft status does not leave a dangling separator", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sample(page);
    await closeInspector(page);
    if ((await lib(page).getAttribute("data-library")) === "open") await page.keyboard.press("Escape");
    await createDraft(page);
    await closeInspector(page);
    await expect(status(page)).toHaveText("Draft · not checked");
    expect(await statusLines(page)).toBe(1);
  });
});

test.describe("C3: the toolbar owns the status, Run checks and Approve; no authoring foot", () => {
  test("a draft through its states: no foot; what is left before approval is where the status opens, with its fix; Run checks again is in More", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await sample(page, "hotel-search");
    // Hotel search v1 asks for its loyalty number in a field that shows what is typed.
    await chooseVersion(page, 1);
    await openVersionMenu(page);
    await page.getByTestId("version-create-draft").click();
    await expect(status(page)).toHaveAttribute("data-standing", "draft");
    await showInspector(page);
    await expect(page.getByTestId("authoring-bar")).toHaveCount(0);
    await expect(primary(page)).toHaveAttribute("data-testid", "draft-run-checks");
    await primary(page).click();
    await expect(status(page)).toHaveAttribute("data-checks", "pass");
    await expect(page.getByTestId("authoring-bar")).toHaveCount(0);
    // Checks pass, but a private field shows what is typed: the one next step shows what is left, where approval is detailed.
    await expect(primary(page)).toHaveAttribute("data-testid", "draft-show-left");
    await primary(page).click();
    const left = page.getByTestId("draft-readiness");
    await expect(left).toBeVisible();
    await expect(left).toBeInViewport();
    await expect(page.getByTestId("approval-blocked")).toContainText("Member number is private, but its field shows what is typed");
    await page.getByTestId("mask-fix").click();
    await expect(page.getByTestId("approval-blocked")).toHaveCount(0);
    await expect(status(page)).toHaveAttribute("data-checks", "unchecked");
    await expect(primary(page)).toHaveAttribute("data-testid", "draft-run-checks");
    // Nothing else in the toolbar offers the checks while they are its next step.
    await page.getByTestId("more-tools").click();
    await expect(page.getByTestId("run-checks-again")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await primary(page).click();
    await expect(status(page)).toHaveAttribute("data-checks", "pass");
    await expect(primary(page)).toHaveAttribute("data-testid", "draft-approve");
    // Once the checks are current, running them again is a secondary tool, in More.
    await page.getByTestId("more-tools").click();
    await expect(page.getByTestId("more-tools-panel")).toBeVisible();
    await expect(page.getByTestId("run-checks-again")).toHaveText("Run checks again");
    await page.getByTestId("run-checks-again").click();
    await expect(status(page)).toHaveAttribute("data-checks", "pass");
  });

  test("in a project, the Approval section inside Checks says where the failing examples are without sending the person to Checks", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await page.getByTestId("nav-projects").click();
    await openNewProject(page); // V4: the form is in the New project dialog
    await page.getByTestId("new-project-name").fill("Onboarding");
    await page.getByTestId("new-source-astryx").click();
    await page.getByTestId("new-project-create").click();
    await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New…
    await page.getByTestId("nav-compositions").click();
    await expect(lib(page)).toHaveAttribute("data-context", "project");
    // V4: an empty project's Compositions is its gallery, which holds New composition.
    await page.getByTestId("composition-gallery").getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Newsletter sign-up");
    await page.getByTestId("new-composition-purpose").selectOption("data-collection");
    await page.getByTestId("new-composition-create").click();
    await settled(page);
    await expect(status(page)).toHaveText("Draft · 1 example fails");
    await expect(page.getByTestId("authoring-bar")).toHaveCount(0);
    await status(page).click();
    await expect(page.getByTestId("approval-section")).toBeVisible();
    await expect(page.getByTestId("draft-check-state")).toHaveText("Its latest checks fail: the examples above say which, and why.");
    await expect(page.getByTestId("tabpanel-checks")).not.toContainText("open Checks");
  });

  test("on a phone the Inspector sheet carries the toolbar's one next step, at a 44 px target, without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sample(page);
    if ((await lib(page).getAttribute("data-library")) === "open") await page.keyboard.press("Escape");
    await createDraft(page);
    await showInspector(page);
    await expect(page.getByRole("dialog", { name: "Inspector" })).toBeVisible();
    await expect(page.getByTestId("authoring-bar")).toHaveCount(0);
    const next = page.getByTestId("sheet-primary");
    await expect(next).toBeInViewport();
    await expect(next).toHaveText("Run checks");
    await expect(next).toHaveAttribute("data-primary-id", "draft-run-checks");
    expect((await next.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await next.click();
    await expect(status(page)).toHaveAttribute("data-checks", "pass");
    await expect(next).toHaveAttribute("data-primary-id", "draft-approve");
    const scan = await new AxeBuilder({ page }).include('[data-testid="composition-library"]').withTags(TAGS).analyze();
    expect(scan.violations.map((v) => `${v.id}: ${v.nodes.length} (${v.help})`)).toEqual([]);
  });
});
