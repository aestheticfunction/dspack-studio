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
import { start } from "./v5";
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
