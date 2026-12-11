/**
 * The V6 close (docs/repositioning/d1-publication/v6/V6-CLOSE.md). Experimental build only; agent-free (e2e/v5.ts):
 * where a model is needed, a synthetic one answers from the page's own stubs, and no model is asked anything.
 *
 * Group A, interaction correctness:
 * - A1 A deferred focus move yields. Composer moves focus a frame or two after a change (entering and leaving Walk
 *      through, Next); a focus change, a key or a press in between stands, and the move is not made.
 * - A2 (M1 review, R2) A Try again that settles is shown only to a designer still waiting on it: no key or press since
 *      Try again, no dialog or sheet open, and nothing selected. Otherwise the draft on the stage, the typed text, the
 *      selection and the stage's scroll stay as they were.
 * - A3 (R3) The same outcome twice is announced twice, under the name the draft had when Try again was pressed; a new
 *      draft that is not shown is said in the Keep bar's own sentence too, where a designer on a phone sees it, with
 *      Show: the bar grows by no more than that button.
 * - A4 (R6) A passing try always takes the place of a refused one, never while the designer is using the refused one:
 *      it is listed and said beside the bar, and takes the refused one's place once they move on.
 * - A5 (V6b review, refinement 9) Focus has somewhere to go after a Used in link, after "Leave it waiting", and on
 *      opening a new project: never the page's body.
 *
 * Group C, accessibility and layout:
 * - C1 (V6b review, section 8) A stage that scrolls with nothing inside to tab to (a tall kept screen, read rather than
 *      operated) is a named tab stop, so the keyboard can scroll it; anywhere else the tab order is unchanged. B1's and
 *      V6e's axe checks now run every rule.
 * - C2 (V6c, not measured) Repository's two columns stack on a phone rather than scrolling sideways.
 */
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, openNew, screen, seed, SCREENS, start, type SeedFlow } from "./v5";

const line = (page: Page) => page.getByTestId("bw-step-line");
const strip = (page: Page) => page.getByTestId("bw-strip");
const walkHeading = (page: Page) => page.getByTestId("bw-walk-heading");
const walkBoard = (page: Page) => page.getByTestId("bw-walk").getByTestId("bw-artboard");
/** Three animation frames: longer than any of Composer's deferred focus moves (one or two frames). */
const settle = (page: Page) =>
  page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())))));
const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid") ?? null);

const WALK: SeedFlow = {
  id: "flow.walk",
  name: "Bring a teammate in",
  steps: [
    { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense", advanceOn: ["submit_for_approval"] },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify", description: "A settings panel for notification preferences." },
    { id: "project", title: "The project", surfaceId: "", description: "Show them the project they were invited to." },
  ],
};

async function walkProject(page: Page, name: string, size = { width: 1440, height: 900 }) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name);
  await seed(page, id, { screens: SCREENS(), flows: [WALK] });
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${WALK.id}`).click();
  await expect(line(page)).toContainText("Step 1 of 3");
  return id;
}

/**
 * Press a control and, in the same task, once the press has been handled (its microtasks run, so the change is drawn
 * and Composer has asked for its deferred move) but before any frame, do `then` in the page. Returns whether `ready`
 * held at that moment: the test is only meaningful if the change had happened and the move was still pending.
 */
const pressThen = (page: Page, press: string, ready: string, then: string) =>
  page.evaluate(
    async ({ press, ready, then }) => {
      document.querySelector<HTMLElement>(press)!.click();
      for (let i = 0; i < 5; i++) await new Promise<void>((r) => queueMicrotask(r));
      const was = Boolean(document.querySelector(ready));
      // eslint-disable-next-line no-new-func
      new Function(then)();
      return was;
    },
    { press, ready, then },
  );

test.describe("A1: a deferred focus move yields to anything more recent", () => {
  test("entering Walk through: a control focused before the heading's move keeps focus", async ({ page }) => {
    await walkProject(page, "A1 enter");
    const ready = await pressThen(page, '[data-testid="bw-mode-walk"]', '[data-testid="bw-walk-heading"]', `document.querySelector('[data-testid="bw-walk-start-over"]').focus()`);
    expect(ready, "Walk through was drawn and its heading's move still pending").toBe(true);
    const meant = await page.evaluate(() => document.activeElement?.textContent?.trim());
    await settle(page);
    await expect(walkHeading(page)).not.toBeFocused();
    expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe(meant);
    expect(await focusedTestId(page)).not.toBe("bw-walk-heading");
  });

  test("leaving Walk through: the strip, focused before the switch takes focus back, keeps it; Home then works on the strip", async ({ page }) => {
    await walkProject(page, "A1 leave");
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    await page.getByTestId("bw-walkbar").getByRole("button", { name: "Next" }).click();
    await expect(walkHeading(page)).toContainText("Step 2");
    const ready = await pressThen(page, '[data-testid="bw-mode-edit"]', '[data-testid="bw-strip"]', `document.querySelector('[data-testid="bw-strip"]').focus()`);
    expect(ready, "Edit was drawn, with its strip").toBe(true);
    await settle(page);
    await expect(strip(page)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(line(page)).toContainText("Step 1 of 3");
    await expect(strip(page)).toBeFocused();
  });

  test("Next: a control in the artboard, focused before the next heading's move, keeps focus, and Escape there stays in Walk through", async ({ page }) => {
    await walkProject(page, "A1 next");
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    const ready = await pressThen(
      page,
      '[data-testid="bw-walk-next"]',
      '[data-testid="bw-walk"] [data-testid="bw-artboard"] button',
      `[...document.querySelectorAll('[data-testid="bw-walk"] [data-testid="bw-artboard"] button')].find((b) => b.textContent.includes("Restore defaults")).focus()`,
    );
    expect(ready, "the next step was drawn").toBe(true);
    await settle(page);
    const restore = walkBoard(page).getByRole("button", { name: "Restore defaults" });
    await expect(restore).toBeFocused();
    await expect(walkHeading(page)).toContainText("Step 2");
    // An open menu inside the artboard handles Escape itself (defaultPrevented): Walk through stays.
    await restore.evaluate((el) => el.addEventListener("keydown", (e) => e.key === "Escape" && e.preventDefault(), { once: true }));
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bw-walk-label")).toBeVisible();
    await expect(page.getByTestId("bw-mode-walk")).toHaveAttribute("aria-pressed", "true");
  });

  test("a key pressed after the change, even one that leaves focus where it is, stands: the move is not made", async ({ page }) => {
    await walkProject(page, "A1 key");
    // The press below is a script's click, which moves no focus: put focus on the switch, as a real press would.
    await page.getByTestId("bw-mode-walk").focus();
    const ready = await pressThen(
      page,
      '[data-testid="bw-mode-walk"]',
      '[data-testid="bw-walk-heading"]',
      `document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", bubbles: true }))`,
    );
    expect(ready).toBe(true);
    await settle(page);
    await expect(page.getByTestId("bw-mode-walk")).toBeFocused();
    await expect(walkHeading(page)).not.toBeFocused();
  });

  test("with nothing in between, each move is still made: the heading on entering, the next heading on Next, the switch on leaving", async ({ page }) => {
    await walkProject(page, "A1 control");
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeFocused();
    await page.getByTestId("bw-walkbar").getByRole("button", { name: "Next" }).click();
    await expect(walkHeading(page)).toContainText("Step 2");
    await expect(walkHeading(page)).toBeFocused();
    await page.getByTestId("bw-mode-edit").click();
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
    await settle(page);
    await expect(page.getByTestId("bw-mode-edit")).toBeFocused();
  });
});

/* ------------------------------------------- the synthetic model ------------------------------------------- */

type Json = Record<string, unknown>;
const SHADCN = JSON.parse(readFileSync(new URL("../packages/contracts/shadcn-v3.dspack.json", import.meta.url), "utf8")) as { examples: Json[] };
const surfaceOf = (id: string) => SHADCN.examples.find((e) => e.id === id)!.surface;
type Reply = { status: number; body: unknown };
const ok = (json: unknown): Reply => ({ status: 200, body: { json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] } });
const planFor = (intent: string): Reply => ok({ intent, feasible: true, restated: `A ${intent} surface.`, reason: "it fits", block: null, blockReason: "nothing fits" });
type Call = { generation: boolean };
type Model = { intent: string; next: () => Reply; hold: Promise<void> | null; calls: Call[] };
/** The deployed origin's hosted model, stubbed: it records each request and can hold a generation until `open()`. */
async function recordingModel(page: Page): Promise<Model> {
  const model: Model = { intent: "structured-input", next: () => ok(surfaceOf("ex.expense-report-form")), hold: null, calls: [] };
  await start(page, { models: ["scripted", "hosted-ai"] });
  await page.route("**/api/propose", async (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Json;
    const generation = "$defs" in ((body.jsonSchema ?? {}) as Json);
    model.calls.push({ generation });
    const hold = generation ? model.hold : null;
    if (hold) await hold;
    const reply = generation ? model.next() : planFor(model.intent);
    return route.fulfill({ status: reply.status, contentType: "application/json", body: JSON.stringify(reply.body) });
  });
  return model;
}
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
const REFUSED = () => {
  const surface = structuredClone(surfaceOf("ex.expense-report-form")) as { root: { children: Array<Record<string, unknown>> } };
  delete surface.root.children.at(-1)!.text;
  return ok(surface);
};
const EXPENSE = "a form to submit an expense report for approval";
const generations = (model: Model) => model.calls.filter((c) => c.generation).length;

async function ask(page: Page, request: string) {
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill(request);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
}

/** A first draft that passed, then Try again held at the model: returns `open`, which lets the try answer. */
async function retrying(page: Page, model: Model, name: string, next: () => Reply, size = { width: 1440, height: 900 }) {
  await page.setViewportSize(size);
  await newProject(page, name);
  await ask(page, EXPENSE);
  await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
  model.next = next;
  const open = holdGenerations(model);
  const before = generations(model);
  await page.getByTestId("bw-try-again").click();
  await expect.poll(() => generations(model)).toBe(before + 1);
  return open;
}
/** Which draft the stage shows. */
const onStage = (page: Page) => page.locator('[data-testid^="build-turn-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test.describe("A2: a settled Try again is shown only to a designer still waiting on it", () => {
  test("with New… open, focus forced to the page: the stage behind the dialog keeps its draft, and the typed request stays", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 dialog", OTHER);
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a settings page for notifications");
    await blur(page);
    open();
    await expect(page.locator('[data-testid="bw-unkept-2"]')).toHaveCount(1);
    await settle(page);
    await expect(page.getByTestId("build-new-dialog")).toBeVisible();
    await expect(page.getByTestId("build-prompt")).toHaveValue("a settings page for notifications");
    expect(await onStage(page)).toEqual(["build-turn-1"]);
  });

  test("at 390 px with the Inspector sheet open, focus forced to the page: the sheet keeps its draft", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 sheet", OTHER, { width: 390, height: 844 });
    await page.getByTestId("bw-toggle-inspector").click();
    const sheet = page.getByTestId("bw-inspector");
    await expect(sheet).toHaveAttribute("aria-modal", "true");
    await blur(page);
    open();
    await expect.poll(() => page.evaluate(() => document.querySelectorAll('[data-testid^="bw-unkept-"]').length)).toBe(2);
    await settle(page);
    await expect(sheet).toBeVisible();
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    await expect(sheet).not.toContainText("Try 2");
  });

  test("a press since Try again (as in Safari, where a pressed button takes no focus) stands: the draft and the stage's scroll stay", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 press", OTHER, { width: 1440, height: 560 });
    // Whatever scrolls the draft at this height: the stage, or the page in a short window.
    const scroll = (top?: number) =>
      page.evaluate((top) => {
        let el: Element | null = document.querySelector('[data-testid="build-turn-1"]');
        while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
        const scroller = el ?? document.scrollingElement!;
        if (top !== undefined) scroller.scrollTop = top;
        return scroller.scrollTop;
      }, top);
    // The press first (a click scrolls what it presses into view), then the designer scrolls on.
    await page.getByTestId("bw-draft-caption").click();
    await blur(page);
    const top = await scroll(120);
    expect(top, "the draft scrolls at this height").toBeGreaterThan(0);
    open();
    await expect(page.locator('[data-testid="bw-unkept-2"]')).toHaveCount(1);
    await settle(page);
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    expect(await scroll()).toBe(top);
  });

  test("a selection in the caption stays selected", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 selection", OTHER);
    await page.getByTestId("bw-draft-caption").selectText();
    const chosen = await page.evaluate(() => String(getSelection()));
    expect(chosen).toContain("expense report");
    await blur(page);
    open();
    await expect(page.locator('[data-testid="bw-unkept-2"]')).toHaveCount(1);
    await settle(page);
    expect(await page.evaluate(() => String(getSelection()))).toBe(chosen);
  });

  test("a selection in a text field, made with the keyboard, stays with the text and focus", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 field", OTHER);
    const change = page.getByTestId("bw-change-prompt");
    await change.click();
    await page.keyboard.type("add a field for the cost centre");
    await page.keyboard.press("Shift+ArrowLeft");
    await page.keyboard.press("Shift+ArrowLeft");
    open();
    await expect(page.locator('[data-testid="bw-unkept-2"]')).toHaveCount(1);
    await settle(page);
    await expect(change).toBeFocused();
    await expect(change).toHaveValue("add a field for the cost centre");
    expect(await change.evaluate((el: HTMLTextAreaElement | HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([29, 31]);
    expect(await onStage(page)).toEqual(["build-turn-1"]);
  });

  test("control: a designer who did nothing since Try again is shown the new draft, with focus", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A2 control", OTHER);
    open();
    await expect.poll(() => onStage(page)).toEqual(["build-turn-2"]);
    await expect.poll(() => focusedTestId(page)).toBe("build-turn-2");
  });
});

/** Every text the live region shows, in order, from now on. */
const recordRegion = (page: Page) =>
  page.evaluate(() => {
    const region = document.querySelector('[data-testid="bw-draft-live"]')!;
    const seen: string[] = [];
    (window as unknown as { __said: string[] }).__said = seen;
    new MutationObserver(() => seen.push(region.textContent ?? "")).observe(region, { childList: true, characterData: true, subtree: true });
  });
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter(Boolean));

test.describe("A3: announcements repeat, and a phone shows that a try is ready", () => {
  test("the same outcome twice is announced twice, under the name the draft had when Try again was pressed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "A3 twice");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await ask(page, "a settings page for notifications");
    await expect(page.getByTestId("build-accept-2")).toBeVisible();
    await recordRegion(page);

    const failed = async () => (await said(page)).filter((t) => t.includes("did not pass"));
    for (const round of [1, 2, 3]) {
      await page.getByTestId("bw-unkept-1").click();
      model.next = REFUSED;
      const open = holdGenerations(model);
      const before = generations(model);
      await page.getByTestId("bw-try-again").click();
      await expect.poll(() => generations(model)).toBe(before + 1);
      // In the third round the designer renames the draft while the try runs: the announcement names the draft that
      // was tried, not the half-typed name.
      if (round === 3) await page.getByTestId("bw-draft-name").fill("Expense cla");
      await page.getByTestId("bw-unkept-2").click();
      open();
      await expect.poll(async () => (await failed()).length, `announcement ${round}`).toBe(round);
    }
    const lines = await failed();
    expect(lines[1], "the second is the first, said again").toBe(lines[0]);
    for (const l of lines) expect(l).toContain("“Expense report for approval”");
    expect(lines[2]).not.toContain("Expense cla");
  });

  test("at 390 px, a try that is ready while the designer works in the draft is said in the Keep bar, which covers nothing more; Show opens it", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "A3 phone", OTHER, { width: 390, height: 844 });
    const field = page.getByTestId("build-canvas-1").locator("input, textarea").first();
    await field.click();
    await page.keyboard.type("Lunch");
    const barBefore = (await page.getByTestId("bw-keep-bar").boundingBox())!.height;
    open();
    const ready = page.getByTestId("bw-try-ready");
    await expect(ready).toBeVisible();
    await expect(ready).toContainText("Try 2");
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(/Lunch/);
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    // In the Keep bar's own sentence, in view, adding at most one target's height to the bar; and the bar does not cover
    // the field the designer is typing in (criterion 25).
    const bar = page.getByTestId("bw-keep-bar");
    expect(await ready.evaluate((note) => Boolean(note.closest('[data-testid="bw-keep-bar"]')))).toBe(true);
    const box = (await ready.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    expect((await bar.boundingBox())!.height - barBefore).toBeLessThanOrEqual(26);
    const keep = (await page.getByTestId("bw-keep").boundingBox())!;
    const f = (await field.boundingBox())!;
    expect(f.y + f.height <= keep.y || f.y >= keep.y + keep.height, "the bar covers the field").toBe(true);
    await page.getByTestId("bw-try-ready-show").click();
    await expect.poll(() => onStage(page)).toEqual(["build-turn-2"]);
    await expect(ready).toHaveCount(0);
  });
});

test.describe("A4: a passing try takes a refused draft's place, never while it is in use", () => {
  test("while the designer reads the refused draft's details in the Inspector, it stays; once they move on, the passing try takes its place", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "A4 reading");
    model.next = REFUSED;
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-outcome")).toContainText("Did not pass");
    model.next = GOOD;
    const open = holdGenerations(model);
    const before = generations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => generations(model)).toBe(before + 1);
    const details = page.getByTestId("bw-inspector").locator("summary").first();
    await details.focus();
    await page.keyboard.press("Enter");
    open();
    await expect(page.getByTestId("bw-try-ready")).toBeVisible();
    await expect(details).toBeFocused();
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    await expect(page.getByTestId("bw-inspector")).toContainText("Technical details");

    await page.getByTestId("bw-try-ready-show").click();
    await expect.poll(() => onStage(page)).toEqual(["build-turn-2"]);
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(1);
    await expect(page.getByTestId("bw-unkept-1")).toHaveCount(0);
  });

  test("while the designer types a new request in New… over the refused draft, nothing moves behind the dialog; after it closes, the try waits beside the bar", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "A4 typing");
    model.next = REFUSED;
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-outcome")).toContainText("Did not pass");
    model.next = GOOD;
    const open = holdGenerations(model);
    const before = generations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => generations(model)).toBe(before + 1);
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a settings pa");
    open();
    await expect.poll(() => page.evaluate(() => document.querySelectorAll('[data-testid^="bw-unkept-"]').length)).toBe(2);
    await page.keyboard.type("ge");
    await expect(page.getByTestId("build-prompt")).toHaveValue("a settings page");
    await expect(page.getByTestId("build-prompt")).toBeFocused();
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
    expect(await onStage(page)).toEqual(["build-turn-1"]);
    await expect(page.getByTestId("bw-try-ready")).toBeVisible();
  });

  test("with the refused draft's Inspector open and another draft then chosen, the same end: one draft, the passing one", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "A4 inspector");
    await ask(page, "a settings page for notifications");
    model.next = REFUSED;
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-outcome")).toContainText("Did not pass");
    model.next = GOOD;
    const open = holdGenerations(model);
    const before = generations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => generations(model)).toBe(before + 1);
    // The designer reads the refusal in the Inspector.
    await page.getByTestId("bw-inspector").getByText("You asked for").click();
    open();
    await expect(page.getByTestId("bw-try-ready")).toBeVisible();
    expect(await onStage(page)).toEqual(["build-turn-2"]);
    await page.getByTestId("bw-unkept-1").click();
    await expect(page.locator('[data-testid^="bw-unkept-"]')).toHaveCount(2);
    await expect(page.getByTestId("bw-unkept-2")).toHaveCount(0);
    await expect(page.getByTestId("bw-unkept-3")).toBeVisible();
  });

  test("control: a refused draft not on the stage gives way at once", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    await newProject(page, "A4 away");
    await ask(page, "a settings page for notifications");
    model.next = REFUSED;
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-outcome")).toContainText("Did not pass");
    model.next = GOOD;
    const open = holdGenerations(model);
    const before = generations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => generations(model)).toBe(before + 1);
    await page.getByTestId("bw-unkept-1").click();
    open();
    await expect(page.getByTestId("bw-unkept-3")).toBeVisible();
    await expect(page.getByTestId("bw-unkept-2")).toHaveCount(0);
  });
});

const onBody = (page: Page) => page.evaluate(() => document.activeElement === document.body || document.activeElement === null);

test.describe("A5: focus has somewhere to go", () => {
  test("a Used in link opens the journey with focus on its name", async ({ page }) => {
    await walkProject(page, "A5 used in");
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    if ((await page.getByTestId("bw-toggle-inspector").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-inspector").click();
    await page.getByTestId("bw-used-in").getByRole("button").first().click();
    await expect(line(page)).toContainText("Step 2 of 3");
    await settle(page);
    expect(await onBody(page)).toBe(false);
    await expect(page.getByTestId("bw-title")).toBeFocused();
  });

  test("Leave it waiting moves focus to the step's Choose a screen…", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "A5 waiting");
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    await page.getByTestId("flow-plan-wait-1").click();
    await settle(page);
    expect(await onBody(page)).toBe(false);
    await expect(page.getByTestId("flow-plan-choose-1")).toBeFocused();
  });

  test("a new project opens with focus on its first way to make something", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "A5 new");
    await settle(page);
    expect(await onBody(page)).toBe(false);
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-testid="build-frame"]')))).toBe(true);
  });
});


const TALL: SeedFlow = {
  id: "flow.tall",
  name: "Check an order",
  steps: [
    { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense" },
    { id: "order", title: "Customer order detail", surfaceId: "ex.kept-order" },
  ],
};

/** A phone, on a step whose kept screen is taller than the stage: a kept screen is read, not operated, so nothing in it takes Tab. */
async function tallStep(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  const id = await newProject(page, "C1 tall");
  await seed(page, id, { screens: [...SCREENS(), screen("ex.order-detail-summary", "ex.kept-order", "Customer order detail")], flows: [TALL] });
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${TALL.id}`).click();
  await strip(page).focus();
  await page.keyboard.press("End");
  await expect(line(page)).toContainText("2 of 2");
}

test.describe("C1: a stage the keyboard cannot otherwise reach is a named tab stop", () => {
  test("a tall kept screen with nothing to tab to: Tab reaches the stage, named after the step, and the keys scroll it to the end", async ({ page }) => {
    await tallStep(page);
    const region = page.getByRole("region", { name: "Step 2 of “Check an order”" });
    await expect(region).toHaveAttribute("tabindex", "0");
    // The stage comes before the strip in the tab order: Shift+Tab from the strip reaches it, before anything above it.
    await strip(page).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(region).toBeFocused();
    const before = await region.evaluate((el) => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
    expect(before.max, "the stage scrolls").toBeGreaterThan(0);
    await page.keyboard.press("End");
    await expect.poll(() => region.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
    await page.keyboard.press("Home");
    await expect.poll(() => region.evaluate((el) => el.scrollTop)).toBe(0);
  });

  test("where the stage has something to tab to, or does not scroll, it is not a tab stop: the tab order is unchanged", async ({ page }) => {
    await tallStep(page);
    await expect(page.getByRole("region", { name: "Step 2 of “Check an order”" })).toHaveCount(1);
    // Walk through draws the screen to be operated: its fields and Next take Tab, so the stage needs no stop of its own.
    await page.getByTestId("bw-mode-walk").click();
    await expect(walkHeading(page)).toBeVisible();
    await expect(page.locator('[data-testid="bw-walk"][tabindex]')).toHaveCount(0);
    await expect(page.locator('[data-testid="bw-walk"][role="region"]')).toHaveCount(0);
    // A short step that fits does not scroll.
    await page.getByTestId("bw-mode-edit").click();
    await strip(page).focus();
    await page.keyboard.press("Home");
    await expect(line(page)).toContainText("1 of 2");
    await page.setViewportSize({ width: 1440, height: 1400 });
    await expect(page.locator('.bw-journey__main[role="region"], [data-testid="bw-stage"][role="region"]')).toHaveCount(0);
  });
});

test.describe("C2: Repository's two columns stack on a phone", () => {
  // Repository belongs to a connected repository only, and this suite runs without the local agent, so its layout is
  // checked here through its own grid: the default build's inline style, read from its source, set on a section inside
  // an older page's body exactly as React sets it. The real page, connected to the demo repository, was measured at 390
  // and 320 px for the record (evidence/v6-close-c2-repository.txt).
  const source = readFileSync(new URL("../apps/composer/app/views/repository-view.tsx", import.meta.url), "utf8");
  const columns = /<section style=\{\{ display: "grid", gap: 24, gridTemplateColumns: "([^"]+)" \}\}>/.exec(source)?.[1];

  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 1024, height: 768 },
  ]) {
    test(`at ${size.width} px a section laid out as Repository's ${size.width < 700 ? "is one column, and the body does not scroll sideways" : "keeps its two columns"}`, async ({ page }) => {
      expect(columns, "Repository's section is still laid out by its own inline grid").toBe("minmax(280px, 1fr) minmax(280px, 1fr)");
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `C2 ${size.width}`);
      await page.getByTestId("nav-design-system").click();
      const rail = page.getByTestId("ds-rail");
      if (!(await rail.isVisible())) await page.getByTestId("ds-toggle-rail").click();
      const older = rail.getByTestId("ds-older-pages");
      if (!(await older.evaluate((d) => (d as HTMLDetailsElement).open))) await older.locator("summary").click();
      await rail.getByTestId("ds-open-rule-editor").click();
      await expect(page.getByTestId("governance-summary")).toBeVisible();
      const body = page.getByTestId("place-older-body");
      await expect(body).not.toHaveAttribute("tabindex", "0");
      const laid = await body.evaluate((b, columns) => {
        const section = document.createElement("section");
        section.style.display = "grid";
        section.style.gap = "24px";
        section.style.gridTemplateColumns = columns;
        section.innerHTML = "<div><h2>The repository</h2><p>Rediscover and First bootstrap.</p></div><div><h2>Owners</h2><p>tokens, components</p></div>";
        b.prepend(section);
        return new Promise<{ tracks: number; scrolls: number }>((done) =>
          requestAnimationFrame(() => done({ tracks: getComputedStyle(section).gridTemplateColumns.split(" ").length, scrolls: b.scrollWidth - b.clientWidth })),
        );
      }, columns!);
      if (size.width < 700) {
        expect(laid.tracks, "one column").toBe(1);
        expect(laid.scrolls, "the body does not scroll sideways").toBeLessThanOrEqual(1);
        await expect(body).not.toHaveAttribute("tabindex", "0");
      } else expect(laid.tracks, "two columns where they fit").toBe(2);
    });
  }
});
