/**
 * Cross-tab authorization integrity (safeguards R1, R2), in two real tabs of one browser profile.
 *
 * Failing-first: each test below failed on the record-writing code before R1. That code wrote the
 * authorization record from each tab's in-memory copy, so one tab could erase another tab's withdrawal, which
 * then came back as an approval after a reload.
 */
import { expect, test } from "./a2ui-version";
import type { BrowserContext, Page } from "@playwright/test";
import { chooseVersion, createDraft, openSample } from "./workspace";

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
const shot = async (page: Page, name: string) => {
  if (process.env.SAFEGUARD_SHOTS) await page.screenshot({ path: `docs/repositioning/m1/safeguards/${name}.png` });
};
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
/** D1.1a: approval, withdrawal and what agents get are in the one panel that details a version's standing. */
async function inspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("tab-publish").click();
}
async function choose(page: Page, composition: string) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-compositions").click();
  await page.getByTestId(`library-item-${composition}`).click();
  await ready(page);
}
async function startWithdraw(page: Page) {
  await inspector(page);
  await page.getByTestId("withdraw").click();
  await expect(page.getByTestId("withdraw-confirm-button")).toBeVisible();
}
async function twoTabs(browser: import("@playwright/test").Browser): Promise<{ context: BrowserContext; a: Page; b: Page }> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const a = await context.newPage();
  const b = await context.newPage();
  await openLibrary(a);
  await openLibrary(b);
  return { context, a, b };
}

test.describe("cross-tab authorization integrity", () => {
  test("reproduced: a withdrawal made in another tab is not erased by this tab's next withdrawal, and stays withdrawn after a reload", async ({ browser }) => {
    const { context, a, b } = await twoTabs(browser);
    // Tab A opened before tab B approved anything.
    await choose(a, "hotel-search");
    // Tab B makes a draft of Hotel results (v5, D1.1a sample world), approves it on this device, then withdraws it.
    expect(await createDraft(b)).toBe(5);
    await inspector(b);
    await b.getByTestId("draft-run-checks").click();
    await expect(b.getByTestId("version-status")).toHaveAttribute("data-checks", "pass");
    await b.getByTestId("draft-approve").click();
    await b.getByTestId("approve-confirm-button").click();
    await expect(b.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await startWithdraw(b);
    await b.getByTestId("withdraw-confirm-button").click();
    await expect(b.getByTestId("approval-withdrawn")).toBeVisible();
    // Tab A, which never saw that version approved, withdraws Hotel search v2.
    await startWithdraw(a);
    await a.getByTestId("withdraw-confirm-button").click();
    await expect(a.getByTestId("approval-withdrawn")).toBeVisible();
    // After a reload, both withdrawals hold: Hotel results v5 did not come back as approved.
    await a.reload();
    await ready(a);
    await choose(a, "hotel-results");
    await expect(a.getByTestId("version-select")).toHaveAttribute("data-version", "5");
    await expect(a.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    await expect(a.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await choose(a, "hotel-search");
    await expect(a.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await context.close();
  });

  test("concurrent withdrawals in two tabs are both kept", async ({ browser }) => {
    const { context, a, b } = await twoTabs(browser);
    await choose(a, "hotel-search");
    await chooseVersion(b, 1);
    await ready(b);
    await startWithdraw(a);
    await startWithdraw(b);
    // Both confirmations at once.
    await Promise.all([a.getByTestId("withdraw-confirm-button").click(), b.getByTestId("withdraw-confirm-button").click()]);
    await expect(a.getByTestId("approval-withdrawn")).toBeVisible();
    await expect(b.getByTestId("approval-withdrawn")).toBeVisible();
    for (const page of [a, b]) {
      await page.reload();
      await ready(page);
      await choose(page, "hotel-search");
      await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
      await choose(page, "hotel-results");
      await chooseVersion(page, 1);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    }
    await context.close();
  });

  test("a restoration in another tab does not authorize this tab until it runs its own checks", async ({ browser }) => {
    const { context, a, b } = await twoTabs(browser);
    for (const page of [a, b]) {
      await chooseVersion(page, 1);
      await ready(page);
    }
    await startWithdraw(a);
    await a.getByTestId("withdraw-confirm-button").click();
    await expect(b.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    // Tab A restores, with its own passing checks.
    await a.getByTestId("refusal-restore").click();
    await a.getByTestId("restore-confirm-button").click();
    await expect(a.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
    // Tab B is told, and stays refused until it checks here.
    await expect(b.getByTestId("restored-elsewhere")).toBeVisible();
    await expect(b.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await b.getByTestId("restored-elsewhere-check").click();
    await expect(b.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
    await context.close();
  });
});

test.describe("agent eligibility (R4)", () => {
  test("one gate in the inspector: Hotel search v1 asks for a private value, Hotel results v1 is eligible, a withdrawal makes it ineligible at once; none of it is publication", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary(page);
    await choose(page, "hotel-search");
    // D1.1a: Hotel search opens on v2; v1 is the historical version that asks for the private member number.
    await chooseVersion(page, 1);
    await ready(page);
    await inspector(page);
    const gate = page.getByTestId("agent-eligibility");
    await expect(gate).toHaveAttribute("data-eligible", "false");
    // R22 (D1.1a): a private value is never offered to agents, masked or not, so the words never teach masking the
    // field as the way to agents.
    await expect(gate).toContainText("Not usable by agents: it asks for a private value.");
    await expect(page.getByTestId("agent-eligibility-reasons")).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
    await expect(gate).not.toContainText("safety update");
    // Each rule with its source: the authority's is never taught as "hide the field".
    await expect(page.getByTestId("agent-eligibility-private")).toHaveText("A version that doesn’t ask for a private value can be offered to agents.");
    // Still previewed in the Library: the historical version is unchanged and usable here.
    await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
    // Technical identities are one disclosure deeper.
    await expect(page.getByTestId("agent-eligibility-technical")).not.toHaveAttribute("open", "");
    await gate.scrollIntoViewIfNeeded();
    await shot(page, "01-needs-safety-update");
    await choose(page, "hotel-results");
    await chooseVersion(page, 1);
    await ready(page);
    await inspector(page);
    await expect(gate).toHaveAttribute("data-eligible", "true");
    await expect(gate).toContainText("Not published");
    await page.getByTestId("agent-eligibility-technical").locator("summary").click();
    await expect(page.getByTestId("agent-eligibility-technical")).toContainText("generation 0");
    await gate.scrollIntoViewIfNeeded();
    await shot(page, "02-eligible");
    await startWithdraw(page);
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(gate).toHaveAttribute("data-eligible", "false");
    await expect(page.getByTestId("agent-eligibility-reasons")).toContainText("Its approval is withdrawn on this device.");
  });

  test("restored in another tab: said in this tab, which stays ineligible until its own checks pass", async ({ browser }) => {
    const { context, a, b } = await twoTabs(browser);
    for (const page of [a, b]) {
      await chooseVersion(page, 1);
      await ready(page);
    }
    await startWithdraw(a);
    await a.getByTestId("withdraw-confirm-button").click();
    await a.getByTestId("refusal-restore").click();
    await a.getByTestId("restore-confirm-button").click();
    await expect(b.getByTestId("restored-elsewhere")).toBeVisible();
    await inspector(b);
    await expect(b.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    await expect(b.getByTestId("agent-eligibility-reasons")).toContainText("Run its checks here.");
    await shot(b, "03-restored-elsewhere");
    await b.getByTestId("restored-elsewhere-check").click();
    await expect(b.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true", { timeout: 20_000 });
    await context.close();
  });
});

test.describe("legacy authorization migration (finding 1)", () => {
  // A device that has never kept a version-2 authorization record: at 1.0, without the packaged approval's record.
  test.use({ packagedApproval: false });
  const LEGACY = "composer.experimental.workspace.authorization";
  async function withLegacy(page: Page, value: string) {
    await page.addInitScript(([k, v]) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(k as string, v as string);
        sessionStorage.setItem("seeded", "1");
      }
    }, [LEGACY, value]);
    await openLibrary(page);
  }

  test("an unreadable earlier record is never read as 'nothing withdrawn': every approval is blocked, it is said, and the record is kept as it is", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await withLegacy(page, "{not json");
    await chooseVersion(page, 1);
    await ready(page);
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await inspector(page);
    await expect(page.getByTestId("authority-unreadable")).toContainText("cannot be used");
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    expect(await page.evaluate((k) => localStorage.getItem(k), LEGACY)).toBe("{not json");
  });

  test("a readable earlier record migrates with every withdrawal kept, and is left in place as evidence", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const v1 = JSON.stringify({ schema: "composer.experimental.workspace/authorization", version: 1, data: { withdrawn: [{ composition: "hotel-results", version: 1, compositionSha256: "0".repeat(64), origin: "packaged" }] } });
    await withLegacy(page, v1);
    // The legacy entry's hash is not this definition's, yet it applies: legacy withdrawals match by version.
    await chooseVersion(page, 1);
    await ready(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
    await expect(page.getByTestId("authority-unreadable")).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), LEGACY)).toBe(v1);
  });
});

