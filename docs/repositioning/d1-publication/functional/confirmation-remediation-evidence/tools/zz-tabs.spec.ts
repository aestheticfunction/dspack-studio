/** Where the question stands over the panel's tabs: is every line of its words what is on top there? */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id } from "../confirmations";
import { nextFrames, note, press, rect } from "./lib";
const own = CONTROLS["Restore approval…"]!; const CANVAS = id("refusal-restore");
for (const [size, wider, down] of [["280x620", 0, 0.78], ["300x580", 1, 0.78], ["320x568", 1, 0.78], ["320x568", 1, 0.85]] as const) test(`T2 ${size} ${wider} ${down}`, async ({ page }, info) => {
  await own.ready(page, size); const cdp = await page.context().newCDPSession(page);
  await page.evaluate((n) => void (document.head.appendChild(document.createElement("style")).textContent = `body * { letter-spacing: ${n}px !important; }`), wider);
  await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await expect(page.getByTestId("toggle-inspector")).toBeFocused();
  await brought(page, CANVAS, down); const p = (await rect(page, CANVAS))!; await press(page, cdp, "mouse", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0); await nextFrames(page, 6);
  const r = await page.evaluate((a) => { const q = document.querySelector<HTMLElement>(a)!.parentElement!; const lines: Array<[string, boolean]> = []; const w = document.createTreeWalker(q, NodeFilter.SHOW_TEXT); let seen = 0, all = 0; while (w.nextNode()) { const n = w.currentNode; if (!n.textContent!.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); for (const b of g.getClientRects()) { if (b.width < 2) continue; all++; const top = [b.left + 2, (b.left + b.right) / 2, b.right - 2].every((x) => { const e = document.elementFromPoint(x, (b.top + b.bottom) / 2); return !!e && q.contains(e); }); if (top) seen++; else lines.push([n.textContent!.trim().slice(0, 30), top]); } } const t = document.querySelector(".cl-tabs")!.getBoundingClientRect(); return { all, seen, lines, over: t.bottom - q.getBoundingClientRect().top }; }, own.acting);
  note({ p: "T2", size, wider, down, ...r }); await page.screenshot({ path: `${process.env.RV_PIC}/tabs-${size}-${down}.png` });
});
