/**
 * CSA-1 only (not part of any suite): F-7's cause. One press on the version menu's Withdraw approval… (or Restore
 * approval…), with every call that can move the page or focus wrapped (focus, scrollIntoView, scrollTop, scrollBy,
 * scrollTo), and the acting button, the panel and what is under the pressed place read after each of them, at every
 * animation frame's start and end, and between frames. Prints a timeline. Reads only.
 */
import { appendFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openSample, openVersionMenu, showInspector } from "./workspace";

const SIZES = (process.env.TRACE_SIZES ?? "360x640,320x568,390x844").split(",");
const RATE = Number(process.env.TRACE_RATE ?? 1);
const OUT = process.env.TRACE_OUT;
/** The counterfactual: the same build and the same calls, but the two focus calls made by timers do not scroll. */
const STILL = process.env.TRACE_STILL === "1";
const narrow = async (page: Page) => (await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow";
async function closeSheet(page: Page) {
  if ((await narrow(page)) && (await page.getByTestId("inspector").isVisible())) {
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByTestId("inspector")).toBeHidden();
  }
}
for (const which of ["withdraw", "restore"] as const)
  for (const size of SIZES)
    test(`F-7 ${which} ${size} rate ${RATE}`, async ({ page }) => {
      test.setTimeout(120_000);
      const [width, height] = size.split("x").map(Number);
      await page.setViewportSize({ width: width!, height: height! });
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
      await page.goto("/");
      await openSample(page);
      await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      await showInspector(page);
      await page.getByTestId("tab-publish").click();
      if (which === "restore") {
        await page.getByTestId("withdraw").click();
        await page.getByTestId("withdraw-confirm-button").click();
        await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      }
      await closeSheet(page);
      await openVersionMenu(page);
      const item = page.getByTestId(`version-${which}`);
      await item.scrollIntoViewIfNeeded();
      const b = (await item.boundingBox())!;
      const box = { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height };
      await page.evaluate(([box, which, still]) => {
        let inTimer = false;
        const timer = window.setTimeout.bind(window);
        (window as unknown as { setTimeout: unknown }).setTimeout = (f: () => void, ms?: number, ...rest: unknown[]) => timer(() => { inTimer = true; try { f(); } finally { inTimer = false; } }, ms, ...(rest as []));
        const w = { t0: 0, log: [] as Array<Record<string, unknown>> };
        (window as unknown as { __f7: typeof w }).__f7 = w;
        const acting = () => document.querySelector<HTMLElement>(`[data-testid="${which}-confirm-button"]`);
        const panel = () => document.querySelector<HTMLElement>('[data-testid="inspector"]');
        const pts: Array<[number, number]> = [];
        for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98]) for (const fy of [0.08, 0.5, 0.92]) pts.push([box.left + fx * (box.right - box.left), box.top + fy * (box.bottom - box.top)]);
        const now = () => Math.round((performance.now() - w.t0) * 100) / 100;
        const read = () => {
          const a = acting()?.getBoundingClientRect();
          const p = panel();
          const row = acting()?.parentElement as HTMLElement | undefined;
          return {
            act: a ? [Math.round(a.left), Math.round(a.top * 10) / 10, Math.round(a.right), Math.round(a.bottom * 10) / 10] : null,
            scroll: p ? Math.round(p.scrollTop * 10) / 10 : null,
            max: p ? p.scrollHeight - p.clientHeight : null,
            pad: row ? `${row.style.paddingTop || 0}/${row.style.paddingBottom || 0}` : null,
            order: row?.hasAttribute("data-swapped") ?? null,
            under: a ? pts.filter(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && (acting()!.contains(e)); }).length : 0,
            focus: (document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.textContent?.slice(0, 20) ?? "").trim(),
          };
        };
        const say = (what: string, extra: Record<string, unknown> = {}) => { if (w.t0) w.log.push({ t: now(), what, ...extra, ...read() }); };
        const where = () => (new Error().stack ?? "").split("\n").slice(3, 7).map((l) => l.trim().replace(/https?:\/\/[^/]+\/_next\/static\/chunks\//g, "").replace(/^at /, "")).join(" < ");
        const wrap = (o: object, k: string) => {
          const f = (o as Record<string, (...a: unknown[]) => unknown>)[k]!;
          (o as Record<string, unknown>)[k] = function (this: Element, ...a: unknown[]) {
            const before = panel()?.scrollTop;
            if (k === "focus" && still && w.t0 && inTimer) a = [{ preventScroll: true }];
            const r = f.apply(this, a);
            if (acting()) say(`${k}(${a.length ? JSON.stringify(a[0]) : ""}) on ${this === (window as unknown) ? "window" : (this.getAttribute?.("data-testid") ?? (this.textContent ?? "").trim().slice(0, 24))}`, { from: before, by: where() });
            return r;
          };
        };
        wrap(HTMLElement.prototype, "focus");
        wrap(Element.prototype, "scrollIntoView");
        const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop")!;
        Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get: d.get, set(v: number) {
          const before = d.get!.call(this);
          d.set!.call(this, v);
          const after = d.get!.call(this);
          if (acting() && before !== after) say(`scrollTop ${before} -> ${after}`, { by: where() });
        } });
        new MutationObserver((ms) => { if (acting()) say(`dom: ${ms.length} change(s)${ms.some((m) => [...m.addedNodes].some((n) => n instanceof Element && (n.matches(`[data-testid="${which}-confirm"]`) || !!n.querySelector(`[data-testid="${which}-confirm"]`)))) ? ", the question added" : ""}`); }).observe(document.body, { childList: true, subtree: true });
        document.addEventListener("scroll", (e) => say(`scroll event on ${(e.target as Element).getAttribute?.("data-testid") ?? "document"}`), true);
        window.addEventListener("click", (e) => {
          if (!(e.target as Element).closest(`[data-testid="version-${which}"]`)) return;
          w.t0 = performance.now();
          let n = 0;
          const raf = () => {
            const k = ++n;
            say(`frame ${k} begins`);
            const ch = new MessageChannel();
            ch.port1.onmessage = () => say(`frame ${k} drawn`);
            ch.port2.postMessage(0);
            if (k < 14) requestAnimationFrame(raf);
          };
          requestAnimationFrame(raf);
        }, { capture: true, once: true });
      }, [box, which, STILL] as const);
      const cdp = await page.context().newCDPSession(page);
      if (RATE > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
      await page.mouse.click((box.left + box.right) / 2, (box.top + box.bottom) / 2);
      await page.waitForTimeout(400 * RATE);
      const log = await page.evaluate(() => (window as unknown as { __f7: { log: Array<Record<string, unknown>> } }).__f7.log);
      const text = [`== ${which} at ${size}, processor 1/${RATE}${STILL ? ", the timers' focus made not to scroll" : ""}; the pressed item: x ${box.left.toFixed(0)}-${box.right.toFixed(0)}, y ${box.top.toFixed(1)}-${box.bottom.toFixed(1)}`, ...log.map((l) => `${String(l.t).padStart(7)} ms  ${l.what}; acting ${JSON.stringify(l.act)}, scroll ${l.scroll}/${l.max}, space ${l.pad}${l.order ? ", changed over" : ""}, over ${l.under} of 21 points, focus "${l.focus}"${l.by ? `\n             by ${l.by}` : ""}`), ""].join("\n");
      if (OUT) appendFileSync(OUT, text + "\n");
      else console.log(text);
    });
