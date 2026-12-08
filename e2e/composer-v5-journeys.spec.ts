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
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, FLOWS, newProject, screen, SCREENS, seed, start, storedFlows, storedScreens, type SeedFlow } from "./v5";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const list = (page: Page) => page.getByTestId("bw-list");
const inspector = (page: Page) => page.getByTestId("bw-inspector");

test.describe("V5-1: what is in the list, and what each thing is", () => {
  test("14: a new project's list says what a screen, a journey and a composition are, once; nothing offers to make a composition", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Empty list");
    await expect(page.getByTestId("build-frame")).toBeVisible();
    // A new project's Build still opens on its starting points (K3), beside the list.
    await expect(page.getByTestId("build-home")).toBeVisible();
    const empty = page.getByTestId("bw-empty");
    await expect(empty).toContainText("A screen is one design you keep from Build.");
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
    await expect(examples.locator("summary")).toHaveText("The design system’s examples (11)");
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
    await expect(inspector(page)).toContainText("from the design system");
  });

  test("14: a screen's Inspector says it is a screen, names every step that uses it, and keeps the bridge to Compositions", async ({ page }) => {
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
    // V4.1's bridge, and no conversion.
    await expect(page.getByTestId("bw-bridge")).toContainText("start a composition for it");
    await expect(page.getByText(/Make this a composition/i)).toHaveCount(0);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    // A use goes to that step.
    await used.getByRole("button", { name: /Step 2 of “Bring a new customer on board”/ }).click();
    await expect(page.getByTestId("bw-journey-flow.onboard")).toHaveAttribute("aria-current", "true");
    await expect(inspector(page)).toContainText("Step 2");
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    await page.getByTestId("bw-open-compositions").click();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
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
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Twice");
    const first = page.getByTestId("journey-starters").locator("[data-journey] button").first();
    await first.click();
    const name = await page.getByTestId("flow-plan-name").inputValue();
    await page.getByTestId("flow-plan-accept").click();
    await expect(page.getByTestId("flow-drive-status")).toContainText("The steps ran", { timeout: 60_000 });
    await page.getByTestId("build-show-starters").click();
    await page.getByTestId("build-more").getByTestId("journey-starters").locator("[data-journey] button").first().click();
    await page.getByTestId("flow-plan-accept").click();
    await expect(page.getByTestId("flow-drive-status")).toContainText("The steps ran", { timeout: 60_000 });
    expect((await storedFlows(page, id)).map((f) => f.name)).toEqual([name, `${name} 2`]);
  });

  test("16: a result is listed under Not kept, selected and focused; Keep keeps it, Discard takes one off the list, and leaving with one asks once", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    await newProject(page, "Unkept");
    const build = async (n: number) => {
      await page.getByTestId("build-model").selectOption("scripted");
      if (!(await page.getByTestId("build-intent").isVisible())) await page.getByTestId("build-settings").click();
      await page.getByTestId("build-intent").selectOption("structured-input");
      await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
      await page.getByTestId("build-run").click();
      await expect(page.getByTestId(`build-gate-summary-${n}`)).toBeVisible({ timeout: 30_000 });
    };
    await build(1);
    const group = page.getByTestId("bw-unkept");
    await expect(group.getByRole("heading")).toHaveText("Not kept · lost if you reload or leave this project");
    await expect(page.getByTestId("bw-unkept-1")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("build-turn-1")).toBeFocused();
    await expect(page.getByTestId("build-turn-1")).toBeInViewport();

    await build(2);
    await expect(page.getByTestId("bw-unkept-2")).toHaveAttribute("aria-current", "true");
    await page.getByTestId("bw-discard-2").click();
    await expect(page.getByTestId("bw-unkept-2")).toHaveCount(0);
    await expect(page.getByTestId("build-turn-2")).toHaveCount(0);

    // Leaving asks once, in place; staying keeps everything.
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("leave-unkept")).toHaveText(/1 result isn’t kept\. Keep it, or leave without it\./);
    await page.getByTestId("leave-stay").click();
    await expect(page.getByTestId("leave-unkept")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept-1")).toBeVisible();

    // Keep takes it out of Not kept and lists it with the screens.
    await page.getByTestId("bw-keep-1").click();
    await expect(page.getByTestId("bw-unkept-1")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept")).toHaveCount(0);
    await expect(list(page).locator('[data-testid^="bw-screen-ex.chat-"]')).toHaveCount(1);
    // Nothing is at risk now: leaving does not ask.
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("leave-unkept")).toHaveCount(0);
    await expect(page.getByTestId("projects-home")).toBeVisible();
  });

  test("16: with a result not kept, the browser's own leave warning is asked for; once nothing is at risk, it is not", async ({ page }) => {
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
    await page.getByTestId("build-model").selectOption("scripted");
    await page.getByTestId("build-settings").click();
    await page.getByTestId("build-intent").selectOption("structured-input");
    await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    expect(await asks()).toBe(true);
    await page.getByTestId("bw-discard-1").click();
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
    await page.getByTestId("bw-journey-flow.moves").click();
    await strip(page).focus();
    await page.keyboard.press("ArrowRight");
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
