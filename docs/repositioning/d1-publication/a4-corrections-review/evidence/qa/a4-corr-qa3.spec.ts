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


const text = async (l: Locator) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, " ").trim() : null);
const diffKeys = (a: Record<string, Json>, b: Record<string, Json>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));

test.describe("A4 corrections review QA (3)", () => {
  test("CQ5b phone: is the focused checkbox, and its new hint, hidden by the sticky approval bar", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(240_000);
    for (const [width, height] of [[390, 844], [360, 800]]) {
      await page.setViewportSize({ width, height });
      await start(page);
      const pid = await newProject(page, `QA phone b ${width}`, "astryx");
      await seed(page, pid, { screens: [SIGNUP()] });
      if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
      await page.getByTestId("bw-screen-ex.kept-signup").click();
      if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
      await convert(page);
      await page.getByTestId("add-data-field").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("new-field-name")).toBeFocused();
      await page.keyboard.type("Subtitle");
      // Keyboard only: Tab until the requiredness checkbox has focus.
      for (let i = 0; i < 12 && !(await page.getByTestId("new-field-required").evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
      const reached = await page.getByTestId("new-field-required").evaluate((e) => e === document.activeElement);
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      const geo = await page.evaluate(() => {
        const r = (el: Element | null) => (el ? (({ top, bottom, left, right }) => ({ top: Math.round(top), bottom: Math.round(bottom), left: Math.round(left), right: Math.round(right) }))(el.getBoundingClientRect()) : null);
        const box = document.querySelector('[data-testid="new-field-required"]');
        const hint = document.querySelector('[data-testid="new-field-required-hint"]');
        const approve = document.querySelector('[data-testid="draft-approve"]');
        // The fixed or sticky bar that holds Approve: the nearest ancestor positioned fixed or sticky.
        let bar: Element | null = approve; while (bar && !["fixed", "sticky"].includes(getComputedStyle(bar).position)) bar = bar.parentElement;
        const cover = (t: Element | null) => { if (!t) return null; const b = t.getBoundingClientRect(); const x = b.left + b.width / 2; return [b.top + 2, (b.top + b.bottom) / 2, b.bottom - 2].map((y) => { const hit = document.elementFromPoint(x, y); return hit ? (t.contains(hit) || hit === t ? "self" : (bar && bar.contains(hit) ? "bar" : hit.tagName.toLowerCase() + "." + (hit.className || "").toString().split(" ")[0])) : "offscreen"; }); };
        return { viewport: innerHeight, checkbox: r(box), checkboxPoints: cover(box), hint: r(hint), hintPoints: cover(hint), bar: r(bar), barPosition: bar ? getComputedStyle(bar).position : null };
      });
      note(`CQ5b.${width}`, { reachedByTab: reached, optional: !(await page.getByTestId("new-field-required").isChecked()), ...geo });
      await shot(page, `cq5b-${width}-01-focus-and-hint`);
      // Tab on: does the next focus land visibly?
      await page.keyboard.press("Tab");
      const next = await page.evaluate(() => { const a = document.activeElement as HTMLElement; const b = a.getBoundingClientRect(); return { id: a.getAttribute("data-testid"), top: Math.round(b.top), bottom: Math.round(b.bottom), viewport: innerHeight }; });
      note(`CQ5b.${width}.next-focus`, next);
    }
  });

  test("CQ6b S2: the same over-claim, with the Details tab open beside the drawn canvas", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await converted(page, "QA S2 repeat b", "astryx", SLOTS());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    await addField(page, { name: "Venue", optional: true }, "venue");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }, { text: " at " }, { field: "venue" }]);
    await expect(page.getByTestId("refusal-missing-value")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("refusal-edit-example").first().click();
    await expect(page.getByTestId("example-editor")).toBeVisible();
    await page.getByTestId("data-slots-0-remove").click();
    await expect(page.getByTestId("refusal-missing-value")).toHaveCount(0, { timeout: 30_000 });
    await runChecks(page, "pass");
    await tab(page, "design");
    if (await page.getByTestId("element-back").count()) await back(page);
    const line = page.getByTestId("conversion-details").getByText(/gives no value for “Venue”/);
    await line.scrollIntoViewIfNeeded();
    note("CQ6b.visible-line", { visible: await line.isVisible(), text: (await line.innerText()).trim(), checks: await page.getByTestId("version-status").getAttribute("data-checks"), canvas: (await canvas(page).innerText()).replace(/\s+/g, " ").trim(), data: (await draftOf(page, id)).scenarios.map((s: Json) => s.data) });
    await shot(page, "cq6b-01-details-line-beside-drawn-canvas");
  });

  test("CQ2c S1: what each refusal itself writes, separated from what selecting writes", async ({ page }) => {
    test.skip(version() !== "0.9.1", "0.9.1 only");
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const BOTH = (): Json => ({ ...ROW_WITH_ACTION(), surface: { ...ROW_WITH_ACTION().surface, root: { component: "card", children: [
      { component: "text", id: "title", props: { type: "display-3" }, text: "Book a slot" },
      { component: "card", id: "slot", children: [{ component: "text", text: "Tuesday 10:00" }, { component: "button", id: "book", props: { label: "Book" } }] },
      { component: "card", id: "slot-2", children: [{ component: "text", text: "Friday 09:30" }, { component: "alert-dialog", id: "cancel", props: { title: "Cancel this booking?", description: "It cannot be undone.", actionLabel: "Cancel booking", cancelLabel: "Keep it", actionVariant: "destructive" } }] },
    ] } } });
    const id = await converted(page, "QA S1c", "astryx", BOTH());
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    const start0 = await records(page, id);
    const out: Json[] = [];
    for (const [name, nth] of [["Card", 1], [/^Button/, 0], ["Card", 2], [/onfirm|ialog/, 0]] as Array<[RegExp | string, number]>) {
      await pick(page, name, nth);
      const picked = await records(page, id);
      await page.getByTestId("repeat-apply").click();
      await expect(page.getByTestId("repeat-error")).toBeVisible();
      await page.waitForTimeout(300);
      const after = await records(page, id);
      out.push({ element: String(name) + "#" + nth, byRefusal: diffKeys(picked, after) });
    }
    const end = await records(page, id);
    note("CQ2c.per-refusal", out);
    note("CQ2c.whole-run-changed-keys", diffKeys(start0, end));
    note("CQ2c.drafts-approvals-conversions-unchanged", ["drafts", "approvals", "conversions"].every((k) => JSON.stringify(start0[k]) === JSON.stringify(end[k])));
    note("CQ2c.library-record-before-after", { before: start0.library ?? null, after: end.library ?? null });
  });

  test("CQ1c S2 shadcn/ui: a badge's optional field joined with text, in the browser", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await converted(page, "QA S2 shadcn", "shadcn", SETTINGS());
    await addField(page, { name: "Team", optional: true }, "team");
    await pick(page, /Weekly digest/);
    const slot = (await page.locator('[data-testid^="content-"][data-testid$="-apply"]').first().getAttribute("data-testid"))!.replace(/^content-|-apply$/g, "");
    note("CQ1c.slot", slot);
    await show(page, slot, [{ text: "Digest for " }, { field: "team" }]);
    await expect(page.getByTestId("refusal-missing-value")).toBeVisible({ timeout: 30_000 });
    note("CQ1c.canvas-refusal", await text(page.getByTestId("refusal-missing-value").locator("xpath=..")));
    await shot(page, "cq1c-01-shadcn-canvas");
    await runChecks(page, "fail");
    await tab(page, "checks");
    note("CQ1c.checks-why", await text(page.locator('[data-testid^="check-why-"]')));
  });
});
