// Shared by this increment's probes: the interaction-readiness spec's own helpers, copied (they are not exported there).
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect } from "/home/user/dspack-studio/e2e/a2ui-version";
import { newProject, screen, seed, start } from "/home/user/dspack-studio/e2e/v5";
import { showInspector } from "/home/user/dspack-studio/e2e/workspace";
export { newProject, start } from "/home/user/dspack-studio/e2e/v5";
export { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
export const note = (o: Record<string, unknown>) => { if (process.env.IS_OBS) appendFileSync(process.env.IS_OBS, JSON.stringify(o) + "\n"); };
export const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => { const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done()); step(k); }), n);
  await page.waitForTimeout(40);
};
export async function converted(page: Page, name: string) {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx")] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(page.getByTestId("data-fields")).toBeVisible();
  return id;
}
export async function addState(page: Page, name: string) {
  const b = page.getByTestId("state-new");
  await b.scrollIntoViewIfNeeded();
  await b.click();
  await page.getByTestId("state-new-name").fill(name);
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId(`state-row-${name}`)).toBeVisible();
  await expect(page.getByTestId("state-new-panel")).toHaveCount(0);
}
export const selectState = (page: Page, id: string) => page.getByTestId(`state-row-${id}`).evaluate((e) => (e as HTMLElement).click());
