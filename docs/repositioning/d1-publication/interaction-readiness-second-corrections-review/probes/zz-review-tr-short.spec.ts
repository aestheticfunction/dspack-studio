/**
 * Interaction-readiness corrections review: IR-RL-8 at viewports shorter than any other probe's. Not part of any
 * suite: copy to e2e/ of a worktree, with zz-review.playwright.config.ts at its root
 * (REVIEW_EXTRA=zz-review-tr-short.spec.ts REVIEW_ONLY=none). It only observes; one JSON line a test to REVIEW_OBS.
 *
 * zz-review-tr.spec.ts (J1) found the Examples tab's JSON field (eight rows, 172.75 px) shorter than the room between
 * the tabs and sheet-next at every size it took, by 0.4 px at 800x360. Here the viewport is short enough for the field
 * to be taller than the room (568x320, a small phone on its side; 640x340), and 667x375 for comparison:
 *
 *   J2  The field given twelve lines of text; reached by Tab from the control before it, from every twentieth panel
 *       position at which that control can be tapped: where the field's top and foot stand against the tabs and the
 *       bar, and whether its first line is shown. Then the caret sent to the last line (Control+End): whether the last
 *       line is shown, and where the field then stands. Then one character typed.
 *
 * Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { showInspector } from "./workspace";

const note = (o: Record<string, unknown>) => {
  if (process.env.REVIEW_OBS) appendFileSync(process.env.REVIEW_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 12_000 });
const r2 = (n: number) => Math.round(n * 100) / 100;
const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};
const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");
async function converted(page: Page, name: string) {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP()] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(page.getByTestId("data-fields")).toBeVisible();
  return id;
}

/** The JSON field against the panel's tabs and bar, and one of its lines (0 the first, -1 the last) in the viewport. */
const where = (page: Page, lineIndex: number) =>
  page.getByTestId("inspector").evaluate((p, lineIndex) => {
    const ta = p.querySelector<HTMLTextAreaElement>('[data-testid="example-json"]')!;
    const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0) ?? null;
    const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && t.getClientRects().length > 0) ?? null;
    const pr = p.getBoundingClientRect();
    const roomTop = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
    const barTop = bar ? bar.getBoundingClientRect().top : pr.top + p.clientTop + p.clientHeight;
    const r = ta.getBoundingClientRect();
    const cs = getComputedStyle(ta);
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    const lines = ta.value.split("\n").length;
    const k = lineIndex < 0 ? lines + lineIndex : lineIndex;
    const top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + k * line - ta.scrollTop;
    const inField = top >= r.top - 0.5 && top + line <= r.bottom + 0.5;
    return {
      focused: document.activeElement === ta,
      bar: bar?.getAttribute("data-testid") ?? null,
      box: [r.top, r.bottom] as [number, number],
      roomTop,
      barTop,
      room: barTop - roomTop,
      underTabs: Math.max(0, Math.min(r.bottom, roomTop) - r.top),
      underBar: Math.max(0, r.bottom - Math.max(r.top, barTop)),
      line: [top, top + line] as [number, number],
      lineShown: inField && top >= roomTop - 0.5 && top + line <= barTop + 0.5,
      fieldScroll: ta.scrollTop,
      panelScroll: p.scrollTop,
      caret: ta.selectionStart,
      length: ta.value.length,
    };
  }, lineIndex);

for (const [size, vp] of Object.entries({ "568x320": { width: 568, height: 320 }, "640x340": { width: 640, height: 340 }, "667x375": { width: 667, height: 375 } })) {
  test(`J2 ${size}: the JSON field with twelve lines, reached by Tab; then the caret on its last line; then a character typed`, async ({ page }, info) => {
    test.setTimeout(600_000);
    await page.setViewportSize(vp);
    await converted(page, `TR short ${size}`);
    const panel = page.getByTestId("inspector");
    await page.getByTestId("tab-examples").click();
    await expect(page.getByTestId("tabpanel-examples")).toBeVisible();
    const field = page.getByTestId("example-json");
    const summary = page.getByTestId("tabpanel-examples").locator("details", { has: field }).locator("summary").first();
    await summary.scrollIntoViewIfNeeded();
    if (!(await field.isVisible())) {
      await summary.focus();
      await page.keyboard.press("Enter");
    }
    await expect(field).toBeVisible();
    await field.fill(JSON.stringify(Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`field${i}`, `value ${i}`])), null, 2));
    const layout = await page.locator(".cl").first().getAttribute("data-layout");
    await field.focus();
    await page.keyboard.press("Shift+Tab");
    const before = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement;
      e.setAttribute("data-review-before", "1");
      return e.getAttribute("data-testid") ?? e.tagName + ":" + (e.textContent ?? "").trim().slice(0, 30);
    });
    const found = await panel.evaluate((p) => {
      const a = p.querySelector<HTMLElement>("[data-review-before]")!;
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
      const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && t.getClientRects().length > 0);
      (document.activeElement as HTMLElement | null)?.blur();
      const pr = p.getBoundingClientRect();
      const max = p.scrollHeight - p.clientHeight;
      const out: number[] = [];
      for (let t = 0; t <= max + 19; t += 20) {
        p.scrollTop = Math.min(t, max);
        const ra = a.getBoundingClientRect();
        const top = bar ? bar.getBoundingClientRect().top : pr.top + p.clientTop + p.clientHeight;
        const room = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
        const hit = document.elementFromPoint(ra.left + ra.width / 2, ra.top + ra.height / 2);
        if (ra.top >= room - 0.5 && ra.bottom <= top + 0.5 && !!hit && (hit === a || a.contains(hit)) && !out.includes(p.scrollTop)) out.push(p.scrollTop);
      }
      return out;
    });
    const stops: Array<Record<string, unknown>> = [];
    for (const t of found) {
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      // The caret back on the first line, as when the field was last left there, and the field's own text scrolled to its top.
      await field.evaluate((e) => {
        (e as HTMLTextAreaElement).setSelectionRange(0, 0);
        e.scrollTop = 0;
      });
      await panel.evaluate((p, y) => void (p.scrollTop = y), t);
      await frames(page, 2);
      await panel.locator("[data-review-before]").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
      await frames(page, 3);
      await page.keyboard.press("Tab");
      await frames(page, 4);
      const reached = await where(page, 0);
      if (!reached.focused) continue;
      await page.keyboard.press("Control+End");
      await frames(page, 4);
      const atEnd = await where(page, -1);
      await page.keyboard.type(" ");
      await frames(page, 4);
      const typed = await where(page, -1);
      await page.keyboard.press("Backspace");
      const brief = (w: typeof reached) => ({ box: [r2(w.box[0]), r2(w.box[1])], roomTop: r2(w.roomTop), barTop: r2(w.barTop), underTabs: r2(w.underTabs), underBar: r2(w.underBar), line: [r2(w.line[0]), r2(w.line[1])], lineShown: w.lineShown, fieldScroll: r2(w.fieldScroll), panelScroll: r2(w.panelScroll) });
      stops.push({ at: t, reached: brief(reached), atEnd: brief(atEnd), typed: brief(typed) });
    }
    const g = stops[0]?.reached as { box: number[]; roomTop: number; barTop: number } | undefined;
    const count = (k: string, f: (x: { underTabs: number; underBar: number; lineShown: boolean }) => boolean) => stops.filter((s) => f(s[k] as { underTabs: number; underBar: number; lineShown: boolean })).length;
    note({
      p: "J2", size, v: versionOf(info), layout, before, bar: (await where(page, 0)).bar,
      fieldHeight: g ? r2(g.box[1] - g.box[0]) : null, room: g ? r2(g.barTop - g.roomTop) : null,
      positions: found.length, reached: stops.length,
      reachedTopKept: count("reached", (x) => x.underTabs < 0.5), reachedFirstLineShown: count("reached", (x) => x.lineShown), reachedUnderBar: count("reached", (x) => x.underBar > 0.5),
      reachedUnderBarPx: [...new Set(stops.map((s) => (s.reached as { underBar: number }).underBar))],
      atEndLastLineShown: count("atEnd", (x) => x.lineShown), atEndUnderTabs: count("atEnd", (x) => x.underTabs > 0.5), atEndUnderBar: count("atEnd", (x) => x.underBar > 0.5),
      typedLastLineShown: count("typed", (x) => x.lineShown),
      examples: stops.slice(0, 2).concat(stops.slice(-1)),
    });
  });
}
