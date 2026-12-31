/**
 * This review's own look at a sheet as its rater meets it: the 116-screen sheet made from the untouched checkout (synthetic),
 * opened from the disk with every request that is not a file recorded and refused. SHEET_DIR is stage-b/usefulness.
 */
import { join } from "node:path";
import { expect, test } from "@playwright/test";

test("opens from the disk with no request off it, shows codes and no arm, and saves what it was given", async ({ page, context }) => {
  const off: string[] = [];
  await context.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith("file:")) return route.continue();
    off.push(url);
    return route.abort();
  });
  page.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) off.push(r.url()); });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`file://${join(process.env.SHEET_DIR!, "index.html")}`);
  const cases = await page.evaluate(() => (window as any).SHEET.cases.map((c: any) => ({ code: c.code, asks: c.asks })));
  expect(cases.length).toBe(116);
  const seen: string[] = [];
  for (let i = 0; i < 12; i++) {
    await expect(page.getByText(`Screen ${i + 1} of ${cases.length}`)).toBeVisible();
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/claude|haiku|sonnet|anthropic|baseline|\bH[012]\b|repetition|\bUSD spent\b/i);
    expect(text).toContain(cases[i].code);
    seen.push(cases[i].code);
    await expect(page.locator("[data-a2ui-surface]").first()).toBeVisible();
    await page.getByRole("navigation", { name: "Screens" }).getByRole("button", { name: "Next" }).click();
  }
  console.log(`codes shown in the sheet's own order: ${seen.join(" ")}`);
  console.log(`document.title: ${await page.title()}; localStorage keys: ${await page.evaluate(() => JSON.stringify(Object.keys(localStorage)))}`);
  console.log(`requests off the disk: ${off.length} ${JSON.stringify(off.slice(0, 5))}`);
  expect(off).toEqual([]);
  expect(errors).toEqual([]);
});
