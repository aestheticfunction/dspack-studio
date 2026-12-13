/**
 * A3: the independent review's corrections (docs/repositioning/d1-publication/a3-review/REVIEW.md, section 12, as the
 * owner disposed of them; functional/A3.md section 16). Experimental build only, at A2UI 0.9.1 and 1.0. Agent-free and
 * local: every request to /api is refused except the model list, so no model is called.
 *
 * - S2  A converted Astryx sign-up form names each typed field no action sends, one by one: neither, then only the
 *       second once the first is connected through the editor, then none; a field left unsent is still allowed.
 * - S1  A shadcn/ui order: a button given an id stays listed until its action is declared; declaring it clears it.
 * - N2  A confirmation with an id: agents cannot run it until its confirmation step is reviewed, said apart from
 *       checks and approval, and nothing approves or registers it.
 * - N1  The approval dialog of a converted draft says approval does not resolve what is left to author.
 * - S3  The Parameters sentence of a converted draft.
 * - S4  The Tabs refusal: why, with nothing to rename and no button that reopens the screen already open.
 *
 * With A3_SHOTS_DIR set, each step is also photographed there (the evidence run, at device scale 2).
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start, storedFlows, storedScreens } from "./v5";
import { showInspector } from "./workspace";

type Json = Record<string, any>;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PREFIX = "composer.experimental.workspace.";

async function records(page: Page, id: string): Promise<Record<string, Json>> {
  return page.evaluate(
    ([prefix]) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix!)).map((k) => [k.slice(prefix!.length), JSON.parse(localStorage.getItem(k)!)])),
    [`${PREFIX}project.${id}.`],
  );
}
/** Photograph a step for the record, when the evidence run asks for it. */
async function shot(page: Page, name: string, target?: ReturnType<Page["getByTestId"]>) {
  const dir = process.env.A3_SHOTS_DIR;
  if (!dir) return;
  if (target) await target.screenshot({ path: `${dir}/${name}.png` });
  else await page.screenshot({ path: `${dir}/${name}.png` });
}

const dialog = (page: Page) => page.getByTestId("bw-convert");
const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]').first();
const authoring = (page: Page) => page.getByTestId("conversion-authoring");
const unsentLines = async (page: Page) => (await authoring(page).getByRole("listitem").allTextContents()).filter((l) => l.startsWith("No action sends what is typed in"));

async function openScreen(page: Page, id: string) {
  await page.getByTestId(`bw-screen-${id}`).click();
  await expect(page.getByTestId(`bw-screen-${id}`)).toHaveAttribute("aria-current", "true");
}
async function openDialog(page: Page, outcome: "made" | "refused") {
  await page.getByTestId("bw-make-composition").click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", outcome, { timeout: 30_000 });
}
async function makeDraft(page: Page) {
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
}
async function selectOn(page: Page) {
  const toggle = page.getByTestId("select-mode");
  if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
  await expect(page.getByTestId("select-layer")).toBeVisible();
}
/** On a phone, Build shows one panel at a time: the list to choose a screen, then its Inspector for Reuse. */
async function openScreenOnPhone(page: Page, id: string) {
  if (!(await page.getByTestId(`bw-screen-${id}`).isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-screen-${id}`).click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(page.getByTestId("bw-make-composition")).toBeVisible();
}
/** Select a drawn button on the canvas where a person would click it: at the centre of what it draws. */
async function pickButton(page: Page, name: string) {
  await selectOn(page);
  const box = (await canvas(page).getByRole("button", { name, exact: true }).first().boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId("element-inspector")).toBeVisible();
}
/**
 * Select an element in Structure. A draft whose parts send actions it does not declare cannot be drawn (its checks
 * say why), so the canvas offers nothing to select; Structure lists its template all the same.
 */
async function pickInStructure(page: Page, name: RegExp) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await expect(page.getByTestId("structure-tree")).toBeVisible();
  await page.getByTestId("structure-tree").getByRole("treeitem", { name }).first().click();
  await showInspector(page);
  await expect(page.getByTestId("element-inspector")).toBeVisible();
}
/** Back from an element to the composition's own Inspector, where the conversion section is. */
async function back(page: Page) {
  await page.getByTestId("element-back").click();
  await expect(page.getByTestId("conversion-section")).toBeVisible();
}
async function runChecks(page: Page, expected: "pass" | "fail") {
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", expected, { timeout: 30_000 });
}

const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");
const ORDER = () => screen("ex.order-detail-summary", "ex.kept-order", "Order", "shadcn");
/** Astryx: a button that asks, and the confirmation it opens, each with its own id. */
const DANGER = (): Json => ({
  id: "ex.kept-danger",
  name: "Danger zone",
  intent: "destructive-action",
  prompt: "delete the project",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "destructive-action",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Danger zone" },
        { component: "button", id: "ask-delete", props: { label: "Delete project", variant: "destructive" } },
        { component: "alert-dialog", id: "confirm-delete", props: { title: "Delete this project?", description: "This action cannot be undone.", actionLabel: "Delete project", cancelLabel: "Cancel", actionVariant: "destructive" } },
      ],
    },
  },
});

test.describe("A3: the review's corrections", () => {
  test("S2, S3 and N1: each typed field no action sends is named until one does; a field left unsent is still allowed", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 S2", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await openDialog(page, "made");
    await expect(page.getByTestId("bw-convert-authoring")).toContainText("No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.");
    await shot(page, "s2-dialog", dialog(page));
    await makeDraft(page);

    // Neither connected: both are named, together.
    await expect.poll(() => unsentLines(page)).toEqual(["No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent."]);
    // S3: no parameters and no data fields, said as it is.
    await expect(page.getByTestId("no-parameters")).toHaveText("This composition declares no parameters. It declares no data fields either, so the text it shows is fixed in its template.");
    await expect(page.getByTestId("no-parameters")).not.toContainText("comes from its data");
    await shot(page, "s2-neither", page.getByTestId("conversion-section"));
    await shot(page, "s3-parameters", page.getByTestId("no-parameters").locator(".."));

    // Only the first connected, through the editor: the second is still named, on its own (the review's S2).
    await pickButton(page, "Create account");
    await page.getByTestId("carries-nameInput").check();
    await expect(page.getByTestId("carries-nameInput")).toBeChecked();
    await back(page);
    await expect.poll(() => unsentLines(page)).toEqual(["No action sends what is typed in “Email address”. Choose what an action sends in Compositions, or leave it if it is not meant to be sent."]);
    await shot(page, "s2-one", page.getByTestId("conversion-section"));

    // A field left unsent is still allowed: the checks pass, and approval is offered, saying what it does not resolve (N1).
    await runChecks(page, "pass");
    await page.getByTestId("version-status").click();
    await page.getByTestId("draft-approve").click();
    const confirm = page.getByTestId("approve-confirm");
    await expect(confirm).toBeVisible();
    await expect(confirm.getByTestId("approve-authoring-left")).toHaveText("Passing checks does not mean every intended interaction is complete. Approval does not resolve the remaining authoring items or establish suitability for an agent task.");
    await shot(page, "n1-approval", confirm);
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toHaveCount(0);
    expect((await records(page, id)).versions?.data.approved ?? []).toEqual([]);

    // Both connected: nothing is said of what is typed.
    await showInspector(page);
    await pickButton(page, "Create account");
    await page.getByTestId("carries-emailInput").check();
    await back(page);
    await expect.poll(() => unsentLines(page)).toEqual([]);
    await shot(page, "s2-both", page.getByTestId("conversion-section"));
    const draft = (await records(page, id)).drafts!.data.drafts[0] as Json;
    expect(draft.actions).toEqual([{ name: "submit", node: "submit", states: [draft.states[0].id], carries: ["nameInput", "emailInput"] }]);
    expect(await storedScreens(page, id)).toEqual([SIGNUP()]);
  });

  test("S1: a button given an id stays listed until its action is declared", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 S1");
    await seed(page, id, { screens: [ORDER()] });
    await openScreen(page, "ex.kept-order");
    await openDialog(page, "made");
    await makeDraft(page);
    await expect(authoring(page)).toContainText("Buttons without an id: “Download invoice” and “Start a return”. Give each an id in Compositions, then declare its action.");

    // The draft cannot be drawn while its buttons send actions it does not declare, so nothing on the canvas is selectable.
    await expect(page.getByTestId("select-mode")).toBeDisabled();
    // An id alone does not clear it: the button is named again, as one with an id and no declared action.
    await pickInStructure(page, /Download invoice/);
    await page.getByTestId("identity-input").fill("download-invoice");
    await page.getByTestId("identity-apply").click();
    await expect(page.getByTestId("action-declare")).toBeVisible();
    await back(page);
    await expect(authoring(page)).toContainText("“Download invoice” has an id, but no action is declared for it. Declare what it sends in Compositions.");
    await expect(authoring(page)).toContainText("A button without an id: “Start a return”. Give it an id in Compositions, then declare its action.");
    await expect(page.getByTestId("conversion-approval")).toContainText("Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.");
    await shot(page, "s1-id-not-declared", page.getByTestId("conversion-section"));

    // Declared: that line goes; the other button is still named, and the checks still cannot pass.
    await pickInStructure(page, /Download invoice/);
    await page.getByTestId("action-declare").click();
    await expect(page.getByTestId("action-form")).toBeVisible();
    await back(page);
    await expect(authoring(page)).not.toContainText("“Download invoice” has an id");
    await expect(authoring(page)).toContainText("A button without an id: “Start a return”.");
    await expect(page.getByTestId("conversion-approval")).toContainText("Its checks cannot pass until each part");
    await shot(page, "s1-declared", page.getByTestId("conversion-section"));
    const draft = (await records(page, id)).drafts!.data.drafts[0] as Json;
    expect(draft.actions).toEqual([{ name: "download_invoice", node: "download-invoice", states: [draft.states[0].id] }]);
    // The screen is as it was: an id given in Compositions is the draft's alone.
    expect(await storedScreens(page, id)).toEqual([ORDER()]);
  });

  test("N2: a confirmation with an id waits for its review before agents can run it; nothing approves or registers it", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 N2", "astryx");
    await seed(page, id, { screens: [DANGER()] });
    await openScreen(page, "ex.kept-danger");
    await openDialog(page, "made");
    const agents = page.getByTestId("bw-convert-agents");
    await expect(agents.getByRole("heading")).toHaveText("When agents use it");
    await expect(agents.getByRole("listitem")).toHaveText(["Agents cannot run “Delete this project?” until its confirmation step is reviewed."]);
    await expect(page.getByTestId("bw-convert-approval")).not.toContainText("Agents cannot run");
    await shot(page, "n2-dialog", dialog(page));
    await makeDraft(page);

    await expect(page.getByTestId("conversion-agents")).toContainText("Agents cannot run “Delete this project?” until its confirmation step is reviewed.");
    await shot(page, "n2-awaiting-review", page.getByTestId("conversion-section"));
    const stored = await records(page, id);
    const draft = stored.drafts!.data.drafts[0] as Json;
    expect(draft.actions.filter((a: Json) => a.consequential)).toEqual([{ name: "confirm_delete", node: "confirm-delete", states: [draft.states[0].id], consequential: true }]);
    // Made a draft, nothing more: it is a draft, and no version of it is approved. (Opening a draft in Compositions checks
    // it, and a passing check is kept as evidence of that check, as for any draft; it is never a person's approval.)
    expect(draft.status).toBe("draft");
    expect(stored.versions?.data.approved ?? []).toEqual([]);
    // The approval dialog says, as for any composition that commits something, that approval is not a review of it.
    // Opening the draft already checked it, so its checks are not run again here.
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await page.getByTestId("version-status").click();
    await page.getByTestId("draft-approve").click();
    await expect(page.getByTestId("approve-confirm")).toContainText("This approval does not cover a review of its confirmation step.");
    await expect(page.getByTestId("approve-authoring-left")).toBeVisible();
    await page.getByTestId("approve-confirm").getByRole("button", { name: "Cancel" }).click();
  });

  test("S4: the Tabs refusal says why, offers nothing to rename and no button back to the screen already open", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 S4");
    const flows = [{ id: "flow.tabs", name: "Panels", steps: [{ id: "panels", title: "Panels", surfaceId: "ex.kept-tabs" }] }];
    await seed(page, id, { screens: [screen("ex.project-workspace-panels", "ex.kept-tabs", "Project panels"), screen("ex.notification-preferences", "ex.kept-notify", "Notification settings")], flows });
    await openScreen(page, "ex.kept-tabs");
    await openDialog(page, "refused");
    const refused = page.getByTestId("bw-convert-refused");
    await expect(refused.getByRole("listitem")).toHaveText([
      "Parts of this screen share the ids “overview”, “activity” and “access”. A composition needs each id on one part only, so that an action or a typed field is found on exactly one. shadcn/ui’s Tabs give each tab and its panel the same id by design, so Composer cannot make a composition from this screen as it stands.",
    ]);
    await expect(dialog(page).getByRole("button")).toHaveText(["Close"]);
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-convert"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await shot(page, "s4-tabs", dialog(page));
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-make-composition")).toBeFocused();

    await openScreen(page, "ex.kept-notify");
    await openDialog(page, "refused");
    await expect(refused).toContainText("This screen holds a radio group. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends. Replace it in Build, or wait until compositions can hold a choice between options.");
    await expect(dialog(page)).not.toContainText(/C5c|Open this screen/);
    await shot(page, "s4-radio", dialog(page));
    await page.getByTestId("bw-convert-cancel").click();
    expect((await records(page, id)).conversions).toBeUndefined();
    expect(await storedFlows(page, id)).toEqual(flows);
  });

  test("on a phone, by keyboard: the per-field report fits, and Escape gives focus back", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    const id = await newProject(page, "A3 phone", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreenOnPhone(page, "ex.kept-signup");
    const opener = page.getByTestId("bw-make-composition");
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
    await expect(page.getByTestId("bw-convert-authoring")).toContainText("No action sends what is typed in “Your name” and “Email address”.");
    const wide = await dialog(page).evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    await shot(page, "phone-made");
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });

  test("on a phone, by keyboard: a refusal fits, Close is its one button, and Enter closes it", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    const id = await newProject(page, "A3 phone refused");
    await seed(page, id, { screens: [screen("ex.project-workspace-panels", "ex.kept-tabs", "Project panels")] });
    await openScreenOnPhone(page, "ex.kept-tabs");
    const opener = page.getByTestId("bw-make-composition");
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "refused", { timeout: 30_000 });
    // Close is the one button, and the keyboard reaches it.
    await expect(page.getByTestId("bw-convert-cancel")).toBeFocused();
    await expect(page.getByTestId("bw-convert-cancel")).toHaveText("Close");
    expect(await dialog(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-convert"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await shot(page, "phone-refused");
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toHaveCount(0);
  });
});
