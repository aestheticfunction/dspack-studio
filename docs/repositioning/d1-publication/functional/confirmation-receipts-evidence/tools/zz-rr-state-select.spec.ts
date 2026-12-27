// CSA-3 evidence only (not part of any suite): RR-N1. An example's State field, in the Examples editor, does not keep a choice.
import { test, expect } from "./a2ui-version";
import { sample, sampleDraft, settled, toStates } from "./confirmations";
import { draftFrom, showInspector } from "./workspace";

test("RR-N1: what an example's State field keeps", async ({ page }) => {
  await sample(page, "1440x900");
  await draftFrom(page, 1);
  await settled(page);
  await toStates(page);
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill("quiet");
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId("state-row-quiet")).toBeVisible();
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("example-two").click();
  console.log("the field's choices:", JSON.stringify(await page.getByTestId("example-state").locator("option").evaluateAll((a) => a.map((o) => (o as HTMLOptionElement).value))));
  for (const v of ["quiet", "empty", "confirm"]) {
    await page.getByTestId("example-state").selectOption(v);
    await page.waitForTimeout(600);
    const two = ((await sampleDraft(page)).scenarios as Array<{ id: string; state?: string }>).find((s) => s.id === "two")!;
    console.log(`chosen "${v}": the field shows ${JSON.stringify(await page.getByTestId("example-state").inputValue())}; the stored example's state is ${JSON.stringify(two.state ?? null)}; refusals shown: ${JSON.stringify(await page.locator(".cl-field__error").allInnerTexts())}`);
  }
});
