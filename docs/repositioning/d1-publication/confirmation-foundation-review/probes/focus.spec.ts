/**
 * Review probe F: where the keyboard focus is after an act by key, in time. The act's own sequence is the candidate's Q4 (click the opener,
 * press the key on the acting button); the watching and both verdicts are the review's.
 *
 * RV_FRAMES: "normal"; "late" (every animation frame's callback RV_LATE ms late, default 116); "lost" (a focus() made from an animation
 * frame's callback does nothing: the deferred move never lands).
 * Two verdicts on the same run: `once`, the focus read one time after the act is seen (the assertion as it was at 6cae3e87); `waited`, the
 * assertion as it is at 5ea3f9b1, copied word for word, with the suite's own 5 s.
 */
import { test, expect } from "../a2ui-version";
import { CONTROLS, brought } from "../confirmations";
import { note } from "./lib";

const FRAMES = process.env.RV_FRAMES ?? "normal";
const LATE = Number(process.env.RV_LATE ?? 116);
const NAMES = (process.env.RV_ROUTES ?? "Remove step…|Remove this screen…|Discard the outline|Discard a draft|State Remove…").split("|");
const SIZE = process.env.RV_SIZES ?? "390x844";

for (const name of NAMES)
  for (const key of ["Space", "Enter"])
    test(`F ${name} ${SIZE} ${key} frames=${FRAMES}`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const v = (info.project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
      if (FRAMES === "late")
        await page.addInitScript((ms) => {
          window.requestAnimationFrame = ((cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), ms)) as typeof requestAnimationFrame;
          window.cancelAnimationFrame = ((n: number) => window.clearTimeout(n)) as typeof cancelAnimationFrame;
        }, LATE);
      if (FRAMES === "lost")
        await page.addInitScript(() => {
          let inFrame = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = ((cb: FrameRequestCallback) => raf((t) => { inFrame++; try { cb(t); } finally { inFrame--; } })) as typeof requestAnimationFrame;
          const focus = HTMLElement.prototype.focus;
          HTMLElement.prototype.focus = function (this: HTMLElement, ...a: [FocusOptions?]) { if (inFrame) return; return focus.apply(this, a); };
        });
      const c = CONTROLS[name]!;
      await c.ready(page, SIZE);
      const before = JSON.stringify(await c.items(page));
      await brought(page, c.opener, 0.7);
      await page.locator(c.opener).click();
      await expect(page.locator(c.acting)).toBeVisible();
      // Watch the focus: at every focus event and every 4 ms, from the key's press.
      await page.evaluate(() => {
        const w = window as unknown as { fx: { t0: number; log: Array<[number, string]> } };
        const what = () => { const e = document.activeElement; return !e || e === document.body || e === document.documentElement ? "nothing" : !e.isConnected ? "gone" : `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid") ?? ""}]`; };
        w.fx = { t0: 0, log: [] };
        const mark = () => { if (!w.fx.t0) return; const f = what(); const last = w.fx.log.at(-1); if (!last || last[1] !== f) w.fx.log.push([Math.round((performance.now() - w.fx.t0) * 10) / 10, f]); };
        document.addEventListener("keydown", () => { if (!w.fx.t0) { w.fx.t0 = performance.now(); w.fx.log.push([0, what()]); } }, true);
        for (const k of ["focusin", "focusout"]) document.addEventListener(k, () => queueMicrotask(mark), true);
        setInterval(mark, 4);
      });
      await page.locator(c.acting).press(key);
      await expect(page.locator(c.acting), "answered").toHaveCount(0);
      await expect.poll(async () => JSON.stringify(await c.items(page)), { message: "it acts" }).not.toBe(before);
      // As it was at 6cae3e87: read once.
      const once = await page.evaluate(() => document.activeElement !== document.body && document.activeElement !== null);
      // As it is at 5ea3f9b1, word for word.
      const focused = () =>
        page.evaluate(() => {
          const e = document.activeElement;
          if (!e || e === document.body || e === document.documentElement) return "nothing";
          const says = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.textContent?.trim();
          return e.isConnected && e.getClientRects().length > 0 && says ? "an element" : `not one a person can find: ${e.outerHTML.slice(0, 120)}`;
        });
      let waited = "passes";
      const t = Date.now();
      try { await expect.poll(focused, { message: "the focus is not lost" }).toBe("an element"); } catch { waited = `fails: ${await focused()}`; }
      const took = Date.now() - t;
      const fx = await page.evaluate(() => (window as unknown as { fx: { log: Array<[number, string]> } }).fx.log);
      const end = await page.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? null : { tag: e.tagName.toLowerCase(), testId: e.getAttribute("data-testid"), role: e.getAttribute("role"), tabindex: e.getAttribute("tabindex"), label: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 70), visible: e.getClientRects().length > 0 }; });
      // How long nothing had the focus after the key, and when it last arrived somewhere.
      let nothing = 0;
      for (let i = 0; i < fx.length; i++) if (fx[i]![1] === "nothing" || fx[i]![1] === "gone") nothing += (fx[i + 1]?.[0] ?? (end ? fx[i]![0] : 6000)) - fx[i]![0];
      note({ p: "F", name, v, key, frames: FRAMES, late: FRAMES === "late" ? LATE : 0, once, waited, waitedTookMs: took, nothingForMs: Math.round(nothing * 10) / 10, arrivedAtMs: end ? fx.at(-1)?.[0] : null, end, log: fx });
      if (FRAMES === "lost") return; // the verdicts are the result; read in the notes
      expect(waited, "the assertion as it is now").toBe("passes");
    });
