/**
 * A7 review probe RL (raw): does a read of localStorage made HOLDING a Web Lock see what another tab wrote while IT
 * held the same lock a moment before? The correction rests on this: `opened` reads the project list inside the lock and
 * must see the entry the other tab's restore added inside its own hold.
 *
 * No part of Composer runs here: a bare page on the served origin, a key and a lock of the probe's own. N tabs each
 * append K tokens to one JSON list, one per hold, as fast as they can. With the lock, every token must survive; without
 * it (the control), the same loop must lose some, or the probe cannot see the fault it looks for.
 *
 * RV_TABS (default 3), RV_K (default 1500).
 */
import { expect, test, type Page } from "@playwright/test";

const TABS = Number(process.env.RV_TABS ?? 3);
const K = Number(process.env.RV_K ?? 1500);

async function bare(page: Page) {
  await page.route("**/rv-bare.html", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>rv</title><p>rv</p>" }));
  await page.goto("/rv-bare.html");
}

const loop = (page: Page, tab: number, k: number, locked: boolean, startAt: number) =>
  page.evaluate(
    async ([tab, k, locked, startAt]) => {
      const KEY = "rv.raw.list";
      const LOCK = "rv.raw.lock";
      let stale = 0; // reads inside a hold that lacked a token this tab had itself written before (cannot happen in-process)
      const mine: string[] = [];
      const step = (token: string) => {
        const list = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
        if (mine.length && !list.includes(mine[mine.length - 1]!)) stale++;
        list.push(token);
        localStorage.setItem(KEY, JSON.stringify(list));
        mine.push(token);
      };
      await new Promise((r) => setTimeout(r, Math.max(0, (startAt as number) - Date.now())));
      for (let i = 0; i < (k as number); i++) {
        const token = `${tab}:${i}`;
        if (locked) await navigator.locks.request(LOCK, async () => step(token));
        else {
          step(token);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      return { written: mine.length, ownMissingAtRead: stale };
    },
    [tab, k, locked, startAt] as const,
  );

for (const locked of [true, false]) {
  test(`RL ${locked ? "with the lock" : "control, no lock"}: ${TABS} tabs append ${K} tokens each to one list`, async ({ context, browser }) => {
    test.setTimeout(600_000);
    const pages: Page[] = [];
    for (let i = 0; i < TABS; i++) {
      const p = await context.newPage();
      await bare(p);
      pages.push(p);
    }
    await pages[0]!.evaluate(() => localStorage.removeItem("rv.raw.list"));
    // How many renderer processes the browser has: tabs sharing one would share its copy of localStorage.
    let renderers = -1;
    try {
      const cdp = await browser.newBrowserCDPSession();
      const info = (await cdp.send("SystemInfo.getProcessInfo")) as { processInfo: Array<{ type: string; id: number }> };
      renderers = info.processInfo.filter((p) => p.type === "renderer").length;
    } catch {
      /* not offered by this browser build */
    }
    const startAt = Date.now() + 1500;
    const per = await Promise.all(pages.map((p, i) => loop(p, i, K, locked, startAt)));
    await pages[0]!.waitForTimeout(500); // let every tab's last write reach this one
    const lists = await Promise.all(pages.map((p) => p.evaluate(() => JSON.parse(localStorage.getItem("rv.raw.list") ?? "[]") as string[])));
    const final = lists[0]!;
    const expected = TABS * K;
    const lost = expected - new Set(final).size;
    const dup = final.length - new Set(final).size;
    const agree = lists.every((l) => JSON.stringify(l) === JSON.stringify(final));
    console.log(JSON.stringify({ locked, tabs: TABS, k: K, rendererProcesses: renderers, expected, kept: new Set(final).size, lost, duplicated: dup, tabsAgree: agree, perTab: per }));
    if (locked) {
      expect(lost, "tokens lost although every read and write was inside the lock").toBe(0);
      expect(dup).toBe(0);
    } else {
      expect(lost, "the control must lose tokens, or the probe cannot see a stale read").toBeGreaterThan(0);
    }
  });
}
