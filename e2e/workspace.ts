/**
 * D1.1a: the experimental Library workspace's own controls, in one place, for the specs written before it.
 *
 * - One version picker (`version-select`) replaces the version radios; it lists every version with its standing. V3.5:
 *   it is a menu button (the same test id), whose menu (`version-menu`) lists each version (`version-option-N`) and
 *   then the version's actions (`version-create-draft`, `version-withdraw`, `version-restore`); the version shown is
 *   its `data-version`.
 * - The segments Compositions, Playground and Agents (`seg-*`) replace the Library, Playground and Corpus
 *   destinations; the reference corpus is reached from the Compositions panel (`open-corpus`).
 * - One primary next action (`[data-primary]`) sits beside the status sentence; its test id names the step
 *   (`create-draft`, `draft-run-checks`, `draft-approve`, `primary-approve-protocol`, `primary-restore`, …).
 * - Approving opens a dialog that names the A2UI version (`approve-confirm`, `approve-confirm-button`).
 * - The sample world (decision 223): Hotel results v1, v3 and v4 and Hotel search v1 and v2 are approved in the
 *   sample; the packaged Hotel results v2 draft is not loaded. A spec that needs a draft makes one from the version
 *   on screen, as a designer does.
 */
import { expect, type FrameLocator, type Locator, type Page } from "@playwright/test";

/**
 * V1 (docs/repositioning/d1-publication/v1-v3/PLAN.md, V1.10): the Sample left the application bar for its own section
 * on the Projects page, whose "Open the Sample" keeps the test id `nav-library`. This opens the Sample from wherever the
 * page is: nothing to do when it is already on screen (a reload restores it), otherwise through Projects, as a person
 * does. The bar says when the reload's restore has run (`data-settled`) and which context it shows (`data-context`).
 */
export async function openSample(page: Page | FrameLocator) {
  const bar = page.getByTestId("app-bar");
  await expect(bar).toHaveAttribute("data-settled", "true");
  if ((await bar.getAttribute("data-context")) === "sample") return;
  const entry = page.getByTestId("nav-library");
  if (!(await entry.isVisible())) await page.getByTestId("nav-projects").click();
  await entry.click();
  await expect(bar).toHaveAttribute("data-context", "sample");
}

/**
 * V4 (docs/repositioning/d1-publication/v4/V4.md, §2): a project is started from the New project dialog, which the
 * Projects page opens from its "New project" button (`new-project-open`); the dialog keeps the form's test ids
 * (`new-project-name`, `new-source-*`, `new-project-create`). Call it on the Projects page.
 */
export async function openNewProject(page: Page) {
  await page.getByTestId("new-project-open").click();
  await expect(page.getByTestId("new-project-name")).toBeVisible();
}

/**
 * V4 (V4.md, §2): a project card's actions (Rename…, Duplicate, Export, Remove…) are in its menu (`project-menu-<id>`),
 * each keeping its test id (`project-duplicate-<id>`, `project-delete-<id>`, …). This runs one of them.
 */
export async function projectAction(page: Page, id: string, action: "rename" | "duplicate" | "export" | "delete") {
  await page.getByTestId(`project-menu-${id}`).click();
  await page.getByTestId(`project-${action}-${id}`).click();
}

/**
 * V4 (V4.md, §6): a project's bar holds three places, Build, Compositions and Design system. In a default build, Build's
 * own toolbar (`place-bar`) reaches Create, Surfaces, Preview and Flows; Design system's reaches Catalog, Governance,
 * Checks and, for an agent project, Repository. Each keeps its test id (`nav-preview`, `nav-inventory`, …). This opens one of those
 * views from anywhere in a project: through its place first when the place's toolbar is not on screen.
 */
const PLACE_OF: Record<string, "build" | "design-system"> = {
  "nav-create": "build",
  "nav-surfaces": "build",
  "nav-preview": "build",
  "nav-flows": "build",
  "nav-inventory": "design-system",
  "nav-governance": "design-system",
  "nav-validate": "design-system",
  "nav-repository": "design-system",
};
/**
 * The V5 review, condition V1: an experimental build's Build has no toolbar. Build itself is the place; Preview and the
 * surface editor open from the Technical details under its list (`bw-older-pages`); Flows has no link. A default build
 * keeps its toolbar, so a view that is shown is simply clicked.
 */
const OLDER_PAGE: Partial<Record<keyof typeof PLACE_OF, string>> = { "nav-preview": "bw-open-preview", "nav-surfaces": "bw-open-surfaces" };
export async function goToView(page: Page, testId: keyof typeof PLACE_OF) {
  const view = page.getByTestId(testId);
  if (await view.isVisible()) return view.click();
  await page.getByTestId(`nav-${PLACE_OF[testId]}`).click();
  if (PLACE_OF[testId] === "design-system") {
    // V6c: an experimental build's Design system holds its views in its own rail (`ds-rail`), a sheet on a narrow
    // screen; the Repository is under the Technical details at the rail's foot. A default build's toolbar shows them.
    await expect(view.or(page.getByTestId("ds-frame")).first()).toBeVisible();
    if (!(await view.isVisible()) && (await page.getByTestId("ds-toggle-rail").isVisible()) && !(await page.getByTestId("ds-rail").isVisible())) await page.getByTestId("ds-toggle-rail").click();
    const older = page.getByTestId("ds-older-pages");
    if (!(await view.isVisible()) && (await older.isVisible())) await older.locator("summary").click();
    return view.click();
  }
  if (testId === "nav-create") return;
  const older = OLDER_PAGE[testId];
  if (!older) throw new Error(`${testId} has no way in from an experimental build's Build (the V5 review, V1)`);
  await openOlderPage(page, older);
}

/** Show the links to Build's older pages, under the Technical details below its list; the list is shown first if hidden. */
export async function showOlderPages(page: Page) {
  const details = page.getByTestId("bw-older-pages");
  // Build's workspace is drawn: its list toggle, its list, or both (on a wide screen) are in sight.
  await expect(page.getByTestId("bw-toggle-list").or(details).first()).toBeVisible({ timeout: 30_000 });
  if (!(await details.isVisible())) await page.getByTestId("bw-toggle-list").click();
  // The disclosure is closed whenever Build is drawn afresh, as after an older page's Back.
  if (!(await details.getByTestId("bw-open-preview").isVisible())) await details.locator("summary").click();
  return details;
}

/** Open one of Build's older pages from the Technical details under its list. */
export async function openOlderPage(page: Page, testId: string) {
  await (await showOlderPages(page)).getByTestId(testId).click();
}

/**
 * V4 (V4.md, §5): New composition is a dialog, opened from the Compositions gallery (`new-composition-open`); a project's
 * has two tabs, Start blank and From a block, and the Sample's holds only its blocks (`block-list`). A project's blocks
 * accepted in Build are its From a block (`accepted-list`), or, before there are any, where blocks come from
 * (`from-block-empty`). This opens it at From a block, from the gallery or from a composition (through its toolbar's
 * All compositions, `gallery-open`).
 */
export async function openFromBlock(page: Page) {
  // From the Sample's Playground or Agents, its Compositions first.
  const segment = page.getByTestId("seg-compositions");
  if ((await segment.count()) && (await segment.getAttribute("aria-current")) !== "page") await segment.click();
  const gallery = page.getByTestId("composition-gallery");
  const toGallery = page.getByTestId("gallery-open");
  await expect(gallery.or(toGallery)).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await toGallery.click();
  await gallery.getByTestId("new-composition-open").click();
  await expect(page.getByTestId("new-composition-dialog")).toBeVisible();
  const tab = page.getByTestId("new-composition-tab-block");
  if (await tab.count()) await tab.click();
}

/**
 * V4 (V4.md, §3.4): Build's settings (what the build is for, the A2UI version, the planner) are progressive
 * disclosure, behind Options (`build-settings`): a button on the older pages, a disclosure in V6b's New…. This opens
 * them if they are not open already.
 */
export async function showBuildOptions(page: Page) {
  const button = page.getByTestId("build-settings");
  // V6b: in New…, Options is a disclosure (`details`), open when its `open` attribute is set; the older pages' is a button.
  if ((await button.evaluate((el) => el.tagName)) === "SUMMARY") {
    const details = page.getByTestId("build-options-wrap");
    if ((await details.getAttribute("open")) === null) await button.click();
    await expect(details).toHaveAttribute("open", "");
    return;
  }
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
}

/**
 * V6b (docs/repositioning/d1-publication/v6/V6.0.md, section 3): Build opens on its workspace, and its request box is in
 * the New… dialog, not on the page. `build-frame` is the workspace, present once Build has opened.
 */
export async function buildIsOpen(page: Page) {
  await expect(page.getByTestId("build-frame")).toBeVisible();
}

/** V6b: open New… for a screen (opening the list first where it is a panel or a sheet). The request box takes focus. */
export async function openNewScreen(page: Page) {
  if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-new").click();
  await expect(page.getByTestId("build-new-dialog")).toBeVisible();
  await page.getByTestId("build-kind-screen").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
}

/**
 * V6b: ask for a screen through New…, as the older pages' request box did: the model and what the build is for, when
 * given, are chosen in the dialog (what it is for behind Options). Returns once the dialog has closed and the draft is
 * on the stage.
 */
export async function askForScreen(page: Page, request: string, options: { model?: string; intent?: string; turn?: number } = {}) {
  await openNewScreen(page);
  // New… offers a model menu only when there is more than one model to choose; with one, that one is used.
  if (options.model && (await page.getByTestId("build-model").count())) await page.getByTestId("build-model").selectOption(options.model);
  if (options.intent) {
    await showBuildOptions(page);
    await page.getByTestId("build-intent").selectOption(options.intent);
  }
  await page.getByTestId("build-prompt").fill(request);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-new-dialog")).toHaveCount(0);
  await expect(page.getByTestId(`build-turn-${options.turn ?? 1}`)).toBeVisible({ timeout: 30_000 });
}

/**
 * V6b: ask a change of draft `turn` (V6a's Refine) from its Inspector, opening the draft from the list when it is not on
 * the stage. Returns once the change's own draft is on the stage.
 */
export async function askForChange(page: Page, turn: number, instruction: string) {
  if (!(await page.getByTestId(`build-turn-${turn}`).isVisible())) {
    if (!(await page.getByTestId(`bw-unkept-${turn}`).isVisible())) await page.getByTestId("bw-toggle-list").click();
    await page.getByTestId(`bw-unkept-${turn}`).click();
  }
  await expect(page.getByTestId(`build-turn-${turn}`)).toBeVisible();
  if (!(await page.getByTestId("bw-change-prompt").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-change-prompt").fill(instruction);
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId(`build-turn-${turn + 1}`)).toBeVisible({ timeout: 30_000 });
}

/** V6b: a kept screen's id, under its Inspector's Technical details. */
export const keptScreenId = (page: Page) => page.getByTestId("bw-inspector").getByTestId("bw-technical");

/** V6b: keep draft `turn` from the one Keep bar under it; returns once it is a kept screen and no longer a draft. */
export async function keepDraft(page: Page, turn = 1) {
  await page.getByTestId(`build-accept-${turn}`).click();
  await expect(page.getByTestId(`build-turn-${turn}`)).toHaveCount(0);
}

/** Open the version menu (V3.5), if it is not open already. */
export async function openVersionMenu(page: Page) {
  const button = page.getByTestId("version-select");
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(page.getByTestId("version-menu")).toBeVisible();
}

/** Show version `n` of the composition on screen, through the version menu. */
export async function chooseVersion(page: Page, n: number) {
  const button = page.getByTestId("version-select");
  if ((await button.getAttribute("data-version")) !== String(n)) {
    await openVersionMenu(page);
    await page.getByTestId(`version-option-${n}`).click();
  }
  await expect(button).toHaveAttribute("data-version", String(n));
}

/** The number of the version on screen. */
export async function shownVersion(page: Page) {
  return Number(await page.getByTestId("version-select").getAttribute("data-version"));
}

/** Create a draft from the approved version on screen with its primary action; returns the draft's number. */
export async function createDraft(page: Page) {
  const create = page.getByTestId("create-draft");
  await expect(create).toHaveAttribute("data-primary", "true");
  await create.click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  return shownVersion(page);
}

/** Open the inspector if it is closed. */
export async function showInspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
}

/**
 * Open where a version's standing is detailed, from its status: the Sample's Publish panel, or a project's Approval
 * section in Checks (V3.4). Both hold the same statements and actions, under the same test ids.
 */
export async function openPublish(page: Page) {
  await page.getByTestId("version-status").click();
  await expect(page.getByTestId("tabpanel-publish").or(page.getByTestId("approval-section"))).toBeVisible();
}

/**
 * V6d: an Approved for list (the Sample's `approval-by-version` or the connected `authority-approval-by-version`) as
 * labelled lines: each A2UI version's label and words share one row, the rows are stacked, and the words of every row
 * have the same width (found in V6d's own screens: the two lines sat side by side, in the connected tab the second
 * squeezed to a few characters a line). Returns what differs from that, empty when it holds.
 */
export const unlinedApprovals = (facts: Locator) =>
  facts.evaluate((dl) => {
    const rows = [...dl.querySelectorAll(":scope > div")].map((d) => {
      const t = d.querySelector("dt")!.getBoundingClientRect();
      const v = d.querySelector("dd")!.getBoundingClientRect();
      return { line: d.getAttribute("data-a2ui"), t, v };
    });
    const wrong: string[] = [];
    if (rows.length !== 2) wrong.push(`${rows.length} lines`);
    for (const r of rows) {
      if (Math.abs(r.t.top - r.v.top) > 2) wrong.push(`${r.line}: words not beside the label`);
      if (r.v.left < r.t.right) wrong.push(`${r.line}: words not after the label`);
    }
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].t.top < Math.max(rows[i - 1].t.bottom, rows[i - 1].v.bottom) - 0.5) wrong.push(`${rows[i].line}: beside ${rows[i - 1].line}, not below it`);
      if (Math.abs(rows[i].v.width - rows[0].v.width) > 1) wrong.push(`${rows[i].line}: words ${Math.round(rows[i].v.width)} px wide, ${rows[0].line}'s ${Math.round(rows[0].v.width)} px`);
    }
    return wrong;
  });

/** Confirm the open approval dialog and wait for it to close. */
export async function confirmApproval(page: Page) {
  const dialog = page.getByTestId("approve-confirm");
  await expect(dialog).toBeVisible();
  await page.getByTestId("approve-confirm-button").click();
  await expect(dialog).toBeHidden();
}

/**
 * The draft the specs written before D1.1a used: the packaged Hotel results v2 draft was Hotel results v1 with scenario
 * titles and two copy changes, and is no longer loaded. A spec makes the same draft from version `from` (v1 by
 * default) and gets its number (v5 for Hotel results). Creating a draft opens the inspector, where choosing the packaged
 * draft did not, so the panels are put back as they were: the spec goes on from the state it was written for.
 */
export async function draftFrom(page: Page, from = 1) {
  const lib = page.getByTestId("composition-library");
  const before = { library: await lib.getAttribute("data-library"), inspector: await lib.getAttribute("data-inspector") };
  await chooseVersion(page, from);
  const n = await createDraft(page);
  if (before.inspector !== "open" && (await lib.getAttribute("data-inspector")) === "open") {
    if ((await lib.getAttribute("data-layout")) === "narrow") await page.keyboard.press("Escape");
    else await page.getByTestId("toggle-inspector").click();
    await expect(lib).toHaveAttribute("data-inspector", "closed");
  }
  if (before.library === "open" && (await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  return n;
}

/** The version on screen is `n`, with standing `standing` (draft, sample, device, withdrawn, not-here, private). */
export async function expectVersion(page: Page, n: number, standing: string) {
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", String(n));
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", standing);
}

/** The reference corpus: reference material, reached from the Compositions panel (D1.1a, item 8). */
export async function openCorpus(page: Page) {
  const lib = page.getByTestId("composition-library");
  if ((await page.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await page.getByTestId("seg-compositions").click();
  if ((await lib.getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("open-corpus").click();
  await expect(page.getByTestId("corpus")).toBeVisible();
}
