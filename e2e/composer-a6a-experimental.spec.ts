/**
 * A6a, the experimental build, as A6.3b replaces it (docs/repositioning/d1-publication/functional/A6.3b.md; decision
 * A6.3-D10). A6a's premise here was that this build could not keep a file's compositions, so its reader raised a
 * standing warning saying so. A6.3b restores them, and D10 replaces that warning with what the restore truthfully
 * reports: What arrived, and a reason for anything that did not arrive. This spec keeps A6a's files and the invariants
 * that still hold, revised in A6.3b (the change is recorded in A6.3b.md):
 *
 * - No file raises the A6a warning in this build; What arrived reports instead.
 * - A restore arrives under a new identity, kept screens and journeys included, and the Sample's and every other
 *   project's records stay byte-identical.
 * - A6a's synthetic section is not one this build can restore: it is said not to have arrived, with its reason.
 * - Save a copy writes a project's compositions (A6a asserted the export writer wrote none).
 * - Refused and cancelled restores write nothing, and raise no warning.
 * - The same file twice is two projects (A6a's S1), at a phone's width as at a desktop's.
 *
 * Agent-free and local, as the other experimental specs: every request to /api is refused except the model list.
 */
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { expect, test } from "./a2ui-version";
import { newProject, start } from "./v5";
import { createDraft, openSample } from "./workspace";
import { ITEM, JOURNEY, KEPT_SCREEN, NOT_KEPT, asUpload, expectOnlyANewProject, expectUnchanged, importThroughChooser, projectFile, section, snapshot } from "./a6a";

/** The workspace's own records of where the person is, which opening any project rewrites. */
const NAVIGATION = ["composer.experimental.workspace.view", "composer.experimental.workspace.context"];
const NOTHING_ADDED = "Nothing was added to your projects.";

const warning = (page: Page) => page.getByTestId("notice-import-warning");

async function toProjects(page: Page) {
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("import-project")).toBeVisible();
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

/** What arrived, open on restore: no A6a warning beside it, anywhere. Closed by its own button. */
async function arrivedWithoutWarning(page: Page) {
  const arrived = page.getByTestId("what-arrived");
  await expect(arrived).toBeVisible({ timeout: 30_000 });
  await expect(warning(page)).toHaveCount(0);
  await expect(page.getByText(NOT_KEPT)).toHaveCount(0);
  return arrived;
}

test.describe("A6a, replaced in the experimental build by A6.3b (D10)", () => {
  test("no section, or an empty one: restored, What arrived reports, and no warning", async ({ page }) => {
    test.setTimeout(150_000);
    await start(page);
    for (const [i, compositions] of [undefined, null, [], {}, section([])].entries()) {
      const name = `Plain ${i + 1}`;
      await toProjects(page);
      const before = await snapshot(page);
      await importThroughChooser(page, asUpload(name, projectFile(name, compositions === undefined ? {} : { compositions })));
      const arrived = await arrivedWithoutWarning(page);
      await page.getByTestId("what-arrived-close").click();
      await expect(arrived).toHaveCount(0);
      await expect(page.getByTestId("project-context")).toContainText(name);
      // Each is a new project; whether it is bound is the restore's own business (A6.3b's N26), not this spec's.
      const after = await snapshot(page);
      const entry = (JSON.parse(after.local["composer.projects.v1"]!) as Array<{ name: string; source: unknown }>).find((p) => p.name === name)!;
      expectOnlyANewProject(before, after, NAVIGATION, entry.source);
      expect((entry.source as { kind: string }).kind).toBe("imported");
    }
  });

  test("a file with A6a's compositions: said not to have arrived, with its reason, in What arrived; the rest arrives under a new identity; the Sample and other projects are untouched", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    // The Sample's own work, and another project with a composition of its own, before the restore.
    await openSample(page);
    await settled(page);
    await createDraft(page);
    await newProject(page, "Field notes", "astryx");
    await newComposition(page, "Site visit");
    await toProjects(page);
    const before = await snapshot(page);
    expect(Object.keys(before.local).some((k) => k.startsWith("composer.experimental.workspace.project."))).toBe(true);

    await importThroughChooser(page, asUpload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) })));
    const arrived = await arrivedWithoutWarning(page);
    await expect(arrived.getByTestId("what-arrived-body")).toHaveAttribute("data-partial", "true");
    await expect(arrived.getByTestId("wa-did-not-arrive")).toContainText("The compositions in this copy were not restored:");
    await expect(arrived.getByTestId("wa-did-not-arrive")).toContainText("The file still has them.");
    await page.getByTestId("what-arrived-close").click();
    await expect(page.getByTestId("project-context")).toContainText("Checkout copy");

    const id = expectOnlyANewProject(before, await snapshot(page), NAVIGATION);
    const stored = await page.evaluate((i) => Object.keys(localStorage).filter((k) => k.includes(i)).map((k) => [k, localStorage.getItem(k)!] as const), id);
    for (const [k, v] of stored) if (!k.endsWith(".restore")) expect(v, k).not.toContain(ITEM.definition.id);
    const vocab = JSON.parse(stored.find(([k]) => k === `composer.project.vocab.${id}`)![1]);
    expect(vocab.contract.examples.some((e: { id: string }) => e.id === KEPT_SCREEN.id)).toBe(true);
    expect(JSON.parse(stored.find(([k]) => k === `composer.project.flows.${id}`)![1])).toEqual([JOURNEY]);

    // Nothing of the section was restored, so the project is not bound: its Compositions is unavailable, as for any
    // imported vocabulary. A reload says nothing new.
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("compositions-unavailable")).toHaveAttribute("data-reason", "source");
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await expect(warning(page)).toHaveCount(0);
    await expect(page.getByTestId("what-arrived")).toHaveCount(0);
  });

  test("Save a copy writes the project's compositions, where A6a's export wrote none", async ({ page }) => {
    test.setTimeout(120_000);
    await start(page);
    const id = await newProject(page, "Has compositions", "astryx");
    await newComposition(page, "Kept on this device only");
    await toProjects(page);
    await page.getByTestId(`project-menu-${id}`).click();
    await expect(page.getByTestId(`project-export-${id}`)).toHaveText("Save a copy…");
    await page.getByTestId(`project-export-${id}`).click();
    await expect(page.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("save-confirm").click()]);
    const text = await readFile((await download.path())!, "utf8");
    const saved = JSON.parse(text) as { composerProjectExport: string; compositions?: { items: unknown[] } };
    expect(saved.composerProjectExport).toBe("0.1");
    expect(saved.compositions?.items).toHaveLength(1);
    expect(text).toContain("Kept on this device only");
  });

  test("refused and cancelled restores write nothing, and raise no warning", async ({ page }) => {
    await start(page);
    await toProjects(page);
    const before = await snapshot(page);
    const populated = { compositions: section([ITEM]) };
    for (const [body, error] of [
      ['{ "compositions": [1], not json', `That file isn’t a Composer project copy. ${NOTHING_ADDED}`],
      [JSON.stringify(projectFile("Bad", { ...populated, flows: "three of them" })), `The file's flows field is malformed (not a list) — re-export the project and try again. ${NOTHING_ADDED}`],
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

  // A6a's S1 kept, as A6.3b's R8 states it: the same file twice is two projects, and no warning at any width.
  test("S1, as R8: the same file twice is two projects, each reported, with no warning, at phone widths", async ({ page }) => {
    test.setTimeout(150_000);
    await start(page);
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      const file = asUpload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) }));
      for (let n = 0; n < 2; n++) {
        await toProjects(page);
        const before = await snapshot(page);
        await importThroughChooser(page, file);
        const arrived = await arrivedWithoutWarning(page);
        await expect(arrived).toBeInViewport();
        await page.getByTestId("what-arrived-close").click();
        expectOnlyANewProject(before, await snapshot(page), NAVIGATION);
      }
    }
  });
});
