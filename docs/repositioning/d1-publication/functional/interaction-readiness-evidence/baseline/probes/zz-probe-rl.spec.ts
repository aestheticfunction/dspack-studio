/**
 * Exploration only, never committed: RU-RL-1a's race made deterministic (the page's requestAnimationFrame answered on
 * the next microtask), and the focus-stealing concern (a delayed lock while the designer moves focus).
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { asUpload, local, newIds, restoreThroughChooser, seededCopy, storedKeys } from "./a6-3b";

const OBS = "/tmp/claude-0/s/888723837667/scratchpad/logs/probe-rl.jsonl";
const note = (o: Record<string, unknown>) => appendFileSync(OBS, JSON.stringify(o) + "\n");

async function stage(page: Page) {
  const { text } = await seededCopy(page, "Pilot copy", "astryx");
  const before = await storedKeys(page);
  await page.evaluate(() => {
    const w = window as any;
    w.__o = LockManager.prototype.request;
    LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
      if (name === "composer.projects.v1") return Promise.reject(new TypeError("probe"));
      return w.__o.call(this, name, ...rest);
    } as any;
  });
  await restoreThroughChooser(page, asUpload("Pilot copy", text));
  await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => (LockManager.prototype.request = (window as any).__o));
  const [id] = newIds(before, await storedKeys(page));
  await page.getByTestId("import-error-dismiss").click();
  return id!;
}
const active = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "");

test("RL-1a: fast frames, a returned refusal by Enter", async ({ page }, info) => {
  test.skip((info.project.metadata as { a2uiVersion?: string }).a2uiVersion === "1.0", "0.9.1 only");
  test.setTimeout(300_000);
  const id = await stage(page);
  const flows = `composer.project.flows.${id}`;
  await page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)! + " "), flows);
  const finish = page.getByTestId(`restore-finish-${id}`);
  const out: Record<string, number> = {};
  for (const fast of [false, true]) {
    if (fast)
      await page.evaluate(() => {
        (window as any).requestAnimationFrame = (cb: FrameRequestCallback) => (queueMicrotask(() => cb(performance.now())), 0);
      });
    for (let i = 0; i < 10; i++) {
      await finish.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false");
      await expect(page.getByTestId("restore-status")).toContainText("no longer as it was copied");
      await page.waitForTimeout(250);
      const a = (await active(page)).replace(id, "<id>");
      out[`${fast ? "fast" : "normal"}:${a}`] = (out[`${fast ? "fast" : "normal"}:${a}`] ?? 0) + 1;
    }
  }
  note({ p: "rl1a", out });
});

test("steal: a delayed restore lock while the designer moves focus", async ({ page }, info) => {
  test.skip((info.project.metadata as { a2uiVersion?: string }).a2uiVersion === "1.0", "0.9.1 only");
  test.setTimeout(300_000);
  const id = await stage(page);
  const flows = `composer.project.flows.${id}`;
  await page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)! + " "), flows);
  const out: Record<string, string> = {};
  for (const how of ["script", "tab", "none"] as const) {
    await page.evaluate(() => {
      const w = window as any;
      w.__o2 ??= LockManager.prototype.request;
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        if (name.startsWith("composer.experimental.restore.")) return new Promise((r) => setTimeout(r, 1500)).then(() => w.__o2.call(this, name, ...rest));
        return w.__o2.call(this, name, ...rest);
      } as any;
    });
    await page.getByTestId(`restore-finish-${id}`).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "true");
    await page.waitForTimeout(200);
    const during = await active(page);
    if (how === "script") await page.getByTestId("nav-library").focus();
    if (how === "tab") await page.keyboard.press("Tab");
    const moved = await active(page);
    await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false", { timeout: 10_000 });
    await page.waitForTimeout(300);
    out[how] = `during=${during.replace(id, "<id>")} moved=${moved.replace(id, "<id>")} after=${(await active(page)).replace(id, "<id>")}`;
    await page.evaluate(() => (LockManager.prototype.request = (window as any).__o2));
  }
  note({ p: "steal", out });
});
