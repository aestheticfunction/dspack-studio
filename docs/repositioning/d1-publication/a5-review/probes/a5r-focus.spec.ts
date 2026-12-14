/**
 * A5 INDEPENDENT REVIEW (reviewer's probe; not part of the candidate). Written after the candidate's own J6 failed twice
 * in this container (once in the full experimental run, at 1.0, at "focus returns to Try"; once in ten repeats, at
 * 0.9.1, at "Enter on the focused Try opens the simulation"). It asks what happens to keyboard focus on the Agents page
 * in the seconds after the cards are drawn, by ordinary controls and the keyboard only:
 * - every focusin/focusout on the document, with the element's test id (or tag);
 * - every removal of a Try button node from the document (a card redrawn as a new node);
 * - every change of the panel's discovery generation.
 * Nothing is held or changed: no gate, no stub beyond the spec's own seed. Rounds at 1x and 4x CPU (CDP throttling).
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { approve, compositionId, convert, openAgents, openScreen, SIGNUP, version } from "./a5r-common";
import { newProject, seed, start } from "./v5";
import { writeFileSync, appendFileSync } from "node:fs";

const OUT = process.env.A5R_OUT ?? "/tmp/claude-0/s/061037598912/scratchpad/ev";

async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    if (w.__focusLog) return;
    w.__focusLog = [] as string[];
    const t0 = performance.now();
    const name = (el: any) => (el && el.getAttribute ? el.getAttribute("data-testid") || el.tagName : String(el));
    const log = (s: string) => w.__focusLog.push(`${Math.round(performance.now() - t0)}ms ${s}`);
    w.__focusMark = (s: string) => log(`MARK ${s}`);
    document.addEventListener("focusin", (e) => log(`focusin ${name(e.target)}`), true);
    document.addEventListener("focusout", (e) => log(`focusout ${name(e.target)} -> ${name((e as FocusEvent).relatedTarget)}`), true);
    new MutationObserver((ms) => {
      for (const m of ms) {
        for (const n of Array.from(m.removedNodes)) {
          const el = n as HTMLElement;
          if (!el.querySelectorAll) continue;
          const tries = [...(el.matches?.('[data-testid^="agents-try-"]') ? [el] : []), ...Array.from(el.querySelectorAll('[data-testid^="agents-try-"]'))];
          for (const b of tries) log(`REMOVED ${name(b)}${b === document.activeElement ? " (was focused)" : ""}`);
        }
        if (m.type === "attributes" && (m.target as HTMLElement).getAttribute?.("data-testid") === "discovery") log(`generation ${(m.target as HTMLElement).getAttribute("data-generation")}`);
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-generation"] });
  });
}
const mark = (page: Page, s: string) => page.evaluate((x) => (window as any).__focusMark(x), s);
const active = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") || document.activeElement?.tagName || "none");
const take = (page: Page) => page.evaluate(() => { const w = window as any; const l = w.__focusLog.slice(); w.__focusLog.length = 0; return l as string[]; });

for (const rate of [1, 4]) {
  test(`FOCUS: the Agents page's Try button keeps keyboard focus after the cards are drawn (CPU ${rate}x)`, async ({ page }) => {
    test.setTimeout(300_000);
    const v = version();
    const file = `${OUT}/focus-${rate}x-${v}.log`;
    writeFileSync(file, `FOCUS probe, A2UI ${v}, CPU ${rate}x\n`);
    const say = (s: string) => appendFileSync(file, s + "\n");
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A5R focus", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const c = await compositionId(page, id);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await instrument(page);
    let enterLost = 0;
    let returnLost = 0;
    const rounds = 8;
    for (let r = 0; r < rounds; r++) {
      // Into Agents (first round from the editor; afterwards from the simulation's Back), then Try by keyboard at once,
      // as the candidate's J6 does after its openAgents.
      if (r === 0) {
        await openAgents(page);
        await mark(page, "agents drawn (openAgents returned)");
        await page.getByTestId(`agents-try-${c}-1`).focus();
        await mark(page, "test focused Try");
        await page.waitForTimeout(2000);
        const a = await active(page);
        say(`round ${r}: 2 s after focusing Try at once, focus is on ${a}`);
        if (a !== `agents-try-${c}-1`) enterLost++;
        await page.getByTestId(`agents-try-${c}-1`).focus();
      }
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("agent-simulation")).toBeVisible({ timeout: 15_000 });
      await mark(page, "simulation open");
      await page.waitForTimeout(500);
      await page.getByTestId("simulation-back").focus();
      await mark(page, "test focused Back");
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("agents-view")).toBeVisible();
      await expect(page.getByTestId(`agents-try-${c}-1`)).toBeVisible();
      await mark(page, "Try visible again");
      // The candidate's J6 expects focus on Try within 5 s; record where it is at 100 ms, 1 s and 3 s.
      const at: string[] = [];
      for (const ms of [100, 900, 2000]) {
        await page.waitForTimeout(ms);
        at.push(await active(page));
      }
      say(`round ${r}: after Back, focus at ~100 ms / ~1 s / ~3 s: ${at.join(" / ")}`);
      if (at[2] !== `agents-try-${c}-1`) {
        returnLost++;
        await page.getByTestId(`agents-try-${c}-1`).focus();
      }
      for (const l of await take(page)) say(`    ${l}`);
    }
    say(`SUMMARY A2UI ${v} CPU ${rate}x: focus lost after focusing Try at once: ${enterLost} of 1; focus not on Try 3 s after Back: ${returnLost} of ${rounds}`);
  });
}

// J6's own sequence, as fast as the test drives it: openAgents, focus Try, Enter, the simulation's heading focused, focus
// Back, Enter; then where focus is, with the events. Five rounds per CPU rate, each from a fresh arrival on Agents.
for (const rate of [1, 4, 8]) {
  test(`FOCUS-J6: J6's sequence at once, from a fresh arrival each round (CPU ${rate}x)`, async ({ page }) => {
    test.setTimeout(300_000);
    const v = version();
    const file = `${OUT}/focus-j6-${rate}x-${v}.log`;
    writeFileSync(file, `FOCUS-J6 probe, A2UI ${v}, CPU ${rate}x\n`);
    const say = (s: string) => appendFileSync(file, s + "\n");
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A5R focus J6", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const c = await compositionId(page, id);
    const cdp = await page.context().newCDPSession(page);
    await instrument(page);
    const tally = { enterOnH1: 0, returnLost: 0 };
    for (let r = 0; r < 5; r++) {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      if (r > 0) {
        // Back to Compositions, then Agents again: a fresh arrival, as J6 has.
        await page.getByTestId("agents-back").click();
        await expect(page.getByTestId("agents-view")).toHaveCount(0);
      }
      await take(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      await openAgents(page);
      await page.getByTestId(`agents-try-${c}-1`).focus();
      await page.keyboard.press("Enter");
      const opened = await page.getByRole("heading", { level: 1, name: "Try it as an agent would" }).isVisible().catch(() => false)
        || await page.getByRole("heading", { level: 1, name: "Try it as an agent would" }).waitFor({ timeout: 5000 }).then(() => true, () => false);
      if (!opened) {
        tally.enterOnH1++;
        say(`round ${r}: Enter did not open the simulation; focus on ${await active(page)}`);
        for (const l of await take(page)) say(`    ${l}`);
        continue;
      }
      await expect(page.getByRole("heading", { level: 1, name: "Try it as an agent would" })).toBeFocused();
      await page.getByTestId("simulation-back").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId(`agents-try-${c}-1`)).toBeVisible();
      await page.waitForTimeout(1500);
      const a = await active(page);
      if (a !== `agents-try-${c}-1`) tally.returnLost++;
      say(`round ${r}: 1.5 s after Back, focus on ${a}`);
      for (const l of await take(page)) say(`    ${l}`);
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    say(`SUMMARY A2UI ${v} CPU ${rate}x: Enter on Try did not open the simulation: ${tally.enterOnH1} of 5; focus not on Try after Back: ${tally.returnLost} of 5`);
  });
}
