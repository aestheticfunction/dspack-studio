/**
 * Pilot A readiness assessment (not part of any suite): RR-N1. What an example's State field and its "by the rule" field keep, through the real
 * authoring path: the editor's control, the queued edit, the stored draft, the checks and what approval then offers.
 *   N1a  select, change and clear a State; the fields beside it that go through the same queue (the name, the expectation, a data value).
 *   N1b  the rule field: chosen by mouse and by keyboard; and the one path that does set a rule (the expectation's own default).
 *   N1c  what the checks and the approval make of it: an example that asks for a state by data alone, and a state only a request can reach.
 * Each runs in the Sample (Astryx), a new Astryx project and a new shadcn/ui project, in both A2UI projects of ra.config.ts.
 */
import { expect, test } from "./a2ui-version";
import { settled, toStates } from "./confirmations";
import { chooseVersion } from "./workspace";
import { WHERES, addState, note, openDraft, rewriteStored, storedDraft, toExamples, type Json, type Opened, type Where } from "./ra-lib";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 15_000 });

const WAIT = 1200;
/** After a reload: the same draft again, on its Examples. */
async function again(page: import("@playwright/test").Page, where: Where, o: Opened) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  if (where === "sample-astryx") {
    await settled(page);
    await chooseVersion(page, 5);
  } else {
    await page.getByTestId("nav-compositions").click();
    const open = page.getByTestId(`gallery-open-${o.id}`);
    if (await open.isVisible().catch(() => false)) await open.click();
    await settled(page);
  }
  await toExamples(page);
}

for (const where of WHERES) {
  test(`N1a ${where}: an example's State, selected, changed and cleared; and the fields beside it`, async ({ page }, info) => {
    const o = await openDraft(page, where);
    await toStates(page);
    await addState(page, "quiet");
    await addState(page, "calm");
    const d0 = await storedDraft(page, o);
    const got: Json = { p: "N1a", where, project: info.project.name, states: d0.states.map((s: Json) => ({ id: s.id, guard: s.guard })) };
    const exId = (d0.scenarios as Json[]).find((s) => s.expect === "ok")!.id as string;
    const ex = async () => ((await storedDraft(page, o)).scenarios as Json[]).find((s) => s.id === exId)!;
    await toExamples(page);
    await page.getByTestId(`example-${exId}`).click();
    const field = page.getByTestId("example-state");
    got.options = await field.locator("option").evaluateAll((a) => a.map((x) => (x as HTMLOptionElement).value));

    // 1. Select, with nothing chosen before.
    await field.selectOption("quiet");
    await page.waitForTimeout(WAIT);
    got.select = { chosen: "quiet", shown: await field.inputValue(), stored: (await ex()).state ?? null, refusals: await page.locator(".cl-field__error").allInnerTexts() };

    // 2. The fields beside it, through the same queued edit: the name, a data value, the expectation.
    await page.getByTestId("edit-example-title").fill("RA renamed");
    await page.getByTestId("edit-example-title").blur();
    await page.waitForTimeout(WAIT);
    got.title = { typed: "RA renamed", stored: (await ex()).title ?? null };
    await page.getByTestId("expect-refused").click();
    await page.waitForTimeout(WAIT);
    got.expectation = { chosen: "refused", stored: (await ex()).expect, refusedBy: (await ex()).refusedBy ?? null };
    await page.getByTestId("expect-shown").click();
    await page.waitForTimeout(WAIT);
    got.expectationBack = { chosen: "ok", stored: (await ex()).expect, refusedBy: (await ex()).refusedBy ?? null };

    // 3. Change and clear: the example is given a state where the draft is kept (read back by the application's own loader), then the field is used.
    await rewriteStored(page, o, (d) => void ((d.scenarios as Json[]).find((s) => s.id === exId)!.state = "quiet"));
    await again(page, where, o);
    await page.getByTestId(`example-${exId}`).click();
    got.loaded = { shown: await field.inputValue(), stored: (await ex()).state ?? null };
    await field.selectOption("calm");
    await page.waitForTimeout(WAIT);
    got.change = { chosen: "calm", shown: await field.inputValue(), stored: (await ex()).state ?? null };
    await field.selectOption("");
    await page.waitForTimeout(WAIT);
    got.clear = { chosen: "", shown: await field.inputValue(), stored: (await ex()).state ?? null };
    // By the keyboard.
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(WAIT);
    got.keyboard = { shown: await field.inputValue(), stored: (await ex()).state ?? null };
    note(got);
    expect(got.options).toContain("quiet");
  });

  test(`N1b ${where}: the rule that should refuse an example, chosen by mouse and by keyboard`, async ({ page }, info) => {
    const o = await openDraft(page, where);
    const d0 = await storedDraft(page, o);
    const got: Json = { p: "N1b", where, project: info.project.name };
    const exId = (d0.scenarios as Json[]).find((s) => s.expect === "ok")!.id as string;
    const ex = async () => ((await storedDraft(page, o)).scenarios as Json[]).find((s) => s.id === exId)!;
    await toExamples(page);
    await page.getByTestId(`example-${exId}`).click();
    await page.getByTestId("expect-refused").click();
    await page.waitForTimeout(WAIT);
    const rule = page.getByTestId("expect-rule");
    got.rules = await rule.locator("option").evaluateAll((a) => a.map((x) => (x as HTMLOptionElement).value));
    got.first = { shown: await rule.inputValue(), stored: (await ex()).refusedBy ?? null };
    const last = (got.rules as string[]).at(-1)!;
    const mid = (got.rules as string[])[Math.floor((got.rules as string[]).length / 2)]!;
    await rule.selectOption(last);
    await page.waitForTimeout(WAIT);
    got.mouse = { chosen: last, shown: await rule.inputValue(), stored: (await ex()).refusedBy ?? null };
    await rule.selectOption(mid);
    await page.waitForTimeout(WAIT);
    got.mouse2 = { chosen: mid, shown: await rule.inputValue(), stored: (await ex()).refusedBy ?? null };
    await rule.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(WAIT);
    got.keyboard = { shown: await rule.inputValue(), stored: (await ex()).refusedBy ?? null };
    got.issues = await page.getByTestId("example-editor").locator(".cl-field__error, [data-testid='example-issues']").allInnerTexts();
    note(got);
    expect((got.rules as string[]).length).toBeGreaterThan(0);
  });
}

/* ================================================================== N1c: through the checks to what approval offers */

const bar = (page: import("@playwright/test").Page) => page.getByTestId("version-status");
async function runChecks(page: import("@playwright/test").Page) {
  // The version's primary action when the draft is not checked as it is now; otherwise "Run the checks again", in Checks.
  // Run checks is the version's primary action only while the draft is not checked as it is now. Where it is not offered, nothing has changed
  // since the last check, and the standing is read as it is (rerun: false).
  const rerun = await page.getByTestId("draft-run-checks").isVisible();
  if (rerun) await page.getByTestId("draft-run-checks").click();
  await expect(bar(page)).toHaveAttribute("data-checks", /^(pass|fail)$/, { timeout: 60_000 });
  await settled(page);
  return { rerun, checks: await bar(page).getAttribute("data-checks"), words: await bar(page).innerText(), approve: await page.getByTestId("draft-approve").count() };
}

test("N1c sample-astryx: an example expected to be refused before its data is, then held to the rule that does refuse it", async ({ page }, info) => {
  const o = await openDraft(page, "sample-astryx");
  const got: Json = { p: "N1c", where: "sample-astryx", project: info.project.name };
  const ex = async () => ((await storedDraft(page, o)).scenarios as Json[]).find((s) => s.id === "two")!;
  await toExamples(page);
  await page.getByTestId("example-two").click();
  // The expectation first: nothing refuses the example yet, so the rule is the first in the list.
  await page.getByTestId("expect-refused").click();
  await page.waitForTimeout(WAIT);
  got.expectedFirst = (await ex()).refusedBy ?? null;
  // Then the data: one hotel, which "a comparison needs at least two options" refuses.
  await page.getByTestId("data-hotels-1-remove").click();
  await page.waitForTimeout(WAIT);
  got.refusalShown = (await page.getByTestId("refusal").innerText()).slice(0, 200);
  got.checks1 = await runChecks(page);
  await page.getByTestId("tab-checks").click();
  got.why1 = (await page.getByTestId("check-row-two").innerText()).replace(/\s+/g, " ").slice(0, 400);
  // The words say to choose that rule. Chosen:
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("example-two").click();
  await page.getByTestId("expect-rule").selectOption("rule.review-offers-alternatives");
  await page.waitForTimeout(WAIT);
  got.chosen = { chosen: "rule.review-offers-alternatives", shown: await page.getByTestId("expect-rule").inputValue(), stored: (await ex()).refusedBy ?? null };
  got.checks2 = await runChecks(page);
  // The path that does set it: shown, then refused again, which takes the rule refusing it now.
  await page.getByTestId("expect-shown").click();
  await page.waitForTimeout(WAIT);
  await page.getByTestId("expect-refused").click();
  await page.waitForTimeout(WAIT);
  got.afterToggle = { shown: await page.getByTestId("expect-rule").inputValue(), stored: (await ex()).refusedBy ?? null };
  got.checks3 = await runChecks(page);
  note(got);
});

for (const where of ["project-astryx", "project-shadcn"] as const) {
  test(`N1c ${where}: a second state without a condition, an example that should show the first, the checks and what approval offers`, async ({ page }, info) => {
    const o = await openDraft(page, where);
    const got: Json = { p: "N1c", where, project: info.project.name };
    await toStates(page);
    await addState(page, "done");
    got.states = (await storedDraft(page, o)).states.map((s: Json) => ({ id: s.id, guard: s.guard }));
    got.rows = (await page.getByTestId("states-editor").locator(".cl-states__when").allInnerTexts()).map((t) => t.replace(/\s+/g, " "));
    got.warning = (await page.getByTestId("states-unreachable").count()) ? (await page.getByTestId("states-unreachable").innerText()).replace(/\s+/g, " ") : null;
    const ex = async () => ((await storedDraft(page, o)).scenarios as Json[]).find((s) => s.id === "example")!;
    await toExamples(page);
    await page.getByTestId("example-example").click();
    await page.getByTestId("example-state").selectOption("start");
    await page.waitForTimeout(WAIT);
    got.askedForStart = { shown: await page.getByTestId("example-state").inputValue(), stored: (await ex()).state ?? null };
    got.checks = await runChecks(page);
    await page.getByTestId("tab-checks").click();
    got.checkRow = (await page.getByTestId("check-row-example").innerText()).replace(/\s+/g, " ").slice(0, 300);
    note(got);
  });
}
