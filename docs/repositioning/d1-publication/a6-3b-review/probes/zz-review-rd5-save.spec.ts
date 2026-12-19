/**
 * REVIEW-ONLY probe (not part of PR #196). RD-5 through Save a copy, in the experimental artifact built from 6c9f2fe.
 *
 * A project restored from a copy holds a block-made draft ("records-table") with block items to resolve.
 *   C  Control: in the restored project the draft is not offered approval (R12).
 *   1  The restored project's promotions record is lost (that one key removed, outside the product). RD-5: the draft
 *      is held; approval is not offered.
 *   2  Save a copy of that project: what does the dialog say before the download, and what is in the file?
 *   3  Restore that copy: is the draft offered approval, and does a person's approval go through?
 *   M  Comparison: the same record made unreadable (malformed) instead of removed: does Save a copy stop?
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { confirmApproval } from "./workspace";
import { FIXTURE, WORKSPACE, asUpload, closeArrived, download, listedIds, local, openSave, restoreThroughChooser, seededCopy, toProjects } from "./a6-3b";

const OUT = process.env.REVIEW_OBS ?? "/tmp/zz-review-rd5-save.txt";
const SHOTS = process.env.REVIEW_SHOTS ?? "/tmp";
const note = (line: string) => appendFileSync(OUT, line + "\n");
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
async function primaryOf(page: Page): Promise<string> {
  const primary = page.locator('.cl-vbar [data-primary="true"]');
  await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
  return (await primary.getAttribute("data-testid")) ?? "";
}
async function restore(page: Page, name: string, text: unknown) {
  await toProjects(page);
  const was = await listedIds(page);
  await restoreThroughChooser(page, asUpload(name, text));
  await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
  const arrived = oneLine(await page.getByTestId("what-arrived").innerText());
  const added = (await listedIds(page)).filter((x) => !was.includes(x));
  expect(added).toHaveLength(1);
  await closeArrived(page);
  return { id: added[0]!, arrived };
}
async function openProject(page: Page, id: string) {
  await toProjects(page);
  await page.getByTestId(`project-open-${id}`).click();
}

test("REVIEW RD-5 through Save a copy: a restored project that lost its block information is saved and restored without its gate", async ({ page }) => {
  test.setTimeout(300_000);
  const { promoted } = FIXTURE.shadcn.ids;
  const pilot = await seededCopy(page, "Pilot copy");
  const first = await restore(page, "Pilot copy", pilot.text);
  note(`first restore: What arrived mentions block items=${/came from a block/.test(first.arrived)}`);

  // C: the gate holds in the restored project.
  await openProject(page, first.id);
  await openComposition(page, promoted);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  note(`C  restored project, record present: primary control="${await primaryOf(page)}"`);

  // 1: the promotions record of the restored project is lost.
  const key = `${WORKSPACE}project.${first.id}.promotions`;
  expect((await local(page))[key]).toBeTruthy();
  await page.evaluate((k) => localStorage.removeItem(k), key);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await openComposition(page, promoted);
  const held = await primaryOf(page);
  note(`1  restored project, record lost: primary control="${held}" (RD-5 holds it when this is not draft-approve)`);
  const said = await page.getByText(/block information can’t be read/).count();
  note(`1  the page says the block information can’t be read: ${said > 0}`);
  expect(held).not.toBe("draft-approve");

  // 2: Save a copy of it.
  const dialog = await openSave(page, "chip");
  const state = (await dialog.getByTestId("save-ready").count()) ? "ready" : (await dialog.getByTestId("save-blocked").count()) ? "blocked" : "other";
  note(`2  Save a copy dialog state="${state}"; "Before you save" shown=${(await dialog.getByTestId("save-before").count()) > 0}`);
  note(`2  dialog text: ${oneLine(await dialog.innerText())}`);
  await page.screenshot({ path: `${SHOTS}/rd5-save-dialog-record-lost.png` });
  expect(state).toBe("ready");
  const saved = await download(page);
  const file = JSON.parse(saved.text) as { compositions?: { items?: Array<{ composition: string; promotedFrom?: unknown }> } };
  const item = file.compositions?.items?.find((i) => i.composition === promoted);
  const original = (JSON.parse(JSON.stringify(pilot.text)) as typeof file | string);
  const originalItem = (typeof original === "string" ? (JSON.parse(original) as typeof file) : original).compositions?.items?.find((i) => i.composition === promoted);
  note(`2  the original copy's "${promoted}" item carries promotedFrom=${originalItem?.promotedFrom !== undefined}; the copy saved after the loss carries promotedFrom=${item?.promotedFrom !== undefined}`);
  await page.keyboard.press("Escape");

  // 3: restore that copy.
  const second = await restore(page, "Pilot copy", JSON.parse(saved.text));
  note(`3  second restore: What arrived mentions block items=${/came from a block/.test(second.arrived)}`);
  note(`3  second restore: stored promotions record=${(await local(page))[`${WORKSPACE}project.${second.id}.promotions`]}`);
  await openProject(page, second.id);
  await openComposition(page, promoted);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
  const offered = await primaryOf(page);
  note(`3  re-restored project: primary control="${offered}"`);
  if (offered === "draft-approve") {
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    note(`3  a person's approval of the block-made draft went through: standing="${await page.getByTestId("version-status").getAttribute("data-standing")}", status text="${oneLine(await page.getByTestId("version-status").innerText())}"`);
    await page.screenshot({ path: `${SHOTS}/rd5-re-restored-approved.png` });
  }

  // M: comparison. The first restored project's record written back malformed: Save a copy stops.
  await page.evaluate((k) => localStorage.setItem(k, "{not json"), key);
  await openProject(page, first.id);
  const blocked = await openSave(page, "chip");
  const mstate = (await blocked.getByTestId("save-ready").count()) ? "ready" : (await blocked.getByTestId("save-blocked").count()) ? "blocked" : "other";
  note(`M  the same record malformed instead of lost: Save a copy dialog state="${mstate}"`);
  if (mstate === "blocked") note(`M  it says: ${oneLine(await blocked.getByTestId("save-blocked-alert").innerText())}`);
});
