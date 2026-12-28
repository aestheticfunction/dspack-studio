/**
 * Pilot A readiness corrections, PA-3 (docs/repositioning/d1-publication/functional/PILOT-A-READINESS-CORRECTIONS.md, section 4), in the page: a
 * shadcn/ui text field is described the same way wherever it is described. A person can type into it in the preview; what is typed is not collected
 * or sent, because a composition cannot take typed input from it yet (A3-I, unchanged). Experimental build, at both A2UI versions. Run first against
 * main's own artifact at e6f3093, where TF1 fails at its first words and TF2 passes (failing first).
 *
 *   - TF1  shadcn/ui, along the way a designer goes: the insert list, the inspector's heading, a button's "Also sends what was typed in", the
 *          Details' note and data fields, the design system's page, and the simulated agent's surface. What each says is then done: a value is
 *          typed on the canvas and on the surface, the button is pressed, and the value is in nothing that is declared, stored or sent.
 *   - TF2  Astryx, whose text field takes typed input: its words are what they were, and what is typed is sent.
 *
 * Agent-free and local; every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents, tryIt } from "./a5-gate";
import { settled } from "./confirmations";
import { newProject, start } from "./v5";
import { confirmApproval, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });

type Json = Record<string, any>;
const TYPED = "ada-typed-this";

/** A new project on a design system, and in it a blank composition for the first purpose that is not a destructive action. */
async function blank(page: Page, system: "shadcn" | "astryx") {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const project = await newProject(page, "Text field", system);
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("composition-gallery").or(page.getByTestId("empty-open-list")).first().waitFor();
  if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("empty-open-list").click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Contact");
  const purpose = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].find((x) => x.value && !x.disabled && !/destruct/.test(x.value))!.value);
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await showInspector(page);
  return project;
}
const drafts = async (page: Page, project: string) => (JSON.parse((await page.evaluate((k) => localStorage.getItem(k), `composer.experimental.workspace.project.${project}.drafts`)) ?? "{}").data?.drafts ?? []) as Json[];
/** Everything this browser keeps for the page, as text. */
const kept = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
/** The words a choice in the insert list stands under. */
const hint = (page: Page, component: string) => page.locator("label", { has: page.getByTestId(`tt-component-${component}`) }).locator(".cl-picker__hint").evaluate((e) => e.firstChild!.textContent!.trim());
/** Add an element after, or inside, the last element of the starting card. Returns what the list said of it. */
async function insert(page: Page, component: string, label: string) {
  await page.locator("[data-testid^='structure-start@']").last().click();
  await page.getByTestId("tt-add").click();
  const inside = page.getByTestId("tt-pos-inside");
  if ((await inside.count()) && (await inside.isEnabled())) await inside.check();
  const said = await hint(page, component);
  await page.getByTestId(`tt-component-${component}`).check();
  await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
  await expect(page.getByTestId("element-title")).toContainText(label);
  await settled(page);
  return said;
}
const canvasField = (page: Page) => page.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').getByRole("textbox", { name: "Email" });
async function checkedAndApproved(page: Page) {
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
}

/** The reason, in one form, as the report of a conversion has said it since A3. */
const CANNOT = "text field from this design system cannot take typed input in a composition yet";

test("TF1 shadcn/ui (PA-3): every place that describes its text field says it can be typed into in the preview and that what is typed is not sent; and it is not", async ({ page }) => {
  const project = await blank(page, "shadcn");
  // The insert list, in the form the other uncollected controls have.
  expect(await insert(page, "shadcn-text-field", "Email")).toBe("A one-line field, labelled. A person can type into it in the preview. What is typed is not sent.");
  // Its heading in the inspector: true of what the canvas does.
  await expect(page.getByTestId("element-kind")).toHaveText(`A person can type into it in the preview. What is typed is not collected or sent: a ${CANNOT}.`);
  await expect(page.getByTestId("element-inspector")).not.toContainText("can’t type into it");
  await expect(page.getByTestId("input-declare"), "nothing new is offered").toHaveCount(0);
  await canvasField(page).fill(TYPED);
  await expect(canvasField(page), "it can be typed into on the canvas").toHaveValue(TYPED);
  // A button beside it: what its action says of typed values.
  await insert(page, "button", "Save");
  const form = page.getByTestId("action-form");
  await expect(form).toContainText(`Also sends what was typed in`);
  await expect(form).toContainText(`Nothing: a ${CANNOT}.`);
  await expect(form).not.toContainText("No typed field is shown everywhere");
  // Details: the note on what can be changed, and what a data field is not.
  await page.getByTestId("element-back").click();
  await expect(page.getByTestId("structure-note")).toHaveText("To change, add, move or remove an element, or what pressing it sends, select it on the canvas (Select) or in Structure.");
  await expect(page.getByTestId("data-fields")).toContainText(`What a person types into a text field is not a data field, and is not sent: a ${CANNOT}.`);
  await expect(page.getByTestId("data-fields")).not.toContainText("under “What a person types”");
  // Nothing is declared, and what was typed is kept nowhere.
  const draft = (await drafts(page, project))[0]!;
  expect(draft.inputs).toEqual([]);
  expect((draft.actions as Json[]).map((a) => a.carries ?? [])).toEqual([[]]);
  expect(await kept(page)).not.toContain(TYPED);
  // Approved: the same words on the version.
  await checkedAndApproved(page);
  await page.getByTestId("view-structure").click();
  await page.getByTestId("structure-tree").locator("[data-testid^='structure-']").filter({ hasText: "Email" }).last().click();
  await expect(page.getByTestId("element-kind")).toHaveText(`A person can type into it in the preview. What is typed is not collected or sent: a ${CANNOT}.`);
  // As an agent would show it: said beside the surface, and true of it.
  await openAgents(page);
  await tryIt(page, String(draft.id));
  await page.getByTestId("sim-show").click();
  const surface = page.getByTestId("sim-surface");
  await expect(surface).toBeVisible();
  await expect(page.getByTestId("sim-typed")).toHaveText("What a person types into a text field here is not collected or sent, so no agent receives it.");
  await surface.getByRole("textbox", { name: "Email" }).fill(TYPED);
  await surface.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("sim-action-note")).toBeVisible();
  expect(await page.getByTestId("agent-simulation").evaluate((e) => (e as HTMLElement).innerText), "the action says nothing of what was typed").not.toContain(TYPED);
  expect(await kept(page)).not.toContain(TYPED);
  // The design system's own page for the component.
  await page.getByTestId("nav-design-system").click();
  await page.getByTestId("inventory-input").click();
  await expect(page.getByTestId("ds-behaviour")).toHaveText(`Can be typed into where it is drawn. What is typed is not collected or sent: a ${CANNOT}.`);
});

test("TF2 Astryx (PA-3, unchanged): its text field takes typed input, says so in the words it had, and what is typed is sent", async ({ page }) => {
  const project = await blank(page, "astryx");
  expect(await insert(page, "text-input", "Email")).toBe("Something a person types into.");
  await expect(page.getByTestId("element-kind")).toHaveCount(0);
  await expect(page.getByTestId("element-inspector")).toContainText("What a person types");
  await insert(page, "button", "Save");
  await page.getByTestId("action-form").getByLabel("Email").check();
  await expect.poll(async () => ((await drafts(page, project))[0]!.actions as Json[])[0]!.carries).toEqual(["email"]);
  await page.getByTestId("element-back").click();
  await expect(page.getByTestId("structure-note")).toHaveText("To change, add, move or remove an element, or what a person types into it or what pressing it sends, select it on the canvas (Select) or in Structure.");
  await expect(page.getByTestId("data-fields")).toContainText("What a person types is separate: it is set on a text field, under “What a person types”.");
  const draft = (await drafts(page, project))[0]!;
  expect((draft.inputs as Json[]).map((i) => i.name)).toEqual(["email"]);
  await checkedAndApproved(page);
  await openAgents(page);
  await tryIt(page, String(draft.id));
  await page.getByTestId("sim-show").click();
  const surface = page.getByTestId("sim-surface");
  await expect(surface).toBeVisible();
  await expect(page.getByTestId("sim-typed")).toHaveCount(0);
  await surface.getByRole("textbox", { name: "Email" }).fill(TYPED);
  await surface.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("sim-action-note")).toContainText("email");
  await page.getByTestId("nav-design-system").click();
  await page.getByTestId("inventory-text-input").click();
  await expect(page.getByTestId("ds-behaviour")).toHaveText("Collects a value: what is entered is bound to the screen’s data.");
});
