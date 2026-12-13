/**
 * F2, button emphasis, at both A2UI versions (docs/repositioning/d1-publication/f2/F2.md). The default build's Preview
 * and a project's Build draw A2UI 0.9.1 only (composer-f2-buttons.spec.ts). The experimental workspace's reference
 * corpus draws the design system's own worked examples at the version its selector is on: 0.9.1 in one Playwright
 * project and 1.0 in the other (e2e/a2ui-version.ts). The same assertions hold in both. Agent-free: no model is asked
 * anything.
 *
 * Browser emulation in Chromium, not a device and not a screen reader.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { whatIsCut } from "./support/fit";
import { newProject, screen, seed, start, type SeedFlow } from "./v5";
import { openCorpus, openSample } from "./workspace";

/** A button's emphasis as painted: `filled` with which of the theme's fills, `outline`, or `plain`. */
const emphasis = (button: Locator) =>
  button.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => undefined)));
    const probe = (css: string) => {
      const p = document.createElement("span");
      p.style.backgroundColor = css;
      el.parentElement!.appendChild(p);
      const v = getComputedStyle(p).backgroundColor;
      p.remove();
      return v;
    };
    const cs = getComputedStyle(el);
    const fill = cs.backgroundColor;
    const dark = el.closest("[data-mode]")?.getAttribute("data-mode") === "dark";
    // The dark theme's destructive fill is opaque: its 60%, mixed with the canvas colour (ButtonRender, styles.css).
    const destructive = dark ? probe("color-mix(in srgb, var(--destructive) 60%, var(--background))") : probe("var(--destructive)");
    if (fill === destructive) return "destructive";
    if (fill === probe("var(--primary)")) return "primary";
    if (fill === probe("var(--secondary)")) return "secondary";
    if (Number.parseFloat(cs.borderTopWidth) > 0) return "outline";
    return cs.color === probe("var(--primary)") && !/rgba\(0, 0, 0, 0\)|transparent/.test(fill) ? "other" : "plain";
  });

async function corpus(page: Page, version: string): Promise<Locator> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await openCorpus(page);
  await expect(page.getByTestId("corpus")).toHaveAttribute("data-version", version);
  await page.getByTestId("corpus-reference").selectOption("shadcn");
  await expect(page.getByTestId("corpus")).toHaveAttribute("data-loaded", "shadcn");
  return page.getByTestId("corpus-canvas");
}

async function example(page: Page, id: string, button: string) {
  await page.getByTestId("corpus-surface").selectOption(id);
  await expect(page.getByTestId("corpus-canvas").getByRole("button", { name: button, exact: true }).first()).toBeVisible();
}

test.describe("F2 at the selected A2UI version", () => {
  test("the five buttons F2 corrects, in the reference corpus: two destructive triggers and confirms, a primary trigger, two secondary buttons", async ({ page }, info) => {
    test.setTimeout(120_000);
    const version = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
    const board = await corpus(page, version);

    for (const [id, confirm, cancel] of [
      ["ex.delete-account-confirmation", "Delete account", "Cancel"],
      ["ex.delete-project-confirmation", "Delete project and all data", "Keep project"],
    ] as const) {
      await example(page, id, cancel);
      const alert = board.getByRole("alertdialog");
      expect(await emphasis(board.locator('button[aria-haspopup="dialog"]')), `${id} trigger`).toBe("destructive");
      expect(await emphasis(alert.getByRole("button", { name: confirm, exact: true })), `${id} confirm`).toBe("destructive");
      expect(await emphasis(alert.getByRole("button", { name: cancel, exact: true })), `${id} cancel`).toBe("outline");
    }

    await example(page, "ex.invite-teammates-dialog", "Invite people");
    expect(await emphasis(board.getByRole("button", { name: "Invite people", exact: true }))).toBe("primary");
    expect(await emphasis(board.getByRole("button", { name: "Cancel", exact: true }))).toBe("outline");

    await example(page, "ex.order-detail-summary", "Download invoice");
    expect(await emphasis(board.getByRole("button", { name: "Download invoice" }))).toBe("outline");
    expect(await emphasis(board.getByRole("button", { name: "Start a return" }))).toBe("secondary");

    await example(page, "ex.customer-context-sheet", "Open full profile");
    expect(await emphasis(board.getByRole("button", { name: "Open full profile" }))).toBe("secondary");
  });

  test("the destructive confirm still reports the dialog's own action, at this version", async ({ page }, info) => {
    test.setTimeout(120_000);
    const version = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
    const board = await corpus(page, version);
    await example(page, "ex.delete-account-confirmation", "Cancel");
    await board.getByRole("alertdialog").getByRole("button", { name: "Delete account", exact: true }).click();
    // At 1.0 the corpus shows the action message the renderer wrote; at 0.9.1 it says the action by name. Neither is sent.
    if (version === "1.0") await expect(page.getByTestId("corpus-action")).toContainText("delete_account");
    else await expect(page.locator('[aria-live]', { hasText: "delete_account: not sent." })).toHaveCount(1);
  });
});

/**
 * S1 (the F2 review, sections 6 and 15): at phone width the project-deletion example was wider than its artboard, and in
 * Build's Edit, where the artboard is inert and cannot be panned, its words and its confirm were cut where nothing could
 * bring them into view. The dialog's footer now gives each action its own line when the dialog cannot hold them side by
 * side. Measured at first sight, against what clips each word and button.
 */
test.describe("S1: the project-deletion confirmation at phone width", () => {
  const FLOW: SeedFlow = { id: "flow.s1", name: "Deletion", steps: [{ id: "delete", title: "Delete project", surfaceId: "ex.s1-delete-project", advanceOn: ["delete_project_and_all_data"] }, { id: "account", title: "Delete account", surfaceId: "ex.s1-delete-account" }] };

  async function journey(page: Page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "S1 deletion");
    await seed(page, id, { screens: [screen("ex.delete-project-confirmation", "ex.s1-delete-project", "Delete project"), screen("ex.delete-account-confirmation", "ex.s1-delete-account", "Delete account")], flows: [FLOW] });
    if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId(`bw-journey-${FLOW.id}`).click();
    await expect(page.getByTestId("bw-stage").getByRole("button").first()).toBeVisible({ timeout: 30_000 });
  }

  for (const width of [360, 390]) {
    test(`Build at ${width}px: in Edit every word and both actions are in view; in Walk through Tab brings each action into view with its ring`, async ({ page }, info) => {
      test.skip((info.project.metadata as { a2uiVersion?: string }).a2uiVersion === "1.0", "Build draws A2UI 0.9.1; 1.0 is the reference corpus's, below");
      test.setTimeout(120_000);
      await journey(page);
      await page.setViewportSize({ width, height: 844 });
      await page.mouse.move(0, 0);
      const frame = page.getByTestId("bw-stage").locator("[data-project-canvas]").first();
      await expect(frame.getByRole("alertdialog")).toBeVisible();
      const edit = await whatIsCut(frame);
      expect(edit.cut, `Edit at ${width}px`).toEqual([]);
      expect(edit.ringCut, `Edit at ${width}px`).toEqual([]);
      // At 390 px nothing passes the artboard's edge. At 360 px the delete-project card's own padding (24 px) and border
      // may: 0 px here, 3 px on CI's fonts. No word, button or ring is cut (the two lists above), which is what Edit,
      // having no way to pan, must guarantee. The default build's Preview test allows the same at 360 px.
      const padding = width < 390 ? 23 : 1;
      expect(edit.overflow, `Edit at ${width}px: nothing but the card's padding to pan`).toBeLessThanOrEqual(padding);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      await page.getByTestId("bw-mode-walk").click();
      await expect(page.getByTestId("bw-mode-walk")).toHaveAttribute("aria-pressed", "true");
      const live = page.getByTestId("bw-walk").locator("[data-project-canvas]").first();
      await expect(live.getByRole("alertdialog")).toBeVisible();
      const walk = await whatIsCut(live);
      expect(walk.cut, `Walk through at ${width}px`).toEqual([]);
      expect(walk.overflow, `Walk through at ${width}px: nothing but the card's padding`).toBeLessThanOrEqual(padding);
      for (const name of ["Keep project", "Delete project and all data"]) {
        const action = live.getByRole("alertdialog").getByRole("button", { name, exact: true });
        for (let i = 0; i < 30 && !(await action.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
        await expect(action).toBeFocused();
        expect((await whatIsCut(live)).ringCut, `${name} focused at ${width}px`).toEqual([]);
      }
    });
  }

  test("the reference corpus at 390px, at this A2UI version: the project-deletion confirmation fits", async ({ page }, info) => {
    test.setTimeout(120_000);
    const version = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
    const board = await corpus(page, version);
    await example(page, "ex.delete-project-confirmation", "Keep project");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.mouse.move(0, 0);
    await board.evaluate((el) => el.scrollTo(0, 0));
    const fit = await whatIsCut(board);
    expect(fit.cut).toEqual([]);
    expect(fit.ringCut).toEqual([]);
  });
});
