/**
 * Pilot A readiness corrections, RR-N1 (docs/repositioning/d1-publication/functional/PILOT-A-READINESS-CORRECTIONS.md, section 3), in the page: an
 * example's State field and "The rule that refuses it" field keep what is chosen in them. Experimental build, at both A2UI versions, in the Sample
 * (Astryx), an Astryx project and a shadcn/ui project. Run first against main's own artifact at e6f3093, where every test here fails (failing first).
 *
 *   - EF1  State: chosen, changed and cleared, with the pointer and with the keys. After each choice the field shows it, the draft holds it, and
 *          nothing else in the draft is different. It is there after a reload.
 *   - EF2  The rule: the same. Its field has no empty choice: it is cleared by "It is shown", which takes the rule away, as it did.
 *   - EF3  What the checks and the approval make of it: the rule a check names is chosen, the check passes and the approval is offered; an example
 *          held to a state its data does not reach is refused by the check, as it was, and passes once the state is cleared; an example held to a
 *          state only a request reaches is checked and approved. The approved version holds what was chosen.
 *
 * What is stored is read, never written: every choice is made in the page. Agent-free and local; every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { sample, settled, toStates } from "./confirmations";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, draftFrom, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });

type Json = Record<string, any>;
type Place = "the Sample (Astryx)" | "an Astryx project" | "a shadcn/ui project";
const PLACES: Place[] = ["the Sample (Astryx)", "an Astryx project", "a shadcn/ui project"];
const PREFIX = "composer.experimental.workspace.";

interface Opened {
  place: Place;
  /** The composition, and where this workspace keeps its records. */
  id: string;
  store: string;
}

const records = async (page: Page, o: Opened, kind: "drafts" | "versions") =>
  (JSON.parse((await page.evaluate((k) => localStorage.getItem(k), `${o.store}${kind}`)) ?? "{}").data ?? {}) as Json;
const draftOf = async (page: Page, o: Opened) => ((await records(page, o, "drafts")).drafts as Json[]).find((d) => d.id === o.id)!;
const exampleOf = async (page: Page, o: Opened, example: string) => ((await draftOf(page, o)).scenarios as Json[]).find((s) => s.id === example)!;
/** The draft without one field of one example: what a choice in that field must leave as it is. */
const without = (draft: Json, example: string, field: string) => ({ ...draft, scenarios: (draft.scenarios as Json[]).map((s) => (s.id === example ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== field)) : s)) });

/** A draft in the workspace: the Sample's Hotel results, or a new composition in a new project on a packaged design system. */
async function openDraft(page: Page, place: Place): Promise<Opened> {
  if (place === "the Sample (Astryx)") {
    await sample(page, "1440x900");
    await draftFrom(page, 1);
    await settled(page);
    return { place, id: "hotel-results", store: PREFIX };
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const project = await newProject(page, "Example fields", place === "a shadcn/ui project" ? "shadcn" : "astryx");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("composition-gallery").or(page.getByTestId("empty-open-list")).first().waitFor();
  if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("empty-open-list").click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Fields");
  await page.getByTestId("new-composition-purpose").selectOption(await ordinary(page, "new-composition-purpose"));
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  const store = `${PREFIX}project.${project}.`;
  const drafts = (await records(page, { place, id: "", store }, "drafts")).drafts as Json[];
  return { place, id: drafts.at(-1)!.id as string, store };
}
/** The first purpose a list offers that is not a destructive action, which must confirm: each design system names its own. */
const ordinary = (page: Page, list: string) => page.getByTestId(list).evaluate((el) => [...(el as HTMLSelectElement).options].find((x) => x.value && !x.disabled && !/destruct/.test(x.value))!.value);
async function toExample(page: Page, example: string) {
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await page.getByTestId(`example-${example}`).click();
  await expect(page.getByTestId("example-editor")).toBeVisible();
}
/** The page reloaded, and the same example of the same draft open again. */
async function reloaded(page: Page, o: Opened, example: string) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  if (o.place === "the Sample (Astryx)") {
    await settled(page);
    await chooseVersion(page, 5);
  } else {
    await page.getByTestId("nav-compositions").click();
    const entry = page.getByTestId(`gallery-open-${o.id}`);
    await expect(entry.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
    if (await entry.isVisible()) await entry.click();
    await settled(page);
  }
  await toExample(page, example);
}
async function addState(page: Page, name: string) {
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill(name);
  await page.getByTestId("state-new-purpose").selectOption(await ordinary(page, "state-new-purpose"));
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId(`state-row-${name}`)).toBeVisible();
}
/** After a choice: the draft holds it (or, cleared, does not have the field at all), the field shows it, and nothing says it was not applied. */
async function holds(page: Page, o: Opened, example: string, field: "state" | "refusedBy", value: string | undefined, why: string) {
  await expect.poll(async () => (await exampleOf(page, o, example))[field] ?? null, { message: `${why}: stored` }).toBe(value ?? null);
  expect(field in (await exampleOf(page, o, example)), `${why}: the field is stored only where there is a choice`).toBe(value !== undefined);
  const control = page.getByTestId(field === "state" ? "example-state" : "expect-rule");
  if (field === "state" || value !== undefined) await expect(control, `${why}: shown`).toHaveValue(value ?? "");
  await expect(page.getByTestId("example-editor").getByRole("alert")).toHaveCount(0);
}
/** Run the draft's checks, through its own next action. */
async function runChecks(page: Page, result: "pass" | "fail") {
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", result, { timeout: 30_000 });
}
/** What the checks say of one example. */
async function rowOf(page: Page, example: string) {
  await page.getByTestId("tab-checks").click();
  return page.getByTestId(`check-row-${example}`);
}
/** Approve the checked draft: one example of the approved version, as stored. The draft is gone. */
async function approved(page: Page, o: Opened, example: string) {
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
  const version = ((await records(page, o, "versions")).approved as Json[]).filter((v) => v.id === o.id).at(-1)!;
  return (version.scenarios as Json[]).find((s) => s.id === example)!;
}

/* ================================================================== EF1: State */

for (const place of PLACES)
  test(`EF1 State, in ${place} (RR-N1): chosen, changed and cleared, with the pointer and with the keys, it is shown and kept; nothing else changes`, async ({ page }) => {
    const o = await openDraft(page, place);
    await toStates(page);
    await addState(page, "quiet");
    await addState(page, "calm");
    const example = ((await draftOf(page, o)).scenarios as Json[]).find((s) => s.expect === "ok")!.id as string;
    await toExample(page, example);
    const field = page.getByTestId("example-state");
    const before = without(await draftOf(page, o), example, "state");
    await holds(page, o, example, "state", undefined, "to begin with, the data chooses");
    const states = await field.locator("option").evaluateAll((all) => all.map((x) => (x as HTMLOptionElement).value));
    // With the pointer: its list opened by a press, and a choice made in it.
    await field.click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await holds(page, o, example, "state", states[1], "chosen in its list");
    await field.selectOption("quiet");
    await holds(page, o, example, "state", "quiet", "changed");
    await field.selectOption("calm");
    await holds(page, o, example, "state", "calm", "changed again");
    await field.selectOption("");
    await holds(page, o, example, "state", undefined, "cleared");
    // With the keys, its list closed: down to the first state, down to the next, and up again to the empty choice.
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await holds(page, o, example, "state", states[1], "chosen by key");
    await page.keyboard.press("ArrowDown");
    await holds(page, o, example, "state", states[2], "changed by key");
    await page.keyboard.press("ArrowUp");
    await holds(page, o, example, "state", states[1], "changed back by key");
    await page.keyboard.press("ArrowUp");
    await holds(page, o, example, "state", undefined, "cleared by key");
    expect(without(await draftOf(page, o), example, "state"), "nothing else in the draft changed").toEqual(before);
    // Over a reload, chosen and then cleared.
    await field.selectOption("quiet");
    await holds(page, o, example, "state", "quiet", "chosen again");
    await reloaded(page, o, example);
    await holds(page, o, example, "state", "quiet", "after a reload");
    await field.selectOption("");
    await holds(page, o, example, "state", undefined, "cleared after a reload");
  });

/* ================================================================== EF2: the rule */

for (const place of PLACES)
  test(`EF2 The rule that refuses it, in ${place} (RR-N1): chosen, changed and cleared, with the pointer and with the keys, it is shown and kept; nothing else changes`, async ({ page }) => {
    const o = await openDraft(page, place);
    const example = ((await draftOf(page, o)).scenarios as Json[]).find((s) => s.expect === "ok")!.id as string;
    await toExample(page, example);
    const shown = without(await draftOf(page, o), example, "refusedBy");
    await page.getByTestId("expect-refused").click();
    const field = page.getByTestId("expect-rule");
    await expect(field).toBeVisible();
    const rules = await field.locator("option").evaluateAll((all) => all.map((x) => (x as HTMLOptionElement).value));
    expect(rules.length).toBeGreaterThan(3);
    const before = without(await draftOf(page, o), example, "refusedBy");
    // With the pointer: its list opened by a press, and a choice made in it.
    const first = rules.indexOf(await field.inputValue());
    await field.click();
    await page.keyboard.press(first === 0 ? "ArrowDown" : "ArrowUp");
    await page.keyboard.press("Enter");
    await holds(page, o, example, "refusedBy", rules[first === 0 ? 1 : first - 1]!, "chosen in its list");
    await field.selectOption(rules.at(-1)!);
    await holds(page, o, example, "refusedBy", rules.at(-1)!, "changed");
    await field.selectOption(rules[1]!);
    await holds(page, o, example, "refusedBy", rules[1]!, "changed again");
    // With the keys, its list closed.
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await holds(page, o, example, "refusedBy", rules[2]!, "changed by key");
    await page.keyboard.press("End");
    await holds(page, o, example, "refusedBy", rules.at(-1)!, "the last, by key");
    expect(without(await draftOf(page, o), example, "refusedBy"), "nothing else in the draft changed").toEqual(before);
    // Over a reload.
    await reloaded(page, o, example);
    await holds(page, o, example, "refusedBy", rules.at(-1)!, "after a reload");
    // Cleared: the example is shown again, and names no rule.
    await page.getByTestId("expect-shown").click();
    await expect(field).toHaveCount(0);
    await holds(page, o, example, "refusedBy", undefined, "cleared");
    expect(without(await draftOf(page, o), example, "refusedBy"), "the draft is as it was before a rule was asked for").toEqual(shown);
  });

/* ================================================================== EF3: the checks and the approval */

test("EF3 The rule a check names (RR-N1): chosen as the check's words say, the check passes, the approval is offered, and the approved version holds the rule", async ({ page }) => {
  const o = await openDraft(page, "the Sample (Astryx)");
  await toExample(page, "two");
  // Expected to be refused before its data is: the rule is the first in the list, which is not the one that will refuse it.
  await page.getByTestId("expect-refused").click();
  await expect(page.getByTestId("expect-rule")).toBeVisible();
  await page.getByTestId("data-hotels-1-remove").click();
  await expect(page.getByTestId("refusal")).toContainText("A comparison needs at least two options to choose from.");
  await runChecks(page, "fail");
  await expect(page.getByTestId("draft-approve")).toHaveCount(0);
  await expect(await rowOf(page, "two")).toContainText("Choose that rule, or change its data.");
  // The rule it names.
  await toExample(page, "two");
  await page.getByTestId("expect-rule").selectOption("rule.review-offers-alternatives");
  await holds(page, o, "two", "refusedBy", "rule.review-offers-alternatives", "the rule the check names");
  await expect(page.getByTestId("version-status"), "a choice is an edit: the checks are to run again").toHaveAttribute("data-checks", "unchecked");
  await expect(page.getByTestId("draft-approve")).toHaveCount(0);
  await runChecks(page, "pass");
  await expect(await rowOf(page, "two")).toContainText("As expected");
  expect(await approved(page, o, "two")).toMatchObject({ expect: "refused", refusedBy: "rule.review-offers-alternatives" });
});

test("EF3 A state its data does not reach (RR-N1): an example held to it is refused by the check, as it was; cleared, as the check's words say, it passes", async ({ page }) => {
  const o = await openDraft(page, "the Sample (Astryx)");
  await toExample(page, "two");
  // Two hotels, and the state for none.
  await page.getByTestId("example-state").selectOption("empty");
  await holds(page, o, "two", "state", "empty", "a state its data does not reach");
  await runChecks(page, "fail");
  await expect(page.getByTestId("draft-approve")).toHaveCount(0);
  await expect(await rowOf(page, "two")).toContainText("Its state does not fit its data. Choose another state, or let the data choose it.");
  await toExample(page, "two");
  await page.getByTestId("example-state").selectOption("");
  await holds(page, o, "two", "state", undefined, "the data chooses");
  await runChecks(page, "pass");
  expect("state" in (await approved(page, o, "two"))).toBe(false);
});

for (const place of ["an Astryx project", "a shadcn/ui project"] as const)
  test(`EF3 A state only a request reaches, in ${place} (RR-N1): an example held to it draws it; checked and approved, the version holds the state`, async ({ page }) => {
    const o = await openDraft(page, place);
    await toStates(page);
    await addState(page, "later");
    const states = ((await draftOf(page, o)).states as Json[]).map((s) => s.id as string);
    const example = ((await draftOf(page, o)).scenarios as Json[])[0]!.id as string;
    await toExample(page, example);
    // Both states are always shown, so the data chooses the first and only a request reaches the second.
    await page.getByTestId("example-state").selectOption(states[1]!);
    await holds(page, o, example, "state", states[1], "held to the second state");
    await runChecks(page, "pass");
    expect(await approved(page, o, example)).toMatchObject({ expect: "ok", state: states[1] });
  });
