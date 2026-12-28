/**
 * Independent acceptance review of PR #206 (Pilot A readiness corrections). The review's own probes: not part of any suite, never committed to the
 * candidate. Run from a scratch copy of the candidate's e2e folder, against built artifacts served as files, at both A2UI versions.
 *
 *   RV1  RR-N1, edits applied late: the browser's digest is slowed (the application is not changed), so each choice waits in the queue while the page
 *        has already put the field back. Several choices made before any is applied: the last one made is what is shown and stored, in both fields.
 *   RV2  RR-N1, the keys a person might use other than the arrows: a letter (type-ahead), Home, End, PageDown, and Alt+ArrowDown to open, Enter to choose.
 *   RV3  RR-N1, the stored form: the drafts record (its schema, version and every key of it) is what `main` writes for the same steps; a choice adds one
 *        key to one example and clearing it takes that key away; the checks' result for a draft whose fields were never touched is unchanged.
 *   RV4  PA-3, beyond the text field: what the inspector says of the other shadcn/ui form controls, and whether each can be typed into or changed on the
 *        canvas. Reported, not asserted, except that the text field's own words are true of it.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { sample, settled } from "./confirmations";
import { newProject, start } from "./v5";
import { draftFrom, showInspector } from "./workspace";

type Json = Record<string, any>;
const KEY = "composer.experimental.workspace.drafts";
const record = async (page: Page, key = KEY) => JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? "null") as Json;
const example = async (page: Page, id: string) => (((await record(page)).data.drafts as Json[]).find((d) => d.id === "hotel-results")!.scenarios as Json[]).find((s) => s.id === id)!;

const slowEdits = (page: Page) =>
  page.addInitScript(() => {
    const real = crypto.subtle.digest.bind(crypto.subtle);
    const w = window as unknown as { digestDelay: number };
    w.digestDelay = 0;
    crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
      if (w.digestDelay) await new Promise((done) => setTimeout(done, w.digestDelay));
      return real(...a);
    }) as typeof crypto.subtle.digest;
  });
const applyAfter = (page: Page, ms: number) => page.evaluate((d) => void ((window as unknown as { digestDelay: number }).digestDelay = d), ms);

async function sampleDraft(page: Page, ex = "two") {
  await sample(page, "1440x900");
  await draftFrom(page, 1);
  await settled(page);
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await page.getByTestId(`example-${ex}`).click();
  await expect(page.getByTestId("example-editor")).toBeVisible();
}
/** The stored value once it has not changed for a second and a half. */
async function atRest(page: Page, ex: string, field: string) {
  let now = (await example(page, ex))[field] ?? null;
  for (let since = Date.now(); Date.now() - since < 1500; ) {
    await page.waitForTimeout(100);
    const next = (await example(page, ex))[field] ?? null;
    if (next !== now) [now, since] = [next, Date.now()];
  }
  return now;
}

test("RV1 RR-N1, edits applied late: several choices made before any is applied; the last made is shown and stored, in State and in the rule", async ({ page }, info) => {
  test.setTimeout(120_000);
  await slowEdits(page);
  await sampleDraft(page);
  const state = page.getByTestId("example-state");
  const trace: Json[] = [];
  for (const delay of [300, 900]) {
    await applyAfter(page, delay);
    // Three choices, none awaited: each is made while the earlier ones wait.
    const shownRightAfter: string[] = [];
    for (const v of ["confirm", "ready", "", "empty"]) {
      await state.selectOption(v);
      shownRightAfter.push(await state.inputValue());
    }
    const storedAtOnce = (await example(page, "two")).state ?? null;
    const stored = await atRest(page, "two", "state");
    trace.push({ field: "state", delay, shownRightAfter, storedAtOnce, storedAtRest: stored, shownAtRest: await state.inputValue() });
    expect(stored, `state, edits applied ${delay} ms late`).toBe("empty");
    await expect(state).toHaveValue("empty");
    // And cleared, late.
    await state.selectOption("");
    expect(await atRest(page, "two", "state")).toBe(null);
    expect("state" in (await example(page, "two"))).toBe(false);
    await expect(state).toHaveValue("");
  }
  await applyAfter(page, 0);
  await page.getByTestId("expect-refused").click();
  const rule = page.getByTestId("expect-rule");
  await expect(rule).toBeVisible();
  const rules = await rule.locator("option").evaluateAll((all) => all.map((x) => (x as HTMLOptionElement).value));
  await expect.poll(async () => (await example(page, "two")).refusedBy ?? null).toBe(rules[0]);
  for (const delay of [300, 900]) {
    await applyAfter(page, delay);
    for (const v of [rules[2]!, rules.at(-1)!, rules[1]!, rules[3]!]) await rule.selectOption(v);
    const stored = await atRest(page, "two", "refusedBy");
    trace.push({ field: "refusedBy", delay, storedAtRest: stored, shownAtRest: await rule.inputValue() });
    expect(stored, `rule, edits applied ${delay} ms late`).toBe(rules[3]);
    await expect(rule).toHaveValue(rules[3]!);
    await rule.selectOption(rules[0]!);
    expect(await atRest(page, "two", "refusedBy")).toBe(rules[0]);
  }
  await applyAfter(page, 0);
  console.log(`RV1 ${info.project.name} ${JSON.stringify(trace)}`);
});

test("RV2 RR-N1, other keys: a letter, Home, End, PageDown, and the list opened with Alt+ArrowDown; each choice is shown and stored", async ({ page }, info) => {
  await sampleDraft(page);
  const state = page.getByTestId("example-state");
  const labels = await state.locator("option").evaluateAll((all) => all.map((x) => [(x as HTMLOptionElement).value, x.textContent ?? ""] as const));
  const seen: Json[] = [];
  const after = async (what: string, field: "state" | "refusedBy", control = state) => {
    const shown = await control.inputValue();
    await expect.poll(async () => (await example(page, "two"))[field] ?? null, { message: `${what}: stored is what is shown` }).toBe(shown || null);
    await expect(control).toHaveValue(shown);
    seen.push({ what, field, shown });
    return shown;
  };
  await state.focus();
  await page.keyboard.press("End");
  expect(await after("End", "state")).toBe(labels.at(-1)![0]);
  await page.keyboard.press("Home");
  expect(await after("Home", "state")).toBe("");
  // A letter: the first state whose label begins with it.
  const target = labels.find(([v]) => v)!;
  await page.keyboard.press(target[1].trim()[0]!.toLowerCase());
  expect(await after(`the letter "${target[1].trim()[0]!.toLowerCase()}"`, "state")).not.toBe("");
  await page.keyboard.press("Home");
  await after("Home again", "state");
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await after("opened with Alt+ArrowDown, two down, Enter", "state")).toBe(labels[2]![0]);
  await page.keyboard.press("Home");
  expect(await after("cleared with Home", "state")).toBe("");
  expect("state" in (await example(page, "two"))).toBe(false);
  await page.getByTestId("expect-refused").click();
  const rule = page.getByTestId("expect-rule");
  await expect(rule).toBeVisible();
  const rules = await rule.locator("option").evaluateAll((all) => all.map((x) => (x as HTMLOptionElement).value));
  await rule.focus();
  await page.keyboard.press("End");
  expect(await after("End", "refusedBy", rule)).toBe(rules.at(-1));
  await page.keyboard.press("PageUp");
  await after("PageUp", "refusedBy", rule);
  await page.keyboard.press("Home");
  expect(await after("Home", "refusedBy", rule)).toBe(rules[0]);
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await after("opened with Alt+ArrowDown, one down, Enter", "refusedBy", rule)).toBe(rules[1]);
  console.log(`RV2 ${info.project.name} ${JSON.stringify(seen)}`);
});

test("RV3 RR-N1, the stored form: the record as written, before a choice, with one, and cleared; and the checks of an untouched draft", async ({ page }, info) => {
  await sampleDraft(page);
  const shape = (v: unknown): unknown => (Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Json).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, shape(x)])) : typeof v);
  const before = await record(page);
  const draftBefore = (before.data.drafts as Json[]).find((d) => d.id === "hotel-results")!;
  // The checks of the draft as it was made, before either field is touched.
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /pass|fail/, { timeout: 30_000 });
  const checks = await page.getByTestId("version-status").getAttribute("data-checks");
  await page.getByTestId("tab-checks").click();
  const rows = await page.locator("[data-testid^='check-row-']").evaluateAll((all) => all.map((r) => [r.getAttribute("data-testid"), (r as HTMLElement).innerText.replace(/\s+/g, " ").trim()]));
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("example-two").click();
  let chosen: Json | null = null;
  let cleared: Json | null = null;
  const state = page.getByTestId("example-state");
  await state.selectOption("ready");
  await page.waitForTimeout(1500);
  if (((await example(page, "two")).state ?? null) === "ready") {
    chosen = ((await record(page)).data.drafts as Json[]).find((d) => d.id === "hotel-results")!;
    await state.selectOption("");
    await expect.poll(async () => "state" in (await example(page, "two"))).toBe(false);
    cleared = ((await record(page)).data.drafts as Json[]).find((d) => d.id === "hotel-results")!;
  }
  const strip = (d: Json) => JSON.stringify({ ...d, scenarios: (d.scenarios as Json[]).map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== "state"))) });
  console.log(
    `RV3 ${info.project.name} ${JSON.stringify({
      envelope: { schema: before.schema, version: before.version, keys: Object.keys(before).sort(), dataKeys: Object.keys(before.data).sort() },
      draftShape: shape(draftBefore),
      draftKeys: Object.keys(draftBefore),
      exampleTwoBefore: Object.keys((draftBefore.scenarios as Json[]).find((s) => s.id === "two")!),
      checks,
      rows,
      afterAChoice: chosen ? { exampleTwo: Object.keys((chosen.scenarios as Json[]).find((s) => s.id === "two")!), state: (chosen.scenarios as Json[]).find((s) => s.id === "two")!.state, restSame: strip(chosen) === strip(draftBefore) } : "the choice was not stored",
      afterClearing: cleared ? { exampleTwo: Object.keys((cleared.scenarios as Json[]).find((s) => s.id === "two")!), sameAsBefore: JSON.stringify(cleared) === JSON.stringify(draftBefore) } : null,
    })}`,
  );
});

test("RV4 PA-3, the other shadcn/ui form controls: what the inspector says of each, and what the canvas lets a person do to it", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const project = await newProject(page, "Controls", "shadcn");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("composition-gallery").or(page.getByTestId("empty-open-list")).first().waitFor();
  if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("empty-open-list").click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Controls");
  const purpose = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].find((x) => x.value && !x.disabled && !/destruct/.test(x.value))!.value);
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await showInspector(page);
  const canvas = page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)');
  const out: Json[] = [];
  for (const [component, label] of [["shadcn-text-field", "Email"], ["shadcn-textarea", "Notes"], ["shadcn-checkbox", "Agree"], ["shadcn-switch", "Alerts"], ["shadcn-select", "Plan"]] as const) {
    await page.locator("[data-testid^='structure-start@']").last().click();
    await page.getByTestId("tt-add").click();
    const inside = page.getByTestId("tt-pos-inside");
    if ((await inside.count()) && (await inside.isEnabled())) await inside.check();
    const choice = page.getByTestId(`tt-component-${component}`);
    if (!(await choice.count())) {
      out.push({ component, offered: false });
      await page.keyboard.press("Escape");
      continue;
    }
    const hint = await page.locator("label", { has: choice }).locator(".cl-picker__hint").evaluate((e) => e.firstChild!.textContent!.trim());
    await choice.check();
    await page.getByTestId("tt-label").fill(label);
    await page.getByTestId("tt-add-confirm").click();
    await expect(page.getByTestId("tt-add-confirm")).toHaveCount(0);
    await settled(page);
    // What is selected after an insert is the element itself or the field that wraps it: both are recorded, the wrapped control's own heading too.
    const heading = async () => ({ title: await page.getByTestId("element-title").innerText(), kind: (await page.getByTestId("element-kind").count()) ? await page.getByTestId("element-kind").innerText() : null });
    const selected = await heading();
    const kind: Json = { selected };
    const inner = page.getByTestId("structure-tree").locator("[data-testid^='structure-']").filter({ hasText: /^(Textarea|Long text|Checkbox|Switch|Select)\b/ }).last();
    if (selected.title === "Field" && (await inner.count())) {
      await inner.click();
      kind.control = await heading();
    }
    // What the canvas lets a person do: type, where it is a text box.
    let canvasDoes = "not tried";
    const box = canvas.getByRole("textbox", { name: label });
    if (await box.count()) {
      const typed = await box
        .first()
        .fill("rv-typed", { timeout: 3000 })
        .then(async () => (await box.first().inputValue()) === "rv-typed")
        .catch(() => false);
      canvasDoes = typed ? "a text box; typing into it changes what it shows" : "a text box; it does not take typing";
    } else canvasDoes = "no text box by that name on the canvas";
    out.push({ component, hint, inspectorHeading: kind, canvasDoes });
  }
  // Read when each was inserted. A later edit redraws the canvas, and what was typed into the drawn field is then gone: it is kept nowhere.
  const laterText = await canvas.getByRole("textbox", { name: "Email" }).first().inputValue();
  console.log(`RV4 ${info.project.name} ${JSON.stringify({ controls: out, emailAfterLaterEdits: laterText })}`);
  expect(out[0]!.canvasDoes, "the text field can be typed into on the canvas, as its words say").toBe("a text box; typing into it changes what it shows");
  const stored = JSON.stringify(await page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }]));
  expect(stored, "and what was typed is kept nowhere").not.toContain("rv-typed");
  const draft = ((await record(page, `composer.experimental.workspace.project.${project}.drafts`)).data.drafts as Json[])[0]!;
  console.log(`RV4 ${info.project.name} ${JSON.stringify({ controls: out, inputsDeclared: draft.inputs })}`);
});
