/**
 * A4: designer-authored data fields and bindings in compositions (docs/repositioning/d1-publication/functional/A4.md;
 * ROADMAP.md section 2.3). Experimental build only, at A2UI 0.9.1 and 1.0. Agent-free and local: every request to /api
 * is refused except the model list and, for the one Build that is kept here, an answer scripted by the test. No model
 * is called, and every value is synthetic.
 *
 * - A1  A screen kept in Build (Astryx) is converted; a text field is declared by keyboard; a fixed text is bound to
 *       it; its example value is changed and the canvas follows; a second field is added and bound on its own; what
 *       else is left to author stays listed throughout.
 * - A2  The same on a shadcn/ui screen: a card's title is bound; what cannot be bound there is said.
 * - B   A reusable record: text, number and true-or-false fields, two examples drawn by the one design, a field in use
 *       that is not removed, an unused one that is, and the draft's checks, approval and immutability afterwards.
 * - C1  Rows written one by one (Astryx): a list is declared, one row is repeated for it, its text reads each item's
 *       fields, and the list's items decide how many rows are drawn.
 * - C2  The same on shadcn/ui, with an alert as the row.
 * - D   What is refused: names, duplicates, values that do not fit, a number where text is needed; Cancel and Escape
 *       change nothing; the stored records are identical afterwards.
 * - E   Persistence over a reload, undo and redo of a binding, an undo that would bring back a removed field's binding,
 *       and discarding the draft.
 * - F   On a phone, by keyboard, with no axe finding.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start, storedScreens, stubModel } from "./v5";
import { askForScreen, confirmApproval, createDraft, keepDraft, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";

// Screenshots for the record are taken at twice the size, only when the evidence run asks for them.
test.use({ deviceScaleFactor: process.env.A4_SHOTS_DIR ? 2 : 1 });

/** Photograph a step for the record, when the evidence run asks for it (A2UI 0.9.1 only, so each picture is one file). */
async function shot(page: Page, name: string, target?: Locator) {
  const dir = process.env.A4_SHOTS_DIR;
  if (!dir || version() !== "0.9.1") return;
  if (!target) return void (await page.screenshot({ path: `${dir}/${name}.png` }));
  // The part of the target in the window: a target taller than the window would be captured by resizing the page,
  // which closes the Inspector on the way and changes what the step goes on with.
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  const x = Math.max(0, box.x);
  const y = Math.max(0, box.y);
  await page.screenshot({ path: `${dir}/${name}.png`, clip: { x, y, width: Math.min(box.x + box.width, width) - x, height: Math.min(box.y + box.height, height) - y } });
}

async function records(page: Page, id: string): Promise<Record<string, Json>> {
  return page.evaluate(
    ([prefix]) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix!)).map((k) => [k.slice(prefix!.length), JSON.parse(localStorage.getItem(k)!)])),
    [`${PREFIX}project.${id}.`],
  );
}
const draftOf = async (page: Page, id: string): Promise<Json> => (await records(page, id)).drafts!.data.drafts.at(-1);
/** Everything the device stores, as text: what "nothing changed" is held to. */
const everything = (page: Page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]').first();
const authoring = (page: Page) => page.getByTestId("conversion-authoring");
/** The whole "From a screen" section: a group that lists nothing is not drawn, so what is no longer said is looked for here. */
const section = (page: Page) => page.getByTestId("conversion-details");
const fields = (page: Page) => page.getByTestId("data-fields");

async function openScreen(page: Page, id: string) {
  await page.getByTestId(`bw-screen-${id}`).click();
  await expect(page.getByTestId(`bw-screen-${id}`)).toHaveAttribute("aria-current", "true");
}
/** Convert the screen shown in Build, and open its draft's Inspector in Compositions. */
async function convert(page: Page) {
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(fields(page)).toBeVisible();
}
/** Select an element in Structure: the `nth` of those whose name matches. */
async function pick(page: Page, name: RegExp | string, nth = 0) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await expect(page.getByTestId("structure-tree")).toBeVisible();
  await page.getByTestId("structure-tree").getByRole("treeitem", { name, exact: typeof name === "string" }).nth(nth).click();
  await showInspector(page);
  await expect(page.getByTestId("element-inspector")).toBeVisible();
}
/** Remove the selected element with Structure's own tool. */
async function removeSelected(page: Page) {
  await page.getByTestId("tt-remove").click();
  await page.getByTestId("tt-remove-confirm").click();
  await expect(page.getByTestId("tt-remove-panel")).toHaveCount(0);
}
/** Back from an element to the composition's own Inspector, where its data fields are. */
async function back(page: Page) {
  await page.getByTestId("element-back").click();
  await expect(fields(page)).toBeVisible();
}
async function tab(page: Page, name: "design" | "examples" | "checks") {
  await page.getByTestId(`tab-${name}`).click();
  await expect(page.getByTestId(`tabpanel-${name}`)).toBeVisible();
}
async function runChecks(page: Page, expected: "pass" | "fail") {
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", expected, { timeout: 30_000 });
}

interface NewField {
  name: string;
  kind?: "text" | "number" | "boolean" | "list";
  example?: string | boolean;
  optional?: boolean;
  maxLength?: string;
  minimum?: string;
  maximum?: string;
  items?: Array<{ name: string; kind?: "text" | "number"; example?: string }>;
}
/** Fill the "Add a data field…" form. */
async function fillField(page: Page, f: NewField) {
  await page.getByTestId("add-data-field").click();
  const form = page.getByTestId("add-data-field-form");
  await expect(form).toBeVisible();
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.getByTestId("new-field-name").fill(f.name);
  if (f.kind && f.kind !== "text") await page.getByTestId("new-field-kind").selectOption(f.kind);
  if (f.maxLength) await page.getByTestId("new-field-maxLength").fill(f.maxLength);
  if (f.minimum) await page.getByTestId("new-field-minimum").fill(f.minimum);
  if (f.maximum) await page.getByTestId("new-field-maximum").fill(f.maximum);
  if (f.optional) await page.getByTestId("new-field-required").uncheck();
  if (f.kind === "list") {
    for (const [k, item] of (f.items ?? []).entries()) {
      if (k > 0) await page.getByTestId("new-field-item-add").click();
      await page.getByTestId(`new-field-item-${k}-name`).fill(item.name);
      if (item.kind === "number") await page.getByTestId(`new-field-item-${k}-kind`).selectOption("number");
      if (item.example !== undefined) await page.getByTestId(`new-field-item-${k}-example`).fill(item.example);
    }
  } else if (typeof f.example === "boolean") {
    if (f.example) await page.getByTestId("new-field-example").check();
  } else if (f.example !== undefined) await page.getByTestId("new-field-example").fill(f.example);
}
/** Declare a data field through the form; the form closes, the field is listed, and focus is back on the button. */
async function addField(page: Page, f: NewField, as: string) {
  await fillField(page, f);
  await page.getByTestId("new-field-add").click();
  await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
  await expect(page.getByTestId(`data-field-${as}`)).toBeVisible();
  await expect(page.getByTestId("add-data-field")).toBeFocused();
}
/** In the content editor of the selected element: replace what `slot` shows with the parts given, and apply. */
async function show(page: Page, slot: string, parts: Array<{ text: string } | { field: string }>) {
  const editor = page.getByTestId(`content-${slot}`);
  await expect(editor).toBeVisible();
  while ((await editor.getByRole("button", { name: /^Remove part/ }).count()) > 0) await editor.getByRole("button", { name: /^Remove part/ }).first().click();
  for (const [i, p] of parts.entries()) {
    if ("text" in p) {
      await page.getByTestId(`content-${slot}-add-text`).click();
      await page.getByTestId(`content-${slot}-text-${i}`).fill(p.text);
    } else {
      await page.getByTestId(`content-${slot}-add-field`).click();
      await page.getByTestId(`content-${slot}-field-${i}`).selectOption(p.field);
    }
  }
  await page.getByTestId(`content-${slot}-apply`).click();
  await expect(page.getByTestId("content-applied")).toBeVisible();
}

/** Astryx: a booking's record, with a heading, a line of facts, a status and one action. */
const BOOKING = (): Json => ({
  id: "ex.kept-booking",
  name: "Booking record",
  intent: "scheduling",
  prompt: "a booking's record",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "scheduling",
    root: {
      component: "card",
      children: [
        { component: "text", id: "heading", props: { type: "display-3" }, text: "Consultation for Ada Lovelace" },
        { component: "text", id: "summary", text: "3 people, Tuesday at 10:00." },
        { component: "badge", id: "status", props: { label: "Confirmed" } },
        { component: "button", id: "reschedule", props: { label: "Reschedule" } },
      ],
    },
  },
});
/** Astryx: three open slots written one by one, each a card with its time and how many places are left. */
const SLOTS = (): Json => ({
  id: "ex.kept-slots",
  name: "Open slots",
  intent: "scheduling",
  prompt: "the open slots",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "scheduling",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Open slots" },
        ...[["Tuesday 10:00", "2 left"], ["Wednesday 14:00", "5 left"], ["Friday 09:30", "1 left"]].map(([time, left]) => ({ component: "card", children: [{ component: "text", text: time }, { component: "badge", props: { label: left } }] })),
      ],
    },
  },
});
/** shadcn/ui: three notices written one by one, each an alert with a title and a line. */
const NOTICES = (): Json => ({
  id: "ex.kept-notices",
  name: "Account notices",
  intent: "status-feedback",
  prompt: "the account's notices",
  surface: {
    dspackSurface: "0.1",
    system: "shadcn/ui",
    intent: "status-feedback",
    root: {
      component: "card",
      children: [
        { component: "card-header", children: [{ component: "card-title", text: "Account notices" }, { component: "card-description", text: "What needs your attention." }] },
        {
          component: "card-content",
          children: [["Card expiring", "Update it before March."], ["Invoice ready", "February is ready to download."], ["Plan changed", "You are on Team now."]].map(([title, detail]) => ({ component: "alert", children: [{ component: "alert-title", text: title }, { component: "alert-description", text: detail }] })),
        },
      ],
    },
  },
});
/** shadcn/ui: a text field, a switch and two buttons, each with its own id (A3's own settings screen). */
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
const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");

/** A project on `source` holding one kept screen, converted, with its draft's Inspector open. Returns the project's id. */
async function converted(page: Page, name: string, source: "astryx" | "shadcn", kept: Json): Promise<string> {
  await start(page);
  const id = await newProject(page, name, source);
  await seed(page, id, { screens: [kept] });
  await openScreen(page, String(kept.id));
  await convert(page);
  return id;
}

const TYPED_UNSENT = "No action sends what is typed in “Your name” and “Email address”. Choose what an action sends in Compositions, or leave them if they are not meant to be sent.";
const NO_DATA = "Every text is fixed, as it was kept. To let an agent fill some of it, add a data field in Compositions, then choose it for the text it fills. Text that should stay the same needs nothing.";
const unshown = (name: string) => `The data field “${name}” is not shown anywhere yet. Select the text it should fill and choose it under “What it shows”, or remove the field.`;

/* ------------------------------------------ A: a converted screen ------------------------------------------ */

test.describe("A4: data fields and bindings", () => {
  test("A1: a screen kept in Build is converted, a text field is declared by keyboard and bound, its example changes the canvas, and a second field is bound on its own", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.signup-basic", "data-collection", "astryx");
    const id = await newProject(page, "A4 signup", "astryx");

    // Keep a screen in Build (its answer is scripted by the test; no model is called), and convert it.
    await askForScreen(page, "a signup form asking for name and email");
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await keepDraft(page);
    const [kept] = await storedScreens(page, id);
    await expect(page.getByTestId("bw-reuse")).toBeVisible();
    await page.getByTestId("bw-make-composition").click();
    await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
    await expect(page.getByTestId("bw-convert-authoring")).toContainText(NO_DATA);
    await shot(page, "a1-01-convert-dialog", page.getByTestId("bw-convert"));
    await page.getByTestId("bw-convert-make").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await showInspector(page);

    // A converted draft with no data: the entry point, and what is left to author.
    await expect(page.getByTestId("no-data-fields")).toHaveText("No data fields yet, so every text here is fixed. Add one, then select the text it should fill and choose it under “What it shows”.");
    await expect(authoring(page)).toContainText(NO_DATA);
    await expect(authoring(page)).toContainText(TYPED_UNSENT);
    await expect(canvas(page)).toContainText("Create your account");
    await page.getByTestId("add-data-field").scrollIntoViewIfNeeded();
    await shot(page, "a1-02-draft-no-data");

    // Declare a text field by keyboard alone.
    const template = JSON.stringify((await draftOf(page, id)).states);
    await page.getByTestId("add-data-field").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("new-field-name")).toBeFocused();
    await page.keyboard.type("Headline");
    await expect(page.getByTestId("new-field-kept-as")).toHaveText("For example “Customer name”. An agent supplies it as “headline”.");
    await page.keyboard.press("Tab"); // what it holds: Text
    await expect(page.getByTestId("new-field-kind")).toBeFocused();
    await page.keyboard.press("Tab"); // longest
    await page.keyboard.press("Tab"); // always supplied
    await expect(page.getByTestId("new-field-required")).toBeFocused();
    await page.keyboard.press("Tab"); // example value
    await expect(page.getByTestId("new-field-example")).toBeFocused();
    // A field that is always supplied needs its example value: refused in place, and nothing is made up.
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("new-field-error")).toHaveText("Not added: Give an example value. This field is always supplied, so this composition’s example needs one.");
    expect((await draftOf(page, id)).data).toEqual([]);
    await shot(page, "a1-03-example-needed", page.getByTestId("add-data-field-form"));
    await page.keyboard.type("Welcome back, Ada");
    await shot(page, "a1-04-add-field-form", page.getByTestId("add-data-field-form"));
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
    await expect(page.getByTestId("add-data-field")).toBeFocused();
    await expect(page.getByTestId("data-fields-said")).toHaveText("“Headline” was added. Select the text it should fill and choose it under “What it shows”. The checks need to run again.");

    // Declared, with its example value in the example, and the template untouched.
    let draft = await draftOf(page, id);
    expect(draft.data).toEqual([{ name: "headline", type: "string", required: true, minLength: 1, maxLength: 80 }]);
    expect(draft.scenarios.map((s: Json) => s.data)).toEqual([{ headline: "Welcome back, Ada" }]);
    expect(JSON.stringify(draft.states)).toBe(template);
    await expect(page.getByTestId("data-field-headline")).toContainText("Text, up to 80 characters");
    await expect(page.getByTestId("data-field-headline-unused")).toHaveText("Not shown anywhere yet. Select the text it should fill and choose it under “What it shows”.");
    await expect(authoring(page)).toContainText(unshown("Headline"));
    await expect(section(page)).not.toContainText("Every text is fixed");
    await expect(authoring(page)).toContainText(TYPED_UNSENT);
    await page.getByTestId("data-field-headline").scrollIntoViewIfNeeded();
    await shot(page, "a1-05-declared-not-shown");

    // The example form has it.
    await tab(page, "examples");
    await expect(page.getByTestId("data-headline")).toHaveValue("Welcome back, Ada");
    await tab(page, "design");

    // Bind the title's fixed text to it, in the template editor that was already there.
    await pick(page, /Create your account/);
    await expect(page.getByTestId("content-text-kind-0")).toHaveText("Fixed text");
    await expect(page.getByTestId("content-text-text-0")).toHaveValue("Create your account");
    await shot(page, "a1-06-fixed-text", page.getByTestId("element-inspector"));
    await show(page, "text", [{ field: "headline" }]);
    await expect(page.getByTestId("content-text-kind-0")).toHaveText("Data field");
    await expect(canvas(page)).toContainText("Welcome back, Ada");
    await expect(canvas(page)).not.toContainText("Create your account");
    await shot(page, "a1-07-bound");
    draft = await draftOf(page, id);
    // Only the title's text changed: every other part, id, prop and declaration is as the screen was kept.
    expect(JSON.stringify(draft.states).replace('{"$prop":"headline"}', '"Create your account"')).toBe(template);
    expect(draft.states[0].template).not.toEqual((kept!.surface as Json).root);
    expect(draft.actions.map((a: Json) => a.name)).toEqual(["submit"]);

    // Change the example's value: the same design draws the new value.
    await back(page);
    await expect(page.getByTestId("data-field-headline-uses")).toContainText("Used by: the text of the text “title”.");
    await expect(section(page)).not.toContainText("“Headline”");
    await tab(page, "examples");
    await page.getByTestId("data-headline").fill("Good morning, Grace");
    await expect(canvas(page)).toContainText("Good morning, Grace");
    await expect(canvas(page)).not.toContainText("Welcome back, Ada");
    await shot(page, "a1-08-example-changed");
    expect(JSON.stringify((await draftOf(page, id)).states)).toBe(JSON.stringify(draft.states));

    // A second field, added and bound on its own; the first is untouched, and unrelated guidance stays.
    await tab(page, "design");
    await addField(page, { name: "Invited by", example: "Katherine Johnson" }, "invitedBy");
    await expect(authoring(page)).toContainText(unshown("Invited by"));
    await expect(section(page)).not.toContainText("“Headline”");
    await expect(authoring(page)).toContainText(TYPED_UNSENT);
    await shot(page, "a1-09-second-field-partial", page.getByTestId("conversion-section"));
    await pick(page, /Name and email is all it takes/);
    await show(page, "text", [{ text: "Invited by " }, { field: "invitedBy" }, { text: "." }]);
    await expect(canvas(page)).toContainText("Invited by Katherine Johnson.");
    await expect(canvas(page)).toContainText("Good morning, Grace");
    await back(page);
    await expect(section(page)).not.toContainText("is not shown anywhere yet");
    // Binding both fields resolves nothing else: what is typed is still sent by no action.
    await expect(authoring(page)).toContainText(TYPED_UNSENT);
    await shot(page, "a1-10-both-bound");
    draft = await draftOf(page, id);
    expect(draft.data.map((d: Json) => d.name)).toEqual(["headline", "invitedBy"]);
    expect(draft.scenarios[0].data).toEqual({ headline: "Good morning, Grace", invitedBy: "Katherine Johnson" });
    // What a person types is still declared as it was: data fields are not typed fields, and fill none.
    expect(draft.inputs.map((i: Json) => i.node)).toEqual(["name-input", "email-input"]);

    // The screen in Build is exactly as it was kept.
    expect(await storedScreens(page, id)).toEqual([kept]);
    // Its checks run as any draft's do.
    await runChecks(page, "pass");
    expect(version()).toMatch(/^(0\.9\.1|1\.0)$/);
  });
  test("A2: a shadcn/ui screen: a card's title and description are bound to declared fields; what is drawn but not sent stays listed", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 settings", "shadcn", SETTINGS());
    const template = JSON.stringify((await draftOf(page, id)).states);
    const notSent = page.getByTestId("conversion-not-sent");
    await expect(notSent).toContainText("Send the digest");
    await expect(authoring(page)).toContainText(NO_DATA);

    await addField(page, { name: "Digest name", example: "Monthly summary" }, "digestName");
    await addField(page, { name: "Recipients", kind: "number", example: "14", minimum: "0", maximum: "500" }, "recipients");
    await expect(page.getByTestId("data-field-recipients")).toContainText("Number, 0 to 500");
    await pick(page, /Weekly digest/);
    await expect(page.getByTestId("content-text-kind-0")).toHaveText("Fixed text");
    await show(page, "text", [{ field: "digestName" }]);
    await expect(canvas(page)).toContainText("Monthly summary");
    await expect(canvas(page)).not.toContainText("Weekly digest");
    // A number beside fixed text: drawn as its digits.
    await pick(page, /Where it goes/);
    await show(page, "text", [{ text: "Sent to " }, { field: "recipients" }, { text: " people." }]);
    await expect(canvas(page)).toContainText("Sent to 14 people.");
    await shot(page, "a2-01-shadcn-bound");

    const draft = await draftOf(page, id);
    expect(JSON.stringify(draft.states).replace('{"$prop":"digestName"}', '"Weekly digest"').replace('{"$concat":["Sent to ",{"$prop":"recipients"}," people."]}', '"Where it goes, and whether it is sent."')).toBe(template);
    await back(page);
    await expect(section(page)).not.toContainText("is not shown anywhere yet");
    await expect(notSent).toContainText("Send the digest");
    // Another value, the same design.
    await tab(page, "examples");
    await page.getByTestId("data-digestName").fill("Quarterly review");
    await page.getByTestId("data-recipients").fill("230");
    await expect(canvas(page)).toContainText("Quarterly review");
    await expect(canvas(page)).toContainText("Sent to 230 people.");
    await runChecks(page, "pass");
  });

  /* ------------------------------------------ B: a reusable record ------------------------------------------ */

  test("B: a reusable record: fields of each type, two examples drawn by one design, a used field kept, an unused one removed, then checks, approval and a new draft", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 booking", "astryx", BOOKING());

    await addField(page, { name: "Customer name", example: "Ada Lovelace" }, "customerName");
    await addField(page, { name: "Guests", kind: "number", example: "3", minimum: "1", maximum: "99" }, "guests");
    await addField(page, { name: "Status", example: "Confirmed", maxLength: "20" }, "status");
    await addField(page, { name: "Reminder sent", kind: "boolean", example: true }, "reminderSent");
    await expect(page.getByTestId("data-field-reminderSent")).toContainText("True or false");
    await expect(page.getByTestId("data-field-reminderSent-unused")).toHaveText("Not used yet. Text cannot show it; an action can send it, under “When pressed”.");
    await expect(authoring(page)).toContainText("The data field “Reminder sent” is true or false, and nothing uses it yet. Text cannot show it; an action can send it, under “When pressed”.");
    await shot(page, "b-01-four-fields", page.getByTestId("data-fields"));

    // Bind three of them to text that was fixed.
    await pick(page, /Consultation for Ada Lovelace/);
    // A true-or-false field is not offered for text.
    await page.getByTestId("content-text-add-field").click();
    await expect(page.getByTestId("content-text-field-1").locator("option")).toHaveText(["Customer name (data)", "Guests (data)", "Status (data)"]);
    await show(page, "text", [{ text: "Consultation for " }, { field: "customerName" }]);
    await pick(page, /3 people, Tuesday at 10:00/);
    await show(page, "text", [{ field: "guests" }, { text: " people, Tuesday at 10:00." }]);
    await pick(page, /Confirmed/);
    await show(page, "label", [{ field: "status" }]);
    // The true-or-false field is sent by the existing action.
    await pick(page, /Reschedule/);
    await page.getByTestId("payload-add").click();
    await page.getByTestId("payload-new-key").fill("reminderSent");
    await page.getByTestId("payload-new-source").selectOption("field:reminderSent");
    await page.getByTestId("payload-new-add").click();
    await expect(page.getByTestId("payload-reminderSent")).toBeVisible();
    await back(page);
    await expect(section(page)).not.toContainText("data field");
    await expect(page.getByTestId("data-field-reminderSent-uses")).toContainText("Used by: what the action on “reschedule” sends.");
    await expect(canvas(page)).toContainText("Consultation for Ada Lovelace");
    await expect(canvas(page)).toContainText("3 people, Tuesday at 10:00.");
    const design = JSON.stringify((await draftOf(page, id)).states);

    // A second example: other values, the same design.
    await tab(page, "examples");
    await page.getByTestId("add-example").click();
    await page.getByTestId("edit-example-title").fill("A large group");
    await page.getByTestId("data-customerName").fill("Grace Hopper");
    await page.getByTestId("data-guests").fill("12");
    await page.getByTestId("data-status").fill("Waiting");
    await page.getByTestId("data-reminderSent").uncheck();
    await expect(canvas(page)).toContainText("Consultation for Grace Hopper");
    await expect(canvas(page)).toContainText("12 people, Tuesday at 10:00.");
    await expect(canvas(page)).toContainText("Waiting");
    await expect(canvas(page)).not.toContainText("Ada Lovelace");
    await shot(page, "b-02-second-example");
    let draft = await draftOf(page, id);
    expect(draft.scenarios.map((s: Json) => s.data)).toEqual([
      { customerName: "Ada Lovelace", guests: 3, status: "Confirmed", reminderSent: true },
      { customerName: "Grace Hopper", guests: 12, status: "Waiting", reminderSent: false },
    ]);
    // The first example again: the first values, drawn by the same template.
    await page.getByTestId(`example-${draft.scenarios[0].id}`).click();
    await expect(canvas(page)).toContainText("Consultation for Ada Lovelace");
    await expect(canvas(page)).toContainText("Confirmed");
    await shot(page, "b-03-first-example");
    expect(JSON.stringify((await draftOf(page, id)).states)).toBe(design);
    // A value outside what the field allows is said by the example's own checks; nothing draws it as if it fitted.
    await page.getByTestId("data-guests").fill("500");
    await expect(page.getByTestId("example-issues")).toContainText("Guests: must be at most 99");
    await tab(page, "design");
    await expect(page.getByTestId("conversion-approval")).toContainText("The example “As kept from Build” does not fit the data fields: Guests: must be at most 99. Set its values in Examples; its checks cannot pass until they fit.");
    await shot(page, "b-04-example-does-not-fit", page.getByTestId("conversion-section"));
    await tab(page, "examples");
    await page.getByTestId("data-guests").fill("3");
    await expect(page.getByTestId("example-issues")).toHaveCount(0);
    await tab(page, "design");
    await expect(page.getByTestId("conversion-approval")).toHaveCount(0);

    // A field in use is not removed: what uses it is named, and nothing changes.
    const before = await everything(page);
    await page.getByTestId("data-field-customerName-remove").click();
    const refusal = page.getByTestId("data-field-customerName-refusal");
    await expect(refusal).toHaveText("“Customer name” is still used, so it was not removed. It is read by: the text of the text “heading”. Select each one and choose other text under “What it shows”. Then remove the field.");
    await expect(refusal).toHaveAttribute("role", "alert");
    await expect(page.getByTestId("data-field-customerName-confirm")).toHaveCount(0);
    expect(await everything(page)).toBe(before);
    await page.getByTestId("data-field-customerName").scrollIntoViewIfNeeded();
    await shot(page, "b-05-removal-refused", page.getByTestId("data-fields"));
    // The place it names can be opened from the list.
    await page.getByTestId("data-field-customerName-uses").getByRole("button", { name: "the text of the text “heading”" }).click();
    await expect(page.getByTestId("element-title")).toContainText("Text");
    await expect(page.getByTestId("content-text-kind-1")).toHaveText("Data field");
    await back(page);

    // An unused field is removed, after it is asked; keeping it changes nothing.
    await addField(page, { name: "Room note", optional: true }, "roomNote");
    draft = await draftOf(page, id);
    expect(draft.data.at(-1)).toEqual({ name: "roomNote", type: "string", minLength: 1, maxLength: 80 });
    expect(draft.scenarios.every((s: Json) => !("roomNote" in s.data))).toBe(true);
    const withNote = await everything(page);
    await page.getByTestId("data-field-roomNote-remove").click();
    await expect(page.getByTestId("data-field-roomNote-confirm")).toContainText("Remove “Room note”? Its value is removed from each of the 2 examples too.");
    await expect(page.getByTestId("data-field-roomNote-keep")).toBeFocused();
    await shot(page, "b-06-remove-asked", page.getByTestId("data-fields"));
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("data-field-roomNote-confirm")).toHaveCount(0);
    await expect(page.getByTestId("data-field-roomNote-remove")).toBeFocused();
    expect(await everything(page)).toBe(withNote);
    await page.getByTestId("data-field-roomNote-remove").click();
    await page.getByTestId("data-field-roomNote-remove-confirm").click();
    await expect(page.getByTestId("data-field-roomNote")).toHaveCount(0);
    await expect(page.getByTestId("data-fields-said")).toHaveText("“Room note” was removed, with its value in each example. The checks need to run again.");
    await expect(page.getByTestId("add-data-field")).toBeFocused();
    draft = await draftOf(page, id);
    expect(draft.data.map((d: Json) => d.name)).toEqual(["customerName", "guests", "status", "reminderSent"]);
    expect(JSON.stringify(draft.states)).toBe(design);

    // The same checks and the same approval as any draft: nothing is approved until it is asked.
    await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-checks", "pass");
    await runChecks(page, "pass");
    await page.getByTestId("draft-approve").click();
    await expect(page.getByTestId("approve-confirm")).toBeVisible();
    await shot(page, "b-07-approve-dialog", page.getByTestId("approve-confirm"));
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    // An approved version offers no data authoring: its fields are read, not edited.
    await showInspector(page);
    await expect(page.getByTestId("add-data-field")).toHaveCount(0);
    await expect(page.getByTestId("data-fields")).toHaveCount(0);
    await expect(page.getByTestId("tabpanel-design")).toContainText("Customer name");
    await shot(page, "b-08-approved-read-only");
    const approved = await records(page, id);
    const others = (r: Record<string, Json>) => JSON.stringify(Object.entries(r).filter(([k]) => k !== "drafts").sort());

    // A new draft from it takes a new field; the approved version and every other record are byte for byte as they were.
    await createDraft(page);
    await showInspector(page);
    await expect(fields(page)).toBeVisible();
    const afterDraft = others(await records(page, id));
    await addField(page, { name: "Meeting room", example: "Room 4" }, "meetingRoom");
    const now = await records(page, id);
    expect(others(now)).toBe(afterDraft);
    // The approved version itself, and the record of its approval, byte for byte.
    expect(JSON.stringify(approved.versions)).toContain('"status":"approved"');
    expect(JSON.stringify(approved.versions)).toContain('"customerName"');
    expect(approved.approvals).toBeTruthy();
    expect(JSON.stringify(now.versions)).toBe(JSON.stringify(approved.versions));
    expect(JSON.stringify(now.approvals)).toBe(JSON.stringify(approved.approvals));
    expect(now.drafts!.data.drafts.at(-1).version).toBe(2);
    expect(now.drafts!.data.drafts.at(-1).data.map((d: Json) => d.name)).toContain("meetingRoom");
    // The approval did not come with it: the new draft is unchecked and not approved.
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-checks", "pass");
    await shot(page, "b-09-new-draft-unapproved");
  });

  /* ------------------------------------------ C: repeated content ------------------------------------------ */

  test("C1: rows written one by one (Astryx): a list is declared, one row is repeated for it and reads each item, and the list's items decide the rows", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 slots", "astryx", SLOTS());
    const rows = "Rows drawn one by one: 3 cards. To draw one for each item of a list instead, add a List data field, select one row and choose “Repeat for each item”, then remove the other rows.";
    await expect(authoring(page)).toContainText(rows);

    // Before any list: the control says what it needs.
    await pick(page, "Card", 1);
    await expect(page.getByTestId("repeat-no-lists")).toHaveText("To draw this card once for each item of a list, first add a data field that holds a List of items, under Details, “Data fields”.");
    await back(page);

    // Declare the list, with its first item.
    await fillField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }, { name: "Left", kind: "number", example: "2" }] });
    await shot(page, "c1-01-list-form", page.getByTestId("add-data-field-form"));
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-slots")).toContainText("List of items, up to 20. Each item has: Time (text), Left (number)");
    await expect(page.getByTestId("data-fields-said")).toHaveText("The list “Slots” was added. Select one row and choose “Repeat for each item”, then choose each item’s fields for its text. The checks need to run again.");
    let draft = await draftOf(page, id);
    expect(draft.data).toEqual([{ name: "slots", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "time", type: "string", required: true, minLength: 1, maxLength: 80 }, { name: "left", type: "integer", required: true, minimum: 0, maximum: 1000000 }] } }]);
    expect(draft.scenarios[0].data).toEqual({ slots: [{ time: "Tuesday 10:00", left: 2 }] });
    await expect(authoring(page)).toContainText("The list “Slots” does not repeat anything yet. Select one row, choose “Repeat for each item”, then choose the item’s fields for the row’s text.");
    await expect(authoring(page)).toContainText(rows);

    // Repeat the first row for each slot. The row is kept exactly as it was designed.
    const row = JSON.stringify(draft.states[0].template.children[1]);
    await pick(page, "Card", 1);
    await expect(page.getByTestId("repeat-list").locator("option")).toHaveText(["Slots"]);
    await shot(page, "c1-02-repeat-control", page.getByTestId("element-inspector"));
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot in slots");
    await expect(page.getByTestId("element-repeat")).toContainText("Its text can show each slot’s own fields: choose them under “What it shows”.");
    await expect(page.getByTestId("repeat-control")).toHaveCount(0);
    draft = await draftOf(page, id);
    expect(JSON.stringify(draft.states[0].template.children[1])).toBe(JSON.stringify({ $each: "slots", as: "slot", children: [JSON.parse(row)] }));
    await back(page);
    await expect(authoring(page)).toContainText("Nothing reads “Time” and “Left” of each item of “Slots” yet. Choose them for text inside the repeated row, or leave them if they are not meant to be shown.");
    await expect(page.getByTestId("data-field-slots-unread")).toHaveText("Not read from each item yet: Time, Left.");

    // Inside the row, each item's fields are offered, and the composition's.
    await pick(page, /Tuesday 10:00/);
    await page.getByTestId("content-text-add-field").click();
    await expect(page.getByTestId("content-text-field-1").locator("option")).toHaveText(["Slot time (each slot)", "Slot left (each slot)"]);
    await show(page, "text", [{ field: "slot.time" }]);
    await pick(page, /2 left/);
    await show(page, "label", [{ field: "slot.left" }, { text: " left" }]);
    await shot(page, "c1-03-item-fields-bound");
    // Outside the row, an item's fields are not offered.
    await pick(page, /Open slots/);
    await expect(page.getByTestId("content-text-no-fields")).toBeVisible();
    await expect(page.getByTestId("content-text-add-field")).toBeDisabled();

    // The other rows, still written one by one, are removed by the designer; nothing removed them.
    await back(page);
    await expect(authoring(page)).toContainText("Rows drawn one by one: 2 cards.");
    await expect(section(page)).not.toContainText("“Slots”");
    // In Structure: the outermost card, the repeated row, then the two rows still written one by one.
    for (const gone of ["Wednesday 14:00", "Friday 09:30"]) {
      await pick(page, "Card", 2);
      await removeSelected(page);
      await expect(page.getByTestId("structure-tree")).not.toContainText(gone);
    }
    await page.getByTestId("structure-tree").getByRole("treeitem").first().click();
    await back(page);
    await expect(section(page)).not.toContainText("Rows drawn one by one");
    await expect(canvas(page)).toContainText("Tuesday 10:00");
    await expect(canvas(page)).toContainText("2 left");
    await expect(canvas(page)).not.toContainText("Wednesday 14:00");

    // The list's items decide the rows: several, then one, then none.
    await tab(page, "examples");
    await page.getByTestId("data-slots-add").click();
    await page.getByTestId("data-slots-1-time").fill("Wednesday 14:00 (moved)");
    await page.getByTestId("data-slots-1-left").fill("5");
    await page.getByTestId("data-slots-add").click();
    await page.getByTestId("data-slots-2-time").fill("Friday 09:30 (new)");
    await page.getByTestId("data-slots-2-left").fill("1");
    for (const said of ["Tuesday 10:00", "2 left", "Wednesday 14:00 (moved)", "5 left", "Friday 09:30 (new)", "1 left"]) await expect(canvas(page)).toContainText(said);
    await shot(page, "c1-04-three-items");
    await runChecks(page, "pass");
    await page.getByTestId("data-slots-2-remove").click();
    await page.getByTestId("data-slots-1-remove").click();
    await expect(canvas(page)).toContainText("Tuesday 10:00");
    await expect(canvas(page)).not.toContainText("Wednesday 14:00 (moved)");
    await page.getByTestId("data-slots-0-remove").click();
    await expect(canvas(page)).toContainText("Open slots");
    await expect(canvas(page)).not.toContainText("left");
    await shot(page, "c1-05-no-items");
    await runChecks(page, "pass");
    // An item that does not fit its fields is said by the example's own checks.
    await page.getByTestId("data-slots-add").click();
    await expect(page.getByTestId("example-issues")).toContainText("Slots, item 1, time: is empty; it needs some text");
    await page.getByTestId("data-slots-0-time").fill("Monday 16:00");

    // The list is in use: it is not removed, and the repeat is named.
    await tab(page, "design");
    await page.getByTestId("data-field-slots-remove").click();
    await expect(page.getByTestId("data-field-slots-refusal")).toContainText("“Slots” is still used, so it was not removed.");
    await expect(page.getByTestId("data-field-slots-refusal")).toContainText("a repeat (what is inside it is drawn once for each item)");
    await page.getByTestId("data-field-slots").scrollIntoViewIfNeeded();
    await shot(page, "c1-06-list-removal-refused", page.getByTestId("data-fields"));
    draft = await draftOf(page, id);
    expect(draft.states[0].template.children).toHaveLength(2);
  });

  test("C2: rows written one by one (shadcn/ui): an alert is repeated for a declared list, and its title and line read each item", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 notices", "shadcn", NOTICES());
    await expect(authoring(page)).toContainText("Rows drawn one by one: 3 alerts. To draw one for each item of a list instead, add a List data field, select one row and choose “Repeat for each item”, then remove the other rows.");
    await addField(page, { name: "Notices", kind: "list", items: [{ name: "Title", example: "Card expiring" }, { name: "Detail", example: "Update it before March." }] }, "notices");
    await pick(page, "Alert", 0);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each notice in notices");
    await pick(page, /Card expiring/);
    await show(page, "text", [{ field: "notice.title" }]);
    await pick(page, /Update it before March/);
    await show(page, "text", [{ field: "notice.detail" }]);
    // In Structure: the repeated alert, then the two still written one by one.
    for (const title of ["Invoice ready", "Plan changed"]) {
      await pick(page, "Alert", 1);
      await removeSelected(page);
      await expect(page.getByTestId("structure-tree")).not.toContainText(title);
    }
    await page.getByTestId("structure-tree").getByRole("treeitem").first().click();
    await back(page);
    await expect(section(page)).not.toContainText("Rows drawn one by one");
    await expect(section(page)).not.toContainText("“Notices”");
    const draft = await draftOf(page, id);
    const content = draft.states[0].template.children[1].children;
    expect(content).toEqual([{ $each: "notices", as: "notice", children: [{ component: "alert", children: [{ component: "alert-title", text: { $prop: "notice.title" } }, { component: "alert-description", text: { $prop: "notice.detail" } }] }] }]);
    await tab(page, "examples");
    await page.getByTestId("data-notices-add").click();
    await page.getByTestId("data-notices-1-title").fill("Invoice ready");
    await page.getByTestId("data-notices-1-detail").fill("February is ready to download.");
    for (const said of ["Card expiring", "Update it before March.", "Invoice ready", "February is ready to download."]) await expect(canvas(page)).toContainText(said);
    await expect(canvas(page)).not.toContainText("Plan changed");
    await shot(page, "c2-01-shadcn-repeat");
    await runChecks(page, "pass");
  });

  /* ------------------------------------------ D: what is refused ------------------------------------------ */

  test("D: refusals are said in place and change nothing; Cancel and Escape change nothing; text takes no true-or-false field; an action's button is not repeated", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 refusals", "astryx", SIGNUP());
    const start0 = await everything(page);
    const error = page.getByTestId("new-field-error");
    const tryAdd = async (f: NewField, said: string | RegExp) => {
      await fillField(page, f);
      await page.getByTestId("new-field-add").click();
      await expect(error).toHaveText(said);
      await expect(error).toHaveAttribute("role", "alert");
      await expect(page.getByTestId("add-data-field-form")).toBeVisible();
    };
    const cancel = async () => {
      await page.getByTestId("new-field-cancel").click();
      await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
      await expect(page.getByTestId("add-data-field")).toBeFocused();
    };

    await tryAdd({ name: "   ", example: "x" }, "Not added: Give the field a name: what you would call it, for example “Customer name”.");
    await cancel();
    await tryAdd({ name: "Version", example: "x" }, "Not added: “version” is a name the runtime keeps for itself; choose another.");
    await cancel();
    await tryAdd({ name: "Tagline", example: "Far too long for it", maxLength: "5" }, "Not added: The example value does not fit the field: Tagline: is longer than 5 characters.");
    await shot(page, "d-01-value-does-not-fit", page.getByTestId("add-data-field-form"));
    await cancel();
    await tryAdd({ name: "Seats", kind: "number", example: "5000", minimum: "0", maximum: "100" }, "Not added: The example value does not fit the field: Seats: must be at most 100.");
    await cancel();
    await tryAdd({ name: "Seats", kind: "number", example: "5", minimum: "10", maximum: "1" }, "Not added: The field’s smallest value is larger than its largest.");
    await cancel();
    await tryAdd({ name: "Plans", kind: "list", items: [{ name: "" }] }, "Not added: Give each item field a name, for example “Name”.");
    await cancel();
    await tryAdd({ name: "Plans", kind: "list", items: [{ name: "Label" }, { name: "label" }] }, "Not added: The list’s items have two fields called “Label”. Give one another name.");
    await cancel();
    // Nothing above changed anything the device stores.
    expect(await everything(page)).toBe(start0);

    // Escape closes the form and gives focus back; nothing is declared.
    await fillField(page, { name: "Headline", example: "Welcome" });
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
    await expect(page.getByTestId("add-data-field")).toBeFocused();
    expect(await everything(page)).toBe(start0);

    // A name already taken, once it is.
    await addField(page, { name: "Headline", example: "Welcome" }, "headline");
    await tryAdd({ name: "headline", example: "Again" }, "Not added: This composition already has a data field called “Headline”. Give this one another name.");
    await cancel();

    // A number alone is shown as its digits; a true-or-false field is not offered for text.
    await addField(page, { name: "Seats", kind: "number", example: "42", minimum: "0", maximum: "500" }, "seats");
    await addField(page, { name: "Invited", kind: "boolean", example: true }, "invited");
    await pick(page, /Create your account/);
    await page.getByTestId("content-text-add-field").click();
    await expect(page.getByTestId("content-text-field-1").locator("option")).toHaveText(["Headline (data)", "Seats (data)"]);
    await show(page, "text", [{ field: "seats" }]);
    await expect(canvas(page)).toContainText("42");
    expect((await draftOf(page, id)).states[0].template.children[0].text).toEqual({ $concat: [{ $prop: "seats" }] });
    await runChecks(page, "pass");

    // An element with a declared action, or a typed field, is not repeated behind the designer's back.
    await back(page);
    await addField(page, { name: "Plans", kind: "list", items: [{ name: "Label", example: "Basic" }] }, "plans");
    // Held to the project's own records, apart from which panel is open (selecting an element opens the Inspector).
    const kept = async () => JSON.stringify(Object.entries(await records(page, id)).filter(([k]) => k !== "library").sort());
    const before = await kept();
    await pick(page, /Create account/);
    await page.getByTestId("repeat-apply").click();
    // A4 review S1: said as not supported yet; no step that removes an action's declaration is offered.
    await expect(page.getByTestId("repeat-error")).toContainText("Not repeated: This element is a button (“Create account”) with a declared action. Repeating elements with declared actions is not supported here yet.");
    await expect(page.getByTestId("repeat-error")).not.toContainText("declaration first");
    await shot(page, "d-02-repeat-refused", page.getByTestId("element-inspector"));
    await pick(page, /Your name/);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("repeat-error")).toContainText("a typed field holds one value, so it cannot be repeated for each item");
    expect(await kept()).toBe(before);
    // The outermost element offers no repeat.
    await page.getByTestId("structure-tree").getByRole("treeitem").first().click();
    await expect(page.getByTestId("element-inspector")).toBeVisible();
    await expect(page.getByTestId("repeat-control")).toHaveCount(0);
  });

  /* ------------------------------------------ E: persistence, undo, discard ------------------------------------------ */

  test("E: a declared and bound field is there after a reload; a binding is undone and redone; a redo that would read a removed field is refused; discard removes the draft", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 undo", "astryx", SIGNUP());
    const screens = await storedScreens(page, id);
    await addField(page, { name: "Headline", example: "Welcome back, Ada" }, "headline");
    await pick(page, /Create your account/);
    await show(page, "text", [{ field: "headline" }]);
    await expect(canvas(page)).toContainText("Welcome back, Ada");
    const bound = JSON.stringify(await draftOf(page, id));

    // After a reload: the same draft, the same field, the same binding.
    await page.reload();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await showInspector(page);
    await expect(page.getByTestId("data-field-headline-uses")).toContainText("Used by: the text of the text “title”.");
    await expect(canvas(page)).toContainText("Welcome back, Ada");
    expect(JSON.stringify(await draftOf(page, id))).toBe(bound);

    // Undo history is for this session's element edits: bind again, then undo and redo it.
    await pick(page, /headline/);
    await show(page, "text", [{ text: "Hello, " }, { field: "headline" }]);
    await expect(canvas(page)).toContainText("Hello, Welcome back, Ada");
    await page.getByTestId("tt-undo").click();
    await expect(canvas(page)).not.toContainText("Hello, Welcome back, Ada");
    expect(JSON.stringify(await draftOf(page, id))).toBe(bound);
    await page.getByTestId("tt-redo").click();
    await expect(canvas(page)).toContainText("Hello, Welcome back, Ada");
    // The field is declared either way: declaring a field is not an undo step.
    expect((await draftOf(page, id)).data.map((d: Json) => d.name)).toEqual(["headline"]);

    // Fixed text again; remove the field; undo would bring back a binding to it: refused, and nothing changes.
    await pick(page, /headline/);
    await show(page, "text", [{ text: "Create your account" }]);
    await back(page);
    await page.getByTestId("data-field-headline-remove").click();
    await page.getByTestId("data-field-headline-remove-confirm").click();
    await expect(page.getByTestId("no-data-fields")).toBeVisible();
    const removed = JSON.stringify(await draftOf(page, id));
    expect(JSON.parse(removed).scenarios[0].data).toEqual({});
    await page.getByTestId("tt-undo").click();
    await expect(page.getByTestId("tt-status")).toContainText("Undo is no longer possible");
    await expect(page.getByTestId("tt-status")).toContainText("“headline” is not a data field of this composition");
    await shot(page, "e-01-undo-refused");
    expect(JSON.stringify(await draftOf(page, id))).toBe(removed);
    await expect(canvas(page)).toContainText("Create your account");

    // Discarding the draft removes it and its note of where it came from; the screen in Build is as it was.
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    await page.getByTestId("discard-confirm-button").click();
    await expect(page.getByTestId("discard-confirm")).toHaveCount(0);
    const after = await records(page, id);
    expect(after.drafts?.data.drafts ?? []).toEqual([]);
    expect(after.conversions?.data.converted ?? []).toEqual([]);
    expect(await storedScreens(page, id)).toEqual(screens);
  });

  /* ------------------------------------------ F: phone, keyboard, axe ------------------------------------------ */

  test("F: on a phone and by keyboard the authoring controls are reached, fit, and have no axe finding; on a desktop the Inspector has none either", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    const id = await newProject(page, "A4 phone", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-screen-ex.kept-signup").click();
    if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
    await convert(page);

    const fits = async (target: Locator) => {
      const box = (await target.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390.5);
    };
    const add = page.getByTestId("add-data-field");
    await add.scrollIntoViewIfNeeded();
    await fits(add);
    expect((await add.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await shot(page, "f-01-phone-data-fields");

    // By keyboard: open, name it, leave the example empty, be told why, give it, add.
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("new-field-name")).toBeFocused();
    await page.keyboard.type("Headline");
    await page.keyboard.press("Enter");
    const error = page.getByTestId("new-field-error");
    await expect(error).toContainText("Give an example value.");
    await fits(page.getByTestId("add-data-field-form"));
    await fits(error);
    // It is brought into view where the form is taller than the panel, whole and above the bar at the foot of the page.
    await expect(error).toBeInViewport({ ratio: 1 });
    const foot = await page.getByRole("button", { name: /^Approve for A2UI/ }).last().boundingBox();
    const said = (await error.boundingBox())!;
    if (foot) expect(said.y + said.height).toBeLessThanOrEqual(foot.y);
    await shot(page, "f-02-phone-form-error");
    // The example's field is described by the error while it stands.
    const describedBy = (await page.getByTestId("new-field-example").getAttribute("aria-describedby")) ?? "";
    expect(describedBy.split(" ")).toContain(await error.getAttribute("id"));
    const withError = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(withError.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    for (const name of ["new-field-kind", "new-field-maxLength", "new-field-required", "new-field-example"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByTestId(name)).toBeFocused();
    }
    await page.keyboard.type("Welcome back, Ada");
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("new-field-add")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("data-field-headline")).toBeVisible();
    await expect(add).toBeFocused();
    await fits(page.getByTestId("data-field-headline"));
    // Controls a finger can use.
    for (const control of [page.getByTestId("data-field-headline-remove"), add]) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const listed = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(listed.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await shot(page, "f-03-phone-field-listed");

    // The removal question, by keyboard: focus goes to keeping it, and Escape is not needed to leave.
    await page.getByTestId("data-field-headline-remove").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("data-field-headline-keep")).toBeFocused();
    await fits(page.getByTestId("data-field-headline-confirm"));
    const asking = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(asking.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("data-field-headline-remove")).toBeFocused();

    // On a desktop: the element's Inspector with the binding and the repeat control, and the list form.
    await page.setViewportSize({ width: 1440, height: 900 });
    await showInspector(page);
    await fillField(page, { name: "Plans", kind: "list", items: [{ name: "Label", example: "Basic" }, { name: "Seats", kind: "number", example: "5" }] });
    const listForm = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(listForm.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-plans")).toBeVisible();
    await pick(page, /Create your account/);
    await show(page, "text", [{ text: "Hello. " }, { field: "headline" }]);
    await expect(page.getByTestId("repeat-control")).toBeVisible();
    const element = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(element.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    const whole = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(whole.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

/* ------------------------------------------ The A4 review's corrections ------------------------------------------ */
// docs/repositioning/d1-publication/a4-review/REVIEW.md, sections 14 and 15; A4.md section 20. Screenshots of the
// reviewed head's behaviour are the review's own (a4-review/evidence/shots); these are of the corrected head.

/** Astryx: a row card holding a time and a button with an id (A3 declares its action): the review's QA6. */
const ROW_WITH_ACTION = (): Json => ({
  id: "ex.kept-row-action",
  name: "Book a slot",
  intent: "scheduling",
  prompt: "a slot to book",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "scheduling",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Book a slot" },
        { component: "card", id: "slot", children: [{ component: "text", text: "Tuesday 10:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
      ],
    },
  },
});
const SUBTITLE_WHY = "“Subtitle” is optional, but the text of the text “heading” joins it with other text, so it needs a value to be drawn";
const STOP_REPEATING = "To stop repeating, use Undo while it is offered. Otherwise, without losing the element: choose fixed text or another field for anything in it that shows the item’s fields, move it out of the repeat with “Move to another container” in Structure (“Move up” puts it back in its place), and remove the empty repeat in Structure.";

test.describe("A4 review corrections", () => {
  test("S1: a row whose button has a declared action is refused as not supported yet, naming no control that is not there", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 S1", "astryx", ROW_WITH_ACTION());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    const before = JSON.stringify(Object.entries(await records(page, id)).filter(([k]) => k !== "library").sort());
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    const error = page.getByTestId("repeat-error");
    await expect(error).toHaveText("Not repeated: This element contains a button (“Book”) with a declared action. Repeating elements with declared actions is not supported here yet.");
    await expect(error).toHaveAttribute("role", "alert");
    await shot(page, "s1-01-repeat-refused", page.getByTestId("element-inspector"));
    // The button's own Inspector: its action form has no removal, and none is promised.
    await pick(page, /^Button, Book/);
    await page.getByTestId("repeat-apply").click();
    await expect(error).toHaveText("Not repeated: This element is a button (“Book”) with a declared action. Repeating elements with declared actions is not supported here yet.");
    expect(JSON.stringify(Object.entries(await records(page, id)).filter(([k]) => k !== "library").sort())).toBe(before);
  });

  test("S2: an optional field joined with other text is said where it is chosen, on the canvas, in the list and under checks; a value in the example draws it", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 S2", "astryx", BOOKING());
    // Where it is declared: optional, and what that means for text that shows it.
    await fillField(page, { name: "Subtitle", optional: true });
    const hint = page.getByTestId("new-field-required-hint");
    await expect(hint).toHaveText("It may be left out. Text that shows it alone then shows nothing; text that joins it with other text cannot be drawn without it.");
    expect((await page.getByTestId("new-field-required").getAttribute("aria-describedby")) ?? "").toContain((await hint.getAttribute("id"))!);
    await shot(page, "s2-01-optional-hint", page.getByTestId("add-data-field-form"));
    await page.getByTestId("new-field-kind").selectOption("number");
    await expect(hint).toHaveText("It may be left out. Text that shows a number cannot be drawn without its value.");
    await page.getByTestId("new-field-kind").selectOption("text");
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-subtitle")).toBeVisible();

    // Where it is chosen, before Apply.
    await pick(page, /Consultation for Ada Lovelace/);
    const editor = page.getByTestId("content-text");
    while ((await editor.getByRole("button", { name: /^Remove part/ }).count()) > 0) await editor.getByRole("button", { name: /^Remove part/ }).first().click();
    await page.getByTestId("content-text-add-text").click();
    await page.getByTestId("content-text-text-0").fill("Consultation for ");
    await expect(page.getByTestId("content-text-optional")).toHaveCount(0);
    await page.getByTestId("content-text-add-field").click();
    await page.getByTestId("content-text-field-1").selectOption("subtitle");
    const note = page.getByTestId("content-text-optional");
    await expect(note).toHaveText("“Subtitle” is optional, but this text joins it with other text, so it needs a value to be drawn. An example or a use that draws this text without a value cannot be shown.");
    await shot(page, "s2-02-note-before-apply", page.getByTestId("element-inspector"));
    await page.getByTestId("content-text-apply").click();
    await expect(page.getByTestId("content-applied")).toBeVisible();

    // On the canvas: not a design rule; the field and the text that needs it.
    const refusal = page.getByTestId("refusal");
    await expect(refusal).toHaveAttribute("data-stage", "expand");
    await expect(refusal).toContainText("Not shown: this text needs a value the example does not give");
    await expect(page.getByTestId("refusal-missing-value")).toHaveText(`${SUBTITLE_WHY}. This example gives none.`);
    await expect(refusal).toContainText("What you can do: supply a value in this example, or change how the text uses this field under “What it shows”.");
    await expect(refusal).not.toContainText("design rule");
    await shot(page, "s2-03-canvas-refusal");

    // In the list, with the checks; and under Checks.
    await back(page);
    await expect(page.getByTestId("conversion-approval")).toContainText(`The example “As kept from Build” gives no value for “Subtitle”, so it cannot be drawn. ${SUBTITLE_WHY}. Supply a value in that example, or change how the text uses this field under “What it shows”.`);
    await shot(page, "s2-04-list", page.getByTestId("conversion-section"));
    await runChecks(page, "fail");
    await tab(page, "checks");
    await expect(page.getByTestId("check-why-as-kept-from-build")).toHaveText(`This example gives no value for “Subtitle”, so it cannot be drawn. ${SUBTITLE_WHY}. Supply a value in this example, or change how the text uses this field under “What it shows”.`);
    // The viewport, not the panel: a panel taller than the window is captured by resizing it, which closes the Inspector.
    await page.getByTestId("check-why-as-kept-from-build").scrollIntoViewIfNeeded();
    await shot(page, "s2-05-checks");

    // A value in the example: drawn; the checks pass; a use without one is still said to be refused, as authoring.
    await tab(page, "examples");
    await page.getByTestId("data-subtitle").fill("Ada Lovelace");
    await expect(canvas(page)).toContainText("Consultation for Ada Lovelace");
    expect((await draftOf(page, id)).scenarios[0].data).toEqual({ subtitle: "Ada Lovelace" });
    await tab(page, "design");
    await expect(page.getByTestId("conversion-approval")).toHaveCount(0);
    await expect(authoring(page)).toContainText(`${SUBTITLE_WHY}. A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value.`);
    await runChecks(page, "pass");
    await shot(page, "s2-06-value-given");

    // A number shown alone: said in its own words, before Apply.
    await addField(page, { name: "Guests", kind: "number", optional: true, minimum: "1", maximum: "99" }, "guests");
    await pick(page, /3 people, Tuesday at 10:00\./);
    const summary = page.getByTestId("content-text");
    while ((await summary.getByRole("button", { name: /^Remove part/ }).count()) > 0) await summary.getByRole("button", { name: /^Remove part/ }).first().click();
    await page.getByTestId("content-text-add-field").click();
    await page.getByTestId("content-text-field-0").selectOption("guests");
    await expect(page.getByTestId("content-text-optional")).toHaveText("“Guests” is optional, but this text shows it as a number, so it needs a value to be drawn. An example or a use that draws this text without a value cannot be shown.");
  });

  test("O3: after a reload, a repeat is stopped without losing the row, with the steps the Inspector and the removal refusal give", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 O3", "astryx", SLOTS());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }, { name: "Left", kind: "number", example: "2" }] }, "slots");
    const unrepeated = JSON.stringify((await draftOf(page, id)).states[0].template);
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }]);

    await page.reload();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await showInspector(page);
    await expect(page.getByTestId("tt-undo")).toBeDisabled();
    // The removal refusal and the Inspector say how, with the controls that exist.
    await page.getByTestId("data-field-slots-remove").click();
    await expect(page.getByTestId("data-field-slots-refusal")).toContainText(STOP_REPEATING);
    await shot(page, "o3-01-removal-refusal", page.getByTestId("data-fields"));
    await pick(page, "Card", 1);
    await expect(page.getByTestId("element-stop-repeating")).toHaveText("To stop repeating it, use Undo while it is offered. Otherwise, without losing it: choose fixed text or another field for any text in it that shows each slot’s fields, move the repeated element out of the repeat with “Move to another container” in Structure (“Move up” puts it back in its place), then remove the empty repeat in Structure.");
    await shot(page, "o3-02-inspector-note", page.getByTestId("element-inspector"));

    // 1. Fixed text again (moving it out first is refused: its text would read nothing there).
    await pick(page, /slot time|Tuesday 10:00/i);
    await show(page, "text", [{ text: "Tuesday 10:00" }]);
    // 2. Out of the repeat, to the end of the card that held it.
    await pick(page, "Card", 1);
    await page.getByTestId("tt-move").click();
    await page.getByTestId("tt-move-target").selectOption({ index: 1 });
    await page.getByTestId("tt-move-confirm").click();
    await expect(page.getByTestId("tt-error")).toHaveCount(0);
    const tree = () => page.getByTestId("structure-tree").getByRole("treeitem").allInnerTexts();
    expect((await tree()).map((t) => t.trim().split("\n")[0])).toEqual(["Card", "Open slots", "Each slot", "Card", "Wednesday 14:00", "5 left", "Card", "Friday 09:30", "1 left", "Card", "Tuesday 10:00", "2 left"]);
    // 3. Back in its place.
    for (let i = 0; i < 3; i++) {
      await page.getByTestId("tt-up").click();
      await expect(page.getByTestId("tt-error")).toHaveCount(0);
    }
    // 4. The empty repeat removed: nothing else depends on it.
    await page.getByTestId("structure-tree").getByRole("treeitem", { name: /Each slot/ }).click();
    await page.getByTestId("tt-remove").click();
    await expect(page.getByTestId("tt-remove-panel")).toContainText("Nothing else depends on it.");
    await shot(page, "o3-03-remove-empty-repeat");
    await page.getByTestId("tt-remove-confirm").click();
    await expect(page.getByTestId("tt-remove-panel")).toHaveCount(0);
    // The design is byte for byte what it was before the repeat; the list is no longer used and can be removed.
    expect(JSON.stringify((await draftOf(page, id)).states[0].template)).toBe(unrepeated);
    await back(page);
    await page.getByTestId("data-field-slots-remove").click();
    await expect(page.getByTestId("data-field-slots-refusal")).toHaveCount(0);
    await expect(page.getByTestId("data-field-slots-confirm")).toBeVisible();
    await shot(page, "o3-04-recovered");
  });

  test("O4: approving with a data field typed but not added says it is not included; the approved version is the stored draft, byte for byte", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 O4", "astryx", BOOKING());
    // Converting runs the checks: approval is already the next step.
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    const stored = await draftOf(page, id);
    const approve = page.getByTestId("draft-approve");
    const dialog = page.getByTestId("approve-confirm");
    const line = page.getByTestId("approve-unfinished-field");
    // The form open with nothing in it: nothing unfinished, nothing said.
    await page.getByTestId("add-data-field").click();
    await approve.click();
    await expect(dialog).toBeVisible();
    await expect(line).toHaveCount(0);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    // A name and a value typed, not added: said, and the stored records are untouched by typing.
    const beforeTyping = await everything(page);
    await page.getByTestId("new-field-name").fill("Guest name");
    await page.getByTestId("new-field-example").fill("Grace Hopper");
    expect(await everything(page)).toBe(beforeTyping);
    await approve.click();
    await expect(line).toHaveText("Only applied changes are included in this version. An unfinished data field has not been added and will not be included.");
    await shot(page, "o4-01-approve-dialog-unfinished", dialog);
    // Cancel: the form and its values are as they were, and focus returns to Approve.
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("new-field-name")).toHaveValue("Guest name");
    await expect(page.getByTestId("new-field-example")).toHaveValue("Grace Hopper");
    await expect(approve).toBeFocused();
    expect(await everything(page)).toBe(beforeTyping);
    // Approve: what is approved is the stored, checked draft, byte for byte but for its status; nothing typed is kept.
    await approve.click();
    await expect(line).toBeVisible();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    const after = await records(page, id);
    const approved = (after.versions!.data.approved as Json[]).find((c) => c.id === stored.id && c.version === stored.version);
    expect(JSON.stringify(approved)).toBe(JSON.stringify({ ...stored, status: "approved" }));
    expect(approved!.data).toEqual([]);
    for (const typed of ["Guest name", "guestName", "Grace Hopper"]) expect(JSON.stringify(after)).not.toContain(typed);
    expect((after.approvals!.data.records as Json[]).filter((r) => r.composition === stored.id && r.version === stored.version)).toHaveLength(1);
    await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
  });

  test("on a phone and by keyboard: the optional field's words are reached and fit, with no axe finding", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    const id = await newProject(page, "A4 corrections phone", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-screen-ex.kept-signup").click();
    if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
    await convert(page);
    const add = page.getByTestId("add-data-field");
    await add.scrollIntoViewIfNeeded();
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("new-field-name")).toBeFocused();
    await page.keyboard.type("Subtitle");
    for (const name of ["new-field-kind", "new-field-maxLength", "new-field-required"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByTestId(name)).toBeFocused();
    }
    await page.keyboard.press("Space");
    await expect(page.getByTestId("new-field-required")).not.toBeChecked();
    const hint = page.getByTestId("new-field-required-hint");
    await expect(hint).toHaveText("It may be left out. Text that shows it alone then shows nothing; text that joins it with other text cannot be drawn without it.");
    await hint.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await expect(hint).toBeInViewport({ ratio: 1 });
    const box = (await hint.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await shot(page, "phone-01-optional-hint");
  });
});

/* ------------------------------------ The A4 corrections review's SF1 ------------------------------------ */
// docs/repositioning/d1-publication/a4-corrections-review/REVIEW.md, section 6.6; A4.md section 21. An example is named
// as unable to be drawn only where it is refused for that value: a repeat over no items draws without it.

test.describe("A4 corrections review SF1", () => {
  test("a repeated row that joins an optional venue: no items draws and is not named; an item without a venue is refused and named; a venue draws it", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "A4 SF1", "astryx", SLOTS());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    await addField(page, { name: "Venue", optional: true }, "venue");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }, { text: " at " }, { field: "venue" }]);
    const where = "the text of a text";
    const why = `“Venue” is optional, but ${where} joins it with other text, so it needs a value to be drawn`;
    const guidance = `${why}. A use that draws that text without a value is refused. Change how the text uses this field under “What it shows”, or leave it if every use will give a value.`;
    const named = `The example “As kept from Build” gives no value for “Venue”, so it cannot be drawn. ${why}.`;

    // One slot and no venue: refused, correctly, and said for the venue on the canvas.
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "expand");
    await expect(page.getByTestId("refusal-missing-value")).toHaveText(`${why}. This example gives none.`);
    await shot(page, "sf1-01-one-slot-refused");

    // No slots, with the canvas's own "Edit this example": the repeat draws nothing, so the example draws.
    await page.getByTestId("refusal-edit-example").click();
    await expect(page.getByTestId("tabpanel-examples")).toBeVisible();
    await page.getByTestId("data-slots-0-remove").click();
    expect((await draftOf(page, id)).scenarios[0].data).toEqual({ slots: [] });
    await expect(page.getByTestId("refusal")).toHaveCount(0);
    await expect(canvas(page)).toContainText("Open slots");
    await expect(canvas(page)).not.toContainText(" at ");
    await runChecks(page, "pass");
    await tab(page, "design");
    await back(page);
    await section(page).scrollIntoViewIfNeeded();
    await shot(page, "sf1-02-no-slots-drawn");
    // The list does not name the example; the general guidance about the text stays, as authoring.
    await expect(page.getByTestId("conversion-approval")).toHaveCount(0);
    await expect(section(page)).not.toContainText("gives no value for “Venue”");
    await expect(authoring(page)).toContainText(guidance);
    await expect(page.getByTestId("draft-approve")).toBeVisible();

    // A slot again, still no venue: refused, named on the canvas, under checks and in the list.
    await tab(page, "examples");
    await page.getByTestId("data-slots-add").click();
    await page.getByTestId("data-slots-0-time").fill("Friday 09:30");
    await expect(page.getByTestId("refusal-missing-value")).toHaveText(`${why}. This example gives none.`);
    await runChecks(page, "fail");
    await tab(page, "design");
    await expect(page.getByTestId("conversion-approval")).toContainText(named);
    await shot(page, "sf1-03-slot-without-venue-named");

    // A venue: drawn, the checks pass, nothing is named, the guidance stays.
    await tab(page, "examples");
    await page.getByTestId("data-venue").fill("Room 2");
    await expect(canvas(page)).toContainText("Friday 09:30 at Room 2");
    await runChecks(page, "pass");
    await tab(page, "design");
    await expect(page.getByTestId("conversion-approval")).toHaveCount(0);
    await expect(authoring(page)).toContainText(guidance);
    await shot(page, "sf1-04-venue-given");

    // Approval is as it was: the stored, checked draft, byte for byte but for its status.
    const stored = await draftOf(page, id);
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    const approved = ((await records(page, id)).versions!.data.approved as Json[]).find((c) => c.id === stored.id && c.version === stored.version);
    expect(JSON.stringify(approved)).toBe(JSON.stringify({ ...stored, status: "approved" }));
  });
});
