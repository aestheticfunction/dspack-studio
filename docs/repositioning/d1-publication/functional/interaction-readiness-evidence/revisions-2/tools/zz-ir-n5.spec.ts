/**
 * Second targeted revisions (INTERACTION-READINESS.md section 24, TR4-AC3): N-5 observed. Not part of any suite: copied
 * into e2e/ for the runs recorded and removed after; run through tools/wrapper.config.ts with EXTRA=zz-ir-n5.spec.ts
 * ONLY=none. It only observes; IR_OBS receives one JSON line a size and field.
 *
 * P8's method (generated from the spec's own helpers, P8's position search and its geometry, at the head that adds
 * P8): from every whole-pixel panel position at which the control before the field can be tapped and the field's foot
 * lies from 10 px above the bar's top to the panel's foot, one Tab; then where the field ends against the bar's top,
 * where its focus indicator (box with its computed outline) ends, its hint, and how far the panel moved. N-5 is the
 * band of positions at which the field is left ending from half a pixel under the bar to 8 px above it. Every value is
 * synthetic.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { asUpload, closeArrived, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, tabTo, toProjects, type Ref } from "./a6-3b";
import { newProject, screen, seed, start } from "./v5";
import { openSample, showInspector } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const REFS: Ref[] = ["astryx", "shadcn"];
const NAME = "Pilot copy";
const CHECK = "Composer couldn’t check for unfinished restores, because of a problem it didn’t expect. What is shown below may be out of date.";
const CHECK_NEXT = "Reload the page to check again.";
const CHANGED = "What was copied from “Pilot copy” is no longer as it was copied, so Composer did not add it. Nothing was removed; restore the file again.";
const REMOVED = "Removed what was copied from “Pilot copy”.";
const NOT_COPY = "That file isn’t a Composer project copy. Nothing was added to your projects.";
const FINISH_STOPPED = "Finishing the restore of “Pilot copy” stopped because of a problem Composer didn’t expect. Nothing that was copied was removed.";
const RESTORE_LOCK = "composer.experimental.restore.";
const REPEAT = Math.max(1, Number(process.env.IR_REPEAT ?? 25));
/** Evidence runs only: each case's observations as JSON lines. */
const note = (o: Record<string, unknown>) => {
  if (process.env.IR_OBS) appendFileSync(process.env.IR_OBS, JSON.stringify(o) + "\n");
};
// Every test opens its own page and its own data: they run side by side.
test.describe.configure({ mode: "parallel" });

const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";

/* ================================================================== shared helpers */

/** Uncaught errors and unhandled rejections in the page, from now on. */
function pageErrors(page: Page) {
  const seen: string[] = [];
  page.on("pageerror", (e) => seen.push(String(e)));
  return seen;
}
const active = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "");
/** `n` of the page's own frames (whatever answers requestAnimationFrame), then a short wait. */
const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};

/* ================================================================== I4: the inspector's sticky bars */

const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");

/** A project whose kept screen is made a composition: a governed draft, its inspector shown with its data fields. */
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
/** The new data field's form, by keyboard: its name typed, focus on it. */
async function newFieldForm(page: Page) {
  const add = page.getByTestId("add-data-field");
  await add.scrollIntoViewIfNeeded();
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("new-field-name")).toBeFocused();
  await page.keyboard.type("Subtitle");
}

type Box = { top: number; bottom: number; left: number; right: number };
type Stop = {
  id: string;
  inPanel: boolean;
  inBar: boolean;
  box: Box;
  points: string[];
  bar: (Box & { id: string | null; height: number }) | null;
  /** The panel's sticky tabs (or, with none, its content's top edge), and whether the focused element is one of them. */
  tabsTop: number;
  tabsBottom: number;
  inTabs: boolean;
  hints: Array<Box & { id: string }>;
  /** The bottom of what the panel shows. */
  foot: number;
  padding: string;
  scrollTop: number;
};

/** Where the focused element is, against the inspector's sticky bar, its sticky tabs and its guidance. */
const measure = (page: Page): Promise<Stop | null> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]');
    if (!el || !panel) return null;
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    };
    const shown = (e: HTMLElement) => e.getClientRects().length > 0;
    const bars = [...panel.querySelectorAll<HTMLElement>(".cl-bar")].filter((b) => getComputedStyle(b).position === "sticky" && shown(b));
    const tabs = [...panel.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t));
    const pr = panel.getBoundingClientRect();
    const contentTop = pr.top + panel.clientTop;
    const pts = (t: Element) => {
      const r = t.getBoundingClientRect();
      const out: string[] = [];
      for (const fy of [0.1, 0.5, 0.9])
        for (const fx of [0.1, 0.5, 0.9]) {
          const x = r.left + r.width * fx;
          const y = r.top + r.height * fy;
          if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) {
            out.push("off");
            continue;
          }
          const hit = document.elementFromPoint(x, y);
          out.push(!hit ? "none" : t === hit || t.contains(hit) || hit.contains(t) ? "self" : bars.some((b) => b.contains(hit)) ? "bar" : tabs?.contains(hit) ? "tabs" : "other");
        }
      return out;
    };
    const bar = bars[0] ?? null;
    const hints = (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((h): h is HTMLElement => !!h && panel.contains(h) && shown(h) && h.getBoundingClientRect().height > 0);
    return {
      id: el.getAttribute("data-testid") ?? el.tagName + (el.textContent ? ":" + el.textContent.trim().slice(0, 24) : ""),
      inPanel: panel.contains(el) && el !== panel,
      inBar: !!bar && bar.contains(el),
      box: box(el),
      points: pts(el),
      bar: bar ? { id: bar.getAttribute("data-testid"), height: bar.getBoundingClientRect().height, ...box(bar) } : null,
      tabsTop: tabs ? tabs.getBoundingClientRect().top : contentTop,
      tabsBottom: tabs ? tabs.getBoundingClientRect().bottom : contentTop,
      inTabs: !!tabs && tabs.contains(el),
      hints: hints.map((h) => ({ id: h.getAttribute("data-testid") ?? h.id, ...box(h) })),
      foot: contentTop + panel.clientHeight,
      padding: panel.style.scrollPaddingBottom,
      scrollTop: panel.scrollTop,
    };
  });

/**
 * What I4-AC2 to AC4 require of one stop. A sticky bar is at the panel's foot, or, once the panel is scrolled past where
 * it stands, above what follows it; either way a control is hidden by it only where the two overlap. So: no sampled
 * point of the control is the bar and its box does not overlap the bar's (a control inside the bar: nothing covers it;
 * and, as a control on the correction (I4-AC5), the bar is not drawn over the panel's sticky tabs while it could still
 * move down, so the correction's scroll padding does not lift a confirmation over them).
 * Reached forwards, it is not placed under the panel's sticky tabs (IR-RL-5 records that backwards it can be: not I4's
 * bar, and not corrected). And the guidance that follows it, wherever it fits between the tabs and a bar below the
 * control, ends above that bar.
 */
function faults(s: Stop, forward: boolean): string[] {
  const out: string[] = [];
  const at = `${s.id} [${Math.round(s.box.top)}..${Math.round(s.box.bottom)}]`;
  if (!s.bar) return out;
  const bar = s.bar;
  if (s.inBar) {
    if (s.points.some((p) => p !== "self")) out.push(`${at}: inside the bar, covered (${s.points.join(",")})`);
    if (bar.top < s.tabsBottom - 0.5 && bar.bottom < s.foot - 0.5) out.push(`${at}: inside the bar, which is drawn over the panel's tabs (${Math.round(s.tabsTop)}..${Math.round(s.tabsBottom)}) at ${Math.round(bar.top)}..${Math.round(bar.bottom)}, above the foot at ${Math.round(s.foot)}`);
    return out;
  }
  const overlaps = s.box.bottom > bar.top + 0.5 && s.box.top < bar.bottom - 0.5;
  if (s.points.includes("bar")) out.push(`${at}: a sampled point is the bar (${s.points.join(",")}); bar at ${Math.round(bar.top)}..${Math.round(bar.bottom)}`);
  else if (overlaps) out.push(`${at}: overlaps the bar at ${Math.round(bar.top)}..${Math.round(bar.bottom)}`);
  const underTabs = !s.inTabs && s.box.bottom > s.tabsTop + 0.5 && s.box.top < s.tabsBottom - 0.5;
  if (forward && underTabs) out.push(`${at}: under the panel's sticky tabs (${Math.round(s.tabsTop)}..${Math.round(s.tabsBottom)})`);
  const below = bar.top >= s.box.bottom - 0.5;
  if (below && !s.inTabs && s.box.top >= s.tabsBottom - 0.5)
    for (const h of s.hints) {
      if (h.top < s.box.top) continue;
      const fits = h.bottom - s.box.top <= bar.top - s.tabsBottom;
      if (fits && h.bottom > bar.top + 0.5) out.push(`${at}: its guidance ${h.id} ends at ${Math.round(h.bottom)}, under the bar from ${Math.round(bar.top)}`);
    }
  return out;
}

/** Tab (or Shift+Tab) through the inspector, up to `max` stops or until focus leaves it; each stop measured. */
async function traverse(page: Page, key: "Tab" | "Shift+Tab", max = 60) {
  const stops: Stop[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    await frames(page, 3);
    const s = await measure(page);
    if (!s || !s.inPanel) break;
    stops.push(s);
  }
  return stops;
}

const VIEWPORTS = { "390x844": { width: 390, height: 844 }, "360x800": { width: 360, height: 800 }, "768x1024": { width: 768, height: 1024 }, "1024x768": { width: 1024, height: 768 }, "1440x900": { width: 1440, height: 900 }, "800x360": { width: 800, height: 360 }, "844x390": { width: 844, height: 390 } } as const;


const IR_BUILD = process.env.IR_BUILD ?? "unnamed";
test.describe("N-5 observed", () => {
  const geometry = (page: Page) =>
    page.getByTestId("inspector").evaluate((p) => {
      const el = document.activeElement as HTMLElement | null;
      const shown = (e: HTMLElement) => e.getClientRects().length > 0;
      const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && shown(x)) ?? null;
      const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t)) ?? null;
      if (!el || !p.contains(el)) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const ring = cs.outlineStyle !== "none" ? Math.max(0, parseFloat(cs.outlineOffset) || 0) + (parseFloat(cs.outlineWidth) || 0) : 0;
      const hints = (el.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id))
        .filter((h): h is HTMLElement => !!h && p.contains(h) && shown(h) && h.getBoundingClientRect().height > 0 && h.getBoundingClientRect().top >= r.top)
        .map((h) => h.getBoundingClientRect().bottom);
      return {
        id: el.getAttribute("data-testid") ?? el.tagName,
        top: r.top,
        bottom: r.bottom,
        ring,
        outline: `${cs.outlineStyle} ${cs.outlineWidth} offset ${cs.outlineOffset}`,
        hint: hints.length ? Math.max(...hints) : null,
        barTop: bar ? bar.getBoundingClientRect().top : null,
        barId: bar?.getAttribute("data-testid") ?? null,
        tabsBottom: tabs ? tabs.getBoundingClientRect().bottom : p.getBoundingClientRect().top + p.clientTop,
        scrollTop: p.scrollTop,
      };
    });
  type Geometry = NonNullable<Awaited<ReturnType<typeof geometry>>>;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const FIELDS = [
    { from: "edit-name", to: "edit-summary", described: true },
    { from: "state-title-input", to: "state-description-input", described: false },
  ] as const;

  for (const size of ["360x800", "390x844", "320x568", "768x1024", "800x360", "844x390"] as const) {
    test(`N5 ${size}`, async ({ page }, info) => {
      test.setTimeout(1_200_000);
      const [w, h] = size.split("x").map(Number);
      await page.setViewportSize({ width: w!, height: h! });
      await converted(page, `N-5 ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      for (const f of FIELDS) {
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await frames(page);
        const found = await panel.evaluate(
          (p, { from, to }) => {
            const a = p.querySelector<HTMLElement>(`[data-testid="${from}"]`);
            const b = p.querySelector<HTMLElement>(`[data-testid="${to}"]`);
            const shown = (e: HTMLElement) => e.getClientRects().length > 0;
            const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && shown(x));
            const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t));
            if (!a || !b || !bar) return [] as number[];
            const pr = p.getBoundingClientRect();
            const foot = pr.top + p.clientTop + p.clientHeight;
            const max = p.scrollHeight - p.clientHeight;
            const was = p.scrollTop;
            const out = new Set<number>();
            for (let t = 0; t <= max; t += 1) {
              p.scrollTop = t;
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              const top = bar.getBoundingClientRect().top;
              const room = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
              const hit = document.elementFromPoint(ra.left + ra.width / 2, ra.top + ra.height / 2);
              const tappable = ra.top >= room - 0.5 && ra.bottom <= top + 0.5 && !!hit && (hit === a || a.contains(hit));
              if (tappable && rb.bottom > top - 10 && rb.top < foot - 0.5) out.add(p.scrollTop);
            }
            p.scrollTop = was;
            return [...out];
          },
          { from: f.from, to: f.to },
        );
        const rows: Array<Record<string, unknown>> = [];
        for (const at of found) {
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await panel.evaluate((p, t) => void (p.scrollTop = t), at);
          await frames(page, 2);
          await panel.getByTestId(f.from).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
          await frames(page, 2);
          const held = (await geometry(page))!;
          if (held.id !== f.from) continue;
          await page.keyboard.press("Tab");
          await frames(page, 4);
          const g = (await geometry(page))!;
          if (g.id !== f.to || g.barTop === null) continue;
          rows.push({ at, gap: r2(g.barTop - g.bottom), ringGap: r2(g.barTop - (g.bottom + g.ring)), hintGap: g.hint === null ? null : r2(g.barTop - g.hint), moved: r2(g.scrollTop - at), outline: g.outline });
        }
        const band = rows.filter((r) => (r.gap as number) > -0.5 && (r.gap as number) < 8);
        note({ p: "N5", build: IR_BUILD, size, v: versionOf(info), field: f.to, positions: rows.length, band: band.length, bandRows: band, underBar: rows.filter((r) => (r.gap as number) < -0.01).map((r) => r.at), ringUnderBar: rows.filter((r) => (r.ringGap as number) < -0.01).map((r) => r.at), hintNot8: f.described ? rows.filter((r) => r.hintGap !== null && (r.hintGap as number) < 8 - 0.5).map((r) => r.at) : [] });
      }
    });
  }
});
