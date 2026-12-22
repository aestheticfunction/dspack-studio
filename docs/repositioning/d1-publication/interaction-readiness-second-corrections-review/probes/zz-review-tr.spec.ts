/**
 * Interaction-readiness corrections review: this review's ADDITIONAL probe, for the targeted revisions (TR-1) at the
 * revised head of pull request #199. Not part of any suite: copy to e2e/ of a worktree, with
 * zz-review.playwright.config.ts at its root (REVIEW_EXTRA=zz-review-tr.spec.ts REVIEW_ONLY=none).
 *
 * The original review's probe (zz-review-ir.spec.ts) is run unchanged beside this one. This file adds what that probe
 * did not look at. It mostly observes: each case writes what it saw as a JSON line to REVIEW_OBS. REVIEW_ASSERT=1
 * switches the expectations on. REVIEW_PART names the parts to run (comma-separated); all when unset.
 *
 *   F1  The two multi-line fields (edit-summary, state-description-input), one Tab from the control before each, from
 *       EVERY whole-pixel panel position at which that control can be tapped and the field's foot is within 10 px
 *       above the bar's top or below it (the candidate's P6 takes every twentieth such position). Where the field
 *       ends up against sheet-next; whether Summary's hint is shown; how much room is left above the bar.
 *   F2  The same at a device pixel ratio of 3, where a panel can rest at thirds of a pixel: only the positions at which
 *       the field's foot is within 2 px of the bar's top (the correction decides "overlaps" with a 0.5 px tolerance).
 *   X1  The reported 1.7 px case, looked at: the field's box against the bar, the focus indicator's computed styles
 *       before and after focus, and a picture.
 *   PB  The original probe's pairwise search (its Q5), backwards: from every wheel position and every control shown
 *       clear there, one Shift+Tab. PF: the same forwards at the two sizes Q5 did not take (320x568, 800x360).
 *   J1  IR-RL-8: the Examples tab's JSON field (eight rows), reached by Tab from every twentieth panel position at
 *       which the control before it can be tapped; and with the caret sent to its last line.
 *   M1  Pointer, not keyboard: a control pressed with the mouse (button down, 120 ms, button up; and with no pause) or
 *       tapped, when the correction moves the panel a frame after focus arrives. Is the click still delivered to it?
 *       (a) a checkbox wholly shown whose hint is under the bar (the I4-D2 step, as at 143e516);
 *       (b) a control partly under the bar (the TR1-D1 step, new), pressed 3 px above the bar and 3 px below its top.
 *
 * Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { showInspector } from "./workspace";

const ASSERT = process.env.REVIEW_ASSERT === "1";
const PART = process.env.REVIEW_PART ?? "";
const want = (part: string) => !PART || PART.split(",").includes(part);
const SHOTS = process.env.REVIEW_SHOTS ?? "";
const note = (o: Record<string, unknown>) => {
  if (process.env.REVIEW_OBS) appendFileSync(process.env.REVIEW_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 12_000 });

const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};

type Seen = {
  id: string;
  tag: string;
  inPanel: boolean;
  top: number;
  bottom: number;
  height: number;
  port: [number, number];
  bar: { id: string | null; top: number; bottom: number; contains: boolean } | null;
  tabs: { top: number; bottom: number; contains: boolean } | null;
  underBar: number;
  underTabs: number;
  shown: number;
  points: string[];
  hints: Array<{ id: string; top: number; bottom: number; shown: number }>;
  scrollTop: number;
};

/** The focused element, measured as the original probe measures it (the same bands and the same nine points). */
const see = (page: Page): Promise<Seen | null> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]');
    if (!el || !panel || el === document.body) return null;
    const visible = (e: Element) => e.getClientRects().length > 0;
    const isSticky = (e: Element) => getComputedStyle(e).position === "sticky";
    const pr = panel.getBoundingClientRect();
    const port: [number, number] = [pr.top + panel.clientTop, pr.top + panel.clientTop + panel.clientHeight];
    const bars = [...panel.querySelectorAll<HTMLElement>(".cl-bar")].filter((b) => visible(b) && isSticky(b));
    const tabsEl = [...panel.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => visible(t) && isSticky(t)) ?? null;
    const overlap = (a: [number, number], b: [number, number]) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
    const measureOf = (e: Element) => {
      const r = e.getBoundingClientRect();
      const span: [number, number] = [r.top, r.bottom];
      const h = Math.max(r.height, 0.0001);
      const inside = overlap(span, port);
      let covered = 0;
      let underBar = 0;
      let underTabs = 0;
      const bands: Array<[number, number, string]> = [];
      for (const b of bars) if (!b.contains(e)) bands.push([Math.max(b.getBoundingClientRect().top, port[0]), Math.min(b.getBoundingClientRect().bottom, port[1]), "bar"]);
      if (tabsEl && !tabsEl.contains(e)) bands.push([Math.max(tabsEl.getBoundingClientRect().top, port[0]), Math.min(tabsEl.getBoundingClientRect().bottom, port[1]), "tabs"]);
      bands.sort((a, b) => a[0] - b[0]);
      let upTo = -Infinity;
      for (const [t, b, kind] of bands) {
        const from = Math.max(t, upTo);
        if (b <= from) continue;
        const o = overlap([Math.max(span[0], port[0]), Math.min(span[1], port[1])], [from, b]);
        covered += o;
        if (kind === "bar") underBar += o;
        else underTabs += o;
        upTo = b;
      }
      return { r, underBar: underBar / h, underTabs: underTabs / h, shown: Math.max(0, inside - covered) / h };
    };
    const m = measureOf(el);
    const points: string[] = [];
    for (const fy of [0.1, 0.5, 0.9])
      for (const fx of [0.1, 0.5, 0.9]) {
        const x = m.r.left + m.r.width * fx;
        const y = m.r.top + m.r.height * fy;
        if (y < 0 || y >= innerHeight || x < 0 || x >= innerWidth) {
          points.push("off");
          continue;
        }
        const hit = document.elementFromPoint(x, y);
        const label = hit?.closest("label");
        const own = !!hit && (hit === el || el.contains(hit) || (!!label && ((label as HTMLLabelElement).control === el || label.contains(el))));
        points.push(!hit ? "none" : own ? "self" : bars.some((b) => b.contains(hit)) ? "bar" : tabsEl?.contains(hit) ? "tabs" : panel.contains(hit) ? "panel" : "outside");
      }
    const hints = (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((h): h is HTMLElement => !!h && panel.contains(h) && visible(h) && h.getBoundingClientRect().height > 0)
      .map((h) => ({ id: h.getAttribute("data-testid") ?? h.id, top: h.getBoundingClientRect().top, bottom: h.getBoundingClientRect().bottom, shown: measureOf(h).shown }));
    const b0 = bars[0];
    return {
      id: el.getAttribute("data-testid") ?? `${el.tagName}:${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 28)}`,
      tag: el.tagName,
      inPanel: panel.contains(el) && el !== panel,
      top: m.r.top,
      bottom: m.r.bottom,
      height: m.r.height,
      port,
      bar: b0 ? { id: b0.getAttribute("data-testid"), top: b0.getBoundingClientRect().top, bottom: b0.getBoundingClientRect().bottom, contains: b0.contains(el) } : null,
      tabs: tabsEl ? { top: tabsEl.getBoundingClientRect().top, bottom: tabsEl.getBoundingClientRect().bottom, contains: tabsEl.contains(el) } : null,
      underBar: m.underBar,
      underTabs: m.underTabs,
      shown: m.shown,
      points,
      hints,
      scrollTop: panel.scrollTop,
    };
  });

function verdict(s: Seen): string {
  const selfPoints = s.points.filter((p) => p === "self").length;
  if (s.shown >= 0.995 && selfPoints === 9) return "clear";
  const parts: string[] = [];
  if (s.underBar > 0.005 || s.points.includes("bar")) parts.push(s.underBar >= 0.995 || s.points.every((p) => p === "bar") ? "bar:wholly" : "bar:partly");
  if (s.underTabs > 0.005 || s.points.includes("tabs")) parts.push(s.underTabs >= 0.995 || s.points.every((p) => p === "tabs") ? "tabs:wholly" : "tabs:partly");
  if (!parts.length) parts.push(`points:${s.points.join(",")}`);
  return parts.join("+");
}
const r2 = (n: number) => Math.round(n * 100) / 100;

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
  "320x568": { width: 320, height: 568 },
  "360x800": { width: 360, height: 800 },
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "800x360": { width: 800, height: 360 },
  "844x390": { width: 844, height: 390 },
};
const FIELDS = [
  { from: "edit-name", to: "edit-summary" },
  { from: "state-title-input", to: "state-description-input" },
] as const;

/**
 * The panel positions, `step` px apart, at which `from` can be tapped (wholly between the tabs and the bar, and hit at
 * its centre) and `to`'s foot is between `above` px above the bar's top and the panel's foot. Found with focus nowhere.
 */
async function positions(page: Page, from: string, to: string, step: number, above: number, onlyNear: number | null) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await frames(page, 2);
  return page.getByTestId("inspector").evaluate(
    (p, { from, to, step, above, onlyNear }) => {
      const a = p.querySelector<HTMLElement>(`[data-testid="${from}"]`);
      const b = p.querySelector<HTMLElement>(`[data-testid="${to}"]`);
      const shown = (e: HTMLElement) => e.getClientRects().length > 0;
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && shown(x));
      const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t));
      if (!a || !b || !bar) return { error: `missing ${!a ? from : ""} ${!b ? to : ""} ${!bar ? "bar" : ""}`, at: [] as number[] };
      const pr = p.getBoundingClientRect();
      const foot = pr.top + p.clientTop + p.clientHeight;
      const max = p.scrollHeight - p.clientHeight;
      const was = p.scrollTop;
      const out: number[] = [];
      for (let t = 0; t <= max; t += step) {
        p.scrollTop = t;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const top = bar.getBoundingClientRect().top;
        const room = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
        const hit = document.elementFromPoint(ra.left + ra.width / 2, ra.top + ra.height / 2);
        const tappable = ra.top >= room - 0.5 && ra.bottom <= top + 0.5 && !!hit && (hit === a || a.contains(hit));
        const across = rb.bottom > top - above && rb.top < foot - 0.5;
        const near = onlyNear === null || Math.abs(rb.bottom - top) <= onlyNear;
        if (tappable && across && near && !out.includes(p.scrollTop)) out.push(p.scrollTop);
      }
      p.scrollTop = was;
      return { error: "", at: out };
    },
    { from, to, step, above, onlyNear },
  );
}

type Case = { field: string; at: number; before: { top: number; bottom: number; barTop: number }; after: Seen; verdict: string; gap: number; hint: number | null; hintFits: boolean | null; moved: number };

/** From each position: focus on `from` without scrolling (a tap), one Tab, and where `to` then stands. */
async function tabInto(page: Page, from: string, to: string, at: number[]): Promise<Case[]> {
  const panel = page.getByTestId("inspector");
  const out: Case[] = [];
  for (const t of at) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await panel.evaluate((p, y) => void (p.scrollTop = y), t);
    await frames(page, 2);
    await panel.getByTestId(from).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
    await frames(page, 3);
    const before = await panel.evaluate((p, id) => {
      const b = p.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.getBoundingClientRect();
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
      return { top: b.top, bottom: b.bottom, barTop: bar.getBoundingClientRect().top, scrollTop: p.scrollTop };
    }, to);
    await page.keyboard.press("Tab");
    await frames(page, 4);
    const s = await see(page);
    if (!s || s.id !== to || !s.bar) continue;
    const below = s.hints.filter((h) => h.top >= s.top);
    const room = s.bar.top - (s.tabs ? s.tabs.bottom : s.port[0]);
    out.push({
      field: to,
      at: t,
      before,
      after: s,
      verdict: verdict(s),
      gap: s.bar.top - s.bottom,
      hint: below.length ? Math.min(...below.map((h) => h.shown)) : null,
      hintFits: below.length ? Math.max(...below.map((h) => h.bottom)) - s.top <= room : null,
      moved: s.scrollTop - before.scrollTop,
    });
  }
  return out;
}

const brief = (cases: Case[]) => {
  const gaps = cases.map((c) => c.gap);
  const notClear = cases.filter((c) => c.verdict !== "clear");
  const hintUnder = cases.filter((c) => c.hint !== null && c.hint < 0.995);
  const tight = cases.filter((c) => c.gap < 8 - 0.01);
  return {
    cases: cases.length,
    notClear: notClear.length,
    notClearExamples: notClear.slice(0, 6).map((c) => ({ at: c.at, verdict: c.verdict, box: [r2(c.after.top), r2(c.after.bottom)], barTop: r2(c.after.bar!.top), shown: r2(c.after.shown) })),
    minGap: gaps.length ? r2(Math.min(...gaps)) : null,
    gapUnder8: tight.length,
    gapUnder8List: tight.map((c) => ({ at: c.at, gap: r2(c.gap), before: r2(c.before.barTop - c.before.bottom), moved: r2(c.moved), hint: c.hint === null ? null : r2(c.hint) })),
    hintNotShown: hintUnder.length,
    hintNotShownList: hintUnder.slice(0, 12).map((c) => ({ at: c.at, gap: r2(c.gap), hint: r2(c.hint!), fits: c.hintFits, before: r2(c.before.barTop - c.before.bottom), moved: r2(c.moved) })),
    underTabs: cases.filter((c) => c.after.underTabs > 0.005).length,
    movedCases: cases.filter((c) => Math.abs(c.moved) > 0.01).length,
  };
};

test.describe("corrections review TR-1", () => {
  for (const size of ["360x800", "390x844", "768x1024", "800x360", "844x390", "320x568"]) {
    test(`F1 ${size}: the two multi-line fields, one Tab from the control before, from every whole-pixel position near or under the bar`, async ({ page }, info) => {
      test.skip(!want("F1"));
      test.setTimeout(1_500_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR review ${size}`);
      await newFieldForm(page);
      const out: Record<string, unknown> = {};
      const all: Case[] = [];
      for (const f of FIELDS) {
        const found = await positions(page, f.from, f.to, 1, 10, null);
        expect(found.error).toBe("");
        const cases = await tabInto(page, f.from, f.to, found.at);
        out[f.to] = { positions: found.at.length, from: found.at[0] ?? null, to: found.at[found.at.length - 1] ?? null, ...brief(cases) };
        all.push(...cases);
      }
      note({ p: "F1", size, v: versionOf(info), dpr: await page.evaluate(() => devicePixelRatio), out });
      if (ASSERT) {
        expect(all.filter((c) => c.verdict.includes("bar")).map((c) => `${c.field} from ${c.at}: ${c.verdict}`), "no field under the bar").toEqual([]);
        expect(all.filter((c) => c.after.underTabs > 0.005).map((c) => `${c.field} from ${c.at}`), "no field under the tabs").toEqual([]);
        expect(all.filter((c) => c.hint !== null && c.hintFits && c.hint < 0.995).map((c) => `${c.field} from ${c.at}: hint shown ${r2(c.hint!)}`), "the hint is shown wherever it fits").toEqual([]);
      }
    });
  }

  for (const size of ["360x800", "390x844", "768x1024", "800x360", "844x390"]) {
    test(`PB ${size}: from every wheel position, and from every control shown clear there, one Shift+Tab: where the control before lands`, async ({ page }, info) => {
      test.skip(!want("PB"));
      await pairwise(page, info, size, "Shift+Tab", "PB");
    });
  }
  for (const size of ["320x568", "800x360"]) {
    test(`PF ${size}: from every wheel position, and from every control shown clear there, one Tab: where the next control lands`, async ({ page }, info) => {
      test.skip(!want("PF"));
      await pairwise(page, info, size, "Tab", "PF");
    });
  }

  /** The original probe's Q5, with the key as a parameter. */
  async function pairwise(page: Page, info: { project: { metadata: unknown } }, size: string, key: "Tab" | "Shift+Tab", p: string) {
    test.setTimeout(1_200_000);
    await page.setViewportSize(SIZES[size]!);
    await converted(page, `TR pairs ${size}`);
    await newFieldForm(page);
    const panel = page.getByTestId("inspector");
    const max = await panel.evaluate((x) => x.scrollHeight - x.clientHeight);
    const g = await panel.evaluate((x) => {
      const r = x.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: (r.top + r.bottom) / 2 };
    });
    const landed: Array<{ at: number; from: string; to: string; tag: string; verdict: string; shown: number; box: [number, number]; barTop: number | null; hint: number | null }> = [];
    let pairs = 0;
    const SEL = "button, input, select, textarea, summary, a[href], [tabindex]:not([tabindex='-1'])";
    for (let target = 0; target <= max + 39; target += 40) {
      const place = async () => {
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await panel.evaluate((x) => void (x.scrollTop = 0));
        await page.mouse.move(g.x, g.y);
        await page.mouse.wheel(0, Math.min(target, max));
        await page.waitForTimeout(90);
      };
      await place();
      const count = await panel.evaluate((x, sel) => x.querySelectorAll(sel).length, SEL);
      for (let i = 0; i < count; i++) {
        await place();
        const from = await panel.evaluate(
          (x, { k, sel }) => {
            const el = x.querySelectorAll<HTMLElement>(sel)[k];
            if (!el || (el as HTMLButtonElement).disabled || el.getClientRects().length === 0) return null;
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (!hit || !(hit === el || el.contains(hit) || hit.closest("label")?.contains(el) || (hit.closest("label") as HTMLLabelElement | null)?.control === el)) return null;
            el.focus({ preventScroll: true });
            return document.activeElement === el ? (el.getAttribute("data-testid") ?? el.tagName) : null;
          },
          { k: i, sel: SEL },
        );
        if (!from) continue;
        await frames(page, 3);
        await page.keyboard.press(key);
        await frames(page, 3);
        const s = await see(page);
        if (!s || !s.inPanel) continue;
        pairs += 1;
        const v = verdict(s);
        const below = s.hints.filter((h) => h.top >= s.top);
        const hint = below.length ? Math.min(...below.map((h) => h.shown)) : null;
        if (v !== "clear" || (hint !== null && hint < 0.995)) landed.push({ at: Math.round(s.scrollTop), from, to: s.id, tag: s.tag, verdict: v, shown: r2(s.shown), box: [Math.round(s.top), Math.round(s.bottom)], barTop: s.bar ? Math.round(s.bar.top) : null, hint: hint === null ? null : r2(hint) });
      }
    }
    const by: Record<string, number> = {};
    for (const l of landed) {
      const k = `${l.to} ${l.tag} ${l.verdict}${l.hint !== null && l.hint < 0.995 ? " hint:" + (l.hint <= 0.005 ? "hidden" : "partly") : ""}`;
      by[k] = (by[k] ?? 0) + 1;
    }
    note({ p, size, v: versionOf(info), key, max, pairs, notClear: landed.length, underBar: landed.filter((l) => l.verdict.includes("bar")).length, by, examples: landed.filter((l) => l.verdict.includes("bar") || (l.hint !== null && l.hint < 0.995)).slice(0, 12) });
    if (ASSERT) expect(landed.filter((l) => l.verdict.includes("bar")).map((l) => `${l.from} -> ${l.to} at ${l.at}: ${l.verdict}`), `${size} ${key}: no landing under a sticky bar`).toEqual([]);
  }

  for (const size of ["360x800", "390x844", "768x1024", "800x360", "844x390"]) {
    test(`J1 ${size}: IR-RL-8, the Examples tab's JSON field reached by Tab, and with the caret on its last line`, async ({ page }, info) => {
      test.skip(!want("J1"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR json ${size}`);
      const panel = page.getByTestId("inspector");
      await page.getByTestId("tab-examples").click();
      await expect(page.getByTestId("tabpanel-examples")).toBeVisible();
      const field = page.getByTestId("example-json");
      // The field is inside a <details>: open it by keyboard from its summary.
      const summary = page.getByTestId("tabpanel-examples").locator("details", { has: field }).locator("summary").first();
      await summary.scrollIntoViewIfNeeded();
      if (!(await field.isVisible())) {
        await summary.focus();
        await page.keyboard.press("Enter");
      }
      await expect(field).toBeVisible();
      const geometry = await panel.evaluate((p) => {
        const f = p.querySelector<HTMLElement>('[data-testid="example-json"]')!;
        const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
        const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && t.getClientRects().length > 0);
        const pr = p.getBoundingClientRect();
        const roomTop = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
        return { fieldHeight: f.getBoundingClientRect().height, bar: bar?.getAttribute("data-testid") ?? null, room: bar ? bar.getBoundingClientRect().top - roomTop : null, roomLess8: bar ? bar.getBoundingClientRect().top - 8 - roomTop : null, describedby: f.getAttribute("aria-describedby"), lines: (f as HTMLTextAreaElement).value.split("\n").length };
      });
      // The control before the field in the Tab order: found by Shift+Tab from it.
      await field.focus();
      await page.keyboard.press("Shift+Tab");
      const before = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement;
        e.setAttribute("data-review-before", "1");
        return e.getAttribute("data-testid") ?? e.tagName + ":" + (e.textContent ?? "").trim().slice(0, 30);
      });
      const found = await panel.evaluate((p) => {
        const a = p.querySelector<HTMLElement>("[data-review-before]")!;
        const b = p.querySelector<HTMLElement>('[data-testid="example-json"]')!;
        const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0);
        const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && t.getClientRects().length > 0);
        if (!bar) return [] as number[];
        (document.activeElement as HTMLElement | null)?.blur();
        const pr = p.getBoundingClientRect();
        const max = p.scrollHeight - p.clientHeight;
        const out: number[] = [];
        for (let t = 0; t <= max + 19; t += 20) {
          p.scrollTop = Math.min(t, max);
          const ra = a.getBoundingClientRect();
          const top = bar.getBoundingClientRect().top;
          const room = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
          const hit = document.elementFromPoint(ra.left + ra.width / 2, ra.top + ra.height / 2);
          if (ra.top >= room - 0.5 && ra.bottom <= top + 0.5 && !!hit && (hit === a || a.contains(hit)) && !out.includes(p.scrollTop)) out.push(p.scrollTop);
          void b;
        }
        return out;
      });
      const stops: Array<Record<string, unknown>> = [];
      for (const t of found) {
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await panel.evaluate((p, y) => void (p.scrollTop = y), t);
        await frames(page, 2);
        await panel.locator("[data-review-before]").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
        await frames(page, 3);
        await page.keyboard.press("Tab");
        await frames(page, 4);
        const s = await see(page);
        if (!s || s.id !== "example-json") continue;
        const reached = { verdict: verdict(s), box: [r2(s.top), r2(s.bottom)], barTop: s.bar ? r2(s.bar.top) : null, tabsBottom: s.tabs ? r2(s.tabs.bottom) : null, shown: r2(s.shown), underBar: r2(s.underBar), underTabs: r2(s.underTabs) };
        // The caret sent to the field's last line, as a designer editing the end of the data would.
        await page.keyboard.press("Control+End");
        await frames(page, 4);
        const e = (await see(page))!;
        const caret = await field.evaluate((f) => {
          const ta = f as HTMLTextAreaElement;
          const cs = getComputedStyle(ta);
          const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
          const lines = ta.value.split("\n").length;
          const r = ta.getBoundingClientRect();
          // The last line's box in the viewport (the field shows its own text from its scroll position).
          const top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + (lines - 1) * line - ta.scrollTop;
          return { top, bottom: top + line, fieldScroll: ta.scrollTop, fieldScrollMax: ta.scrollHeight - ta.clientHeight };
        });
        const lastLineShown = !!e.bar && caret.bottom <= e.bar.top + 0.5 && caret.top >= (e.tabs ? e.tabs.bottom : e.port[0]) - 0.5;
        stops.push({ at: t, reached, atEnd: { verdict: verdict(e), box: [r2(e.top), r2(e.bottom)], barTop: e.bar ? r2(e.bar.top) : null, shown: r2(e.shown), underBar: r2(e.underBar), underTabs: r2(e.underTabs), lastLine: [r2(caret.top), r2(caret.bottom)], lastLineShown, panelMoved: r2(e.scrollTop - s.scrollTop) } });
      }
      const count = (k: string, f: (x: Record<string, unknown>) => boolean) => stops.filter((x) => f(x[k] as Record<string, unknown>)).length;
      note({
        p: "J1", size, v: versionOf(info), geometry, before, positions: found.length, reached: stops.length,
        reachedClear: count("reached", (x) => x.verdict === "clear"), reachedUnderBar: count("reached", (x) => String(x.verdict).includes("bar")), reachedUnderTabs: count("reached", (x) => String(x.verdict).includes("tabs")),
        minShownReached: stops.length ? Math.min(...stops.map((x) => (x.reached as { shown: number }).shown)) : null,
        atEndLastLineShown: count("atEnd", (x) => x.lastLineShown === true), atEndUnderTabs: count("atEnd", (x) => String(x.verdict).includes("tabs")), atEndUnderBar: count("atEnd", (x) => String(x.verdict).includes("bar")),
        examples: [...stops.filter((x) => (x.reached as { verdict: string }).verdict !== "clear").slice(0, 3), ...stops.filter((x) => (x.atEnd as { verdict: string }).verdict !== "clear").slice(0, 3), ...stops.slice(0, 1)],
      });
    });
  }

  for (const size of ["390x844", "768x1024"]) {
    test(`M1 ${size}: a control pressed with the mouse, or tapped, when the panel is moved a frame after focus arrives: is the click delivered?`, async ({ page }, info) => {
      test.skip(!want("M1"));
      test.setTimeout(600_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR pointer ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      await page.evaluate(() => {
        const w = window as unknown as { __rvClicks: string[] };
        w.__rvClicks = [];
        document.addEventListener("click", (e) => w.__rvClicks.push((e.target as HTMLElement).getAttribute?.("data-testid") ?? (e.target as HTMLElement).tagName), true);
      });
      const rows: Array<Record<string, unknown>> = [];
      /** Put `id` so that `visible` px of it stand above the bar's top (its whole height and `clear` px more when `visible` is null). */
      const put = async (id: string, visible: number | null, clear = 9) => {
        if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await page.mouse.move(2, 2);
        return panel.evaluate(
          (p, { id, visible, clear }) => {
            const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
            const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
            for (let i = 0; i < 3; i++) {
              const r = el.getBoundingClientRect();
              const top = bar.getBoundingClientRect().top;
              const want = visible === null ? top - clear - r.height : top - visible;
              p.scrollTop += r.top - want;
            }
            const r = el.getBoundingClientRect();
            const hint = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean).map((h) => document.getElementById(h)).filter(Boolean)[0] as HTMLElement | undefined;
            return { top: r.top, bottom: r.bottom, left: r.left, width: r.width, height: r.height, barTop: bar.getBoundingClientRect().top, hintBottom: hint ? hint.getBoundingClientRect().bottom : null, checked: (el as HTMLInputElement).checked ?? null, scrollTop: p.scrollTop };
          },
          { id, visible, clear },
        );
      };
      const state = (id: string) =>
        panel.evaluate((p, id) => {
          const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
          const w = window as unknown as { __rvClicks: string[] };
          const clicks = w.__rvClicks.splice(0);
          if (!el) return { gone: true, clicks, top: null, bottom: null, checked: null, focused: false, scrollTop: p.scrollTop };
          const r = el.getBoundingClientRect();
          return { gone: false, clicks, top: r.top, bottom: r.bottom, checked: (el as HTMLInputElement).checked ?? null, focused: document.activeElement === el, scrollTop: p.scrollTop };
        }, id);
      const press = async (label: string, id: string, visible: number | null, yFrom: (g: { top: number; bottom: number; barTop: number }) => number, how: "held" | "instant") => {
        const g = await put(id, visible);
        await frames(page, 2);
        await state(id); // clears the click log
        const x = g.left + g.width / 2;
        const y = yFrom(g);
        const hitBefore = await page.evaluate(({ x, y }) => (document.elementFromPoint(x, y) as HTMLElement | null)?.getAttribute("data-testid") ?? document.elementFromPoint(x, y)?.tagName ?? null, { x, y });
        await page.mouse.move(x, y);
        await page.mouse.down();
        if (how === "held") {
          await frames(page, 3);
          await page.waitForTimeout(80);
        }
        const hitAtUp = await page.evaluate(({ x, y }) => (document.elementFromPoint(x, y) as HTMLElement | null)?.getAttribute("data-testid") ?? document.elementFromPoint(x, y)?.tagName ?? null, { x, y });
        await page.mouse.up();
        await frames(page, 3);
        const after = await state(id);
        const delivered = after.clicks.includes(id);
        rows.push({ label, id, how, visibleAboveBar: visible === null ? "whole" : visible, pointerAboveBar: r2(g.barTop - y), pointerBelowTop: r2(y - g.top), hitBefore, hitAtUp, delivered, clicks: after.clicks, panelMoved: r2(after.scrollTop - g.scrollTop), toggled: g.checked === null || after.gone ? null : g.checked !== after.checked, gone: after.gone, focused: after.focused });
      };
      // (a) the I4-D2 step: a checkbox wholly shown, 9 px clear of the bar, its hint under the bar.
      for (const how of ["held", "instant"] as const) await press("a: wholly shown, its hint under the bar; pressed at its centre", "new-field-required", null, (g) => (g.top + g.bottom) / 2, how);
      // (b) the TR1-D1 step: a control partly under the bar; pressed 3 px above the bar, and 3 px below its own top.
      for (const id of ["new-field-required", "new-field-cancel"])
        for (const how of ["held", "instant"] as const) {
          const h = (await put(id, null)).height;
          const visible = Math.min(Math.max(8, Math.round(h) - 3), 14);
          await press(`b: ${visible} px of it above the bar; pressed 3 px above the bar`, id, visible, (g) => g.barTop - 3, how);
          await press(`b: ${visible} px of it above the bar; pressed 3 px below its top`, id, visible, (g) => g.top + 3, how);
        }
      note({ p: "M1", size, v: versionOf(info), rows });
    });
  }
});

test.describe("corrections review TR-1, device pixel ratio 3 with touch", () => {
  test.use({ deviceScaleFactor: 3, hasTouch: true });
  for (const size of ["360x800", "390x844", "844x390"]) {
    test(`F2 ${size}: the two fields from every third-of-a-pixel position at which the field's foot is within 2 px of the bar's top`, async ({ page }, info) => {
      test.skip(!want("F2"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `TR thirds ${size}`);
      await newFieldForm(page);
      const out: Record<string, unknown> = {};
      const all: Case[] = [];
      for (const f of FIELDS) {
        const found = await positions(page, f.from, f.to, 1 / 3, 10, 2);
        expect(found.error).toBe("");
        const cases = await tabInto(page, f.from, f.to, found.at);
        out[f.to] = { positions: found.at.length, ...brief(cases), all: cases.map((c) => ({ at: r2(c.at), before: r2(c.before.barTop - c.before.bottom), gap: r2(c.gap), moved: r2(c.moved), verdict: c.verdict, hint: c.hint === null ? null : r2(c.hint) })) };
        all.push(...cases);
      }
      note({ p: "F2", size, v: versionOf(info), dpr: await page.evaluate(() => devicePixelRatio), out });
      if (ASSERT) expect(all.filter((c) => c.hint !== null && c.hintFits && c.hint < 0.995).map((c) => `${c.field} from ${c.at}: hint shown ${r2(c.hint!)}`), "the hint is shown wherever it fits").toEqual([]);
    });
  }

  test("M2 390x844: the same controls tapped (touch), partly under the bar and with a hint under it", async ({ page }, info) => {
    test.skip(!want("M2"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "TR touch");
    await newFieldForm(page);
    const panel = page.getByTestId("inspector");
    await page.evaluate(() => {
      const w = window as unknown as { __rvClicks: string[] };
      w.__rvClicks = [];
      document.addEventListener("click", (e) => w.__rvClicks.push((e.target as HTMLElement).getAttribute?.("data-testid") ?? (e.target as HTMLElement).tagName), true);
    });
    const rows: Array<Record<string, unknown>> = [];
    for (const [label, id, visible, where] of [
      ["a: wholly shown, its hint under the bar; tapped at its centre", "new-field-required", null, "centre"],
      ["b: partly under the bar; tapped 3 px above the bar", "new-field-required", 12, "strip"],
      ["b: partly under the bar; tapped 3 px above the bar", "new-field-cancel", 14, "strip"],
    ] as const) {
      if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const g = await panel.evaluate(
        (p, { id, visible }) => {
          const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
          const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
          for (let i = 0; i < 3; i++) {
            const r = el.getBoundingClientRect();
            const top = bar.getBoundingClientRect().top;
            p.scrollTop += r.top - (visible === null ? top - 9 - r.height : top - visible);
          }
          const r = el.getBoundingClientRect();
          (window as unknown as { __rvClicks: string[] }).__rvClicks.splice(0);
          return { top: r.top, bottom: r.bottom, x: r.left + r.width / 2, barTop: bar.getBoundingClientRect().top, checked: (el as HTMLInputElement).checked ?? null, scrollTop: p.scrollTop };
        },
        { id, visible },
      );
      await frames(page, 2);
      const y = where === "centre" ? (g.top + g.bottom) / 2 : g.barTop - 3;
      await page.touchscreen.tap(g.x, y);
      await frames(page, 4);
      const after = await panel.evaluate((p, id) => {
        const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
        return { clicks: (window as unknown as { __rvClicks: string[] }).__rvClicks.splice(0), checked: el ? ((el as HTMLInputElement).checked ?? null) : null, gone: !el, scrollTop: p.scrollTop };
      }, id);
      rows.push({ label, id, delivered: after.clicks.includes(id), clicks: after.clicks, panelMoved: r2(after.scrollTop - g.scrollTop), toggled: g.checked === null || after.gone ? null : g.checked !== after.checked, gone: after.gone });
    }
    note({ p: "M2", v: versionOf(info), rows });
  });
});

test.describe("corrections review TR-1, the 1.7 px case pictured", () => {
  test.use({ deviceScaleFactor: 2 });
  test("X1 390x844: state-description-input reached by Tab where the browser leaves it less than 8 px above the bar", async ({ page }, info) => {
    test.skip(!want("X1"));
    test.setTimeout(600_000);
    await page.setViewportSize(SIZES["390x844"]!);
    await converted(page, "TR tight");
    await newFieldForm(page);
    const f = FIELDS[1];
    const found = await positions(page, f.from, f.to, 1, 10, null);
    const cases = await tabInto(page, f.from, f.to, found.at);
    const tight = cases.filter((c) => c.verdict === "clear" && c.gap < 8 - 0.01).sort((a, b) => a.gap - b.gap);
    const rows: Array<Record<string, unknown>> = [];
    const field = page.getByTestId(f.to);
    const styleOf = () =>
      field.evaluate((e) => {
        const cs = getComputedStyle(e);
        return { outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} offset ${cs.outlineOffset}`, borderBottom: `${cs.borderBottomWidth} ${cs.borderBottomStyle} ${cs.borderBottomColor}`, borderTop: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, boxShadow: cs.boxShadow, focusVisible: e.matches(":focus-visible") };
      });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const unfocused = await styleOf();
    for (const c of tight.slice(0, 3)) {
      const again = await tabInto(page, f.from, f.to, [c.at]);
      const s = again[0]!;
      const focused = await styleOf();
      // What is drawn at the field's lowest pixel row and just below it: the element hit, 0.5 px above its foot and 0.5 px below.
      const edge = await field.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const name = (y: number) => {
          const h = document.elementFromPoint(r.left + r.width / 2, y) as HTMLElement | null;
          return h ? (h.getAttribute("data-testid") ?? h.tagName + "." + h.className.toString().split(" ")[0]) : null;
        };
        return { insideFoot: name(r.bottom - 0.5), belowFoot: name(r.bottom + 0.5), atBarTop: name(document.querySelector<HTMLElement>('[data-testid="sheet-next"]')!.getBoundingClientRect().top + 0.5) };
      });
      rows.push({ at: c.at, gap: r2(s.gap), box: [r2(s.after.top), r2(s.after.bottom)], barTop: r2(s.after.bar!.top), verdict: s.verdict, points: s.after.points.join(","), moved: r2(s.moved), focused, edge });
      if (SHOTS) {
        const clip = { x: 0, y: Math.max(0, s.after.top - 60), width: 390, height: Math.min(844, s.after.bar!.bottom + 4) - Math.max(0, s.after.top - 60) };
        await page.screenshot({ path: `${SHOTS}/x1-${versionOf(info)}-from-${c.at}-gap-${r2(s.gap)}px.png`, clip });
      }
    }
    note({ p: "X1", v: versionOf(info), dpr: await page.evaluate(() => devicePixelRatio), positions: found.at.length, cases: cases.length, tight: tight.length, gaps: tight.map((c) => ({ at: c.at, gap: r2(c.gap) })), unfocused, rows });
  });
});
