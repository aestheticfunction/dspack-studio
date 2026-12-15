/**
 * A6a, the experimental build (docs/repositioning/d1-publication/functional/A6a.md; PORTABILITY.md decision P4): the
 * experimental workspace cannot keep a file's compositions either (an imported project's Compositions is unavailable),
 * so its reader says so too. Its "Opened …" notice is a toast that shows only its first sentence and leaves, so the
 * disclosure is a warning of its own, as A1 placed the source-record warning (C-A1-2): said whole, a status that takes
 * no focus, staying until dismissed. Everything else the import does is unchanged: a new identity, kept screens and
 * journeys, the Sample's and other projects' records byte-identical, refusals and cancel writing nothing, and the
 * export writer writing no compositions from a project that has them.
 *
 * Agent-free and local, as the other experimental specs: every request to /api is refused except the model list.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { expect, test } from "./a2ui-version";
import { newProject, start } from "./v5";
import { createDraft, openSample, projectAction } from "./workspace";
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
/** The workspace's own records of where the person is, which opening any project rewrites. */
const NAVIGATION = ["composer.experimental.workspace.view", "composer.experimental.workspace.context"];
const WARNING = (name: string) =>
  `${NOT_KEPT} This version of Composer imported “${name}” without them. The file you imported still has them; an export from this project will not include them.`;

const warning = (page: Page) => page.getByTestId("notice-import-warning");

async function toProjects(page: Page) {
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("import-project")).toBeVisible();
}

async function importFile(page: Page, name: string, body: unknown) {
  await toProjects(page);
  await page.getByTestId("import-project-input").setInputFiles(asUpload(name, body));
}

const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

/** A new composition in the open project, through its Compositions gallery. */
async function newComposition(page: Page, name: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption("data-collection");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

/** Every key, at any depth, of a parsed file. */
function keysOf(value: unknown, into = new Set<string>()): Set<string> {
  if (Array.isArray(value)) for (const v of value) keysOf(v, into);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) (into.add(k), keysOf(v, into));
  return into;
}

test.describe("A6a: the experimental build's reader", () => {
  test("no section, or an empty one: the toast as before, and no warning", async ({ page }) => {
    await start(page);
    await toProjects(page);
    await importThroughChooser(page, asUpload("Plain file", projectFile("Plain file")));
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("toast")).toContainText("Opened “Plain file”");
    await expect(warning(page)).toHaveCount(0);
    await expect(page.getByText(NOT_KEPT)).toHaveCount(0);
    for (const [i, compositions] of [null, [], {}, section([])].entries()) {
      const name = `Empty ${i + 1}`;
      await importFile(page, name, projectFile(name, { compositions }));
      await expect(page.getByTestId("project-context")).toContainText(name);
      await expect(warning(page)).toHaveCount(0);
    }
  });

  test("a file with compositions: a standing warning says so; the rest arrives under a new identity; the Sample and other projects are untouched", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    // The Sample's own work, and another project with a composition of its own, before the import.
    await openSample(page);
    await settled(page);
    await createDraft(page);
    await newProject(page, "Field notes", "astryx");
    await newComposition(page, "Site visit");
    await toProjects(page);
    const before = await snapshot(page);
    expect(Object.keys(before.local).some((k) => k.startsWith("composer.experimental.workspace.project."))).toBe(true);

    await importThroughChooser(page, asUpload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) })));
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
    await expect(page.getByTestId("toast")).toContainText("Opened “Checkout copy”");
    await expect(warning(page)).toBeVisible();
    await expect(page.getByTestId("notice-import-warning-text")).toHaveText(WARNING("Checkout copy"));
    await expect(warning(page)).toHaveAttribute("role", "status");
    await expect(warning(page)).toHaveAttribute("aria-live", "polite");
    await expect(warning(page)).not.toHaveText(/restor|retain|verif|approv|were kept|with its compositions/i);
    expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="notice-import-warning"]'))).toBe(false);

    const id = expectOnlyANewProject(before, await snapshot(page), NAVIGATION);
    const stored = await page.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)).map((k) => [k, localStorage.getItem(k)!] as const), id);
    for (const [, v] of stored) expect(v).not.toContain(ITEM.definition.id);
    const vocab = JSON.parse(stored.find(([k]) => k === `composer.project.vocab.${id}`)![1]);
    expect(vocab.contract.examples.some((e: { id: string }) => e.id === KEPT_SCREEN.id)).toBe(true);
    expect(JSON.parse(stored.find(([k]) => k === `composer.project.flows.${id}`)![1])).toEqual([JOURNEY]);

    // Nothing was restored: the imported project's Compositions is unavailable, as for any imported vocabulary. The
    // warning stays across destinations until it is dismissed.
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("compositions-unavailable")).toHaveAttribute("data-reason", "source");
    await expect(warning(page)).toBeVisible();

    // Dismissed by keyboard; focus goes to the page's main content, not lost.
    await tabTo(page, "notice-import-warning-dismiss");
    await page.keyboard.press("Enter");
    await expect(warning(page)).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("main-content");

    // Said on import, not kept on the project: a reload does not say it again.
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await expect(warning(page)).toHaveCount(0);
  });

  test("the export writer writes no compositions, from a project that has one", async ({ page }) => {
    test.setTimeout(120_000);
    await start(page);
    const id = await newProject(page, "Has compositions", "astryx");
    await newComposition(page, "Kept on this device only");
    await toProjects(page);
    const [download] = await Promise.all([page.waitForEvent("download"), projectAction(page, id, "export")]);
    const text = await readFile((await download.path())!, "utf8");
    const exported = JSON.parse(text) as Record<string, unknown>;
    expect(exported.composerProjectExport).toBe("0.1");
    expect(keysOf(exported).has("compositions")).toBe(false);
    expect(text).not.toContain("Kept on this device only");
  });

  test("refused and cancelled imports write nothing, and raise no warning", async ({ page }) => {
    await start(page);
    await toProjects(page);
    const before = await snapshot(page);
    const populated = { compositions: section([ITEM]) };
    for (const [body, error] of [
      ['{ "compositions": [1], not json', "That file isn’t valid JSON."],
      [JSON.stringify(projectFile("Bad", { ...populated, flows: "three of them" })), "The file's flows field is malformed (not a list) — re-export the project and try again."],
    ] as const) {
      await page.getByTestId("import-project-input").setInputFiles(asUpload("Bad", body));
      await expect(page.getByTestId("import-error")).toHaveText(error);
      await expect(page.getByTestId("import-error")).toHaveAttribute("role", "alert");
      await expect(warning(page)).toHaveCount(0);
      expectUnchanged(before, await snapshot(page));
    }
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
    await chooser.setFiles([]);
    await expect(page.getByTestId("import-project")).toBeVisible();
    await expect(warning(page)).toHaveCount(0);
    expectUnchanged(before, await snapshot(page));
  });

  test("by keyboard, at desktop and phone widths: the warning fits, its Dismiss is a real target, and axe finds nothing", async ({ page }) => {
    await start(page);
    // File-chooser interception is switched on when a listener is first added, asynchronously; a key press, unlike a
    // click, does not wait for anything first. Listening from the start means it is on before Enter is pressed.
    page.on("filechooser", () => undefined);
    await toProjects(page);
    await tabTo(page, "import-project");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
    await chooser.setFiles(asUpload("Keyboard copy", projectFile("Keyboard copy", { compositions: section([ITEM]) })));
    await expect(page.getByTestId("notice-import-warning-text")).toHaveText(WARNING("Keyboard copy"));
    const axe = await new AxeBuilder({ page }).include('[data-testid="notice-import-warning"]').withTags(TAGS).analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: width > 900 ? 900 : 844 });
      await expect(warning(page)).toBeInViewport();
      await fitsWidth(page, "notice-import-warning");
      const box = (await page.getByTestId("notice-import-warning-dismiss").boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
    }
  });

  test("imported at a phone's width from the start, the warning is on screen once Build opens", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await toProjects(page);
      const name = `Phone copy ${width}`;
      await importThroughChooser(page, asUpload(name, projectFile(name, { compositions: section([ITEM]) })));
      await expect(page.getByTestId("notice-import-warning-text")).toHaveText(WARNING(name));
      await expect(warning(page)).toBeInViewport({ ratio: 1 });
      await fitsWidth(page, "notice-import-warning");
    }
  });

  // A6a, review finding S1 is the default build's; this build's warning is raised per import already (a new id). Kept
  // here so the default build's correction can be seen to leave this behaviour as it was: a second file with
  // compositions under the same name, while the first warning still stands, raises a new warning, on screen.
  test("S1, unchanged here: a second file with compositions under the same name raises the warning anew, on screen at a phone's width", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      const file = asUpload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) }));
      await toProjects(page);
      await importThroughChooser(page, file);
      await expect(page.getByTestId("notice-import-warning-text")).toHaveText(WARNING("Checkout copy"));
      await expect(warning(page)).toBeInViewport({ ratio: 1 });
      // Mark the warning that stands, so that a new one can be told from it.
      await warning(page).evaluate((el) => el.setAttribute("data-first-warning", ""));

      await toProjects(page);
      await expect(warning(page)).toHaveCount(1);
      const before = await snapshot(page);
      await importThroughChooser(page, file);
      await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
      await expect(page.locator('[data-testid="notice-import-warning"]:not([data-first-warning])')).toHaveCount(1);
      await expect(warning(page)).toHaveCount(1);
      await expect(page.getByTestId("notice-import-warning-text")).toHaveText(WARNING("Checkout copy"));
      await expect(warning(page)).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="notice-import-warning"]'))).toBe(false);
      expectOnlyANewProject(before, await snapshot(page), NAVIGATION);
    }
  });
});
