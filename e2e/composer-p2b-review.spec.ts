/**
 * Regression targets from the independent P2b review of PR #152 (reviewed head ec44df4), in the experimental build.
 *
 * - N1, N1b and N4: a person approves each A2UI version separately. Hotel results v1 was approved at 0.9.1; at 1.0
 *   its checks pass, and that is evidence, not approval, until a person approves it for 1.0. The labels say which.
 * - Withdrawal applies in every version; a restoration approves the version it is made in.
 * - N2: at 320, 390 and 768 px, and on a desktop, every workspace destination is wholly visible and is the element
 *   under its own centre, so a pointer reaches it without any scrolling; the version selector sits on its own row
 *   on a phone. The page never scrolls sideways.
 * - N3: switching versions by keyboard keeps focus on the selector and says, visibly and to assistive technology,
 *   what was reset and what approval needs.
 * - B1: with reduced motion the native Spinner and Skeleton do not animate, measured from computed styles, never
 *   from a screenshot with animation frozen; without it they do.
 */
import { expect, test, type Page } from "@playwright/test";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });

async function open(page: Page, version: "0.9.1" | "1.0" = "0.9.1") {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
  if (version !== "0.9.1") await page.addInitScript((v) => sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v), version);
  await page.goto("/");
  await page.getByTestId("nav-library").click();
  await ready(page);
}
const ready = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
const select = (page: Page) => page.getByTestId("a2ui-version-select");
async function switchTo(page: Page, v: "0.9.1" | "1.0") {
  await select(page).selectOption(v);
  await ready(page);
  await expect(select(page)).toHaveValue(v);
}
async function inspector(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("tab-design").click();
}
/** v1's status as the version control beside the title says it, whichever panel is open. */
const v1 = (page: Page) => page.locator(".cl-seg__opt").first();
/** The same status in the Compositions list. */
const listed = (page: Page) => page.getByTestId("library-item-hotel-results").locator(".cl-badge").first();

test.describe("approval is protocol-specific (N1, N1b, N4)", () => {
  test("at 1.0 a passing check does not approve; a person approves v1 for 1.0, and its 0.9.1 approval is unchanged", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await expect(listed(page)).toHaveText("v1 · Approved for 0.9.1 only");
    await expect(v1(page)).toHaveText("v1 Approved for 0.9.1 only");
    await inspector(page);
    const gate = page.getByTestId("agent-eligibility");
    await expect(gate).toHaveAttribute("data-eligible", "false");
    await expect(page.getByTestId("agent-eligibility-reasons")).toHaveText("A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it.");
    await expect(page.getByTestId("device-record")).toContainText("at A2UI 1.0");
    await expect(page.getByTestId("device-record")).toContainText("Checks are evidence only.");
    await expect(page.getByTestId("protocol-approval")).toContainText("v1 is approved for A2UI 0.9.1; that approval does not carry over.");
    await page.getByTestId("approve-protocol").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("v1 is approved for A2UI 1.0 on this device. Its approval in any other A2UI version is unchanged.");
    await expect(gate).toHaveAttribute("data-eligible", "true");
    await expect(v1(page)).toHaveText("v1 Approved");
    await expect(listed(page)).toHaveText("v1 · Approved");
    await expect(page.getByTestId("approve-protocol")).toHaveCount(0);
    await page.getByTestId("agent-eligibility-technical").locator("summary").click();
    await expect(page.getByTestId("protocol-approval-id")).toHaveText(/^hotel-results@1#[0-9a-f]{12} A2UI 1\.0 g0$/);
    // At 0.9.1 the packaged approval stands as it did, and the check records of both versions coexist.
    await switchTo(page, "0.9.1");
    await expect(v1(page)).toHaveText("v1 Approved");
    const records = (await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.approvals"))) ?? "";
    expect(records).toContain('"messageVersion":"0.9.1"');
    expect(records).toContain('"messageVersion":"1.0"');
  });

  test("withdrawn at 1.0, it is withdrawn at 0.9.1 too; restored at 1.0, 0.9.1 needs a person's approval again", async ({ page }) => {
    await open(page, "1.0");
    await page.getByTestId("library-item-hotel-results").click();
    await inspector(page);
    await page.getByTestId("approve-protocol").click();
    await expect(v1(page)).toHaveText("v1 Approved");
    await page.getByTestId("withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    await expect(v1(page)).toHaveText("v1 Withdrawn");
    await switchTo(page, "0.9.1");
    await expect(v1(page)).toHaveText("v1 Withdrawn");
    await switchTo(page, "1.0");
    await inspector(page);
    await page.getByTestId("refusal-restore").click();
    await page.getByTestId("restore-confirm-button").click();
    await expect(page.getByTestId("authoring-notice")).toContainText("Approval of v1 restored on this device: its checks pass now. It is approved for A2UI 1.0;");
    await expect(v1(page)).toHaveText("v1 Approved");
    await switchTo(page, "0.9.1");
    await expect(v1(page)).toHaveText("v1 Approved for 1.0 only");
    await inspector(page);
    await expect(page.getByTestId("agent-eligibility-reasons")).toHaveText("Its approval for A2UI 0.9.1 ended when it was withdrawn. A person must approve it for A2UI 0.9.1 again.");
    await page.getByTestId("approve-protocol").click();
    await expect(v1(page)).toHaveText("v1 Approved");
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true");
  });
});

test.describe("workspace navigation at every width (N2)", () => {
  for (const width of [320, 390, 768, 1280]) {
    test(`${width} px: every destination is whole, under its own centre, and reachable by pointer without scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(page);
      const narrow = width <= 720;
      for (const dest of ["library", "playground", "corpus"] as const) {
        const b = page.getByTestId(`dest-${dest}`);
        const geometry = await b.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const group = el.parentElement!.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height, groupLeft: group.left, groupRight: group.right, inner: window.innerWidth, hit: !!hit && (hit === el || el.contains(hit)), whole: el.scrollWidth <= el.clientWidth, cx, cy };
        });
        expect(geometry.left, `${dest} left`).toBeGreaterThanOrEqual(0);
        expect(geometry.right, `${dest} right`).toBeLessThanOrEqual(geometry.inner);
        expect(geometry.left, `${dest} inside its group`).toBeGreaterThanOrEqual(geometry.groupLeft - 0.5);
        expect(geometry.right, `${dest} inside its group`).toBeLessThanOrEqual(geometry.groupRight + 0.5);
        expect(geometry.hit, `${dest} is the element under its centre`).toBe(true);
        expect(geometry.whole, `${dest} label is whole`).toBe(true);
        if (narrow) expect(geometry.height, `${dest} target`).toBeGreaterThanOrEqual(44);
        // A pointer at its centre, with no scrolling first: the destination opens, and says so.
        const scrollX = await page.evaluate(() => window.scrollX);
        await page.mouse.click(geometry.cx, geometry.cy);
        await expect(b).toHaveAttribute("aria-current", "page");
        expect(await page.evaluate(() => window.scrollX)).toBe(scrollX);
        await expect(page.getByTestId("dest-library").locator("..").locator('[aria-current="page"]')).toHaveCount(1);
      }
      const sel = await select(page).boundingBox();
      const dest = await page.getByTestId("dest-library").boundingBox();
      expect(sel && dest).toBeTruthy();
      expect(sel!.x).toBeGreaterThanOrEqual(0);
      expect(sel!.x + sel!.width).toBeLessThanOrEqual(width);
      if (narrow) {
        // Stacked: the selector on its own row below the destinations, at a 44 px target.
        expect(sel!.y).toBeGreaterThanOrEqual(dest!.y + dest!.height - 1);
        expect(sel!.height).toBeGreaterThanOrEqual(44);
      } else if (width < 900) {
        // A tablet: 44 px targets, the selector beside the destinations or wrapped below them, never over them.
        expect(sel!.height).toBeGreaterThanOrEqual(44);
        expect(sel!.y >= dest!.y + dest!.height - 1 || Math.abs(sel!.y - dest!.y) < 4).toBe(true);
      } else {
        // The desktop hierarchy: one row.
        expect(Math.abs(sel!.y + sel!.height / 2 - (dest!.y + dest!.height / 2))).toBeLessThan(8);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});

test.describe("switching versions by keyboard (N3)", () => {
  test("focus stays on the selector, the destination is kept, and the reset and the approval rule are shown and said", async ({ page }) => {
    await open(page);
    await page.getByTestId("dest-corpus").click();
    await expect(page.getByTestId("corpus")).toBeVisible();
    await select(page).focus();
    await expect(select(page)).toHaveAttribute("aria-describedby", "cl-protocol-help");
    await expect(page.locator("#cl-protocol-help")).toContainText("agents use a composition only in a version a person approved it for");
    await page.keyboard.press("ArrowDown");
    await expect(select(page)).toHaveValue("1.0");
    const notice = page.getByTestId("version-switch-notice");
    await expect(notice).toBeVisible();

    await expect(notice).toContainText("Now showing A2UI 1.0. New sessions started: nothing on screen was carried over from 0.9.1.");
    await expect(page.getByTestId("version-switch-announce")).toHaveText(/^Now showing A2UI 1\.0\./);
    await expect(page.getByTestId("version-switch-announce")).toHaveAttribute("aria-live", "polite");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("a2ui-version-select");
    await expect(page.getByTestId("corpus")).toHaveAttribute("data-version", "1.0");
    // And back, by keyboard alone.
    await page.keyboard.press("ArrowUp");
    await expect(select(page)).toHaveValue("0.9.1");
    await expect(page.getByTestId("version-switch-notice")).toContainText("Now showing A2UI 0.9.1.");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("a2ui-version-select");
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("version-switch-dismiss")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("version-switch-notice")).toHaveCount(0);
  });
});

test.describe("reduced motion, computed (B1)", () => {
  for (const v of ["0.9.1", "1.0"] as const) {
    test(`${v}: the native Spinner and Skeleton animate only without reduced motion, and stay visible either way`, async ({ page }) => {
      await open(page, v);
      await page.getByTestId("dest-corpus").click();
      await page.getByTestId("corpus-reference").selectOption("shadcn");
      await expect(page.getByTestId("corpus")).toHaveAttribute("data-loaded", "shadcn");
      const canvas = page.getByTestId("corpus-canvas");
      const animation = (slot: string) =>
        canvas.locator(`[data-slot="${slot}"]`).first().evaluate((el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { name: s.animationName, iterations: s.animationIterationCount, visible: r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.opacity !== "0" };
        });
      for (const [probe, slot, keyframes] of [["probe.spinner-default", "spinner", "spin"], ["probe.skeleton-plain", "skeleton", "pulse"]] as const) {
        await page.getByTestId("corpus-surface").selectOption(probe);
        await expect(canvas.locator(`[data-slot="${slot}"]`)).toBeVisible();
        await page.emulateMedia({ reducedMotion: "no-preference" });
        expect(await animation(slot)).toEqual({ name: keyframes, iterations: "infinite", visible: true });
        await page.emulateMedia({ reducedMotion: "reduce" });
        // animation: none, so nothing runs (its iteration count resets with it); the element stays drawn.
        expect(await animation(slot)).toMatchObject({ name: "none", visible: true });
      }
      // The Spinner keeps its one status name while it is still.
      await page.getByTestId("corpus-surface").selectOption("probe.spinner-default");
      expect((await canvas.ariaSnapshot()).trim()).toBe('- status "Loading"');
    });
  }
});
