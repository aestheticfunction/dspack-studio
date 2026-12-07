/**
 * Approval withdrawal on this device (decision 34), in the experimental Library: withdraw an approval without
 * changing its definition, see that nothing uses it and nothing stands in for it, survive a reload, follow
 * another tab, and restore it only by an explicit decision with checks that pass now. Agent-free.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import type { Page } from "@playwright/test";
import { chooseVersion, createDraft, openSample, openVersionMenu } from "./workspace";

const NS = "composer.experimental.workspace.";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function openLibrary(page: Page) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  await page.goto("/");
  await openSample(page);
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
/** The authorization authority's record (IndexedDB, safeguards R1). */
const authority = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<any>((resolve, reject) => {
        const open = indexedDB.open("composer.experimental.workspace", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("authority");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("authority").objectStore("authority").get("authorization");
          get.onsuccess = () => resolve(get.result ?? null);
          get.onerror = () => reject(get.error);
        };
      }),
  );
const storage = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
/** D1.1a: a version's approval, its withdrawal and its restoration are in the one panel that details its standing. */
async function inspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("tab-publish").click();
}
/** The version on screen is withdrawn: its status sentence and its standing say so. */
const isWithdrawnShown = async (page: Page, version: number) => {
  await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", String(version));
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
  await expect(page.getByTestId("version-status")).toHaveText("Approval withdrawn on this device");
};
async function withdraw(page: Page) {
  await inspector(page);
  await page.getByTestId("withdraw").click();
  await page.getByTestId("withdraw-confirm-button").click();
  await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
}

test.describe("approval withdrawal", () => {
  test("withdrawing a packaged approval changes no definition: nothing is shown from it, no other version stands in, and a reload keeps it withdrawn", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await chooseVersion(page, 1);
    await ready(page);
    await inspector(page);
    await page.getByTestId("withdraw").click();
    const confirm = page.getByTestId("withdraw-confirm");
    await expect(confirm).toContainText("v1 stays exactly as it is: its definition and its recorded checks do not change.");
    await expect(confirm).toContainText("No other version is used in its place.");
    // D1.1a (item 4): a sample approval is named as one, never as "packaged".
    await expect(confirm).toContainText("It was approved in the sample: it is withdrawn on this device only, by a local record.");
    await expect(page.getByRole("button", { name: "Keep it approved" })).toBeFocused();
    const evidence = (await storage(page))[`${NS}approvals`];
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Approval of v1 withdrawn on this device. v1 itself is unchanged");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await expect(page.getByTestId("refusal")).toContainText("Approval withdrawn on this device");
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "withdrawn");
    // The previous screen is kept for comparison only, not interactive.
    await expect(page.getByTestId("kept-instance").locator("summary")).toContainText("not interactive");
    await isWithdrawnShown(page, 1);
    // Another example: still nothing shown from v1, and the draft is not used in its place.
    await page.getByTestId("scenario-two").click();
    await ready(page);
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    const stored = await storage(page);
    const record = (await authority(page)).withdrawn;
    expect(record).toEqual([{ composition: "hotel-results", version: 1, compositionSha256: expect.stringMatching(/^[0-9a-f]{64}$/), origin: "packaged", generation: 1, withdrawnAt: expect.any(String) }]);
    expect(stored[`${NS}approvals`]).toBe(evidence);
    expect(stored[`${NS}versions`]).toBeUndefined();
    await page.reload();
    await ready(page);
    await chooseVersion(page, 1);
    await ready(page);
    await isWithdrawnShown(page, 1);
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  });

  test("restoring is an explicit decision that runs the checks now; a reload keeps it restored", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    await chooseVersion(page, 1);
    await withdraw(page);
    await page.getByTestId("refusal-restore").click();
    const confirm = page.getByTestId("restore-confirm");
    await expect(confirm).toContainText("Its checks run again now; it is restored only if every example behaves as expected.");
    await page.getByTestId("restore-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Approval of v1 restored on this device: its checks pass now.");
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
    await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
    await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn");
    expect((await authority(page)).withdrawn).toEqual([]);
    expect((await authority(page)).history).toEqual([expect.objectContaining({ composition: "hotel-results", version: 1, withdrawnGeneration: 1, restoredGeneration: 2 })]);
    await page.reload();
    await ready(page);
    await chooseVersion(page, 1);
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
  });

  test("a version approved on this device can be withdrawn; the earlier approved version is not selected in its place", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLibrary(page);
    // D1.1a: the designer's own draft from v4 (the sample world has no packaged draft), checked and approved.
    expect(await createDraft(page)).toBe(5);
    await inspector(page);
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass");
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await withdraw(page);
    await expect(page.getByTestId("withdraw-confirm")).toHaveCount(0);
    const record = (await authority(page)).withdrawn;
    expect(record).toEqual([expect.objectContaining({ composition: "hotel-results", version: 5, origin: "device" })]);
    // The device's approved definition is still recorded, unchanged.
    expect(JSON.parse((await storage(page))[`${NS}versions`]!).data.approved.map((c: { version: number; status: string }) => `${c.version}:${c.status}`)).toEqual(["5:approved"]);
    await page.reload();
    await ready(page);
    // Opening the composition selects v5, withdrawn, as it is: v4 is not silently used instead.
    await isWithdrawnShown(page, 5);
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    // v4 keeps its own approval.
    await chooseVersion(page, 4);
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
  });

  test("another tab on this device follows a withdrawal at once", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const a = await context.newPage();
    const b = await context.newPage();
    await openLibrary(a);
    await openLibrary(b);
    await chooseVersion(a, 1);
    await chooseVersion(b, 1);
    await ready(b);
    await expect(b.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
    await withdraw(a);
    await expect(b.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await isWithdrawnShown(b, 1);
    await context.close();
  });

  test("a withdrawn version is said to be withdrawn once per surface, never that it stays approved; at 390 px its label does not run under the view controls", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLibrary(page);
    await chooseVersion(page, 1);
    await ready(page);
    await withdraw(page);
    await page.keyboard.press("Escape");
    // D1.1a: the status sentence says it once, in the version bar, clear of every other control there.
    await isWithdrawnShown(page, 1);
    const overlap = await page.evaluate(() => {
      const box = (el: Element) => el.getBoundingClientRect();
      const status = box(document.querySelector('[data-testid="version-status"]')!);
      const others = [...document.querySelectorAll(".cl-vbar button, .cl-vbar select, .cl-toolbar button")].filter((e) => e.getAttribute("data-testid") !== "version-status" && e.getClientRects().length).map(box);
      return others.filter((b) => status.left < b.right - 0.5 && b.left < status.right - 0.5 && status.top < b.bottom - 0.5 && b.top < status.bottom - 0.5).length;
    });
    expect(overlap).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // The picker carries the standing on v1's row; the other versions keep theirs.
    await openVersionMenu(page);
    await expect(page.getByTestId("version-menu").getByRole("menuitemradio").filter({ hasText: "Approval withdrawn" }).locator(".cl-vmenu__v")).toHaveText(["v1"]);
    await page.keyboard.press("Escape");
    await inspector(page);
    const versions = page.getByTestId("versions");
    await expect(versions).toContainText("v1 Approval withdrawn (shown)");
    // The inspector's Versions section states it once, and offers the next action.
    await expect(page.getByTestId("approval-withdrawn")).not.toContainText("withdrawn");
    await expect(page.getByTestId("approval-withdrawn").getByTestId("restore")).toBeVisible();
    await expect(page.getByTestId("composition-library")).not.toContainText("v1 stays approved");
    await expect(page.getByTestId("composition-library")).not.toContainText("Approved · withdrawn");
  });

  for (const [w, h] of [
    [1280, 800],
    [390, 844],
  ] as const)
    test(`axe at ${w} px: the withdrawal confirmation and a withdrawn version, with no exceptions`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await openLibrary(page);
      await chooseVersion(page, 1);
      await inspector(page);
      await page.getByTestId("withdraw").click();
      const c = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(c.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.getByTestId("withdraw-confirm-button").click();
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      const d = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(d.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});
