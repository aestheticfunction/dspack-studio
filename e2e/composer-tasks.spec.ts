/**
 * Task planning and completeness (experimental, local and synthetic), in a real browser on the real canvas:
 * - the task chooser, with each task's preflight; fresh-device preparation of the enterprise task in the Library;
 * - Convert an estimate to a project: fixed and capability-based selection, preconditions, invalid configuration,
 *   unexpected and unacceptable tool data, cancel before commitment, failed, pending and unknown outcomes, duplicate
 *   refusal, no eligible composition, and withdrawal mid-session;
 * - task completeness in Inspect, judged from the run's own trace: evidence links into the Trace without changing the
 *   canvas, and no false completion for a success about another estimate;
 * - phone width and keyboard; the six appearances never change the rendered composition; axe on every state.
 *
 * PLAYGROUND_SHOTS=1 writes the screenshots to docs/repositioning/m1/tasks/.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import type { Page } from "@playwright/test";
import { openSample } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const ENTERPRISE = ["estimate-review", "project-setup", "conversion-review"];

async function openLibrary(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const lib = (page: Page) => page.getByTestId("composition-library");
const frame = (page: Page) => page.getByTestId("pg-frame");
const card = (page: Page) => page.getByTestId("pg-task-convert-estimate");
const shot = async (page: Page, name: string) => {
  if (process.env.PLAYGROUND_SHOTS) await page.screenshot({ path: `docs/repositioning/m1/tasks/${name}.png` });
};
const axe = async (page: Page, what: string) => {
  const r = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
  expect(r.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
};

/**
 * Fresh-device preparation: each packaged enterprise draft is opened in the Library, its checks (already run on
 * opening) pass, and a person approves it with the existing confirmation. Nothing is approved silently.
 */
async function approveInLibrary(page: Page, ids: string[] = ENTERPRISE) {
  await page.getByTestId("seg-compositions").click();
  for (const id of ids) {
    if ((await lib(page).getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId(`library-item-${id}`).click();
    await ready(page);
    if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    await page.getByTestId("tab-design").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 20_000 });
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId(`library-item-${id}`)).toContainText("v1 · Approved");
  }
}
async function playground(page: Page) {
  await page.getByTestId("seg-playground").click();
  await expect(page.getByTestId("pg-canvas")).toBeVisible();
}
async function prepared(page: Page, ids: string[] = ENTERPRISE) {
  await openLibrary(page);
  await approveInLibrary(page, ids);
  await playground(page);
}
async function start(page: Page) {
  await page.getByTestId("pg-start-convert-estimate").or(page.getByTestId("pg-restart")).first().click();
  await expect(frame(page)).toHaveAttribute("data-composition", "estimate-review");
}
async function mode(page: Page, m: "experience" | "inspect") {
  await page.getByTestId(`pg-mode-${m}`).click();
  await expect(page.getByTestId(`pg-mode-${m}`)).toHaveAttribute("aria-pressed", "true");
}
async function conditions(page: Page) {
  await mode(page, "inspect");
  const d = page.getByTestId("pg-conditions");
  if ((await d.getAttribute("open")) === null) await page.getByTestId("pg-conditions-toggle").click();
}
async function closeConditions(page: Page) {
  const d = page.getByTestId("pg-conditions");
  if ((await d.getAttribute("open")) !== null) await page.getByTestId("pg-conditions-toggle").click();
}
async function taskTab(page: Page) {
  if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("pg-tab-task").click();
  return page.getByTestId("pg-task-tab");
}
const status = (page: Page) => page.getByTestId("pg-completeness");
const requirement = (page: Page, id: string) => page.locator(`[data-testid="pg-requirements"] [data-requirement="${id}"]`);

async function review(page: Page, estimate = "E-1042") {
  await frame(page).getByRole("button", { name: `Review ${estimate}` }).click();
}
async function configure(page: Page, p: { name?: string; owner?: string; start?: string } = {}) {
  const f = frame(page);
  await expect(f).not.toHaveAttribute("aria-busy", "true");
  await f.getByLabel("Project name").fill(p.name ?? "Harbor Clinic fit-out 2027");
  await f.getByLabel("Project owner").fill(p.owner ?? "Avery Lindqvist");
  await f.getByLabel("Start date").fill(p.start ?? "2027-02-01");
  await expect(f.getByLabel("Project name")).toHaveValue(p.name ?? "Harbor Clinic fit-out 2027");
  await f.getByRole("button", { name: "Review the conversion" }).click();
}
async function toConfirm(page: Page) {
  await review(page);
  await frame(page).getByRole("button", { name: "Set up the project" }).click();
  await expect(frame(page)).toHaveAttribute("data-composition", "project-setup");
  await configure(page);
  await expect(frame(page)).toHaveAttribute("data-composition", "conversion-review");
}
const convert = (page: Page) => frame(page).getByRole("button", { name: "Convert to project" }).click();

test.describe("Task planning and completeness", () => {
  test("fresh device: both tasks in the chooser, each with its own preflight; the enterprise drafts are approved in the Library by a person; then ready", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await playground(page);
    // D1.1a (decision 223): the sample world makes Reserve a hotel ready on a fresh device; the estimate task stays
    // the designer's own approval exercise.
    await expect(page.getByTestId("pg-task-reserve-hotel")).toHaveAttribute("data-ready", "true");
    await expect(card(page)).toHaveAttribute("data-ready", "false");
    const pre = card(page).getByTestId("pg-preflight");
    await expect(pre).toContainText("Cannot run yet. Estimate review has no version agents can use.");
    await expect(pre).toContainText("v1: Only an approved version can be used by agents; this is a draft.");
    await expect(pre).toContainText("Later: Project setup (chosen by capability) has no composition that meets it");
    await expect(pre).toContainText("Later: Conversion review has no version agents can use");
    await axe(page, "chooser, fresh device");
    await shot(page, "01-chooser-fresh");
    // Start and see where it stops: the run stops at the first step; nothing is used in its place.
    await card(page).getByTestId("pg-start-convert-estimate").click();
    await expect(page.getByTestId("pg-blocked")).toContainText("Estimate review has no version agents can use, so this run stopped.");
    await expect(frame(page)).toHaveCount(0);
    // The route to the Library, on the exact composition.
    await page.getByTestId("pg-blocked").getByTestId("pg-fix-in-library").click();
    await expect(page.getByTestId("library-item-estimate-review")).toHaveAttribute("aria-current", "true");
    await approveInLibrary(page);
    await playground(page);
    await page.getByTestId("pg-restart").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "estimate-review");
    await page.getByTestId("pg-restart").click();
    await expect(page.getByTestId("pg-version")).toHaveText("v1 · exact version");
    // A fresh chooser now says it is ready, and which step is chosen by capability.
    await page.reload();
    await ready(page);
    await playground(page);
    await expect(card(page)).toHaveAttribute("data-ready", "true");
    await expect(card(page).getByTestId("pg-preflight")).toHaveText("Ready: Estimate review v1 · Project setup v1 (by capability) · Conversion review v1");
    await shot(page, "02-chooser-ready");
  });

  test("a successful conversion: typed request, fixed and capability selection, every requirement met with evidence; evidence opens the Trace without changing the canvas; a duplicate is refused and never counted", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await prepared(page);
    await page.getByTestId("pg-goal").fill("Convert an estimate to a project");
    await page.getByTestId("pg-ask").click();
    await expect(frame(page)).toHaveAttribute("data-composition", "estimate-review");
    await expect(frame(page)).toHaveAttribute("data-state", "list");
    await shot(page, "03-estimates");
    await review(page);
    await expect(frame(page)).toHaveAttribute("data-state", "detail");
    await expect(frame(page)).toContainText("Approved");
    await frame(page).getByRole("button", { name: "Set up the project" }).click();
    await expect(frame(page)).toHaveAttribute("data-composition", "project-setup");
    await shot(page, "04-setup");
    await configure(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "conversion-review");
    await expect(frame(page)).toContainText("Convert E-1042 to a project?");
    await shot(page, "05-confirm");
    // In progress before the commitment.
    await mode(page, "inspect");
    const tab = await taskTab(page);
    await expect(status(page)).toHaveAttribute("data-status", "in-progress");
    await expect(requirement(page, "confirmed")).toHaveAttribute("data-met", "false");
    await convert(page);
    await expect(page.getByTestId("pg-outcome")).toContainText("Project created (simulated)");
    await expect(status(page)).toHaveAttribute("data-status", "completed");
    await expect(status(page)).toContainText("Completed. Every requirement has evidence in this run. For E-1042.");
    for (const id of ["reviewed", "configured", "validated", "confirmed", "created"]) await expect(requirement(page, id)).toHaveAttribute("data-met", "true");
    await expect(tab.getByTestId("pg-objective")).toContainText("Convert an estimate to a project.");
    await axe(page, "task tab, completed");
    await shot(page, "06-completed-task");
    // Evidence: a link into the Trace; the canvas does not change.
    const surface = await frame(page).getAttribute("data-surface");
    await tab.locator('[data-testid^="pg-evidence-created-"]').last().click();
    await expect(page.getByTestId("pg-trace-tab")).toBeVisible();
    await expect(page.getByTestId("pg-viewing")).toBeVisible();
    await expect(page.getByTestId("pg-step")).toContainText("succeeded");
    expect(await frame(page).getAttribute("data-surface")).toBe(surface);
    // The capability step's selection, with its candidates.
    await page.getByTestId("pg-back-to-latest").click();
    const found = page.locator('[data-testid="pg-trace-list"] [data-kind="discovered"]').nth(1);
    await found.getByRole("button").click();
    await expect(page.getByTestId("pg-step")).toContainText("Chosen by capability");
    await page.getByTestId("pg-candidates").locator("summary").click();
    await expect(page.getByTestId("pg-candidates")).toContainText("Project setup v1: meets the step.");
    await expect(page.getByTestId("pg-candidates")).toContainText("Hotel results v1: does not meet it");
    await shot(page, "07-capability-candidates");
    // A duplicate confirmation, sent as a negative test: refused by the host, and never evidence.
    await conditions(page);
    await page.getByTestId("pg-test-confirming").click();
    await expect(page.getByTestId("pg-test-result")).toContainText("Refused");
    await closeConditions(page);
    await page.getByTestId("pg-tab-task").click();
    await expect(status(page)).toHaveAttribute("data-status", "completed");
    await page.getByTestId("pg-rejected-confirmed").locator("summary").click();
    await expect(page.getByTestId("pg-rejected-confirmed")).toContainText("a negative test, not part of the journey");
    // The machine-readable contract and evaluation, and the trace, versioned.
    await page.getByTestId("pg-contract").locator("summary").click();
    const contract = JSON.parse((await page.getByTestId("pg-contract-json").textContent())!);
    expect(contract).toMatchObject({ schema: "composer.task-contract/1", id: "convert-estimate", steps: { configure: { select: "capability", suggest: "project-setup" } } });
    const evaluation = JSON.parse((await page.getByTestId("pg-completeness-json").textContent())!);
    expect(evaluation).toMatchObject({ schema: "composer.task-completeness/1", status: "completed", entity: { name: "estimateId", value: "E-1042" } });
    await page.getByTestId("pg-tab-trace").click();
    await page.getByTestId("pg-trace").locator("summary").click();
    const trace = JSON.parse((await page.getByTestId("pg-trace-json").textContent())!);
    expect(trace).toMatchObject({ schema: "composer.playground-trace/2", task: "convert-estimate", taskVersion: 1, planner: "scripted" });
  });

  test("preconditions: an estimate awaiting approval and one already converted cannot be converted; reviewing them is not evidence", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page);
    await start(page);
    await review(page, "E-1051");
    await expect(frame(page)).toHaveAttribute("data-state", "blocked");
    await expect(frame(page)).toContainText("awaiting approval");
    await expect(frame(page).getByRole("button", { name: "Set up the project" })).toHaveCount(0);
    await shot(page, "08-not-approved");
    await mode(page, "inspect");
    await taskTab(page);
    await expect(requirement(page, "reviewed")).toHaveAttribute("data-met", "false");
    await page.getByTestId("pg-rejected-reviewed").locator("summary").click();
    await expect(page.getByTestId("pg-rejected-reviewed")).toContainText("its answer was not status Approved");
    await page.getByTestId("pg-tab-trace").click();
    await expect(page.locator('[data-testid="pg-trace-list"] [data-kind="task"]').last()).toContainText("Not met");
    await frame(page).getByRole("button", { name: "Back to estimates" }).click();
    await review(page, "E-1060");
    await expect(frame(page)).toContainText("already been converted");
    await axe(page, "precondition");
  });

  test("invalid configuration: required fields named by the host; an existing name and a past date refused by the tool; not counted as accepted configuration", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page);
    await start(page);
    await review(page);
    await frame(page).getByRole("button", { name: "Set up the project" }).click();
    await configure(page, { name: "", owner: "A", start: "" });
    await expect(page.getByTestId("pg-fields")).toContainText("Project name is required.");
    await expect(page.getByTestId("pg-fields")).toContainText("Project owner needs at least 2 characters.");
    await expect(frame(page)).toHaveAttribute("data-state", "ready");
    await configure(page, { name: "Riverside office move", start: "2026-01-05" });
    await expect(frame(page)).toHaveAttribute("data-state", "invalid");
    await expect(frame(page)).toContainText("already exists");
    await expect(frame(page)).toContainText("cannot be in the past");
    await shot(page, "09-invalid-configuration");
    await mode(page, "inspect");
    await taskTab(page);
    await expect(requirement(page, "configured")).toHaveAttribute("data-met", "true");
    await expect(requirement(page, "validated")).toHaveAttribute("data-met", "false");
    await axe(page, "invalid configuration");
    // Corrected: the configuration is accepted, and the run continues.
    await configure(page);
    await expect(frame(page)).toHaveAttribute("data-composition", "conversion-review");
    await expect(requirement(page, "validated")).toHaveAttribute("data-met", "true");
  });

  test("passing compositions, incomplete task: a success that converts a different estimate is not completion", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await prepared(page);
    await start(page);
    await conditions(page);
    await page.getByTestId("pg-outcome-wrong-entity").check();
    await closeConditions(page);
    await toConfirm(page);
    await convert(page);
    // Every screen was governed and shown, and the tool reported success...
    await expect(page.getByTestId("pg-outcome")).toContainText("Project created (simulated)");
    await expect(page.locator('[data-testid="pg-trace-list"] [data-kind="refused-surface"]')).toHaveCount(0);
    // ...but the task is incomplete, and says why.
    await expect(page.getByTestId("pg-outcome-task")).toContainText("The tool reported success, but the task is incomplete.");
    await page.getByTestId("pg-outcome-task").getByRole("button", { name: "See why" }).click();
    await expect(status(page)).toHaveAttribute("data-status", "incomplete");
    await expect(requirement(page, "created")).toHaveAttribute("data-met", "false");
    await page.getByTestId("pg-rejected-created").locator("summary").click();
    await expect(page.getByTestId("pg-rejected-created")).toContainText("it succeeded for E-1043, not E-1042");
    await expect(page.getByTestId("pg-completeness-notes")).toContainText("A success alone does not complete it.");
    await axe(page, "incomplete task");
    await shot(page, "10-incomplete-wrong-entity");
  });

  test("cancel before commitment; failed then a new confirmation; pending and unknown wait, and unknown is reconciled", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page);
    await start(page);
    await toConfirm(page);
    await frame(page).getByRole("button", { name: "Cancel the conversion" }).click();
    await expect(page.getByTestId("pg-cancelled")).toContainText("Cancelled");
    await expect(frame(page)).toHaveAttribute("data-state-kind", "cancelled");
    await mode(page, "inspect");
    await taskTab(page);
    await expect(status(page)).toHaveAttribute("data-status", "cancelled");
    await shot(page, "11-cancelled");
    // Failed: a new confirmation screen; then it succeeds.
    await conditions(page);
    await page.getByTestId("pg-outcome-fails").check();
    await closeConditions(page);
    await page.getByTestId("pg-restart").click();
    await toConfirm(page);
    const first = await frame(page).getAttribute("data-surface");
    await convert(page);
    await expect(status(page)).toHaveAttribute("data-status", "failed");
    await expect(frame(page)).not.toHaveAttribute("data-surface", first!);
    await conditions(page);
    await page.getByTestId("pg-outcome-normal").check();
    await closeConditions(page);
    await convert(page);
    await expect(status(page)).toHaveAttribute("data-status", "completed");
    // Unknown: waits; reconciled under Test conditions.
    await conditions(page);
    await page.getByTestId("pg-outcome-unknown").check();
    await closeConditions(page);
    await page.getByTestId("pg-restart").click();
    await toConfirm(page);
    await convert(page);
    await expect(page.getByTestId("pg-waiting")).toBeVisible();
    await expect(status(page)).toHaveAttribute("data-status", "unknown");
    await conditions(page);
    await page.getByTestId("pg-reconcile-succeeded").click();
    await closeConditions(page);
    await expect(status(page)).toHaveAttribute("data-status", "completed");
    // Pending: waits; a second press is refused as a duplicate.
    await conditions(page);
    await page.getByTestId("pg-outcome-pending").check();
    await closeConditions(page);
    await page.getByTestId("pg-restart").click();
    await toConfirm(page);
    await convert(page);
    await expect(status(page)).toHaveAttribute("data-status", "pending");
    await conditions(page);
    await page.getByTestId("pg-test-confirming").click();
    await expect(page.getByTestId("pg-test-result")).toContainText("Refused");
    await closeConditions(page);
    await expect(status(page)).toHaveAttribute("data-status", "pending");
    await shot(page, "12-pending");
    await axe(page, "pending");
  });

  test("unexpected and unacceptable tool data; no eligible composition for the capability step; withdrawal mid-session", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page, ["estimate-review", "conversion-review"]);
    // Project setup is still a draft: nothing meets the capability step, and nothing is used in its place.
    await expect(card(page).getByTestId("pg-preflight")).toContainText("Can start, but cannot finish yet.");
    await expect(card(page).getByTestId("pg-preflight")).toContainText("Later: Project setup (chosen by capability) has no composition that meets it");
    await start(page);
    await review(page);
    await frame(page).getByRole("button", { name: "Set up the project" }).click();
    await expect(page.getByTestId("pg-blocked")).toContainText("No composition agents can use meets “Project setup”, so this run stopped.");
    await shot(page, "13-no-eligible-composition");
    // Unexpected data: the list comes back, and the agent says so.
    await approveInLibrary(page, ["project-setup"]);
    await playground(page);
    await conditions(page);
    await page.getByTestId("pg-lookup-unexpected-next").check();
    await closeConditions(page);
    await page.getByTestId("pg-restart").click();
    await review(page);
    await expect(frame(page)).toHaveAttribute("data-state", "list");
    await expect(page.locator('[data-testid="pg-trace-list"] [data-kind="agent"]').last()).toContainText("I could not open that estimate.");
    // Unacceptable data: refused by the composition's own rules; the previous screen stays and still works.
    await conditions(page);
    await page.getByTestId("pg-lookup-unacceptable-data").check();
    await closeConditions(page);
    const list = await frame(page).getAttribute("data-surface");
    await review(page);
    await expect(page.getByTestId("pg-refused")).toBeVisible();
    expect(await frame(page).getAttribute("data-surface")).toBe(list);
    // Withdrawal mid-session: the screen becomes a record; the task is not complete.
    await conditions(page);
    await page.getByTestId("pg-lookup-normal").check();
    await page.getByTestId("pg-withdraw").click();
    await page.getByTestId("pg-withdraw-confirm-button").click();
    await expect(page.getByTestId("pg-withdrawn")).toBeVisible();
    await taskTab(page);
    await expect(status(page)).not.toHaveAttribute("data-status", "completed");
    await expect(page.getByTestId("pg-completeness-notes")).toContainText("An approval stopped being current during this run.");
    await axe(page, "withdrawn");
    await shot(page, "14-withdrawn");
  });

  test("phone and keyboard: the Task tab in the inspector sheet, reached by arrow keys; nothing overflows", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await toConfirm(page);
    await convert(page);
    await mode(page, "inspect");
    if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    await page.getByTestId("pg-tab-trace").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("pg-tab-task")).toBeFocused();
    await expect(page.getByTestId("pg-tab-task")).toHaveAttribute("aria-selected", "true");
    await expect(status(page)).toHaveAttribute("data-status", "completed");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const evidence = page.locator('[data-testid^="pg-evidence-"]').first();
    await evidence.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("pg-viewing")).toBeVisible();
    await page.getByTestId("pg-tab-task").click();
    await axe(page, "phone task tab");
    await shot(page, "15-phone-task");
    await page.getByTestId("pg-close-inspector").click();
    await shot(page, "16-phone-outcome");
  });

  test("the six appearances change Composer's chrome around the Task tab, never the rendered composition", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await prepared(page);
    const canvasStyles = () =>
      frame(page).evaluate((el) => {
        const props = ["color", "background-color", "font-family", "font-size", "font-weight", "line-height", "border-top-color", "border-top-width", "border-radius", "box-shadow", "color-scheme", "padding-top", "gap"];
        const own = ["background-color", "color", "color-scheme", "font-family", "font-size"].map((p) => getComputedStyle(el).getPropertyValue(p)).join(";");
        return [own, ...[...el.querySelectorAll("*")].map((n) => props.map((p) => getComputedStyle(n).getPropertyValue(p)).join(";"))].join("\n");
      });
    let reference: string | null = null;
    for (const base of ["default", "ember", "slate", "neutral-dark", "neutral-light", "custom"]) {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId(`theme-${base}`).click();
      await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
      if (base === "custom") {
        await page.getByTestId("custom-scheme").selectOption("light");
        await page.getByTestId("custom-surfaceHue").selectOption("amber");
      }
      await openSample(page);
      await ready(page);
      await playground(page);
      await start(page);
      await review(page);
      await expect(frame(page)).toHaveAttribute("data-state", "detail");
      await mode(page, "inspect");
      await taskTab(page);
      await expect(status(page)).toHaveAttribute("data-status", "in-progress");
      const styles = await canvasStyles();
      if (reference === null) reference = styles;
      else expect(styles, base).toBe(reference);
      await axe(page, `${base} task tab`);
      if (base === "neutral-light") await shot(page, "17-neutral-light");
      await mode(page, "experience");
    }
  });
});
