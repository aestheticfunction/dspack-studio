/**
 * Interaction-readiness corrections review: the pointer probe's supplement. Not part of any suite: copy to e2e/ of a
 * worktree, with zz-review.playwright.config.ts at its root (REVIEW_EXTRA=zz-review-tr-label.spec.ts REVIEW_ONLY=none).
 *
 * zz-review-tr-pointer.spec.ts presses the checkbox itself. A designer may as well press its label, or a text field
 * that has guidance below it. This file observes those, with the mouse held as an ordinary click is (button down,
 * three frames and 80 ms, button up), REVIEW_N times a case (3 unless set), at 390x844 and 768x1024:
 *
 *   ML  "Always supplied" (new-field-required): the checkbox placed 9 px clear of the bar with its hint under it, and
 *       with 14 px of it above the bar; pressed on its LABEL (the label's centre, or 3 px above the bar). Was a click
 *       delivered to the label, and was the checkbox toggled?
 *   MF  A text field with guidance below it (new-field-example), placed 9 px clear of the bar with its hint under it
 *       and pressed at its centre; then one character typed. Has it focus, and did it take the character?
 *   MS  The select with guidance below it (new-field-kind): well clear of the bar (control); 9 px clear with its hint
 *       under the bar; with 14 px of it above the bar, pressed 3 px above the bar. 300 ms after the release: is its
 *       list open (the :open pseudo-class), and was a click delivered to it? Escape closes it after each trial.
 *
 * The helpers are zz-review-tr-pointer.spec.ts's own, copied. It only observes. Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { openSample, showInspector } from "./workspace";

const N = Math.max(1, Number(process.env.REVIEW_N ?? 3));
const PART = process.env.REVIEW_PART ?? "";
const want = (part: string) => !PART || PART.split(",").includes(part);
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
async function newFieldForm(page: Page) {
  const add = page.getByTestId("add-data-field");
  await add.scrollIntoViewIfNeeded();
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.keyboard.type("Subtitle");
}
const SIZES: Record<string, { width: number; height: number }> = {
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "844x390": { width: 844, height: 390 },
  "1024x768": { width: 1024, height: 768 },
  "1440x900": { width: 1440, height: 900 },
};

/** Every click is logged with the control it was delivered to; with `swallow`, it is also stopped before the application sees it. */
const logClicks = (page: Page, swallow: boolean) =>
  page.evaluate((swallow) => {
    const w = window as unknown as { __rvClicks: string[] };
    w.__rvClicks = [];
    document.addEventListener(
      "click",
      (e) => {
        const t = e.target as HTMLElement;
        w.__rvClicks.push(t.getAttribute?.("data-rv") ?? t.getAttribute?.("data-testid") ?? t.tagName);
        if (swallow) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  }, swallow);

type Placed = { top: number; bottom: number; x: number; height: number; barTop: number; barAtFoot: boolean; guidanceBottom: number | null; checked: boolean | null; scrollTop: number; hit: boolean };

/**
 * Scroll the inspector so that the control marked `sel` has `visible` px above the bar's top (or, `visible` null, is
 * wholly above it with `clear` px between). Focus is nowhere and the pointer is away while this is done.
 */
async function place(page: Page, sel: string, visible: number | null, clear: number, yOffsetFromBar: number | null): Promise<Placed> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(2, 2);
  const g = await page.getByTestId("inspector").evaluate(
    (p, { sel, visible, clear, yOffsetFromBar }) => {
      const el = p.querySelector<HTMLElement>(sel)!;
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
      for (let i = 0; i < 4; i++) {
        const r = el.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        p.scrollTop += r.top - (visible === null ? top - clear - r.height : top - visible);
      }
      const r = el.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const foot = p.getBoundingClientRect().top + p.clientTop + p.clientHeight;
      const g = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter((h) => !!h && h.getClientRects().length > 0).map((h) => h!.getBoundingClientRect().bottom);
      const x = r.left + r.width / 2;
      const y = yOffsetFromBar === null ? (r.top + r.bottom) / 2 : b.top - yOffsetFromBar;
      const hit = document.elementFromPoint(x, y);
      return { top: r.top, bottom: r.bottom, x, height: r.height, barTop: b.top, barAtFoot: Math.abs(foot - b.bottom) < 1, guidanceBottom: g.length ? Math.max(...g) : null, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, scrollTop: p.scrollTop, hit: !!hit && (hit === el || el.contains(hit)) };
    },
    { sel, visible, clear, yOffsetFromBar },
  );
  await frames(page, 2);
  return g;
}
const after = (page: Page, sel: string) =>
  page.getByTestId("inspector").evaluate((p, sel) => {
    const el = p.querySelector<HTMLElement>(sel);
    const clicks = (window as unknown as { __rvClicks: string[] }).__rvClicks.splice(0);
    return { clicks, gone: !el, checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null, focused: !!el && document.activeElement === el, scrollTop: p.scrollTop, top: el ? el.getBoundingClientRect().top : null };
  }, sel);

async function pressAt(page: Page, x: number, y: number, how: "held" | "quick" | "tap") {
  if (how === "tap") {
    await page.touchscreen.tap(x, y);
    return;
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (how === "held") {
    await frames(page, 3);
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
}

test.describe("corrections review, pointer: labels and text fields", () => {
  for (const size of ["390x844", "768x1024"]) {
    test(`ML ${size}: the checkbox's label pressed with the mouse, held`, async ({ page }, info) => {
      test.skip(!want("ML"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR label ${size}`);
      await newFieldForm(page);
      await logClicks(page, false);
      const sel = '[data-testid="new-field-required"]';
      const rows: Array<Record<string, unknown>> = [];
      for (const plan of [
        { name: "a: the checkbox wholly shown, 9 px clear, its hint under the bar; its label pressed at the label's centre", visible: null as number | null, clear: 9, y: null as number | null },
        { name: "b: 14 px of the checkbox above the bar; its label pressed 3 px above the bar", visible: 14 as number | null, clear: 0, y: 3 as number | null },
      ]) {
        const row = { case: plan.name, n: N, placed: 0, clickOnLabel: 0, toggled: 0, panelMoved: [] as number[], deliveredTo: {} as Record<string, number>, note: "" };
        for (let i = 0; i < N; i++) {
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          const g = await place(page, sel, plan.visible, plan.clear, plan.y);
          const lab = await page.getByTestId("inspector").evaluate((p, sel) => {
            const el = p.querySelector<HTMLInputElement>(sel)!;
            const l = p.querySelector<HTMLElement>(`label[for="${el.id}"]`)!;
            l.setAttribute("data-rv", "label-of-new-field-required");
            const r = l.getBoundingClientRect();
            return { x: r.left + Math.min(r.width / 2, 40), top: r.top, bottom: r.bottom };
          }, sel);
          const y = plan.y === null ? (lab.top + lab.bottom) / 2 : g.barTop - plan.y;
          if (!(y > lab.top && y < lab.bottom)) { row.note = `the label (${r2(lab.top)} to ${r2(lab.bottom)}) is not at ${r2(y)}: not a case`; continue; }
          if (plan.y === null && !(g.guidanceBottom !== null && g.guidanceBottom > g.barTop)) { row.note = "its hint is not under the bar here: not a case"; continue; }
          row.placed += 1;
          await after(page, sel);
          await pressAt(page, lab.x, y, "held");
          await frames(page, 4);
          const a = await after(page, sel);
          const to = a.clicks[0] ?? "(no click)";
          row.deliveredTo[to] = (row.deliveredTo[to] ?? 0) + 1;
          if (a.clicks.includes("label-of-new-field-required")) row.clickOnLabel += 1;
          if (!a.gone && g.checked !== a.checked) row.toggled += 1;
          row.panelMoved.push(r2(a.scrollTop - g.scrollTop));
        }
        rows.push(row);
      }
      note({ p: "ML", size, v: versionOf(info), n: N, rows });
    });

    test(`MF ${size}: a text field with a hint under the bar pressed with the mouse, held, then a character typed`, async ({ page }, info) => {
      test.skip(!want("MF"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR field ${size}`);
      await newFieldForm(page);
      await logClicks(page, false);
      const sel = '[data-testid="new-field-example"]';
      const row = { case: "new-field-example wholly shown, 9 px clear, its hint under the bar; pressed at its centre, then 'x' typed", n: N, placed: 0, focused: 0, typed: 0, clickOnField: 0, panelMoved: [] as number[], note: "" };
      for (let i = 0; i < N; i++) {
        if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
        const g = await place(page, sel, null, 9, null);
        if (!(g.guidanceBottom !== null && g.guidanceBottom > g.barTop)) { row.note = "its hint is not under the bar here: not a case"; continue; }
        row.placed += 1;
        const before = await page.locator(sel).inputValue();
        await after(page, sel);
        await pressAt(page, g.x, (g.top + g.bottom) / 2, "held");
        await frames(page, 4);
        const a = await after(page, sel);
        if (a.focused) row.focused += 1;
        if (a.clicks.includes("new-field-example")) row.clickOnField += 1;
        await page.keyboard.type("x");
        if ((await page.locator(sel).inputValue()) === before + "x" || (await page.locator(sel).inputValue()).length === before.length + 1) row.typed += 1;
        row.panelMoved.push(r2(a.scrollTop - g.scrollTop));
      }
      note({ p: "MF", size, v: versionOf(info), n: N, rows: [row] });
    });

    test(`MS ${size}: the select pressed with the mouse, held: is its list open afterwards?`, async ({ page }, info) => {
      test.skip(!want("MS"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR select ${size}`);
      await newFieldForm(page);
      await logClicks(page, false);
      const sel = '[data-testid="new-field-kind"]';
      const rows: Array<Record<string, unknown>> = [];
      for (const plan of [
        { name: "c: wholly shown, well clear of the bar; pressed at its centre (control)", visible: null as number | null, clear: 90, y: null as number | null, guided: false },
        { name: "a: wholly shown, 9 px clear, its hint under the bar; pressed at its centre", visible: null as number | null, clear: 9, y: null as number | null, guided: true },
        { name: "b: 14 px of it above the bar; pressed 3 px above the bar", visible: 14 as number | null, clear: 0, y: 3 as number | null, guided: false },
      ]) {
        const row = { case: plan.name, n: N, placed: 0, open: 0, openKnown: true, clickOnSelect: 0, focused: 0, valueBefore: "", valueAfter: "", panelMoved: [] as number[], note: "" };
        for (let i = 0; i < N; i++) {
          if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
          const g = await place(page, sel, plan.visible, plan.clear, plan.y);
          if (plan.guided && !(g.guidanceBottom !== null && g.guidanceBottom > g.barTop)) { row.note = "its hint is not under the bar here: not a case"; continue; }
          row.placed += 1;
          row.valueBefore = await page.locator(sel).inputValue();
          await after(page, sel);
          const y = plan.y === null ? (g.top + g.bottom) / 2 : g.barTop - plan.y;
          await pressAt(page, g.x, y, "held");
          await page.waitForTimeout(300);
          const open = await page.locator(sel).evaluate((el) => { try { return el.matches(":open"); } catch { return null; } });
          if (open === null) row.openKnown = false;
          if (open) row.open += 1;
          const a = await after(page, sel);
          if (a.clicks.includes("new-field-kind")) row.clickOnSelect += 1;
          if (a.focused) row.focused += 1;
          row.panelMoved.push(r2(a.scrollTop - g.scrollTop));
          await page.keyboard.press("Escape");
          await frames(page, 2);
          row.valueAfter = (await page.locator(sel).count()) ? await page.locator(sel).inputValue() : "(form closed)";
        }
        rows.push(row);
      }
      note({ p: "MS", size, v: versionOf(info), n: N, rows });
    });
  }
});
