/**
 * A3: a composition from a screen kept in Build (docs/repositioning/d1-publication/v5/CONVERSION.md, as amended by the
 * owner's decisions A3-I = I1 and A3-D = D1; functional/A3.md). Experimental build only, at A2UI 0.9.1 and 1.0.
 * Agent-free and local: every request to /api is refused except the model list, which offers the scripted Build, so no
 * model is called.
 *
 * - 1   An Astryx screen with typed fields: the report before anything is made, Cancel changes nothing, Make the draft
 *       opens it in Compositions with where it came from, and the screen and its journey are exactly as they were.
 * - 2   A shadcn/ui screen with a text field, a switch and two buttons (I1): no typed field, both controls listed as
 *       not sent, two actions.
 * - 3   A confirmation: nothing an agent can run comes from converting it; the draft's checks do not pass.
 * - 4   Refusals: shared ids (D1), a radio group, a screen the rules refuse now, and one built from a block, each saying
 *       why, offering what can be done instead only where there is something, and none makes a draft or a record.
 * - 5   An example is made the project's own screen first; the record keeps the copy's own source.
 * - 6   A draft kept from a Build, its answers scripted by the test, converts as any kept screen does.
 * - 7   Converting again offers the one already made, and another gets its own name.
 * - 8   Afterwards: the composition's Inspector says when the screen has changed or gone; discarding the draft removes
 *       the record and the screen's line.
 * - 9   A journey's step reaches conversion through its screen; a waiting step offers none.
 * - 10  By keyboard, on a phone, with no axe finding.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start, storedFlows, storedScreens, stubModel, type SeedFlow } from "./v5";
import { askForScreen, keepDraft, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";

/** A project's stored workspace records, parsed: its drafts, approved versions, conversions and everything else it keeps. */
async function records(page: Page, id: string): Promise<Record<string, Json>> {
  return page.evaluate(
    ([prefix]) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix!)).map((k) => [k.slice(prefix!.length), JSON.parse(localStorage.getItem(k)!)])),
    [`${PREFIX}project.${id}.`],
  );
}
/** Everything the device stores, as text: what "nothing changed" is held to. */
const everything = (page: Page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const sha256 = (page: Page, value: unknown) =>
  page.evaluate(async (text) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join(""), JSON.stringify(value));

const dialog = (page: Page) => page.getByTestId("bw-convert");
const report = (page: Page) => page.getByTestId("bw-convert-report");

async function openScreen(page: Page, id: string) {
  await page.getByTestId(`bw-screen-${id}`).click();
  await expect(page.getByTestId(`bw-screen-${id}`)).toHaveAttribute("aria-current", "true");
}
/** Open the conversion dialog for the screen shown, and wait for what it read. */
async function openDialog(page: Page, outcome: "made" | "refused") {
  await page.getByTestId("bw-make-composition").click();
  await expect(dialog(page)).toBeVisible();
  await expect(report(page)).toHaveAttribute("data-outcome", outcome, { timeout: 30_000 });
}
async function makeDraft(page: Page) {
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
}
async function backToBuild(page: Page) {
  await page.getByTestId("nav-build").click();
  await expect(page.getByTestId("build-frame")).toBeVisible();
}
/** Compositions, on a composition it already has: from its gallery where that is what opens, with the Inspector shown. */
async function reopen(page: Page, composition: string) {
  await page.getByTestId("nav-compositions").click();
  const card = page.getByTestId(`gallery-open-${composition}`);
  await expect(card.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
  if (await card.isVisible()) await card.click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await showInspector(page);
}
const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");
const SIGNUP_FLOW = (): SeedFlow[] => [{ id: "flow.join", name: "Join", steps: [{ id: "sign", title: "Sign up", surfaceId: "ex.kept-signup", advanceOn: ["submit"] }, { id: "next", title: "Welcome", surfaceId: "", description: "Say hello." }] }];

/** shadcn/ui: a text field, a switch and two buttons, each with its own id. */
const SETTINGS = (): Json => ({
  id: "ex.kept-settings",
  name: "Digest settings",
  intent: "preference-settings",
  prompt: "settings for the weekly digest",
  surface: {
    dspackSurface: "0.1",
    system: "shadcn/ui",
    intent: "preference-settings",
    root: {
      component: "card",
      children: [
        { component: "card-header", children: [{ component: "card-title", text: "Weekly digest" }, { component: "card-description", text: "Where it goes, and whether it is sent." }] },
        {
          component: "card-content",
          children: [
            {
              component: "field-group",
              children: [
                { component: "field", children: [{ component: "field-label", text: "Work email" }, { component: "input", id: "work-email", props: { type: "email", placeholder: "you@example.com" } }] },
                { component: "field", props: { orientation: "horizontal" }, children: [{ component: "field-label", text: "Send the digest" }, { component: "switch", id: "digest", props: { name: "digest" } }] },
              ],
            },
          ],
        },
        { component: "card-footer", children: [{ component: "button", id: "cancel", props: { variant: "outline" }, text: "Cancel" }, { component: "button", id: "save", text: "Save changes" }] },
      ],
    },
  },
});

/* ------------------------------------------------ 1: the journey ------------------------------------------------ */

test.describe("A3: a composition from a kept screen", () => {
  test("1: an Astryx form: the report, Cancel changes nothing, the draft opens with where it came from, the screen and its journey stay as they were", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 Astryx", "astryx");
    await seed(page, id, { screens: [SIGNUP()], flows: SIGNUP_FLOW() });
    await openScreen(page, "ex.kept-signup");

    // The one entry point, in Reuse; the old bridge is gone.
    const reuse = page.getByTestId("bw-reuse");
    await expect(reuse.getByTestId("bw-make-composition")).toHaveText("Make a composition from this screen…");
    await expect(page.getByTestId("bw-start-composition")).toHaveCount(0);
    await expect(page.getByTestId("bw-made-from")).toHaveCount(0);

    const before = await everything(page);
    await openDialog(page, "made");
    await expect(dialog(page).getByRole("heading", { level: 2 })).toHaveText("Make a composition from this screen");
    await expect(dialog(page)).toContainText("Making one from “Sign up” gives a new draft; the screen stays as it is.");
    const carried = page.getByTestId("bw-convert-carried");
    await expect(carried).toContainText("The screen’s name, its purpose and its layout: 6 parts, with their text, as they are.");
    await expect(carried).toContainText("2 typed fields: “Your name” and “Email address”.");
    await expect(carried).toContainText("1 action: “Create account”.");
    await expect(carried).toContainText("One example, “As kept from Build”");
    await expect(page.getByTestId("bw-convert-not-sent")).toHaveCount(0);
    const authoring = page.getByTestId("bw-convert-authoring");
    // A4: a draft can be given data fields, so the line says where one is added (functional/A4.md).
    await expect(authoring).toContainText("Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing.");
    await expect(authoring).not.toContainText("cannot be given data fields yet");
    await expect(authoring).toContainText("Text fields limited to 120 characters by the conversion: “Your name” and “Email address”. Change the limit in Compositions.");
    await expect(authoring).toContainText("No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.");
    // Nothing says a field can be declared or a row bound today (A4 is not built).
    await expect(dialog(page)).not.toContainText(/bind it|bound to data|declare a data field/i);
    const approval = page.getByTestId("bw-convert-approval");
    await expect(approval).toContainText("It is a draft, version 1. Nothing is approved by making it, and no approval or publication status comes from the screen.");
    await expect(page.getByTestId("bw-convert-checks")).toHaveAttribute("data-checks", "pass");
    await expect(page.getByTestId("bw-convert-checks")).toContainText(`Its checks pass as it stands, for A2UI ${version()}.`);
    await expect(page.getByTestId("bw-convert-separate")).toContainText("Changing one never changes the other");
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-convert"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    // Cancel: the dialog closes, focus goes back to what opened it, and nothing on the device has changed.
    await page.getByTestId("bw-convert-cancel").click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByTestId("bw-make-composition")).toBeFocused();
    expect(await everything(page)).toBe(before);
    // Escape, the same.
    await openDialog(page, "made");
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    expect(await everything(page)).toBe(before);

    // Make the draft: it opens in Compositions, a draft, with where it came from and what is left to author.
    await openDialog(page, "made");
    await makeDraft(page);
    await expect(page.getByTestId("authoring-notice")).toHaveText("“Sign up” is now a draft composition, v1, made from the screen “Sign up”. The screen is unchanged. What is left to author is in the inspector.");
    await expect(page.getByTestId("conversion-made-from")).toBeVisible();
    await expect(page.getByTestId("conversion-made-from")).toHaveText(`Made from the screen Sign up on ${today()}, on this device.`);
    await expect(page.getByTestId("conversion-standing")).toHaveCount(0);
    await expect(page.getByTestId("conversion-details")).toContainText("This is a note of where it came from, not part of its approval.");
    await expect(page.getByTestId("conversion-authoring")).toContainText("Every text is fixed, as it was kept.");
    await expect(page.locator('[data-project-canvas="composer"]').first()).toContainText("Create your account");

    const stored = await records(page, id);
    const drafts = stored.drafts!.data.drafts as Json[];
    expect(drafts).toHaveLength(1);
    const draft = drafts[0]!;
    expect(draft).toMatchObject({ id: "sign-up", version: 1, status: "draft", name: "Sign up", parameters: [], data: [] });
    expect(draft.constraints ?? []).toEqual([]);
    expect(draft.inputs).toEqual([
      { name: "nameInput", node: "name-input", kind: "text", maxLength: 120 },
      { name: "emailInput", node: "email-input", kind: "text", maxLength: 120 },
    ]);
    expect(draft.actions).toEqual([{ name: "submit", node: "submit", states: [draft.states[0].id] }]);
    expect(draft.states).toHaveLength(1);
    expect(draft.states[0]).toMatchObject({ purpose: "data-collection", guard: { always: true }, template: SIGNUP().surface.root });
    expect(draft.scenarios).toEqual([{ id: "as-kept-from-build", title: "As kept from Build", data: {}, expect: "ok" }]);

    // The record: the composition, the screen, the project, the date, and the digest of the surface exactly as stored.
    const screens = await storedScreens(page, id);
    expect(stored.conversions!).toMatchObject({ schema: "composer.experimental.workspace/conversions", version: 1 });
    const converted = stored.conversions!.data.converted as Json[];
    expect(converted).toHaveLength(1);
    expect(converted[0]).toEqual({
      composition: "sign-up",
      screen: { id: "ex.kept-signup", name: "Sign up" },
      project: id,
      at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      surface: { form: "sha256:loader-json/1", sha256: await sha256(page, screens[0]!.surface) },
    });
    // Nothing is approved, and nothing else was written for it.
    expect(stored.versions === undefined || stored.versions.data.approved.length === 0).toBe(true);
    expect(stored.promotions === undefined || stored.promotions.data.promoted.length === 0).toBe(true);

    // Back in Build: the screen and its journey are exactly as they were, and the screen says a composition was made.
    await backToBuild(page);
    expect(await storedScreens(page, id)).toEqual([SIGNUP()]);
    expect(await storedFlows(page, id)).toEqual(SIGNUP_FLOW());
    await openScreen(page, "ex.kept-signup");
    await expect(page.getByTestId("bw-made-from")).toContainText("A composition was made from this screen.");
    await expect(page.getByTestId("bw-made-open")).toHaveAccessibleName("Open the composition “Sign up”");
    await page.getByTestId("bw-made-open").click();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("conversion-made-from")).toContainText("Made from the screen Sign up");
  });

  /* ------------------------------------------------ 2: I1 ------------------------------------------------ */

  test("2 (A3-I = I1): a shadcn/ui text field and a switch are drawn and said not to be sent; no typed field is declared; both buttons are", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 shadcn");
    const flows: SeedFlow[] = [{ id: "flow.digest", name: "Digest", steps: [{ id: "set", title: "Settings", surfaceId: "ex.kept-settings", advanceOn: ["save"] }] }];
    await seed(page, id, { screens: [SETTINGS()], flows });
    await openScreen(page, "ex.kept-settings");
    await openDialog(page, "made");

    const carried = page.getByTestId("bw-convert-carried");
    await expect(carried).not.toContainText("typed field");
    await expect(carried).toContainText("2 actions: “Cancel” and “Save changes”.");
    const notSent = page.getByTestId("bw-convert-not-sent");
    await expect(notSent.getByRole("listitem")).toHaveText([
      "“Work email” (text field): what is typed in it is not sent. A text field from this design system cannot take typed input in a composition yet.",
      "“Send the digest” (switch): whether it is on is not sent.",
    ]);
    await expect(page.getByTestId("bw-convert-authoring")).toContainText("Every text is fixed, as it was kept.");
    await expect(page.getByTestId("bw-convert-authoring")).not.toContainText("limited to 120 characters");
    await expect(page.getByTestId("bw-convert-checks")).toHaveAttribute("data-checks", "pass");
    await makeDraft(page);

    const draft = (await records(page, id)).drafts!.data.drafts[0] as Json;
    expect(draft.inputs).toEqual([]);
    expect(draft.actions.map((a: Json) => [a.name, a.node, a.consequential ?? false])).toEqual([
      ["cancel", "cancel", false],
      ["save", "save", false],
    ]);
    // The field is carried as it was drawn: its node, its id and its properties.
    expect(JSON.stringify(draft.states[0].template)).toContain(JSON.stringify({ component: "input", id: "work-email", props: { type: "email", placeholder: "you@example.com" } }));
    expect(draft.states[0].template).toEqual(SETTINGS().surface.root);
    // In Compositions the draft says the same of itself.
    await expect(page.getByTestId("conversion-not-sent")).toContainText("“Work email” (text field): what is typed in it is not sent.");
    await expect(page.getByTestId("conversion-not-sent")).toContainText("“Send the digest” (switch): whether it is on is not sent.");

    await backToBuild(page);
    expect(await storedScreens(page, id)).toEqual([SETTINGS()]);
    expect(await storedFlows(page, id)).toEqual(flows);
  });

  /* ------------------------------------------------ 3: a confirmation ------------------------------------------------ */

  test("3: a confirmation converts to nothing an agent can run: it is left to author, the checks do not pass, and nothing is approved", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 confirm");
    await seed(page, id, { screens: [screen("ex.delete-project-confirmation", "ex.kept-delete", "Delete project")] });
    await openScreen(page, "ex.kept-delete");
    await openDialog(page, "made");

    await expect(page.getByTestId("bw-convert-authoring")).toContainText(/A confirmation without an id: “[^”]+”\. Give it an id in Compositions, then declare its action\./);
    await expect(page.getByTestId("bw-convert-authoring")).toContainText("A button without an id: “Cancel”. Give it an id in Compositions, then declare its action.");
    const approval = page.getByTestId("bw-convert-approval");
    await expect(approval.getByRole("heading")).toHaveText("Checks and approval");
    await expect(approval).toContainText("Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.");
    // What agents may run is said apart from checks and approval (the review's N2).
    const agents = page.getByTestId("bw-convert-agents");
    await expect(agents.getByRole("heading")).toHaveText("When agents use it");
    await expect(agents).toContainText(/Nothing can run the confirmation “[^”]+” until it is declared\. Once it is, agents cannot run it until its confirmation step is reviewed\./);
    await expect(approval).not.toContainText("Nothing can run");
    await expect(page.getByTestId("bw-convert-checks")).toHaveAttribute("data-checks", "fail");
    // I1: the name typed to confirm is drawn, and said not to be sent; nothing says it is checked or required.
    await expect(page.getByTestId("bw-convert-not-sent")).toContainText("(text field): what is typed in it is not sent.");
    await expect(dialog(page)).not.toContainText(/validated|must match|is required|is checked/i);
    await makeDraft(page);

    const stored = await records(page, id);
    const draft = stored.drafts!.data.drafts[0] as Json;
    expect(draft.inputs).toEqual([]);
    // No consequential action was declared from the picture of one.
    expect(draft.actions.filter((a: Json) => a.consequential)).toEqual([]);
    // Its Cancel button has no id either, so nothing at all is declared: both are named, and left to the designer.
    expect(draft.actions).toEqual([]);
    expect(stored.versions === undefined || stored.versions.data.approved.length === 0).toBe(true);
    expect(stored.approvals === undefined || JSON.stringify(stored.approvals.data).includes(`"${draft.id}"`) === false).toBe(true);
    // The draft cannot be approved: its checks do not pass, and Compositions offers no approval.
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "pass");
    await expect(page.getByTestId("draft-approve")).toHaveCount(0);
    await expect(page.getByTestId("conversion-approval")).toContainText("Its checks cannot pass until each part that sends an action has its own declared action, so it cannot be approved yet.");
    await expect(page.getByTestId("conversion-agents")).toContainText("Nothing can run the confirmation");
  });

  /* ------------------------------------------------ 4: refusals ------------------------------------------------ */

  test("4 (A3-D = D1 and the other refusals): each says why and what to do instead, and none makes a draft or a record", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 refused");
    const twoSaves: Json = {
      id: "ex.kept-two-saves",
      name: "Two saves",
      intent: "preference-settings",
      prompt: "two save buttons",
      surface: {
        dspackSurface: "0.1",
        system: "shadcn/ui",
        intent: "preference-settings",
        root: {
          component: "card",
          children: [
            { component: "card-header", children: [{ component: "card-title", text: "Save twice" }] },
            { component: "card-content", children: [{ component: "field", props: { orientation: "horizontal" }, children: [{ component: "field-label", text: "Send the digest" }, { component: "switch", id: "digest", props: { name: "digest" } }] }] },
            { component: "card-footer", children: [{ component: "button", id: "save", props: { variant: "outline" }, text: "Save" }, { component: "button", id: "save", text: "Save and close" }] },
          ],
        },
      },
    };
    const screens = [
      screen("ex.project-workspace-panels", "ex.kept-tabs", "Project panels"),
      screen("ex.notification-preferences", "ex.kept-notify", "Notification settings"),
      screen("ex.docs-article-trail", "ex.kept-trail", "Help article"),
      twoSaves,
    ];
    const flows: SeedFlow[] = [{ id: "flow.tabs", name: "Panels", steps: [{ id: "panels", title: "Panels", surfaceId: "ex.kept-tabs" }] }];
    await seed(page, id, { screens, flows });
    const before = await everything(page);

    // D1: the packaged Tabs screen. Each trigger and its panel share an id.
    await openScreen(page, "ex.kept-tabs");
    await openDialog(page, "refused");
    const refused = page.getByTestId("bw-convert-refused");
    await expect(refused).toContainText(/Parts of this screen share the ids “[^”]+”/);
    await expect(refused).toContainText("A composition needs each id on one part only, so that an action or a typed field is found on exactly one.");
    await expect(refused).toContainText("shadcn/ui’s Tabs give each tab and its panel the same id by design, so Composer cannot make a composition from this screen as it stands.");
    // Nothing offers to rename what no control here can rename, or to open the screen that is already open (the review's S4).
    await expect(refused).not.toContainText(/rename|Open this screen/i);
    await expect(refused).toContainText("No draft was made, and the screen and its journeys are as they were.");
    await expect(page.getByTestId("bw-convert-make")).toHaveCount(0);
    await expect(page.getByTestId("bw-convert-cancel")).toHaveText("Close");
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-convert"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await expect(page.getByTestId("bw-convert-open-screen")).toHaveCount(0);
    await expect(dialog(page).getByRole("button")).toHaveText(["Close"]);
    await page.getByTestId("bw-convert-cancel").click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByTestId("bw-screen-name")).toHaveText("Project panels");
    await expect(page.getByTestId("bw-make-composition")).toBeFocused();

    // D1: two buttons under one id, both sending an action. The design system's rules pass; a composition's do not.
    await openScreen(page, "ex.kept-two-saves");
    await expect(page.getByTestId("bw-screen-refused")).toHaveCount(0);
    await openDialog(page, "refused");
    await expect(refused).toContainText("More than one part of this screen has the id “save”.");
    await expect(refused).toContainText("Composer cannot make a composition from this screen as it stands.");
    await page.getByTestId("bw-convert-cancel").click();

    // A radio group: no honest input semantics until compositions can hold a choice; no internal milestone is named.
    await openScreen(page, "ex.kept-notify");
    await openDialog(page, "refused");
    await expect(refused).toContainText("This screen holds a radio group. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends.");
    await expect(refused).toContainText("Replace it in Build, or wait until compositions can hold a choice between options.");
    await expect(dialog(page)).not.toContainText(/C5c|C5\b/);
    await page.getByTestId("bw-convert-cancel").click();

    // A screen the design system refuses now: Reuse still explains it.
    await openScreen(page, "ex.kept-trail");
    await expect(page.getByTestId("bw-screen-refused")).toBeVisible();
    await openDialog(page, "refused");
    await expect(refused).toContainText("which shadcn/ui can’t draw here, so this screen does not pass shadcn/ui’s rules now.");
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);

    // Nothing was made: no draft, no record, and the screens and journeys are byte for byte what they were.
    expect(await everything(page)).toBe(before);
    const stored = await records(page, id);
    expect(stored.drafts).toBeUndefined();
    expect(stored.conversions).toBeUndefined();
  });

  test("4b: a screen built from a block is sent to “From a block”, which keeps its data fields and examples", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    const id = await newProject(page, "A3 block");
    await askForScreen(page, "a sign-in form with email and password", { model: "scripted", intent: "structured-input" });
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await keepDraft(page);
    await expect(page.getByTestId("bw-reuse")).toBeVisible();
    await openDialog(page, "refused");
    const refused = page.getByTestId("bw-convert-refused");
    await expect(refused).toContainText(/This screen was built from the block “[^”]+”\. The block already has data fields and examples, and making a composition from the screen would leave them behind\./);
    await expect(refused).toContainText("Use “From a block”, which keeps them.");
    await expect(page.getByTestId("bw-convert-make")).toHaveCount(0);
    await page.getByTestId("bw-convert-block").click();
    // The existing promotion path: New composition, on From a block, offering what was accepted in Build.
    await expect(page.getByRole("dialog", { name: "New composition" }).getByRole("tab", { name: "From a block" })).toHaveAttribute("aria-selected", "true", { timeout: 30_000 });
    await expect(page.getByTestId("accepted-list")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("accepted-list")).toContainText(/Made with the .+ block, v1/);
    const stored = await records(page, id);
    expect(stored.drafts).toBeUndefined();
    expect(stored.conversions).toBeUndefined();
  });

  /* ------------------------------------------------ 5 and 6: where screens come from ------------------------------------------------ */

  test("5: an example is made the project's own screen first; the record then carries the copy's own source, apart from the screen's identity", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 example", "astryx");
    await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.book-consultation").click();
    // One of the design system's examples is not converted: it says how.
    await expect(page.getByTestId("bw-reuse-example")).toHaveText("A composition is made from a screen of your own. Make this example your screen first, then make a composition from it.");
    await expect(page.getByTestId("bw-make-composition")).toHaveCount(0);
    await page.getByTestId("bw-make-mine").click();
    await page.getByTestId("bw-make-mine-confirm").click();
    await expect(page.getByTestId("bw-title-meta")).not.toHaveText("Example");
    const [copy] = await storedScreens(page, id);
    expect(copy!["x-source"]).toMatchObject({ kind: "example-copy", example: { id: "ex.book-consultation" } });

    await openDialog(page, "made");
    await expect(page.getByTestId("bw-convert-carried")).toContainText("5 actions");
    await expect(page.getByTestId("bw-convert-checks")).toHaveAttribute("data-checks", "pass");
    await makeDraft(page);
    const record = (await records(page, id)).conversions!.data.converted[0] as Json;
    expect(record.screen).toEqual({ id: copy!.id, name: copy!.name });
    expect(record.source).toEqual(copy!["x-source"]);
    expect(record.surface.sha256).toBe(await sha256(page, copy!.surface));
    await expect(page.getByTestId("conversion-made-from")).toContainText(`Made from the screen ${copy!.name as string}`);
  });

  test("6: a draft kept from a Build (its answers scripted by the test; no model is called) converts as any kept screen does", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.signup-basic", "data-collection", "astryx");
    const id = await newProject(page, "A3 built", "astryx");
    await askForScreen(page, "a signup form asking for name and email");
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await keepDraft(page);
    const [kept] = await storedScreens(page, id);
    expect(kept).toBeTruthy();
    await expect(page.getByTestId("bw-reuse")).toBeVisible();
    await openDialog(page, "made");
    await expect(page.getByTestId("bw-convert-carried")).toContainText("typed field");
    await makeDraft(page);
    const stored = await records(page, id);
    const record = stored.conversions!.data.converted[0] as Json;
    expect(record.screen.id).toBe(kept!.id);
    expect(record.surface).toEqual({ form: "sha256:loader-json/1", sha256: await sha256(page, kept!.surface) });
    // A1: the kept replay's own source goes with the record, as the screen holds it.
    if (kept!["x-source"]) expect(record.source).toEqual(kept!["x-source"]);
    else expect(record.source).toBeUndefined();
    expect(stored.drafts!.data.drafts[0].states[0].template).toEqual((kept!.surface as Json).root);
    await backToBuild(page);
    expect(await storedScreens(page, id)).toEqual([kept]);
  });

  /* ------------------------------------------------ 7: again ------------------------------------------------ */

  test("7: converting the same screen again offers the one already made; another draft gets its own name and id", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 again", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await openDialog(page, "made");
    await makeDraft(page);
    await backToBuild(page);
    await openScreen(page, "ex.kept-signup");

    await openDialog(page, "made");
    await expect(page.getByTestId("bw-convert-already")).toContainText(`A composition was already made from this screen: “Sign up”, on ${today()}. Making another gives a separate draft with its own name.`);
    await expect(page.getByTestId("bw-convert-open-existing")).toHaveText("Open “Sign up”");
    await expect(page.getByTestId("bw-convert-make")).toHaveText("Make another draft");
    await expect(page.getByTestId("bw-convert-carried")).toContainText("It is named “Sign up 2”, because another composition here already has the screen’s name.");
    // Opening the existing one makes nothing.
    await page.getByTestId("bw-convert-open-existing").click();
    await expect(page.getByTestId("conversion-made-from")).toBeVisible({ timeout: 30_000 });
    expect((await records(page, id)).drafts!.data.drafts).toHaveLength(1);

    await backToBuild(page);
    await openScreen(page, "ex.kept-signup");
    await openDialog(page, "made");
    await makeDraft(page);
    const stored = await records(page, id);
    expect(stored.drafts!.data.drafts.map((d: Json) => [d.id, d.name])).toEqual([
      ["sign-up", "Sign up"],
      ["sign-up-2", "Sign up 2"],
    ]);
    expect(stored.conversions!.data.converted.map((c: Json) => c.composition)).toEqual(["sign-up", "sign-up-2"]);
    await backToBuild(page);
    await openScreen(page, "ex.kept-signup");
    await expect(page.getByTestId("bw-made-from")).toContainText("2 compositions were made from this screen.");
    await expect(page.getByTestId("bw-made-open")).toHaveText(["Open “Sign up”", "Open “Sign up 2”"]);
  });

  /* ------------------------------------------------ 8: afterwards ------------------------------------------------ */

  test("8: afterwards the two are separate: a changed or removed screen is said, editing the composition leaves the screen, and discarding the draft removes its record", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 after", "astryx");
    await seed(page, id, { screens: [SIGNUP()], flows: SIGNUP_FLOW() });
    await openScreen(page, "ex.kept-signup");
    await openDialog(page, "made");
    await makeDraft(page);
    const made = await records(page, id);
    const draftBefore = JSON.stringify(made.drafts!.data.drafts[0]);

    // Editing the composition does not touch the screen or its journey.
    await page.getByTestId("edit-name").fill("Join us");
    await page.getByTestId("edit-name").blur();
    await expect.poll(async () => (await records(page, id)).drafts!.data.drafts[0].name).toBe("Join us");
    expect(await storedScreens(page, id)).toEqual([SIGNUP()]);
    expect(await storedFlows(page, id)).toEqual(SIGNUP_FLOW());

    // The screen changes in Build: the composition is exactly as it was, and says the screen has changed since.
    // A copy: SIGNUP() shares the packaged example's surface, which other tests in this worker read (stubModel).
    const changed = structuredClone(SIGNUP());
    (changed.surface as Json).root.children[0].text = "Join the waiting list";
    await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [`composer.project.examples.${id}`, JSON.stringify([changed])]);
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await reopen(page, "sign-up");
    await expect(page.getByTestId("conversion-standing")).toHaveText("The screen it was made from has changed since.", { timeout: 30_000 });
    await expect(page.getByTestId("conversion-standing")).toHaveAttribute("data-state", "changed");
    const after = (await records(page, id)).drafts!.data.drafts[0] as Json;
    expect(JSON.stringify({ ...after, name: "Sign up" })).toBe(draftBefore);
    await expect(page.locator('[data-project-canvas="composer"]').first()).toContainText("Create your account");

    // The screen is removed in Build: its journey's step is left waiting, as ever, and the composition says so.
    await backToBuild(page);
    await openScreen(page, "ex.kept-signup");
    await page.getByTestId("bw-remove-screen").click();
    await page.getByTestId("bw-remove-confirm").click();
    await expect(page.getByTestId("bw-screen-ex.kept-signup")).toHaveCount(0);
    await reopen(page, "sign-up");
    await expect(page.getByTestId("conversion-standing")).toHaveText("The screen it was made from has been removed.", { timeout: 30_000 });
    await expect(page.getByTestId("conversion-made-from")).toContainText("Made from the screen Sign up");

    // Discarding the draft removes the record with it.
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    await page.getByTestId("discard-confirm-button").click();
    await expect.poll(async () => ((await records(page, id)).drafts?.data.drafts ?? []).length).toBe(0);
    expect((await records(page, id)).conversions!.data.converted).toEqual([]);
  });

  /* ------------------------------------------------ 9: journeys ------------------------------------------------ */

  test("9: a journey is not converted; its step reaches conversion through its screen, and a waiting step offers none", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 journey", "astryx");
    await seed(page, id, { screens: [SIGNUP()], flows: SIGNUP_FLOW() });
    await page.getByTestId("bw-journey-flow.join").click();
    const inspector = page.getByTestId("bw-inspector");
    // A step's Inspector offers no conversion of its own.
    await expect(inspector).toContainText("Step 1");
    await expect(inspector.getByTestId("bw-make-composition")).toHaveCount(0);
    await expect(inspector.getByTestId("bw-reuse")).toHaveCount(0);
    // Its screen's card opens the screen, whose Reuse section is the one place.
    await inspector.getByTestId("bw-step-screen").getByRole("button", { name: /Open the screen “Sign up”/ }).click();
    await expect(inspector.getByTestId("bw-make-composition")).toBeVisible();
    // A waiting step has no screen to open.
    await page.getByTestId("bw-journey-flow.join").click();
    await page.getByTestId("bw-card-next").click();
    await expect(inspector.getByTestId("bw-step-screen")).toHaveAttribute("data-state", "waiting");
    await expect(inspector.getByTestId("bw-step-screen").getByRole("button")).toHaveCount(0);
    await expect(inspector.getByTestId("bw-make-composition")).toHaveCount(0);
  });

  /* ------------------------------------------------ 10: keyboard and a phone ------------------------------------------------ */

  test("10: by keyboard: Enter opens it, Tab stays inside, Escape closes it and gives focus back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A3 keys", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await page.getByTestId("bw-make-composition").focus();
    await page.keyboard.press("Enter");
    await expect(dialog(page)).toBeVisible();
    await expect(page.getByTestId("bw-convert-cancel")).toBeFocused();
    await expect(report(page)).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
    await expect(page.getByTestId("bw-convert-status")).toHaveText(/^A draft can be made\. \d+ things? (is|are) left for you to author\.$/);
    // Every Tab stop is inside the dialog.
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      // Focus is on the dialog's own controls, or has left the page for the browser's; never on the page behind it.
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('[data-testid="bw-convert"]'))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByTestId("bw-make-composition")).toBeFocused();
    expect((await records(page, id)).drafts).toBeUndefined();
  });

  test("10b: on a phone: the dialog fits, nothing scrolls sideways, its buttons are large enough, and axe finds nothing", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    const id = await newProject(page, "A3 phone");
    await seed(page, id, { screens: [SETTINGS()] });
    if (!(await page.getByTestId("bw-screen-ex.kept-settings").isVisible())) await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-screen-ex.kept-settings").click();
    if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
    await expect(page.getByTestId("bw-make-composition")).toBeVisible();
    expect((await page.getByTestId("bw-make-composition").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await openDialog(page, "made");
    const box = (await dialog(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.height).toBeLessThanOrEqual(844);
    expect(await dialog(page).evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const t of ["bw-convert-cancel", "bw-convert-make"]) expect((await page.getByTestId(t).boundingBox())!.height, t).toBeGreaterThanOrEqual(44);
    expect(await new AxeBuilder({ page }).include('[data-testid="bw-convert"]').withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    // The report is longer than the phone is tall; its buttons stay in view at the dialog's foot.
    await expect(page.getByTestId("bw-convert-make")).toBeInViewport({ ratio: 1 });
    await makeDraft(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect((await records(page, id)).conversions!.data.converted).toHaveLength(1);
  });
});
