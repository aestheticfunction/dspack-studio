// Evidence only: the Playground at 320 px with its test conditions open: how wide the page is, and what is widest, with the withdrawal's control shown and its confirmation shown.
import { expect, frames, note, test, versionOf } from "./lib";
import { openSample } from "/home/user/dspack-studio/e2e/workspace";
test(`overflow`, async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 }); await page.route("**/api/**", (r) => r.fulfill({ status: 503, body: "{}" }));
  await page.goto("/"); await openSample(page); await page.getByTestId("seg-playground").click();
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click(); await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
  const m = () => page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, widest: Array.from(document.querySelectorAll("body *")).map((e) => ({ r: Math.round(e.getBoundingClientRect().right), c: (e as HTMLElement).className?.toString().slice(0, 40), t: e.getAttribute("data-testid") })).filter((x) => x.r > 320).sort((a, b) => b.r - a.r).slice(0, 5) }));
  const before = await m(); await page.getByTestId("pg-mode-inspect").click(); const c = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true }); if (await c.isVisible()) await c.click(); await frames(page);
  const inspect = await m(); await page.getByTestId("pg-conditions-toggle").click(); await frames(page); const open = await m();
  await page.getByTestId("pg-withdraw").click(); await frames(page); note({ art: process.env.ART, v: versionOf(info), before, inspect, open, asking: await m() });
});
