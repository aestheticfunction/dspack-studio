import { appendFileSync } from "node:fs";
import { test } from "./a2ui-version";
import { CONTROLS, boxOf, frames, pressed, asked } from "./confirmations";
// The canvas's Restore approval…: pressed, the panel scrolled by hand so that the acting button passes the pressed place, then pressed again there.
// A press on the acting button is caught and counted, not carried out.
const SIZES = (process.env.SIZES ?? "280x620,280x653,300x580,360x640").split(",");
const O = '[data-testid="refusal-restore"]', A = '[data-testid="restore-confirm-button"]', Q = '[data-testid="restore-confirm"]';
for (const size of SIZES) for (const how of ["tap", "mouse"] as const) test(`scrolled ${size} ${how}`, async ({ page }) => {
  test.setTimeout(150_000);
  await CONTROLS["Restore approval…"]!.ready(page, size);
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate((a) => { const w = window as unknown as { hit: string[] }; w.hit = []; window.addEventListener("click", (e) => { const t = e.target as Element; const b = t.closest("button, a, summary, input, select, [role=button]"); w.hit.push(b?.getAttribute("data-testid") ?? (b ? b.textContent!.trim().slice(0, 30) : "-")); if (t.closest(a)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); }, A);
  const close = page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true });
  const shut = async () => { if (await asked(page, { acting: A } as never)) await page.keyboard.press("Escape"); if (await close.isVisible()) await close.click(); await frames(page, 3); };
  let last = -1;
  for (const at of [0, 48, 96, 120, 144, 168]) {
    await shut();
    const y = await page.evaluate(([q, y]) => { let p = document.querySelector(q as string)!.parentElement; for (; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) break; const e = p ?? document.scrollingElement!; e.scrollTop = y as number; return e.scrollTop; }, [O, at] as const);
    if (y === last) break; last = y;
    await frames(page, 2);
    for (const where of ["middle", "left", "right", "top", "foot"] as const) {
      const p0 = await boxOf(page, O); if (!p0?.pressable) break;
      const [cx, cy] = [(p0.left + p0.right) / 2, (p0.top + p0.bottom) / 2];
      const [x, yy] = { middle: [cx, cy], left: [p0.left + 1, cy], right: [p0.right - 1, cy], top: [cx, p0.top + 1], foot: [cx, p0.bottom - 1] }[where]!;
      await pressed(page, cdp, how, x!, yy!, 1, 0, 0); await frames(page, 6);
      if (!(await asked(page, { acting: A } as never))) continue;
      const rest = await page.evaluate(([a, q, p]) => { const r = document.querySelector(a as string)!.getBoundingClientRect(), k = document.querySelector(q as string)!, b = p as unknown as { left: number; right: number; top: number; bottom: number }; const bs = [...k.querySelectorAll("button")]; return { side: Math.max(r.left - b.right, b.left - r.right), down: Math.max(r.top - b.bottom, b.top - r.bottom), w: r.width, h: r.height, clip: bs.some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1), over: k.scrollWidth > k.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth }; }, [A, Q, p0] as const);
      let presses = 0; const met: Record<string, number> = {};
      for (const by of [0, -30, -14, 14, 30]) {
        const passes = await page.evaluate(([a, y, by]) => { const e = document.querySelector(a as string)!; let p = e.parentElement; for (; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) break; if (!p) return false; const r = e.getBoundingClientRect(); p.scrollTop += (r.top + r.bottom) / 2 - (y as number) + (by as number); const n = e.getBoundingClientRect(); return n.top <= (y as number) && n.bottom >= (y as number); }, [A, yy, by] as const);
        await frames(page, 2);
        await page.evaluate(() => void ((window as unknown as { hit: string[] }).hit = []));
        const other = await page.evaluate(([x, y]) => { const b = document.elementFromPoint(x!, y!)?.closest("button, a, summary, input, select"); return b?.getAttribute("data-testid") ?? b?.textContent?.trim().slice(0, 30) ?? "nothing pressable"; }, [x, yy] as const);
        await pressed(page, cdp, how, x!, yy!, 1, 0, 0); await frames(page, 2); presses++;
        const hit = (await page.evaluate(() => (window as unknown as { hit: string[] }).hit)).join("+") || "-";
        met[`${passes ? "level" : "not level"}: ${hit}${hit === "-" && other !== "nothing pressable" ? ` (over ${other})` : ""}`] = (met[`${passes ? "level" : "not level"}: ${hit}`] ?? 0) + 1;
        if (!(await asked(page, { acting: A } as never))) break;
      }
      appendFileSync(process.env.TRACE_OUT!, JSON.stringify({ size, how, at: y, where, rest, presses, met }) + "\n");
      await shut();
    }
  }
});
