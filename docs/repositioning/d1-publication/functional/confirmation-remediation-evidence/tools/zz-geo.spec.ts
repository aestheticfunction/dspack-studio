/** The question asked from the canvas, at many places down what is seen: how clear it is, from its first record to rest, and what covers it. */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, cancel, id } from "../confirmations";
import { least, nextFrames, note, press, rect, watch, watched } from "./lib";
const own = CONTROLS["Restore approval…"]!; const CANVAS = id("refusal-restore"); const E = process.env;
for (const size of (E.RV_SIZES ?? "280x620,280x653,300x580,320x568,360x640,390x844").split(",")) for (const wider of (E.RV_WIDER ?? "-0.2,0,0.5,1").split(",").map(Number)) test(`N ${size} ${wider}`, async ({ page }) => {
  test.setTimeout(200_000);
  await own.ready(page, size); const cdp = await page.context().newCDPSession(page);
  await page.evaluate((n) => void (document.head.appendChild(document.createElement("style")).textContent = `body * { letter-spacing: ${n}px !important; }`), wider);
  for (const down of [1, 0.93, 0.85, 0.78, 0.7, 0.62, 0.5, 0.38, 0.25, 0.12]) {
    if (await page.getByTestId("inspector").isVisible()) { await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click(); await expect(page.getByTestId("inspector")).toBeHidden(); await nextFrames(page, 4); }
    await brought(page, CANVAS, down);
    const p = (await rect(page, CANVAS))!; const [x, y] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
    if (!(await page.evaluate(([s, a, b]) => !!document.elementFromPoint(a as number, b as number)?.closest(s as string), [CANVAS, x, y] as const))) continue;
    await watch(page, own.acting, p, [x, y]);
    await press(page, cdp, "mouse", x, y, 1, 0); await expect(page.locator(own.acting)).toBeVisible(); await nextFrames(page, 6);
    const L = least((await watched(page)).rec);
    const g = await page.evaluate(([a, s]) => { const [A, S] = [document.querySelector<HTMLElement>(a!)!, document.querySelector<HTMLElement>(s!)!]; const q = A.parentElement!; const i = q.closest<HTMLElement>('[data-testid="inspector"]')!; const t = i.querySelector(".cl-tabs")!.getBoundingClientRect(); const b = i.getBoundingClientRect(); const r = q.getBoundingClientRect();
      return { underTabs: Math.max(0, t.bottom - r.top), underFoot: Math.max(0, r.bottom - b.bottom), clipped: A.scrollWidth > A.clientWidth + 1 || S.scrollWidth > S.clientWidth + 1, overflow: document.documentElement.scrollWidth - innerWidth, form: q.getAttribute("data-form"), top: r.top, scroll: i.scrollTop }; }, [own.acting, own.safe] as const);
    note({ p: "N", size, wider, down, clear: L.clear, side: L.side, ...g });
    await cancel(page, own);
  }
});
