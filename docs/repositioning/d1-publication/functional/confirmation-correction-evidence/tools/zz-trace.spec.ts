import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { CONTROLS, boxOf, cancel, frames, brought } from "./confirmations";
// Every placement considered for the canvas's Restore approval…, at each place on the canvas: an instrumented scratch build only.
for (const size of ["280x620", "280x653", "300x580", "320x568", "360x640", "390x844"]) test(`trace ${size}`, async ({ page }) => {
  test.setTimeout(100_000);
  await CONTROLS["Restore approval…"]!.ready(page, size);
  const o = '[data-testid="refusal-restore"]';
  const close = page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true });
  for (let at = 0; at <= 400; at += Number(process.env.STEP ?? 24)) {
    if (await close.isVisible()) await close.click();
    const max = await page.evaluate(([q, y]) => { let p = document.querySelector(q as string)!.parentElement; for (; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) break; const e = p ?? document.scrollingElement!; e.scrollTop = y as number; return e.scrollHeight - e.clientHeight; }, [o, at] as const);
    if (at > max + 12) break;
    await frames(page, 2);
    const p = await boxOf(page, o); if (!p?.pressable) continue;
    await page.evaluate(() => void ((window as unknown as { __cf: unknown[] }).__cf = []));
    await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2); await frames(page, 6);
    await expect(page.getByTestId("restore-confirm-button")).toBeVisible();
    const log = await page.evaluate(() => (window as unknown as { __cf: unknown[] }).__cf);
    appendFileSync(process.env.TRACE_OUT!, JSON.stringify({ size, at, log }) + "\n");
    await page.keyboard.press("Escape"); await frames(page, 3);
  }
});
