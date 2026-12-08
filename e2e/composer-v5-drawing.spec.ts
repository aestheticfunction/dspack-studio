/**
 * V5-5: Build draws with the workspace's registry, and its pictures are real (docs/repositioning/d1-publication/v5/
 * V5.0.md, section 12, criteria 10 and 11). Experimental build only; agent-free (e2e/v5.ts).
 *
 * - 10 Starting points, results, the artboard, the list and the screen picker draw shadcn/ui's switch, checkbox and
 *      long text as Compositions does (C5's native controls), never as wireframes.
 * - 11 Every thumbnail is live, inert and hidden from assistive technology: nothing inside takes focus and nothing
 *      inside speaks. Only thumbnails near the visible part of the list are mounted; the rest keep their frame.
 *
 * - 11 The budget for long journeys, on the strip and Overview that V5-2 adds: a twelve-step Astryx journey and a
 *      twenty-step stress case. See BUDGET below for what is measured and held.
 *
 * - 13 The first visit is not regressed (section 11): a new project opens on its starting points and a new result is
 *      selected, in view and focused (V4.1, K3 and K5); the guided first build keeps its card whole and on screen above
 *      the result and moves focus to its next step (A2); an empty Build press says why, beside the button and to
 *      assistive technology, and the button keeps focus (A3).
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, longJourney, newProject, quietInside, screen, seed, start, timeOverview, timeStripSelection } from "./v5";

/** The control is drawn by shadcn/ui's own renderer (C5), not as a wireframe. */
async function nativeSwitch(where: Locator) {
  await expect(where.getByRole("switch", { includeHidden: true }).first()).toBeAttached({ timeout: 20_000 });
  await expect(where.locator('[data-wireframe="Switch"]')).toHaveCount(0);
  await expect(where.locator('[data-wireframe="Checkbox"]')).toHaveCount(0);
}

const list = (page: Page) => page.getByTestId("bw-list");

test.describe("V5-5: one registry for Build", () => {
  test("10: a starting point's picture draws the design system's own switch, as Compositions does", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Starters");
    const thumb = page.getByTestId("starter-thumb-ex.notification-preferences");
    await expect(thumb.locator("[data-project-canvas]")).toBeAttached({ timeout: 20_000 });
    await nativeSwitch(thumb);
  });

  test("10: a result is drawn by the same registry: native switch, no wireframe", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Results");
    await page.getByTestId("starter-ex.notification-preferences").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    const canvas = page.getByTestId("build-canvas-1");
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await nativeSwitch(canvas);
  });

  test("10: the artboard, the list's pictures and the screen picker draw with it too", async ({ page }) => {
    await fixtureProject(page, "Everywhere");
    // The list's picture of a kept screen.
    await nativeSwitch(page.getByTestId("bw-screen-ex.kept-notify"));
    // The artboard.
    await page.getByTestId("bw-screen-ex.kept-notify").click();
    const board = page.getByTestId("bw-artboard");
    await expect(board.getByRole("switch").first()).toBeVisible();
    await nativeSwitch(board);
    // The screen picker, from a waiting step.
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(page.getByTestId("bw-step-line")).toContainText("Step 1");
    await page.getByTestId("bw-choose-screen").click();
    const picker = page.getByTestId("bw-picker");
    await expect(picker).toBeVisible();
    await nativeSwitch(picker.getByTestId("bw-pick-ex.kept-notify"));
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
  });
});

test.describe("V5-5: thumbnails are pictures", () => {
  test("11: every thumbnail is inert and hidden; nothing inside takes focus or speaks; Tab never enters one", async ({ page }) => {
    await fixtureProject(page, "Quiet");
    await page.getByTestId("bw-examples").locator("summary").click();
    await expect(list(page).locator('.bw-thumb[data-mounted="true"]').first()).toBeAttached({ timeout: 20_000 });
    // shadcn/ui's delete confirmation draws an Alert, which is a live region where it is used: in a thumbnail it is
    // drawn, and stays quiet. Wait for it, so the check below never runs before the examples are drawn.
    const alerting = list(page).getByTestId("bw-example-ex.delete-project-confirmation").locator('.bw-thumb[data-mounted="true"]');
    await expect(alerting).toContainText("Deleting Northwind Checkout is permanent", { timeout: 20_000 });
    const quiet = await quietInside(page, ".bw-thumb");
    expect(quiet.roots).toBeGreaterThan(4);
    expect(quiet).toMatchObject({ focusable: 0, live: 0, notInert: 0, notHidden: 0 });
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest(".bw-thumb"))).toBe(false);
    }
  });

  test("11: only thumbnails near the visible part of the list are mounted; scrolling mounts the rest", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Many screens");
    const sources = ["ex.invite-teammates-dialog", "ex.notification-preferences", "ex.expense-report-form"];
    const screens = Array.from({ length: 36 }, (_, i) => screen(sources[i % 3]!, `ex.many-${String(i + 1).padStart(2, "0")}`, `Screen ${i + 1}`));
    await seed(page, id, { screens });
    // The kept screens only: the design system's examples are behind their disclosure.
    const thumbs = list(page).locator('[data-testid^="bw-screen-ex.many-"] .bw-thumb');
    await expect(thumbs).toHaveCount(36);
    await expect(list(page).getByTestId("bw-screen-ex.many-01").locator('.bw-thumb[data-mounted="true"]')).toBeAttached({ timeout: 20_000 });
    const mounted = await list(page).locator('[data-testid^="bw-screen-ex.many-"] .bw-thumb[data-mounted="true"]').count();
    expect(mounted).toBeGreaterThan(0);
    expect(mounted).toBeLessThan(36);
    // The last one keeps its frame and is not drawn until it is near.
    const last = list(page).getByTestId("bw-screen-ex.many-36");
    await expect(last.locator(".bw-thumb")).toHaveAttribute("data-mounted", "false");
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator(".bw-thumb")).toHaveAttribute("data-mounted", "true");
  });
});

/* ------------------------------------------- the budget (criterion 11) ------------------------------------------- */

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Time is measured on a journey and on a three-step one in the same run, and held as their ratio: a drawing takes two
 * to four frames here, so milliseconds depend on the machine and the frame, while the ratio says what length costs.
 * - Strip: the mean time of a selection, walking the whole strip with its arrow keys and back, each step drawn
 *   (artboard and every thumbnail in sight) before the next key.
 * - Overview: the mean time from pressing 1 to every card in sight being drawn, ten times.
 * Counts are held as they are: thumbnails mounted, and elements on the stage.
 */
async function measureJourney(page: Page, n: number) {
  await page.getByTestId(`bw-journey-flow.long-${n}`).click();
  await expect(page.getByTestId("bw-strip")).toBeVisible();
  await timeStripSelection(page, "Home");
  const walk: number[] = [];
  const rounds = n === 3 ? 5 : 1;
  for (let r = 0; r < rounds; r++) {
    for (const key of ["ArrowRight", "ArrowLeft"] as const) for (let i = 1; i < n; i++) walk.push((await timeStripSelection(page, key)).ms);
  }
  const end = await timeStripSelection(page, "End");
  const overview: number[] = [];
  let shown = await timeOverview(page);
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("2");
    await expect(page.getByTestId("bw-strip")).toBeVisible();
    shown = await timeOverview(page);
    overview.push(shown.ms);
  }
  await page.keyboard.press("2");
  return { strip: { ms: mean(walk), mounted: end.mounted, stageElements: end.stageElements }, overview: { ms: mean(overview), mounted: shown.mounted, stageElements: shown.stageElements } };
}

/**
 * The budget: the highest of three calibration runs at the V5-2 head (1440 x 900, Chromium, the list and the Inspector
 * open), recorded in docs/repositioning/d1-publication/v5/evidence/v5-budget.json. A later change fails the test when
 * it goes more than 25% over any of these.
 */
const BUDGET = {
  12: { strip: { ratio: 1.16, mounted: 6, stageElements: 1056 }, overview: { ratio: 1.58, mounted: 12, stageElements: 1358 } },
  20: { strip: { ratio: 1.11, mounted: 6, stageElements: 1123 }, overview: { ratio: 1.96, mounted: 20, stageElements: 1895 } },
} as const;
const OVER = 1.25;

test.describe("V5-5: the budget for long journeys", () => {
  test("11: on the strip and Overview, a twelve-step Astryx journey and a twenty-step one stay within the budget", async ({ page }, info) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Budget", "astryx");
    const journeys = [3, 12, 20].map((n) => longJourney(n, "astryx"));
    await seed(page, id, { screens: journeys.flatMap((j) => j.screens), flows: journeys.map((j) => j.flow) });

    const base = await measureJourney(page, 3);
    const record: Record<string, unknown> = { viewport: "1440 x 900, list and Inspector open", baseline3: base };
    const held: Array<[string, number, number]> = [];
    for (const n of [12, 20] as const) {
      const m = await measureJourney(page, n);
      const got = { strip: { ...m.strip, ratio: m.strip.ms / base.strip.ms }, overview: { ...m.overview, ratio: m.overview.ms / base.overview.ms } };
      record[n] = got;
      for (const where of ["strip", "overview"] as const)
        for (const what of ["ratio", "mounted", "stageElements"] as const) held.push([`${n} steps, ${where}, ${what}`, got[where][what], BUDGET[n][where][what] * OVER]);
    }
    console.log(`V5 budget: ${JSON.stringify(record)}`);
    await info.attach("v5-budget.json", { body: JSON.stringify(record, null, 2), contentType: "application/json" });
    for (const [what, value, limit] of held) expect(value, `${what}: ${value.toFixed(2)} against at most ${limit.toFixed(2)}`).toBeLessThanOrEqual(limit);
  });
});

/** Where the guided build's card and its result are against the window. */
const tourPlacement = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="build-tour"]')!.getBoundingClientRect();
    const turn = document.querySelector('[data-testid="build-turn-1"]')!.getBoundingClientRect();
    return { top: Math.round(card.top), bottom: Math.round(card.bottom), turnTop: Math.round(turn.top), height: innerHeight };
  });

test.describe("V5: the first visit is not regressed (criterion 13)", () => {
  test("13: a new project opens on its starting points; a new result is selected in the list, in view and focused", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "First visit");
    await expect(page.getByTestId("build-starters")).toBeVisible();
    await page.getByTestId("build-starters").locator("[data-starter] .bs-card__go").first().click();
    await expect(page.getByTestId("build-turn-1")).toBeFocused({ timeout: 30_000 });
    await expect(page.getByTestId("build-turn-1")).toBeInViewport();
    await expect(page.getByTestId("bw-unkept-1")).toHaveAttribute("aria-current", "true");
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`13 (A2): at ${size.width} px the guided build's card stays in view above its result, and Next moves focus to its next step`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `Guided ${size.width}`);
      await page.getByTestId("build-tour-start").click();
      await page.getByTestId("build-run").click();
      const tour = page.getByTestId("build-tour");
      await expect(tour).toHaveAttribute("data-step", "2", { timeout: 30_000 });
      await expect(tour).toContainText("Look at the result", { timeout: 30_000 });
      // The result still takes focus (K5); the card that describes it is whole and on screen, right above it.
      await expect(page.getByTestId("build-turn-1")).toBeFocused();
      const at2 = await tourPlacement(page);
      expect(at2.top, JSON.stringify(at2)).toBeGreaterThanOrEqual(0);
      expect(at2.bottom, JSON.stringify(at2)).toBeLessThanOrEqual(at2.height);
      expect(at2.turnTop, JSON.stringify(at2)).toBeGreaterThanOrEqual(at2.bottom);
      expect(at2.turnTop, JSON.stringify(at2)).toBeLessThan(at2.height);

      // Next: the card moves on, stays in view, and focus goes to its next step, not to the page.
      await tour.getByTestId("build-tour-next").click();
      await expect(tour).toHaveAttribute("data-step", "3");
      await expect(page.locator(":focus")).toHaveText("Where your work goes next");
      await expect(tour).toBeInViewport({ ratio: 1 });

      // Done: the card goes, and focus goes to the request, not to the page.
      await page.getByTestId("build-tour-done").click();
      await expect(tour).toHaveCount(0);
      await expect(page.getByTestId("build-prompt")).toBeFocused();
    });
  }

  test("13 (A3): an empty Build press says why, next to the button and to assistive technology; the button keeps focus", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Empty press");
    const run = page.getByTestId("build-run");
    const note = page.getByTestId("build-empty-note");
    await expect(run).toHaveAttribute("aria-disabled", "true");
    await expect(note).toHaveText("");

    await run.focus();
    await page.keyboard.press("Enter");
    // No model here, so the examples come first: the sentence points the way they are.
    await expect(note).toHaveText("Say what the screen is for first, or start from an example above.");
    await expect(note).toHaveAttribute("role", "status");
    await expect(run).toHaveAccessibleDescription("Say what the screen is for first, or start from an example above.");
    await expect(run).toBeFocused();
    await expect(run).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByTestId("build-turn-1")).toHaveCount(0);
    const [button, said] = [(await run.boundingBox())!, (await note.boundingBox())!];
    expect(Math.abs(said.y - (button.y + button.height)), "directly under the button").toBeLessThan(24);
    expect(said.x + said.width, "ending where the button ends").toBeGreaterThan(button.x);

    // Typing takes the sentence away; a pointer press says it again.
    await page.getByTestId("build-prompt").fill("a list of invoices");
    await expect(note).toHaveText("");
    await page.getByTestId("build-prompt").fill("");
    await run.click({ force: true });
    await expect(note).toHaveText("Say what the screen is for first, or start from an example above.");

    // Once there are results, the examples are behind Starting points, and the sentence says so.
    await page.getByTestId("build-starters").locator("[data-starter] .bs-card__go").first().click();
    await expect(page.getByTestId("build-turn-1")).toBeFocused({ timeout: 30_000 });
    await run.focus();
    await page.keyboard.press("Enter");
    await expect(note).toHaveText("Say what the screen is for first, or start from an example in Starting points.");
    await expect(run).toBeFocused();
  });
});
