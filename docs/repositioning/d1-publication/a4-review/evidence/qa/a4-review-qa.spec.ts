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
  const dir = "/tmp/claude-0/s/411229861748/scratchpad/qa-shots";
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
const OUT = "/tmp/claude-0/s/411229861748/scratchpad/qa-results.txt";
const note = (id: string, v: unknown) => appendFileSync(OUT, `${version()} ${id}: ${typeof v === "string" ? v : JSON.stringify(v)}\n`);
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return a ? `${a.tagName.toLowerCase()}#${a.getAttribute("data-testid") ?? a.id ?? ""}:${(a.textContent ?? "").trim().slice(0, 60)}` : null; });
const ROW_WITH_ACTION = (): Json => ({
  id: "ex.kept-row-action", name: "Book a slot", intent: "scheduling", prompt: "a slot to book",
  surface: { dspackSurface: "0.1", system: "Astryx", intent: "scheduling", root: { component: "card", children: [
    { component: "text", id: "title", props: { type: "display-3" }, text: "Book a slot" },
    { component: "card", id: "slot", children: [{ component: "text", text: "Tuesday 10:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
  ] } },
});

test.describe("A4 independent review QA", () => {
  test("QA1: approval while a declaration form is open, then invalid, then approved", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA approval", "astryx", BOOKING());
    await runChecks(page, "pass");
    const beforeForm = await everything(page);
    await fillField(page, { name: "Guest name", example: "Grace Hopper" });
    await shot(page, "qa1-01-form-open-unapplied");
    const approve = page.getByTestId("draft-approve");
    note("QA1.approve-visible-while-form-open", { visible: await approve.isVisible(), enabled: await approve.isEnabled(), text: (await approve.textContent())?.trim() });
    note("QA1.records-unchanged-by-typing", (await everything(page)) === beforeForm);
    await approve.click();
    const dialog = page.getByTestId("approve-confirm");
    await expect(dialog).toBeVisible();
    note("QA1.dialog-text", (await dialog.innerText()).replace(/\s+/g, " ").slice(0, 900));
    note("QA1.dialog-mentions-unapplied", /unapplied|not added|Guest name|form/i.test(await dialog.innerText()));
    note("QA1.form-present-under-dialog", await page.getByTestId("add-data-field-form").count());
    await shot(page, "qa1-02-approve-dialog-over-open-form");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    note("QA1.after-cancel", { form: await page.getByTestId("add-data-field-form").count(), name: (await page.getByTestId("add-data-field-form").count()) ? await page.getByTestId("new-field-name").inputValue() : null, focus: await active(page) });
    // Make the form invalid.
    if ((await page.getByTestId("add-data-field-form").count()) === 0) await fillField(page, { name: "Guest name", example: "Grace Hopper" });
    await page.getByTestId("new-field-name").fill("block");
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("new-field-error")).toBeVisible();
    note("QA1.invalid-error", (await page.getByTestId("new-field-error").innerText()).trim());
    await shot(page, "qa1-03-form-invalid-approve-visible");
    note("QA1.approve-while-invalid", { visible: await approve.isVisible(), enabled: await approve.isEnabled() });
    const recordsBefore = await records(page, id);
    await approve.click();
    await expect(dialog).toBeVisible();
    await shot(page, "qa1-04-approve-dialog-over-invalid-form");
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    const after = await records(page, id);
    const approvedVersion = (after.versions?.data?.versions ?? after.versions?.data ?? []) as Json;
    note("QA1.after-approval", {
      form: await page.getByTestId("add-data-field-form").count(),
      approvedData: JSON.stringify(after.versions).match(/"data":\[[^\]]*\]/)?.[0]?.slice(0, 300),
      containsGuest: JSON.stringify(after).includes("guestName") || JSON.stringify(after).includes("Guest name") || JSON.stringify(after).includes("block"),
      draftsBefore: JSON.stringify(recordsBefore.drafts?.data?.drafts?.map((d: Json) => [d.version, d.data.map((x: Json) => x.name)])),
      draftsAfter: JSON.stringify(after.drafts?.data?.drafts?.map((d: Json) => [d.version, d.data.map((x: Json) => x.name)])),
      approvals: Object.keys(after.approvals?.data ?? {}).length,
    });
    void approvedVersion;
    await shot(page, "qa1-05-after-approval");
  });

  test("QA1b: a declaration after checks pass: is approval still offered?", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await converted(page, "QA approval b", "astryx", BOOKING());
    await runChecks(page, "pass");
    await addField(page, { name: "Guest name", example: "Grace Hopper" }, "guestName");
    const status = page.getByTestId("version-status");
    note("QA1b.after-declaration", { checks: await status.getAttribute("data-checks"), approve: await page.getByTestId("draft-approve").count() ? { visible: await page.getByTestId("draft-approve").isVisible(), enabled: await page.getByTestId("draft-approve").isEnabled() } : "absent" });
    await shot(page, "qa1b-01-after-declaration");
  });

  test("QA2: removal refusal: focus, announcement and navigation", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await converted(page, "QA removal", "astryx", BOOKING());
    await addField(page, { name: "Customer name", example: "Ada Lovelace" }, "customerName");
    await pick(page, /Consultation for Ada Lovelace/);
    await show(page, "text", [{ text: "Consultation for " }, { field: "customerName" }]);
    await back(page);
    await page.getByTestId("data-field-customerName-remove").click();
    const refusal = page.getByTestId("data-field-customerName-refusal");
    await expect(refusal).toBeVisible();
    note("QA2.refusal", { text: await refusal.innerText(), role: await refusal.getAttribute("role"), focus: await active(page), inView: await refusal.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) });
    await shot(page, "qa2-01-refusal", page.getByTestId("data-fields"));
    await page.getByTestId("data-field-customerName-uses").getByRole("button").first().click();
    note("QA2.navigated", { title: await page.getByTestId("element-title").innerText(), focus: await active(page) });
  });

  test("QA3: repeat, reload, and stopping the repeat without losing the row", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA repeat", "astryx", SLOTS());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }, { name: "Left", kind: "number", example: "2" }] }, "slots");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }]);
    const row = JSON.stringify((await draftOf(page, id)).states[0].template.children[1].children[0]);
    await page.reload();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await showInspector(page);
    note("QA3.undo-after-reload", { disabled: await page.getByTestId("tt-undo").isDisabled().catch(() => "absent") });
    // Try to move the repeated card out while its text reads the item.
    await pick(page, "Card", 1);
    await page.getByTestId("tt-move").click();
    const targets = await page.getByTestId("tt-move-target").locator("option").allInnerTexts();
    note("QA3.move-targets", targets);
    await page.getByTestId("tt-move-target").selectOption({ index: 1 });
    await page.getByTestId("tt-move-confirm").click();
    const err = page.getByTestId("tt-error");
    note("QA3.move-out-while-bound", (await err.count()) ? (await err.innerText()).trim() : (await page.getByTestId("tt-status").innerText().catch(() => "no status")));
    await shot(page, "qa3-01-move-out-refused");
    // Fixed text again, then move out, then remove the empty repeat.
    await pick(page, /slot time|Tuesday 10:00/i);
    await show(page, "text", [{ text: "Tuesday 10:00" }]);
    await pick(page, "Card", 1);
    await page.getByTestId("tt-move").click();
    await page.getByTestId("tt-move-target").selectOption({ index: 1 });
    await page.getByTestId("tt-move-confirm").click();
    note("QA3.move-out-after-unbind", (await err.count()) ? (await err.innerText()).trim() : "moved");
    const tree = await page.getByTestId("structure-tree").getByRole("treeitem").allInnerTexts();
    note("QA3.tree-after-move", tree.map((t) => t.replace(/\s+/g, " ")));
    const each = page.getByTestId("structure-tree").getByRole("treeitem", { name: /Each slot/ });
    note("QA3.repeat-node", await each.count());
    if (await each.count()) {
      await each.first().click();
      await page.getByTestId("tt-remove").click();
      note("QA3.remove-repeat-panel", (await page.getByTestId("tt-remove-panel").innerText()).replace(/\s+/g, " "));
      await shot(page, "qa3-02-remove-empty-repeat");
      await page.getByTestId("tt-remove-confirm").click();
    }
    const d = await draftOf(page, id);
    note("QA3.after", { hasEach: JSON.stringify(d.states[0].template).includes("$each"), rowKept: JSON.stringify(d.states[0].template).includes(JSON.parse(row).children?.[1] ? JSON.stringify(JSON.parse(row).children[1]) : "badge"), rowNow: JSON.stringify(d.states[0].template.children.find((c: Json) => c.component === "card" && JSON.stringify(c).includes("Tuesday"))) });
    await shot(page, "qa3-03-after-recovery");
  });

  test("QA4: 360 px and 390 px: panel, list form and refusal fit", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(240_000);
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await start(page);
      const pid = await newProject(page, `QA phone ${width}`, "astryx");
      await seed(page, pid, { screens: [SIGNUP()] });
      if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
      await page.getByTestId("bw-screen-ex.kept-signup").click();
      if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
      await convert(page);
      await page.getByTestId("add-data-field").scrollIntoViewIfNeeded();
      await shot(page, `qa4-${width}-01-panel`);
      await fillField(page, { name: "Plans", kind: "list", items: [{ name: "Label", example: "Basic" }, { name: "Seats", kind: "number", example: "5" }] });
      const form = page.getByTestId("add-data-field-form");
      const box = (await form.boundingBox())!;
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const small = await form.locator("button, input, select").evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent && e.getBoundingClientRect().height < 44 && !(e instanceof HTMLInputElement && (e.type === "checkbox" || e.type === "radio"))).map((e) => `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid")}] ${Math.round(e.getBoundingClientRect().height)}px`));
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').analyze();
      note(`QA4.${width}`, { formX: [Math.round(box.x), Math.round(box.x + box.width)], overflow, smallTargets: small, axe: axe.violations.map((v) => v.id) });
      await form.scrollIntoViewIfNeeded();
      await shot(page, `qa4-${width}-02-list-form`);
      await page.getByTestId("new-field-add").click();
      await expect(page.getByTestId("data-field-plans")).toBeVisible();
    }
  });

  test("QA5: an optional field with no example value, in a sentence", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await converted(page, "QA optional", "astryx", SIGNUP());
    await addField(page, { name: "Subtitle", optional: true }, "subtitle");
    await pick(page, /Create your account/);
    await show(page, "text", [{ text: "Welcome " }, { field: "subtitle" }]);
    await back(page);
    note("QA5.canvas", (await canvas(page).innerText()).replace(/\s+/g, " ").slice(0, 300));
    note("QA5.section", (await section(page).innerText()).replace(/\s+/g, " ").slice(0, 900));
    await shot(page, "qa5-01-optional-in-sentence");
    await runChecks(page, "fail");
    await tab(page, "checks");
    note("QA5.checks", (await page.getByTestId("tabpanel-checks").innerText()).replace(/\s+/g, " ").slice(0, 900));
    await shot(page, "qa5-02-checks");
  });

  test("QA6: a row whose button has a declared action", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await converted(page, "QA row action", "astryx", ROW_WITH_ACTION());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("repeat-error")).toBeVisible();
    note("QA6.refusal", (await page.getByTestId("repeat-error").innerText()).trim());
    await shot(page, "qa6-01-repeat-refused", page.getByTestId("element-inspector"));
    await pick(page, /^Button/);
    const form = page.getByTestId("action-form");
    note("QA6.action-form-buttons", await form.getByRole("button").allInnerTexts());
    note("QA6.inspector-buttons", (await page.getByTestId("element-inspector").getByRole("button").allInnerTexts()).map((t) => t.trim()).filter(Boolean));
    await shot(page, "qa6-02-action-form", page.getByTestId("element-inspector"));
  });
});
