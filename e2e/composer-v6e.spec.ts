/**
 * V6e: long journeys (docs/repositioning/d1-publication/v6/V6.0.md, section 10; criteria 21 to 23, and owner decision
 * O5). Experimental build only; agent-free (e2e/v5.ts): no model is asked anything.
 *
 * - 21 Move to step N. The step's Inspector has a Position section: where the step is, a number field and Move, and
 *      Earlier and Later. Moving step 18 to step 2 of 20 is one move; every step keeps its own fields; a position
 *      outside the journey is refused with its range; the step stays selected, whole in the strip and in Overview, focus
 *      stays on the control used, and a status says where it went. No browser-reserved shortcut (Alt+arrow) is bound.
 * - 22 Overview move. Move… starts moving the selected card: the arrow keys, Home and End choose its new place, Enter
 *      puts it there and Escape (or leaving the cards) leaves it where it was, each with a live message; outside a
 *      move the arrow keys keep V5's behaviour. The pointer can drag a card, with the same marker; a drag selects no
 *      text, opens nothing and draws nothing. On touch, Move to… offers the number instead of a drag.
 * - 23 The strip shows how many steps lie beyond each end, visual only, and keeps the selected card whole.
 * - O5 A journey's selected step comes back after a reload, by the step's id, on this device only; a removed step, a
 *      removed journey or a malformed record is handled.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { longJourney, newProject, noSidewaysScroll, seed, start, storedFlows, stripPlacement, type SeedFlow } from "./v5";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const strip = (page: Page) => page.getByTestId("bw-strip");
const line = (page: Page) => page.getByTestId("bw-step-line");
const overview = (page: Page) => page.getByTestId("bw-overview");
const card = (page: Page, id: string) => page.getByTestId(`bw-card-${id}`);
const order = async (page: Page, projectId: string, flowId: string) => (await storedFlows(page, projectId)).find((f) => f.id === flowId)!.steps.map((s) => s.id);
const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid") ?? null);
const ids = (n: number) => Array.from({ length: n }, (_, i) => `s${i + 1}`);

/** A project with long journeys on shadcn/ui; opens the first. Returns the project id. */
async function longProject(page: Page, name: string, counts: number[], size = { width: 1440, height: 900 }) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name);
  const journeys = counts.map((n) => longJourney(n, "shadcn", `flow.long-${n}`));
  await seed(page, id, { screens: journeys.flatMap((j) => j.screens), flows: journeys.map((j) => j.flow) });
  await openJourney(page, `flow.long-${counts[0]}`);
  return id;
}

async function openJourney(page: Page, flowId: string) {
  if (!(await page.getByTestId(`bw-journey-${flowId}`).isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${flowId}`).click();
  await expect(page.getByTestId("bw-journey")).toBeVisible();
}

/** Go to a focus stop by its button, or through the View menu where the toolbar is compact (B1). */
async function goTo(page: Page, which: "overview" | "storyboard" | "screen") {
  const button = page.getByTestId(`bw-stop-${which}`);
  if (await button.isVisible()) await button.click();
  else {
    await page.getByTestId("bw-view").click();
    await page.getByTestId(`bw-view-${which}`).click();
  }
  await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", which);
}

/** Select a step with the strip's keys: Home, then ArrowRight as often as needed. */
async function selectOnStrip(page: Page, at: number) {
  await strip(page).focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < at; i++) await page.keyboard.press("ArrowRight");
  await expect(line(page)).toContainText(`Step ${at + 1} title`);
}

/** The Inspector, opened where it is a panel or a sheet. */
async function inspector(page: Page): Promise<Locator> {
  const panel = page.getByTestId("bw-inspector");
  if (!(await panel.isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(panel).toBeVisible();
  return panel;
}

/** Press a key on an element without letting the browser act on it, and say whether anything prevented its default. */
const pressQuietly = (page: Page, testId: string, init: KeyboardEventInit) =>
  page.evaluate(
    ({ testId, init }) => {
      const el = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
      el.focus();
      const e = new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    },
    { testId, init },
  );

test.describe("V6e: long journeys", () => {
  test("21: Move to step N takes step 18 to step 2 of 20 in one move, and keeps everything else", async ({ page }) => {
    const id = await longProject(page, "Move to N", [20]);
    const before = (await storedFlows(page, id)).find((f) => f.id === "flow.long-20")!;
    await selectOnStrip(page, 17);
    const panel = await inspector(page);
    const position = panel.getByRole("region", { name: "Position" });
    await expect(position).toBeVisible();
    await expect(page.getByTestId("bw-step-position-where")).toHaveText("Step 18 of 20");
    const field = position.getByRole("textbox", { name: "Move to step" });
    await expect(field).toHaveAttribute("inputmode", "numeric");

    // One move.
    await field.fill("2");
    await page.getByTestId("bw-step-move").click();
    await expect.poll(() => order(page, id, "flow.long-20")).toEqual(["s1", "s18", ...ids(20).slice(1, 17), "s19", "s20"]);
    const after = (await storedFlows(page, id)).find((f) => f.id === "flow.long-20")!;
    // Every step keeps its own fields, and the journey keeps its own.
    expect([...after.steps].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...before.steps].sort((a, b) => a.id.localeCompare(b.id)));
    expect({ ...after, steps: [] }).toEqual({ ...before, steps: [] });
    // The step stays selected, whole in the strip; focus stays on Move; a status says where it went.
    await expect(line(page)).toContainText("Step 18 title");
    await expect(line(page)).toContainText("2 of 20");
    await expect(page.getByTestId("bw-step-position-where")).toHaveText("Step 2 of 20");
    await expect(card(page, "s18")).toHaveAttribute("aria-selected", "true");
    await expect.poll(async () => (await stripPlacement(page))?.cardWhole).toBe(true);
    expect(await focusedTestId(page)).toBe("bw-step-move");
    const status = page.getByTestId("bw-step-position-status");
    await expect(status).toHaveAttribute("role", "status");
    await expect(status).toHaveText("Moved to step 2 of 20.");

    // Earlier and Later, the same way; at the first step Earlier says it cannot and keeps focus.
    await page.getByTestId("bw-step-earlier").click();
    await expect(status).toHaveText("Moved to step 1 of 20.");
    await expect(page.getByTestId("bw-step-earlier")).toHaveAttribute("aria-disabled", "true");
    expect(await focusedTestId(page)).toBe("bw-step-earlier");
    // Pressed again where it cannot go earlier (by the keyboard: Playwright will not click an aria-disabled button).
    await page.keyboard.press("Enter");
    expect(await focusedTestId(page)).toBe("bw-step-earlier");
    expect(await order(page, id, "flow.long-20")).toEqual(["s18", ...ids(20).filter((s) => s !== "s18")]);
    await page.getByTestId("bw-step-later").click();
    await expect(status).toHaveText("Moved to step 2 of 20.");
    expect(await focusedTestId(page)).toBe("bw-step-later");

    // In Overview the moved step is the selected card, in view.
    await goTo(page, "overview");
    await expect(card(page, "s18")).toHaveAttribute("aria-selected", "true");
    await expect(card(page, "s18")).toBeInViewport();
  });

  test("21: a position outside the journey is refused with its range; the same position says so; no Alt+arrow is bound", async ({ page }) => {
    const id = await longProject(page, "Out of range", [20]);
    await selectOnStrip(page, 17);
    const panel = await inspector(page);
    const field = panel.getByRole("textbox", { name: "Move to step" });
    const error = page.getByTestId("bw-step-position-error");
    for (const typed of ["21", "0", "two", "", "2.5", "-1"]) {
      await field.fill(typed);
      await page.getByTestId("bw-step-move").click();
      await expect(error).toHaveText("Enter a step from 1 to 20.");
      await expect(field).toHaveAttribute("aria-invalid", "true");
      expect((await field.getAttribute("aria-describedby"))?.split(" ")).toContain(await error.getAttribute("id"));
      // Focus goes to the field, to put it right.
      expect(await focusedTestId(page)).toBe("bw-step-position");
    }
    expect(await order(page, id, "flow.long-20")).toEqual(ids(20));
    // Enter in the field moves, as Move does; typing again clears the error.
    await field.fill("18");
    await expect(error).toHaveCount(0);
    await field.press("Enter");
    await expect(page.getByTestId("bw-step-position-status")).toHaveText("It is already step 18.");
    expect(await order(page, id, "flow.long-20")).toEqual(ids(20));
    await field.fill("20");
    await field.press("Enter");
    await expect(page.getByTestId("bw-step-position-status")).toHaveText("Moved to step 20 of 20.");
    expect(await focusedTestId(page)).toBe("bw-step-position");
    await expect(page.getByTestId("bw-step-later")).toHaveAttribute("aria-disabled", "true");

    // Alt+Left and Alt+Right belong to the browser: nothing on the strip, in Overview or in the Inspector takes them.
    const flows = await storedFlows(page, id);
    const where = await line(page).textContent();
    for (const key of ["ArrowLeft", "ArrowRight"]) {
      expect(await pressQuietly(page, "bw-strip", { key, altKey: true }), `strip, Alt+${key}`).toBe(false);
      expect(await pressQuietly(page, "bw-step-position", { key, altKey: true }), `field, Alt+${key}`).toBe(false);
      expect(await pressQuietly(page, "bw-step-earlier", { key, altKey: true }), `Earlier, Alt+${key}`).toBe(false);
    }
    await goTo(page, "overview");
    for (const key of ["ArrowLeft", "ArrowRight"]) expect(await pressQuietly(page, "bw-overview", { key, altKey: true }), `Overview, Alt+${key}`).toBe(false);
    await goTo(page, "storyboard");
    expect(await storedFlows(page, id)).toEqual(flows);
    await expect(line(page)).toHaveText(where!);
  });

  test("21: journeys of 3, 9 and 12 steps move first to last and back, across several positions", async ({ page }) => {
    const id = await longProject(page, "Three lengths", [3, 9, 12]);
    for (const n of [3, 9, 12]) {
      await openJourney(page, `flow.long-${n}`);
      await selectOnStrip(page, 0);
      const panel = await inspector(page);
      const field = panel.getByRole("textbox", { name: "Move to step" });
      await field.fill(String(n));
      await page.getByTestId("bw-step-move").click();
      await expect.poll(() => order(page, id, `flow.long-${n}`)).toEqual([...ids(n).slice(1), "s1"]);
      await expect(page.getByTestId("bw-step-position-status")).toHaveText(`Moved to step ${n} of ${n}.`);
      await expect(card(page, "s1")).toHaveAttribute("aria-selected", "true");
      await field.fill("1");
      await field.press("Enter");
      await expect.poll(() => order(page, id, `flow.long-${n}`)).toEqual(ids(n));
      if (n > 3) {
        await field.fill(String(n - 2));
        await field.press("Enter");
        await expect.poll(() => order(page, id, `flow.long-${n}`)).toEqual([...ids(n).slice(1, n - 2), "s1", ...ids(n).slice(n - 2)]);
        await field.fill("2");
        await field.press("Enter");
        await expect.poll(() => order(page, id, `flow.long-${n}`)).toEqual([ids(n)[1], "s1", ...ids(n).slice(2)]);
      }
      await expect.poll(async () => (await stripPlacement(page))?.cardWhole).toBe(true);
    }
  });

  test("21: a step's moves-on, its end and Walk through's order survive a move", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Associations");
    const { screens, flow } = longJourney(4, "shadcn", "flow.ends");
    const ends: SeedFlow = { ...flow, steps: flow.steps.map((s, i) => (i === 2 ? { ...s, advanceOn: ["send_invitations"], terminal: true, on: [{ event: "send_invitations", to: "s4" }] } : s)) };
    await seed(page, id, { screens, flows: [ends] });
    await openJourney(page, "flow.ends");
    await selectOnStrip(page, 2);
    const field = (await inspector(page)).getByRole("textbox", { name: "Move to step" });
    await field.fill("1");
    await field.press("Enter");
    await expect.poll(() => order(page, id, "flow.ends")).toEqual(["s3", "s1", "s2", "s4"]);
    const moved = (await storedFlows(page, id)).find((f) => f.id === "flow.ends")!.steps[0]!;
    expect(moved).toEqual(ends.steps[2]);
    // Walk through starts on the moved step.
    await page.getByTestId("bw-mode-walk").click();
    await expect(page.getByTestId("bw-walk-heading")).toContainText("Step 3 title");
    await expect(page.getByTestId("bw-walk-heading")).toContainText("Step 1 of 4");
  });

  test("22: Overview move by keyboard: Move…, the arrows, Enter and Escape, with live messages; V5's keys otherwise", async ({ page }) => {
    const id = await longProject(page, "Overview keys", [12]);
    await goTo(page, "overview");
    await card(page, "s9").click();
    await expect(card(page, "s9")).toHaveAttribute("aria-selected", "true");
    const move = page.getByTestId("bw-overview-move");
    await expect(move).toHaveAccessibleName("Move step 9…");
    const live = page.getByTestId("bw-overview-live");
    await expect(live).toHaveAttribute("aria-live", "polite");

    // Escape leaves it where it was.
    await move.click();
    await expect(page.getByTestId("bw-overview-moving")).toBeVisible();
    expect(await focusedTestId(page)).toBe("bw-overview");
    await expect(live).toContainText("Moving step 9, “Step 9 title”.");
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
    await expect(live).toHaveText("Step 9, moving: now step 4 of 12, before “Step 4 title”.");
    await expect(card(page, "s4")).toHaveAttribute("data-drop", "before");
    await expect(page.getByTestId("bw-overview-moving")).toContainText("Now step 4 of 12");
    await page.keyboard.press("Escape");
    await expect(live).toHaveText("Step 9 left where it was.");
    await expect(page.getByTestId("bw-overview-moving")).toHaveCount(0);
    await expect(page.locator("[data-drop]")).toHaveCount(0);
    // Escape ended the move only: Overview is still the stop, and nothing moved.
    await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", "overview");
    expect(await order(page, id, "flow.long-12")).toEqual(ids(12));
    await expect(card(page, "s9")).toHaveAttribute("aria-selected", "true");

    // Enter puts it there.
    await move.click();
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowRight");
    await expect(live).toHaveText("Step 9, moving: now step 5 of 12, before “Step 5 title”.");
    await page.keyboard.press("Enter");
    await expect.poll(() => order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s3", "s4", "s9", "s5", "s6", "s7", "s8", "s10", "s11", "s12"]);
    await expect(live).toHaveText("Moved to step 5 of 12.");
    await expect(card(page, "s9")).toHaveAttribute("aria-selected", "true");
    expect(await focusedTestId(page)).toBe("bw-overview");
    // Enter in a move opened nothing: still Overview.
    await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", "overview");

    // Home, End and the rows; back at its own place says so.
    await move.click();
    await page.keyboard.press("End");
    await expect(live).toHaveText("Step 5, moving: now step 12 of 12, after “Step 12 title”.");
    await expect(card(page, "s12")).toHaveAttribute("data-drop", "after");
    await page.keyboard.press("Home");
    await expect(live).toHaveText("Step 5, moving: now step 1 of 12, before “Step 1 title”.");
    await page.keyboard.press("ArrowDown");
    const across = await page.evaluate(() => {
      const cards = [...document.querySelectorAll<HTMLElement>('[data-testid="bw-overview"] [role="option"]')];
      return cards.findIndex((c) => c.offsetTop !== cards[0]!.offsetTop);
    });
    expect(across).toBeGreaterThan(1);
    // One row down from the first place; where that is the card's own place (step 5), it says so instead.
    await expect(live).toContainText(across === 4 ? "back at step 5, where it was" : `now step ${1 + across} of 12`);
    await page.keyboard.press("Escape");
    // The banner's buttons do it by pointer: Cancel and Put it here.
    await move.click();
    await page.keyboard.press("ArrowRight");
    await page.getByTestId("bw-overview-drop").click();
    await expect.poll(() => order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s3", "s4", "s5", "s9", "s6", "s7", "s8", "s10", "s11", "s12"]);
    await move.click();
    await page.keyboard.press("ArrowRight");
    await page.getByTestId("bw-overview-cancel").click();
    await expect(live).toHaveText("Step 6 left where it was.");
    expect(await order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s3", "s4", "s5", "s9", "s6", "s7", "s8", "s10", "s11", "s12"]);

    // Leaving the cards leaves it where it was.
    await move.click();
    await page.keyboard.press("ArrowLeft");
    await page.getByTestId("bw-overview-cards").focus();
    await expect(page.getByTestId("bw-overview-moving")).toHaveCount(0);
    await expect(live).toHaveText("Step 6 left where it was.");
    expect(await order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s3", "s4", "s5", "s9", "s6", "s7", "s8", "s10", "s11", "s12"]);

    // Outside a move, the arrow keys select, as in V5, and move nothing.
    await overview(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(card(page, "s6")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("bw-journey")).toHaveAttribute("data-stop", "storyboard");
    expect(await order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s3", "s4", "s5", "s9", "s6", "s7", "s8", "s10", "s11", "s12"]);
  });

  test("22: the pointer drags a card to its new place, selects no text, opens nothing and draws nothing", async ({ page }) => {
    const id = await longProject(page, "Overview drag", [12]);
    await goTo(page, "overview");
    await expect(card(page, "s3").locator(".bw-thumb")).toHaveAttribute("data-thumbnail-phase", "drawn", { timeout: 20_000 });
    await card(page, "s1").click();
    const watch = () =>
      page.evaluate(() => ({
        selected: getSelection()?.toString() ?? "",
        stop: document.querySelector('[data-testid="bw-journey"]')?.getAttribute("data-stop"),
        inThumb: !!document.activeElement?.closest(".bw-thumb"),
        url: location.href,
      }));
    const start = await watch();
    const from = (await card(page, "s10").boundingBox())!;
    const to = (await card(page, "s3").boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    // A press that hardly moves is still a click, not a drag.
    await page.mouse.move(from.x + from.width / 2 + 3, from.y + from.height / 2);
    await expect(page.getByTestId("bw-overview-moving")).toHaveCount(0);
    await page.mouse.move(to.x + to.width * 0.25, to.y + to.height / 2, { steps: 12 });
    await expect(card(page, "s3")).toHaveAttribute("data-drop", "before");
    await expect(page.getByTestId("bw-overview-live")).toHaveText("Step 10, moving: now step 3 of 12, before “Step 3 title”.");
    await page.mouse.up();
    await expect.poll(() => order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s10", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s11", "s12"]);
    await expect(card(page, "s10")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("bw-overview-live")).toHaveText("Moved to step 3 of 12.");
    const end = await watch();
    expect(end).toEqual({ ...start, stop: "overview" });

    // Escape during a drag leaves it where it was; so does dropping it where it started.
    const a = (await card(page, "s5").boundingBox())!;
    const b = (await card(page, "s1").boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.25, b.y + b.height / 2, { steps: 8 });
    await expect(card(page, "s1")).toHaveAttribute("data-drop", "before");
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(page.locator("[data-drop]")).toHaveCount(0);
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 40, a.y + a.height / 2, { steps: 4 });
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2, { steps: 4 });
    await page.mouse.up();
    expect(await order(page, id, "flow.long-12")).toEqual(["s1", "s2", "s10", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s11", "s12"]);
    // Neither drag selected the card it was released on, nor opened one.
    await expect(card(page, "s10")).toHaveAttribute("aria-selected", "true");
    expect(await watch()).toEqual({ ...start, stop: "overview" });
  });

  test.describe("on touch", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test("22: Overview offers Move to… instead of a drag", async ({ page }) => {
      const id = await longProject(page, "Overview touch", [12], { width: 390, height: 844 });
      await goTo(page, "overview");
      await card(page, "s9").tap();
      const move = page.getByTestId("bw-overview-move");
      await expect(move).toHaveAccessibleName("Move step 9 to…");
      await move.tap();
      const field = page.getByRole("textbox", { name: "Move to step" });
      await expect(field).toBeFocused();
      await field.fill("13");
      await page.getByTestId("bw-overview-position-move").tap();
      await expect(page.getByTestId("bw-overview-position-error")).toHaveText("Enter a step from 1 to 12.");
      await field.fill("2");
      await page.getByTestId("bw-overview-position-move").tap();
      await expect.poll(() => order(page, id, "flow.long-12")).toEqual(["s1", "s9", ...ids(12).slice(1, 8), "s10", "s11", "s12"]);
      await expect(page.getByTestId("bw-overview-live")).toHaveText("Moved to step 2 of 12.");
      await expect(card(page, "s9")).toHaveAttribute("aria-selected", "true");
      await expect(card(page, "s9")).toBeInViewport();
      // A touch drag across the cards scrolls; it never starts a move.
      await expect(page.getByTestId("bw-overview-moving")).toHaveCount(0);
      expect(await noSidewaysScroll(page)).toBe(true);
    });
  });

  test("23: the strip says how many steps lie beyond each end, visual only, and keeps the selected card whole", async ({ page }) => {
    await longProject(page, "Continuation", [20]);
    const counts = () =>
      page.evaluate(() => {
        const s = document.querySelector<HTMLElement>('[data-testid="bw-strip"]')!;
        const box = s.getBoundingClientRect();
        const cards = [...s.querySelectorAll<HTMLElement>('[role="option"]')].map((c) => c.getBoundingClientRect());
        const read = (id: string) => {
          const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
          return el && el.getClientRects().length > 0 ? { text: el.textContent, hidden: el.getAttribute("aria-hidden"), rect: el.getBoundingClientRect().toJSON() as DOMRect } : null;
        };
        const selected = s.querySelector<HTMLElement>('[aria-selected="true"]')!.getBoundingClientRect();
        return {
          earlier: cards.filter((c) => c.left < box.left - 0.5).length,
          later: cards.filter((c) => c.right > box.right + 0.5).length,
          whole: cards.filter((c) => c.left >= box.left - 0.5 && c.right <= box.right + 0.5).length,
          shownEarlier: read("bw-strip-earlier"),
          shownLater: read("bw-strip-later"),
          selected: selected.toJSON() as DOMRect,
          insideListbox: s.querySelectorAll('[data-testid^="bw-strip-earlier"], [data-testid^="bw-strip-later"]').length,
        };
      });
    const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    for (const width of [1440, 820, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const at of [0, 9, 19]) {
        await selectOnStrip(page, at);
        await expect.poll(async () => (await stripPlacement(page))?.cardWhole, `${width} px, step ${at + 1}`).toBe(true);
        await expect
          .poll(async () => {
            const c = await counts();
            return [c.shownEarlier?.text ?? null, c.shownLater?.text ?? null];
          })
          .toEqual(await counts().then((c) => [c.earlier ? `${c.earlier} earlier` : null, c.later ? `${c.later} later` : null]));
        const c = await counts();
        expect(c.earlier + c.later + c.whole, `${width} px, step ${at + 1}`).toBe(20);
        if (at === 0) expect(c.shownEarlier).toBeNull();
        if (at === 19) expect(c.shownLater).toBeNull();
        for (const shown of [c.shownEarlier, c.shownLater]) {
          if (!shown) continue;
          expect(shown.hidden).toBe("true");
          expect(overlaps(shown.rect, c.selected), `${width} px, step ${at + 1}: ${shown.text} covers the selected card`).toBe(false);
        }
        expect(c.insideListbox).toBe(0);
      }
    }
    // Scrolling the strip by hand updates the counts.
    await page.setViewportSize({ width: 1440, height: 900 });
    await selectOnStrip(page, 0);
    await strip(page).evaluate((s) => (s.scrollLeft = s.scrollWidth));
    await expect(page.getByTestId("bw-strip-later")).toBeHidden();
    await expect(page.getByTestId("bw-strip-earlier")).toBeVisible();
  });

  test("O5: the selected step comes back after a reload, by its id, on this device only", async ({ page }) => {
    const id = await longProject(page, "Remembered", [9, 3]);
    await selectOnStrip(page, 6);
    const field = (await inspector(page)).getByRole("textbox", { name: "Move to step" });
    await field.fill("2");
    await field.press("Enter");
    await expect.poll(() => order(page, id, "flow.long-9")).toEqual(["s1", "s7", "s2", "s3", "s4", "s5", "s6", "s8", "s9"]);
    const key = `composer.experimental.workspace.project.${id}.journeyPlace`;
    await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null")?.data, key)).toEqual({ place: { journey: "flow.long-9", step: "s7", at: 1 } });
    // Ids and a position only: no title, sentence, screen or name of anything.
    const raw = await page.evaluate((k) => localStorage.getItem(k), key);
    expect(raw).not.toMatch(/title|What step|Screen \d|journey\b.*name/);

    await page.reload();
    await expect(page.getByTestId("bw-journey")).toBeVisible();
    await expect(line(page)).toContainText("Step 7 title");
    await expect(line(page)).toContainText("2 of 9");
    await expect(card(page, "s7")).toHaveAttribute("aria-selected", "true");

    // Moved since, elsewhere on this device: the step is found by its id, not its number.
    await page.evaluate((pid) => {
      const k = `composer.project.flows.${pid}`;
      const flows = JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; steps: Array<{ id: string }> }>;
      const nine = flows.find((f) => f.id === "flow.long-9")!;
      const [s7] = nine.steps.splice(1, 1);
      nine.steps.push(s7!);
      localStorage.setItem(k, JSON.stringify(flows));
    }, id);
    await page.reload();
    await expect(line(page)).toContainText("Step 7 title");
    await expect(line(page)).toContainText("9 of 9");

    // A removed step: the step that took its place.
    await page.getByTestId("bw-step-earlier").click();
    await expect(line(page)).toContainText("8 of 9");
    await page.evaluate((pid) => {
      const k = `composer.project.flows.${pid}`;
      const flows = JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; steps: Array<{ id: string }> }>;
      const nine = flows.find((f) => f.id === "flow.long-9")!;
      nine.steps = nine.steps.filter((s) => s.id !== "s7");
      localStorage.setItem(k, JSON.stringify(flows));
    }, id);
    await page.reload();
    await expect(line(page)).toContainText("8 of 8");
    await expect(line(page)).toContainText("Step 9 title");

    // Another journey in the same project, and back: V5's in-session rule is unchanged (another journey opens at its first step).
    await openJourney(page, "flow.long-3");
    await expect(line(page)).toContainText("1 of 3");
    await page.reload();
    await expect(line(page)).toContainText("1 of 3");
    await expect(line(page)).toContainText("Step 1 title");

    // Leaving the journeys for Build's start forgets the place.
    if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-screen-ex.long-3-s01").click();
    await page.reload();
    await expect(page.getByTestId("bw-journey")).toHaveCount(0);

    // A removed journey, or a malformed record: Build's start, without an error.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ schema: "composer.experimental.workspace/journeyPlace", version: 1, data: { place: { journey: "flow.gone", step: "s1", at: 0 } } })), key);
    await page.reload();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("bw-journey")).toHaveCount(0);
    await page.evaluate((k) => localStorage.setItem(k, "{broken"), key);
    await page.reload();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("bw-journey")).toHaveCount(0);
    expect(errors).toEqual([]);

    // Another project on this device never sees it.
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ schema: "composer.experimental.workspace/journeyPlace", version: 1, data: { place: { journey: "flow.long-9", step: "s9", at: 7 } } })), key);
    const other = await newProject(page, "Another");
    expect(other).not.toBe(id);
    await expect(page.getByTestId("bw-journey")).toHaveCount(0);
  });

  for (const scheme of ["dark", "light"] as const) {
    test(`axe passes while moving, in Overview and in the Inspector, in ${scheme}; nothing scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await start(page);
      if (scheme === "light") {
        await page.getByTestId("nav-settings").click();
        await page.getByTestId("theme-neutral-light").click();
        await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
      }
      const id = await newProject(page, `Axe ${scheme}`);
      const { screens, flow } = longJourney(12, "shadcn", "flow.long-12");
      await seed(page, id, { screens, flows: [flow] });
      await openJourney(page, "flow.long-12");
      // The stage is the only scroll region the keyboard cannot reach when a screen has nothing to tab to (V5's,
      // carried to the V6 close with its exclusion, as in B1's spec). Everything else is checked with every rule.
      const scan = async (what: string) =>
        expect(
          (await new AxeBuilder({ page }).withTags(TAGS).disableRules(["scrollable-region-focusable"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`),
          what,
        ).toEqual([]);
      await selectOnStrip(page, 5);
      await inspector(page);
      await scan("storyboard with the Position section");
      const field = page.getByRole("textbox", { name: "Move to step" });
      await field.fill("40");
      await field.press("Enter");
      await scan("the Position section refusing a number");
      await goTo(page, "overview");
      await page.getByTestId("bw-overview-move").click();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await scan("Overview while moving");
      await page.keyboard.press("Escape");
      for (const width of [1440, 1024, 820, 390]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await noSidewaysScroll(page), `${width} px`).toBe(true);
      }
    });
  }
});
