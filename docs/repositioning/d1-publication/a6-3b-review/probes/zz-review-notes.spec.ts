/**
 * REVIEW-ONLY probe (not part of PR #196). The saver's NOTES (A6.2-D5: "with a note") are said before the download.
 * No test of the pull request pins this (the reviewer's mutant S05 survives its unit and browser tests), so it is
 * observed here in the experimental artifact built from 6c9f2fe: a promotions entry whose composition is no longer
 * here (the saver's "provenance-without-composition" note).
 */
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { WORKSPACE, download, local, openSave, seededCopy } from "./a6-3b";

const OUT = process.env.REVIEW_OBS ?? "/tmp/zz-review-notes.txt";
const note = (line: string) => appendFileSync(OUT, line + "\n");

test("REVIEW notes: a saver note is shown above the Save button, and the file is as the note says", async ({ page }) => {
  test.setTimeout(180_000);
  const pilot = await seededCopy(page, "Pilot copy");
  const key = `${WORKSPACE}project.${pilot.id}.promotions`;
  const record = JSON.parse((await local(page))[key]!) as { data: { promoted: Array<Record<string, unknown>> } };
  record.data.promoted.push({ ...record.data.promoted[0]!, composition: "ghost-composition" });
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, JSON.stringify(record)] as const);
  const dialog = await openSave(page, { card: pilot.id });
  const before = dialog.getByTestId("save-before");
  await expect(before).toBeVisible();
  const text = (await before.innerText()).replace(/\s+/g, " ");
  const order = await page.evaluate(() => !!(document.querySelector('[data-testid="save-before"]')!.compareDocumentPosition(document.querySelector('[data-testid="save-confirm"]')!) & Node.DOCUMENT_POSITION_FOLLOWING));
  note(`saver note shown before the download: "${text}"; precedes the Save button=${order}`);
  expect(text).toContain("ghost-composition");
  const saved = await download(page);
  note(`the file names "ghost-composition": ${saved.text.includes("ghost-composition")}`);
  expect(saved.text.includes("ghost-composition")).toBe(false);
});
