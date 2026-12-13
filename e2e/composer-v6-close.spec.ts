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
 *
 * C-1 (the final V6 review's condition): a notice is held by a pointer moved onto it, never by one it was drawn under,
 * and never past a change of place; it leaves about six seconds after it came.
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

async function walkProject(page: Page, name: string, size = { width: 1440, height: 900 }, walk: SeedFlow = WALK) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name);
  await seed(page, id, { screens: SCREENS(), flows: [walk] });
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${walk.id}`).click();
  await expect(line(page)).toContainText(`Step 1 of ${walk.steps.length}`);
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
type Model = { intent: string; next: () => Reply; hold: Promise<void> | null; calls: Call[]; plan?: () => Reply };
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
    const reply = generation ? model.next() : (model.plan?.() ?? planFor(model.intent));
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

/* ------------------------------------------- group B: the creative path ------------------------------------------- */

/** The Inspector's "Why it can't be kept" section of a draft, at 1440 px, where the Inspector is beside the stage. */
const why = (page: Page) => page.getByTestId("bw-draft-why");

test.describe("B3: a refusal says what is wrong, then what to do, then why the rule exists behind a disclosure", () => {
  test("a rule breach: what is wrong names the rule, the count is the rules named, what to do follows, and the rationale is behind a disclosure", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    model.next = REFUSED;
    await newProject(page, "B3 rule");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-draft-pill")).toHaveText("Draft · did not pass");
    const section = why(page);
    // In order, after the heading: what is wrong, what to do, why the rule exists.
    expect(await section.evaluate((el) => [...el.children].slice(1).map((c) => c.getAttribute("data-testid")))).toEqual(["bw-draft-what", "bw-draft-todo", "bw-draft-rationale"]);
    const what = section.getByTestId("bw-draft-what");
    await expect(what).toContainText("It breaks one of shadcn/ui’s rules");
    const named = what.getByTestId("bw-draft-rule-1");
    await expect(named).toHaveCount(1);
    await expect(named).toHaveText("Button carries text");
    // The rule's name is part of the sentence, not a line of its own (the close's screens found it on its own line).
    expect(await what.innerText()).toBe("It breaks one of shadcn/ui’s rules: Button carries text.");
    // The count is the rules named, and nothing else on the surface counts rules.
    expect(await section.innerText()).not.toMatch(/rules? (is|are) not met/);
    await expect(section.getByTestId("bw-draft-todo")).toContainText("Try again");
    // The rationale is there, closed: one press away, not in the way.
    const rationale = section.getByTestId("bw-draft-rationale");
    await expect(rationale).not.toHaveAttribute("open", "");
    await expect(rationale.locator("summary")).toHaveText("Why this rule exists");
    await expect(rationale.getByText("is its only accessible-name channel in this contract", { exact: false })).toBeHidden();
    await rationale.locator("summary").click();
    await expect(rationale.getByText("is its only accessible-name channel in this contract", { exact: false })).toBeVisible();
    // The rule's id and gate stay under Technical details.
    expect(await section.innerText()).not.toMatch(/rule\.button-carries-text|\bS3\b/);
  });

  test("a drawing gap: a component the design system cannot draw is said as a gap, never as a rule the draft broke", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    model.intent = "wayfinding";
    model.next = () => ok(surfaceOf("ex.docs-article-trail"));
    await newProject(page, "B3 gap");
    await ask(page, "a documentation page header showing where the article sits");
    await expect(page.getByTestId("bw-draft-pill")).toHaveText("Draft · did not pass");
    const section = why(page);
    const what = section.getByTestId("bw-draft-what");
    await expect(what).toContainText("Breadcrumb");
    await expect(what).toContainText("shadcn/ui can’t draw");
    await expect(what).toContainText("not a rule");
    expect(await what.innerText()).toMatch(/^It needs Breadcrumb, which shadcn\/ui can’t draw here\. /);
    expect(await section.innerText()).not.toMatch(/rules don’t allow|breaks|rules? (is|are) not met/);
    await expect(section.getByTestId("bw-draft-todo")).toContainText("without");
    await expect(section.getByTestId("bw-draft-rationale")).toHaveCount(0);
    // The stage says the same, not that checks stopped a rule breach.
    await expect(page.getByTestId("bw-draft-refused")).toContainText("can’t draw");
    await expect(page.getByTestId("bw-keep-bar")).not.toContainText("did not pass");
  });

  test("an unsupported component: what the request needs and the design system does not have is said, with what to do", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const model = await recordingModel(page);
    model.plan = () => ok({ intent: "structured-input", feasible: false, missingCapability: "a date-range picker", restated: "A date-range picker.", reason: "there is none", block: null, blockReason: "nothing fits" });
    await newProject(page, "B3 missing");
    await ask(page, "pick a date range for a report");
    await expect(page.getByTestId("bw-draft-unavailable")).toBeVisible();
    const section = why(page);
    const what = section.getByTestId("bw-draft-what");
    await expect(what).toContainText("a date-range picker");
    await expect(what).toContainText("shadcn/ui doesn’t have");
    expect(await section.innerText()).not.toMatch(/\brule/i);
    await expect(section.getByTestId("bw-draft-todo")).toContainText("Design system");
    expect(generations(model)).toBe(0);
    // Nothing was made, so the Inspector says who answered, not who made it.
    await expect(page.getByTestId("bw-draft-made-by-label")).toHaveText("Answered by");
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

/* --------------------------------------- B4: the toast and the bars --------------------------------------- */

/**
 * What the toast covers, in px of overlap: the Keep bar's buttons, what can be seen of the artboard (above the Keep bar,
 * which the artboard may run under), the Inspector, a bar stuck to the window's foot, and the focused control. Each is
 * measured only where it is on screen.
 */
const toastCovers = (page: Page) =>
  page.evaluate(() => {
    const toast = document.querySelector<HTMLElement>('[data-testid="toast"]');
    if (!toast) return null;
    const t = toast.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const area = (r: { top: number; bottom: number; left: number; right: number }) => {
      const top = Math.max(r.top, t.top, 0);
      const bottom = Math.min(r.bottom, t.bottom, vh);
      const left = Math.max(r.left, t.left, 0);
      const right = Math.min(r.right, t.right, vw);
      return bottom > top && right > left ? Math.round((bottom - top) * (right - left)) : 0;
    };
    const keep = document.querySelector<HTMLElement>('[data-testid="bw-keep"]');
    const keepTop = keep && keep.getClientRects().length ? keep.getBoundingClientRect().top : Infinity;
    const out: Record<string, number> = {};
    for (const b of document.querySelectorAll<HTMLElement>('[data-testid="bw-keep-bar"] button')) out[`keep bar: ${b.textContent?.trim()}`] = area(b.getBoundingClientRect());
    const board = document.querySelector<HTMLElement>('[data-testid="bw-stage"] [data-testid^="build-canvas-"]');
    if (board) {
      const r = board.getBoundingClientRect();
      out.artboard = area({ top: r.top, bottom: Math.min(r.bottom, keepTop), left: r.left, right: r.right });
    }
    const inspector = document.querySelector<HTMLElement>('[data-testid="bw-inspector"]');
    if (inspector && inspector.getClientRects().length) out.inspector = area(inspector.getBoundingClientRect());
    for (const d of document.querySelectorAll<HTMLElement>(".bw-dock")) if (d.getClientRects().length) out[`dock`] = area(d.getBoundingClientRect());
    // The focused control. A focused container that holds the toast in its own flow (the draft, whose Keep bar the toast is
    // docked in) is not covered by it: the toast takes room of its own there. A toast laid over it would still count.
    const a = document.activeElement as HTMLElement | null;
    const inFlowInside = !!a && a.contains(toast) && getComputedStyle(toast).position === "static";
    if (a && a !== document.body && !toast.contains(a) && !inFlowInside) out[`focused ${a.dataset.testid ?? a.tagName}`] = area(a.getBoundingClientRect());
    return { visible: t.bottom > 0 && t.top < vh, covers: Object.fromEntries(Object.entries(out).filter(([, v]) => v > 0)) };
  });

test.describe("B4: a toast never covers the Keep bar, the artboard, the Inspector, a bar at the foot or the focused control", () => {
  test("1440 x 900, a tall draft with the Keep bar stuck to the window's foot", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "B4 tall");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    await expect(page.getByTestId("toast")).toHaveCount(1);
    if ((await page.getByTestId("bw-toggle-inspector").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-inspector").click();
    await page.getByTestId("bw-try-again").focus();
    const m = await toastCovers(page);
    expect(m, "a toast is shown").not.toBeNull();
    expect(m!.covers).toEqual({});
  });

  test("390 x 844, a short draft: the Keep bar follows the artboard, mid-window", async ({ page }) => {
    const model = await recordingModel(page);
    model.intent = "destructive-action";
    model.next = () => ok(surfaceOf("ex.delete-account-confirmation"));
    await page.setViewportSize({ width: 390, height: 844 });
    await newProject(page, "B4 short");
    await ask(page, "a confirmation before an account is deleted");
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    await expect(page.getByTestId("toast")).toHaveCount(1);
    const m = await toastCovers(page);
    expect(m!.covers).toEqual({});
  });

  test("640 x 512, a short window: the Keep bar is not stuck, and the artboard's fields fill the window", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 640, height: 512 });
    await newProject(page, "B4 short window");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep")).toHaveCount(1);
    await expect(page.getByTestId("toast")).toHaveCount(1);
    const first = page.getByTestId("build-canvas-1").locator("input, textarea, button").first();
    await first.focus();
    const m = await toastCovers(page);
    expect(m!.covers).toEqual({});
  });

  test("390 x 844, a journey: the toast is lifted over the bar stuck to the window's foot, and moves off the focused control", async ({ page }) => {
    // Chosen at 1440, where the examples are on Home; the journey is then looked at on a phone.
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "B4 journey");
    // The project's own "Opened" toast is gone before the one this test is about.
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 10_000 });
    if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.delete-account-confirmation").click();
    await page.getByTestId("bw-use-in-journey").click();
    await page.getByTestId("bw-use-confirm").click();
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId("toast")).toBeVisible();
    await expect(page.locator(".bw-dock").first()).toBeVisible();
    let m = await toastCovers(page);
    expect(m!.covers).toEqual({});
    // The control at the window's foot takes focus: the toast is not over it.
    await page.locator(".bw-dock button").first().focus();
    m = await toastCovers(page);
    expect(m!.covers).toEqual({});
  });
});

/*
 * C-1 (the final V6 review, docs/repositioning/d1-publication/v6-final-review/REVIEW.md, section 6): a toast was held by
 * a hover that never ended. A toast drawn under a resting pointer (docked in a Keep bar where Keep or Draft it had just
 * been pressed) was marked hovered without the pointer moving; when the toast then changed place its old node went away,
 * no leave event came, and its six seconds never ran. Every press here is a real pointer press (Playwright moves the mouse
 * and leaves it where it pressed), as the reviewer's probes were.
 */
const toastText = (page: Page) => page.getByTestId("toast").locator("p").first();
test.describe("C-1: a toast leaves on time unless the pointer is moved onto it", () => {
  test("keeping a short draft with the pointer: “Kept” stays its six seconds and then leaves, the pointer left on Keep", async ({ page }) => {
    const model = await recordingModel(page);
    model.intent = "preference-settings";
    model.next = OTHER;
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "C-1 short");
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 10_000 });
    await ask(page, "settings for which notifications I get");
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    await page.locator('[data-testid^="build-accept-"]').last().click();
    await expect(toastText(page)).toHaveText(/^Kept /);
    // It is not cut short: it is still there three seconds on.
    await page.waitForTimeout(3000);
    await expect(toastText(page)).toHaveText(/^Kept /);
    // And it leaves: six seconds from Keep, with time to spare, not held by the pointer resting where Keep was.
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 6000 });
  });

  test("keeping a short draft with another left, then showing that one: the toast changes place and still leaves on time", async ({ page }) => {
    const model = await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "C-1 two drafts");
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 10_000 });
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    model.intent = "preference-settings";
    model.next = OTHER;
    await ask(page, "settings for which notifications I get");
    await expect.poll(() => page.evaluate(() => document.querySelectorAll('[data-testid^="bw-unkept-"]').length)).toBe(2);
    await page.locator('[data-testid^="build-accept-"]').last().click();
    const kept = Date.now();
    await expect(toastText(page)).toHaveText(/^Kept /);
    // The draft left is shown: the toast is said in its Keep bar now.
    await page.locator('[data-testid^="bw-unkept-"]').first().click();
    await expect(page.getByTestId("toast")).toHaveAttribute("data-placed", "docked");
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: Math.max(1000, 8000 - (Date.now() - kept)) });
  });

  test("a refused first draft: the project's “Opened” toast, docked under the pointer that pressed Draft it, leaves on time", async ({ page }) => {
    const model = await recordingModel(page);
    model.next = REFUSED;
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "C-1 refused");
    const opened = Date.now();
    await expect(toastText(page)).toHaveText(/^Opened /);
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-try-again")).toBeVisible();
    await expect(page.getByTestId("build-turn-1")).toHaveAttribute("data-state", "refused");
    await expect(page.getByTestId("toast")).toHaveAttribute("data-placed", "docked");
    await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: Math.max(1000, 8000 - (Date.now() - opened)) });
  });

  test("a pointer moved onto the toast holds it as long as it stays, and the toast leaves once the pointer moves off", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "C-1 hover");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    const toast = page.getByTestId("toast");
    await expect(toast).toHaveAttribute("data-placed", "docked");
    const text = (await toastText(page).textContent()) ?? "";
    await toast.hover();
    // Held well past its six seconds while the pointer is on it.
    await page.waitForTimeout(7000);
    await expect(toastText(page)).toHaveText(text);
    // Off it: the time left runs (at least a second), and it leaves.
    await page.getByTestId("bw-title").hover();
    await page.waitForTimeout(500);
    await expect(toast).toHaveCount(1);
    await expect(toast).toHaveCount(0, { timeout: 7000 });
  });
});

/* ------------------------------------- B5, R1 and R4: names and tries ------------------------------------- */

const inspectorOpen = async (page: Page) => {
  if ((await page.getByTestId("bw-toggle-inspector").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-inspector").click();
};
const listOpen = async (page: Page) => {
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
};
const keptNames = (page: Page, projectId: string) =>
  page.evaluate((id) => (JSON.parse(localStorage.getItem(`composer.project.examples.${id}`) ?? "[]") as Array<{ name?: string }>).map((e) => e.name ?? ""), projectId);

test.describe("B5: a kept screen's name is its own", () => {
  test("the same request kept twice: the second is told apart, and stays so after a reload", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await newProject(page, "B5 twice");
    await ask(page, EXPENSE);
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("bw-screen-name")).toBeVisible();
    await ask(page, EXPENSE);
    await page.getByTestId("build-accept-2").click();
    await expect.poll(() => keptNames(page, id).then((n) => n.length)).toBe(2);
    const names = await keptNames(page, id);
    expect(new Set(names).size, `kept names ${JSON.stringify(names)}`).toBe(2);
    await page.reload();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    expect(await keptNames(page, id)).toEqual(names);
  });

  test("a blank name keeps the proposed name, not the request's words", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await newProject(page, "B5 blank");
    await ask(page, EXPENSE);
    await inspectorOpen(page);
    const proposed = await page.getByTestId("bw-draft-name").inputValue();
    expect(proposed).not.toBe("");
    await page.getByTestId("bw-draft-name").fill("");
    await page.getByTestId("build-accept-1").click();
    await expect.poll(() => keptNames(page, id)).toEqual([proposed]);
  });

  test("a copy of an example is never offered the example's own name", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "B5 copy");
    await listOpen(page);
    if (!(await page.getByTestId("bw-examples").evaluate((d) => (d as HTMLDetailsElement).open))) await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.delete-account-confirmation").click();
    const exampleName = (await page.getByTestId("bw-screen-name").textContent())!.trim();
    await page.getByTestId("bw-make-mine").click();
    const offered = page.locator('[data-testid="bw-mine-name"], [data-testid="bw-make-mine-name"]').first();
    await expect(offered).toBeVisible();
    expect(await offered.inputValue()).not.toBe(exampleName);
  });
});

test.describe("R1 and R4: a try keeps its number, and the selected try is shown", () => {
  test("two tries that both pass are told apart on the stage, in the Inspector and in the list, after leaving Build and coming back", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "R1 tries", OTHER);
    open();
    await expect(page.locator('[data-testid="build-turn-2"]')).toHaveCount(1);
    await expect(page.getByTestId("bw-draft-try")).toHaveText("Try 2");
    await inspectorOpen(page);
    await expect(page.getByTestId("bw-inspector")).toContainText("Try 2");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("nav-build").click();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await listOpen(page);
    await expect(page.getByTestId("bw-unkept-2")).toContainText("Try 2");
    await expect(page.getByTestId("bw-unkept-1")).toContainText("Try 1");
    await page.getByTestId("bw-unkept-1").click();
    await expect(page.getByTestId("bw-draft-try")).toHaveText("Try 1");
  });

  test("a change made from one of two same-named tries says which try it came from", async ({ page }) => {
    const model = await recordingModel(page);
    const open = await retrying(page, model, "R4 change", OTHER);
    open();
    await expect(page.locator('[data-testid="build-turn-2"]')).toHaveCount(1);
    model.next = GOOD;
    await inspectorOpen(page);
    const change = page.getByTestId("bw-ask-change");
    await change.locator("textarea, input").first().fill("make the amount field required");
    await change.getByRole("button").last().click();
    await expect(page.locator('[data-testid="build-turn-3"]')).toHaveCount(1);
    await expect(page.getByTestId("bw-inspector")).toContainText(/try 2/i);
  });
});

/* ------------------------------------------- B6: Reuse is honest ------------------------------------------- */

// A3 replaced the bridge B6 made honest: Reuse now makes a composition from the screen itself, and its dialog says
// what carries over and what does not before anything is made (composer-a3-conversion.spec.ts holds the journeys).
test.describe("B6, since A3: Reuse makes a composition from the screen, and says first what it can and cannot carry", () => {
  test("Make a composition from this screen… opens the report; a screen it cannot convert says why, and nothing is made", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "B6");
    await ask(page, EXPENSE);
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("bw-screen-name")).toBeVisible();
    const name = (await page.getByTestId("bw-screen-name").textContent())!.trim();
    await inspectorOpen(page);
    const reuse = page.getByTestId("bw-reuse");
    await expect(reuse.getByTestId("bw-make-composition")).toHaveText("Make a composition from this screen…");
    await expect(reuse.getByTestId("bw-start-composition")).toHaveCount(0);
    await expect(reuse).not.toContainText("made reusable");
    await reuse.getByTestId("bw-make-composition").click();
    await expect(page.getByTestId("bw-convert")).toContainText(`Making one from “${name}” gives a new draft; the screen stays as it is.`);
    // The expense report holds a radio group, which a composition cannot take yet: refused, in words, with nothing made.
    await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "refused", { timeout: 30_000 });
    await expect(page.getByTestId("bw-convert-refused")).toContainText("This screen holds a radio group.");
    await expect(page.getByTestId("bw-convert-make")).toHaveCount(0);
    await page.getByTestId("bw-convert-cancel").click();
    await expect(page.getByTestId("bw-convert")).toHaveCount(0);
  });
});

/* ------------------------------------------- R5: a retry's plan ------------------------------------------- */

test.describe("R5: a retried first request keeps the plan it was made with", () => {
  test("Try again makes no second planning call, though the planner would now read the request otherwise, and the draft keeps its purpose", async ({ page }) => {
    const model = await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "R5");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    const plans = () => model.calls.filter((c) => !c.generation).length;
    expect(plans()).toBe(1);
    await inspectorOpen(page);
    const purpose = page.getByTestId("bw-inspector").locator("section").filter({ has: page.getByRole("heading", { name: "Purpose", exact: true }) }).locator("p");
    const first = (await purpose.textContent())!;
    model.plan = () => planFor("destructive-action");
    const before = generations(model);
    await page.getByTestId("bw-try-again").click();
    await expect.poll(() => generations(model)).toBe(before + 1);
    await expect(page.locator('[data-testid="build-turn-2"]')).toHaveCount(1);
    expect(plans(), "planning calls").toBe(1);
    await expect(purpose).toHaveText(first);
  });
});

/* ------------------------------------------- F: the first visit ------------------------------------------- */

const homeSections = (page: Page) => page.getByTestId("bw-home").locator(":scope > section").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));

test.describe("F: the first visit leads with what the project can do", () => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }])
    test(`with a model, at ${size.width} px: describing a screen or a journey comes first, in view, with the examples after it`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page, { models: ["scripted", "hosted-ai"] });
      await newProject(page, `F model ${size.width}`);
      await expect(page.getByTestId("bw-home")).toBeVisible();
      const sections = await homeSections(page);
      expect(sections[0]).toBe("bw-home-describe");
      expect(sections).toContain("bw-home-examples");
      await expect(page.getByTestId("bw-home-describe-open")).toBeInViewport();
      await expect(page.getByTestId("bw-home-describe").getByTestId("bw-home-outline-open")).toBeInViewport();
      await expect(page.getByTestId("build-starters").locator("li").first()).toBeAttached();
      if (size.width < 900) await expect(page.getByTestId("bw-toggle-list")).toHaveAttribute("aria-expanded", "false");
    });

  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }])
    test(`with no model, at ${size.width} px: the examples come first, then the journeys, with one short line saying why`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `F none ${size.width}`);
      await expect(page.getByTestId("bw-home")).toBeVisible();
      const sections = await homeSections(page);
      expect(sections.slice(0, 2)).toEqual(["bw-home-examples", "bw-home-outline"]);
      expect(sections).not.toContain("bw-home-describe");
      await expect(page.getByTestId("build-starters").locator("li").first()).toBeInViewport();
      const why = page.getByTestId("bw-home-no-model");
      await expect(why).toBeVisible();
      expect(((await why.textContent()) ?? "").length).toBeLessThan(160);
    });
});

/* ------------------------------------------- W: wording and identity ------------------------------------------- */

test.describe("W: wording and identity", () => {
  test("W1: while a draft is being made, Draft it and another draft's Try again say why they wait", async ({ page }) => {
    const model = await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "W1");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    const open = holdGenerations(model);
    await ask(page, "a settings page for notifications");
    await expect(page.locator('[data-testid="build-turn-2"]')).toHaveAttribute("data-state", "drafting");
    await listOpen(page);
    await page.getByTestId("bw-unkept-1").click();
    await expect(page.getByTestId("bw-try-again")).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByTestId("bw-try-again")).toHaveAccessibleDescription(/being made/);
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a page that lists invoices");
    await expect(page.getByTestId("build-run")).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByTestId("build-run")).toHaveAccessibleDescription(/being made/);
    open();
  });

  test("W2: with a hosted model there, choosing Example replay says so, not that no model is connected", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await newProject(page, "W2");
    await openNew(page, "screen");
    await page.getByTestId("build-model").selectOption("scripted");
    await expect(page.getByTestId("availability-build")).toContainText("Example replay is chosen");
    await expect(page.getByTestId("availability-build")).not.toContainText("No model is connected");
  });

  test("W3: with no model, a journey written as a list of clauses is outlined as its steps, with nothing invented", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "W3");
    await openNew(page, "journey");
    await page.getByTestId("build-flow-goal").fill("Sign up, verify email, choose a plan");
    await page.getByTestId("flow-plan-run").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    await expect(page.getByTestId("flow-plan-title-0")).toHaveValue("Sign up");
    await expect(page.getByTestId("flow-plan-title-1")).toHaveValue("Verify email");
    await expect(page.getByTestId("flow-plan-title-2")).toHaveValue("Choose a plan");
    await expect(page.getByTestId("flow-plan-title-3")).toHaveCount(0);
    await expect(page.getByTestId("flow-plan-editor")).not.toContainText("Review the outcome");
  });

  test("W4: a journey step's draft is named after the step", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await newProject(page, "W4");
    await seed(page, id, { flows: [{ id: "flow.one", name: "Show the project", steps: [{ id: "project", title: "The project", surfaceId: "", description: "Show them the project they were invited to." }] }] });
    await listOpen(page);
    await page.getByTestId("bw-journey-flow.one").click();
    await inspectorOpen(page);
    await page.getByTestId("bw-build-this").click();
    await page.getByTestId("build-run").click();
    await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(1, { timeout: 10_000 });
    await listOpen(page);
    await page.locator('[data-testid^="bw-unkept-"]').first().click();
    await inspectorOpen(page);
    await expect(page.getByTestId("bw-draft-name")).toHaveValue("The project");
  });

  test("W5: with New… open over the first visit, no drawing starts behind it, and the drawing resumes once it closes", async ({ page }) => {
    // On a phone the examples are one column, so the later ones are far and undrawn. While New… is open the page behind it
    // is scrolled by script, so they come near: the case of a thumbnail that would start drawing behind the dialog. They
    // must wait for it to close.
    await page.setViewportSize({ width: 390, height: 700 });
    await start(page);
    await newProject(page, "W5");
    await expect(page.getByTestId("bw-home")).toBeVisible();
    const phases = () =>
      page.evaluate(() => [...document.querySelectorAll('[data-testid="bw-home"] [data-thumbnail-phase]')].map((e) => e.getAttribute("data-thumbnail-phase")));
    await expect.poll(async () => (await phases()).filter((p) => p === "drawn").length, { timeout: 20_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    const before = await phases();
    expect(before.length, "thumbnails on the first visit").toBeGreaterThan(4);
    expect(before.some((p) => p === "far"), `some still far before New… opens: ${JSON.stringify(before)}`).toBe(true);
    await openNew(page, "screen");
    await page.evaluate(() => {
      const last = [...document.querySelectorAll('[data-testid="bw-home"] [data-thumbnail-phase]')].pop() as HTMLElement;
      let el: HTMLElement | null = last.parentElement;
      while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
      (el ?? document.scrollingElement!).scrollTop = 1e6;
    });
    await page.waitForTimeout(2500);
    const behind = await phases();
    const started = behind.filter((p, i) => before[i] === "far" && (p === "drawing" || p === "drawn")).length;
    test.info().annotations.push({ type: "behind New…", description: `before ${JSON.stringify(before)}; with New… open ${JSON.stringify(behind)}` });
    expect(behind.filter((p, i) => before[i] === "far" && p !== "far").length, "the far ones came near behind New…").toBeGreaterThan(0);
    expect(started, "drawings started behind New…").toBe(0);
    await page.getByTestId("build-new-cancel").click();
    // On a phone New… is opened from the list, which is itself a sheet over the page: the pictures behind it wait for it
    // too, and draw once a person closes it.
    if (await page.getByTestId("bw-list").isVisible()) {
      await page.waitForTimeout(600);
      expect((await phases()).filter((p, i) => before[i] === "far" && (p === "drawing" || p === "drawn")).length, "drawings started behind the list").toBe(0);
      await page.getByTestId("bw-list-close").click();
    }
    await expect
      .poll(async () => (await phases()).filter((p, i) => before[i] === "far" && p === "drawn").length, { timeout: 20_000 })
      .toBeGreaterThan(0);
  });

  test("W6: Made by names the model that answered, where the reply says", async ({ page }) => {
    const model = await recordingModel(page);
    model.next = () => {
      const r = GOOD();
      (r.body as Record<string, unknown>).model = "claude-sonnet-4.5";
      return r;
    };
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "W6");
    await ask(page, EXPENSE);
    await inspectorOpen(page);
    const made = page.getByTestId("bw-inspector").locator("section").filter({ has: page.getByRole("heading", { name: "Made by", exact: true }) });
    await expect(made).toContainText("claude-sonnet-4.5");
    await expect(made).not.toContainText("Claude Haiku");
  });

  test("W7 (L4): pressing a dialog's opener or Cancel in Walk through says first that it doesn't move the journey on, not that it was not run", async ({ page }) => {
    await walkProject(page, "W7", undefined, {
      id: "flow.invite",
      name: "Invite and notify",
      steps: [
        { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"] },
        { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
      ],
    });
    await page.getByTestId("bw-mode-walk").click();
    const dialog = walkBoard(page).getByRole("dialog", { name: "Invite people to Northwind" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    const note = page.getByTestId("bw-walk-note");
    await expect(note.locator("p")).toHaveText(/^“Cancel” doesn’t move this journey on\./);
    await expect(note).not.toContainText("Preview only, not run");
  });
});

test.describe("D3: corrections found by reading the close's final screens", () => {
  test("at 390 px a draft's long name leaves the panel toggles on the toolbar's one row", async ({ page }) => {
    const model = await recordingModel(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await newProject(page, "D3 toolbar");
    await ask(page, EXPENSE);
    await expect(page.getByTestId("bw-keep-bar")).toBeVisible();
    expect(generations(model)).toBe(1);
    const box = async (id: string) => (await page.getByTestId(id).boundingBox())!;
    const title = await box("bw-title");
    const toggle = await box("bw-toggle-list");
    // One row: the toggle sits beside the name, not under it, and the toolbar is no taller than one 44 px target row.
    expect(toggle.y).toBeLessThan(title.y + title.height);
    expect((await box("build-toolbar")).height).toBeLessThanOrEqual(60);
    // Nothing is hidden for it: the meta is still shown.
    await expect(page.getByTestId("bw-title-meta")).toBeVisible();
  });

  test("New…'s Options lines up with the request it qualifies", async ({ page }) => {
    await recordingModel(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await newProject(page, "D3 options");
    await openNew(page, "screen");
    const prompt = (await page.getByTestId("build-prompt").boundingBox())!;
    const pad = await page.getByTestId("build-prompt").evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
    const options = (await page.getByTestId("build-settings").boundingBox())!;
    expect(Math.abs(options.x - (prompt.x + pad))).toBeLessThanOrEqual(2);
  });

  for (const width of [1440, 390])
    test(`with no model, at ${width} px, the line saying why comes straight after the heading, before the guided build`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await start(page);
      await newProject(page, `D3 why ${width}`);
      const examples = page.getByTestId("bw-home-examples");
      const why = examples.getByTestId("bw-home-no-model");
      const tour = examples.getByTestId("build-tour-start");
      await expect(why).toBeVisible();
      await expect(tour).toBeVisible();
      // Read in this order and seen in this order: the heading, why, what the examples are, then the guided build.
      const order = await examples.evaluate((section) => {
        const at = (sel: string) => section.querySelector(sel)!;
        const before = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        const h = at("h2"), w = at('[data-testid="bw-home-no-model"]'), t = at('[data-testid="build-tour-start"]');
        return { headingThenWhy: before(h, w), whyThenTour: before(w, t) };
      });
      expect(order).toEqual({ headingThenWhy: true, whyThenTour: true });
      expect((await tour.boundingBox())!.y).toBeGreaterThan((await why.boundingBox())!.y);
    });
});
