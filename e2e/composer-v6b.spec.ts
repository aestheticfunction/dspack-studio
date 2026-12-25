/**
 * V6b, the creative path (docs/repositioning/d1-publication/v6/V6.0.md, sections 3 to 5; criteria 1 to 7, 20, 25 and 29,
 * and refinements R4 and R7). Experimental build only, agent-free (e2e/v5.ts). Two providers, both synthetic:
 *
 * - **A model**: the deployed origin's hosted model, stubbed here as composer-blocks.spec.ts stubs it. No model is
 *   called; /api/propose answers with the design system's own worked examples, a provider failure, or a surface the
 *   design system refuses.
 * - **No model**: the scripted replay alone. Requests open the closest example and outlines suggest examples; nothing
 *   unkeepable is made.
 *
 * - 1  A result is a draft artboard, with its pill, caption and outcome; no "Create", no starting points, no count line,
 *      no bridge paragraph. An example is never a draft.
 * - 2  One Keep, on the bar under the artboard; the list's draft rows have none. Keep keeps under the Inspector's name,
 *      into the step chosen there. Discard asks first (CSA-1); focus moves to the next draft, then to New….
 * - 3  A refused draft offers no Keep; its Inspector leads with why; the gate's code only under Technical details; where
 *      the gates do not let it be drawn, nothing is drawn.
 * - 4  New… is a modal dialog; Escape returns focus to New…; the guided first build and the empty press still hold.
 * - 5  No model, no dead ends: examples open directly; Make it my screen keeps a distinct copy with its source; a request
 *      opens the closest example or says none is close; an outline suggests only close examples, and a step with none
 *      waits and says why.
 * - 6  Drafts are named from the request; no count line.
 * - 7  Used in is links that tell same-named journeys apart; Reuse makes a composition from the screen (since A3).
 * - 20 The empty list's sentences leave once a screen is kept, and are under ?.
 * - 25 On a phone the Keep bar is in view and covers neither the artboard's end nor a focused control.
 * - 29 Requests survive: cancelling New… keeps one; a failed Try again keeps the draft.
 * - M1 Try again repeats what made the draft (a change, against the draft it was made from) and never removes a draft
 *      that passed; the rows tell tries and changes apart; an arrival takes focus only from a designer still waiting.
 * - R4 Identically labelled controls are told apart by role and container.
 * - R7 Walk through's last step finishes the journey.
 */
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { FLOWS, SCREENS, fixtureProject, newProject, openNew, screen, seed, start, storedFlows, storedScreens } from "./v5";

type Json = Record<string, unknown>;
const SHADCN = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Json[] };
const surfaceOf = (id: string) => SHADCN.examples.find((e) => e.id === id)!.surface;

/* ------------------------------------------- the synthetic model ------------------------------------------- */

type Reply = { status: number; body: unknown };
const ok = (json: unknown): Reply => ({ status: 200, body: { json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] } });
const planFor = (intent: string): Reply => ok({ intent, feasible: true, restated: `A ${intent} surface.`, reason: "it fits", block: null, blockReason: "nothing fits" });
const providerDown = (): Reply => ({ status: 502, body: { error: "provider-unavailable", cause: "provider", message: "The shared generation gateway is busy right now.", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 45000 }] } });

/**
 * The deployed origin offers its hosted model, and /api/propose answers: a plan for `intent`, then, for each generation,
 * what `next()` says at the time it is asked (the test changes it between requests).
 */
async function withModel(page: Page, intent: () => string, next: () => Reply) {
  await start(page, { models: ["scripted", "hosted-ai"] });
  await page.route("**/api/propose", (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Json;
    const generation = "$defs" in ((body.jsonSchema ?? {}) as Json);
    const reply = generation ? next() : planFor(intent());
    return route.fulfill({ status: reply.status, contentType: "application/json", body: JSON.stringify(reply.body) });
  });
}

/** Ask for a screen through New…; returns once the dialog has closed. */
async function ask(page: Page, request: string) {
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(request);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
}

const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid") ?? null);
const EXPENSE = "a form to submit an expense report for approval";

/* ------------------------------------------- criteria 1, 2 and 6 ------------------------------------------- */

test.describe("V6b criteria 1, 2 and 6: a draft artboard with one Keep", () => {
  test("1, 2, 6: a request makes a draft on an artboard; the bar under it is the one Keep; Keep names it, selects it and says so", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
    const id = await newProject(page, "Drafts");
    await ask(page, EXPENSE);

    const draft = page.getByTestId("build-turn-1");
    await expect(draft).toBeVisible();
    await expect.poll(() => focusedTestId(page)).toBe("build-turn-1");
    await expect(page.getByTestId("bw-draft-pill")).toHaveText("Draft · not kept");
    await expect(page.getByTestId("bw-draft-caption")).toContainText(`“${EXPENSE}”`);
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await expect(page.getByTestId("build-canvas-1")).toBeVisible();
    // The draft can be tried, as Build's results always could: not inert, so its fields take focus and it stays in the
    // accessibility tree while the person decides (composer-blocks-a11y.spec.ts tabs through a drawn block's stops).
    expect(await page.getByTestId("build-canvas-1").evaluate((el) => el.closest("[inert]") === null)).toBe(true);
    await page.getByTestId("build-canvas-1").locator("input, textarea").first().focus();
    await expect(page.getByTestId("build-canvas-1").locator("input, textarea").first()).toBeFocused();

    // One bar, named, in its order; Keep is its primary button.
    await expect(page.getByTestId("bw-keep-bar")).toHaveCount(1);
    await expect(page.getByRole("group", { name: "This draft" })).toBeVisible();
    expect(await page.getByTestId("bw-keep-bar").locator("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("data-testid")))).toEqual(["bw-try-again", "bw-draft-discard", "build-accept-1"]);
    await expect(page.getByTestId("build-accept-1")).toHaveText("Keep screen");

    // None of the working view's old furniture.
    await expect(page.getByRole("heading", { name: "Create", exact: true })).toHaveCount(0);
    expect(await page.getByTestId("bw-stage").innerText()).not.toMatch(/Starting points|Results are newest first|\d+ results?\.|Build is for exploring|Describe what to make/);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByTestId("bw-title")).toHaveText("Expense report for approval");
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Draft · not kept");

    // The list's row names the draft; it has no Keep or Discard of its own.
    await expect(page.getByTestId("bw-unkept")).toContainText("Drafts · not kept");
    await expect(page.getByTestId("bw-unkept-1")).toContainText("Expense report for approval");
    // The list's rows decide nothing: no Keep or Discard in them (the stage's Keep bar is the one place).
    await expect(page.getByTestId("bw-list").locator('[data-testid^="bw-keep-"], [data-testid^="bw-discard-"]')).toHaveCount(0);

    // The Inspector: Keep it as, under a name proposed from the request.
    const inspector = page.getByTestId("bw-inspector");
    await expect(inspector).toContainText("Not kept · lost if you leave this project");
    await expect(inspector).toContainText(EXPENSE);
    // V6 close W6: Made by names the model that answered, as its reply names it (the stub answers as claude-haiku-4.5).
    await expect(page.getByTestId("bw-draft-made-by")).toHaveText("claude-haiku-4.5 (hosted)");
    await expect(page.getByTestId("bw-draft-name")).toHaveValue("Expense report for approval");
    await page.getByTestId("bw-draft-name").fill("Expense report");
    await page.getByTestId("build-accept-1").click();

    // Kept: the screen on the stage, focus on its heading, a toast that says so by name.
    await expect(page.getByTestId("bw-title")).toHaveText("Expense report");
    await expect(page.getByTestId("bw-title")).toBeFocused();
    await expect(page.getByTestId("toast")).toHaveText(/Kept “Expense report”/);
    await expect(page.getByTestId("bw-unkept")).toHaveCount(0);
    const kept = (await storedScreens(page, id)).filter((s) => s.name === "Expense report");
    expect(kept).toHaveLength(1);
    expect(String(kept[0]!.name)).not.toMatch(/demo replay|^ex\./);
  });

  test("2: Keep puts the draft into the step chosen in the Inspector, a waiting one or a new last one", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
    const id = await newProject(page, "Into a step");
    await seed(page, id, { screens: SCREENS(), flows: FLOWS() });

    await ask(page, EXPENSE);
    await page.getByTestId("bw-draft-into").selectOption("flow.onboard/project");
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("toast")).toBeVisible();
    const keptId = String((await storedScreens(page, id)).at(-1)!.id);
    expect((await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!.steps[2]!.surfaceId).toBe(keptId);

    await ask(page, "a second expense form");
    await page.getByTestId("bw-draft-into").selectOption("flow.teammate-1/+");
    await page.getByTestId("build-accept-2").click();
    await expect(page.getByTestId("toast")).toHaveText(/Kept/);
    const second = String((await storedScreens(page, id)).at(-1)!.id);
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.teammate-1")!.steps.map((s) => s.surfaceId)).toEqual(["ex.kept-invite", "ex.kept-notify", second]);
  });

  test("2: Discard asks first; focus moves to the next draft, then to New…", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
    await newProject(page, "Discard");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await ask(page, "another expense form");
    await expect(page.getByTestId("build-accept-2")).toBeVisible();

    await page.getByTestId("bw-draft-discard").click();
    await page.getByTestId("bw-draft-discard-confirm").click();
    await expect(page.getByTestId("build-turn-2")).toHaveCount(0);
    await expect(page.getByTestId("build-turn-1")).toBeVisible();
    await expect.poll(() => focusedTestId(page)).toBe("build-turn-1");

    await page.getByTestId("bw-draft-discard").click();
    await page.getByTestId("bw-draft-discard-confirm").click();
    await expect(page.getByTestId("build-turn-1")).toHaveCount(0);
    await expect(page.getByTestId("bw-new")).toBeFocused();
    await expect(page.getByTestId("bw-unkept")).toHaveCount(0);
  });
});

/* -------------------------------------------- criterion 3 -------------------------------------------- */

test("3: a refused draft offers no Keep, leads with why, keeps the gate under Technical details, and is not drawn when the gates do not draw it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await withModel(page, () => "wayfinding", () => ok(surfaceOf("ex.docs-article-trail")));
  await newProject(page, "Refused");
  await ask(page, "a documentation page header showing where the article sits");

  await expect(page.getByTestId("bw-draft-pill")).toHaveText("Draft · did not pass");
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  expect(await page.getByTestId("bw-keep-bar").locator("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("data-testid")))).toEqual(["bw-try-again", "bw-draft-discard"]);
  // Nothing the gates refused to emit is drawn.
  await expect(page.getByTestId("build-canvas-1")).toHaveCount(0);
  await expect(page.getByTestId("bw-draft-refused")).toBeVisible();
  await expect(page.getByTestId("bw-title-meta")).toHaveText("Draft · did not pass");

  const inspector = page.getByTestId("bw-inspector");
  const firstSection = inspector.locator("section").first();
  await expect(firstSection).toHaveAttribute("data-testid", "bw-draft-why");
  await expect(firstSection).toContainText("Why it can’t be kept");
  // This draft passes governance and is refused by the emitter (a breadcrumb the profile cannot represent): the refusal's
  // own words and path are only under Technical details.
  const technical = /casualty|cannot-represent|\$\.root|Stopped at emit/;
  expect(await inspector.innerText()).not.toMatch(technical);
  expect(await page.getByTestId("bw-stage").innerText()).not.toMatch(technical);
  await inspector.locator("summary", { hasText: "Technical details" }).click();
  await expect(inspector.getByTestId("bw-draft-gates")).toContainText("Stopped at emit");
  await expect(inspector.getByTestId("bw-draft-gates")).toContainText("breadcrumb");
});

test("3: a draft that breaks one of the design system's rules says which rule and what to do, with why the rule exists behind a disclosure; its id is only under Technical details", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The expense form with its submit button's words taken away: shadcn/ui's rule that a Button carries text refuses it.
  const broken = structuredClone(surfaceOf("ex.expense-report-form")) as { root: { children: Json[] } };
  delete broken.root.children[broken.root.children.length - 1].text;
  await withModel(page, () => "structured-input", () => ok(broken));
  await newProject(page, "Rule");
  await ask(page, EXPENSE);

  await expect(page.getByTestId("bw-draft-pill")).toHaveText("Draft · did not pass");
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  const why = page.getByTestId("bw-draft-why");
  // After the section's heading, the first thing it says is what is wrong, naming the rule in words; then what to do;
  // then why the rule exists, behind a disclosure (V6 close, B3, which reorders V6b's rule-then-rationale).
  const rule = why.getByTestId("bw-draft-rule-1").first();
  await expect(rule).toBeVisible();
  expect(await why.evaluate((el) => (el.querySelector("h3")?.nextElementSibling as HTMLElement | null)?.getAttribute("data-testid"))).toBe("bw-draft-what");
  await expect(rule).toHaveText("Button carries text");
  const rationale = why.getByTestId("bw-draft-rationale");
  await rationale.locator("summary").click();
  await expect(rationale).toContainText("is its only accessible-name channel in this contract");
  // The rule's id, its gate and its code are not on the working surface; Technical details has them.
  const inspector = page.getByTestId("bw-inspector");
  const technical = /rule\.button-carries-text|\bS3\b/;
  expect(await why.innerText()).not.toMatch(technical);
  expect(await page.getByTestId("bw-stage").innerText()).not.toMatch(technical);
  await inspector.locator("summary", { hasText: "Technical details" }).click();
  await expect(inspector.getByTestId("bw-draft-gates")).toContainText("rule.button-carries-text");
});

/* --------------------------------------- criterion 29, and Try again --------------------------------------- */

test.describe("V6b criterion 29: requests survive, and Try again never removes a draft it does not replace", () => {
  test("29: a failed Try again leaves the draft as it was and says so beside the bar; a successful one joins it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let reply: () => Reply = () => ok(surfaceOf("ex.expense-report-form"));
    await withModel(page, () => "structured-input", () => reply());
    await newProject(page, "Try again");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();

    reply = providerDown;
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("bw-try-failed")).toBeVisible();
    await expect(page.getByTestId("bw-try-failed")).toHaveAttribute("role", "alert");
    await expect(page.getByTestId("bw-try-failed")).toContainText("This draft is unchanged");
    await expect(page.getByTestId("build-turn-1")).toBeVisible();
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await expect(page.getByTestId("build-turn-2")).toHaveCount(0);

    // M1: a draft that passed is never removed by Try again; the new one joins it and is shown.
    reply = () => ok(surfaceOf("ex.expense-report-form"));
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("build-accept-3")).toBeVisible();
    await expect(page.getByTestId("bw-unkept-1")).toBeVisible();
    await expect(page.getByTestId("bw-try-failed")).toHaveCount(0);
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(2);
  });

  test("29: a request whose provider fails shows Not drafted with the request kept and Try again", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await withModel(page, () => "structured-input", providerDown);
    await newProject(page, "Not drafted");
    await ask(page, EXPENSE);
    const frame = page.getByTestId("bw-draft-unavailable");
    await expect(frame).toBeVisible();
    await expect(frame).toContainText(EXPENSE);
    await expect(page.getByTestId("bw-title")).toHaveText("Not drafted");
    await expect(page.getByTestId("bw-try-again")).toBeVisible();
    await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  });

  test("29 and 4: cancelling New… keeps the request; the dialog is modal, contains focus, and Escape returns to New…", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "New dialog");
    await openNew(page, "screen");
    const dialog = page.getByTestId("build-new-dialog");
    await expect(dialog).toHaveAttribute("role", "dialog");
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(page.getByRole("dialog", { name: "New screen" })).toBeVisible();
    await expect(page.getByTestId("build-prompt")).toBeFocused();
    await page.getByTestId("build-prompt").fill("a settings panel for my team");

    // Focus stays inside.
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="build-new-dialog"]'))).toBe(true);
    }
    await page.getByTestId("build-new-cancel").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("bw-new")).toBeFocused();

    await page.getByTestId("bw-new").click();
    await expect(page.getByTestId("build-prompt")).toHaveValue("a settings panel for my team");
    await page.getByTestId("build-kind-flow").click();
    await expect(page.getByRole("dialog", { name: "New journey" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
    await expect(page.getByTestId("bw-new")).toBeFocused();
  });

  test("4 (A3): an empty press says why beside Build, and the dialog stays", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Empty press");
    await openNew(page, "screen");
    // The empty request's Build is marked aria-disabled, as V5's was, but stays pressable so it can say why.
    await expect(page.getByTestId("build-run")).toHaveAttribute("aria-disabled", "true");
    await page.getByTestId("build-run").click({ force: true });
    await expect(page.getByTestId("build-empty-note")).toHaveText("Say what the screen is for first, or start from an example below.");
    await expect(page.getByTestId("build-new-dialog")).toBeVisible();
  });
});

/* ------------------------------ M1: what Try again repeats, keeps and focuses ------------------------------ */

/**
 * The independent review's M1 (docs/repositioning/d1-publication/v6b-review/REVIEW.md, section 4) and its retry focus
 * finding (section 7), as the owner accepted them: Try again repeats the operation that made the draft, never removes a
 * draft that passed, and a draft that arrives never takes focus from what the designer is doing.
 *
 * The synthetic model here records every request and can hold a generation until the test lets it answer.
 */
type Call = { generation: boolean; messages: Array<{ role: string; content: unknown }> };
type Model = { intent: string; next: () => Reply; hold: Promise<void> | null; calls: Call[] };
async function recordingModel(page: Page): Promise<Model> {
  const model: Model = { intent: "structured-input", next: () => ok(surfaceOf("ex.expense-report-form")), hold: null, calls: [] };
  await start(page, { models: ["scripted", "hosted-ai"] });
  await page.route("**/api/propose", async (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Json;
    const generation = "$defs" in ((body.jsonSchema ?? {}) as Json);
    model.calls.push({ generation, messages: (body.messages ?? []) as Call["messages"] });
    const hold = generation ? model.hold : null;
    if (hold) await hold;
    const reply = generation ? model.next() : planFor(model.intent);
    return route.fulfill({ status: reply.status, contentType: "application/json", body: JSON.stringify(reply.body) });
  });
  return model;
}
/** Hold the next generations until `open()`. */
function holdGenerations(model: Model) {
  let open!: () => void;
  model.hold = new Promise<void>((resolve) => (open = resolve));
  return () => {
    model.hold = null;
    open();
  };
}
const GOOD = () => ok(surfaceOf("ex.expense-report-form"));
const OTHER = () => ok(surfaceOf("ex.notification-preferences"));
/** The expense form without its last child's text: drawn, and refused by the design system's checks. */
const REFUSED = () => {
  const surface = structuredClone(surfaceOf("ex.expense-report-form")) as { root: { children: Array<Record<string, unknown>> } };
  delete surface.root.children.at(-1)!.text;
  return ok(surface);
};
const CHANGE = "add a field for the cost centre";
const rowTexts = (page: Page) => page.locator('[data-testid^="bw-unkept-"]').evaluateAll((els) => els.map((e) => `${e.getAttribute("data-testid")}: ${(e.textContent ?? "").replace(/\s+/g, " ").trim()}`));
const said = (calls: Call[]) => JSON.stringify(calls.map((c) => c.messages));

async function askChange(page: Page, instruction: string) {
  await page.getByTestId("bw-change-prompt").fill(instruction);
  await page.getByTestId("build-refine").click();
}

test.describe("V6b M1: Try again repeats what made the draft, and never removes a draft that passed", () => {
  test("M1: Try again on a changed draft repeats the change against the draft it was made from; the changed draft stays until the new one is there, and after", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Retry a change");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await askChange(page, CHANGE);
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await expect(page.getByTestId("bw-draft-caption")).toHaveText(`You asked to change it: “${CHANGE}”`);

    // Were the change's words taken as a new request, a plan would be asked for a different kind of screen.
    model.intent = "preference-settings";
    const before = model.calls.length;
    const open = holdGenerations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => model.calls.slice(before).filter((c) => c.generation).length).toBe(1);
    await expect(page.getByTestId("bw-unkept-2")).toBeVisible();
    await expect(page.getByTestId("build-turn-2")).toBeVisible();
    open();

    await expect(page.getByTestId("build-accept-3")).toBeVisible();
    const made = model.calls.slice(before);
    expect(made.filter((c) => !c.generation), "Try again on a change asks for no new plan").toHaveLength(0);
    // The change, against the draft it was made from: that draft's request and screen, then the change's words.
    expect(made[0]!.messages.map((m) => m.role)).toContain("assistant");
    expect(said(made)).toContain(EXPENSE);
    expect(said(made)).toContain(CHANGE);
    await expect(page.getByTestId("bw-draft-caption")).toHaveText(`You asked to change it: “${CHANGE}”`);
    await expect(page.getByTestId("bw-draft-source")).toContainText("Expense report for approval");

    // The changed draft is still there, and the three rows are told apart.
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(3);
    const rows = await rowTexts(page);
    expect(new Set(rows.map((r) => r.slice(r.indexOf(":") + 1))).size, rows.join(" | ")).toBe(3);
    await expect(page.getByTestId("bw-unkept-3")).toContainText("Try 2");
    await expect(page.getByTestId("bw-unkept-3")).toContainText(`Changed: ${CHANGE}`);
    await expect(page.getByTestId("bw-unkept-2")).toContainText(`Changed: ${CHANGE}`);
    // V6 close R1 and R4: once a second try exists, the first is numbered too, so neither row is left unmarked.
    await expect(page.getByTestId("bw-unkept-2")).toContainText("Try 1");
    await expect(page.getByTestId("bw-unkept-2")).not.toContainText("Try 2");
  });

  test("M1: Try again on a change that was not drafted repeats the change against its source, and takes its place", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Retry a failed change");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    model.next = providerDown;
    await askChange(page, CHANGE);
    await expect(page.getByTestId("bw-draft-unavailable")).toBeVisible();

    model.next = GOOD;
    model.intent = "preference-settings";
    const before = model.calls.length;
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("build-accept-3")).toBeVisible();
    const made = model.calls.slice(before);
    expect(made.filter((c) => !c.generation), "a change is repeated, not planned afresh").toHaveLength(0);
    expect(said(made)).toContain(EXPENSE);
    expect(said(made)).toContain(CHANGE);
    await expect(page.getByTestId("bw-draft-caption")).toHaveText(`You asked to change it: “${CHANGE}”`);
    // The change that was not drafted is replaced; the draft it was made from is untouched.
    await expect(page.getByTestId("bw-unkept-2")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept-1")).toBeVisible();
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(2);
  });

  test("M1: a change is repeated against the draft it was made from even after a newer draft passed and that draft was discarded", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Retry from source");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await askChange(page, CHANGE);
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    model.intent = "preference-settings";
    model.next = OTHER;
    await ask(page, "settings for which notifications I get");
    await expect(page.getByTestId("build-accept-3")).toBeVisible();

    // The draft the change was made from is discarded; the changed one is chosen again.
    await page.getByTestId("bw-unkept-1").click();
    await page.getByTestId("bw-draft-discard").click();
    await page.getByTestId("bw-draft-discard-confirm").click();
    await expect(page.getByTestId("bw-unkept-1")).toHaveCount(0);
    await page.getByTestId("bw-unkept-2").click();
    await expect(page.getByTestId("build-turn-2")).toBeVisible();

    model.next = GOOD;
    const before = model.calls.length;
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("build-accept-4")).toBeVisible();
    const made = model.calls.slice(before);
    expect(made.filter((c) => !c.generation)).toHaveLength(0);
    expect(said(made)).toContain(EXPENSE);
    expect(said(made)).not.toContain("notifications I get");
    await expect(page.getByTestId("bw-draft-caption")).toHaveText(`You asked to change it: “${CHANGE}”`);
  });

  test("M1: passed, then passed: both stay, the new one is shown with focus, the rows say which is which, and either can be changed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Passed twice");
    await ask(page, EXPENSE);
    await page.getByTestId("bw-draft-name").fill("My expense form");

    model.next = OTHER;
    const open = holdGenerations(model);
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("bw-try-again")).toHaveAttribute("aria-disabled", "true");
    await expect.poll(() => model.calls.filter((c) => c.generation).length).toBe(2);
    open();

    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await expect.poll(() => focusedTestId(page)).toBe("build-turn-2");
    await expect(page.getByTestId("bw-unkept-2")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("bw-try-failed")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept-1")).toContainText("My expense form");
    // V6 close R1 and R4: once a second try exists, the first is numbered too.
    await expect(page.getByTestId("bw-unkept-1")).toContainText("Try 1");
    await expect(page.getByTestId("bw-unkept-1")).not.toContainText("Try 2");
    await expect(page.getByTestId("bw-unkept-2")).toContainText("My expense form");
    await expect(page.getByTestId("bw-unkept-2")).toContainText("Try 2");
    await expect(page.getByTestId("bw-draft-name")).toHaveValue("My expense form");
    await expect(page.getByTestId("bw-change-prompt")).toBeVisible();

    // The first is as it was, and can be kept or changed.
    await page.getByTestId("bw-unkept-1").click();
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await expect(page.getByTestId("bw-change-prompt")).toBeVisible();
  });

  test("M1: passed, then refused: the passing draft stays as it was, the refused one is not added, and the note says what happened without better or either", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Passed then refused");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();

    model.next = REFUSED;
    await page.getByTestId("bw-try-again").click();
    const note = page.getByTestId("bw-try-failed");
    await expect(note).toBeVisible();
    await expect(note).toHaveAttribute("role", "alert");
    await expect(note).toContainText("did not pass");
    await expect(note).toContainText("This draft is unchanged");
    expect(await note.innerText()).not.toMatch(/\bbetter\b|\beither\b/i);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(1);
  });

  test("M1: refused, then passed: the passing draft takes the refused one's place", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Refused then passed");
    model.next = REFUSED;
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-outcome")).toBeVisible();
    await expect(page.getByTestId("build-accept-1")).toHaveCount(0);

    model.next = GOOD;
    await page.getByTestId("bw-try-again").click();
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await expect.poll(() => focusedTestId(page)).toBe("build-turn-2");
    await expect(page.getByTestId("bw-unkept-1")).toHaveCount(0);
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(1);
  });

  test("M1 focus: a Try again that settles while the designer types the draft's name takes nothing from them, and says the new draft is ready", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Typing");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();

    model.next = OTHER;
    const open = holdGenerations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => model.calls.filter((c) => c.generation).length).toBe(2);
    await page.getByTestId("bw-draft-name").click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Expense cla");
    open();

    await expect(page.getByTestId("bw-unkept-2")).toBeVisible();
    await page.keyboard.type("im");
    await expect(page.getByTestId("bw-draft-name")).toBeFocused();
    await expect(page.getByTestId("bw-draft-name")).toHaveValue("Expense claim");
    // The draft being named is still the one shown, and the new one is announced.
    await expect(page.getByTestId("build-turn-1")).toBeVisible();
    await expect(page.getByTestId("bw-unkept-1")).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("bw-draft-live")).toContainText("Another draft");
  });

  test("M1 focus: a Try again that settles after the designer moved elsewhere leaves their place and focus, and says the new draft is ready", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "Moved on");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();

    model.next = OTHER;
    const open = holdGenerations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => model.calls.filter((c) => c.generation).length).toBe(2);
    await page.getByTestId("bw-new").focus();
    open();

    await expect(page.getByTestId("bw-unkept-2")).toBeVisible();
    await expect(page.getByTestId("bw-new")).toBeFocused();
    await expect(page.getByTestId("build-turn-1")).toBeVisible();
    await expect(page.getByTestId("bw-draft-live")).toContainText("Another draft");

    // In a field of the draft: the same.
    model.next = OTHER;
    const again = holdGenerations(model);
    await page.getByTestId("bw-unkept-1").click();
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => model.calls.filter((c) => c.generation).length).toBe(3);
    const field = page.getByTestId("build-canvas-1").locator("input, textarea").first();
    await field.focus();
    again();
    await expect(page.getByTestId("bw-unkept-3")).toBeVisible();
    await expect(field).toBeFocused();
    await expect(page.getByTestId("build-turn-1")).toBeVisible();
  });
});

/* -------------------------------------------- criterion 5 -------------------------------------------- */

test.describe("V6b criterion 5: no model, no dead ends", () => {
  test("5: an example opens read-only with its band and two actions, never as a draft", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Examples");
    await page.getByTestId("bw-examples").locator("summary").click();
    await expect(page.getByTestId("bw-examples").locator("summary")).toHaveText(/^Examples from shadcn\/ui \(\d+\)$/);
    await page.getByTestId("bw-example-ex.notification-preferences").click();
    await expect(page.getByTestId("bw-example-band")).toHaveText(/An example from shadcn\/ui\. Use it in a journey as it is, or make your own copy to change\./);
    await expect(page.getByTestId("bw-use-in-journey")).toBeVisible();
    await expect(page.getByTestId("bw-make-mine")).toBeVisible();
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
    await expect(page.locator('[data-testid="bw-draft-pill"], [data-testid="bw-keep-bar"]')).toHaveCount(0);
  });

  test("5: Make it my screen keeps a distinct copy under a unique name, with its source named after a reload; the example is unchanged", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "My copy");
    const makeMine = async () => {
      // The examples' disclosure stays as it was left: open it only if it is closed.
      if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
      await page.getByTestId("bw-example-ex.notification-preferences").click();
      await page.getByTestId("bw-make-mine").click();
      await expect(page.getByTestId("bw-make-mine-name")).toBeFocused();
    };
    // V6 close B5: a copy is never offered the example's own name, which the example keeps in the same list.
    await makeMine();
    await expect(page.getByTestId("bw-make-mine-name")).toHaveValue("Notification preferences 2");
    await page.getByTestId("bw-make-mine-confirm").click();
    await expect(page.getByTestId("toast")).toHaveText(/Kept “Notification preferences 2”/);
    await expect(page.getByTestId("bw-title")).toHaveText("Notification preferences 2");
    await expect(page.getByTestId("bw-title-meta")).not.toHaveText("Example");

    await makeMine();
    await expect(page.getByTestId("bw-make-mine-name")).toHaveValue("Notification preferences 3");
    await page.getByTestId("bw-make-mine-confirm").click();
    await expect(page.getByTestId("bw-title")).toHaveText("Notification preferences 3");

    const copies = await storedScreens(page, id);
    expect(copies.map((s) => s.name)).toEqual(["Notification preferences 2", "Notification preferences 3"]);
    expect(new Set(copies.map((s) => s.id)).size).toBe(2);
    expect(copies.map((s) => s.id)).not.toContain("ex.notification-preferences");
    // A1: the source is a structured `x-source` record (kind, the example's id and name, the design system's name and
    // version), no longer a sentence in the description.
    const record = { kind: "example-copy", example: { id: "ex.notification-preferences", name: "Notification preferences" }, system: { name: "shadcn/ui", version: "3.2.0" } };
    expect(copies.every((s) => s.description === undefined && JSON.stringify(s["x-source"]) === JSON.stringify(record))).toBe(true);

    await page.reload();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await page.getByTestId(`bw-screen-${copies[0]!.id}`).click();
    // A1: a copy says it was made from the example, where a kept replay says it was kept from one.
    await expect(page.getByTestId("bw-screen-source")).toHaveText("Made from the shadcn/ui example “Notification preferences”.");
    // The example itself is still there, as it was.
    await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.notification-preferences").click();
    await expect(page.getByTestId("bw-title")).toHaveText("Notification preferences");
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
  });

  test("5: a no-model request opens the closest example and says it is not made from the words, or says none is close; no draft is made", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Closest");
    await ask(page, "Delete my account");
    await expect(page.getByTestId("bw-title")).toHaveText("Delete account confirmation");
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
    await expect(page.getByTestId("bw-example-asked")).toContainText("No model is connected, so this is shadcn/ui’s closest example, not a screen made from your words");
    await expect(page.getByTestId("bw-example-asked")).toContainText("Delete my account");
    await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(0);

    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a map of nearby stores");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-none-close")).toHaveText("No shadcn/ui example is close to “a map of nearby stores”. Browse the examples, or connect a model.");
    await expect(page.getByTestId("build-new-dialog")).toBeVisible();
    await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(0);
  });

  test("5: a no-model outline suggests only close examples; a step with none waits and says why; Create makes no draft", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Outline");
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();

    await expect(page.getByTestId("flow-plan-suggested-0")).toContainText("Invite teammates dialog");
    await expect(page.getByTestId("flow-plan-suggested-0")).toContainText("Suggested example · shadcn/ui");
    await expect(page.getByTestId("flow-plan-change-0")).toBeVisible();
    await expect(page.getByTestId("flow-plan-suggested-1")).toContainText("Notification preferences");

    await page.getByTestId("flow-plan-goal-2").fill("play a video");
    await expect(page.getByTestId("flow-plan-waiting-2")).toHaveText("No example is close to “The project”");
    await expect(page.getByTestId("flow-plan-choose-2")).toBeVisible();
    await expect(page.getByTestId("flow-plan-suggested-2")).toHaveCount(0);

    await page.getByTestId("flow-plan-accept").click();
    await expect.poll(async () => (await storedFlows(page, id)).at(-1)?.steps.map((s) => s.surfaceId)).toEqual(["ex.invite-teammates-dialog", "ex.notification-preferences", ""]);
    await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(0);
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
    const flowId = (await storedFlows(page, id)).at(-1)!;
    await expect(page.getByTestId(`bw-card-${flowId.steps[0]!.id}`)).toContainText("Suggested example · shadcn/ui");
  });

  test("5: Use in a journey… puts the example itself into a journey at a chosen place, and opens it there", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await fixtureProject(page, "Use in a journey");
    await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.delete-account-confirmation").click();
    await page.getByTestId("bw-use-in-journey").click();
    await page.getByTestId("bw-use-journey").selectOption("flow.teammate-1");
    await page.getByTestId("bw-use-position").selectOption("2");
    await page.getByTestId("bw-use-confirm").click();
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.teammate-1")!.steps.map((s) => s.surfaceId)).toEqual(["ex.kept-invite", "ex.delete-account-confirmation", "ex.kept-notify"]);
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
    await expect(page.getByTestId("toast")).toBeVisible();
  });
});

/* ------------------------------------------- criteria 7 and 20 ------------------------------------------- */

test("7: Used in links open each journey on its step and tell same-named journeys apart; Reuse makes a composition from the screen (since A3)", async ({ page }) => {
  await fixtureProject(page, "Used in");
  await page.getByTestId("bw-screen-ex.kept-notify").click();
  const links = page.getByTestId("bw-used-in").getByRole("button");
  await expect(links).toHaveText([
    "Step 2 of “Bring a new customer on board”",
    "Step 2 of “Bring a teammate on board” (starts at Invite a teammate)",
    "Step 2 of “Bring a teammate on board” (starts at Expense report)",
  ]);
  await links.nth(2).click();
  await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
  await expect(page.getByTestId("bw-step-where")).toContainText("Notification settings");
  await expect(page.locator('[data-testid="bw-card-b"][aria-selected="true"]')).toBeVisible();

  await page.getByTestId("bw-screen-ex.kept-notify").click();
  const reuse = page.getByTestId("bw-reuse");
  await expect(reuse).toBeVisible();
  // V6.0 section 5 promised no conversion until it was designed; A3 built it (v5/CONVERSION.md), in this one place.
  await expect(reuse.getByTestId("bw-make-composition")).toHaveText("Make a composition from this screen…");
  await expect(page.getByTestId("bw-inspector").locator('[data-testid="bw-make-composition"]')).toHaveCount(1);
  await reuse.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert")).toBeVisible();
  // Notification settings holds a radio group, so it says why none is made.
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "refused", { timeout: 30_000 });
  await page.getByTestId("bw-convert-cancel").click();
  await expect(page.getByTestId("bw-convert")).toHaveCount(0);
});

test("20: the empty list's sentences leave once a screen is kept, and come back under ?", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await newProject(page, "Onboarding");
  await expect(page.getByTestId("bw-empty")).toContainText("A journey");
  await page.getByTestId("bw-examples").locator("summary").click();
  await page.getByTestId("bw-example-ex.notification-preferences").click();
  await page.getByTestId("bw-make-mine").click();
  await page.getByTestId("bw-make-mine-confirm").click();
  await expect(page.getByTestId("toast")).toBeVisible();
  await expect(page.getByTestId("bw-empty")).toHaveCount(0);
  await expect(page.getByTestId("bw-help-panel")).toBeHidden();
  await page.getByTestId("bw-help").click();
  await expect(page.getByTestId("bw-help-panel")).toContainText("A journey");
});

/* ------------------------------------------- the first visit ------------------------------------------- */

test.describe("V6b: the first visit", () => {
  for (const c of [
    { what: "no model", models: ["scripted"], describe: false },
    { what: "a model", models: ["scripted", "hosted-ai"], describe: true },
  ]) {
    test(`with ${c.what}: the project's name, "Nothing kept yet", the examples and an outline; Describe a screen only with a model`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page, { models: c.models });
      await newProject(page, "First visit");
      await expect(page.getByTestId("bw-home")).toBeVisible();
      await expect(page.getByTestId("bw-title")).toHaveText("First visit");
      await expect(page.getByTestId("bw-title-meta")).toHaveText("Nothing kept yet");
      await expect(page.locator("h1")).toHaveCount(1);
      // V6 close F: with a model, making something leads; the examples follow it.
      await expect(page.getByTestId("bw-home").getByRole("heading", { level: 2 }).first()).toHaveText(c.describe ? "What do you want to make?" : "Start with shadcn/ui’s examples");
      await expect(page.getByTestId("bw-home-examples").getByRole("heading", { level: 2 })).toHaveText(c.describe ? "Or start from shadcn/ui’s examples" : "Start with shadcn/ui’s examples");
      await expect(page.getByTestId("bw-home").getByTestId("build-starters")).toBeVisible();
      await expect(page.getByTestId("bw-home-outline")).toBeVisible();
      await expect(page.getByTestId("bw-home-describe")).toHaveCount(c.describe ? 1 : 0);
      // A gallery card opens its example; it builds nothing.
      await page.getByTestId("starter-ex.notification-preferences").click();
      await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
      await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(0);
    });
  }

  test("4 (A2): the guided first build runs inside New… and its steps are announced from one place", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Tour");
    const live = await page.getByTestId("build-tour-live").elementHandle();
    await page.getByTestId("build-tour-start").click();
    await expect(page.getByTestId("build-new-dialog")).toBeVisible();
    await expect(page.getByTestId("build-tour")).toHaveAttribute("data-step", "1");
    await expect(page.getByTestId("build-prompt")).not.toHaveValue("");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-tour")).toHaveAttribute("data-step", "2");
    await expect(page.getByTestId("build-tour")).toContainText("Look at the example");
    await page.getByTestId("build-tour-next").click();
    await expect(page.getByTestId("build-tour")).toHaveAttribute("data-step", "3");
    expect(await page.getByTestId("build-tour-live").evaluate((el, was) => el === was, live)).toBe(true);
    await page.getByTestId("build-tour-done").click();
    await expect(page.getByTestId("bw-new")).toBeFocused();
  });
});

/* ---------------------------------------------- criterion 25 ---------------------------------------------- */

test("25: on a phone the Keep bar is in view and covers neither the artboard's end nor a focused control", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
  await newProject(page, "Phone draft");
  await ask(page, EXPENSE);
  const bar = page.getByTestId("bw-keep-bar");
  await expect(bar).toBeInViewport({ ratio: 1 });
  // Scrolled to its end, the artboard's last content sits above the bar.
  await page.getByTestId("build-canvas-1").evaluate((el) => el.scrollIntoView({ block: "end" }));
  const lastBottom = await page.getByTestId("build-canvas-1").evaluate((el) => el.getBoundingClientRect().bottom);
  const barTop = await bar.evaluate((el) => el.getBoundingClientRect().top);
  expect(lastBottom).toBeLessThanOrEqual(barTop + 1);
  // A control focused on the stage is scrolled clear of the bar.
  await page.getByTestId("bw-draft-caption").evaluate((el) => el.scrollIntoView({ block: "end" }));
  await page.getByTestId("bw-try-again").focus();
  const tryBox = await page.getByTestId("bw-try-again").boundingBox();
  expect(tryBox!.y + tryBox!.height).toBeLessThanOrEqual(844);
  // A toast (here, the project's "Opened" confirmation) sits above the bar, never over it.
  const toast = page.getByTestId("toast");
  if (await toast.count()) {
    const toastBox = await toast.boundingBox();
    const barBox = await bar.boundingBox();
    expect(toastBox!.y + toastBox!.height).toBeLessThanOrEqual(barBox!.y + 1);
  }
});

/**
 * A short window (here 640 x 512, 200% zoom of 1280 x 1024) has no room for a bar that sticks: with the application
 * bar it took a third of the window, and the artboard's lower fields sat under it, where a pointer could not reach
 * them (axe's target size, in composer-blocks-a11y.spec.ts). As the header scrolls away on a short window
 * (af-ui.css), the Keep bar then stays under the artboard, after its last content, wherever the page is scrolled.
 */
test("25: on a short window the Keep bar stays under the artboard and covers none of it", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 512 });
  await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
  await newProject(page, "Short draft");
  await ask(page, EXPENSE);
  const bar = page.getByTestId("bw-keep-bar");
  const canvas = page.getByTestId("build-canvas-1");
  await expect(bar).toBeVisible();
  // The artboard's top just below the bar above it, as the accessibility scan places it.
  await canvas.evaluate((el) => el.scrollIntoView({ block: "start" }));
  const canvasBottom = await canvas.evaluate((el) => el.getBoundingClientRect().bottom);
  const barTop = await bar.evaluate((el) => el.getBoundingClientRect().top);
  expect(barTop).toBeGreaterThanOrEqual(canvasBottom - 1);
  // A phone's height keeps the bar in view (the test above); so does a window over 600 px tall.
  await page.setViewportSize({ width: 640, height: 720 });
  await canvas.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await expect(bar).toBeInViewport({ ratio: 1 });
});

/**
 * Build no longer sits inside the older studio page, which was what brought the shell's stylesheet (buttons, dialogs,
 * menus) onto it. The workspace brings it itself: New…, Keep and the dialog's Draft it are drawn as buttons, and the
 * shell's own dialog (the step picker) has its sheet.
 */
test("Build draws the shell's buttons and dialogs with their styles", async ({ page }) => {
  await withModel(page, () => "structured-input", () => ok(surfaceOf("ex.expense-report-form")));
  await newProject(page, "Styled");
  const transparent = "rgba(0, 0, 0, 0)";
  const look = (testId: string) =>
    page.getByTestId(testId).first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { background: s.backgroundColor, border: s.borderTopStyle, radius: s.borderTopLeftRadius, minHeight: s.minHeight };
    });
  // New… is the list's one primary action: a filled button.
  expect((await look("bw-new")).background).not.toBe(transparent);
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(EXPENSE);
  const run = await look("build-run");
  expect(run.radius).toBe("6px");
  expect(run.minHeight).toBe("40px");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
  // The bar's Keep is the primary; Try again is a shell button too (quiet beside a Keep).
  const keep = page.locator('[data-testid^="build-accept-"]');
  await expect(keep).toBeVisible();
  expect(await keep.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(transparent);
  const again = await look("bw-try-again");
  expect(again.border).toBe("solid");
  expect(again.radius).toBe("6px");
});

/* ------------------------------------------------ R4 and R7 ------------------------------------------------ */

test("R7: on the last step, Walk through's Next is Finish the journey and opens the end", async ({ page }) => {
  await fixtureProject(page, "Finish");
  await page.getByTestId("bw-journey-flow.teammate-1").click();
  await page.getByTestId("bw-mode-walk").click();
  await expect(page.getByTestId("bw-walk-next")).toHaveText(/^Next/);
  await page.getByTestId("bw-walk-next").click();
  await expect(page.getByTestId("bw-walk-next")).toHaveText("Finish the journey");
  await page.getByTestId("bw-walk-next").click();
  await expect(page.getByTestId("bw-walk-end")).toBeVisible();
});

test("R4: Moves on names identically labelled controls by role and container", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const id = await newProject(page, "Same words");
  await seed(page, id, {
    screens: [screen("ex.delete-account-confirmation", "ex.kept-delete", "Delete my account")],
    flows: [{ id: "flow.delete", name: "Leave", steps: [{ id: "delete", title: "Delete", surfaceId: "ex.kept-delete" }] }],
  });
  await page.getByTestId("bw-journey-flow.delete").click();
  const field = page.getByTestId("bw-moves-on");
  await expect(field).toContainText("Delete account · in the dialog · confirms");
  await expect(field).toContainText("Delete account · opens the dialog");
});

/* ------------------------------------------------ criterion 26 ------------------------------------------------ */

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const axe = (page: Page) => new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`));

for (const look of ["dark", "light"] as const) {
  test(`26: Home, New…, a draft that passed, a refused draft, an example and an outline pass axe in the ${look} appearance`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let refuse = false;
    await withModel(page, () => (refuse ? "wayfinding" : "structured-input"), () => ok(surfaceOf(refuse ? "ex.docs-article-trail" : "ex.expense-report-form")));
    if (look === "light") {
      await page.getByTestId("nav-settings").click();
      await page.getByTestId("theme-neutral-light").click();
      await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
    }
    await newProject(page, `Axe ${look}`);
    const check = async (where: string) => expect(await axe(page), where).toEqual([]);
    await expect(page.getByTestId("bw-home")).toBeVisible();
    await check("Home");
    await openNew(page, "screen");
    await check("New…, a screen");
    await page.getByTestId("build-kind-flow").click();
    await check("New…, a journey");
    await page.getByTestId("build-kind-screen").click();
    await page.getByTestId("build-prompt").fill(EXPENSE);
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await check("A draft that passed");
    refuse = true;
    await ask(page, "a documentation page header showing where the article sits");
    await expect(page.getByTestId("bw-draft-refused")).toBeVisible();
    await check("A refused draft");
    if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.notification-preferences").click();
    await expect(page.getByTestId("bw-example-band")).toBeVisible();
    await check("An example");
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    await check("An outline");
  });
}
