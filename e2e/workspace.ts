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
import { expect, type FrameLocator, type Page } from "@playwright/test";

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
