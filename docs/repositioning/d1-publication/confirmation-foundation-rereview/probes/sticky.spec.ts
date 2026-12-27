/**
 * Re-review probe S: what the sticky-bar rule does for each thing in the panel that can take the focus, with the canvas's question open.
 * For every focusable element in the inspector, and for the panel itself: the panel is put back where it stood, the element is given the
 * focus, and where the panel then stands is read, with whether the bar covers the element. Run on the reviewed build and on the corrected one;
 * the two lists are compared outside (the correction should change the panel's own row and no other).
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought, id } from "../confirmations";
import { nextFrames, note, press, rect } from "./lib";

const SIZES = (process.env.RV_SIZES ?? "280x620,320x568,390x844").split(",");
for (const size of SIZES)
  test(`S ${size}: the focus given to each thing in the panel, the question open`, async ({ page }, info) => {
    const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
    const own = CONTROLS["Restore approval…"]!;
    await own.ready(page, size);
    const cdp = await page.context().newCDPSession(page);
    const CANVAS = id("refusal-restore");
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByTestId("inspector")).toBeHidden();
    await brought(page, CANVAS, 1);
    const p = (await rect(page, CANVAS))!;
    await press(page, cdp, "tap", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0, 8);
    await expect(page.locator(own.acting)).toBeVisible();
    await nextFrames(page, 4);
    const rows = await page.evaluate(async ([acting]) => {
      const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]')!;
      const q = document.querySelector<HTMLElement>(acting!)!.closest<HTMLElement>('[role="group"]')!;
      const frames = (n: number) => new Promise<void>((done) => { const f = (k: number) => (k ? requestAnimationFrame(() => f(k - 1)) : done()); f(n); });
      const base = panel.scrollTop;
      const els = [panel, ...panel.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, summary, [tabindex]")].filter((e) => !e.hasAttribute("disabled") && e.getClientRects().length > 0);
      const out: Array<Record<string, unknown>> = [];
      for (const [i, e] of els.entries()) {
        (document.activeElement as HTMLElement | null)?.blur();
        panel.scrollTop = base;
        await frames(2);
        const actingBefore = document.querySelector<HTMLElement>(acting!)!.getBoundingClientRect().top;
        e.focus({ preventScroll: false });
        await frames(3);
        const [b, r] = [q.getBoundingClientRect(), e.getBoundingClientRect()];
        out.push({ i, what: `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid") ?? (e.textContent ?? "").trim().slice(0, 24)}]`, isPanel: e === panel, inQuestion: q.contains(e), took: document.activeElement === e, scrollBy: panel.scrollTop - base, actingMovedBy: Math.round((document.querySelector<HTMLElement>(acting!)!.getBoundingClientRect().top - actingBefore) * 10) / 10, coveredByQuestion: !q.contains(e) && e !== panel && r.bottom > b.top + 0.5 && r.top < b.bottom - 0.5 && r.right > b.left && r.left < b.right });
      }
      return out;
    }, [own.acting] as const);
    note({ p: "S", size, v, n: rows.length, rows });
  });
