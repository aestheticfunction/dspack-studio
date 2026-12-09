/**
 * V5's screens (docs/repositioning/d1-publication/v5/V5.md, section 9): the experimental build, agent-free, at 1440,
 * 1024, 820 and 390 px (and 320 for Walk through). Taken at device scale 2 into SHOTS_OUT as PNG; the record keeps
 * them at one CSS pixel per pixel, JPEG quality 82 (shots-v5-jpeg.py).
 *
 * Run from the repository root against a built experimental artifact, with a Playwright config whose testDir is this
 * folder, whose testMatch is "shots-v5.mts", with one worker and reduced motion, and whose web server is
 * `COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs`.
 */
import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { fixtureProject, longJourney, newProject, seed, screen, start, SCREENS, FLOWS } from "../../../../../e2e/v5.ts";
import { showOlderPages } from "../../../../../e2e/workspace.ts";

const OUT = process.env.SHOTS_OUT ?? "shots-v5";
test.use({ deviceScaleFactor: 2 });

const WIDE = { width: 1440, height: 900 };
const MEDIUM = { width: 1024, height: 768 };
const TABLET = { width: 820, height: 1180 };
const PHONE = { width: 390, height: 844 };
const FOUR = [WIDE, MEDIUM, TABLET, PHONE];
const narrow = (size: { width: number }) => size.width < 900;

const shot = async (page: Page, name: string, settle = 600) => {
  await page.waitForTimeout(settle);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

/** The list open beside the stage (wide and medium) or as its sheet (narrow). */
async function openList(page: Page) {
  if ((await page.getByTestId("bw-toggle-list").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-list").click();
}

/** Wait until every starting point's picture in view is drawn. */
async function startersDrawn(page: Page) {
  await expect(page.locator('[data-testid^="starter-thumb-"]').first()).toBeVisible({ timeout: 20_000 });
}

test.describe("first run (criterion 13) and results (criterion 6)", () => {
  for (const size of [WIDE, TABLET, PHONE]) {
    test(`a new project's Build at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `Northwind ${size.width}`);
      await startersDrawn(page);
      await shot(page, `01-new-project-${size.width}`, 1200);
    });
  }

  test("an empty Build press says why", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    await newProject(page, "Empty press");
    await startersDrawn(page);
    await page.getByTestId("build-run").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("build-empty-note")).not.toBeEmpty();
    await shot(page, "02-empty-press-1440");
  });

  for (const size of [WIDE, PHONE]) {
    test(`the guided first build at ${size.width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `Guided ${size.width}`);
      await page.getByTestId("build-tour-start").click();
      await page.getByTestId("build-run").click();
      const tour = page.getByTestId("build-tour");
      await expect(tour).toHaveAttribute("data-step", "2", { timeout: 30_000 });
      await shot(page, `03-guided-step-2-${size.width}`, 1200);
      await tour.getByTestId("build-tour-next").click();
      await expect(tour).toHaveAttribute("data-step", "3");
      await shot(page, `04-guided-step-3-${size.width}`);
    });
  }

  test("a result, its Technical details, and keeping it", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(WIDE);
    // A typed request, with the blocks beta on, makes a screen the project does not have (a starting point replays one
    // it has, so it offers no Keep).
    await start(page, { blocks: true });
    await newProject(page, "Results");
    await page.getByTestId("build-model").selectOption("scripted");
    if (!(await page.getByTestId("build-intent").isVisible())) await page.getByTestId("build-settings").click();
    await page.getByTestId("build-intent").selectOption("structured-input");
    await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeAttached({ timeout: 30_000 });
    await openList(page);
    await shot(page, "05-result-1440", 1200);
    await page.getByTestId("build-turn-1").locator("details.bs-technical > summary").first().click();
    await shot(page, "05b-result-technical-details-1440");
    await page.getByTestId("build-turn-1").locator("details.bs-technical > summary").first().click();
    await page.getByTestId("bw-keep-1").click();
    await expect(page.getByTestId("build-accepted-1")).toBeVisible();
    await shot(page, "06-kept-1440");
  });
});

test.describe("a screen, the list and the Inspector (criteria 7, 8 and 14)", () => {
  for (const size of FOUR) {
    test(`a kept screen at ${size.width}`, async ({ page }) => {
      await fixtureProject(page, `Screens ${size.width}`, size);
      await openList(page);
      if (narrow(size)) await shot(page, `07-list-${size.width}`);
      await page.getByTestId("bw-screen-ex.kept-notify").click();
      if (narrow(size)) {
        await shot(page, `08-screen-${size.width}`);
        await page.getByTestId("bw-toggle-inspector").click();
        await shot(page, `09-screen-inspector-${size.width}`);
      } else {
        if (size.width < 1440 && (await page.getByTestId("bw-toggle-inspector").getAttribute("aria-expanded")) !== "true") await page.getByTestId("bw-toggle-inspector").click();
        await shot(page, `08-screen-${size.width}`);
      }
    });
  }
});

test.describe("long journeys: Storyboard, Overview, Outline and Screen (criteria 12 and 15)", () => {
  for (const size of FOUR) {
    test(`twelve Astryx steps at ${size.width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(size);
      await start(page);
      const id = await newProject(page, "Long journeys", "astryx");
      const journeys = [12, 20].map((n) => longJourney(n, "astryx"));
      await seed(page, id, { screens: journeys.flatMap((j) => j.screens), flows: journeys.map((j) => j.flow) });
      await openList(page);
      await page.getByTestId("bw-journey-flow.long-12").click();
      await expect(page.getByTestId("bw-strip")).toBeVisible();
      await page.getByTestId("bw-strip").focus();
      for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
      await shot(page, `10-storyboard-12-${size.width}`, 1000);
      await page.keyboard.press("1");
      await shot(page, `11-overview-12-${size.width}`, 1000);
      await page.getByTestId("bw-overview-outline").click();
      await shot(page, `12-outline-12-${size.width}`, 400);
      await page.getByTestId("bw-overview-cards").click();
      await page.keyboard.press("3");
      await shot(page, `13-screen-12-${size.width}`, 1000);
      if (size.width === 1440 || size.width === 390) {
        await openList(page);
        await page.getByTestId("bw-journey-flow.long-20").click();
        await page.keyboard.press("2");
        await page.getByTestId("bw-strip").focus();
        await page.keyboard.press("End");
        await shot(page, `14-storyboard-20-${size.width}`, 1000);
      }
    });
  }
});

test.describe("waiting, removed and refused steps (criterion 1)", () => {
  for (const size of [WIDE, PHONE]) {
    test(`every state at ${size.width}`, async ({ page }) => {
      await fixtureProject(page, `States ${size.width}`, size);
      await openList(page);
      await page.getByTestId("bw-journey-flow.states").click();
      await shot(page, `15-states-storyboard-${size.width}`, 1000);
      await page.getByTestId("bw-stop-overview").click();
      await shot(page, `15b-states-overview-${size.width}`, 800);
    });
  }
});

test.describe("what moves a step on (criterion 3)", () => {
  for (const size of [WIDE, PHONE]) {
    test(`moves on at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      const id = await newProject(page, `Moves on ${size.width}`);
      await seed(page, id, {
        screens: [...SCREENS(), screen("ex.delete-project-confirmation", "ex.kept-delete", "Delete a project"), screen("ex.support-ticket-queue", "ex.kept-queue", "Support tickets")],
        flows: [...FLOWS(), { id: "flow.moves", name: "What moves on", steps: [
          { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"] },
          { id: "delete", title: "Delete a project", surfaceId: "ex.kept-delete", advanceOn: ["delete_project_and_all_data"] },
          { id: "queue", title: "Support tickets", surfaceId: "ex.kept-queue", advanceOn: ["continue"] },
          { id: "expense", title: "Expense report", surfaceId: "ex.kept-expense", advanceOn: ["submit_for_approval"] },
        ] }],
      });
      await openList(page);
      await page.getByTestId("bw-journey-flow.moves").click();
      await expect(page.getByTestId("bw-strip")).toBeVisible();
      await page.getByTestId("bw-strip").focus();
      await page.keyboard.press("ArrowRight");
      if (narrow(size)) {
        await page.getByTestId("bw-toggle-inspector").click();
        await shot(page, `16-moves-on-dialog-${size.width}`, 600);
        await page.keyboard.press("Escape");
        await page.getByTestId("bw-strip").focus();
        await page.keyboard.press("ArrowRight");
        await page.getByTestId("bw-toggle-inspector").click();
        await shot(page, `16b-moves-on-stale-${size.width}`, 600);
      } else {
        await shot(page, `16-moves-on-dialog-${size.width}`, 800);
        await page.keyboard.press("ArrowRight");
        await shot(page, `16b-moves-on-stale-${size.width}`, 800);
        await page.keyboard.press("End");
        await shot(page, `16c-moves-on-last-${size.width}`, 800);
      }
    });
  }
});

test.describe("Walk through (criteria 4 and 5)", () => {
  for (const size of [WIDE, { width: 820, height: 1000 }, PHONE, { width: 320, height: 640 }]) {
    test(`walk through at ${size.width}`, async ({ page }) => {
      await fixtureProject(page, `Walk ${size.width}`, size);
      await openList(page);
      await page.getByTestId("bw-journey-flow.onboard").click();
      await expect(page.getByTestId("bw-step-line")).toContainText("Step 1 of 3");
      await page.getByTestId("bw-mode-walk").click();
      await shot(page, `17-walk-first-entry-${size.width}`, 600);
      await page.getByTestId("bw-walk-next").click();
      await page.getByTestId("bw-walk").getByRole("button", { name: "Restore defaults" }).click();
      await shot(page, `17b-walk-preview-only-${size.width}`, 400);
      await page.getByTestId("bw-walk-next").click();
      await page.getByTestId("bw-walk-next").click();
      await expect(page.getByTestId("bw-walk-end")).toBeVisible();
      await shot(page, `18-walk-end-${size.width}`, 400);
    });
  }
});

test.describe("Design system's Export catalog (criterion 6) and From a block (criterion 16)", () => {
  for (const size of [WIDE, PHONE]) {
    test(`Export catalog at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      await newProject(page, `Catalog ${size.width}`);
      await page.getByTestId("nav-design-system").click();
      await expect(page.getByTestId("export-catalog")).toBeVisible();
      await shot(page, `19-design-system-export-${size.width}`);
    });
  }

  test("From a block, before any block screen is kept", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    await newProject(page, "Blocks");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("new-composition-open").click();
    await page.getByRole("tab", { name: "From a block" }).click();
    await expect(page.getByTestId("from-block-empty")).toBeVisible();
    await shot(page, "20-from-a-block-1440", 400);
  });
});

/* The V5 review's conditions V1 to V3, and its integration checks with #177 (F1) and #178 (the dialog). */

/** A project imported with no native registry, as the journeys spec makes one: everything is drawn as a wireframe. */
async function wireframeProject(page: Page, name: string) {
  const json = (file: string) => JSON.parse(readFileSync(new URL(`../../../../../packages/contracts/${file}`, import.meta.url), "utf8"));
  const file = { composerProjectExport: "0.1", exportedAt: "2026-12-08T00:00:00.000Z", name, description: "", previewRegistry: "wireframe", contract: json("shadcn-v3.dspack.json"), profile: json("shadcn-v3.profile.json") };
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles({ name: "wireframe.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByTestId("build-prompt")).toBeAttached();
  return page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)!.id, name);
}

const INVITE = {
  id: "flow.invite",
  name: "Invite and notify",
  steps: [
    { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite", advanceOn: ["send_invitations"] },
    { id: "notify", title: "Notification settings", surfaceId: "ex.kept-notify" },
  ],
};

test.describe("the review's V1: one way through Build", () => {
  for (const size of [WIDE, PHONE]) {
    test(`Build's older pages under Technical details at ${size.width}`, async ({ page }) => {
      await fixtureProject(page, `Older pages ${size.width}`, size);
      await showOlderPages(page);
      await page.getByTestId("bw-older-pages").scrollIntoViewIfNeeded();
      await shot(page, `21-build-older-pages-${size.width}`);
    });
  }
});

test.describe("the review's V2: New… brings its request box into view", () => {
  for (const size of [WIDE, PHONE]) {
    test(`A journey, outlined, with no model, at ${size.width}`, async ({ page }) => {
      await fixtureProject(page, `New journey ${size.width}`, size);
      await openList(page);
      await page.getByTestId("bw-journey-flow.onboard").click();
      if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
      await page.getByTestId("bw-new").click();
      await page.getByTestId("bw-new-journey").click();
      await expect(page.getByTestId("build-flow-goal")).toBeFocused();
      await page.keyboard.type("Compare the plans, then sign up");
      await shot(page, `22-new-journey-${size.width}`);
    });
  }
});

test.describe("the review's V3: honest artboards", () => {
  test("Tabs, partly a wireframe", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    await newProject(page, "Honest artboards");
    await page.getByTestId("bw-examples").locator("summary").click();
    await page.getByTestId("bw-example-ex.project-workspace-panels").click();
    await expect(page.getByTestId("bw-artboard")).toHaveAttribute("data-drawn", "partly-wireframe");
    await shot(page, "23-tabs-partly-wireframe-1440");
  });

  test("a project with no native drawing: what moves the step on, and Walk through", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await wireframeProject(page, "Sketches only");
    await seed(page, id, {
      screens: [screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate")],
      flows: [{ ...INVITE, id: "flow.sketch", name: "Invite, sketched", steps: [INVITE.steps[0]!, { id: "after", title: "After", surfaceId: "", description: "What they see next." }] }],
    });
    await page.getByTestId("bw-journey-flow.sketch").click();
    await expect(page.getByTestId("bw-artboard")).toHaveAttribute("data-drawn", "wireframe");
    await shot(page, "23b-wireframe-moves-on-1440");
    await page.getByTestId("bw-mode-walk").click();
    await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
    await shot(page, "23c-wireframe-walk-1440");
  });
});

test.describe("the review's integration checks: the invitation dialog in Walk through", () => {
  for (const size of [WIDE, { width: 320, height: 720 }]) {
    test(`the dialog walked at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await start(page);
      const id = await newProject(page, `Dialog ${size.width}`);
      await seed(page, id, { screens: SCREENS(), flows: [INVITE] });
      if (size.width >= 900) await openList(page);
      else await page.getByTestId("bw-toggle-list").click();
      await page.getByTestId("bw-journey-flow.invite").click();
      await page.getByTestId("bw-mode-walk").click();
      const board = page.getByTestId("bw-walk");
      const dialog = board.getByRole("dialog", { name: "Invite people to Northwind" });
      await expect(dialog).toBeVisible();
      await shot(page, `24-walk-dialog-${size.width}`);
      if (size.width < 900) {
        // Send invitations takes focus inside the frame, which scrolls alone.
        await dialog.getByRole("button", { name: "Send invitations", exact: true }).focus();
        await shot(page, `24-walk-dialog-send-focused-${size.width}`, 300);
        return;
      }
      await dialog.getByRole("button", { name: "Cancel", exact: true }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("bw-walk-note")).toBeVisible();
      await shot(page, `24b-walk-dialog-cancel-${size.width}`, 300);
      await page.keyboard.press("Enter");
      await dialog.getByRole("button", { name: "Send invitations", exact: true }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("bw-walk-heading")).toBeFocused();
      await shot(page, `24c-walk-dialog-sent-${size.width}`, 300);
    });
  }
});
