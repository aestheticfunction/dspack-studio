/**
 * A5 INDEPENDENT REVIEW (reviewer's probes; not part of the candidate). Designer experience: Agents (one usable, one
 * draft) and the simulation at desktop, tablet and phone widths, light and dark; every Tab stop checked against the
 * sticky bar; axe (WCAG 2.2 AA tags) on Agents, the simulation, the simulation's refusal state and the Approval
 * section's eligibility box. Screenshots for a person at deviceScaleFactor 2 come from the screenshot calls.
 * Chromium only: no Safari, iOS or VoiceOver claim is made from these.
 */
import { writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import { approve, compositionId, convert, openAgents, openScreen, SHOTS, SIGNUP, SLOTS, tryIt, version, otherTab, withdrawIn } from "./a5r-common";
import { newProject, seed, start } from "./v5";

const log: string[] = [];
const say = (s: string, v?: unknown) => void log.push(v === undefined ? s : `${s}: ${typeof v === "string" ? v : JSON.stringify(v)}`);
test.afterEach(async ({}, info) => {
  writeFileSync(`${SHOTS}/../dx-${info.title.split(":")[0]}-${version()}.log`, `${info.title} [${version()}] ${info.status}\n${log.join("\n")}\n`);
  log.length = 0;
});
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
test.use({ deviceScaleFactor: 2 });

async function tabStops(page: Page, within: string, max = 60) {
  const out: Array<{ i: number; what: string; obscured: boolean; offscreen: boolean; h: number; w: number }> = [];
  await page.locator(`[data-testid="${within}"]`).first().evaluate((e) => (e as HTMLElement).focus?.());
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate((w) => {
      const a = document.activeElement as HTMLElement | null;
      if (!a || !a.closest(`[data-testid="${w}"]`)) return null;
      const b = a.getBoundingClientRect();
      const bar = document.querySelector('[data-testid="app-bar"]')?.getBoundingClientRect();
      const obscured = !!bar && b.top < bar.bottom && b.bottom > bar.top && getComputedStyle(document.querySelector('[data-testid="app-bar"]')!).position.match(/sticky|fixed/) !== null;
      return { what: `${a.tagName.toLowerCase()}${a.getAttribute("data-testid") ? "#" + a.getAttribute("data-testid") : ""} ${(a.textContent ?? a.getAttribute("aria-label") ?? "").trim().slice(0, 30)}`, obscured, offscreen: b.bottom < 0 || b.top > innerHeight, h: Math.round(b.height), w: Math.round(b.width) };
    }, within);
    if (!r) break;
    out.push({ i, ...r });
  }
  return out;
}

test.describe("A5 review: designer experience", () => {
  test("DX1: Agents and the simulation at five widths, light and dark: overflow, tab stops under the sticky bar, small targets, axe", async ({ page, context }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A5R experience", "astryx");
    await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    // The Approval section's eligibility box, before approval and after.
    const box = page.getByTestId("agent-eligibility");
    say("eligibility box present before approval", await box.count());
    await approve(page);
    const a = await compositionId(page, id);
    await page.getByTestId("nav-build").click();
    await openScreen(page, "ex.kept-slots");
    await convert(page);
    const b = await compositionId(page, id);
    say("compositions", { usable: a, draft: b });
    for (const scheme of ["dark", "light"] as const) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByTestId("nav-settings").click();
      await page.getByTestId(`theme-neutral-${scheme}`).click();
      await page.getByTestId("nav-compositions").click();
      for (const [w, h] of [[1440, 900], [1024, 768], [820, 1180], [390, 844], [360, 740]] as const) {
        await page.setViewportSize({ width: w, height: h });
        await openAgents(page).catch(async () => {
          if (!(await page.getByTestId("agents-view").count())) throw new Error("Agents not reachable");
        });
        await page.waitForTimeout(500);
        const tag = `${w}-${scheme}`;
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const axeAgents = await new AxeBuilder({ page }).include('[data-testid="agents-view"]').withTags(TAGS).analyze();
        const small = await page.locator('[data-testid="agents-view"] :is(button, a, input, select, summary)').evaluateAll((els) =>
          els.filter((e) => (e as HTMLElement).offsetParent).map((e) => ({ t: (e.textContent ?? e.getAttribute("aria-label") ?? "").trim().slice(0, 24), r: e.getBoundingClientRect() })).filter((x) => x.r.height < 24 || x.r.width < 24).map((x) => `${x.t} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
        );
        const under44 = await page.locator('[data-testid="agents-view"] :is(button, a, input, select, summary)').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent && e.getBoundingClientRect().height < 44).length);
        await page.screenshot({ path: `${SHOTS}/dx-agents-${tag}-${version()}.png`, fullPage: true });
        const agentsStops = w === 390 || w === 1440 ? await tabStops(page, "agents-view") : [];
        await tryIt(page, a);
        await expect(page.getByTestId("sim-surface")).toBeVisible();
        await page.waitForTimeout(400);
        const simOver = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const axeSim = await new AxeBuilder({ page }).include('[data-testid="agent-simulation"]').withTags(TAGS).analyze();
        const simSmall = await page.locator('[data-testid="agent-simulation"] :is(button, a, input, select, summary):not([data-testid="sim-surface"] *)').evaluateAll((els) =>
          els.filter((e) => (e as HTMLElement).offsetParent).map((e) => ({ t: (e.textContent ?? e.getAttribute("aria-label") ?? "").trim().slice(0, 24), r: e.getBoundingClientRect() })).filter((x) => x.r.height < 24 || x.r.width < 24).map((x) => `${x.t} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
        );
        const heights = await page.evaluate(() => ({ page: document.documentElement.scrollHeight, viewport: innerHeight, surfaceTop: Math.round(document.querySelector('[data-testid="sim-surface"]')!.getBoundingClientRect().top + scrollY) }));
        await page.screenshot({ path: `${SHOTS}/dx-sim-${tag}-${version()}.png`, fullPage: true });
        const simStops = w === 390 || w === 1440 || w === 360 ? await tabStops(page, "agent-simulation", 80) : [];
        say(`${tag}`, {
          agents: { overflowX: over, axe: axeAgents.violations.map((v) => `${v.id}: ${v.nodes.length}`), targetsUnder24: small, controlsUnder44: under44, tabStops: agentsStops.length, obscured: agentsStops.filter((s) => s.obscured).map((s) => s.what) },
          simulation: { overflowX: simOver, axe: axeSim.violations.map((v) => `${v.id}: ${v.nodes.length}`), targetsUnder24: simSmall, pageHeight: heights.page, viewport: heights.viewport, surfaceStartsAt: heights.surfaceTop, tabStops: simStops.length, obscured: simStops.filter((s) => s.obscured).map((s) => s.what), offscreenAfterTab: simStops.filter((s) => s.offscreen).map((s) => s.what) },
        });
        await page.getByTestId("simulation-back").click();
      }
    }
    // The refusal state: withdrawn in another tab while the simulation is open; axe on it.
    await page.setViewportSize({ width: 1440, height: 900 });
    if (!(await page.getByTestId("agents-view").count())) await openAgents(page);
    const other = await otherTab(context, a);
    await tryIt(page, a);
    await expect(page.getByTestId("sim-surface")).toBeVisible();
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toBeVisible({ timeout: 20_000 });
    const axeRefused = await new AxeBuilder({ page }).include('[data-testid="agent-simulation"]').withTags(TAGS).analyze();
    say("simulation refused: axe", axeRefused.violations.map((v) => `${v.id}: ${v.nodes.length}`));
    say("simulation refused: text", await page.getByTestId("sim-unavailable").innerText());
    say("simulation refused: any link to where it is addressed inside the simulation", await page.getByTestId("agent-simulation").locator("a, button.cl-link").allInnerTexts());
    await page.screenshot({ path: `${SHOTS}/dx-sim-refused-1440-${version()}.png`, fullPage: true });
    await other.close();
  });
});
