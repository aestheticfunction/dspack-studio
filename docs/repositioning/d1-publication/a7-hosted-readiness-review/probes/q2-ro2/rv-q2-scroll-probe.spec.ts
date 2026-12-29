/**
 * Review probe (A7 independent review, Q2, the observation kept for A8): what the application does to a scroll made just after a journey's outline opens,
 * before its heading has been given the focus. Run with RV_HOLD=click:journey-teammate-onboarding RV_HOLD_MS=800, so that "just after" is long enough to act in.
 * It measures and prints; its only expectations are that the outline opened. Scratch only; nothing here is a test of the candidate's.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, openNew, start } from "./v5";
const state = (page: Page) =>
  page.evaluate(() => {
    const s = document.querySelector<HTMLElement>(".bw-stage")!;
    const a = document.activeElement as HTMLElement | null;
    return { panelTop: Math.round(s.scrollTop), of: [s.scrollHeight, s.clientHeight], focus: a ? `${a.tagName.toLowerCase()}${a.className ? "." + String(a.className).split(" ")[0] : ""}` : "none" };
  });
for (const how of ["nothing", "script", "script, after typing in a title and leaving it", "wheel", "Tab"] as const)
  test(`RV Q2 probe: the outline opens, then within the held frames: ${how}`, async ({ page }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await newProject(page, "Outline");
    await openNew(page, "journey");
    await page.getByTestId("journey-teammate-onboarding").click();
    await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
    const opened = await state(page);
    if (how === "script, after typing in a title and leaving it") {
      await page.getByTestId("flow-plan-title-0").fill("Typed by hand");
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    }
    if (how.startsWith("script")) await page.evaluate(() => void (document.querySelector<HTMLElement>(".bw-stage")!.scrollTop = 500));
    if (how === "wheel") {
      await page.mouse.move(195, 500);
      await page.mouse.wheel(0, 500);
    }
    if (how === "Tab") await page.keyboard.press("Tab");
    const acted = await state(page);
    await page.waitForTimeout(1500);
    const after = await state(page);
    console.log(`RV Q2 scroll probe, ${info.project.name}, ${how}: when opened ${JSON.stringify(opened)}; just after acting ${JSON.stringify(acted)}; 1.5 s later ${JSON.stringify(after)}`);
  });
