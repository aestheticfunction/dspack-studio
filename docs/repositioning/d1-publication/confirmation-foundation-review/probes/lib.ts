/**
 * Independent acceptance review of CSA-1 (PR #203): the review's own pressing and measuring. Navigation to a control reuses the
 * candidate's `ready` functions (e2e/confirmations.ts); everything that presses, watches or judges is written here.
 */
import type { CDPSession, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";

export type Rect = { left: number; top: number; right: number; bottom: number };
const OUT = process.env.RV_NOTES ?? "/tmp/claude-0/s/833622211653/scratchpad/evidence/notes.jsonl";
export const note = (o: Record<string, unknown>) => appendFileSync(OUT, JSON.stringify({ font: process.env.RV_FONT ?? "installed", build: process.env.RV_OUT ?? "out-experimental", ...o }) + "\n");

export const rect = (page: Page, sel: string) =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }, sel);

/**
 * Watch one selector from now on: every time the document changes, anything scrolls, and on each of the next `frames` frames, record where
 * it stands against `pressed` (not rounded), whether any of it is inside the visual viewport, and what a press at `at` would reach.
 */
export async function watch(page: Page, acting: string, pressed: Rect, at: [number, number], frames = 20) {
  await page.evaluate(
    ([sel, p, pt, n]) => {
      const w = window as unknown as { rv: { rec: Array<Record<string, unknown>>; clicks: string[]; stop: () => void } };
      w.rv?.stop?.();
      const rec: Array<Record<string, unknown>> = [];
      const t0 = performance.now();
      const P = p as Rect;
      const [x, y] = pt as [number, number];
      type Rect = { left: number; top: number; right: number; bottom: number };
      const look = (why: string) => {
        const e = document.querySelector(sel as string);
        if (!e) return;
        const r = e.getBoundingClientRect();
        const v = window.visualViewport!;
        const inView = r.right > v.offsetLeft && r.left < v.offsetLeft + v.width && r.bottom > v.offsetTop && r.top < v.offsetTop + v.height;
        const under = document.elementFromPoint(x, y);
        rec.push({
          why,
          t: Math.round((performance.now() - t0) * 10) / 10,
          side: Math.max(P.left - r.right, r.left - P.right),
          away: Math.max(P.top - r.bottom, r.top - P.bottom),
          inView,
          overlaps: r.left < P.right && r.right > P.left && r.top < P.bottom && r.bottom > P.top,
          atPoint: !!under && (under === e || e.contains(under)),
          box: [r.left, r.top, r.right, r.bottom],
        });
      };
      const mo = new MutationObserver(() => look("mutation"));
      mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
      const onScroll = () => look("scroll");
      document.addEventListener("scroll", onScroll, true);
      let left = n as number;
      let raf = 0;
      const frame = () => {
        look("frame");
        if (left-- > 0) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      const clicks: string[] = [];
      const onClick = (e: Event) => {
        const c = (e.target as Element).closest("button, a, input, select, textarea, summary, label, [role=option], [role=treeitem], [role=menuitem]");
        clicks.push(c ? (c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 40)) : "-");
      };
      document.addEventListener("click", onClick, true);
      w.rv = {
        rec,
        clicks,
        stop: () => {
          mo.disconnect();
          document.removeEventListener("scroll", onScroll, true);
          document.removeEventListener("click", onClick, true);
          cancelAnimationFrame(raf);
          left = 0;
        },
      };
    },
    [acting, pressed, at, frames] as const,
  );
}
export const watched = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { rv?: { rec: Array<Record<string, any>>; clicks: string[] } };
    return { rec: w.rv?.rec.slice() ?? [], clicks: w.rv?.clicks.slice() ?? [] };
  });
export const nextFrames = (page: Page, n = 4) =>
  page.evaluate((k) => new Promise<void>((done) => { const f = (left: number) => (left ? requestAnimationFrame(() => f(left - 1)) : done()); f(k); }), n);

/** The least clearance over every record in which the button could be seen: the larger of sideways and up-or-down distance, not rounded. */
export function least(rec: Array<Record<string, any>>) {
  const seen = rec.filter((r) => r.inView);
  if (!seen.length) return { n: rec.length, seen: 0, clear: null as number | null, side: null as number | null, away: null as number | null, overlapped: 0, atPoint: 0 };
  const worst = seen.reduce((a, b) => (Math.max(b.side, b.away) < Math.max(a.side, a.away) ? b : a));
  return { n: rec.length, seen: seen.length, clear: Math.max(worst.side, worst.away), side: Math.min(...seen.map((r) => r.side)), away: worst.away, overlapped: seen.filter((r) => r.overlaps).length, atPoint: seen.filter((r) => r.atPoint).length };
}

/** Presses through the browser's own input pipeline (CDP), so hit testing and touch adjustment are the browser's. */
export async function press(page: Page, cdp: CDPSession, how: "mouse" | "tap", x: number, y: number, n: number, gap: number, hold = 0, radius = 12) {
  const down = () =>
    how === "mouse"
      ? cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 })
      : cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 7 }] });
  const up = () => (how === "mouse" ? cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }) : cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
  if (how === "mouse") await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  if (gap === 0 && hold === 0) {
    // All at once: nothing of the page's runs between the presses but what the browser itself schedules.
    await Promise.all(Array.from({ length: n }, () => [down(), up()]).flat());
    return;
  }
  for (let i = 0; i < n; i++) {
    if (i) await page.waitForTimeout(gap);
    await down();
    if (hold) await page.waitForTimeout(hold);
    await up();
  }
}

/** Everything the browser stores for this origin that an act could change: localStorage, and every IndexedDB store, keys and values. */
export const stored = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, unknown> = { local: Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])) };
    const dbs = await indexedDB.databases();
    for (const { name } of dbs) {
      if (!name) continue;
      const db = await new Promise<IDBDatabase>((res, rej) => { const o = indexedDB.open(name); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
      const stores: Record<string, unknown> = {};
      for (const s of [...db.objectStoreNames]) {
        const tx = db.transaction(s).objectStore(s);
        const [keys, vals] = await Promise.all([
          new Promise<unknown[]>((res, rej) => { const r = tx.getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
          new Promise<unknown[]>((res, rej) => { const r = tx.getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
        ]);
        stores[s] = keys.map((k, i) => [k, vals[i]]);
      }
      out[`idb:${name}`] = stores;
      db.close();
    }
    return JSON.stringify(out);
  });

/** Where the focus is, in words a person could check. */
export const focusOf = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body || e === document.documentElement) return "nothing";
    return `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid") ?? e.id ?? ""}] ${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 50)}`;
  });
