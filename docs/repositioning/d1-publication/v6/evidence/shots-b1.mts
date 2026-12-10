/**
 * B1's screens (docs/repositioning/d1-publication/v6/B1.md): a journey's toolbar before and after the compact row, on
 * the experimental build, agent-free, with the 38-character journey name the V6b review measured. Taken at device
 * scale 2 into SHOTS_OUT as PNG; the record keeps them at one CSS pixel per pixel, JPEG quality 82
 * (../../v5/evidence/shots-v5-jpeg.py).
 *
 * SHOTS_PHASE is "before" (the build of main at 28cf4cb, V6b as integrated) or "after" (B1). Before, only the states
 * that build has are taken: the View menu, the name block's list and the introduction's label are B1's.
 *
 * Run from the repository root against a built experimental artifact, with a Playwright config whose testDir is this
 * folder, whose testMatch is "shots-b1.mts", with one worker and reduced motion, and whose web server is
 * `COMPOSER_OUT_DIR=<the build> node e2e/serve-composer.mjs`.
 */
import { test, expect, type Page } from "@playwright/test";
import { SCREENS, newProject, screen, seed, start, type SeedFlow } from "../../../../../e2e/v5.ts";

const OUT = process.env.SHOTS_OUT ?? "shots-b1";
const PHASE = process.env.SHOTS_PHASE === "before" ? "before" : "after";
const after = PHASE === "after";
test.use({ deviceScaleFactor: 2 });

type Look = "dark" | "light";
type Size = { width: number; height: number };
const named = (base: string, size: Size, look: Look) => `${base}-${size.width}x${size.height}${look === "light" ? "-light" : ""}-${PHASE}`;
const shot = async (page: Page, name: string, settle = 600) => {
  await page.waitForTimeout(settle);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

const FLOW: SeedFlow = {
  id: "flow.b1",
  name: "Journey with every customer touchpoint",
  steps: [
    { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense" },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
    { id: "order", title: "Customer order detail", surfaceId: "ex.kept-order" },
  ],
};

async function journey(page: Page, size: Size, look: Look, last = true) {
  await page.setViewportSize(size);
  await start(page);
  if (look === "light") {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
    await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
  }
  const id = await newProject(page, "Customer journeys");
  await seed(page, id, { screens: [...SCREENS(), screen("ex.order-detail-summary", "ex.kept-order", "Customer order detail")], flows: [FLOW] });
  await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 15_000 });
  await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(`bw-journey-${FLOW.id}`).click();
  await expect(page.getByTestId("bw-strip")).toBeVisible();
  if (last) {
    await page.getByTestId("bw-strip").focus();
    await page.keyboard.press("End");
    await expect(page.getByTestId("bw-step-line")).toContainText("3 of 3");
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** Overview, Storyboard or Screen: with B1's View menu, or V5's stop buttons. */
async function stop(page: Page, which: "Overview" | "Storyboard" | "Screen") {
  const view = page.getByRole("button", { name: /^View:/ });
  if (await view.count()) {
    await view.click();
    await page.getByRole("menuitemradio", { name: which }).click();
  } else await page.getByTestId(`bw-stop-${which.toLowerCase()}`).click();
  await page.evaluate(() => window.scrollTo(0, 0));
}

const PHONES: Size[] = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 320, height: 568 },
];

for (const look of ["dark", "light"] as Look[])
  test(`Storyboard at 390, ${look}`, async ({ page }) => {
    const size = PHONES[0]!;
    await journey(page, size, look);
    await shot(page, named("b1-01-storyboard", size, look));
  });

for (const size of PHONES.slice(1))
  test(`Storyboard at ${size.width}`, async ({ page }) => {
    await journey(page, size, "dark");
    await shot(page, named("b1-01-storyboard", size, "dark"));
  });

test("Screen at 390", async ({ page }) => {
  const size = PHONES[0]!;
  await journey(page, size, "dark");
  await stop(page, "Screen");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await shot(page, named("b1-02-screen", size, "dark"));
});

test("Overview at 390", async ({ page }) => {
  const size = PHONES[0]!;
  await journey(page, size, "dark");
  await stop(page, "Overview");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await shot(page, named("b1-03-overview", size, "dark"));
});

if (after) {
  for (const look of ["dark", "light"] as Look[])
    test(`View menu open at 390, ${look}`, async ({ page }) => {
      const size = PHONES[0]!;
      await journey(page, size, look);
      await page.getByRole("button", { name: /^View:/ }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menu", { name: "View" })).toBeVisible();
      await shot(page, named("b1-04-view-menu", size, look));
    });

  test("The name block opens the list at 390", async ({ page }) => {
    const size = PHONES[0]!;
    await journey(page, size, "dark");
    // A press where the name is drawn (the headings let it through to the opener beneath).
    const b = (await page.getByTestId("bw-title").boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.getByTestId("bw-list")).toBeVisible();
    await shot(page, named("b1-05-list-from-name", size, "dark"));
  });

  test("The name block with keyboard focus at 390", async ({ page }) => {
    const size = PHONES[0]!;
    await journey(page, size, "dark");
    await page.getByRole("button", { name: /^View:/ }).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByTestId("bw-toggle-list")).toBeFocused();
    await shot(page, named("b1-06-name-focus", size, "dark"));
  });
}

for (const look of ["dark", "light"] as Look[])
  test(`Walk through at 390, first use and after, ${look}`, async ({ page }) => {
    const size = PHONES[0]!;
    await journey(page, size, look, false);
    await page.getByTestId("bw-mode-walk").click();
    await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await shot(page, named("b1-07-walk-first", size, look));
    await page.getByTestId("bw-mode-edit").click();
    await page.getByTestId("bw-mode-walk").click();
    await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, named("b1-08-walk-again", size, look));
  });

for (const size of [
  { width: 640, height: 512 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
])
  test(`Storyboard at ${size.width} x ${size.height}`, async ({ page }) => {
    await journey(page, size, "dark");
    await shot(page, named("b1-09-storyboard", size, "dark"));
  });
