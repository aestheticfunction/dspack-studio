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
 *      twenty-step stress case. The counts are the hard gate; time compares twenty steps with twelve, slowed (see
 *      COUNTS below).
 *
 * - 13 The first visit is not regressed (section 11): a new project opens on its starting points and a new result is
 *      selected, in view and focused (V4.1, K3 and K5); the guided first build keeps its card whole and on screen above
 *      the result and moves focus to its next step (A2); an empty Build press says why, beside the button and to
 *      assistive technology, and the button keeps focus (A3).
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, longJourney, newProject, openNew, quietInside, screen, seed, start, stubModel, timeOverview, timeStripSelection } from "./v5";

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
    // V6b: a starting point opens its example (drawn by the same registry: the artboard test below); a result is a
    // draft made in New… with a model, stubbed here so nothing is called.
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.notification-preferences", "preference-settings");
    await newProject(page, "Results");
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("notification preferences, by channel");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check", { timeout: 30_000 });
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

/**
 * Criterion 11, by the method the V5 review recommends (its section 4.8) and condition V4 requires. The calibration,
 * its distribution and the regressions it was shown to catch are in docs/repositioning/d1-publication/v5/evidence/
 * v5-budget.json.
 *
 * - **The counts are the hard gate.** They are exact, and they are what grows with length: the thumbnails mounted and
 *   the elements on the stage, on the strip and in Overview, at twelve and twenty steps, read once the page is still.
 *   Thumbnails mounted must equal the recorded number. Stage elements may grow by a quarter, as before, so that a
 *   change to what a screen draws does not fail a budget about length.
 * - **Time compares long with long, above the frame floor.** Twenty steps against twelve, with the processor slowed
 *   four times through the DevTools protocol, as the median of thirty samples taken in alternation, after two rounds
 *   discarded. A three-step Overview takes one or two frames, so a ratio to it counted frames and moved with the
 *   machine; slowed, a twelve-step Overview takes ten frames or more, and the ratio says what eight more steps cost.
 *   Overview draws every card, so linear growth is 20 / 12 = 1.67; the strip draws the same six thumbnails at any
 *   length, so a selection there should cost the same, a ratio of 1. A limit above each, with room for the noise the
 *   calibration found, fails when a change makes length cost more than it should.
 */
/**
 * The stage-element baselines were re-recorded at the V6 close (its item D1, as the owner decided): V5's (1,056, 1,357,
 * 1,123 and 1,894) had left about twice the room V6's stage needs. These are the close's own counts, the same on its
 * build locally and on V6e's merge in CI (docs/repositioning/d1-publication/v6/evidence/v6-close-d1-budget.txt). The
 * quarter's tolerance, the exact mounted counts, the timing limits and the method are unchanged.
 */
const COUNTS = {
  12: { strip: { mounted: 6, stageElements: 531 }, overview: { mounted: 12, stageElements: 831 } },
  20: { strip: { mounted: 6, stageElements: 598 }, overview: { mounted: 20, stageElements: 1368 } },
} as const;
const ELEMENTS_OVER = 1.25;
const THROTTLE = 4;
const SAMPLES = 30;
const DISCARDED = 2;
const LIMIT = { strip: 1.35, overview: 2.1 } as const;
/** Slowed, the shorter journey's Overview must take more than three frames, or the comparison is back on the floor. */
const ABOVE_FLOOR_MS = 50;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** The counts on the stage, once two reads a quarter of a second apart agree. */
async function stillCounts(page: Page, where: "strip" | "overview") {
  const read = () =>
    page.evaluate((where) => {
      const root = where === "strip" ? document.querySelector('[data-testid="bw-strip"]') : document.querySelector('[data-testid="bw-overview"]');
      return {
        mounted: root?.querySelectorAll('.bw-thumb[data-mounted="true"]').length ?? -1,
        stageElements: document.querySelector('[data-testid="bw-stage"]')?.querySelectorAll("*").length ?? -1,
      };
    }, where);
  let last = await read();
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(250);
    const now = await read();
    if (now.mounted === last.mounted && now.stageElements === last.stageElements) return now;
    last = now;
  }
  throw new Error(`the ${where} did not settle: ${JSON.stringify(last)}`);
}

async function openJourney(page: Page, n: number) {
  await page.getByTestId(`bw-journey-flow.long-${n}`).click();
  await expect(page.getByTestId("bw-strip")).toBeVisible();
}

/** The counts at full speed: the strip at its last step, then Overview, each drawn and still. */
async function countJourney(page: Page, n: 12 | 20) {
  await openJourney(page, n);
  await timeStripSelection(page, "End");
  const strip = await stillCounts(page, "strip");
  await timeOverview(page);
  const overview = await stillCounts(page, "overview");
  await page.keyboard.press("2");
  await expect(page.getByTestId("bw-strip")).toBeVisible();
  return { strip, overview };
}

/** One sample of each: a selection on the strip (the first step to the second, the same work at any length), then Overview. */
async function sampleJourney(page: Page, n: 12 | 20) {
  await openJourney(page, n);
  await timeStripSelection(page, "Home");
  const strip = (await timeStripSelection(page, "ArrowRight")).ms;
  const overview = (await timeOverview(page)).ms;
  await page.keyboard.press("2");
  await expect(page.getByTestId("bw-strip")).toBeVisible();
  return { strip, overview };
}

test.describe("V5-5: the budget for long journeys", () => {
  test("11: on the strip and Overview, a twelve-step Astryx journey and a twenty-step one stay within the budget", async ({ page }, info) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Budget", "astryx");
    const journeys = [12, 20].map((n) => longJourney(n, "astryx"));
    await seed(page, id, { screens: journeys.flatMap((j) => j.screens), flows: journeys.map((j) => j.flow) });

    // The counts, at full speed.
    const counts = { 12: await countJourney(page, 12), 20: await countJourney(page, 20) };

    // The time, slowed and alternated: 12 then 20, then 20 then 12, so neither length always goes first.
    const cdp = await page.context().newCDPSession(page);
    const samples = { 12: { strip: [] as number[], overview: [] as number[] }, 20: { strip: [] as number[], overview: [] as number[] } };
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    try {
      for (let i = -DISCARDED; i < SAMPLES; i++) {
        for (const n of Math.abs(i) % 2 === 0 ? ([12, 20] as const) : ([20, 12] as const)) {
          const s = await sampleJourney(page, n);
          if (i >= 0) {
            samples[n].strip.push(s.strip);
            samples[n].overview.push(s.overview);
          }
        }
      }
    } finally {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    }
    const medians = { 12: { strip: median(samples[12].strip), overview: median(samples[12].overview) }, 20: { strip: median(samples[20].strip), overview: median(samples[20].overview) } };
    const ratio = { strip: medians[20].strip / medians[12].strip, overview: medians[20].overview / medians[12].overview };

    const record = { viewport: "1440 x 900, list and Inspector open", throttle: THROTTLE, samples: SAMPLES, counts, medians, ratio, limit: LIMIT, ms: samples };
    console.log(`V5 budget: ${JSON.stringify({ counts, medians, ratio })}`);
    await info.attach("v5-budget.json", { body: JSON.stringify(record, null, 2), contentType: "application/json" });

    // The hard gate: the counts.
    for (const n of [12, 20] as const)
      for (const where of ["strip", "overview"] as const) {
        expect(counts[n][where].mounted, `${n} steps, ${where}: thumbnails mounted`).toBe(COUNTS[n][where].mounted);
        expect(counts[n][where].stageElements, `${n} steps, ${where}: stage elements`).toBeLessThanOrEqual(Math.floor(COUNTS[n][where].stageElements * ELEMENTS_OVER));
      }
    // The conditions held: slowed, the shorter Overview is above the frame floor.
    expect(medians[12].overview, "slowed, a twelve-step Overview takes more than three frames").toBeGreaterThan(ABOVE_FLOOR_MS);
    // The time: what eight more steps cost.
    for (const where of ["strip", "overview"] as const)
      expect(ratio[where], `${where}: twenty steps against twelve, ${ratio[where].toFixed(2)} against at most ${LIMIT[where]}`).toBeLessThanOrEqual(LIMIT[where]);
  });
});


/** Where the guided build's card and the artboard it describes are against the window. */
const tourPlacement = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="build-tour"]')!.getBoundingClientRect();
    const board = document.querySelector('[data-testid="bw-stage"] [data-testid="bw-artboard"]')!.getBoundingClientRect();
    return { top: Math.round(card.top), bottom: Math.round(card.bottom), boardTop: Math.round(board.top), height: innerHeight };
  });

const focusedTestId = (page: Page) => page.evaluate(() => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid") ?? null);

test.describe("V5: the first visit is not regressed (criterion 13)", () => {
  test("13: a new project opens on its examples; a new draft is selected in the list, in view and focused", async ({ page }) => {
    // V6b: Home's examples are the first visit's starting points, and a result is a draft made in New… with a model
    // (stubbed: nothing is called). With no model a request opens an example instead (composer-v6b.spec.ts, criterion 5).
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.expense-report-form", "structured-input");
    await newProject(page, "First visit");
    await expect(page.getByTestId("build-starters")).toBeVisible();
    await openNew(page, "screen");
    await page.getByTestId("build-prompt").fill("a form to submit an expense report for approval");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-turn-1")).toBeFocused({ timeout: 30_000 });
    await expect(page.getByTestId("build-turn-1")).toBeInViewport();
    await expect(page.getByTestId("bw-unkept-1")).toHaveAttribute("aria-current", "true");
  });

  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`13 (A2): at ${size.width} px the guided build's card stays in view above the example it opened, and Next moves focus to its next step`, async ({ page }) => {
      // V6b: with no model the guided build opens the closest example, which takes focus at its title (K5); the card
      // describes it from the top of the stage.
      test.setTimeout(90_000);
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `Guided ${size.width}`);
      await page.getByTestId("build-tour-start").click();
      await page.getByTestId("build-run").click();
      const tour = page.getByTestId("build-tour");
      await expect(tour).toHaveAttribute("data-step", "2", { timeout: 30_000 });
      await expect(tour).toContainText("Look at the example", { timeout: 30_000 });
      await expect(page.getByTestId("bw-title")).toBeFocused();
      // The card that describes the example is whole and on screen, right above its artboard.
      await expect(page.getByTestId("bw-stage").getByTestId("bw-artboard")).toBeVisible();
      const at2 = await tourPlacement(page);
      expect(at2.top, JSON.stringify(at2)).toBeGreaterThanOrEqual(0);
      expect(at2.bottom, JSON.stringify(at2)).toBeLessThanOrEqual(at2.height);
      expect(at2.boardTop, JSON.stringify(at2)).toBeGreaterThanOrEqual(at2.bottom);
      expect(at2.boardTop, JSON.stringify(at2)).toBeLessThan(at2.height);

      // Next: the card moves on, stays in view, and focus goes to its next step, not to the page.
      await tour.getByTestId("build-tour-next").click();
      await expect(tour).toHaveAttribute("data-step", "3");
      await expect(page.locator(":focus")).toHaveText("Where your work goes next");
      await expect(tour).toBeInViewport({ ratio: 1 });

      // Done: the card goes, and focus goes to New… (where a request is typed), or on a phone to the list's toggle
      // that shows it; not to the page.
      await page.getByTestId("build-tour-done").click();
      await expect(tour).toHaveCount(0);
      await expect.poll(() => focusedTestId(page)).toBe(size.width === 1440 ? "bw-new" : "bw-toggle-list");
    });
  }

  test("13 (A3): an empty press in New… says why, next to the button and to assistive technology; the button keeps focus", async ({ page }) => {
    // V6b: the request box is in New…, with the examples below it; the sentence points there. (The V5 version's last
    // part, the sentence changing once the examples moved behind Starting points, has no counterpart: New… always lists
    // them below.)
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Empty press");
    await openNew(page, "screen");
    const run = page.getByTestId("build-run");
    const note = page.getByTestId("build-empty-note");
    const why = "Say what the screen is for first, or start from an example below.";
    await expect(run).toHaveAttribute("aria-disabled", "true");
    await expect(note).toHaveText("");

    await run.focus();
    await page.keyboard.press("Enter");
    await expect(note).toHaveText(why);
    await expect(note).toHaveAttribute("role", "status");
    await expect(run).toHaveAccessibleDescription(why);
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
    await expect(note).toHaveText(why);
  });
});
