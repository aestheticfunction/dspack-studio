// Temporary, read-only probe: after "Discard a draft" by a key, where the focus is on every frame, and where it ends.
import { appendFileSync } from "node:fs";
import { test } from "@playwright/test";
import { CONTROLS } from "./confirmations";
const c = CONTROLS["Discard a draft"]!;
for (const slow of [1, 6, 20]) for (const how of ["Space", "Enter"] as const)
  test(`focus x${slow} ${how}`, async ({ page }) => {
    test.setTimeout(240_000);
    await c.ready(page, "390x844");
    const main = process.env.FOCUS_BUILD === "main";
    if (!main) { await page.locator(c.opener).click(); await page.locator(c.acting).waitFor(); }
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
    await page.evaluate(() => {
      const w = window as unknown as { __f: unknown[] }; w.__f = [];
      const items = () => document.querySelectorAll('[data-testid^="bw-unkept-"]').length;
      const n = items(); let t0 = 0; let gone = 0;
      const say = (k: string) => { const a = document.activeElement; const at = !a || a === document.body ? "nowhere" : a.getAttribute("data-testid") ?? a.tagName; w.__f.push([k, Math.round(performance.now() - t0), items() < n, at]); };
      document.addEventListener("click", () => { t0 = performance.now(); say("click"); let i = 0; const f = () => { say("frame"); if (++i < 40) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { capture: true, once: true });
      new MutationObserver(() => { if (!gone && items() < n) { gone = 1; say("item gone"); } }).observe(document.body, { childList: true, subtree: true });
      document.addEventListener("focusin", () => say("focusin"));
    });
    await page.locator(main ? c.opener : c.acting).press(how);
    await page.waitForTimeout(2500);
    const log = await page.evaluate(() => (window as unknown as { __f: [string, number, boolean, string][] }).__f);
    const end = await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? "nowhere" : a.getAttribute("data-testid") ?? a.tagName; });
    const gone = log.find((l) => l[2])?.[1]; const lost = log.filter((l) => l[2] && l[3] === "nowhere"); const back = log.find((l) => l[2] && l[3] !== "nowhere")?.[1];
    appendFileSync(process.env.FOCUS_OUT!, JSON.stringify({ build: process.env.FOCUS_BUILD, slow, how, gone, lostFrames: lost.length, back, end, first: log.slice(0, 7) }) + "\n");
  });
