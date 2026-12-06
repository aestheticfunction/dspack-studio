/**
 * P2b: run an experimental spec in a chosen A2UI version. A Playwright project that sets
 * `metadata: { a2uiVersion: "1.0" }` opens every page of its tests with the workspace's version selector already on
 * 1.0 (the selector's own session key, read when the workspace mounts); any other project leaves the default, 0.9.1.
 * A spec opts in by importing `test` and `expect` from here instead of from @playwright/test; nothing else changes.
 *
 * Human approval is protocol-specific (independent P2b review): the sample's approvals count at 0.9.1 only, so at
 * 1.0 no agent may use a sample version until a person approves it for 1.0. The journeys at 1.0 assume that person
 * has done so, as they assume at 0.9.1 that the sample's approvals exist. So, once per worker, a person approves
 * the sample's approved versions that agents may use for 1.0 through the real Library: Hotel results v1, v3 and v4
 * and Hotel search v2 (D1.1a, decision 223; Hotel search v1 asks for a private value, so no approval makes it
 * usable). Each goes through the version's primary action, "Approve for A2UI 1.0…", and the dialog that names the
 * version, after the checks the Library runs at 1.0 pass. What that writes to the device's authorization authority
 * (IndexedDB) is what each 1.0 test starts from; nothing else of that visit (no localStorage) is carried over.
 * Drafts a journey approves at 1.0 are approved for 1.0 by that journey, through the UI, as at 0.9.1. The approval
 * itself is tested in composer-p2b.spec.ts.
 */
import { test as base, type BrowserContext } from "@playwright/test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { openSample } from "./workspace";
import { join } from "node:path";

export const A2UI_VERSION_KEY = "composer.experimental.workspace.a2uiVersion";
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

/** The sample's approved versions that agents may use, approved for a further A2UI version by the fixture. */
export const SAMPLE_FOR_AGENTS: ReadonlyArray<readonly [string, number]> = [
  ["hotel-results", 4],
  ["hotel-results", 3],
  ["hotel-results", 1],
  ["hotel-search", 2],
];

/** A person approves the sample's versions for A2UI `v` in the Library, as anyone would. */
export async function approvePackagedFor(context: BrowserContext, v: string, versions: ReadonlyArray<readonly [string, number]> = SAMPLE_FOR_AGENTS) {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(([k, x, d]) => {
    sessionStorage.setItem(k, x);
    localStorage.setItem("composer.experimental.workspace.onboarding", d);
  }, [A2UI_VERSION_KEY, v, DISMISSED] as const);
  await page.goto("/");
  await openSample(page);
  await page.getByTestId("check-pill").and(page.locator(':not([data-state="loading"])')).waitFor({ timeout: 30_000 });
  for (const [composition, version] of versions) {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId(`library-item-${composition}`).click();
    await page.getByTestId("version-select").selectOption(String(version));
    const approve = page.getByTestId("primary-approve-protocol");
    await approve.waitFor({ timeout: 30_000 }).catch(() => {
      throw new Error(`${composition} v${version} cannot be approved for A2UI ${v}: no "Approve for A2UI ${v}…" action`);
    });
    await approve.click();
    await page.getByTestId("approve-confirm-button").click();
    await page.getByTestId("approve-confirm").waitFor({ state: "hidden", timeout: 30_000 });
    await page.getByTestId("version-status").and(page.locator('[data-standing="device"]')).waitFor({ timeout: 30_000 });
  }
  await page.close();
}

export const test = base.extend<{ a2uiVersion: string; packagedApproval: boolean }, { approvedState: string | undefined }>({
  /**
   * Whether a 1.0 test starts from the person's 1.0 approval of packaged Hotel results v1 (above). A spec about a
   * device that has never kept an authorization record (the legacy migration) turns it off: that record existing
   * is exactly what such a test must not assume.
   */
  packagedApproval: [true, { option: true }],
  approvedState: [
    async ({ browser }, use, workerInfo) => {
      const v = (workerInfo.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
      if (v === "0.9.1") return use(undefined);
      const context = await browser.newContext({ ...workerInfo.project.use.contextOptions, baseURL: workerInfo.project.use.baseURL });
      await approvePackagedFor(context, v);
      // Outside test-results: another Playwright run cleaning its output directory must never remove it.
      const path = join(mkdtempSync(join(tmpdir(), "a2ui-approved-")), `approved-${v}-w${workerInfo.workerIndex}.json`);
      await context.storageState({ path, indexedDB: true });
      await context.close();
      // Only the authorization authority is carried: no localStorage, no cookies.
      const state = JSON.parse(readFileSync(path, "utf8")) as { cookies: unknown[]; origins: Array<{ origin: string; localStorage: unknown[]; indexedDB?: unknown[] }> };
      writeFileSync(path, JSON.stringify({ cookies: [], origins: state.origins.map((o) => ({ origin: o.origin, localStorage: [], indexedDB: o.indexedDB ?? [] })) }));
      await use(path);
    },
    { scope: "worker" },
  ],
  storageState: async ({ storageState, approvedState, packagedApproval }, use) => use(packagedApproval && approvedState ? approvedState : storageState),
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
