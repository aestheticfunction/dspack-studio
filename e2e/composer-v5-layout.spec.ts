/**
 * V5: Build's shell (docs/repositioning/d1-publication/v5/V5.0.md, criteria 7, 8, 12 and 15). Experimental build only;
 * agent-free (e2e/v5.ts).
 *
 * V5-1:
 * - 7 The list, the Inspector and journey navigation are reachable at 1440, 1024, 820 and 390 px.
 * - 8 Build has Compositions' three layouts and panel behaviour: both panels may be open at 1440; one at a time from
 *     900 (the Inspector by default); below 900 a panel is a modal sheet (role="dialog", aria-modal) over a scrim that
 *     keeps Tab inside and gives focus back on Escape. The panel toggles end the toolbar.
 *
 * V5-2, the storyboard:
 * - 12 A journey of 3, 9, 12 and 20 steps is usable at the four widths: the selected card is whole and inside the
 *      strip, the strip's bottom is on screen whatever the artboard's height, and the page never scrolls sideways.
 * - 15 Three focus stops on one stage (Overview, Storyboard, Screen), separate from the mode; the selection is kept
 *      across them; 1, 2 and 3 change the stop, never while typing; Enter in Overview opens the step on the
 *      Storyboard; Escape leaves Screen for the Storyboard; Overview offers Outline, and a journey whose steps are all
 *      waiting opens on it. Nothing needs spatial navigation: Outline reaches every step by keyboard.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { fixtureProject, longJourney, newProject, noSidewaysScroll, seed, start, stripPlacement, type SeedFlow } from "./v5";

const WIDTHS = [
  { width: 1440, height: 900, layout: "wide" },
  { width: 1024, height: 768, layout: "medium" },
  { width: 820, height: 1180, layout: "narrow" },
  { width: 390, height: 844, layout: "narrow" },
] as const;

const frame = (page: Page) => page.getByTestId("build-frame");
const toggle = (page: Page, panel: "list" | "inspector") => page.getByTestId(`bw-toggle-${panel}`);
const panel = (page: Page, which: "list" | "inspector") => page.getByTestId(which === "list" ? "bw-list" : "bw-inspector");

/** Open a panel if it is closed. */
async function open(page: Page, which: "list" | "inspector") {
  if ((await toggle(page, which).getAttribute("aria-expanded")) !== "true") await toggle(page, which).click();
  await expect(panel(page, which)).toBeVisible();
}

test.describe("V5-1: the same three layouts as Compositions", () => {
  for (const size of WIDTHS) {
    test(`7, 8: at ${size.width} px the list, the Inspector and the journey are reachable (${size.layout})`, async ({ page }) => {
      await fixtureProject(page, `Reach ${size.width}`, size);
      await expect(frame(page)).toHaveAttribute("data-layout", size.layout);
      // The panel toggles end the toolbar.
      const toolbar = page.getByTestId("build-toolbar");
      const last = toolbar.locator("button:visible").last();
      await expect(last).toHaveAttribute("data-testid", "bw-toggle-inspector");
      await expect(toolbar.locator("button:visible").nth(-2)).toHaveAttribute("data-testid", "bw-toggle-list");

      await open(page, "list");
      await page.getByTestId("bw-journey-flow.onboard").click();
      // At narrow widths, choosing in the sheet closes it and shows the choice.
      if (size.layout === "narrow") await expect(panel(page, "list")).toBeHidden();
      await expect(page.getByTestId("bw-step-line")).toContainText("Step 1");
      await open(page, "inspector");
      await expect(panel(page, "inspector")).toContainText("in “Bring a new customer on board”");
      expect(await noSidewaysScroll(page)).toBe(true);
    });
  }

  test("8: at 1440 px both panels are open beside the stage", async ({ page }) => {
    await fixtureProject(page, "Wide");
    await page.getByTestId("bw-journey-flow.onboard").click();
    await expect(panel(page, "list")).toBeVisible();
    await expect(panel(page, "inspector")).toBeVisible();
    await expect(panel(page, "list")).not.toHaveAttribute("role", "dialog");
    const [list, stage, inspector] = await Promise.all([panel(page, "list").boundingBox(), page.getByTestId("bw-stage").boundingBox(), panel(page, "inspector").boundingBox()]);
    expect(list!.x + list!.width).toBeLessThanOrEqual(stage!.x + 1);
    expect(stage!.x + stage!.width).toBeLessThanOrEqual(inspector!.x + 1);
    // The frame fills the window below the bars: the page itself does not scroll.
    expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= window.innerHeight + 1)).toBe(true);
  });

  test("8: at 1024 px one panel at a time, the Inspector by default", async ({ page }) => {
    await fixtureProject(page, "Medium", { width: 1024, height: 768 });
    // Nothing is chosen yet, so the stage has the whole width.
    await expect(panel(page, "inspector")).toBeHidden();
    await expect(panel(page, "list")).toBeHidden();
    await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId("bw-journey-flow.onboard").click();
    // Choosing something shows it in the Inspector, which takes the list's place.
    await expect(panel(page, "inspector")).toBeVisible();
    await expect(panel(page, "list")).toBeHidden();
    await expect(toggle(page, "list")).toHaveAttribute("aria-expanded", "false");
    await toggle(page, "list").click();
    await expect(panel(page, "list")).toBeVisible();
    await expect(panel(page, "inspector")).toBeHidden();
    await expect(toggle(page, "inspector")).toHaveAttribute("aria-expanded", "false");
  });

  for (const size of WIDTHS.filter((s) => s.layout === "narrow")) {
    test(`8: at ${size.width} px a panel is a modal sheet that keeps Tab inside and gives focus back on Escape`, async ({ page }) => {
      await fixtureProject(page, `Sheet ${size.width}`, size);
      for (const which of ["list", "inspector"] as const) {
        await toggle(page, which).click();
        const sheet = panel(page, which);
        await expect(sheet).toHaveAttribute("role", "dialog");
        await expect(sheet).toHaveAttribute("aria-modal", "true");
        // V6a (criterion 19): the list is named for what it holds; the place's name is in the bar only.
        await expect(sheet).toHaveAccessibleName(which === "list" ? "Screens and journeys" : /./);
        await expect(page.locator(".bw-scrim")).toBeVisible();
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press("Tab");
          expect(await sheet.evaluate((el) => el.contains(document.activeElement)), `Tab ${i + 1} stays in the ${which} sheet`).toBe(true);
        }
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        await expect(toggle(page, which)).toBeFocused();
      }
      expect(await noSidewaysScroll(page)).toBe(true);
    });
  }
});

/* ----------------------------------------------- V5-2: the storyboard ----------------------------------------------- */

const strip = (page: Page) => page.getByTestId("bw-strip");
const line = (page: Page) => page.getByTestId("bw-step-line");
const stop = (page: Page, which: "overview" | "storyboard" | "screen") => page.getByTestId(`bw-stop-${which}`);
/**
 * The stage is on Storyboard, as its control says: V5's stop is pressed where the toolbar has room for the three stops;
 * B1's View button is named for it where the journey's toolbar is compact (under 900 px, so at 820 and 390 here).
 */
async function onStoryboard(page: Page) {
  const view = page.getByRole("button", { name: /^View:/ });
  if (await view.count()) await expect(view).toHaveAccessibleName("View: Storyboard");
  else await expect(stop(page, "storyboard")).toHaveAttribute("aria-pressed", "true");
}

/** A project with journeys of 3, 9, 12 and 20 steps, on Astryx, whose screens all draw. Returns its id. */
async function longProject(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, "Long journeys", "astryx");
  const journeys = [3, 9, 12, 20].map((n) => longJourney(n, "astryx"));
  await seed(page, id, { screens: journeys.flatMap((j) => j.screens), flows: journeys.map((j) => j.flow) });
  return id;
}

/** Choose a journey in the list (a sheet on a narrow screen closes once a journey is chosen). */
async function pickJourney(page: Page, flowId: string) {
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${flowId}`).click();
}

/** Show a journey with screens: it opens on the Storyboard. */
async function showJourney(page: Page, flowId: string) {
  await pickJourney(page, flowId);
  await expect(strip(page)).toBeVisible();
}

test.describe("V5-2: a long journey is usable at every width", () => {
  for (const size of WIDTHS) {
    test(`12: at ${size.width} px, for 3, 9, 12 and 20 steps the selected card is whole in the strip, the strip stays on screen, nothing scrolls sideways`, async ({ page }) => {
      test.setTimeout(150_000);
      await longProject(page, size);
      for (const n of [3, 9, 12, 20]) {
        await showJourney(page, `flow.long-${n}`);
        await onStoryboard(page);
        // The step 60% of the way along, reached with the strip's own keys.
        const target = Math.round((n - 1) * 0.6);
        await strip(page).focus();
        await page.keyboard.press("Home");
        for (let i = 0; i < target; i++) await page.keyboard.press("ArrowRight");
        await expect(line(page)).toContainText(`Step ${target + 1} of ${n}`);
        await expect.poll(async () => (await stripPlacement(page))?.cardWhole, { message: `${n} steps: the selected card is whole` }).toBe(true);
        const placed = (await stripPlacement(page))!;
        expect(placed.cardOnScreen, `${n} steps: ${JSON.stringify(placed)}`).toBe(true);
        expect(placed.stripBottom, `${n} steps: the strip's bottom is on screen`).toBeLessThanOrEqual(placed.height);
        expect(placed.sideways, `${n} steps: no sideways scroll`).toBeLessThanOrEqual(0);
        expect(await noSidewaysScroll(page)).toBe(true);
      }
    });
  }
});

/** Every card's picture against its card: how far it reaches past each edge, in px (0 when it is inside). */
const picturesOutside = (page: Page, cards: string) =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)].map((card) => {
      const c = card.getBoundingClientRect();
      const t = card.querySelector(".bw-thumb")?.getBoundingClientRect();
      if (!t) return 0;
      return Math.max(0, c.left - t.left, t.right - c.right, c.top - t.top, t.bottom - c.bottom);
    });
  }, cards);

test.describe("V5-2: a picture stays in its card", () => {
  test("12: on the strip and in Overview, a shadcn/ui journey of wide screens draws every picture inside its card", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "Wide screens");
    const wide = longJourney(6, "shadcn");
    await seed(page, id, { screens: wide.screens, flows: [wide.flow] });
    await showJourney(page, "flow.long-6");
    const cards = '[data-testid="bw-strip"] .bw-card';
    await expect(page.locator(`${cards} .bw-thumb[data-mounted="true"]`)).toHaveCount(6, { timeout: 20_000 });
    expect(await picturesOutside(page, cards)).toEqual([0, 0, 0, 0, 0, 0]);
    await page.keyboard.press("1");
    const overview = '[data-testid="bw-overview"] .bw-card';
    await expect(page.locator(`${overview} .bw-thumb[data-mounted="true"]`)).toHaveCount(6, { timeout: 20_000 });
    expect(await picturesOutside(page, overview)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

test.describe("V5-2: three focus stops", () => {
  test("15: 1, 2 and 3 change the stop and keep the selection; not while typing; Escape leaves Screen; Enter in Overview opens the Storyboard", async ({ page }) => {
    await longProject(page, { width: 1440, height: 900 });
    await showJourney(page, "flow.long-12");
    await strip(page).focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await expect(line(page)).toContainText("Step 5 of 12");

    // The stops are a group of their own, apart from the mode, each naming its key.
    await expect(page.getByTestId("bw-stops")).toHaveAttribute("role", "group");
    await expect(stop(page, "overview")).toHaveAttribute("title", /1/);
    await expect(stop(page, "storyboard")).toHaveAttribute("title", /2/);
    await expect(stop(page, "screen")).toHaveAttribute("title", /3/);

    // 1: Overview, every step a card, the selected one marked and in view.
    await page.keyboard.press("1");
    await expect(stop(page, "overview")).toHaveAttribute("aria-pressed", "true");
    const overview = page.getByTestId("bw-overview");
    await expect(overview).toBeVisible();
    await expect(overview.getByRole("option")).toHaveCount(12);
    await expect(overview.getByRole("option", { selected: true })).toContainText("Step 5 title");
    await expect(overview.getByRole("option", { selected: true })).toBeInViewport();

    // 3: Screen, the same step at up to 760 px, the strip folded to one line.
    await page.keyboard.press("3");
    await expect(stop(page, "screen")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-fold")).toContainText("Step 5 of 12");
    await expect(strip(page)).toHaveCount(0);
    const board = await page.getByTestId("bw-artboard").boundingBox();
    expect(board!.width).toBeGreaterThan(560);
    expect(board!.width).toBeLessThanOrEqual(762);
    await page.getByTestId("bw-fold-next").click();
    await expect(page.getByTestId("bw-fold")).toContainText("Step 6 of 12");
    await page.getByTestId("bw-fold-previous").click();
    await expect(page.getByTestId("bw-fold")).toContainText("Step 5 of 12");

    // Escape leaves Screen for the Storyboard, on the same step.
    await page.keyboard.press("Escape");
    await expect(stop(page, "storyboard")).toHaveAttribute("aria-pressed", "true");
    await expect(line(page)).toContainText("Step 5 of 12");

    // Typing a 1 in a field changes nothing.
    await page.getByTestId("bw-step-title").focus();
    await page.keyboard.press("1");
    await expect(stop(page, "storyboard")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("bw-step-title").fill("Step 5 title");
    await page.getByTestId("bw-step-title").blur();

    // Enter in Overview opens the chosen step on the Storyboard.
    await stop(page, "overview").click();
    const cards = page.getByTestId("bw-overview");
    await cards.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(cards.getByRole("option", { selected: true })).toContainText("Step 7 title");
    await page.keyboard.press("Enter");
    await expect(stop(page, "storyboard")).toHaveAttribute("aria-pressed", "true");
    await expect(line(page)).toContainText("Step 7 of 12");
  });

  test("15: Overview offers Outline, where every step is a row reached by keyboard; a journey whose steps all wait opens on it", async ({ page }) => {
    await longProject(page, { width: 1440, height: 900 });
    await showJourney(page, "flow.long-9");
    await stop(page, "overview").click();
    await page.getByTestId("bw-overview-outline").click();
    const outline = page.getByTestId("bw-outline");
    await expect(outline).toBeVisible();
    await expect(outline.locator("li")).toHaveCount(9);
    await expect(outline.locator("li").nth(3)).toContainText("4");
    await expect(outline.locator("li").nth(3)).toContainText("Step 4 title");
    await expect(outline.locator("li").nth(3)).toContainText("What step 4 is for.");
    // Every row is a control: Tab reaches it, Enter opens the step on the Storyboard.
    await outline.getByRole("button").nth(3).focus();
    await page.keyboard.press("Enter");
    await expect(stop(page, "storyboard")).toHaveAttribute("aria-pressed", "true");
    await expect(line(page)).toContainText("Step 4 of 9");

    // A journey with no screens yet opens on Outline, each row saying it waits.
    const waiting: SeedFlow = {
      id: "flow.waiting",
      name: "Nothing built yet",
      steps: [
        { id: "w1", title: "Sign in", surfaceId: "", description: "Sign in with email." },
        { id: "w2", title: "Choose a plan", surfaceId: "", description: "Pick monthly or yearly." },
      ],
    };
    const journeys = [3, 9, 12, 20].map((n) => longJourney(n, "astryx"));
    const id = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === "Long journeys").at(-1)!.id);
    await seed(page, id, { flows: [...journeys.map((j) => j.flow), waiting] });
    await pickJourney(page, "flow.waiting");
    await expect(page.getByTestId("bw-outline")).toBeVisible();
    await expect(stop(page, "overview")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("bw-outline").locator("li")).toHaveCount(2);
    await expect(page.getByTestId("bw-outline").locator("li").first()).toContainText("Waiting for its screen");
  });
});
