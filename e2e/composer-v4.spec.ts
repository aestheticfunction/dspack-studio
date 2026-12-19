/**
 * V4: the front door and the gallery (docs/repositioning/d1-publication/v4/V4.md). Experimental build only. Agent-free
 * and local: every request to /api is refused except the model list, which offers only the scripted Build, so every
 * build here is the honest example replay a production visitor gets while live generation is off.
 *
 * - A  The bar has three places in a project: Build, Compositions and Design system. Surfaces, Preview and Flows are
 *      Build's, reached from Build's own toolbar; Catalog, Governance and Checks are Design system's. Every route still
 *      resolves, and no second global row appears.
 * - B  Projects is the front door: a project starts in a dialog, a card opens it and its menu keeps every action, and
 *      the Sample and the examples are one step away.
 * - C  Build's first run says what Composer makes, puts the prompt first, offers starting points for a screen and for a
 *      journey that run through the real pipeline, keeps the technical settings one step away, and becomes the workspace
 *      once something is made.
 * - D  A project's Compositions open on a gallery of inert thumbnails, drawn by the canvas's own registry and path, and
 *      never better than the canvas (C5.md, rules 5 to 8).
 * - E  New composition is a dialog, with From a block inside it.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { buildIsOpen, openNewScreen, openOlderPage, openSample, openVersionMenu, showOlderPages } from "./workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

/** `models`: what `/api/models` lists. The default is no model to build from; "hosted-ai" makes generation available (no call is made). */
async function start(page: Page, models: string[] = ["scripted"]) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

const bar = (page: Page) => page.getByTestId("app-bar");
const placeBar = (page: Page) => page.getByTestId("place-bar");
const heading = (page: Page) => page.locator("main h1").first();

/** Start a project on a packaged design system, through the New project dialog. It opens on Build. Returns its id. */
async function newProject(page: Page, name: string, source: "shadcn" | "astryx" = "shadcn"): Promise<string> {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New….
  const id = await page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, name);
  if (!id) throw new Error(`no project named ${name}`);
  return id;
}

/** No element inside `selector` can take focus. */
const focusableInside = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const roots = [...document.querySelectorAll(sel)];
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
    return roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(focusable)].filter((el) => !el.closest("[inert]")).length + (r.closest("[inert]") ? 0 : 1000), 0);
  }, selector);

test.describe("A: three places in a project", () => {
  test("the bar has Build, Compositions and Design system; Design system's views are reached from its toolbar, Build's older pages from its Technical details, and every route resolves", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    await newProject(page, "Places");
    const places = bar(page).getByRole("navigation", { name: "Primary" }).getByRole("button");
    await expect(places).toHaveText(["Build", "Compositions", "Design system"]);
    for (const gone of ["nav-preview", "nav-surfaces", "nav-flows", "nav-inventory", "nav-governance", "nav-validate"]) await expect(bar(page).getByTestId(gone)).toHaveCount(0);
    // One row: three places fit beside the project's identity at 1280 px.
    await expect(bar(page)).toHaveAttribute("data-rows", "1");
    await expect(page.getByTestId("nav-build")).toHaveAttribute("aria-current", "page");

    // The V5 review, condition V1: Build is one workspace, with no toolbar of older views (Create, Surfaces, Preview,
    // Flows). Its two older pages that still hold something Build does not show open from the Technical details under
    // its list, each saying what it is and with its way back; Flows has no link.
    await expect(placeBar(page)).toHaveCount(0);
    for (const gone of ["nav-create", "nav-surfaces", "nav-preview", "nav-flows"]) await expect(page.getByTestId(gone)).toHaveCount(0);
    await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New….
    for (const [link, title, holds] of [
      ["bw-open-preview", "Preview", "the renderer and wireframe options"],
      ["bw-open-surfaces", "Surfaces", "a screen\u2019s text and its scenarios"],
    ] as const) {
      await openOlderPage(page, link);
      await expect(heading(page)).toHaveText(title, { ignoreCase: true });
      // Build stays the place: the page changed, not where the person is.
      await expect(page.getByTestId("nav-build")).toHaveAttribute("aria-current", "page");
      await expect(page.getByTestId("place-older")).toContainText(`is an older page of Build, kept for what Build does not show yet: ${holds}`);
      await page.getByTestId("place-older-back").click();
      await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New….
    }
    await expect((await showOlderPages(page)).getByRole("button")).toHaveText(["Open Preview", "Open the surface editor"]);

    // Design system opens on its components; Rules and Checks are its views. V6c (criterion 8): they are in its own
    // rail, with no toolbar of views above it.
    await page.getByTestId("nav-design-system").click();
    await expect(page.getByTestId("nav-design-system")).toHaveAttribute("aria-current", "page");
    await expect(placeBar(page)).toHaveCount(0);
    const dsRail = page.getByTestId("ds-rail");
    if (!(await dsRail.isVisible())) await page.getByTestId("ds-toggle-rail").click();
    for (const [id, words] of [["nav-inventory", "Components"], ["nav-governance", "Rules"], ["nav-validate", "Checks"]] as const) await expect(dsRail.getByTestId(id)).toContainText(words);
    await expect(page.getByTestId("catalog-summary")).toBeVisible();
    await page.getByTestId("nav-governance").click();
    await expect(page.getByTestId("governance-summary")).toBeVisible();
    await page.getByTestId("nav-validate").click();
    await expect(page.getByTestId("run-validate")).toBeVisible();
    await expect(page.getByTestId("nav-design-system")).toHaveAttribute("aria-current", "page");

    // Compositions is its own workspace, with its own toolbar: no place toolbar above it.
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
    await expect(placeBar(page)).toHaveCount(0);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  });

  test("on a phone the three places fit without a scrolling row, and Build's older pages stay reachable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await newProject(page, "Places on a phone");
    const nav = bar(page).getByRole("navigation", { name: "Primary" });
    const fits = await nav.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(fits, "all three places are visible without scrolling the row").toBe(true);
    for (const id of ["nav-build", "nav-compositions", "nav-design-system"]) await expect(page.getByTestId(id)).toBeInViewport();
    await openOlderPage(page, "bw-open-preview");
    await expect(heading(page)).toHaveText("Preview", { ignoreCase: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("B: Projects, the front door", () => {
  test("the first visit starts a project from a design system, in a dialog that keeps focus and gives it back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const home = page.getByTestId("projects-home");
    await expect(home).toBeVisible();
    // V4.1 (K2): a first visit's heading says what Composer is for; "Projects" names the page once there are projects.
    await expect(home.getByRole("heading", { level: 1 })).toHaveText("Design the screens your agents show people.");
    // With no project yet, the page offers the packaged design systems and a repository as starting points.
    const startHere = page.getByTestId("projects-start");
    await expect(startHere).toBeVisible();
    await expect(startHere.getByTestId("start-shadcn")).toBeVisible();
    await expect(startHere.getByTestId("start-astryx")).toBeVisible();
    await expect(startHere.getByTestId("start-connect")).toBeVisible();
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    // The header's New project opens the dialog; Escape closes it and focus returns to the button.
    await page.getByTestId("new-project-open").click();
    const dialog = page.getByRole("dialog", { name: "New project" });
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("new-project-name")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("new-project-open")).toBeFocused();

    // A design system's tile opens the same dialog with that system chosen.
    await page.getByTestId("start-astryx").click();
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("new-source-astryx")).toHaveAttribute("aria-pressed", "true");
    expect(await new AxeBuilder({ page }).include("dialog[open]").withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await page.getByTestId("new-source-connect").click();
    await expect(page.getByTestId("new-project-connect")).toBeVisible();
    await page.getByTestId("new-source-astryx").click();
    await page.getByTestId("new-project-name").fill("Front door");
    await page.getByTestId("new-project-create").click();
    await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New….
    await expect(page.getByTestId("project-context")).toContainText("Front door");
  });

  test("a project's card opens it, and its menu renames, duplicates, exports and removes it after a confirmation", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    const id = await newProject(page, "Card actions");
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("projects-start")).toHaveCount(0);
    const card = page.getByTestId(`project-${id}`);
    await expect(card).toContainText("Card actions");
    await expect(card).toContainText("shadcn/ui");

    const menu = page.getByTestId(`project-menu-${id}`);
    await menu.click();
    await expect(page.getByRole("menu")).toBeVisible();
    // A6.3b: Save a copy… replaces Export in this build (an agent's project keeps Export).
    await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Rename…", "Duplicate", "Save a copy…", "Remove…"]);
    // Each item is on top where it is drawn, as a pointer finds it. A click() would pass even when the card clipped its
    // menu, since Playwright first scrolls the clipped card's content to bring the item out (V4.md, section 10).
    const hidden = await page
      .getByRole("menu")
      .getByRole("menuitem")
      .evaluateAll((items) =>
        items
          .filter((el) => {
            const b = el.getBoundingClientRect();
            const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return !(hit && el.contains(hit));
          })
          .map((el) => el.textContent),
      );
    expect(hidden, "menu items covered or clipped where they are drawn").toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(menu).toBeFocused();

    await menu.click();
    await page.getByTestId(`project-rename-${id}`).click();
    await page.getByTestId(`project-rename-input-${id}`).fill("Card actions, renamed");
    await page.keyboard.press("Enter");
    await expect(card).toContainText("Card actions, renamed");

    await menu.click();
    await page.getByTestId(`project-duplicate-${id}`).click();
    await expect(page.getByTestId("projects-grid").locator('[data-testid^="project-menu-"]')).toHaveCount(2);

    // A6.3b: Save a copy… opens a dialog that says what the copy holds; its own button downloads.
    await menu.click();
    await page.getByTestId(`project-export-${id}`).click();
    await expect(page.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
    const download = page.waitForEvent("download");
    await page.getByTestId("save-confirm").click();
    expect((await download).suggestedFilename()).toMatch(/\.json$/);

    await menu.click();
    await page.getByTestId(`project-delete-${id}`).click();
    const confirm = page.getByRole("dialog", { name: "Remove “Card actions, renamed”?" });
    await expect(confirm).toBeVisible();
    await expect(confirm.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.getByTestId(`project-delete-confirm-${id}`).click();
    await expect(card).toHaveCount(0);

    await page.getByTestId(`project-open-${await page.getByTestId("projects-grid").locator('[data-testid^="project-open-"]').first().getAttribute("data-testid").then((t) => t!.replace("project-open-", ""))}`).click();
    await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New….
  });

  test("the Sample and the read-only examples are one step away, under Explore", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    const explore = page.getByTestId("explore-section");
    await expect(explore.getByTestId("projects-library-entry")).toBeVisible();
    // V4.1: one card for both read-only examples.
    await expect(explore.getByTestId("projects-examples").getByTestId("example-open-shadcn")).toBeVisible();
    await expect(explore.getByTestId("projects-examples").getByTestId("example-open-astryx")).toBeVisible();
    await explore.getByTestId("example-open-astryx").click();
    await expect(page.getByTestId("example-banner")).toBeVisible();
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("nav-library").click();
    await expect(bar(page)).toHaveAttribute("data-context", "sample");
  });
});

test.describe("C: Build's first run", () => {
  // V6b (docs/repositioning/d1-publication/v6/V6b.md, "Tests changed"): Build opens on its workspace with Home on the
  // stage, and the request box and its technical settings are in New…. Home's own sentences say what each start makes;
  // the old heading "What would you like to make?" and the three-line introduction are gone by V6.0's design (§4), and
  // the first visit's words are tested in composer-v6b.spec.ts ("the first visit").
  test("offers truthful starting points on Home, and keeps the technical settings one step away in New…", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "First run");
    const home = page.getByTestId("bw-home");
    await expect(home).toBeVisible();
    // The developer's vocabulary is not on the first page.
    const text = await home.innerText();
    for (const word of ["PROVIDER", "pnpm", "zero model calls", "scripted:"]) expect(text, `"${word}" is not on Build's first page`).not.toContain(word);

    // Screen starters: one per example the design system can draw, each with an inert picture of that very example.
    const starters = page.getByTestId("build-starters").locator("[data-starter]");
    expect(await starters.count()).toBeGreaterThanOrEqual(6);
    // V6a (criterion 14): a picture is drawn when it comes near view, so each starter is brought into view in turn.
    await page.getByTestId("starter-thumb-ex.invite-teammates-dialog").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("starter-thumb-ex.invite-teammates-dialog").locator("[data-project-canvas]")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("starter-thumb-ex.invite-teammates-dialog")).toHaveAttribute("aria-hidden", "true");
    expect(await focusableInside(page, '[data-testid^="starter-thumb-"]')).toBe(0);
    // Every starter offered is drawn; the two whose components cannot be drawn yet are named, with the reason, not offered.
    for (const thumb of await page.getByTestId("build-starters").locator('[data-testid^="starter-thumb-"]').all()) {
      await thumb.scrollIntoViewIfNeeded();
      await expect(thumb.locator("[data-project-canvas]")).toHaveCount(1, { timeout: 20_000 });
    }
    expect(await page.getByTestId("build-starters").locator('[data-testid^="starter-thumb-"]').count()).toBe(await starters.count());
    await expect(page.getByTestId("build-starters-unavailable")).toContainText("Workspace members directory");
    await expect(page.getByTestId("build-starters-unavailable")).toContainText("pagination");
    await expect(page.getByTestId("starter-ex.workspace-members-directory")).toHaveCount(0);
    // Journey starters: an outline across several screens.
    expect(await home.locator('[data-testid^="bw-home-journey-"]').count()).toBeGreaterThanOrEqual(2);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    // New…: live generation is off here, and the dialog says what happens instead before anything is typed. A screen
    // or a whole journey; the technical settings are one step away.
    await openNewScreen(page);
    await expect(page.getByTestId("availability-build")).toContainText("No model is connected");
    await expect(page.getByTestId("build-kind-screen")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("build-kind-flow")).toHaveAttribute("aria-checked", "false");
    await expect(page.getByTestId("build-intent")).toBeHidden();
    await expect(page.getByTestId("build-hosted-note")).toBeHidden();
    await page.getByTestId("build-settings").click();
    await expect(page.getByTestId("build-options-wrap")).toHaveAttribute("open", "");
    await expect(page.getByTestId("build-intent")).toBeVisible();
    await expect(page.getByTestId("build-privacy")).toBeVisible();
    await expect(page.getByTestId("build-hosted-note")).toBeVisible();
  });

  test("a screen starter opens its example, never a draft, and its picture is the very screen the artboard draws", async ({ page }) => {
    // V6b (V6.0 §4, owner clarification): a worked example is an example, not a newly generated draft. The V4 test ran
    // the starter through the pipeline as a scripted replay; the property it kept, that the picture is never better than
    // the canvas (C5.md, rule 5), now holds between Home's picture and the example's own artboard.
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Starter");
    const thumb = page.getByTestId("starter-thumb-ex.invite-teammates-dialog").locator("[data-project-canvas]");
    await page.getByTestId("starter-thumb-ex.invite-teammates-dialog").scrollIntoViewIfNeeded();
    await expect(thumb).toBeVisible({ timeout: 20_000 });
    // The canvas draws its messages in an effect after it mounts: the reading waits for the drawing.
    await expect.poll(() => thumb.innerText(), { timeout: 20_000 }).toContain("Invite people to Northwind");
    const pictured = await thumb.innerText();

    await page.getByTestId("starter-ex.invite-teammates-dialog").click();
    await expect(page.getByTestId("bw-example-band")).toBeVisible();
    await expect(page.getByTestId("bw-title")).toHaveText("Invite teammates dialog");
    await expect(page.getByTestId("bw-title-meta")).toHaveText("Example");
    await expect(page.locator('[data-testid^="build-turn-"], [data-testid="bw-keep-bar"]')).toHaveCount(0);
    const board = page.getByTestId("bw-stage").getByTestId("bw-artboard").locator("[data-project-canvas]");
    await expect.poll(() => board.innerText(), { timeout: 20_000 }).toBe(pictured);
  });

  test("a journey starter proposes an outline to edit before anything is made", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Journey");
    await page.getByTestId("bw-home").locator('[data-testid^="bw-home-journey-"]').first().click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible({ timeout: 20_000 });
    expect(await page.getByTestId("flow-plan-editor").locator('[data-testid^="flow-plan-title-"]').count()).toBeGreaterThanOrEqual(3);
    await expect(page.getByTestId("flow-plan-source")).toContainText("no model call");
    // V6b: with no model, accepting the outline makes the journey at once, each step given its closest example or left
    // waiting; nothing is drafted (composer-v6b.spec.ts, criterion 5).
    await page.getByTestId("flow-plan-accept").click();
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");
    await expect(page.locator('[data-testid^="build-turn-"]')).toHaveCount(0);
  });

  test("accepting a journey's outline keeps each step's goal as its sentence (D4)", async ({ page }) => {
    // V5.0 D4: a step's description is seeded from the outline's goal, the words its screen is made from, so the
    // journey says what a step is for before its screen exists and after. The designer's own words are kept,
    // trimmed; a goal left empty gives the step no sentence at all. The default build's Build is unchanged.
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const projectId = await newProject(page, "Step sentences");
    await page.getByTestId("bw-home-journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("flow-plan-goal-0")).toHaveValue("a dialog for inviting teammates to the workspace");
    await page.getByTestId("flow-plan-goal-1").fill("  a settings panel for notification preferences, by channel  ");
    await page.getByTestId("flow-plan-goal-2").fill("");
    await page.getByTestId("flow-plan-accept").click();
    await expect(page.getByTestId("bw-stage")).toHaveAttribute("data-showing", "journey");

    type StoredStep = { title: string; surfaceId: string; description?: string };
    const stored = () =>
      page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? "[]") as Array<{ steps: StoredStep[] }>)[0]?.steps ?? [], `composer.project.flows.${projectId}`);
    const steps = await stored();
    expect(steps.map((s) => s.title)).toEqual(["Invite a teammate", "Notification settings", "The project"]);
    // V6b: with no model, each step whose words have a close example is given it (suggest.ts); the third step, its
    // sentence cleared, is matched by its title alone, "The project", to the example whose name starts with it. The
    // sentence is what says what each step is for. (Binding a kept screen keeps the sentence: app/flows.test.ts.)
    expect(steps.map((s) => s.surfaceId)).toEqual(["ex.invite-teammates-dialog", "ex.notification-preferences", "ex.project-workspace-panels"]);
    expect(steps.map((s) => (Object.hasOwn(s, "description") ? s.description : null))).toEqual([
      "a dialog for inviting teammates to the workspace",
      "a settings panel for notification preferences, by channel",
      null,
    ]);
    // A reload reads the journey back through the browser's own parser: the sentences survive it.
    await page.reload();
    await expect(bar(page)).toHaveAttribute("data-settled", "true");
    expect((await stored()).map((s) => s.description ?? null)).toEqual([
      "a dialog for inviting teammates to the workspace",
      "a settings panel for notification preferences, by channel",
      null,
    ]);
  });

  // V6b: "the introduction can be put away and brought back, on this device" is retired with the introduction itself
  // (V6.0 §4). Its successor, the empty list's sentences that leave once a screen is kept and come back under ?, is
  // composer-v6b.spec.ts, criterion 20.

  test("an optional guided first build walks through asking, looking and where kept screens go", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Tour");
    await page.getByTestId("build-tour-start").click();
    const tour = page.getByTestId("build-tour");
    await expect(tour).toHaveAttribute("data-step", "1");
    await expect(page.getByTestId("build-prompt")).not.toHaveValue("");
    await page.getByTestId("build-run").click();
    await expect(tour).toHaveAttribute("data-step", "2", { timeout: 30_000 });
    await page.getByTestId("build-tour-next").click();
    await expect(tour).toHaveAttribute("data-step", "3");
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await page.getByTestId("build-tour-done").click();
    await expect(tour).toHaveCount(0);
  });

  test("on a phone, with a model to build from, New…'s request and its Build button are in view, with no sideways scroll", async ({ page }) => {
    // V4.1 (K3): with no model to build from, the first view leads with the starting points instead. With a model that
    // follows the designer's own words, the request box and its button are in view as soon as New… opens.
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, ["scripted", "hosted-ai"]);
    await newProject(page, "Phone");
    await openNewScreen(page);
    await expect(page.getByTestId("build-prompt")).toBeInViewport();
    await expect(page.getByTestId("build-run")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("D: the Compositions gallery", () => {
  test("a project's Compositions open on a gallery of inert, truthful thumbnails; a card opens the composition and the toolbar returns", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Gallery");
    await page.getByTestId("nav-compositions").click();
    const gallery = page.getByTestId("composition-gallery");
    await expect(gallery).toBeVisible();
    await expect(gallery.getByTestId("project-empty")).toBeVisible();
    // What Export carries is said with the compositions (R1), not at the foot of a panel.
    await expect(gallery.getByTestId("project-scope-note")).toBeVisible();

    await gallery.getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Notification settings");
    await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("version-select")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("project-scope-note")).toHaveCount(0);

    await page.getByTestId("gallery-open").click();
    const card = page.getByTestId("gallery-card-notification-settings");
    await expect(card).toBeVisible();
    await expect(card).toContainText("Notification settings");
    await expect(card).toContainText("Draft");
    const thumb = page.getByTestId("gallery-thumb-notification-settings");
    await expect(thumb).toHaveAttribute("data-state", "shown", { timeout: 20_000 });
    await expect(thumb).toHaveAttribute("aria-hidden", "true");
    await expect(thumb.locator("[data-project-canvas]")).toBeVisible();
    expect(await focusableInside(page, '[data-testid^="gallery-thumb-"]')).toBe(0);
    expect(await new AxeBuilder({ page }).withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);

    await card.click();
    await expect(page.getByTestId("version-select")).toBeVisible();
    await expect(page.getByTestId("composition-gallery")).toHaveCount(0);
    // The gallery or the editor is kept for the next visit.
    await page.getByTestId("nav-build").click();
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("version-select")).toBeVisible();
  });

  test("a thumbnail is never better than the canvas: a wireframe part is said, and a withdrawn approval is not drawn", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const project = await newProject(page, "Honest thumbnails");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Digest");
    await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("version-select")).toBeVisible({ timeout: 20_000 });
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-start@1").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-inside").check();
    await page.getByTestId("tt-component-shadcn-switch").check();
    await page.getByTestId("tt-label").fill("Email me a summary");
    await page.getByTestId("tt-add-confirm").click();
    // C5a (docs/repositioning/d1-publication/c5/C5-RECORD.md): the switch is drawn natively now, on the canvas and in
    // the thumbnail alike, so the card does not call it a wireframe. Was: "Partly a wireframe" for the switch.
    await page.getByTestId("gallery-open").click();
    await expect(page.getByTestId("gallery-thumb-digest")).toHaveAttribute("data-state", "shown", { timeout: 20_000 });
    await expect(page.getByTestId("gallery-thumb-digest").getByRole("switch", { includeHidden: true })).toHaveCount(1);
    await expect(page.getByTestId("gallery-wireframe-digest")).toHaveCount(0);
    // Nothing the insert list offers is a wireframe any more. A part the canvas still draws as one (a Progress bar,
    // catalog group B) is put into the stored draft as an agent or an import could, and the card says so.
    await page.evaluate(
      ({ key }) => {
        const record = JSON.parse(localStorage.getItem(key)!);
        const draft = record.data.drafts.find((d: { id: string }) => d.id === "digest");
        const card = draft.states[0].template;
        const holder = (card.children as Array<{ children?: unknown[] }>)[1]!;
        (holder.children ??= []).push({ component: "progress", props: { value: 40 } });
        localStorage.setItem(key, JSON.stringify(record));
      },
      { key: `composer.experimental.workspace.project.${project}.drafts` },
    );
    await page.reload();
    await expect(page.getByTestId("composition-gallery").or(page.getByTestId("version-select"))).toBeVisible({ timeout: 30_000 });
    if (await page.getByTestId("version-select").isVisible()) await page.getByTestId("gallery-open").click();
    await expect(page.getByTestId("gallery-thumb-digest")).toHaveAttribute("data-state", "shown", { timeout: 20_000 });
    await expect(page.getByTestId("gallery-wireframe-digest")).toHaveText("Partly a wireframe");

    // The Sample: a withdrawn approval is not drawn in its thumbnail.
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId("library-item-hotel-search").click();
    await openVersionMenu(page);
    await page.getByTestId("version-withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    await page.getByTestId("gallery-open").click();
    const withdrawn = page.getByTestId("gallery-thumb-hotel-search");
    await expect(withdrawn).toHaveAttribute("data-state", "withdrawn", { timeout: 20_000 });
    await expect(withdrawn.locator("[data-project-canvas]")).toHaveCount(0);
    await expect(page.getByTestId("gallery-card-hotel-search")).toContainText("Not shown");
    await expect(page.getByTestId("gallery-thumb-hotel-results")).toHaveAttribute("data-state", "shown", { timeout: 20_000 });
  });
});

test.describe("E: New composition is a dialog", () => {
  test("with a blank start and From a block inside it, keeping focus and giving it back", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page);
    await newProject(page, "Dialog");
    await page.getByTestId("nav-compositions").click();
    const open = page.getByTestId("composition-gallery").getByTestId("new-composition-open");
    await open.click();
    const dialog = page.getByRole("dialog", { name: "New composition" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("tab")).toHaveText(["Start blank", "From a block"]);
    await expect(page.getByTestId("new-composition-name")).toBeFocused();
    expect(await new AxeBuilder({ page }).include("dialog[open]").withTags(TAGS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    await dialog.getByRole("tab", { name: "From a block" }).click();
    // Nothing accepted from a block in Build yet: the dialog says where blocks come from.
    await expect(page.getByTestId("from-block-empty")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();

    // In the Sample, From a block lists its blocks, each promoted through the same confirmation as before.
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await page.getByTestId("gallery-open").click();
    await page.getByTestId("composition-gallery").getByTestId("new-composition-open").click();
    await expect(page.getByRole("dialog", { name: "New composition" }).getByTestId("block-list")).toBeVisible();
    const promote = page.getByRole("dialog", { name: "New composition" }).locator('[data-testid^="promote-"]').first();
    await promote.click();
    await expect(page.getByTestId("promote-confirm")).toBeVisible();
  });

  test("on a phone, opened from the list's sheet, its fields are 44 px and Escape closes it alone, giving focus back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await newProject(page, "Phone dialog");
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("composition-gallery").getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Phone settings");
    await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
    await page.getByTestId("new-composition-create").click();
    const lib = page.getByTestId("composition-library");
    await expect(page.getByTestId("version-select")).toBeVisible();
    // A new draft opens the inspector's sheet on its checks: close it, then open the list's sheet.
    if ((await lib.getAttribute("data-inspector")) === "open") {
      await page.keyboard.press("Escape");
      await expect(lib).toHaveAttribute("data-inspector", "closed");
    }
    await page.getByTestId("toggle-library").click();
    await expect(lib).toHaveAttribute("data-library", "open");
    const open = page.getByTestId("new-composition-open");
    await open.click();
    const dialog = page.getByRole("dialog", { name: "New composition" });
    await expect(dialog).toBeVisible();
    for (const id of ["new-composition-name", "new-composition-purpose", "new-composition-cancel", "new-composition-create"]) {
      expect((await page.getByTestId(id).boundingBox())!.height, id).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    // The sheet under it stays open, so the button that opened the dialog takes focus back.
    await expect(lib).toHaveAttribute("data-library", "open");
    await expect(open).toBeFocused();
  });

  test("with nothing selected (the Sample's only draft of a block discarded), All compositions leads back to the gallery", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await page.getByTestId("gallery-open").click();
    await page.getByTestId("composition-gallery").getByTestId("new-composition-open").click();
    await page.getByTestId("block-auth-form").getByTestId("promote-auth-form").click();
    await page.getByTestId("promote-confirm-button").click();
    await expect(page.getByTestId("promotion-details")).toBeVisible();
    await openVersionMenu(page);
    await page.getByTestId("version-discard").click();
    await page.getByTestId("discard-confirm-button").click();
    await expect(page.getByTestId("library-item-auth-form")).toHaveCount(0);
    await expect(page.getByText("Nothing selected", { exact: true })).toBeVisible();
    await page.getByTestId("gallery-open").click();
    await expect(page.getByTestId("composition-gallery")).toBeVisible();
  });
});
