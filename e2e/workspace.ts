/**
 * D1.1a: the experimental Library workspace's own controls, in one place, for the specs written before it.
 *
 * - One version picker (`version-select`) replaces the version radios; it lists every version with its standing.
 * - The segments Compositions, Playground and Agents (`seg-*`) replace the Library, Playground and Corpus
 *   destinations; the reference corpus is reached from the Compositions panel (`open-corpus`).
 * - One primary next action (`[data-primary]`) sits beside the status sentence; its test id names the step
 *   (`create-draft`, `draft-run-checks`, `draft-approve`, `primary-approve-protocol`, `primary-restore`, …).
 * - Approving opens a dialog that names the A2UI version (`approve-confirm`, `approve-confirm-button`).
 * - The sample world (decision 223): Hotel results v1, v3 and v4 and Hotel search v1 and v2 are approved in the
 *   sample; the packaged Hotel results v2 draft is not loaded. A spec that needs a draft makes one from the version
 *   on screen, as a designer does.
 */
import { expect, type Page } from "@playwright/test";

/** Show version `n` of the composition on screen, through the one version picker. */
export async function chooseVersion(page: Page, n: number) {
  await page.getByTestId("version-select").selectOption(String(n));
  await expect(page.getByTestId("version-select")).toHaveValue(String(n));
}

/** Create a draft from the approved version on screen with its primary action; returns the draft's number. */
export async function createDraft(page: Page) {
  const create = page.getByTestId("create-draft");
  await expect(create).toHaveAttribute("data-primary", "true");
  await create.click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  return Number(await page.getByTestId("version-select").inputValue());
}

/** Open the inspector if it is closed. */
export async function showInspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
}

/** Open the Publish panel, the one panel that details a version's standing. */
export async function openPublish(page: Page) {
  await page.getByTestId("version-status").click();
  await expect(page.getByTestId("tabpanel-publish")).toBeVisible();
}

/** Confirm the open approval dialog and wait for it to close. */
export async function confirmApproval(page: Page) {
  const dialog = page.getByTestId("approve-confirm");
  await expect(dialog).toBeVisible();
  await page.getByTestId("approve-confirm-button").click();
  await expect(dialog).toBeHidden();
}
