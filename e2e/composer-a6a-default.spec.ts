/**
 * A6a, the default build (docs/repositioning/d1-publication/functional/A6a.md; PORTABILITY.md decision P4;
 * SAVE-AND-RESTORE.md 3.3): a project file with compositions, opened in a build that cannot keep them, says so in the
 * notice the import already gives, instead of dropping them in silence. Everything else the import does is unchanged:
 * the project arrives with a new identity, its kept screens and journeys; nothing else in the browser changes; a
 * refused or cancelled import writes nothing; the export writer still writes no compositions.
 *
 * Agent-free, on the deploy artifact (apps/composer/out), as the rest of the product suite.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { buildAndAccept, newProject } from "./support/composer-browser";
import {
  ITEM,
  JOURNEY,
  KEPT_SCREEN,
  NOT_KEPT,
  asUpload,
  expectOnlyANewProject,
  expectUnchanged,
  fitsWidth,
  importThroughChooser,
  projectFile,
  section,
  snapshot,
  tabTo,
} from "./a6a";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The notice the default build gave before A6a, and still gives for a file with no compositions. */
const OPENED = (name: string) => `Opened “${name}”. This project was imported; it works in this browser. Export again to move it on.`;
/** The notice for a file whose compositions this build does not keep. */
const OPENED_WITHOUT = (name: string) =>
  `Opened “${name}”. ${NOT_KEPT} This version of Composer imported the project without them; it works in this browser. The file you imported still has them; an export from this project will not include them.`;

const notice = (page: Page) => page.getByTestId("notice");

async function toProjects(page: Page) {
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("import-project")).toBeVisible();
}

async function importFile(page: Page, name: string, body: unknown) {
  await toProjects(page);
  await page.getByTestId("import-project-input").setInputFiles(asUpload(name, body));
}

/** The imported project's kept screen and journey are there, through the views a person uses. */
async function keptWorkArrived(page: Page, id: string) {
  const stored = await page.evaluate((i) => ({ vocab: localStorage.getItem(`composer.project.vocab.${i}`), flows: localStorage.getItem(`composer.project.flows.${i}`) }), id);
  expect(JSON.parse(stored.vocab!).contract.examples.some((e: { id: string }) => e.id === KEPT_SCREEN.id)).toBe(true);
  expect(JSON.parse(stored.flows!)).toEqual([JOURNEY]);
  await page.getByTestId("nav-surfaces").click();
  await expect(page.getByTestId(`scenario-${KEPT_SCREEN.id}`)).toContainText(KEPT_SCREEN.name);
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId(`flow-${JOURNEY.id}`)).toBeVisible();
}

/** Nothing of the section was written anywhere under the new project. */
async function nothingRestored(page: Page, id: string) {
  const values = await page.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)).map((k) => localStorage.getItem(k)!), id);
  expect(values.length).toBeGreaterThan(0);
  for (const v of values) {
    expect(v).not.toContain(ITEM.definition.id);
    expect(v).not.toContain(ITEM.contentHash);
  }
}

test.describe("A6a: the default build's reader", () => {
  test("a 0.1 file with no compositions imports as before, through the browser's own file chooser", async ({ page }) => {
    await page.goto("/");
    await newProject(page, "shadcn", "Other work");
    await toProjects(page);
    const before = await snapshot(page);

    await importThroughChooser(page, asUpload("Plain file", projectFile("Plain file")));
    await expect(page.getByTestId("build-prompt")).toBeVisible();
    await expect(page.getByTestId("project-context")).toContainText("Plain file");
    await expect(notice(page)).toHaveText(OPENED("Plain file"));
    await expect(notice(page)).not.toContainText("compositions");

    const id = expectOnlyANewProject(before, await snapshot(page));
    await keptWorkArrived(page, id);
  });

  test("an empty compositions section is no compositions: the notice is the ordinary one", async ({ page }) => {
    await page.goto("/");
    for (const [i, compositions] of [null, [], {}, section([])].entries()) {
      const name = `Empty ${i + 1}`;
      await importFile(page, name, projectFile(name, { compositions }));
      await expect(page.getByTestId("project-context")).toContainText(name);
      await expect(notice(page)).toHaveText(OPENED(name));
    }
  });

  test("a file with compositions says this build does not keep them; the rest arrives, under a new identity, and nothing else changes", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    // Another project with a kept screen of its own, and another imported project with its vocabulary and journey.
    await newProject(page, "shadcn", "Other work");
    await buildAndAccept(page, "destructive-action", "let people delete their account");
    await importFile(page, "Earlier import", projectFile("Earlier import"));
    await expect(notice(page)).toHaveText(OPENED("Earlier import"));
    await toProjects(page);
    const before = await snapshot(page);
    expect(Object.keys(before.local).filter((k) => k.startsWith("composer.project.")).length).toBeGreaterThanOrEqual(3);

    const file = projectFile("Checkout copy", { compositions: section([ITEM]) });
    await importThroughChooser(page, asUpload("Checkout copy", file));
    await expect(page.getByTestId("build-prompt")).toBeVisible();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
    await expect(notice(page)).toHaveText(OPENED_WITHOUT("Checkout copy"));
    await expect(notice(page)).toHaveAttribute("role", "status");
    await expect(notice(page)).toHaveAttribute("aria-live", "polite");
    await expect(notice(page)).not.toHaveText(/restor|retain|verif|approv|were kept|with its compositions/i);

    const id = expectOnlyANewProject(before, await snapshot(page));
    await nothingRestored(page, id);
    await keptWorkArrived(page, id);

    // The export writer still writes no compositions: the project's export has no section, and nothing of the file's.
    await toProjects(page);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId(`project-export-${id}`).click()]);
    const exported = JSON.parse(await (await import("node:fs/promises")).readFile((await download.path())!, "utf8")) as Record<string, unknown>;
    expect(exported.composerProjectExport).toBe("0.1");
    expect(exported).not.toHaveProperty("compositions");
    expect(JSON.stringify(exported)).not.toContain(ITEM.definition.id);
    expect(exported.flows).toEqual([JOURNEY]);

    // The same file again is another project, with another identity; the notice says it again.
    const again = await snapshot(page);
    await page.getByTestId("import-project-input").setInputFiles(asUpload("Checkout copy", file));
    await expect(notice(page)).toHaveText(OPENED_WITHOUT("Checkout copy"));
    expect(expectOnlyANewProject(again, await snapshot(page))).not.toBe(id);

    // Said on import, not kept on the project: a reload opens it with the ordinary notice.
    await page.reload();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
    await expect(notice(page)).not.toContainText(NOT_KEPT);
  });

  test("refused and cancelled imports write nothing and say nothing about compositions", async ({ page }) => {
    await page.goto("/");
    await newProject(page, "shadcn", "Other work");
    await toProjects(page);
    const before = await snapshot(page);
    const populated = { compositions: section([ITEM]) };
    const refusals: Array<[string, string]> = [
      ['{ "compositions": [1], not json', "That file isn’t valid JSON."],
      [JSON.stringify(projectFile("Bad", { ...populated, composerProjectExport: "0.2" })), "Unrecognized project format (found “0.2”). This build reads composerProjectExport 0.1."],
      [JSON.stringify(projectFile("Bad", { ...populated, flows: "three of them" })), "The file's flows field is malformed (not a list) — re-export the project and try again."],
      [JSON.stringify(projectFile("Bad", { ...populated, contract: "none" })), "The file has no project contract."],
    ];
    for (const [body, error] of refusals) {
      await page.getByTestId("import-project-input").setInputFiles(asUpload("Bad", body));
      await expect(page.getByTestId("import-error")).toHaveText(error);
      await expect(page.getByTestId("import-project")).toBeVisible();
      await expect(page.getByText(NOT_KEPT)).toHaveCount(0);
      expectUnchanged(before, await snapshot(page));
    }

    // Cancelling the browser's file chooser imports nothing and leaves the page as it was.
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
    await chooser.setFiles([]);
    await expect(page.getByTestId("import-project")).toBeVisible();
    await expect(page.getByTestId("import-error")).toHaveCount(0);
    await expect(page.getByText(NOT_KEPT)).toHaveCount(0);
    expectUnchanged(before, await snapshot(page));
  });

  test("by keyboard alone, at desktop and phone widths, the notice is read as a status and fits", async ({ page }) => {
    await page.goto("/");
    // File-chooser interception is switched on when a listener is first added, asynchronously; a key press, unlike a
    // click, does not wait for anything first. Listening from the start means it is on before Enter is pressed.
    page.on("filechooser", () => undefined);
    await toProjects(page);
    // The keyboard reaches Import and opens the browser's file chooser.
    await tabTo(page, "import-project");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
    await chooser.setFiles(asUpload("Keyboard copy", projectFile("Keyboard copy", { compositions: section([ITEM]) })));
    await expect(notice(page)).toHaveText(OPENED_WITHOUT("Keyboard copy"));
    // A status: it takes no focus, and focus is left where the page can go on from.
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="notice"]'))).toBe(false);
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("main, header, nav"))).toBe(true);
    const axe = await new AxeBuilder({ page }).include('[data-testid="notice"]').withTags(TAGS).analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);

    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: width > 900 ? 900 : 844 });
      await expect(notice(page)).toBeVisible();
      await expect(notice(page)).toBeInViewport();
      await fitsWidth(page, "notice");
    }
  });

  test("at a phone's width, where Import sits below the fold, the notice is on screen once Build opens", async ({ page }) => {
    // Build opens where the Projects page was scrolled to, and on a phone the Import button is below the fold, so the
    // notice at the top of the page would be above the screen. A disclosure the designer cannot see has not been made.
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await toProjects(page);
      const name = `Phone copy ${width}`;
      await importThroughChooser(page, asUpload(name, projectFile(name, { compositions: section([ITEM]) })));
      await expect(notice(page)).toHaveText(OPENED_WITHOUT(name));
      await expect(notice(page)).toBeInViewport({ ratio: 1 });
      await fitsWidth(page, "notice");
      // A status still: bringing it into view moves the page, not focus.
      expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="notice"]'))).toBe(false);
    }
  });
});
