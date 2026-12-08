/**
 * The dialog-rendering correction, in the default build. The shadcn/ui catalog's Dialog declares a trigger, a
 * description, a close control and a footer of actions besides its title and body. The renderer drew the title and the
 * body alone: the invitation dialog had no button at all, so nothing on the canvas could open it, dismiss it or send
 * the invitations, and a journey could not move on through it. And every shadcn/ui button was drawn as the primary
 * one, whatever emphasis the catalog gave it (F2, as far as the catalog carries it).
 *
 * Checked here as a person meets them: the controls by role and name, the keyboard, dismissal and where focus goes,
 * the action a press really dispatches, a journey that moves on through it, and the emphasis on screen. The
 * confirmation (AlertDialog) is not changed, and is checked unchanged. See
 * docs/repositioning/d1-publication/dialog-rendering/DIALOG.md.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newProject } from "./support/composer-browser";

const CANVAS = '[data-project-canvas="composer"]';

async function preview(page: Page, surface: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await newProject(page, "shadcn", "Dialogs");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("registry-shadcn").click();
  await page.getByTestId(`surface-${surface}`).click();
  const canvas = page.locator(CANVAS);
  await expect.poll(() => canvas.evaluate((f) => f.querySelectorAll("*").length)).toBeGreaterThan(5);
  return canvas;
}

const invite = (canvas: Locator) => ({
  trigger: canvas.getByRole("button", { name: "Invite people", exact: true }),
  dialog: canvas.getByRole("dialog", { name: "Invite people to Northwind" }),
  close: canvas.getByRole("button", { name: "Cancel", exact: true }),
  send: canvas.getByRole("button", { name: "Send invitations" }),
});

/** What the canvas has dispatched so far ("" before anything). */
const dispatched = (page: Page) =>
  page
    .getByTestId("action-log")
    .count()
    .then((n) => (n ? page.getByTestId("action-log").innerText() : ""));

test("the invitation dialog draws its trigger, description, close control and action, each named", async ({ page }) => {
  const canvas = await preview(page, "ex.invite-teammates-dialog");
  const { trigger, dialog, close, send } = invite(canvas);
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute("aria-controls", (await dialog.getAttribute("id"))!);
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription("Each person receives an email invitation that expires in seven days.");
  await expect(dialog.getByRole("button")).toHaveText(["Cancel", "Send invitations"]);
  await expect(close).toBeVisible();
  await expect(send).toBeVisible();
  // Drawing it moves no focus: the canvas does not take the page's focus.
  expect(await page.evaluate((sel) => document.querySelector(sel)!.contains(document.activeElement), CANVAS)).toBe(false);
});

test("the dialog's action is its own: Send invitations dispatches send_invitations; the close control dispatches nothing", async ({ page }) => {
  const canvas = await preview(page, "ex.invite-teammates-dialog");
  const { close, send, trigger } = invite(canvas);
  await send.click();
  await expect(page.getByTestId("action-log")).toHaveText("actions dispatched: send_invitations");
  await close.click();
  await trigger.click();
  await expect(page.getByTestId("action-log")).toHaveText("actions dispatched: send_invitations");
});

test("keyboard and dismissal: Cancel and Escape close the dialog and return focus to the trigger, which opens it again", async ({ page }) => {
  const canvas = await preview(page, "ex.invite-teammates-dialog");
  const { trigger, dialog, close, send } = invite(canvas);
  // The dialog's first control. (Its email field is a Textarea, which shadcn/ui's registry does not draw natively yet:
  // the wireframe stands in for it, as the caption above the canvas says, and offers no control.)
  const role = dialog.getByRole("combobox", { name: "Role" });

  // The trigger of an open dialog takes focus into it, to its first control.
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(role).toBeFocused();

  // The dialog's controls in order, the footer last: Cancel, then the action.
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(send).toBeFocused();

  // Cancel dismisses it: the dialog is gone, the trigger says so and has focus, and nothing was dispatched.
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(await dispatched(page)).toBe("");

  // The trigger opens it again, with focus in it.
  await page.keyboard.press("Space");
  await expect(dialog).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(role).toBeFocused();
  // What was chosen before it was dismissed is still there when it reopens.
  await role.selectOption({ label: "Editor — can change project settings" });

  // Escape from inside dismisses it too.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(role).toBeFocused();
  await expect(role.locator("option:checked")).toHaveText("Editor — can change project settings");
  expect(await dispatched(page)).toBe("");
});

test("a journey moves on through the dialog's own action", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await newProject(page, "shadcn", "Invite journey");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("new-flow").click();
  await page.getByTestId("flow-name").fill("Bring the team in");
  await page.getByTestId("flow-step-surface").selectOption("ex.invite-teammates-dialog");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-0").fill("Invite the team");
  await page.getByTestId("flow-step-advance-0").fill("send_invitations");
  await page.getByTestId("flow-step-surface").selectOption("ex.order-detail-summary");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-1").fill("Review the order");
  await page.getByTestId("flow-save").click();
  await expect(page.getByTestId("flow-navigator")).toBeVisible();
  await page.getByTestId("registry-shadcn").click();

  const canvas = page.locator(CANVAS);
  const { send } = invite(canvas);
  await expect(page.getByTestId("flow-step-step.invite-the-team")).toHaveClass(/st-btn--active/);
  await send.click();
  await expect(page.getByTestId("action-log")).toContainText("send_invitations");
  await expect(page.getByTestId("flow-step-step.review-the-order")).toHaveClass(/st-btn--active/);
  await expect(canvas).toContainText(/order/i);
  await expect(invite(canvas).dialog).toHaveCount(0);
});

/** A button's emphasis as drawn: its fill, its border and its text colour. */
const look = (button: Locator) =>
  button.evaluate((b) => {
    const s = getComputedStyle(b);
    return { fill: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopStyle}`, ink: s.color };
  });

test("emphasis: a button the catalog calls default is not drawn as the primary one", async ({ page }) => {
  const canvas = await preview(page, "ex.expense-report-form");
  const draft = await look(canvas.getByRole("button", { name: "Save draft" }));
  const submit = await look(canvas.getByRole("button", { name: "Submit for approval" }));
  expect(draft.fill).not.toBe(submit.fill);
  expect(draft.ink).not.toBe(submit.ink);
  expect(draft.border).toBe("1px solid");

  // In the dialog, the same: the close control is outlined, the action is the primary.
  await page.getByTestId("surface-ex.invite-teammates-dialog").click();
  const { close, send } = invite(canvas);
  const [c, s] = [await look(close), await look(send)];
  expect(c.fill).not.toBe(s.fill);
  expect(c.border).toBe("1px solid");
  expect(s.fill).toBe(submit.fill);
});

/**
 * Every button the correction draws differently, on every surface that has one: its text is legible where it is drawn.
 * A button that sets no ink of its own takes the colour of what it sits in, and "Open full profile" sits in a Sheet the
 * default build draws as a wireframe, whose ink is pale: 1.32:1 on white.
 */
const REDRAWN: Array<[surface: string, button: string]> = [
  ["ex.invite-teammates-dialog", "Send invitations"],
  ["ex.expense-report-form", "Save draft"],
  ["ex.delete-project-confirmation", "Cancel"],
  ["ex.notification-preferences", "Restore defaults"],
  ["ex.order-detail-summary", "Download invoice"],
  ["ex.customer-context-sheet", "Open full profile"],
  ["ex.import-run-status", "Pause import"],
];

test("every button drawn differently keeps its text legible where it is drawn (axe color-contrast)", async ({ page }) => {
  const canvas = await preview(page, REDRAWN[0]![0]);
  const failures: string[] = [];
  for (const [surface, button] of REDRAWN) {
    await page.getByTestId(`surface-${surface}`).click();
    await expect(canvas.getByRole("button", { name: button, exact: true })).toBeVisible();
    const result = await new AxeBuilder({ page }).include(`${CANVAS} button`).withRules(["color-contrast"]).analyze();
    for (const v of result.violations) for (const n of v.nodes) failures.push(`${surface}: ${n.failureSummary?.split("\n").pop()?.trim()} in ${n.html}`);
  }
  expect(failures).toEqual([]);
});

test("the confirmation is unchanged: its trigger, cancel and confirm, and the confirm's action", async ({ page }) => {
  const canvas = await preview(page, "ex.delete-project-confirmation");
  const alert = canvas.getByRole("alertdialog", { name: "Delete Northwind Checkout?" });
  await expect(alert).toBeVisible();
  await expect(canvas.getByRole("button", { name: "Delete project", exact: true })).toHaveAttribute("aria-haspopup", "dialog");
  await expect(alert.getByRole("button")).toHaveText(["Keep project", "Delete project and all data"]);
  await alert.getByRole("button", { name: "Keep project" }).click();
  await expect(alert).toBeVisible();
  expect(await dispatched(page)).toBe("");
  await alert.getByRole("button", { name: "Delete project and all data" }).click();
  await expect(page.getByTestId("action-log")).toHaveText("actions dispatched: delete_project_and_all_data");
});
