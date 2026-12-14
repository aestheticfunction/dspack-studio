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
  const dir = "/tmp/claude-0/s/411229861748/scratchpad/corr-shots";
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
const OUT = "/tmp/claude-0/s/411229861748/scratchpad/corr-qa-results.txt";
const note = (id: string, v: unknown) => appendFileSync(OUT, `${version()} ${id}: ${typeof v === "string" ? v : JSON.stringify(v)}\n`);
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a ? `${a.tagName.toLowerCase()}#${a.getAttribute("data-testid") ?? a.id ?? ""}:${(a.textContent ?? "").trim().slice(0, 60)}` : null; });
const ROW_WITH_ACTION = (): Json => ({
  id: "ex.kept-row-action", name: "Book a slot", intent: "scheduling", prompt: "a slot to book",
  surface: { dspackSurface: "0.1", system: "Astryx", intent: "scheduling", root: { component: "card", children: [
    { component: "text", id: "title", props: { type: "display-3" }, text: "Book a slot" },
    { component: "card", id: "slot", children: [{ component: "text", text: "Tuesday 10:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
  ] } },
});


const template = async (page: Page, id: string) => JSON.stringify((await draftOf(page, id)).states[0].template);
const text = async (l: Locator) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, " ").trim() : null);

test.describe("A4 corrections review QA", () => {
  test("CQ1 S2: declaration hint, note before Apply, canvas, Checks, list, then a value", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA S2", "astryx", SIGNUP());
    await page.getByTestId("add-data-field").click();
    await page.getByTestId("new-field-name").fill("Subtitle");
    await page.getByTestId("new-field-required").uncheck();
    note("CQ1.hint-text", await text(page.getByTestId("new-field-required-hint")));
    await page.getByTestId("new-field-kind").selectOption("number");
    note("CQ1.hint-number", await text(page.getByTestId("new-field-required-hint")));
    await page.getByTestId("new-field-kind").selectOption("boolean");
    note("CQ1.hint-boolean", await text(page.getByTestId("new-field-required-hint")));
    await page.getByTestId("new-field-kind").selectOption("text");
    note("CQ1.hint-described-by", await page.getByTestId("new-field-required").getAttribute("aria-describedby"));
    await shot(page, "cq1-01-declaration-hint", page.getByTestId("add-data-field-form"));
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-subtitle")).toBeVisible();
    const beforeBind = await everything(page);
    await pick(page, /Create your account/);
    const editor = page.getByTestId("content-text");
    while ((await editor.getByRole("button", { name: /^Remove part/ }).count()) > 0) await editor.getByRole("button", { name: /^Remove part/ }).first().click();
    await page.getByTestId("content-text-add-text").click();
    await page.getByTestId("content-text-text-0").fill("Welcome ");
    await page.getByTestId("content-text-add-field").click();
    await page.getByTestId("content-text-field-1").selectOption("subtitle");
    note("CQ1.note-before-apply", await text(page.getByTestId("content-text-optional")));
    note("CQ1.nothing-written-before-apply", (await everything(page)) === beforeBind);
    await shot(page, "cq1-02-note-before-apply", page.getByTestId("element-inspector"));
    await page.getByTestId("content-text-apply").click();
    await expect(page.getByTestId("content-applied")).toBeVisible();
    note("CQ1.applied-message", await text(page.getByTestId("content-applied")));
    await expect(page.getByTestId("refusal-missing-value")).toBeVisible({ timeout: 30_000 });
    note("CQ1.canvas", await text(canvas(page)));
    note("CQ1.canvas-edit-example-button", await page.getByTestId("refusal-edit-example").count());
    note("CQ1.inspector-unavailable", await text(page.getByTestId("element-unavailable")));
    await shot(page, "cq1-03-canvas-and-applied");
    await back(page);
    note("CQ1.list", await text(section(page)));
    await shot(page, "cq1-04-list", section(page));
    await runChecks(page, "fail");
    await tab(page, "checks");
    note("CQ1.checks-why", await text(page.locator('[data-testid^="check-why-"]')));
    await shot(page, "cq1-05-checks", page.getByTestId("tabpanel-checks"));
    // Supply a value through Edit this example.
    await tab(page, "design");
    await page.getByTestId("refusal-edit-example").first().click();
    await expect(page.getByTestId("example-editor")).toBeVisible();
    await page.getByTestId("data-subtitle").fill("Ada");
    await page.getByTestId("data-subtitle").press("Tab");
    await expect(canvas(page)).toContainText("Welcome Ada", { timeout: 30_000 });
    await runChecks(page, "pass");
    note("CQ1.after-value", { canvas: (await canvas(page).innerText()).includes("Welcome Ada"), checks: await page.getByTestId("version-status").getAttribute("data-checks") });
    await tab(page, "design");
    note("CQ1.list-after-value", await text(section(page)));
    const d = await draftOf(page, id);
    note("CQ1.spec", d.data.find((x: Json) => x.name === "subtitle"));
    await shot(page, "cq1-06-value-given");
  });

  test("CQ2 S1: the row and the button are refused, records unchanged", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const BOTH = (): Json => ({ ...ROW_WITH_ACTION(), surface: { ...ROW_WITH_ACTION().surface, root: { component: "card", children: [
      { component: "text", id: "title", props: { type: "display-3" }, text: "Book a slot" },
      { component: "card", id: "slot", children: [{ component: "text", text: "Tuesday 10:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
      { component: "card", id: "slot-2", children: [{ component: "text", text: "Friday 09:30" }, { component: "alert-dialog", id: "cancel", props: { title: "Cancel this booking?", description: "It cannot be undone.", actionLabel: "Cancel booking", cancelLabel: "Keep it", actionVariant: "destructive" } }] },
    ] } } });
    await converted(page, "QA S1", "astryx", BOTH());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    const before = await everything(page);
    const out: Record<string, string | null> = {};
    for (const [label, name, nth] of [["row", "Card", 1], ["button", /^Button/, 0], ["row-with-dialog", "Card", 2], ["dialog", /onfirm|ialog/, 0]] as Array<[string, RegExp | string, number]>) {
      try {
        await pick(page, name, nth);
        await page.getByTestId("repeat-apply").click();
        await expect(page.getByTestId("repeat-error")).toBeVisible();
        out[label] = await text(page.getByTestId("repeat-error"));
        if (label === "row") await shot(page, "cq2-01-row-refused", page.getByTestId("element-inspector"));
        if (label === "dialog") await shot(page, "cq2-02-dialog-refused", page.getByTestId("element-inspector"));
      } catch (e) {
        out[label] = `could not reach: ${String(e).slice(0, 160)}`;
      }
    }
    note("CQ2.refusals", out);
    note("CQ2.records-unchanged", (await everything(page)) === before);
    note("CQ2.tree", (await page.getByTestId("structure-tree").getByRole("treeitem").allInnerTexts()).map((t) => t.replace(/\s+/g, " ")));
  });

  test("CQ3 O3: the words, then the path after a reload, and the list removed", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA O3", "astryx", SLOTS());
    const original = await template(page, id);
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }, { name: "Left", kind: "number", example: "2" }] }, "slots");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }]);
    await page.reload();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await showInspector(page);
    note("CQ3.undo-after-reload-disabled", await page.getByTestId("tt-undo").isDisabled().catch(() => "absent"));
    await pick(page, "Card", 1);
    note("CQ3.inspector-words", await text(page.getByTestId("element-stop-repeating")));
    await shot(page, "cq3-01-inspector-words", page.getByTestId("element-inspector"));
    await back(page);
    await page.getByTestId("data-field-slots-remove").click();
    note("CQ3.removal-refusal", await text(page.getByTestId("data-field-slots-refusal")));
    await shot(page, "cq3-02-removal-refusal", page.getByTestId("data-fields"));
    // Early move: refused.
    await pick(page, "Card", 1);
    await page.getByTestId("tt-move").click();
    note("CQ3.move-control-label", await page.getByTestId("tt-move").getAttribute("aria-label") ?? (await page.getByTestId("tt-move").innerText()));
    await page.getByTestId("tt-move-target").selectOption({ index: 1 });
    await page.getByTestId("tt-move-confirm").click();
    note("CQ3.early-move", await text(page.getByTestId("tt-error")));
    // Fixed text, then move out, up, and remove the empty repeat.
    await pick(page, /slot time|Tuesday 10:00/i);
    await show(page, "text", [{ text: "Tuesday 10:00" }]);
    await pick(page, "Card", 1);
    await page.getByTestId("tt-move").click();
    await page.getByTestId("tt-move-target").selectOption({ index: 1 });
    await page.getByTestId("tt-move-confirm").click();
    note("CQ3.moved", (await page.getByTestId("tt-error").count()) ? await text(page.getByTestId("tt-error")) : "moved");
    note("CQ3.selected-after-move", await text(page.getByTestId("element-title")));
    const up = page.getByTestId("tt-up");
    note("CQ3.up-control-label", (await up.getAttribute("aria-label")) ?? (await up.innerText()));
    let ups = 0;
    for (; ups < 5; ups++) {
      const kids = JSON.parse(await template(page, id)).children as Json[];
      const at = kids.findIndex((c) => c.component === "card" && JSON.stringify(c).includes("Tuesday"));
      if (at <= 2) break;
      await up.click();
      await expect.poll(async () => (JSON.parse(await template(page, id)).children as Json[]).findIndex((c) => c.component === "card" && JSON.stringify(c).includes("Tuesday"))).toBe(at - 1);
    }
    const each = page.getByTestId("structure-tree").getByRole("treeitem", { name: /Each slot/ });
    await each.first().click();
    await page.getByTestId("tt-remove").click();
    note("CQ3.remove-panel", await text(page.getByTestId("tt-remove-panel")));
    await page.getByTestId("tt-remove-confirm").click();
    await expect(page.getByTestId("structure-tree").getByRole("treeitem", { name: /Each slot/ })).toHaveCount(0);
    const now = await template(page, id);
    note("CQ3.restored", { ups, same: now === original });
    await shot(page, "cq3-03-restored");
    await showInspector(page);
    if (await page.getByTestId("element-back").count()) await back(page);
    await page.getByTestId("data-field-slots-remove").click();
    const confirm = page.getByTestId("data-field-slots-remove-confirm");
    if (await confirm.count()) await confirm.click();
    await expect(page.getByTestId("data-field-slots")).toHaveCount(0);
    note("CQ3.list-removed", (await draftOf(page, id)).data.map((x: Json) => x.name));
  });

  test("CQ4 O4: the clarification, empty/closed/applied/unfinished, cancel, approve", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA O4", "astryx", BOOKING());
    await runChecks(page, "pass");
    const approve = page.getByTestId("draft-approve");
    const dialog = page.getByTestId("approve-confirm");
    const clarification = page.getByTestId("approve-unfinished-field");
    const openAndRead = async () => {
      await approve.click();
      await expect(dialog).toBeVisible();
      const n = await clarification.count();
      return n ? await text(clarification) : null;
    };
    const cancelDialog = async () => {
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
    };
    // 1. Form open and empty.
    await page.getByTestId("add-data-field").click();
    note("CQ4.empty-form", await openAndRead());
    await cancelDialog();
    // 2. Typed, unapplied.
    const before = await everything(page);
    await page.getByTestId("new-field-name").fill("Guest name");
    await page.getByTestId("new-field-example").fill("Grace Hopper");
    note("CQ4.unfinished", await openAndRead());
    await shot(page, "cq4-01-dialog-unfinished", dialog);
    await cancelDialog();
    note("CQ4.after-cancel", { name: await page.getByTestId("new-field-name").inputValue(), value: await page.getByTestId("new-field-example").inputValue(), focus: await active(page), recordsUnchanged: (await everything(page)) === before });
    // Escape on the dialog.
    await approve.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    note("CQ4.escape-focus", await active(page));
    // 3. Form closed by its own Cancel: no stale clarification.
    await page.getByTestId("new-field-cancel").click();
    await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
    note("CQ4.closed-form", await openAndRead());
    await cancelDialog();
    // 3b. Typed, then the form closed with Escape.
    await page.getByTestId("add-data-field").click();
    await page.getByTestId("new-field-name").fill("Room");
    await page.getByTestId("new-field-name").press("Escape");
    note("CQ4.escape-closed-form", { form: await page.getByTestId("add-data-field-form").count(), clarification: (await page.getByTestId("add-data-field-form").count()) ? "form still open" : await openAndRead() });
    if (await dialog.isVisible()) await cancelDialog();
    // 4. Applied: the field is added; checks run again; no clarification.
    await addField(page, { name: "Guest name", example: "Grace Hopper" }, "guestName");
    await runChecks(page, "pass");
    note("CQ4.after-apply", await openAndRead());
    await cancelDialog();
    // 5. Unfinished again, then approved.
    await page.getByTestId("add-data-field").click();
    await page.getByTestId("new-field-name").fill("Secret note");
    await page.getByTestId("new-field-example").fill("never-stored-xyz");
    const stored = await draftOf(page, id);
    note("CQ4.unfinished-again", await openAndRead());
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    const all = await records(page, id);
    const versions = JSON.stringify(all.versions ?? all);
    const approvedText = JSON.stringify(all).match(/"status":"approved"/) ? "has approved" : "no approved";
    note("CQ4.after-approval", {
      form: await page.getByTestId("add-data-field-form").count(),
      typedAnywhere: JSON.stringify(await everything(page)).includes("never-stored-xyz") || JSON.stringify(await everything(page)).includes("secretNote"),
      storedDraftData: stored.data.map((x: Json) => x.name),
      approvedContainsGuest: versions.includes("guestName"),
      approvedText,
      approvalRecordKeys: Object.keys(all.approvals?.data ?? all.approvals ?? {}),
    });
    await shot(page, "cq4-02-after-approval");
  });

  test("CQ5 phone and keyboard: 390 and 360", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(300_000);
    for (const [width, height] of [[390, 844], [360, 800]]) {
      await page.setViewportSize({ width, height });
      await start(page);
      const pid = await newProject(page, `QA phone ${width}`, "astryx");
      await seed(page, pid, { screens: [SIGNUP()] });
      if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
      await page.getByTestId("bw-screen-ex.kept-signup").click();
      if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
      await convert(page);
      await page.getByTestId("add-data-field").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("new-field-name")).toBeFocused();
      await page.keyboard.type("Subtitle");
      await page.getByTestId("new-field-required").focus();
      await page.keyboard.press("Space");
      const hint = page.getByTestId("new-field-required-hint");
      await hint.scrollIntoViewIfNeeded();
      const box = (await hint.boundingBox())!;
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
      note(`CQ5.${width}`, { optional: !(await page.getByTestId("new-field-required").isChecked()), hint: await text(hint), hintX: [Math.round(box.x), Math.round(box.x + box.width)], overflow, axe: axe.violations.map((v) => v.id) });
      await shot(page, `cq5-${width}-01-hint`);
      await page.getByTestId("new-field-add").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("data-field-subtitle")).toBeVisible();
      note(`CQ5.${width}.focus-after-add`, await active(page));
    }
  });
});
