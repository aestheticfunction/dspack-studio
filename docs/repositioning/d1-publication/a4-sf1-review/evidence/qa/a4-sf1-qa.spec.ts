/* A4 SF1 REVIEW QA (independent reviewer; not part of the candidate). Lines 1-248 of the preserved a4-corr-qa3.spec.ts (helpers and fixtures), shot directory changed; then the SF1 journey. Window screenshots only. */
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
test.use({ deviceScaleFactor: 2 });

/** Photograph a step for the record, when the evidence run asks for it (A2UI 0.9.1 only, so each picture is one file). */
async function shot(page: Page, name: string, target?: Locator) {
  const dir = "/tmp/claude-0/s/411229861748/scratchpad/sf1/shots";
  name = `${name}-${version()}`;
  if (target) await target.screenshot({ path: `${dir}/${name}.png` });
  else await page.screenshot({ path: `${dir}/${name}.png` });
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
  // Reviewer's helper: a freshly converted draft is already checked; run them only where the control is offered.
  if (expected === "pass" && (await page.getByTestId("version-status").getAttribute("data-checks")) === "pass" && (await page.getByTestId("draft-run-checks").count()) === 0) return;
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


import { appendFileSync } from "node:fs";
const OUT = "/tmp/claude-0/s/411229861748/scratchpad/sf1/qa-results.txt";
const note = (id: string, v: unknown) => appendFileSync(OUT, `${version()} ${id}: ${typeof v === "string" ? v : JSON.stringify(v)}\n`);
const txt = async (l: Locator) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, " ").trim() : null);
const projectRecords = async (page: Page, id: string) => { const r = await records(page, id); return JSON.stringify({ drafts: r.drafts ?? null, versions: r.versions ?? null, conversions: r.conversions ?? null }); };
async function design(page: Page) {
  await tab(page, "design");
  if (await page.getByTestId("element-back").count()) await back(page);
  await section(page).scrollIntoViewIfNeeded();
}
async function observe(page: Page, id: string, step: string) {
  const o = {
    canvas: await txt(canvas(page)),
    refusal: (await page.getByTestId("refusal").count()) ? await page.getByTestId("refusal").first().getAttribute("data-stage") : null,
    missing: await txt(page.getByTestId("refusal-missing-value")),
    checks: await page.getByTestId("version-status").getAttribute("data-checks"),
    standing: await page.getByTestId("version-status").getAttribute("data-standing"),
    authoringHeading: await txt(page.getByTestId("conversion-authoring").locator("h4")),
    authoring: await txt(page.getByTestId("conversion-authoring")),
    approvalHeading: await txt(page.getByTestId("conversion-approval").locator("h4")),
    approval: await txt(page.getByTestId("conversion-approval")),
    approveOffered: (await page.getByTestId("draft-approve").count()) > 0 && (await page.getByTestId("draft-approve").isVisible()),
    data: (await draftOf(page, id)).scenarios.map((s: Json) => s.data),
  };
  note(`SF1QA.${step}`, o);
  return o;
}

test.describe("A4 SF1 review QA", () => {
  test("SF1: repeated row, optional venue, through ordinary controls; report, checks, canvas and approval at each step", async ({ page }) => {
    test.setTimeout(360_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA SF1", "astryx", SLOTS());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    await addField(page, { name: "Venue", optional: true }, "venue");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }, { text: " at " }, { field: "venue" }]);
    note("SF1QA.applied-feedback", await txt(page.getByTestId("content-applied")));

    // Step A: one slot, no venue.
    await expect(page.getByTestId("refusal-missing-value")).toBeVisible({ timeout: 30_000 });
    await runChecks(page, "fail");
    await tab(page, "checks");
    note("SF1QA.A.checks-tab", await txt(page.getByTestId("tabpanel-checks")));
    await design(page);
    const A = await observe(page, id, "A.one-slot-no-venue");
    expect(A.refusal).toBe("expand");
    expect(A.approval).toContain("The example “As kept from Build” gives no value for “Venue”, so it cannot be drawn.");
    await shot(page, "sf1qa-A-one-slot-no-venue");

    // Step B: the slot removed with the canvas's own "Edit this example".
    await page.getByTestId("refusal-edit-example").first().click();
    await expect(page.getByTestId("example-editor")).toBeVisible();
    await page.getByTestId("data-slots-0-remove").click();
    await expect(page.getByTestId("refusal")).toHaveCount(0, { timeout: 30_000 });
    await runChecks(page, "pass");
    await design(page);
    const B = await observe(page, id, "B.no-slots-no-venue");
    expect(B.refusal).toBeNull();
    expect(B.approval).toBeNull();
    expect(await section(page).innerText()).not.toContain("gives no value for “Venue”");
    expect(B.authoring).toContain("“Venue” is optional, but the text of a text joins it with other text, so it needs a value to be drawn. A use that draws that text without a value is refused.");
    await shot(page, "sf1qa-B-no-slots-drawn");
    // Approval is offered; the dialog is opened and cancelled; nothing stored changes.
    const before = await projectRecords(page, id);
    await page.getByTestId("draft-approve").click();
    const dialog = page.getByTestId("approve-confirm");
    await expect(dialog).toBeVisible();
    note("SF1QA.B.approve-dialog", await txt(dialog));
    await shot(page, "sf1qa-B-approve-dialog-offered");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    note("SF1QA.B.cancel-unchanged", (await projectRecords(page, id)) === before);
    // The same at 390 px: the claim is absent and the guidance present.
    await page.setViewportSize({ width: 390, height: 844 });
    // Reviewer's fix after attempt 1: at phone width the Inspector is its own panel; open it with its own toggle.
    if (!(await page.getByTestId("tab-design").isVisible())) await page.getByTestId("toggle-inspector").click();
    await expect(page.getByTestId("tab-design")).toBeVisible();
    await design(page);
    note("SF1QA.B.390", { approval: await txt(page.getByTestId("conversion-approval")), authoringHasGuidance: ((await txt(page.getByTestId("conversion-authoring"))) ?? "").includes("A use that draws that text without a value is refused."), scrollX: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
    await shot(page, "sf1qa-B-390");
    await page.setViewportSize({ width: 1440, height: 900 });
    await showInspector(page);

    // Step C: a slot again, still no venue.
    await tab(page, "examples");
    await page.getByTestId("data-slots-add").click();
    await page.getByTestId("data-slots-0-time").fill("Friday 09:30");
    await expect(page.getByTestId("refusal-missing-value")).toBeVisible({ timeout: 30_000 });
    await runChecks(page, "fail");
    await tab(page, "checks");
    note("SF1QA.C.checks-tab", await txt(page.getByTestId("tabpanel-checks")));
    await design(page);
    const C = await observe(page, id, "C.slot-again-no-venue");
    expect(C.approval).toContain("gives no value for “Venue”");
    await shot(page, "sf1qa-C-slot-again-named");

    // Step D: a venue.
    await tab(page, "examples");
    await page.getByTestId("data-venue").fill("Room 2");
    await expect(canvas(page)).toContainText("Friday 09:30 at Room 2", { timeout: 30_000 });
    await runChecks(page, "pass");
    await design(page);
    const D = await observe(page, id, "D.venue-given");
    expect(D.approval).toBeNull();
    expect(D.authoring).toContain("A use that draws that text without a value is refused.");
    await shot(page, "sf1qa-D-venue-drawn");

    // Approval: the stored, checked draft, byte for byte but its status.
    const stored = await draftOf(page, id);
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    const approved = ((await records(page, id)).versions!.data.approved as Json[]).find((c) => c.id === stored.id && c.version === stored.version);
    note("SF1QA.E.approved-equals-stored-but-status", JSON.stringify(approved) === JSON.stringify({ ...stored, status: "approved" }));
    note("SF1QA.E.approved-scenario-data", approved?.scenarios?.map((s: Json) => s.data));
    await shot(page, "sf1qa-E-approved");
  });
});
