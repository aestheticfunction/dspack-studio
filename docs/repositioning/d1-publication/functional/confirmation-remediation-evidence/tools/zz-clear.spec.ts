/** S2 for every control of CSA-1, not rounded: how near the acting button is to the pressed box, from its first record to rest, at four places down what is seen. */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, cancel } from "../confirmations";
import { least, nextFrames, note, press, rect, watch, watched } from "./lib";
for (const [name, c] of Object.entries(CONTROLS)) for (const size of (process.env.RV_SIZES ?? "280x620,320x568,844x390,1440x900").split(",")) test(`K ${name} ${size}`, async ({ page }) => {
  test.setTimeout(120_000);
  await c.ready(page, size); const cdp = await page.context().newCDPSession(page);
  for (const wider of [0, 1]) {
    await page.evaluate((n) => { const e = document.getElementById("wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "wider" })); e.textContent = `body * { letter-spacing: ${n}px !important; }`; }, wider);
    for (const down of [1, 0.7, 0.4, 0.1]) {
      await brought(page, c.opener, down); const p = (await rect(page, c.opener))!; const [x, y] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
      if (!(await page.evaluate(([s, a, b]) => !!document.elementFromPoint(a as number, b as number)?.closest(s as string), [c.opener, x, y] as const))) continue;
      await watch(page, c.acting, p, [x, y]);
      await press(page, cdp, "mouse", x, y, 1, 0); await expect(page.locator(c.acting)).toHaveCount(1); await nextFrames(page, 6);
      const rec = (await watched(page)).rec as Array<{ side: number; away: number; inView: boolean }>;
      const seen = rec.filter((r) => r.inView); const near = seen.length ? Math.min(...seen.map((r) => Math.max(r.side, r.away))) : null;
      note({ p: "K", name, size, wider, down, near, records: rec.length, outside: rec.length - seen.length });
      await cancel(page, c);
    }
  }
});
