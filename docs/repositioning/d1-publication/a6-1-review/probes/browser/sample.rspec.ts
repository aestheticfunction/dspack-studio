/**
 * A6.1 independent review: what the Sample says, harvested identically from main's build and the candidate's
 * (TARGET=main|cand), at both A2UI versions, so the two can be compared line for line.
 */
import { expect, test } from "../wt-cand/e2e/a2ui-version";
import { start } from "../wt-cand/e2e/v5";
import { openSample } from "../wt-cand/e2e/workspace";
import { a2ui, harvest, menu, openApproval, readAuthority, save, shot, type Json } from "./lib";

test("R-S-1: the Sample — every composition and version, the Approval panel, and Agents", async ({ page }, info) => {
  const v = a2ui(info);
  const out: Json = { a2ui: v, versions: {} };
  await start(page);
  await openSample(page);
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("check-pill").and(page.locator(':not([data-state="loading"])')).waitFor({ timeout: 30_000 });
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  const items = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="library-item-"]')].map((e) => e.getAttribute("data-testid")!.replace("library-item-", "")));
  out.items = items;
  for (const item of items) {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId(`library-item-${item}`).click();
    await expect(page.getByTestId("version-status")).toBeVisible();
    const m = await menu(page);
    out.versions[item] = { menu: m };
    const options = m.items.filter((i: string | null) => /^version-option-\d+$/.test(i ?? "")).map((i: string) => Number(i.replace("version-option-", "")));
    for (const n of options) {
      const button = page.getByTestId("version-select");
      if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
      await page.getByTestId(`version-option-${n}`).click();
      await expect(button).toHaveAttribute("data-version", String(n));
      await openApproval(page);
      out.versions[item][`v${n}`] = await harvest(page);
    }
  }
  await shot(page, info, "sample");
  out.authority = await readAuthority(page, "composer.experimental.workspace");
  if (out.authority) out.authority = { generation: out.authority.generation, withdrawn: out.authority.withdrawn.length, approvals: (out.authority.approvals ?? []).map((a: Json) => `${a.composition}@${a.version}`).sort() };
  save(info, "sample", out);
});
