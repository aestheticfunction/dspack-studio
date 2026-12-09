/**
 * V6a's screens (docs/repositioning/d1-publication/v6/V6a.md, section 6): the experimental build, agent-free, at 1440,
 * 1024, 820 and 390 px, in the default (dark) appearance and in Neutral light. Taken at device scale 2 into SHOTS_OUT as
 * PNG; the record keeps them at one CSS pixel per pixel, JPEG quality 82 (../../v5/evidence/shots-v5-jpeg.py).
 *
 * Run from the repository root against a built experimental artifact, with a Playwright config whose testDir is this
 * folder, whose testMatch is "shots-v6a.mts", with one worker and reduced motion, and whose web server is
 * `COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs`.
 */
import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { longJourney, newProject, seed, screen, start, SCREENS, FLOWS } from "../../../../../e2e/v5.ts";
import { openSample } from "../../../../../e2e/workspace.ts";

const OUT = process.env.SHOTS_OUT ?? "shots-v6a";
test.use({ deviceScaleFactor: 2 });

const WIDE = { width: 1440, height: 900 };
const MEDIUM = { width: 1024, height: 768 };
const TABLET = { width: 820, height: 1180 };
const PHONE = { width: 390, height: 844 };
const FOUR = [WIDE, MEDIUM, TABLET, PHONE];
type Look = "dark" | "light";
const LOOKS: Look[] = ["dark", "light"];
const named = (base: string, size: { width: number }, look: Look) => `${base}-${size.width}${look === "light" ? "-light" : ""}`;

const shot = async (page: Page, name: string, settle = 600) => {
  await page.waitForTimeout(settle);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

/** Choose Neutral light in Settings; it is kept on the device, so every later view keeps it. */
async function appearance(page: Page, look: Look) {
  if (look === "dark") return;
  await page.getByTestId("nav-settings").click();
  await page.getByTestId("theme-neutral-light").click();
  await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
}

/** The list open beside the stage (wide and medium) or as its sheet (narrow). */
async function openList(page: Page) {
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
}

async function drawn(page: Page, selector: string) {
  await expect(page.locator(`${selector}[data-thumbnail-phase="drawn"]`).first()).toBeAttached({ timeout: 30_000 });
}

async function fixture(page: Page, size: { width: number; height: number }, look: Look, name: string) {
  await page.setViewportSize(size);
  await start(page);
  await appearance(page, look);
  const id = await newProject(page, name);
  await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
  return id;
}

test.describe("the toast and the project chip (criteria 17 and 18)", () => {
  for (const look of LOOKS)
    for (const size of [WIDE, PHONE]) {
      test(`opening a project: the toast, ${size.width}, ${look}`, async ({ page }) => {
        await page.setViewportSize(size);
        await start(page);
        await appearance(page, look);
        await newProject(page, "Northwind field app");
        await expect(page.getByTestId("toast")).toBeVisible();
        await shot(page, named("01-toast", size, look), 300);
      });
    }

  for (const look of LOOKS)
    for (const size of FOUR) {
      test(`the chip's details, ${size.width}, ${look}`, async ({ page }) => {
        await page.setViewportSize(size);
        await start(page);
        await appearance(page, look);
        await newProject(page, "Northwind field app");
        await page.getByTestId("toast").getByRole("button", { name: "Project details" }).click();
        await expect(page.getByTestId("project-details")).toBeVisible();
        await shot(page, named("02-chip-details", size, look));
      });
    }

  for (const size of [WIDE, PHONE]) {
    test(`a failure stays, as an alert, ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      const json = (file: string) => JSON.parse(readFileSync(new URL(`../../../../../packages/contracts/${file}`, import.meta.url), "utf8"));
      const file = { composerProjectExport: "0.1", exportedAt: "2026-12-09T00:00:00.000Z", name: "Lost data", description: "", previewRegistry: "wireframe", contract: json("shadcn-v3.dspack.json"), profile: json("shadcn-v3.profile.json") };
      await page.getByTestId("nav-projects").click();
      await page.getByTestId("import-project-input").setInputFiles({ name: "lost.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
      await expect(page.getByTestId("build-prompt")).toBeAttached();
      const id = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === "Lost data").at(-1)?.id ?? "");
      await page.getByTestId("nav-projects").click();
      await page.evaluate((pid) => localStorage.removeItem(`composer.project.vocab.${pid}`), id);
      await page.getByTestId(`project-open-${id}`).click();
      await expect(page.getByTestId("notice")).toHaveAttribute("role", "alert");
      await shot(page, `03-failure-stays-${size.width}`);
    });
  }
});

test.describe("one Thumbnail (criteria 14 and 15)", () => {
  for (const look of LOOKS)
    for (const size of FOUR) {
      test(`a twelve-step journey's Overview, ${size.width}, ${look}`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.setViewportSize(size);
        await start(page);
        await appearance(page, look);
        const id = await newProject(page, "Long journey", "astryx");
        const journey = longJourney(12, "astryx");
        await seed(page, id, { screens: journey.screens, flows: [journey.flow] });
        await openList(page);
        await page.getByTestId("bw-journey-flow.long-12").click();
        await page.getByTestId("bw-strip").focus();
        await page.keyboard.press("1");
        await drawn(page, ".bw-thumb");
        await shot(page, named("04-overview", size, look), 1500);
      });
    }

  for (const look of LOOKS)
    for (const size of [WIDE, PHONE]) {
      test(`a new project's starting points, the dialogs framed whole, ${size.width}, ${look}`, async ({ page }) => {
        await page.setViewportSize(size);
        await start(page);
        await appearance(page, look);
        await newProject(page, "Starting points");
        await page.getByTestId("starter-thumb-ex.invite-teammates-dialog").scrollIntoViewIfNeeded();
        await drawn(page, '[data-testid="starter-thumb-ex.invite-teammates-dialog"]');
        await shot(page, named("05-starters", size, look), 1200);
      });
    }

  for (const size of [WIDE, PHONE]) {
    test(`honest states on the storyboard, ${size.width}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize(size);
      await start(page);
      const id = await newProject(page, "Honest states");
      await seed(page, id, {
        screens: [screen("ex.project-workspace-panels", "ex.kept-tabs", "Workspace panels"), screen("ex.docs-article-trail", "ex.kept-trail", "Help article"), screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")],
        flows: [
          {
            id: "flow.honest",
            name: "Honest",
            steps: [
              { id: "tabs", title: "Panels", surfaceId: "ex.kept-tabs" },
              { id: "help", title: "Help", surfaceId: "ex.kept-trail" },
              { id: "invite", title: "Invite", surfaceId: "ex.kept-invite" },
              { id: "next", title: "What comes next", surfaceId: "", description: "Show them what they can do next." },
            ],
          },
        ],
      });
      await openList(page);
      await page.getByTestId("bw-journey-flow.honest").click();
      await drawn(page, '[data-testid="bw-card-tabs"] .bw-thumb');
      await shot(page, `06-honest-states-${size.width}`, 1200);
    });
  }

  for (const look of LOOKS)
    for (const size of [WIDE, PHONE]) {
      test(`the Sample's gallery, ${size.width}, ${look}`, async ({ page }) => {
        await page.setViewportSize(size);
        await start(page);
        await appearance(page, look);
        await openSample(page);
        if (!(await page.getByTestId("composition-gallery").isVisible())) await page.getByTestId("gallery-open").click();
        await drawn(page, '[data-testid^="gallery-thumb-"]');
        await shot(page, named("07-gallery", size, look), 1200);
      });
    }
});

test.describe("headings and refinements (criterion 19, R1 to R3)", () => {
  for (const look of LOOKS)
    test(`Build's list without a place heading, and the invitation dialog framed whole on the storyboard, 1440, ${look}`, async ({ page }) => {
      await fixture(page, WIDE, look, "Headings");
      await openList(page);
      await page.getByTestId("bw-journey-flow.onboard").click();
      await drawn(page, '[data-testid="bw-card-invite"] .bw-thumb');
      await shot(page, named("08-build-journey", WIDE, look), 1200);
    });

  test("R2: a wireframe with its own words only, 1440", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const json = (file: string) => JSON.parse(readFileSync(new URL(`../../../../../packages/contracts/${file}`, import.meta.url), "utf8"));
    const file = { composerProjectExport: "0.1", exportedAt: "2026-12-09T00:00:00.000Z", name: "Raw values", description: "", previewRegistry: "wireframe", contract: json("shadcn-v3.dspack.json"), profile: json("shadcn-v3.profile.json") };
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("import-project-input").setInputFiles({ name: "wire.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
    await expect(page.getByTestId("build-prompt")).toBeAttached();
    const id = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === "Raw values").at(-1)?.id ?? "");
    await seed(page, id, { screens: SCREENS() });
    await page.getByTestId("bw-screen-ex.kept-invite").click();
    await expect(page.getByTestId("bw-artboard")).toBeVisible();
    await shot(page, "09-wireframe-words-1440", 1200);
  });

  test("R3: Edit's scroll region named for its screen, 320", async ({ page }) => {
    await fixture(page, WIDE, "dark", "Region");
    await page.getByTestId("bw-screen-ex.kept-invite").click();
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(page.getByTestId("bw-stage").getByRole("region", { name: /Invite a teammate/ })).toBeAttached();
    await shot(page, "10-edit-region-320", 1200);
  });
});
