/**
 * P2b: run an experimental spec in a chosen A2UI version. A Playwright project that sets
 * `metadata: { a2uiVersion: "1.0" }` opens every page of its tests with the workspace's version selector already on
 * 1.0 (the selector's own session key, read when the workspace mounts); any other project leaves the default, 0.9.1.
 * A spec opts in by importing `test` and `expect` from here instead of from @playwright/test; nothing else changes.
 */
import { test as base } from "@playwright/test";

export const A2UI_VERSION_KEY = "composer.experimental.workspace.a2uiVersion";

export const test = base.extend<{ a2uiVersion: string }>({
  a2uiVersion: [
    async ({ page }, use, testInfo) => {
      const v = (testInfo.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
      if (v !== "0.9.1") await page.addInitScript(([k, x]) => sessionStorage.setItem(k, x), [A2UI_VERSION_KEY, v] as const);
      await use(v);
    },
    { auto: true },
  ],
});
export { expect } from "@playwright/test";
