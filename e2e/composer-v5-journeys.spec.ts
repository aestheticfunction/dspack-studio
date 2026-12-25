/**
 * V5: journeys in Build (docs/repositioning/d1-publication/v5/V5.0.md, criteria 1 to 6 and 14 to 16). Experimental
 * build only; agent-free (e2e/v5.ts).
 *
 * V5-1, the list and the Inspector:
 * - 14 Screens, journeys and compositions are told apart: one sentence each in the empty list; "Make this a
 *      composition" is nowhere; the screen's Inspector keeps V4.1's bridge to Compositions.
 * - D1 The design system's examples are behind their disclosure, marked, and the ones it refuses are not offered.
 * - D5 Removing a screen asks once, naming what uses it; its steps keep their words and wait for another screen.
 * - 16 Journey names are unique on create, a rename to a used name is refused, and duplicates are told apart, never
 *      renamed. Results not kept are listed as Not kept with Keep and Discard, and leaving with one asks once.
 *
 * V5-2, the strip and the step's states:
 * - 1 A journey's steps are cards in order with their screens' pictures; a waiting step is drawn as its sentence, a
 *     removed and a refused one say so, each card different; the strip, the stage and the Inspector agree.
 * - 2 The strip is one tab stop, a listbox: the arrow keys, Home and End move the selection, and the line above the
 *     artboard, the artboard and the Inspector follow; Enter takes focus to the step on the stage.
 * - Steps are added at the end of the strip, moved earlier or later, and removed after one question, in place.
 *
 * V5-3, what moves a step on and the end (D2, D3):
 * - 3 One row per action name, in the quoted words of the controls that send it; a dialog's confirmation is a row and
 *     its trigger and cancel are named as unable to move on; a screen with nothing to press says only Next moves on;
 *     a stale name is shown, kept through a reload, and dropped only by Remove. The cards say what moves each step on.
 *     No control writes `terminal`; a step that has it keeps it, and `on`, through edits, saves and moves.
 *
 * V5-4, Walk through (section 10):
 * - 4 One way in (the switch); the artboard is operable: a ticked control moves on, another says "Preview only, not
 *     run" once, where it was pressed; Previous, Next, the end state and Start over; Escape's precedence; focus on each
 *     step's heading, announced, and back on the switch when leaving.
 * - 5 One persistent label, the full sentence on first entry only, and no honesty note in Edit.
 *
 * Section 11, the rest of Build:
 * - 6 Progressive disclosure: a result's replay notice, identifiers, timing line and passed checks are under Technical
 *     details; a check is mentioned only when it stopped a result; a journey's step count is shown once, in the list;
 *     Export catalog is in Design system, not in Build.
 * - 16 The request box keeps its place in the tree when the model list answers late, so focus and selection stay in
 *     it; From a block says when blocks are offered without naming a model.
 *
 * The V5 review's conditions (V1 is held by the V4, V4.1, V5 and V1-bar specs: Build has no toolbar of older views):
 * - V2 New…, A journey, outlined and A screen put focus in their request box, in view, with no model (at 1440 and
 *      390) and with one, from a stage that showed a journey.
 * - V3 An artboard says when it is drawn partly or wholly as a wireframe; shadcn/ui's Tabs shows its titles and no
 *      ids; in a project with no native drawing, a control drawn as a wireframe is never offered as what moves a step
 *      on, a name ticked earlier is kept with Remove, the sketch shows no action name, and Next moves on.
 *
 * The V5 review's integration checks, now that #178 draws the invitation dialog whole and F1 (#177) contains canvases:
 * - The Inspector and the walk agree: Send invitations moves the step on; the opener and Cancel are named as unable to.
 * - Escape inside the dialog closes it and stays in Walk through, focus on its opener; on the opener of the open dialog,
 *   which takes Escape only from inside its panel, Escape returns to Edit, as from any control that doesn't take it.
 * - By keyboard, Cancel doesn't move on, the opener reopens the dialog with focus inside, and Send invitations moves
 *   on with focus on the next step's heading, announced (the review's M2).
 * - At 320 and 300 px the walked dialog stays inside its frame, F1's CanvasFrame, which scrolls and is a named region
 *   exactly while it overflows; a focused control is shown whole; the page never scrolls sideways (the review's M5).
 */
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, FLOWS, newProject, noSidewaysScroll as noSideways, openNew, screen, SCREENS, seed, start, storedFlows, storedScreens, type SeedFlow } from "./v5";
import { askForScreen, goToView } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const list = (page: Page) => page.getByTestId("bw-list");
const inspector = (page: Page) => page.getByTestId("bw-inspector");

test.describe("V5-1: what is in the list, and what each thing is", () => {
  test("14: a new project's list says what a screen, a journey and a composition are, once; nothing offers to make a composition", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Empty list");
    await expect(page.getByTestId("build-frame")).toBeVisible();
    // A new project's Build still opens on its starting points (K3), beside the list. V6b: they are Home's.
    await expect(page.getByTestId("bw-home")).toBeVisible();
    const empty = page.getByTestId("bw-empty");
    // V6b: a screen is also a copy of an example (Make it my screen, O2), so the sentence says so.
    await expect(empty).toContainText("A screen is one design you keep: a draft you kept, or your own copy of an example.");
    await expect(empty).toContainText("A journey puts screens in order, to walk through them.");
    await expect(empty).toContainText("A composition is a screen an agent fills with data. It lives in Compositions, and each version is approved before agents use it.");
    // Once: the sentences are not repeated elsewhere on the page.
    await expect(page.getByText("A journey puts screens in order, to walk through them.")).toHaveCount(1);
    await expect(page.getByText(/Make this a composition/i)).toHaveCount(0);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  });

  test("D1: the design system's examples are behind their disclosure, each marked Example; the ones it refuses are not offered", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Examples");
    const examples = page.getByTestId("bw-examples");
    // shadcn/ui's reference has 14 examples; it refuses three now (pagination, breadcrumb and tooltip are declared casualties).
    // V6b: the design system is named, as the project knows it.
    await expect(examples.locator("summary")).toHaveText("Examples from shadcn/ui (11)");
    await expect(examples).not.toHaveAttribute("open", "");
    await examples.locator("summary").click();
    const items = examples.locator('[data-testid^="bw-example-"]');
    await expect(items).toHaveCount(11);
    for (const refused of ["ex.workspace-members-directory", "ex.docs-article-trail", "ex.usage-help-affordances"]) await expect(page.getByTestId(`bw-example-${refused}`)).toHaveCount(0);
    await expect(page.getByTestId("bw-example-ex.notification-preferences")).toContainText("Example");

    // An example opens on the stage, drawn and inert, and the Inspector says what it is.
    await page.getByTestId("bw-example-ex.notification-preferences").click();
    await expect(page.getByTestId("bw-artboard").locator("[data-project-canvas]")).toBeVisible();
    await expect(page.getByTestId("bw-artboard").locator("[data-project-canvas]")).toHaveJSProperty("inert", true);
    await expect(inspector(page)).toContainText("Example");
    await expect(inspector(page)).toContainText("from shadcn/ui");
  });

  test("14: a screen's Inspector says it is a screen, names every step that uses it, and its Reuse section makes a composition from it (A3)", async ({ page }) => {
    await fixtureProject(page, "Screen");
    await expect(page.getByTestId("bw-empty")).toHaveCount(0);
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    await expect(page.getByTestId("bw-screen-ex.kept-notify")).toHaveAttribute("aria-current", "true");
    await expect(inspector(page).getByRole("heading", { level: 2 })).toHaveText("Screen");
    await expect(page.getByTestId("bw-screen-name")).toHaveText("Notification settings");
    const used = page.getByTestId("bw-used-in");
    await expect(used.getByRole("listitem")).toHaveCount(3);
    await expect(used).toContainText("Step 2 of “Bring a new customer on board”");
    // In Edit the artboard is readable and not operable.
    await expect(page.getByTestId("bw-artboard").locator("[data-project-canvas]")).toHaveJSProperty("inert", true);
    // V4.1's bridge became V6b's Reuse (criterion 7); since A3 it makes a composition from the screen itself, and says
    // the screen stays as it is (composer-a3-conversion.spec.ts).
    await expect(page.getByTestId("bw-reuse")).toContainText("Making one from this screen gives a separate draft; the screen stays as it is.");
    await expect(page.getByTestId("bw-make-composition")).toHaveText("Make a composition from this screen…");
    await expect(page.getByTestId("bw-start-composition")).toHaveCount(0);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    // A use goes to that step.
    await used.getByRole("button", { name: /Step 2 of “Bring a new customer on board”/ }).click();
    await expect(page.getByTestId("bw-journey-flow.onboard")).toHaveAttribute("aria-current", "true");
    await expect(inspector(page)).toContainText("Step 2");
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    // This screen holds a radio group: the dialog says why no composition is made from it, and Build stays open.
    await page.getByTestId("bw-make-composition").click();
    await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "refused", { timeout: 30_000 });
    await expect(page.getByTestId("bw-convert-refused")).toContainText("wait until compositions can hold a choice between options");
    await page.getByTestId("bw-convert-cancel").click();
    await expect(page.getByTestId("nav-build")).toHaveAttribute("aria-current", "page");
  });

  test("D5: removing a screen asks once, in place, naming what uses it; its steps keep their words and are left waiting for another", async ({ page }) => {
    const id = await fixtureProject(page, "Remove");
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    await page.getByTestId("bw-remove-screen").click();
    await expect(page.getByTestId("bw-remove-question")).toHaveText(
      "Remove “Notification settings”? It is step 2 of “Bring a new customer on board”, step 2 of “Bring a teammate on board” and step 2 of “Bring a teammate on board”. Those steps keep their titles and sentences and will need another screen.",
    );
    // Keep changes nothing, and gives focus back.
    await page.getByTestId("bw-remove-keep").click();
    await expect(page.getByTestId("bw-remove-question")).toHaveCount(0);
    await expect(page.getByTestId("bw-remove-screen")).toBeFocused();
    expect((await storedScreens(page, id)).map((s) => s.id)).toContain("ex.kept-notify");

    await page.getByTestId("bw-remove-screen").click();
    await page.getByTestId("bw-remove-confirm").click();
    await expect(page.getByTestId("bw-screen-ex.kept-notify")).toHaveCount(0);
    expect((await storedScreens(page, id)).map((s) => s.id)).not.toContain("ex.kept-notify");
    // The journey is untouched: its step still names the screen, so it shows as removed, with its words.
    const onboard = (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!;
    expect(onboard.steps[1]).toEqual(FLOWS()[0]!.steps[1]);
  });

  test("D1: a step's Inspector says which step of which journey it is; its title shows only where it differs from its screen's name", async ({ page }) => {
    await fixtureProject(page, "Step");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(inspector(page)).toContainText("Step 1");
    await expect(inspector(page)).toContainText("in “Bring a new customer on board”");
    // Step 1's title is its screen's name: the field is empty, and says so.
    await expect(page.getByTestId("bw-step-title")).toHaveValue("");
    await expect(page.getByTestId("bw-step-title")).toHaveAttribute("placeholder", "Same as its screen");
    await expect(page.getByTestId("bw-step-screen")).toContainText("Invite a teammate");
  });
});

test.describe("V5-1: the stage draws what is chosen", () => {
  // Found while building V5-2's strip: the canvas drew the messages it was mounted with, so a second screen chosen in
  // the same place kept showing the first.
  test("choosing one screen after another draws each in turn", async ({ page }) => {
    await fixtureProject(page, "Each in turn");
    const board = page.getByTestId("bw-artboard");
    await page.getByTestId("bw-screen-ex.kept-invite").click();
    await expect(board.getByRole("textbox", { name: "Email addresses" })).toBeAttached({ timeout: 20_000 });
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    await expect(page.getByTestId("bw-screen-line")).toContainText("Notification settings");
    await expect(board.getByRole("switch").first()).toBeAttached();
    await expect(board.getByRole("textbox", { name: "Email addresses" })).toHaveCount(0);
  });
});

test.describe("V5-1: journey names and results not kept", () => {
  test("16: duplicates are told apart by where they start and never renamed; a rename to a used name is refused in place", async ({ page }) => {
    const id = await fixtureProject(page, "Names");
    await expect(page.getByTestId("bw-journey-flow.teammate-1")).toContainText("2 steps · starts at Invite a teammate");
    await expect(page.getByTestId("bw-journey-flow.teammate-2")).toContainText("2 steps · starts at Expense report");
    await expect(page.getByTestId("bw-journey-flow.onboard")).toContainText("3 steps");
    await expect(page.getByTestId("bw-journey-flow.onboard")).not.toContainText("starts at");

    await page.getByTestId("bw-journey-flow.states").click();
    const name = page.getByTestId("bw-journey-name");
    await name.fill("Bring a new customer on board");
    await name.press("Enter");
    await expect(page.getByTestId("bw-journey-name-error")).toHaveText("Another journey has this name.");
    await expect(name).toHaveAttribute("aria-invalid", "true");
    expect((await storedFlows(page, id)).map((f) => f.name)).toEqual(FLOWS().map((f) => f.name));
    await name.fill("Every state, walked");
    await name.press("Enter");
    await expect(page.getByTestId("bw-journey-name-error")).toHaveCount(0);
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.states")?.name).toBe("Every state, walked");
    // The duplicates were not renamed.
    expect((await storedFlows(page, id)).filter((f) => f.name === "Bring a teammate on board")).toHaveLength(2);
  });

  test("16: a second journey from the same starting point is given the next free name", async ({ page }) => {
    // V6b: with no model, accepting an outline makes the journey at once (each step given a close example or left
    // waiting), so there is nothing to wait for; the second comes from New…'s list of outlines.
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Twice");
    await page.getByTestId("bw-home").locator('[data-testid^="bw-home-journey-"]').first().click();
    const name = await page.getByTestId("flow-plan-name").inputValue();
    await page.getByTestId("flow-plan-accept").click();
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
    await openNew(page, "journey");
    await page.getByTestId("build-new-dialog").locator('[data-testid^="journey-"]').first().click();
    await page.getByTestId("flow-plan-accept").click();
    await expect.poll(async () => (await storedFlows(page, id)).map((f) => f.name)).toEqual([name, `${name} 2`]);
  });

  test("16: a draft is listed under Drafts, selected and focused; Keep keeps it, Discard takes one off the list, and leaving with one asks once", async ({ page }) => {
    // V6b: the list's group is "Drafts · not kept"; Keep and Discard are on the bar under the selected draft's artboard,
    // not in the list (criteria 1 and 2).
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    await newProject(page, "Unkept");
    const build = (n: number) => askForScreen(page, "a sign-in form with email and password", { intent: "structured-input", turn: n });
    await build(1);
    const group = page.getByTestId("bw-unkept");
    await expect(group.getByRole("heading")).toHaveText("Drafts · not kept");
    await expect(page.getByTestId("bw-unkept-1")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("build-turn-1")).toBeFocused();
    await expect(page.getByTestId("build-turn-1")).toBeInViewport();

    await build(2);
    await expect(page.getByTestId("bw-unkept-2")).toHaveAttribute("aria-current", "true");
    await page.getByTestId("bw-draft-discard").click();
    await page.getByTestId("bw-draft-discard-confirm").click();
    await expect(page.getByTestId("bw-unkept-2")).toHaveCount(0);
    await expect(page.getByTestId("build-turn-2")).toHaveCount(0);

    // Leaving asks once, in place; staying keeps everything.
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("leave-unkept")).toHaveText(/1 draft isn’t kept\. Keep it, or leave without it\./);
    await page.getByTestId("leave-stay").click();
    await expect(page.getByTestId("leave-unkept")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept-1")).toBeVisible();

    // Keep takes it out of Drafts and lists it with the screens.
    await page.getByTestId("bw-unkept-1").click();
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("bw-unkept-1")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept")).toHaveCount(0);
    await expect(list(page).locator('[data-testid^="bw-screen-ex.chat-"]')).toHaveCount(1);
    // Nothing is at risk now: leaving does not ask.
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("leave-unkept")).toHaveCount(0);
    await expect(page.getByTestId("projects-home")).toBeVisible();
  });

  test("16: with a draft not kept, the browser's own leave warning is asked for; once nothing is at risk, it is not", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    await newProject(page, "Warning");
    const asks = () => page.evaluate(() => {
      const e = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    });
    expect(await asks()).toBe(false);
    await askForScreen(page, "a sign-in form with email and password", { intent: "structured-input" });
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    expect(await asks()).toBe(true);
    await page.getByTestId("bw-draft-discard").click();
    await page.getByTestId("bw-draft-discard-confirm").click();
    expect(await asks()).toBe(false);
  });
});

/* ----------------------------------------------- V5-2: the strip ----------------------------------------------- */

const strip = (page: Page) => page.getByTestId("bw-strip");
const line = (page: Page) => page.getByTestId("bw-step-line");

test.describe("V5-2: the strip", () => {
  test("1: each step is a card in order; a waiting, a removed and a refused step are drawn differently, with their words", async ({ page }) => {
    await fixtureProject(page, "Cards");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(strip(page)).toHaveAttribute("role", "listbox");
    const cards = strip(page).getByRole("option");
    await expect(cards).toHaveCount(3);
    // A step with a screen: its number, its name and the screen's live picture.
    await expect(cards.nth(0)).toContainText("1");
    await expect(cards.nth(0)).toContainText("Invite a teammate");
    await expect(cards.nth(0).locator('.bw-thumb[data-mounted="true"]')).toBeAttached({ timeout: 20_000 });
    // A titled step shows its own title; the waiting one is drawn as its sentence.
    await expect(cards.nth(1)).toContainText("Choose how to hear from us");
    await expect(cards.nth(2)).toHaveAttribute("data-state", "waiting");
    await expect(cards.nth(2)).toContainText("Show them the project they were invited to.");

    await page.getByTestId("bw-journey-flow.states").click();
    const states = strip(page).getByRole("option");
    await expect(states).toHaveCount(3);
    await expect(states.nth(0)).toHaveAttribute("data-state", "waiting");
    await expect(states.nth(0)).toContainText("Pick a plan.");
    await expect(states.nth(1)).toHaveAttribute("data-state", "removed");
    await expect(states.nth(1)).toContainText("Screen removed");
    await expect(states.nth(2)).toHaveAttribute("data-state", "refused");
    await expect(states.nth(2)).toContainText("Doesn’t pass the rules");
    // Pictures are only drawn for screens that pass.
    await expect(states.locator('.bw-thumb[data-mounted="true"]')).toHaveCount(0);
  });

  test("2: the strip is one tab stop; arrows, Home and End move the selection and the line, artboard and Inspector follow; Enter goes to the step", async ({ page }) => {
    await fixtureProject(page, "Keys");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(line(page)).toContainText("Step 1 of 3");
    await strip(page).focus();
    await expect(strip(page)).toBeFocused();
    await expect(strip(page)).toHaveAttribute("aria-activedescendant", /.+/);

    await page.keyboard.press("ArrowRight");
    await expect(line(page)).toContainText("Step 2 of 3");
    await expect(line(page)).toContainText("Choose how to hear from us");
    await expect(strip(page).getByRole("option", { selected: true })).toContainText("Choose how to hear from us");
    await expect(page.getByTestId("bw-artboard").getByRole("switch").first()).toBeVisible();
    await expect(inspector(page)).toContainText("Step 2");
    await expect(strip(page)).toBeFocused();

    await page.keyboard.press("End");
    await expect(line(page)).toContainText("Step 3 of 3");
    await expect(page.getByTestId("bw-stage-waiting")).toBeVisible();
    await expect(inspector(page)).toContainText("Step 3");
    await page.keyboard.press("Home");
    await expect(line(page)).toContainText("Step 1 of 3");
    await page.keyboard.press("ArrowLeft");
    await expect(line(page)).toContainText("Step 1 of 3");

    // One stop: the next Tab is Add a step, and Shift+Tab comes back to the strip.
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("bw-add-step")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(strip(page)).toBeFocused();

    // Enter takes focus to the step on the stage.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(line(page)).toBeFocused();
    await expect(line(page)).toContainText("Step 2 of 3");
  });

  test("a step is added at the end, moved earlier and later, and removed after one question; the store follows", async ({ page }) => {
    const id = await fixtureProject(page, "Order");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await page.getByTestId("bw-add-step").click();
    await expect(strip(page).getByRole("option")).toHaveCount(4);
    await expect(line(page)).toContainText("Step 4 of 4");
    await expect(page.getByTestId("bw-stage-waiting")).toBeVisible();
    await expect(page.getByTestId("bw-step-sentence")).toBeFocused();
    let onboard = (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!;
    expect(onboard.steps).toHaveLength(4);
    expect(onboard.steps[3]!.surfaceId).toBe("");

    // Move step 2 later, then earlier: the selection goes with it.
    await strip(page).focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.getByTestId("bw-step-later").click();
    await expect(line(page)).toContainText("Step 3 of 4");
    await expect(line(page)).toContainText("Choose how to hear from us");
    onboard = (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!;
    expect(onboard.steps.map((s) => s.id).slice(0, 3)).toEqual(["invite", "project", "notify"]);
    await page.getByTestId("bw-step-earlier").click();
    await expect(line(page)).toContainText("Step 2 of 4");
    onboard = (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!;
    expect(onboard.steps.map((s) => s.id).slice(0, 3)).toEqual(["invite", "notify", "project"]);
    await expect(page.getByTestId("bw-step-earlier")).toBeEnabled();
    await strip(page).focus();
    await page.keyboard.press("Home");
    await expect(page.getByTestId("bw-step-earlier")).toBeDisabled();

    // Remove asks once, in place; Keep it changes nothing; Remove takes the step and selects its neighbour.
    await page.getByTestId("bw-step-remove").click();
    await expect(page.getByTestId("bw-step-remove-confirm")).toBeVisible();
    await page.getByTestId("bw-step-remove-cancel").click();
    expect((await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!.steps).toHaveLength(4);
    await page.getByTestId("bw-step-remove").click();
    await page.getByTestId("bw-step-remove-confirm").click();
    await expect(strip(page).getByRole("option")).toHaveCount(3);
    await expect(line(page)).toContainText("Step 1 of 3");
    await expect(strip(page)).toBeFocused();
    onboard = (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!;
    expect(onboard.steps.map((s) => s.id).slice(0, 2)).toEqual(["notify", "project"]);
  });
});

/* ------------------------------------------- V5-3: what moves a step on ------------------------------------------- */

const movesOn = (page: Page) => page.getByTestId("bw-moves-on");
const card = (page: Page, i: number) => strip(page).getByRole("option").nth(i);
const stepIn = async (page: Page, id: string, flowId: string, stepId: string) => (await storedFlows(page, id)).find((f) => f.id === flowId)!.steps.find((s) => s.id === stepId)!;

/** The fixture, plus shadcn/ui's delete confirmation (an AlertDialog) and its ticket queue (nothing to press). */
async function movesProject(page: Page, name: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const id = await newProject(page, name);
  const moves: SeedFlow = {
    id: "flow.moves",
    name: "What moves on",
    steps: [
      { id: "delete", title: "Delete a project", surfaceId: "ex.kept-delete" },
      { id: "queue", title: "Support tickets", surfaceId: "ex.kept-queue", advanceOn: ["continue"] },
      { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense", advanceOn: ["submit_for_approval"] },
    ],
  };
  const ends: SeedFlow = {
    id: "flow.ends",
    name: "Ends early",
    steps: [
      { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"], terminal: true, on: [{ event: "send_invitations", to: "notify" }] },
      { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
    ],
  };
  await seed(page, id, {
    screens: [...SCREENS(), screen("ex.delete-project-confirmation", "ex.kept-delete", "Delete a project"), screen("ex.support-ticket-queue", "ex.kept-queue", "Support tickets")],
    flows: [...FLOWS(), moves, ends],
  });
  return id;
}

test.describe("V5-3: what moves a step on", () => {
  test("3: one row per action, in the quoted words of its controls; ticking adds the name once and says where it goes; the cards follow", async ({ page }) => {
    const id = await fixtureProject(page, "Rows");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(line(page)).toContainText("Step 1 of 3");
    const field = movesOn(page);
    await expect(field).toHaveAccessibleName("Moves on when someone presses");
    await expect(field.getByRole("checkbox")).toHaveCount(1);
    const send = field.getByRole("checkbox", { name: /“Send invitations”/ });
    await expect(send).not.toBeChecked();
    await expect(card(page, 0)).toContainText("Next moves on");

    await send.check();
    await expect(send).toBeChecked();
    await expect(send).toBeFocused();
    await expect(send).toHaveAccessibleName("“Send invitations” · goes to step 2");
    expect((await stepIn(page, id, "flow.onboard", "invite")).advanceOn).toEqual(["send_invitations"]);
    await expect(card(page, 0)).toContainText("Moves on: “Send invitations”");
    await expect(card(page, 0)).toHaveAccessibleName(/Moves on: “Send invitations”/);

    // The action's name is only under Technical details.
    await expect(field).not.toContainText("send_invitations");
    const technical = inspector(page).getByTestId("bw-technical");
    await technical.locator("summary").click();
    await expect(technical).toContainText("send_invitations");

    // Unticking removes it whole.
    await send.uncheck();
    expect((await stepIn(page, id, "flow.onboard", "invite")).advanceOn ?? []).toEqual([]);
    await expect(card(page, 0)).toContainText("Next moves on");

    // Two controls, two rows.
    await page.getByTestId("bw-journey-flow.teammate-2").click();
    await expect(movesOn(page).getByRole("checkbox")).toHaveCount(2);
    await expect(movesOn(page).getByRole("checkbox", { name: /“Save draft”/ })).toBeVisible();
    await expect(movesOn(page).getByRole("checkbox", { name: /“Submit for approval”/ })).toBeVisible();
  });

  test("3: a dialog's confirmation is a row, its trigger and cancel can't move on; nothing to press says only Next; a stale name stays until Remove", async ({ page }) => {
    const id = await movesProject(page, "Dialogs");
    await page.getByTestId("bw-journey-flow.moves").click();
    await expect(line(page)).toContainText("Step 1 of 3");
    const field = movesOn(page);
    await expect(field.getByRole("checkbox")).toHaveCount(2);
    await expect(field.getByRole("checkbox", { name: "“Cancel”" })).toBeVisible();
    await expect(field.getByRole("checkbox", { name: "“Delete project and all data”" })).toBeVisible();
    await expect(field).toContainText("“Delete project” and “Keep project” open and close a dialog on this screen, so they can’t move on.");
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-inspector"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    // Nothing to press, and a name the screen no longer sends: shown, ignored by the card, kept through a reload.
    await strip(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(line(page)).toContainText("Step 2 of 3");
    await expect(field.getByRole("checkbox")).toHaveCount(0);
    await expect(field).toContainText("Nothing on this screen sends anything, so only Next moves on.");
    const stale = field.getByTestId("bw-moves-on-stale");
    await expect(stale).toContainText("“Continue” is no longer on this screen.");
    await expect(card(page, 1)).toContainText("Next moves on");
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    expect((await stepIn(page, id, "flow.moves", "queue")).advanceOn).toEqual(["continue"]);
    // V6e (O5): the reload brings the journey back on the step that was selected, step 2.
    await expect(line(page)).toContainText("Step 2 of 3");
    await expect(stale).toContainText("“Continue” is no longer on this screen.");
    await stale.getByRole("button", { name: "Remove “Continue”" }).click();
    await expect(stale).toHaveCount(0);
    expect((await stepIn(page, id, "flow.moves", "queue")).advanceOn ?? []).toEqual([]);
    await expect(field.getByRole("heading", { name: "Moves on when someone presses" })).toBeFocused();

    // On the last step, a ticked row ends the journey.
    await strip(page).focus();
    await page.keyboard.press("End");
    await expect(line(page)).toContainText("Step 3 of 3");
    await expect(field.getByRole("checkbox", { name: /“Submit for approval”/ })).toBeChecked();
    await expect(field.getByRole("checkbox", { name: /“Submit for approval”/ })).toHaveAccessibleName("“Submit for approval” · ends the journey");
    await expect(field.getByRole("checkbox", { name: /“Save draft”/ })).not.toBeChecked();
    await expect(card(page, 2)).toContainText("Moves on: “Submit for approval”");
  });

  test("3: no control writes terminal; a step that has it keeps it, and its branching note, through edits, saves and a move", async ({ page }) => {
    const id = await movesProject(page, "The end");
    await page.getByTestId("bw-journey-flow.ends").click();
    await expect(line(page)).toContainText("Step 1 of 2");
    const field = movesOn(page);
    const send = field.getByRole("checkbox", { name: /“Send invitations”/ });
    await expect(send).toBeChecked();
    // Honest about what it does: this step ends the walkthrough when it moves on, set elsewhere.
    await expect(send).toHaveAccessibleName("“Send invitations” · ends the journey");
    // The Inspector's only checkboxes are the field's rows; no switch, radio or button marks an end or a last step.
    await expect(field.getByRole("checkbox")).toHaveCount(1);
    await expect(inspector(page).getByRole("checkbox")).toHaveCount(1);
    await expect(inspector(page).getByRole("switch")).toHaveCount(0);
    await expect(inspector(page).getByRole("radio")).toHaveCount(0);
    await expect(inspector(page).getByRole("button", { name: /\bend|last/i })).toHaveCount(0);
    const technical = inspector(page).getByTestId("bw-technical");
    await technical.locator("summary").click();
    await expect(page.getByTestId("bw-terminal")).toHaveText("Ends the walkthrough when it moves on (set elsewhere)");

    await page.getByTestId("bw-step-sentence").fill("Send the invitations.");
    await page.getByTestId("bw-step-title").focus();
    await send.uncheck();
    await send.check();
    let step = await stepIn(page, id, "flow.ends", "invite");
    expect(step).toMatchObject({ description: "Send the invitations.", advanceOn: ["send_invitations"], terminal: true, on: [{ event: "send_invitations", to: "notify" }] });

    await page.getByTestId("bw-step-later").click();
    await expect(line(page)).toContainText("Step 2 of 2");
    const ends = (await storedFlows(page, id)).find((f) => f.id === "flow.ends")!;
    expect(ends.steps.map((s) => s.id)).toEqual(["notify", "invite"]);
    step = ends.steps[1]!;
    expect(step).toMatchObject({ terminal: true, on: [{ event: "send_invitations", to: "notify" }] });
  });
});

/* ------------------------------------------------ V5-4: Walk through ------------------------------------------------ */

const walkLabel = (page: Page) => page.getByTestId("bw-walk-label");
const walkHeading = (page: Page) => page.getByTestId("bw-walk-heading");
const walkBoard = (page: Page) => page.getByTestId("bw-walk").getByTestId("bw-artboard");

/** The journey walked by default: a step that moves on when Submit for approval is pressed (and not when Save draft
 * is), one that only Next moves on, and one that waits for its screen. */
const WALK: SeedFlow = {
  id: "flow.walk",
  name: "Bring a teammate in",
  steps: [
    { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense", advanceOn: ["submit_for_approval"] },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify", description: "A settings panel for notification preferences." },
    { id: "project", title: "The project", surfaceId: "", description: "Show them the project they were invited to." },
  ],
};

/** The fixture's screens and a journey to walk (WALK unless given), opened on its first step in Edit. */
async function walkProject(page: Page, name: string, size = { width: 1440, height: 900 }, walk: SeedFlow = WALK, screens = SCREENS()) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name);
  await seed(page, id, { screens, flows: [walk] });
  if (size.width >= 900 && (await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
  if (size.width < 900) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${walk.id}`).click();
  await expect(line(page)).toContainText(`Step 1 of ${walk.steps.length}`);
  return id;
}

test.describe("V5-4: Walk through", () => {
  test("4: one way in; a ticked control moves on, another says Preview only once; the end; Start over; focus on each heading and back on the switch", async ({ page }) => {
    await walkProject(page, "Walk");
    const mode = page.getByTestId("bw-mode");
    await expect(mode).toHaveAccessibleName("Mode");
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    // One way in: no other button starts or leaves a walkthrough.
    await expect(page.getByRole("button", { name: /walk from|exit walk|start walk/i })).toHaveCount(0);

    await page.getByTestId("bw-mode-walk").click();
    await expect(page.getByTestId("bw-mode-walk")).toHaveAttribute("aria-pressed", "true");
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 1");
    await expect(walkHeading(page)).toContainText("Expense report");
    // Design and experience look different: no Inspector, no strip, no focus stops, the list closed.
    await expect(inspector(page)).toBeHidden();
    await expect(page.getByTestId("bw-strip")).toHaveCount(0);
    await expect(page.getByTestId("bw-stops")).toHaveCount(0);
    await expect(list(page)).toBeHidden();
    const bar = page.getByTestId("bw-walkbar");
    await expect(bar.getByText("Step 1 of 3")).toBeVisible();
    await expect(bar.getByRole("button", { name: "Previous" })).toHaveAttribute("aria-disabled", "true");

    // The artboard is operable. A control that does not move on says so, once, where it was pressed.
    await walkBoard(page).getByRole("button", { name: "Save draft" }).click();
    await walkBoard(page).getByRole("button", { name: "Save draft" }).click();
    const note = page.getByTestId("bw-walk-note");
    await expect(note).toHaveCount(1);
    await expect(note).toContainText("Preview only, not run.");
    await expect(note).toContainText("“Save draft”");
    await expect(walkHeading(page)).toContainText("Step 1");
    // The control that moves this step on shows the next step, announced.
    await walkBoard(page).getByRole("button", { name: "Submit for approval" }).click();
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");
    await expect(page.getByTestId("bw-walk-announce")).toHaveText("Step 2 of 3, Notification settings");
    await expect(note).toHaveCount(0);

    // Next, to a step waiting for its screen: walked as its sentence.
    await bar.getByRole("button", { name: "Next" }).click();
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 3");
    await expect(note).toHaveCount(0);
    await expect(page.getByTestId("bw-walk")).toContainText("Show them the project they were invited to.");
    await expect(page.getByTestId("bw-walk")).toContainText("Waiting for its screen");

    // The end. V6b (R7): the last step's Next says what it does.
    await expect(bar.getByRole("button", { name: "Next" })).toHaveCount(0);
    await bar.getByRole("button", { name: "Finish the journey" }).click();
    const end = page.getByTestId("bw-walk-end");
    await expect(end.getByRole("heading", { name: "End of the journey" })).toBeFocused();
    await expect(end).toContainText("You walked all 3 steps. Nothing was sent, and nothing was kept between steps.");
    await expect(end.getByRole("listitem")).toHaveText(["Expense report", "Notification settings", "The project"]);
    await expect(bar).toHaveCount(0);

    // Start over is inside it.
    await end.getByRole("button", { name: "Start over" }).click();
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 1");
    await expect(page.getByTestId("bw-walk-announce")).toHaveText("Step 1 of 3, Expense report");

    // Back to editing the last step: Edit, on that step, focus on the switch, the list as it was.
    await bar.getByRole("button", { name: "Next" }).click();
    await bar.getByRole("button", { name: "Next" }).click();
    await bar.getByRole("button", { name: "Finish the journey" }).click();
    await end.getByRole("button", { name: "Back to editing step 3" }).click();
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await expect(line(page)).toContainText("Step 3 of 3");
    await expect(inspector(page)).toBeVisible();
    await expect(list(page)).toBeVisible();
    await expect(page.getByTestId("bw-stops")).toBeVisible();
  });

  test("4: Escape: a control in the artboard keeps it, an open sheet takes it next, then Edit on the same step; never out of the journey", async ({ page }) => {
    await walkProject(page, "Escape");
    await page.getByTestId("bw-mode-walk").click();
    await page.getByTestId("bw-walkbar").getByRole("button", { name: "Next" }).click();
    await expect(walkHeading(page)).toContainText("Step 2");
    // An open menu, select or dialog inside the artboard handles Escape itself, and says so (defaultPrevented).
    const restore = walkBoard(page).getByRole("button", { name: "Restore defaults" });
    await restore.evaluate((el) => el.addEventListener("keydown", (e) => e.key === "Escape" && e.preventDefault(), { once: true }));
    await restore.focus();
    await page.keyboard.press("Escape");
    await expect(walkLabel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await expect(line(page)).toContainText("Step 2 of 3");
    // Escape in Edit stays on the journey.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-journey")).toBeVisible();
    await expect(line(page)).toContainText("Step 2 of 3");

    // On a phone, an open sheet takes Escape before the walkthrough does.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    await page.getByTestId("bw-toggle-list").click();
    await expect(list(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list(page)).toBeHidden();
    await expect(walkLabel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    await expect(line(page)).toContainText("Step 2 of 3");
  });

  test("5: one label in Walk through, the full sentence on first entry only, and no honesty note in Edit", async ({ page }) => {
    await walkProject(page, "Honest");
    const frame = page.getByTestId("build-frame");
    await expect(frame).not.toContainText(/nothing is sent/i);
    await expect(walkLabel(page)).toHaveCount(0);

    await page.getByTestId("bw-mode-walk").click();
    await expect(walkLabel(page)).toHaveText("Walkthrough · nothing is sent");
    const intro = page.getByTestId("bw-walk-intro");
    await expect(intro).toBeVisible();
    await expect(intro).toContainText("Nothing is sent, and nothing is kept between steps.");
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    await page.getByTestId("bw-mode-edit").click();
    await expect(walkLabel(page)).toHaveCount(0);
    await expect(frame).not.toContainText(/nothing is sent/i);
    await expect(inspector(page)).not.toContainText(/walkthrough/i);

    // The second time in, the label alone.
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkLabel(page)).toBeVisible();
    await expect(intro).toHaveCount(0);

    // On a phone the label is short.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(walkLabel(page)).toHaveText("Nothing is sent");
    expect(await noSideways(page)).toBe(true);
  });
});

/** What a person sees: the element's rendered text, without what a closed disclosure holds. */
const shownText = (where: Locator) => where.innerText();

test.describe("V5: progressive disclosure (section 11)", () => {
  test("6: a draft's ids, timing and passed checks are under Technical details; the list says nothing of checks that pass", async ({ page }) => {
    // V6b: a draft is on the stage as an artboard, with its Inspector beside it. The replay line is on the artboard
    // ("Example replay: not generated from your request"): V6b shows it, so an example is never taken for work made for
    // the request (the owner's V6b safeguard). The rest of what this test kept off the page still is.
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    await newProject(page, "Disclosure");
    await askForScreen(page, "a sign-in form with email and password", { intent: "structured-input" });
    const turn = page.getByTestId("build-turn-1");
    await expect(turn.locator('[data-project-canvas="build"]')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("build-accept-1")).toBeVisible();

    // On the artboard: the request, that it is a replay, the outcome, the picture and Keep. Not an id, the timing or a ✓.
    const shown = await shownText(turn);
    expect(shown).toContain("Example replay: not generated from your request.");
    expect(shown).not.toMatch(/\bex\.[\w.-]+/);
    expect(shown).not.toMatch(/\d+\.\d s\b|model calls?/);
    expect(shown).not.toMatch(/✓|Structurally valid|Uses only approved components|Follows your design-system rules|Renders in your design system/);

    // The Inspector's Technical details holds each of them, closed until opened.
    const inspector = page.getByTestId("bw-inspector");
    for (const id of ["build-replay-1", "build-receipt-1", "build-example-id-1", "build-block-note-1"]) await expect(page.getByTestId(id)).toBeHidden();
    const technical = inspector.locator("details.bw-technical");
    await expect(technical).toHaveCount(1);
    await expect(technical.locator(":scope > summary")).toHaveText("Technical details");
    await technical.locator(":scope > summary").click();
    for (const id of ["build-replay-1", "build-receipt-1", "build-example-id-1", "build-block-note-1"]) await expect(technical.getByTestId(id)).toBeVisible();
    await expect(technical).toContainText("Follows your design-system rules");
    await expect(technical).toContainText("Demo replay");

    // The list names the draft, by the name proposed from the request (V6.0 criterion 6); a check is mentioned only when
    // one stopped it.
    await expect(page.getByTestId("bw-unkept-1")).toContainText("Sign-in form with email and password");
    await expect(page.getByTestId("bw-unkept-1")).not.toContainText(/\bpass(ed|es)?\b|\bchecks?\b/i);
    expect(await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="build-turn-1"]').analyze().then((r) => r.violations)).toEqual([]);

    // Kept: the notice that reports it names the screen, not its id (a confirmation, so a toast: V6a, criterion 17).
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("build-turn-1")).toHaveCount(0);
    await expect(page.getByTestId("toast")).toContainText("Kept “");
    expect(await shownText(page.getByTestId("toast"))).not.toMatch(/\bex\.[\w.-]+|structured-input/);
  });

  test("6: a replay of a screen the project has says so without its id", async ({ page }) => {
    // V6b: with no model and no blocks, a request opens the closest example instead of replaying it (criterion 8), so
    // the replay that is already one of the project's screens is reached with the blocks beta, as a draft.
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    await newProject(page, "Replay");
    await askForScreen(page, "the detail view for a single customer order");
    const turn = page.getByTestId("build-turn-1");
    await expect(page.getByTestId("bw-unkept-1")).toContainText("Already one of this project’s screens");
    await expect(turn).toContainText("This screen is already one of the project’s.");
    await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
    expect(await shownText(turn)).not.toMatch(/\bex\.[\w.-]+|Demo replay|\d+\.\d s\b/);
  });

  test("6: a journey's step count is shown once, in the list, at every focus stop", async ({ page }) => {
    await fixtureProject(page, "Count");
    await page.getByTestId("bw-journey-flow.onboard").click();
    for (const which of ["overview", "storyboard", "screen"]) {
      await page.getByTestId(`bw-stop-${which}`).click();
      await expect(page.getByTestId(`bw-stop-${which}`)).toHaveAttribute("aria-pressed", "true");
      // Outside the list (where another journey also has three steps), the count is not repeated.
      const outside = await page.evaluate(() => {
        const list = document.querySelector<HTMLElement>('[data-testid="bw-list"]')!;
        const count = (t: string) => (t.match(/\b\d+ steps?\b/g) ?? []).length;
        return count(document.body.innerText) - count(list.innerText);
      });
      expect(outside, which).toBe(0);
      await expect(page.getByTestId("bw-journey-flow.onboard")).toContainText("3 steps");
    }
  });

  test("6: Export catalog is in Design system and not in Build; it downloads the catalog", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Export");
    // Build, and its two older pages (the V5 review, V1: Flows has no link from Build any more).
    for (const view of ["nav-create", "nav-surfaces", "nav-preview"] as const) {
      await goToView(page, view);
      await expect(page.getByTestId("export-catalog"), view).toHaveCount(0);
    }
    for (const view of ["nav-inventory", "nav-governance", "nav-validate"] as const) {
      await goToView(page, view);
      await expect(page.getByTestId("export-catalog"), view).toBeVisible();
    }
    await expect(page.getByTestId("export-catalog")).toHaveText("Export catalog");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-catalog").click()]);
    const fs = await import("node:fs/promises");
    const bundle = JSON.parse(await fs.readFile((await download.path())!, "utf8")) as Record<string, unknown>;
    expect(Object.keys(bundle)).toEqual(expect.arrayContaining(["a2uiCatalog", "surfaces", "exportedAt"]));
    expect((bundle.surfaces as unknown[]).length).toBeGreaterThan(0);
  });
});

test.describe("V5: carried findings (section 11)", () => {
  test("16: the model list answering late leaves the request box where it is, with focus and selection", async ({ page }) => {
    // V6b: the request box is in New…. What this guards is unchanged: the list of models arriving while the designer types
    // does not replace the box, move focus or lose the selection. (The sections no longer reorder around it: New… says
    // what a request does without a model in one line, under the box.)
    await page.setViewportSize({ width: 1440, height: 900 });
    // The model list is held until the request has been typed into.
    let answer!: () => void;
    const held = new Promise<void>((resolve) => (answer = resolve));
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
    await page.route("**/api/models", async (route) => {
      await held;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) });
    });
    await page.addInitScript(() => {
      if (!localStorage.getItem("composer.experimental.workspace.onboarding"))
        localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }));
    });
    await page.goto("/");
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await newProject(page, "Late");
    await openNew(page, "screen");
    const prompt = page.getByTestId("build-prompt");
    await expect(prompt).toBeFocused();
    await page.keyboard.type("a list of overdue invoices");
    await prompt.evaluate((el: HTMLTextAreaElement) => {
      el.setSelectionRange(10, 18);
      (el as unknown as { mark: string }).mark = "the same box";
    });

    answer();
    // No model: New… says a request opens the closest example, and the box is the one being typed in.
    await expect(page.getByTestId("availability-build")).toContainText("closest example", { timeout: 10_000 });
    const after = await page.evaluate(() => {
      const box = document.querySelector<HTMLTextAreaElement>('[data-testid="build-prompt"]')!;
      return {
        same: (box as unknown as { mark?: string }).mark === "the same box",
        focused: document.activeElement === box,
        selection: [box.selectionStart, box.selectionEnd],
        value: box.value,
      };
    });
    expect(after).toEqual({ same: true, focused: true, selection: [10, 18], value: "a list of overdue invoices" });
  });

  test("16: From a block, in a project with none, says when blocks are offered, without naming a model", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Blocks");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("new-composition-open").click();
    await page.getByRole("tab", { name: "From a block" }).click();
    const empty = page.getByTestId("from-block-empty");
    await expect(empty).toContainText("interface blocks beta");
    await expect(empty).toContainText("packaged design system");
    await expect(empty).not.toContainText(/model/i);
  });
});

/* -------------------------------------------- the V5 review, V2 and V3 -------------------------------------------- */

test.describe("The V5 review, condition V2: New… puts focus in its request box, in view", () => {
  for (const c of [
    { what: "no model", models: ["scripted"], size: { width: 1440, height: 900 } },
    { what: "no model, on a phone", models: ["scripted"], size: { width: 390, height: 844 } },
    { what: "a model", models: ["scripted", "hosted-ai"], size: { width: 1440, height: 900 } },
  ]) {
    test(`V2: with ${c.what}, from a journey on the stage, New…'s journey and screen each focus their box, in view`, async ({ page }) => {
      // V6b: A journey, outlined and A screen are New…'s two kinds; the empty journey is New…'s "Start with no steps".
      await page.setViewportSize(c.size);
      await start(page, { models: c.models });
      await newProject(page, `New, ${c.what}`);
      // The stage shows a journey first, so New… has to bring the request back.
      await openNew(page, "journey");
      await page.getByTestId("bw-new-empty").click();
      await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");

      await openNew(page, "journey");
      const goal = page.getByTestId("build-flow-goal");
      await expect(goal).toBeFocused();
      await expect(goal).toBeInViewport({ ratio: 1 });
      await page.keyboard.type("Compare the plans, then sign up");
      await expect(goal).toHaveValue("Compare the plans, then sign up");
      await page.getByTestId("build-new-cancel").click();

      await openNew(page, "screen");
      const prompt = page.getByTestId("build-prompt");
      await expect(prompt).toBeFocused();
      await expect(prompt).toBeInViewport({ ratio: 1 });
      expect(await noSideways(page)).toBe(true);
    });
  }
});

/** A project imported with no native registry: everything it shows is drawn as a wireframe. Returns its id. */
async function wireframeProject(page: Page, name: string) {
  const json = (file: string) => JSON.parse(readFileSync(new URL(`../packages/contracts/${file}`, import.meta.url), "utf8"));
  const file = { composerProjectExport: "0.1", exportedAt: "2026-12-08T00:00:00.000Z", name, description: "", previewRegistry: "wireframe", contract: json("shadcn-v3.dspack.json"), profile: json("shadcn-v3.profile.json") };
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "wireframe.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByTestId("build-frame")).toBeVisible();
  const id = await page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, name);
  if (!id) throw new Error(`no project named ${name}`);
  return id;
}

test.describe("The V5 review, condition V3: honest artboards", () => {
  test("V3: shadcn/ui's Tabs is drawn partly as a wireframe and says so, with its titles and no ids; the invitation is drawn natively", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Honest artboards");
    await page.getByTestId("bw-examples").locator("summary").click();
    const tabs = page.getByTestId("bw-example-ex.project-workspace-panels");
    await expect(tabs).toContainText("Partly a wireframe");
    await tabs.click();
    const board = page.getByTestId("bw-stage").getByTestId("bw-artboard");
    await expect(board).toHaveAttribute("data-drawn", "partly-wireframe");
    await expect(board.getByTestId("bw-artboard-wire")).toHaveText("Partly a wireframe: the dashed boxes stand for components shadcn/ui has no drawing for here.");
    const sketch = board.locator('[data-wireframe="Tabs"]').first();
    for (const title of ["Overview", "Activity", "Access"]) await expect(sketch).toContainText(title);
    for (const raw of ["card_5", "activity_col", "__panels"]) await expect(board).not.toContainText(raw);
    // A panel the renderer cannot draw at every A2UI version (0.9.1 does not resolve a reference inside a value) is not
    // drawn at either: no empty box stands for it, and the sketch is the same at 0.9.1 and 1.0.
    await expect(sketch.locator('[data-wire="block"]')).toHaveCount(0);
    // The section keys and the panel ids are not printed as values: only titles and the panels' own content.
    expect(await sketch.evaluate((el) => [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent?.trim()).filter(Boolean))).not.toContain("card");
    await expect(sketch).not.toContainText(/\boverview\b|\bactivity\b|\baccess\b/);

    await page.getByTestId("bw-example-ex.invite-teammates-dialog").click();
    await expect(board).toHaveAttribute("data-drawn", "native");
    await expect(board.getByTestId("bw-artboard-wire")).toHaveCount(0);
    await expect(board.locator("[data-wireframe]")).toHaveCount(0);
  });

  test("V3: with no native drawing, a sketched control never moves a step on; a name ticked earlier is kept with Remove; the sketch names no action; Next moves on", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await wireframeProject(page, "Sketches only");
    await seed(page, id, {
      screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")],
      flows: [
        {
          id: "flow.sketch",
          name: "Invite, sketched",
          steps: [
            { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"] },
            { id: "after", title: "After", surfaceId: "", description: "What they see next." },
          ],
        },
      ],
    });
    await expect(page.getByTestId("bw-screen-ex.kept-invite-wire")).toHaveText("Drawn as a wireframe");
    await page.getByTestId("bw-journey-flow.sketch").click();
    await expect(line(page)).toContainText("Step 1 of 2");
    const board = page.getByTestId("bw-stage").getByTestId("bw-artboard");
    await expect(board).toHaveAttribute("data-drawn", "wireframe");
    await expect(board.getByTestId("bw-artboard-wire")).toContainText("Drawn as a wireframe:");

    // Nothing on this screen can be pressed, so nothing is offered; the earlier tick is kept and said.
    const field = movesOn(page);
    await expect(field.getByRole("checkbox")).toHaveCount(0);
    await expect(field.getByTestId("bw-moves-on-wireframed")).toHaveText("“Send invitations” is drawn as a wireframe here, so it can’t be pressed: only Next moves on.");
    await expect(field.getByTestId("bw-moves-on-wireframed-ticked")).toContainText("“Send invitations” was chosen to move this step on, but it can’t be pressed here.");
    await expect(field.getByTestId("bw-moves-on-stale")).toHaveCount(0);
    await expect(field).not.toContainText("send_invitations");
    await expect(card(page, 0)).toContainText("Next moves on");
    expect((await stepIn(page, id, "flow.sketch", "invite")).advanceOn).toEqual(["send_invitations"]);

    // Walk through: the sketch's action is disabled and unnamed; Next moves on.
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    const sketch = walkBoard(page);
    await expect(sketch.locator('[data-wire="action"]').first()).toBeDisabled();
    await expect(sketch).toContainText("Send invitations");
    await expect(sketch).not.toContainText("send_invitations");
    await expect(sketch.getByRole("button", { name: "Send invitations", exact: true })).toHaveCount(0);
    await page.getByTestId("bw-walkbar").getByRole("button", { name: "Next" }).click();
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");

    // Back in Edit, Remove drops the name and returns focus to the field's heading.
    // Leaving Walk through gives focus back to the switch (criterion 4). Focus moved to the strip straight after stays
    // there: a deferred focus move yields to a newer one (V6 close, A1).
    await page.getByTestId("bw-mode-edit").click();
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await strip(page).focus();
    await expect(strip(page)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(line(page)).toContainText("Step 1 of 2");
    await field.getByTestId("bw-moves-on-wireframed-ticked").getByRole("button", { name: "Remove “Send invitations”" }).click();
    await expect(field.getByTestId("bw-moves-on-wireframed-ticked")).toHaveCount(0);
    await expect(field.getByRole("heading", { name: "Moves on when someone presses" })).toBeFocused();
    expect((await stepIn(page, id, "flow.sketch", "invite")).advanceOn ?? []).toEqual([]);
    await expect(field.getByTestId("bw-moves-on-wireframed")).toHaveText("“Send invitations” is drawn as a wireframe here, so it can’t be pressed: only Next moves on.");
  });
});


/* ------------------------- The V5 review's integration checks: #178's dialog in Walk through ------------------------- */

/** A journey through the invitation dialog, which #178 draws whole: its Send invitations moves the first step on. */
const INVITE: SeedFlow = {
  id: "flow.invite",
  name: "Invite and notify",
  steps: [
    { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"] },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
  ],
};
/**
 * Since S1 (the F2 review) a dialog's actions take a line each when the dialog cannot hold them side by side, so the
 * shipped invitation dialog fits its frame even at 300 px. A copy whose send action has a longer label (222 px) is still
 * wider than its frame there, by 26 px, while the button itself fits the frame: shadcn/ui's Button keeps its label on
 * one line.
 */
const LONG_SEND = "Send invitations to everyone";
const INVITE_WIDE: SeedFlow = {
  ...INVITE,
  id: "flow.invite-wide",
  steps: [{ ...INVITE.steps[0]!, surfaceId: "ex.kept-invite-wide", advanceOn: ["send_invitations_to_everyone"] }, INVITE.steps[1]!],
};
function wideInvite() {
  const s = screen("ex.invite-teammates-dialog", "ex.kept-invite-wide", "Invite a teammate") as any;
  const swap = (n: any): void => {
    if (n.component === "button" && n.text === "Send invitations") n.text = LONG_SEND;
    for (const c of n.children ?? []) swap(c);
  };
  swap(s.surface.root);
  return s;
}

const invitation = (page: Page, send = "Send invitations") => {
  const board = walkBoard(page);
  const dialog = board.getByRole("dialog", { name: "Invite people to Northwind" });
  return {
    board,
    frame: board.locator("[data-project-canvas]"),
    trigger: board.getByRole("button", { name: "Invite people", exact: true }),
    dialog,
    role: dialog.getByRole("combobox", { name: "Role" }),
    cancel: dialog.getByRole("button", { name: "Cancel", exact: true }),
    send: dialog.getByRole("button", { name: send, exact: true }),
  };
};

/** Whether a control is shown whole inside its frame's visible box, keeping F1's room for its focus ring. */
async function wholeIn(frame: Locator, control: Locator) {
  const handle = await control.elementHandle();
  return frame.evaluate((f, c) => {
    const box = f.getBoundingClientRect();
    const r = c!.getBoundingClientRect();
    const left = box.left + f.clientLeft;
    return r.left >= left + 4 - 0.5 && r.right <= left + f.clientWidth - 4 + 0.5;
  }, handle);
}

/**
 * The frame is F1's: it scrolls sideways, and is a named region a keyboard can reach, exactly while it overflows; given
 * `overflows`, it must also be in that state. F1 updates both from its observers once a change is laid out: the scroll
 * in the observer itself, the region when React next renders. The dialog opens and closes by its style, which only the
 * resize observer sees, so a read straight after a key press can come before either (exact-head CI on `f629379` once
 * read it there): the check waits for the frame to agree, and fails if it never does.
 */
async function frameAgrees(frame: Locator, overflows?: boolean) {
  const read = () =>
    frame.evaluate((f) => ({
      overflows: f.scrollWidth > f.clientWidth,
      scrolls: getComputedStyle(f).overflowX === "auto",
      region: f.getAttribute("role") === "region" && f.getAttribute("tabindex") === "0",
    }));
  const message = "the frame scrolls, and is a region, exactly while it overflows";
  if (overflows !== undefined) {
    await expect.poll(read, { message: `${message}; and it ${overflows ? "overflows" : "fits"}` }).toEqual({ overflows, scrolls: overflows, region: overflows });
    return overflows;
  }
  await expect
    .poll(async () => {
      const s = await read();
      return s.scrolls === s.overflows && s.region === s.overflows;
    }, { message })
    .toBe(true);
  return (await read()).overflows;
}

test.describe("The V5 review's integration checks: the invitation dialog (#178) in Walk through", () => {
  test("the Inspector and the walk agree: Send invitations moves the step on; the opener and Cancel can't", async ({ page }) => {
    await walkProject(page, "Dialog rows", undefined, INVITE);
    const field = movesOn(page);
    await expect(field.getByRole("checkbox")).toHaveCount(1);
    await expect(field.getByRole("checkbox", { name: /“Send invitations”/ })).toBeChecked();
    await expect(field).toContainText("“Cancel” and “Invite people” open and close a dialog on this screen, so they can’t move on.");
    await expect(card(page, 0)).toContainText("Moves on: “Send invitations”");
  });

  test("Escape inside the dialog closes it and stays in Walk through, focus on its opener; the next Escape returns to Edit", async ({ page }) => {
    await walkProject(page, "Dialog Escape", undefined, INVITE);
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    const d = invitation(page);
    await expect(d.dialog).toBeVisible();
    await expect(d.trigger).toHaveAttribute("aria-expanded", "true");

    await d.role.focus();
    await page.keyboard.press("Escape");
    await expect(d.dialog).toBeHidden();
    await expect(d.trigger).toBeFocused();
    await expect(d.trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("bw-mode-walk")).toHaveAttribute("aria-pressed", "true");
    await expect(walkHeading(page)).toContainText("Step 1");
    await expect(page.getByTestId("bw-walk-note")).toHaveCount(0);

    // On the opener of a closed dialog nothing in the artboard takes Escape: Edit, on the same step, focus on the switch.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await expect(line(page)).toContainText("Step 1 of 2");
  });

  test("Escape on the opener of the open dialog returns to Edit: the dialog takes the key only from inside its panel", async ({ page }) => {
    await walkProject(page, "Opener Escape", undefined, INVITE);
    await page.getByTestId("bw-mode-walk").click();
    const d = invitation(page);
    await expect(d.dialog).toBeVisible();
    // Shift+Tab from the dialog's first control reaches the opener, which says the dialog is open.
    await d.dialog.locator("textarea, button, [role=combobox]").first().focus();
    await page.keyboard.press("Shift+Tab");
    await expect(d.trigger).toBeFocused();
    await expect(d.trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-mode-edit")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await expect(line(page)).toContainText("Step 1 of 2");
  });

  test("by keyboard: Cancel closes the dialog and doesn't move on; the opener reopens it; Send invitations moves on, focus on the next step's heading, announced", async ({ page }) => {
    await walkProject(page, "Dialog keys", undefined, INVITE);
    await page.getByTestId("bw-mode-walk").click();
    const d = invitation(page);
    const note = page.getByTestId("bw-walk-note");
    await expect(d.dialog).toBeVisible();
    expect(await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="bw-walk"]').analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    await d.cancel.focus();
    await page.keyboard.press("Enter");
    await expect(d.dialog).toBeHidden();
    await expect(d.trigger).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 1");
    await expect(page.getByTestId("bw-walk-announce")).toHaveText("");
    await expect(note).toContainText("“Cancel” doesn’t move this journey on.");

    await page.keyboard.press("Enter");
    await expect(d.dialog).toBeVisible();
    await expect(d.trigger).toHaveAttribute("aria-expanded", "true");
    expect(await d.dialog.evaluate((el) => el.contains(document.activeElement) && el !== document.activeElement)).toBe(true);
    await expect(walkHeading(page)).toContainText("Step 1");

    for (let i = 0; i < 8 && !(await d.send.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(d.send).toBeFocused();
    await page.keyboard.press("Enter");
    // The review's M2: after a step moves on by keyboard, focus is on the next step's heading, never on the page.
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");
    await expect(walkHeading(page)).toContainText("Notification settings");
    await expect(page.getByTestId("bw-walk-announce")).toHaveText("Step 2 of 2, Notification settings");
    await expect(note).toHaveCount(0);
    // Previous draws the dialog afresh, open, as it was first drawn.
    await page.getByTestId("bw-walkbar").getByRole("button", { name: "Previous" }).click();
    await expect(walkHeading(page)).toBeFocused();
    await expect(d.dialog).toBeVisible();
  });

  test("320 px: the walked dialog stays inside its frame, which is F1's; the page never scrolls sideways", async ({ page }) => {
    await walkProject(page, "Dialog 320", { width: 320, height: 720 }, INVITE);
    await page.getByTestId("bw-mode-walk").click();
    const d = invitation(page);
    await expect(d.dialog).toBeVisible();
    // Before S1 the dialog's two actions side by side made it wider than the frame's content box, into the frame's
    // padding and a pixel past it. Its actions now take a line each, so it fits the content box. Either way the frame
    // contains it and says so consistently.
    expect(await d.frame.evaluate((f) => {
      const panel = f.querySelector('[role="dialog"]')!.getBoundingClientRect().width;
      const s = getComputedStyle(f);
      return panel <= f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 0.5;
    })).toBe(true);
    await frameAgrees(d.frame);
    expect(await noSideways(page)).toBe(true);
    await expect(d.board.getByRole("group", { name: "Invite a teammate" })).toBeVisible();

    for (const control of [d.role, d.cancel, d.send]) {
      await control.focus();
      expect(await wholeIn(d.frame, control), "a focused control is shown whole").toBe(true);
    }
    expect(await noSideways(page)).toBe(true);
    await page.keyboard.press("Enter");
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");
    await frameAgrees(walkBoard(page).locator("[data-project-canvas]"));
    expect(await noSideways(page)).toBe(true);
  });

  test("300 px: the dialog is clearly wider than its frame, which scrolls as a named region; Cancel ends the overflow, the opener brings it back", async ({ page }) => {
    await walkProject(page, "Dialog 300", { width: 300, height: 720 }, INVITE_WIDE, [...SCREENS(), wideInvite()]);
    await page.getByTestId("bw-mode-walk").click();
    const d = invitation(page, LONG_SEND);
    await expect(d.dialog).toBeVisible();
    await frameAgrees(d.frame, true);
    await expect(d.frame).toHaveAccessibleName("Invite a teammate canvas");
    expect(await noSideways(page)).toBe(true);

    // Every control is shown whole as it takes focus; only the frame may scroll, never the page.
    for (const control of [d.role, d.cancel, d.send]) {
      await control.focus();
      expect(await wholeIn(d.frame, control), "a focused control is shown whole").toBe(true);
    }
    expect(await page.evaluate(() => window.scrollX)).toBe(0);

    await d.cancel.focus();
    await page.keyboard.press("Enter");
    await expect(d.dialog).toBeHidden();
    await expect(d.trigger).toBeFocused();
    await frameAgrees(d.frame, false);
    await expect(d.frame).not.toHaveAttribute("role", "region");

    await page.keyboard.press("Enter");
    await expect(d.dialog).toBeVisible();
    await frameAgrees(d.frame, true);
    await d.send.focus();
    expect(await wholeIn(d.frame, d.send)).toBe(true);
    await page.keyboard.press("Enter");
    await expect(walkHeading(page)).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");
    expect(await noSideways(page)).toBe(true);
  });
});
