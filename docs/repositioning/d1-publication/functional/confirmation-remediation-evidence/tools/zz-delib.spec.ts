/**
 * CC-RL-1 again, from CFR-2: pressed once on the canvas's Restore approval…, the panel scrolled on purpose by so much, pressed again at the same
 * place. The preparation waits for the focus to be back, so that every press opens the question. Nothing the application does moves it: `by itself`.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, cancel, id, standing } from "../confirmations";
import { showInspector } from "../workspace";
import { nextFrames, note, press, rect } from "./lib";
const own = CONTROLS["Restore approval…"]!; const CANVAS = id("refusal-restore"); const E = process.env;
for (const size of (E.RV_SIZES ?? "280x620,300x580,320x568").split(",")) for (const wider of (E.RV_WIDER ?? "0,0.5,1").split(",").map(Number)) test(`B ${size} +${wider}`, async ({ page }) => {
  test.setTimeout(300_000);
  await own.ready(page, size); const cdp = await page.context().newCDPSession(page);
  await page.evaluate((n) => void (document.head.appendChild(document.createElement("style")).textContent = `body * { letter-spacing: ${n}px !important; }`), wider);
  let openings = 0; const acted: unknown[] = []; const skipped: unknown[] = []; let itself = 0; let side = Infinity;
  for (const down of [1, 0.7]) for (const [at, dx] of [["centre", 0], ["left", -1], ["right", -1], ["left", 10], ["right", 10]] as const) for (const by of [-120, -80, -50, 50, 80, 120]) {
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await expect(page.getByTestId("toggle-inspector")).toBeFocused();
    await brought(page, CANVAS, down);
    const p = (await rect(page, CANVAS))!; const [x, y] = [at === "left" ? p.left - dx : at === "right" ? p.right + dx : (p.left + p.right) / 2, (p.top + p.bottom) / 2];
    await press(page, cdp, "tap", x, y, 1, 0); await nextFrames(page, 4);
    if (!(await page.locator(own.acting).count())) { skipped.push([down, at, dx, by]); await showInspector(page); continue; }
    openings++;
    const a = (await rect(page, own.acting))!; side = Math.min(side, Math.max(a.left - p.right, p.left - a.right));
    const moved = await page.evaluate(([s, d]) => { let e = document.querySelector<HTMLElement>(s as string)!.parentElement; while (e && !(e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))) e = e.parentElement; const was = e!.scrollTop; e!.scrollTop += d as number; return e!.scrollTop - was; }, [own.acting, by] as const);
    await nextFrames(page, 4);
    const b = (await rect(page, own.acting))!; if (Math.abs(b.top - a.top + moved) > 0.6 && Math.abs(b.top - a.top) > 0.6) itself++;
    await press(page, cdp, "tap", x, y, 1, 0); await nextFrames(page, 4);
    if ((await standing(page)) !== "withdrawn" || (await page.locator(own.acting).filter({ hasText: "Checking…" }).count())) {
      acted.push([down, at, dx, moved]);
      await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
      await showInspector(page); await page.locator(id("withdraw")).click(); await page.locator(id("withdraw-confirm-button")).click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    } else { await cancel(page, own).catch(() => {}); await showInspector(page); }
  }
  note({ p: "B", size, wider, openings, acted, skipped: skipped.length, itself, side });
});
