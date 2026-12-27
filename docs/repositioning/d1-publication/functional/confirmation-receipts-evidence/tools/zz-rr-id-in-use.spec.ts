// CSA-3 evidence only (not part of any suite): run against negative control d, where an id a receipt holds is not kept from a new example.
// It shows what the page does when the id is in use all the same (CONFIRMATION-SAFETY.md, section 7): refused, saying so; nothing overwritten.
import { test, expect } from "./a2ui-version";
import { sample, sampleDraft, settled } from "./confirmations";
import { draftFrom, showInspector } from "./workspace";

test("the id is in use all the same", async ({ page }) => {
  await sample(page, "1440x900");
  await draftFrom(page, 1);
  await settled(page);
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  await page.getByTestId("edit-example-title").fill("The first one");
  await page.getByTestId("edit-example-title").blur();
  await page.waitForTimeout(300);
  await page.getByTestId("remove-new-example").click();
  await expect(page.getByTestId("receipt-new-example")).toBeVisible();
  await page.getByTestId("add-example").click();
  await page.waitForTimeout(400);
  const ids = async () => JSON.stringify(((await sampleDraft(page)).scenarios as Array<{ id: string; title?: string }>).map((s) => [s.id, s.title ?? null]));
  const before = await ids();
  console.log("after a second Add example, the draft holds:", before);
  await page.getByTestId("receipt-new-example-back").click();
  await expect(page.getByTestId("receipt-new-example-refused")).toBeVisible();
  console.log("Put back says:", await page.getByTestId("receipt-new-example-refused").innerText());
  console.log("the draft is unchanged:", (await ids()) === before, "; the receipt stays:", await page.getByTestId("receipt-new-example").isVisible(), "; Put back can be pressed again:", await page.getByTestId("receipt-new-example-back").isEnabled());
  // With the other example gone, it returns under its own id, as it was.
  const other = page.locator('[data-testid="examples-list"] [data-testid="remove-new-example"]');
  await other.click();
  await page.waitForTimeout(300);
  await page.getByTestId("receipt-new-example-back").first().click();
  await page.waitForTimeout(400);
  console.log("with that example removed, Put back gives:", await ids());
});
