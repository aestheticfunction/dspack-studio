/**
 * Independent review probe: is there a window, after an older page's Back, in which Build is drawn and its Technical
 * details are not yet open again? The app reopens them a few animation frames after Build mounts (workspace.tsx, the V6a
 * R1 effect); the suite's helper `showOlderPages` (e2e/workspace.ts, unchanged) reads whether the link is visible and, if
 * not, clicks the disclosure's summary, which toggles it. Read first, then toggled after the app has opened it, the
 * disclosure ends closed: the state both CI failures show.
 *
 * Part 1 measures the window at the browser's own frame rate. Part 2 runs the helper, imported unchanged from the
 * candidate, with the page's animation frames slowed by a fixed delay (a stand-in for a slow renderer; nothing in the
 * repository is changed), and reports what it does. Nothing here asserts: the outcome is printed.
 */
import { expect, test, type Page } from "@playwright/test";
import { buildIsOpen, openOlderPage, showOlderPages } from "../w2-new/e2e/workspace";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const say = (line: string) => console.log(`PROBE ${line}`);

async function start(page: Page, frameDelay: number) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await page.addInitScript(
    ([v, delay]) => {
      if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v as string);
      if ((delay as number) > 0) {
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => window.setTimeout(() => raf(cb), delay as number) as unknown as number;
      }
    },
    [DISMISSED, frameDelay] as const,
  );
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Places");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await buildIsOpen(page);
}

test("part 1: the window between Build being drawn and its Technical details reopening, at the browser's frame rate", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await start(page, 0);
  const gaps: number[] = [];
  for (let i = 0; i < 8; i++) {
    await openOlderPage(page, "bw-open-preview");
    await expect(page.getByTestId("place-older")).toBeVisible();
    await page.evaluate(() => {
      const w = window as unknown as { __probe?: { drawn?: number; open?: number } };
      w.__probe = {};
      const tick = () => {
        const p = w.__probe!;
        const frame = document.querySelector('[data-testid="build-frame"]');
        const details = document.querySelector<HTMLDetailsElement>('[data-testid="bw-older-pages"]');
        if (frame && p.drawn === undefined) p.drawn = performance.now();
        if (details?.open && p.open === undefined) p.open = performance.now();
        if (p.open === undefined) setTimeout(tick, 1);
      };
      tick();
    });
    await page.getByTestId("place-older-back").click();
    await page.waitForFunction(() => (window as unknown as { __probe: { open?: number } }).__probe.open !== undefined, undefined, { timeout: 10_000 });
    const p = await page.evaluate(() => (window as unknown as { __probe: { drawn: number; open: number } }).__probe);
    gaps.push(Math.round(p.open - p.drawn));
  }
  say(`part 1: milliseconds from Build drawn to Technical details open again, eight returns: ${gaps.join(", ")}`);
});

for (const delay of [0, 40, 120, 300]) {
  test(`part 2: the unchanged helper after Back, animation frames delayed by ${delay} ms`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await start(page, delay);
    const outcomes: string[] = [];
    for (let round = 0; round < 5; round++) {
      await openOlderPage(page, "bw-open-preview").catch(() => undefined);
      if (!(await page.getByTestId("place-older").isVisible().catch(() => false))) {
        // The disclosure was left closed by the round before: open it directly and go on.
        await page.evaluate(() => { const d = document.querySelector<HTMLDetailsElement>('[data-testid="bw-older-pages"]'); if (d) d.open = true; });
        await page.getByTestId("bw-open-preview").click();
      }
      await expect(page.getByTestId("place-older")).toBeVisible();
      await page.getByTestId("place-older-back").click();
      await buildIsOpen(page);
      // The suite's own next step (composer-v4.spec.ts line 92; composer-v1-bar.spec.ts line 293 clicks the link instead).
      const details = await showOlderPages(page);
      await page.waitForTimeout(1500 + delay * 6);
      const open = await details.evaluate((d) => (d as HTMLDetailsElement).open);
      const buttons = await details.getByRole("button").count();
      const linkVisible = await details.getByTestId("bw-open-preview").isVisible();
      outcomes.push(open ? "open" : `CLOSED (buttons by role ${buttons}; link visible ${linkVisible})`);
      if (!open) await details.evaluate((d) => { (d as HTMLDetailsElement).open = true; });
    }
    say(`part 2: frames delayed ${delay} ms: the disclosure after showOlderPages, five returns: ${outcomes.join(" | ")}`);
  });
}
