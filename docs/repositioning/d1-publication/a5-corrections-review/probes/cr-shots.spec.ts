/**
 * A5 CORRECTIONS REVIEW (reviewer's screenshots; not part of the candidate): the states the review cites, at device scale
 * factor 2, A2UI 0.9.1, with the same gate as the probes (cr-gate.ts). Written to CR_SHOTS.
 */
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { cr } from "./cr-gate";
import { openAgents, otherTab, restoreIn, tryIt, twoApproved, version, withdrawIn } from "./a5r-common";

const SHOTS = process.env.CR_SHOTS ?? "/tmp/claude-0/s/061037598912/scratchpad/cr/ev/screenshots";
mkdirSync(SHOTS, { recursive: true });
test.use({ deviceScaleFactor: 2 });
const shot = (page: Page, name: string) => page.getByTestId("agent-simulation").screenshot({ path: `${SHOTS}/${name}-${version()}.png` });
const steps34 = async (page: Page, name: string) => {
  await page.getByTestId("sim-step-fill").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/${name}-${version()}.png` });
};

test.describe("A5 corrections review: screenshots", () => {
  test.beforeEach(async ({ page }) => {
    // Harness correction: 1440 px as in the probes; at 1280 px the Build screen list is not visible.
    await page.setViewportSize({ width: 1440, height: 900 });
    await cr.install(page);
  });

  test("SH1 (N1): a showing's refusal, then an older evaluation's answer, then the revision", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "SH1");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    const c0 = await cr.mark(page);
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).reads - c0.reads, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    const reads = (await cr.state(page)).reads - c0.reads;
    await restoreIn(other);
    await page.waitForTimeout(1500);
    await cr.mode(page, "armed", reads, 0);
    await withdrawIn(other);
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await cr.bcHold(page, true);
    await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await withdrawIn(other);
    await expect.poll(async () => (await cr.state(page)).bcQueued, { timeout: 10_000 }).toBeGreaterThan(0);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("sim-unavailable").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/n1-1a-refusal-box-${version()}.png` });
    await steps34(page, "n1-1-showing-refused");
    await cr.release(page, "all");
    await expect(page.getByTestId("sim-unavailable")).toHaveCount(0, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await steps34(page, "n1-2-older-evaluation-applied");
    await cr.bcHold(page, false);
    await cr.deliver(page);
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(500);
    await page.getByTestId("sim-unavailable").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/n1-3a-refusal-box-again-${version()}.png` });
    await steps34(page, "n1-3-after-the-revision");
    await other.close();
  });

  test("SH2: set aside with an earlier surface and with none; a failed showing; a press on earlier data", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "SH2");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toContainText("Create account");
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible({ timeout: 20_000 });
    await cr.drain(page);
    await page.waitForTimeout(800);
    await page.getByTestId("sim-step-show").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/l12-1-set-aside-with-surface-${version()}.png` });
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-set-aside")).toHaveCount(0);
    await cr.failTx(page, true);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unreadable")).toBeVisible({ timeout: 10_000 });
    await page.getByTestId("sim-unreadable").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/s2-1-could-not-show-${version()}.png` });
    await cr.failTx(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await restoreIn(other);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible({ timeout: 20_000 });
    await cr.drain(page);
    await page.waitForTimeout(800);
    await page.getByTestId("sim-step-show").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/l12-2-set-aside-no-surface-${version()}.png` });
    await shot(page, "l12-2-simulation-whole");
    await other.close();
  });
});
