/**
 * Interaction-readiness review only (not part of any suite; copy to e2e/ to use, through
 * zz-review.playwright.config.ts). The independent probe of pull request #199 at 143e516: I4, RU-RL-1, RU-RL-1a and
 * the focus-stealing concern, measured with this review's own oracles, at the head's artifact and at the base's.
 *
 * It mostly observes: each case writes what it saw as a JSON line to REVIEW_OBS, and the review reads the lines. The
 * same probe is run against the artifact built from main, so what it asserts is only what must hold at both
 * (set-up), or is switched on by REVIEW_ASSERT=1 (the head).
 *
 * I4
 *   Q1  The inspector with `sheet-next`, at eight viewports: every control from the panel's first tab, by Tab to the
 *       end and by Shift+Tab back; and the A4 review's own path. Oracle: how much of the focused control is shown
 *       inside the panel's own scrollport once every sticky bar and the sticky tabs are taken away (box arithmetic),
 *       and nine sampled points that must hit the control itself (never an ancestor).
 *   Q2  `withdraw-confirm` and `restore-confirm` open in the Sample at six viewports: the same traversal; and, for
 *       each of many wheel positions of the panel, Tab to the active tab and three stops on.
 *   Q3  `promote-confirm`: where it is, how it is positioned, and its controls by Tab.
 *   Q4  The clearance across layout changes (wide, narrow, wide, narrow) in one page.
 *   Q5  From every wheel position of the panel, and from every control shown clear there, one Tab: where the next
 *       control lands (a wider search than a walk from the top, which meets each control from one position only).
 * RU-RL-1
 *   R1  Check again under five faults; R2 the sweep after Finish restoring's refusal, Remove what was copied, Remove
 *       from the list and a refused file, under two faults; R3 Projects' first showing under a fault, and what a
 *       reload then shows. Each: the status line, the alert, focus, every stored key, held and pending locks, the
 *       number of lock requests made, page errors.
 * RU-RL-1a and focus
 *   A1  REVIEW_N presses of Enter and REVIEW_N clicks of Finish restoring after a returned refusal, ordinary timing;
 *       and the same under a throttled processor, frames on the next microtask, and frames on a zero timer.
 *   A2  While Finish restoring (refusal, exception) and Remove what was copied are pending: eleven things a designer
 *       may do, and where focus is when the action settles.
 *   A3  Remove from the list while its check is slow, and Finish restoring on another row pressed meanwhile.
 *
 * Faults are injected into the page's own browser objects only. Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { asUpload, closeArrived, listedIds, local, newIds, restoreThroughChooser, seededCopy, storedKeys, tabTo, toProjects, type Ref } from "./a6-3b";
import { newProject, screen, seed, start } from "./v5";
import { openFromBlock, openSample, showInspector } from "./workspace";

const ASSERT = process.env.REVIEW_ASSERT === "1";
const N = Math.max(1, Number(process.env.REVIEW_N ?? 25));
const PART = process.env.REVIEW_PART ?? "";
const want = (part: string) => !PART || PART.split(",").includes(part);
const note = (o: Record<string, unknown>) => {
  if (process.env.REVIEW_OBS) appendFileSync(process.env.REVIEW_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
test.describe.configure({ mode: "parallel" });
// A press or a focus on something that is not there fails in seconds, never at the test's own limit.
test.use({ actionTimeout: 12_000 });

const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};
const active = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "");

/* ================================================================== I4 */

type Seen = {
  id: string;
  inPanel: boolean;
  top: number;
  bottom: number;
  height: number;
  /** The panel's scrollport (its padding box). */
  port: [number, number];
  bars: Array<{ id: string | null; top: number; bottom: number; contains: boolean }>;
  tabs: { top: number; bottom: number; contains: boolean } | null;
  /** Fractions of the control's height: inside the scrollport; under a sticky bar; under the sticky tabs; shown. */
  inPort: number;
  underBar: number;
  underTabs: number;
  shown: number;
  /** Nine sampled points: "self" only when the hit element is the control or inside it (or its own label). */
  points: string[];
  outline: string;
  hints: Array<{ id: string; top: number; bottom: number; shown: number }>;
  padding: string;
  scrollTop: number;
  scrollMax: number;
};

/** This review's own measure of the focused element. */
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
      // Covering bands, each clipped to the scrollport; overlapping bands are counted once (sorted union).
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
      return { r, inPort: inside / h, underBar: underBar / h, underTabs: underTabs / h, shown: Math.max(0, inside - covered) / h };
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
    const cs = getComputedStyle(el);
    const hints = (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((h): h is HTMLElement => !!h && panel.contains(h) && visible(h) && h.getBoundingClientRect().height > 0)
      .map((h) => ({ id: h.getAttribute("data-testid") ?? h.id, top: h.getBoundingClientRect().top, bottom: h.getBoundingClientRect().bottom, shown: measureOf(h).shown }));
    return {
      id: el.getAttribute("data-testid") ?? `${el.tagName}:${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 28)}`,
      inPanel: panel.contains(el) && el !== panel,
      top: m.r.top,
      bottom: m.r.bottom,
      height: m.r.height,
      port,
      bars: bars.map((b) => ({ id: b.getAttribute("data-testid"), top: b.getBoundingClientRect().top, bottom: b.getBoundingClientRect().bottom, contains: b.contains(el) })),
      tabs: tabsEl ? { top: tabsEl.getBoundingClientRect().top, bottom: tabsEl.getBoundingClientRect().bottom, contains: tabsEl.contains(el) } : null,
      inPort: m.inPort,
      underBar: m.underBar,
      underTabs: m.underTabs,
      shown: m.shown,
      points,
      outline: `${cs.outlineStyle} ${cs.outlineWidth} offset ${cs.outlineOffset}`,
      hints,
      padding: panel.style.scrollPaddingBottom,
      scrollTop: panel.scrollTop,
      scrollMax: panel.scrollHeight - panel.clientHeight,
    };
  });

/** How one stop reads: clear, or what hides it and whether wholly. */
function verdict(s: Seen): string {
  const selfPoints = s.points.filter((p) => p === "self").length;
  if (s.shown >= 0.995 && selfPoints === 9) return "clear";
  const parts: string[] = [];
  if (s.underBar > 0.005 || s.points.includes("bar")) parts.push(s.underBar >= 0.995 || (s.points.every((p) => p === "bar")) ? "bar:wholly" : "bar:partly");
  if (s.underTabs > 0.005 || s.points.includes("tabs")) parts.push(s.underTabs >= 0.995 || (s.points.every((p) => p === "tabs")) ? "tabs:wholly" : "tabs:partly");
  if (s.inPort < 0.995) parts.push(s.inPort <= 0.005 ? "outside-port:wholly" : "outside-port:partly");
  if (!parts.length) parts.push(`points:${s.points.join(",")}`);
  return parts.join("+");
}

async function traverse(page: Page, key: "Tab" | "Shift+Tab", max: number) {
  const out: Seen[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    await frames(page, 3);
    const s = await see(page);
    if (!s || !s.inPanel) break;
    out.push(s);
  }
  return out;
}
const summarize = (stops: Seen[]) => {
  const by: Record<string, number> = {};
  const not: Array<{ id: string; verdict: string; box: [number, number]; shown: number; points: string }> = [];
  const hintsUnder: Array<{ id: string; hint: string; shown: number }> = [];
  for (const s of stops) {
    const v = verdict(s);
    by[v] = (by[v] ?? 0) + 1;
    if (v !== "clear") not.push({ id: s.id, verdict: v, box: [Math.round(s.top), Math.round(s.bottom)], shown: Math.round(s.shown * 100) / 100, points: s.points.join(",") });
    for (const h of s.hints) if (h.shown < 0.995 && h.top >= s.top) hintsUnder.push({ id: s.id, hint: h.id, shown: Math.round(h.shown * 100) / 100 });
  }
  return { stops: stops.length, distinct: new Set(stops.map((s) => s.id)).size, by, not, hintsUnder };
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
  "320x568": { width: 320, height: 568 },
  "360x800": { width: 360, height: 800 },
  "390x844": { width: 390, height: 844 },
  "768x1024": { width: 768, height: 1024 },
  "800x360": { width: 800, height: 360 },
  "844x390": { width: 844, height: 390 },
  "1024x768": { width: 1024, height: 768 },
  "1440x900": { width: 1440, height: 900 },
};

test.describe("review I4", () => {
  for (const size of Object.keys(SIZES)) {
    test(`Q1 ${size}: the inspector with sheet-next, every control by Tab and by Shift+Tab; the A4 review's path`, async ({ page }, info) => {
      test.skip(!want("Q1"));
      test.setTimeout(420_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `Review ${size}`);
      await newFieldForm(page);
      // The A4 review's own path.
      for (const name of ["new-field-kind", "new-field-maxLength", "new-field-required"]) {
        await page.keyboard.press("Tab");
        await expect(page.getByTestId(name)).toBeFocused();
      }
      await frames(page);
      const reached = await see(page);
      await page.keyboard.press("Space");
      await frames(page);
      await page.waitForTimeout(150);
      const spaced = await see(page);
      note({ p: "Q1-a4", size, v: versionOf(info), reached: reached && { verdict: verdict(reached), box: [reached.top, reached.bottom], bars: reached.bars, hints: reached.hints, points: reached.points, outline: reached.outline, padding: reached.padding }, spaced: spaced && { verdict: verdict(spaced), box: [spaced.top, spaced.bottom], bars: spaced.bars, hints: spaced.hints, points: spaced.points } });
      // Every control: from the panel's first sticky tab forwards until focus leaves the panel or comes round, then back.
      await page.getByTestId("new-field-name").focus();
      const forward = await traverse(page, "Tab", 70);
      const backward = await traverse(page, "Shift+Tab", 90);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      note({ p: "Q1", size, v: versionOf(info), bars: [...new Set([...forward, ...backward].flatMap((s) => s.bars.map((b) => b.id)))], forward: summarize(forward), backward: summarize(backward), overflow, layout: await page.locator(".cl").first().getAttribute("data-layout") });
      if (ASSERT) {
        expect(summarize(forward).not.filter((x) => x.verdict.includes("bar")), `${size} forwards: no stop under a sticky bar`).toEqual([]);
        expect(summarize(backward).not.filter((x) => x.verdict.includes("bar")), `${size} backwards: no stop under a sticky bar`).toEqual([]);
      }
    });
  }

  async function sampleConfirm(page: Page, size: string, which: "withdraw" | "restore") {
    await page.setViewportSize(SIZES[size]!);
    await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
    await page.addInitScript(() => {
      if (!localStorage.getItem("composer.experimental.workspace.onboarding"))
        localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }));
    });
    await page.goto("/");
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    await showInspector(page);
    await page.getByTestId("tab-publish").click();
    await page.getByTestId("withdraw").click();
    await expect(page.getByTestId("withdraw-confirm")).toBeVisible();
    if (which === "restore") {
      await page.getByTestId("withdraw-confirm-button").click();
      await expect(page.getByTestId("restore")).toBeVisible({ timeout: 30_000 });
      await page.getByTestId("restore").click();
      await expect(page.getByTestId("restore-confirm")).toBeVisible();
    }
  }

  for (const which of ["withdraw", "restore"] as const)
    for (const size of ["1440x900", "1024x768", "768x1024", "390x844", "360x800", "844x390"]) {
      test(`Q2 ${which}-confirm ${size}: every control by Tab, both ways; and Tab to the active tab from every wheel position`, async ({ page }, info) => {
        test.skip(!want("Q2"));
        test.setTimeout(600_000);
        await sampleConfirm(page, size, which);
        const bar = `${which}-confirm`;
        const opened = await see(page);
        const where = await page.getByTestId(bar).evaluate((b) => ({ position: getComputedStyle(b).position, inInspector: !!b.closest('[data-testid="inspector"]'), height: b.getBoundingClientRect().height }));
        const backward = await traverse(page, "Shift+Tab", 80);
        await page.getByTestId("tab-publish").focus();
        const forward = await traverse(page, "Tab", 80);
        // Every wheel position: from the control before the active tab, the panel scrolled by the wheel, then Tab on.
        const panel = page.getByTestId("inspector");
        const sweep: Array<{ at: number; stops: Array<{ id: string; verdict: string; barTop: number | null; tabsBottom: number | null; box: [number, number] }> }> = [];
        const max = await panel.evaluate((p) => p.scrollHeight - p.clientHeight);
        for (let target = 0; target <= max + 59; target += 60) {
          await page.getByTestId("tab-publish").focus();
          await page.keyboard.press("Shift+Tab");
          await frames(page, 2);
          await panel.evaluate((p) => void (p.scrollTop = 0));
          const g = await panel.evaluate((p) => {
            const r = p.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: (r.top + r.bottom) / 2 };
          });
          await page.mouse.move(g.x, g.y);
          await page.mouse.wheel(0, Math.min(target, max));
          await page.waitForTimeout(120);
          const at = await panel.evaluate((p) => p.scrollTop);
          const stops: (typeof sweep)[number]["stops"] = [];
          for (let k = 0; k < 4; k++) {
            await page.keyboard.press("Tab");
            await frames(page, 3);
            const s = await see(page);
            if (!s || !s.inPanel) break;
            stops.push({ id: s.id, verdict: verdict(s), barTop: s.bars[0] ? Math.round(s.bars[0].top) : null, tabsBottom: s.tabs ? Math.round(s.tabs.bottom) : null, box: [Math.round(s.top), Math.round(s.bottom)] });
          }
          sweep.push({ at, stops });
        }
        const notClear = sweep.flatMap((w) => w.stops.filter((s) => s.verdict !== "clear").map((s) => ({ at: w.at, ...s })));
        note({ p: "Q2", which, size, v: versionOf(info), where, opened: opened && { id: opened.id, verdict: verdict(opened), bars: opened.bars }, bars: [...new Set([...forward, ...backward].flatMap((s) => s.bars.map((b) => b.id)))], forward: summarize(forward), backward: summarize(backward), inBar: forward.filter((s) => s.bars.some((b) => b.contains)).map((s) => ({ id: s.id, verdict: verdict(s), barTop: Math.round(s.bars[0]!.top), tabsBottom: s.tabs ? Math.round(s.tabs.bottom) : null, port: s.port.map(Math.round) })), wheel: { positions: sweep.length, stops: sweep.reduce((n, w) => n + w.stops.length, 0), notClear } });
        if (ASSERT) {
          expect(where.inInspector && where.position === "sticky", `${bar} is a sticky bar in the inspector`).toBe(true);
          expect([...summarize(forward).not, ...summarize(backward).not].filter((x) => x.verdict.includes("bar")), `${bar} ${size}: no stop under the confirmation`).toEqual([]);
          expect(notClear.filter((x) => x.verdict.includes("bar")), `${bar} ${size}: no stop under the confirmation from any wheel position`).toEqual([]);
        }
      });
    }

  test("Q3 promote-confirm: where it is and how it is positioned; its controls by Tab", async ({ page }, info) => {
    test.skip(!want("Q3"));
    test.setTimeout(240_000);
    const out: Record<string, unknown>[] = [];
    for (const size of ["1440x900", "390x844", "360x800"]) {
      await page.setViewportSize(SIZES[size]!);
      await start(page, { blocks: true });
      await openSample(page);
      await openFromBlock(page);
      const block = page.getByTestId("block-auth-form");
      await block.scrollIntoViewIfNeeded();
      await block.getByTestId("promote-auth-form").click();
      const confirm = page.getByTestId("promote-confirm");
      await expect(confirm).toBeVisible();
      const where = await confirm.evaluate((b) => ({ position: getComputedStyle(b).position, inInspector: !!b.closest('[data-testid="inspector"]'), inDialog: b.closest("dialog,[role=dialog]")?.getAttribute("data-testid") ?? null, classes: b.className }));
      // Its scroller, and every control of the dialog by Tab and by Shift+Tab while the confirmation is open: how much
      // of each is under the confirmation (box arithmetic), and nine points that must hit the control itself.
      const scroller = await confirm.evaluate((b) => {
        let e: HTMLElement | null = b.parentElement;
        while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)) e = e.parentElement;
        const r = b.getBoundingClientRect();
        return { bar: [Math.round(r.top), Math.round(r.bottom)], bottom: getComputedStyle(b).bottom, scroller: e ? { id: e.getAttribute("data-testid") ?? e.className, scrollTop: e.scrollTop, max: e.scrollHeight - e.clientHeight, padding: getComputedStyle(e).scrollPaddingBottom } : null };
      });
      const look = () => page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const bar = document.querySelector<HTMLElement>('[data-testid="promote-confirm"]');
        const dialog = document.querySelector<HTMLElement>('[data-testid="new-composition-dialog"]');
        const r = el.getBoundingClientRect();
        const br = bar?.getBoundingClientRect();
        const pts: string[] = [];
        for (const fy of [0.1, 0.5, 0.9]) for (const fx of [0.1, 0.5, 0.9]) {
          const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
          const label = hit?.closest("label");
          pts.push(!hit ? "none" : hit === el || el.contains(hit) || (!!label && ((label as HTMLLabelElement).control === el || label.contains(el))) ? "self" : bar?.contains(hit) ? "bar" : dialog?.contains(hit) ? "dialog" : "outside");
        }
        const inBar = !!bar && bar.contains(el);
        const under = br && !inBar && r.height > 0 ? Math.max(0, Math.min(r.bottom, br.bottom) - Math.max(r.top, br.top)) / r.height : 0;
        return { id: el.getAttribute("data-testid") ?? `${el.tagName}:${(el.textContent ?? "").trim().slice(0, 24)}`, inDialog: !!dialog && dialog.contains(el), inBar, sticky: bar ? getComputedStyle(bar).position === "sticky" : false, under: Math.round(under * 100) / 100, self: pts.filter((x) => x === "self").length, bar: pts.filter((x) => x === "bar").length, box: [Math.round(r.top), Math.round(r.bottom)], barBox: br ? [Math.round(br.top), Math.round(br.bottom)] : null };
      });
      const walk = async (key: "Tab" | "Shift+Tab") => {
        const seen: Awaited<ReturnType<typeof look>>[] = [];
        for (let i = 0; i < 90; i++) {
          await page.keyboard.press(key);
          await frames(page, 2);
          const s = await look();
          if (!s.inDialog) break;
          if (seen.length > 2 && s.id === seen[0]!.id) break;
          seen.push(s);
        }
        return seen;
      };
      await confirm.locator("button, summary, input, a").first().focus();
      const first = await look();
      const forward = await walk("Tab");
      const backward = await walk("Shift+Tab");
      const brief = (xs: typeof forward) => ({ stops: xs.length, ids: xs.map((x) => x.id), inBar: xs.filter((x) => x.inBar).length, clear: xs.filter((x) => x.self === 9 && x.under === 0).length, under: xs.filter((x) => !x.inBar && (x.under > 0 || x.bar > 0)).map((x) => ({ id: x.id, under: x.under, barPoints: x.bar, box: x.box, barBox: x.barBox })), other: xs.filter((x) => x.self < 9 && x.bar === 0 && x.under === 0).map((x) => ({ id: x.id, self: x.self, box: x.box })) });
      const stops = [first, ...forward.filter((x) => x.inBar)].map((x) => ({ id: x.id, self: x.self }));
      const still = await confirm.count();
      out.push({ size, where, scroller, stillOpen: still, stops, forward: brief(forward), backward: brief(backward) });
    }
    note({ p: "Q3", v: versionOf(info), out });
    if (ASSERT) for (const o of out) expect((o.stops as Array<{ self: number }>).every((s) => s.self === 9), `${o.size}: promote-confirm's controls are hit at every point`).toBe(true);
  });

  for (const size of ["360x800", "390x844", "768x1024", "844x390"]) {
    test(`Q5 ${size}: from every wheel position, and from every control shown clear there, one Tab: where the next control lands`, async ({ page }, info) => {
      test.skip(!want("Q5"));
      test.setTimeout(900_000);
      await page.setViewportSize(SIZES[size]!);
      await converted(page, `Review pairs ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      const max = await panel.evaluate((p) => p.scrollHeight - p.clientHeight);
      const g = await panel.evaluate((p) => {
        const r = p.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: (r.top + r.bottom) / 2 };
      });
      const landed: Array<{ at: number; from: string; to: string; verdict: string; shown: number; box: [number, number]; barTop: number | null; hint: number | null; kind: string }> = [];
      let pairs = 0;
      for (let target = 0; target <= max + 39; target += 40) {
        // The controls shown clear at this wheel position (by this review's measure), found without moving focus.
        const place = async () => {
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await panel.evaluate((p) => void (p.scrollTop = 0));
          await page.mouse.move(g.x, g.y);
          await page.mouse.wheel(0, Math.min(target, max));
          await page.waitForTimeout(90);
        };
        await place();
        const count = await panel.evaluate((p) => p.querySelectorAll("button, input, select, textarea, summary, a[href], [tabindex]:not([tabindex='-1'])").length);
        for (let i = 0; i < count; i++) {
          await place();
          const from = await panel.evaluate((p, k) => {
            const el = p.querySelectorAll<HTMLElement>("button, input, select, textarea, summary, a[href], [tabindex]:not([tabindex='-1'])")[k];
            if (!el || (el as HTMLButtonElement).disabled || el.getClientRects().length === 0) return null;
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (!hit || !(hit === el || el.contains(hit) || hit.closest("label")?.contains(el) || (hit.closest("label") as HTMLLabelElement | null)?.control === el)) return null;
            el.focus({ preventScroll: true });
            return document.activeElement === el ? (el.getAttribute("data-testid") ?? el.tagName) : null;
          }, i);
          if (!from) continue;
          await frames(page, 3);
          await page.keyboard.press("Tab");
          await frames(page, 3);
          const s = await see(page);
          if (!s || !s.inPanel) continue;
          pairs += 1;
          const v = verdict(s);
          const below = s.hints.filter((h) => h.top >= s.top);
          const hint = below.length ? Math.min(...below.map((h) => h.shown)) : null;
          if (v !== "clear" || (hint !== null && hint < 0.995))
            landed.push({ at: Math.round(await panel.evaluate((p) => p.scrollTop)), from, to: s.id, verdict: v, shown: Math.round(s.shown * 100) / 100, box: [Math.round(s.top), Math.round(s.bottom)], barTop: s.bars[0] ? Math.round(s.bars[0].top) : null, hint: hint === null ? null : Math.round(hint * 100) / 100, kind: await page.evaluate(() => document.activeElement?.tagName ?? "") });
        }
      }
      const by: Record<string, number> = {};
      for (const l of landed) by[`${l.to} ${l.kind} ${l.verdict}${l.hint !== null && l.hint < 0.995 ? " hint:" + (l.hint <= 0.005 ? "hidden" : "partly") : ""}`] = (by[`${l.to} ${l.kind} ${l.verdict}${l.hint !== null && l.hint < 0.995 ? " hint:" + (l.hint <= 0.005 ? "hidden" : "partly") : ""}`] ?? 0) + 1;
      note({ p: "Q5", size, v: versionOf(info), max, pairs, notClear: landed.length, by, examples: landed.filter((l) => l.verdict.includes("bar") || (l.hint !== null && l.hint < 0.995)).slice(0, 12) });
    });
  }

  test("Q4 the clearance across layout changes in one page: wide, narrow, wide, narrow", async ({ page }, info) => {
    test.skip(!want("Q4"));
    test.setTimeout(300_000);
    await page.setViewportSize(SIZES["1440x900"]!);
    await converted(page, "Review layouts");
    const panel = page.getByTestId("inspector");
    const read = async () => ({
      padding: await panel.evaluate((p) => p.style.scrollPaddingBottom),
      bar: await page.getByTestId("sheet-next").count() ? Math.round(await page.getByTestId("sheet-next").evaluate((b) => b.getBoundingClientRect().height)) : null,
    });
    const seen: Record<string, unknown>[] = [];
    for (const size of ["1440x900", "390x844", "1440x900", "360x800", "768x1024", "1024x768", "390x844"]) {
      await page.setViewportSize(SIZES[size]!);
      await page.waitForTimeout(400);
      if (!(await panel.isVisible())) await showInspector(page).catch(() => {});
      await frames(page, 3);
      seen.push({ size, ...(await read()) });
    }
    // After the changes, the A4 path again at 390.
    await newFieldForm(page);
    for (const name of ["new-field-kind", "new-field-maxLength", "new-field-required"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByTestId(name)).toBeFocused();
    }
    await frames(page);
    const reached = await see(page);
    note({ p: "Q4", v: versionOf(info), seen, a4: reached && { verdict: verdict(reached), box: [reached.top, reached.bottom], bars: reached.bars } });
    if (ASSERT) {
      for (const s of seen) expect(s.padding === "" ? null : Math.round(parseFloat(String(s.padding))), `${s.size}: the padding is the bar's height and 8 px, or none`).toBe(s.bar === null ? null : (s.bar as number) + 8);
      expect(reached && verdict(reached)).toBe("clear");
    }
  });
});

/* ================================================================== Projects' recovery rows */

const REFS: Ref[] = ["astryx", "shadcn"];
const NAME = "Pilot copy";
const CHECK = "Composer couldn’t check for unfinished restores, because of a problem it didn’t expect. What is shown below may be out of date.";
const RESTORE_LOCK = "composer.experimental.restore.";

type Fault =
  | { kind: "reject"; from: number; prefix?: string }
  | { kind: "throw"; from: number; prefix?: string }
  | { kind: "reject-late"; from: number; ms: number }
  | { kind: "reject-dom"; from: number }
  | { kind: "delay"; ms: number; prefix: string; count: number; skip?: number };
/** Install a fault on this page's LockManager; every request is counted and named in `__rvLocks`. */
async function lockFault(page: Page, f: Fault | null) {
  await page.evaluate((fault) => {
    const w = window as unknown as Record<string, any>;
    w.__rvOrig ??= LockManager.prototype.request;
    w.__rvLocks = [] as string[];
    const orig = w.__rvOrig as (...a: unknown[]) => Promise<unknown>;
    let n = 0;
    let seenForDelay = 0;
    LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
      w.__rvLocks.push(name);
      if (fault && fault.kind !== "delay" && (!("prefix" in fault) || !fault.prefix || name.startsWith(fault.prefix))) {
        n += 1;
        if (n >= fault.from) {
          if (fault.kind === "throw") throw new TypeError(`review: lock request ${n} thrown`);
          if (fault.kind === "reject-dom") return Promise.reject(new DOMException("review: the request was aborted", "AbortError"));
          if (fault.kind === "reject-late") return new Promise((_, no) => setTimeout(() => no(new TypeError(`review: lock request ${n} late`)), fault.ms));
          return Promise.reject(new TypeError(`review: lock request ${n} rejected`));
        }
      }
      if (fault && fault.kind === "delay" && name.startsWith(fault.prefix)) {
        const i = seenForDelay++;
        if (i >= (fault.skip ?? 0) && i < (fault.skip ?? 0) + fault.count) return new Promise((r) => setTimeout(r, fault.ms)).then(() => orig.call(this, name, ...rest));
      }
      return orig.call(this, name, ...rest);
    } as LockManager["request"];
  }, f);
}
const lockRequests = (page: Page) => page.evaluate(() => ((window as unknown as { __rvLocks?: string[] }).__rvLocks ?? []).length);
/** Held and pending locks, asked of the browser itself. */
const lockState = (page: Page) => page.evaluate(async () => {
  const s = await navigator.locks.query();
  return { held: (s.held ?? []).map((l) => l.name), pending: (s.pending ?? []).map((l) => l.name) };
});
async function digestFault(page: Page, on: boolean) {
  await page.evaluate((o) => {
    const w = window as unknown as Record<string, any>;
    w.__rvDigest ??= SubtleCrypto.prototype.digest;
    SubtleCrypto.prototype.digest = o ? () => Promise.reject(new TypeError("review: digest")) : w.__rvDigest;
  }, on);
}
const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
const diff = (a: Record<string, string>, b: Record<string, string>) => ({
  gone: Object.keys(a).filter((k) => !(k in b)),
  added: Object.keys(b).filter((k) => !(k in a)),
  changed: Object.keys(a).filter((k) => k in b && a[k] !== b[k]),
});
function errorsOf(page: Page) {
  const seen: string[] = [];
  page.on("pageerror", (e) => seen.push(String(e).slice(0, 160)));
  return seen;
}
async function staged(page: Page, ref: Ref, count = 1) {
  const { id: seeded, text } = await seededCopy(page, NAME, ref);
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const before = await storedKeys(page);
    await lockFault(page, { kind: "reject", from: 1, prefix: "composer.projects.v1" });
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
    await lockFault(page, null);
    const [id] = newIds(before, await storedKeys(page));
    expect(id).toBeTruthy();
    await expect(page.getByTestId(`restore-finish-${id}`)).toBeVisible();
    await page.getByTestId("import-error-dismiss").click();
    await expect(page.getByTestId("import-error")).toHaveCount(0);
    ids.push(id!);
  }
  return { ids, text, seeded };
}
const unreadableJournal = (page: Page, id: string) => page.evaluate((k) => localStorage.setItem(k, "{not a journal"), `composer.experimental.workspace.project.${id}.restoring`);
const changeCopied = (page: Page, id: string) => page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)! + " "), `composer.project.flows.${id}`);
async function reshow(page: Page) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true", { timeout: 30_000 });
  if (!(await page.getByTestId("projects-home").isVisible())) await toProjects(page);
  await expect(page.getByTestId("projects-home")).toBeVisible();
}
/** What Projects says now. */
const says = (page: Page) =>
  page.evaluate(() => {
    const status = document.querySelector<HTMLElement>('[data-testid="restore-status"]');
    const alert = document.querySelector<HTMLElement>('[data-testid="import-error"]');
    return {
      status: status?.textContent ?? null,
      busy: status?.getAttribute("aria-busy") ?? null,
      quiet: status?.classList.contains("ph__sr") ?? null,
      alert: alert?.textContent ?? null,
      alertRole: alert?.getAttribute("role") ?? null,
      next: document.querySelector(".ph__next")?.textContent ?? null,
      focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? "",
      rows: [...document.querySelectorAll<HTMLElement>('[data-testid^="restore-row-"]')].map((r) => r.getAttribute("data-testid")!.replace("restore-row-", "")),
      disabled: [...document.querySelectorAll<HTMLButtonElement>('[data-testid="restore-rows"] button')].filter((b) => b.disabled).length,
      restoreDisabled: document.querySelector('[data-testid="import-project"]')?.getAttribute("aria-disabled") ?? null,
    };
  });
const settledQuiet = async (page: Page, ms = 1_500) => {
  await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false", { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(ms);
};
async function removeByKeyboard(page: Page, testId: string) {
  await page.getByTestId(testId).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByTestId("restore-remove-dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
  await page.keyboard.press("Enter");
}

test.describe("review RU-RL-1", () => {
  for (const ref of REFS) {
    test(`R1 ${ref}: Check again under five faults`, async ({ page }, info) => {
      test.skip(!want("R1"));
      test.setTimeout(420_000);
      const { ids, seeded } = await staged(page, ref);
      await unreadableJournal(page, seeded);
      await reshow(page);
      await expect(page.getByTestId("restore-check-again")).toBeVisible({ timeout: 30_000 });
      const errors = errorsOf(page);
      const FAULTS: Array<[string, Fault]> = [
        ["every request rejects (TypeError)", { kind: "reject", from: 1 }],
        ["every request throws synchronously", { kind: "throw", from: 1 }],
        ["every request rejects after 400 ms", { kind: "reject-late", from: 1, ms: 400 }],
        ["every request rejects with a DOMException", { kind: "reject-dom", from: 1 }],
        ["the second request rejects", { kind: "reject", from: 2 }],
      ];
      const out: Record<string, unknown>[] = [];
      for (const [label, fault] of FAULTS) {
        const was = await stored(page);
        const rowsWas = (await says(page)).rows;
        await page.getByTestId("import-project").focus();
        await tabTo(page, "restore-check-again", 40);
        await lockFault(page, fault);
        const errorsBefore = errors.length;
        await page.keyboard.press("Enter");
        await settledQuiet(page);
        const requests = await lockRequests(page);
        await page.waitForTimeout(1_000);
        const s = await says(page);
        out.push({ fault: label, ...s, rowsWas, storage: diff(was, await stored(page)), requests, requestsASecondLater: await lockRequests(page), locks: await lockState(page), errors: errors.slice(errorsBefore) });
        await lockFault(page, null);
      }
      // Without a fault, from the alert's state.
      await page.getByTestId("restore-check-again").focus();
      await page.keyboard.press("Enter");
      await settledQuiet(page, 600);
      const clean = await says(page);
      note({ p: "R1", ref, v: versionOf(info), finishRow: ids[0], out, clean });
      if (ASSERT) {
        for (const o of out) {
          expect(o.busy, `${o.fault}: not busy`).toBe("false");
          expect(o.alert, `${o.fault}: the alert`).toBe(CHECK);
          expect(o.alertRole).toBe("alert");
          expect(o.focus, `${o.fault}: focus stays`).toBe("restore-check-again");
          expect(o.errors, `${o.fault}: no page error`).toEqual([]);
          expect(o.requestsASecondLater, `${o.fault}: nothing retried`).toBe(o.requests);
          expect((o.locks as { held: string[]; pending: string[] }).held.concat((o.locks as { pending: string[] }).pending), `${o.fault}: no lock left`).toEqual([]);
          expect((o.storage as { gone: string[]; added: string[]; changed: string[] }), `${o.fault}: storage as it was`).toEqual({ gone: [], added: [], changed: [] });
        }
        expect(clean.status).toBe("Checked again.");
        expect(clean.alert).toBeNull();
      }
    });

    test(`R2 ${ref}: the sweep fails after Finish restoring's refusal, Remove what was copied, Remove from the list and a refused file`, async ({ page }, info) => {
      test.skip(!want("R2"));
      test.setTimeout(600_000);
      const { ids, text } = await staged(page, ref, 4);
      const [refused, removeA, removeB, kept] = ids as [string, string, string, string];
      // A restored project whose content has gone: its row offers Remove from the list.
      const listedBefore = await listedIds(page);
      await restoreThroughChooser(page, asUpload(NAME, text));
      await closeArrived(page);
      const [gone] = (await listedIds(page)).filter((x) => !listedBefore.includes(x));
      await page.evaluate((i) => localStorage.removeItem(`composer.project.vocab.${i}`), gone!);
      await reshow(page);
      await expect(page.getByTestId(`restore-unlist-${gone}`)).toBeVisible({ timeout: 30_000 });
      await changeCopied(page, refused);
      const errors = errorsOf(page);
      const out: Record<string, unknown>[] = [];
      const run = async (label: string, fault: Fault, action: () => Promise<void>, idsGone: string[]) => {
        const was = await stored(page);
        const listWas = was["composer.projects.v1"];
        await lockFault(page, fault);
        const errorsBefore = errors.length;
        await action();
        await settledQuiet(page);
        const requests = await lockRequests(page);
        await page.waitForTimeout(800);
        const now = await stored(page);
        const d = diff(was, now);
        out.push({
          case: label,
          ...(await says(page)),
          storage: { gone: d.gone.length, goneOutsideChosen: d.gone.filter((k) => !idsGone.some((i) => k.includes(i))), added: d.added, changed: d.changed.filter((k) => k !== "composer.projects.v1"), listChanged: listWas !== now["composer.projects.v1"] },
          keptStagedJournal: (now[`composer.experimental.workspace.project.${kept}.restoring`] ?? "").includes('"staged"'),
          requests,
          requestsLater: await lockRequests(page),
          locks: await lockState(page),
          errors: errors.slice(errorsBefore),
        });
        await lockFault(page, null);
        if (await page.getByTestId("import-error-dismiss").count()) await page.getByTestId("import-error-dismiss").click();
      };
      await run("finish-refusal, then the sweep's request rejects", { kind: "reject", from: 2 }, async () => {
        await page.getByTestId(`restore-finish-${refused}`).focus();
        await page.keyboard.press("Enter");
      }, []);
      await run("finish-refusal, then the sweep's request throws", { kind: "throw", from: 2 }, async () => {
        await page.getByTestId(`restore-finish-${refused}`).focus();
        await page.keyboard.press("Enter");
      }, []);
      await run("remove-what-was-copied, then the sweep's request rejects", { kind: "reject", from: 2 }, () => removeByKeyboard(page, `restore-remove-${removeA}`), [removeA]);
      await run("remove-what-was-copied, then the sweep's request throws", { kind: "throw", from: 2 }, () => removeByKeyboard(page, `restore-remove-${removeB}`), [removeB]);
      await run("a file that is not a copy, every request rejects", { kind: "reject", from: 1 }, () => restoreThroughChooser(page, { name: "notes.composerproject.json", mimeType: "application/json", buffer: Buffer.from("not json") }), []);
      await run("remove-from-the-list, then every request rejects", { kind: "reject", from: 1 }, () => removeByKeyboard(page, `restore-unlist-${gone}`), [gone!]);
      // And then, with no fault: Check again is not offered here (no row offers it), so the designer's way is the next showing.
      await reshow(page);
      const after = await says(page);
      note({ p: "R2", ref, v: versionOf(info), out, afterReload: { rows: after.rows, alert: after.alert } });
      if (ASSERT)
        for (const o of out) {
          const c = String(o.case);
          expect(o.busy, `${c}: not busy`).toBe("false");
          expect(o.errors, `${c}: no page error`).toEqual([]);
          expect(o.requestsLater, `${c}: nothing retried`).toBe(o.requests);
          expect((o.storage as { goneOutsideChosen: string[] }).goneOutsideChosen, `${c}: nothing else removed`).toEqual([]);
          expect((o.storage as { added: string[] }).added).toEqual([]);
          expect(o.keptStagedJournal, `${c}: the other restore's journal still says staged`).toBe(true);
          expect(o.restoreDisabled, `${c}: Restore a copy enabled`).toBeNull();
          expect(o.disabled, `${c}: no row button left disabled`).toBe(0);
          if (!c.startsWith("a file")) expect(o.alert, `${c}: the alert`).toBe(CHECK);
        }
    });

    test(`R3 ${ref}: Projects' first showing under a fault; what a reload then shows`, async ({ page }, info) => {
      test.skip(!want("R3"));
      test.setTimeout(300_000);
      const { ids } = await staged(page, ref);
      await page.addInitScript(() => {
        const mode = sessionStorage.getItem("rv.fault");
        if (!mode) return;
        LockManager.prototype.request = function () {
          if (mode === "throw") throw new TypeError("review: every lock request thrown");
          return Promise.reject(new TypeError("review: every lock request"));
        } as LockManager["request"];
      });
      const errors = errorsOf(page);
      const out: Record<string, unknown>[] = [];
      for (const mode of ["reject", "throw"]) {
        const was = await stored(page);
        await page.evaluate((m) => sessionStorage.setItem("rv.fault", m), mode);
        await page.reload();
        await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true", { timeout: 30_000 });
        const landedOnProjects = await page.getByTestId("projects-home").isVisible();
        if (!landedOnProjects) await toProjects(page);
        await page.waitForTimeout(1_200);
        const s = await says(page);
        const d = diff(was, await stored(page));
        out.push({ mode, landedOnProjects, ...s, storage: { gone: d.gone, added: d.added, changed: d.changed }, errors: [...errors] });
        errors.length = 0;
        await page.evaluate(() => sessionStorage.removeItem("rv.fault"));
      }
      // The next step it gives: reload. A plain reload, nothing else pressed; then Projects, if the reload did not show it.
      const wasPlain = await stored(page);
      await page.reload();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true", { timeout: 30_000 });
      await page.waitForTimeout(1_000);
      const plain: Record<string, unknown> = { projectsShown: await page.getByTestId("projects-home").isVisible(), row: await page.getByTestId(`restore-finish-${ids[0]}`).count(), alert: await page.getByTestId("import-error").count() };
      if (!plain.projectsShown) {
        await toProjects(page);
        await page.waitForTimeout(1_000);
        plain.thenProjects = { row: await page.getByTestId(`restore-finish-${ids[0]}`).count(), alert: await page.getByTestId("import-error").count() };
      }
      const dp = diff(wasPlain, await stored(page));
      plain.storage = { gone: dp.gone, added: dp.added, changed: dp.changed };
      note({ p: "R3", ref, v: versionOf(info), out, afterAPlainReload: plain });
      if (ASSERT) for (const o of out) {
        expect(o.alert, `${o.mode}: the alert`).toBe(CHECK);
        expect(o.errors, `${o.mode}: no page error`).toEqual([]);
      }
    });
  }
});

/* ================================================================== RU-RL-1a and focus */

async function countSettles(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    const el = document.querySelector('[data-testid="restore-status"]')!;
    w.__rvSettled = 0;
    w.__rvObserver?.disconnect();
    w.__rvObserver = new MutationObserver((records) => {
      for (const r of records) if (r.attributeName === "aria-busy" && r.oldValue === "true") w.__rvSettled += 1;
    });
    w.__rvObserver.observe(el, { attributes: true, attributeFilter: ["aria-busy"], attributeOldValue: true });
  });
}
const settles = (page: Page) => page.evaluate(() => (window as unknown as { __rvSettled: number }).__rvSettled);

test.describe("review RU-RL-1a", () => {
  for (const ref of REFS) {
    test(`A1 ${ref}: Finish restoring after a returned refusal, ${N} presses of Enter and ${N} clicks, in four timings`, async ({ page }, info) => {
      test.skip(!want("A1"));
      test.setTimeout(Math.max(600_000, N * 8 * 4_000));
      const { ids } = await staged(page, ref);
      const id = ids[0]!;
      const testId = `restore-finish-${id}`;
      const finish = page.getByTestId(testId);
      await changeCopied(page, id);
      await countSettles(page);
      const press = async (how: "Enter" | "click") => {
        const n = await settles(page);
        if (how === "Enter") {
          if ((await active(page)) !== testId) await finish.focus();
          await page.keyboard.press("Enter");
        } else await finish.click();
        await expect.poll(() => settles(page), { timeout: 30_000 }).toBeGreaterThan(n);
        await frames(page, 3);
        return (await active(page)).replace(id, "<id>");
      };
      const series = async (label: string, count: number) => {
        const t: Record<string, Record<string, number>> = { Enter: {}, click: {} };
        for (const how of ["Enter", "click"] as const)
          for (let i = 0; i < count; i++) {
            const a = await press(how);
            t[how]![a] = (t[how]![a] ?? 0) + 1;
          }
        note({ p: "A1", ref, v: versionOf(info), timing: label, presses: count, result: t });
        return t;
      };
      const results: Record<string, unknown> = {};
      results.ordinary = await series("ordinary", N);
      // A slower processor (the page's own, through the browser's protocol): React's render is later against the frame.
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      results.throttled = await series("processor throttled 4x", Math.max(10, Math.round(N / 4)));
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await page.evaluate(() => {
        const w = window as unknown as Record<string, any>;
        w.__rvRaf = window.requestAnimationFrame;
        window.requestAnimationFrame = ((cb: FrameRequestCallback) => (setTimeout(() => cb(performance.now()), 0), 0)) as typeof requestAnimationFrame;
      });
      results.timer = await series("frames on a zero timer", Math.max(10, Math.round(N / 4)));
      await page.evaluate(() => {
        window.requestAnimationFrame = ((cb: FrameRequestCallback) => (queueMicrotask(() => cb(performance.now())), 0)) as typeof requestAnimationFrame;
      });
      results.microtask = await series("frames on the next microtask", Math.max(10, Math.round(N / 4)));
      if (ASSERT) for (const [label, t] of Object.entries(results)) for (const how of ["Enter", "click"]) expect(Object.keys((t as Record<string, Record<string, number>>)[how]!), `${label} ${how}: focus on Finish restoring after every press`).toEqual(["restore-finish-<id>"]);
    });

    test(`A2 ${ref}: what a designer does while a recovery action is pending, and where focus is when it settles`, async ({ page }, info) => {
      test.skip(!want("A2"));
      test.setTimeout(900_000);
      const REMOVE_MOVES = ["script-nav", "tab", "click-new-project", "none", "enter-again", "click-blank"] as const;
      const { ids } = await staged(page, ref, 2 + REMOVE_MOVES.length);
      const [finishId, exceptionRemoveId, ...removeIds] = ids as [string, string, ...string[]];
      await changeCopied(page, finishId);
      const errors = errorsOf(page);
      const MOVES = ["script-nav", "script-card", "script-dismiss", "tab", "shift-tab", "click-new-project", "click-blank", "none", "key-shift", "enter-again", "arrow-down", "wheel"] as const;
      type Move = (typeof MOVES)[number];
      /** Whether the move puts focus on another control (so it must stay), or leaves it nowhere (so it must be restored). */
      const moveDuring = async (how: Move): Promise<string> => {
        if (how === "script-nav") await page.getByTestId("nav-library").focus();
        if (how === "script-card") await page.locator('[data-testid^="project-"] button, [data-testid^="project-"] a').first().focus();
        if (how === "script-dismiss") await page.getByTestId("import-error-dismiss").focus().catch(() => {});
        if (how === "tab") for (let i = 0; i < 3 && (i === 0 || (await active(page)) === "BODY"); i++) await page.keyboard.press("Tab");
        if (how === "shift-tab") for (let i = 0; i < 3 && (i === 0 || (await active(page)) === "BODY"); i++) await page.keyboard.press("Shift+Tab");
        if (how === "click-new-project") await page.getByTestId("new-project-open").click();
        if (how === "click-blank") await page.locator(".ph__h1, .ph-hero__h1").first().click();
        if (how === "key-shift") await page.keyboard.press("Shift");
        if (how === "enter-again") await page.keyboard.press("Enter");
        if (how === "arrow-down") await page.keyboard.press("ArrowDown");
        if (how === "wheel") await page.mouse.wheel(0, 120);
        return active(page);
      };
      const closeDialogs = async () => {
        if (await page.getByTestId("new-project-name").count()) {
          await page.keyboard.press("Escape");
          await expect(page.getByTestId("new-project-name")).toHaveCount(0);
        }
        await page.mouse.wheel(0, -400);
      };
      const seen: Array<Record<string, unknown>> = [];
      const testId = `restore-finish-${finishId}`;
      for (const path of ["refusal", "exception"] as const)
        for (const how of MOVES) {
          if (how === "script-dismiss" && !(await page.getByTestId("import-error-dismiss").count())) {
            // An alert to dismiss exists only after an exception; raise one first on the refusal path.
            await digestFault(page, true);
            await page.getByTestId(testId).focus();
            await page.keyboard.press("Enter");
            await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
            await digestFault(page, false);
            await page.waitForTimeout(300);
          }
          await lockFault(page, { kind: "delay", ms: 1_200, prefix: RESTORE_LOCK, count: 1 });
          await digestFault(page, path === "exception");
          await page.getByTestId(testId).focus();
          await page.keyboard.press("Enter");
          await expect(page.getByTestId(testId)).toBeDisabled();
          const during = await active(page);
          await page.waitForTimeout(200);
          const moved = await moveDuring(how);
          const scrollMoved = await page.evaluate(() => Math.round(window.scrollY));
          await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
          await expect(page.getByTestId(testId)).toBeEnabled();
          await page.waitForTimeout(450);
          const after = await active(page);
          const scrollAfter = await page.evaluate(() => Math.round(window.scrollY));
          const inDialog = await page.evaluate(() => !!document.activeElement?.closest("dialog,[role=dialog]"));
          await lockFault(page, null);
          await digestFault(page, false);
          seen.push({ path, how, during: during.replace(finishId, "<id>"), moved: moved.replace(finishId, "<id>"), after: after.replace(finishId, "<id>"), inDialog, scrollY: [scrollMoved, scrollAfter] });
          await closeDialogs();
        }
      for (const [i, how] of REMOVE_MOVES.entries()) {
        const id = removeIds[i]!;
        await lockFault(page, { kind: "delay", ms: 1_200, prefix: RESTORE_LOCK, count: 1 });
        await removeByKeyboard(page, `restore-remove-${id}`);
        await expect(page.getByTestId(testId)).toBeDisabled();
        const during = await active(page);
        await page.waitForTimeout(200);
        const moved = await moveDuring(how as Move);
        await expect(page.getByTestId(`restore-remove-${id}`)).toHaveCount(0, { timeout: 30_000 });
        await expect(page.getByTestId(testId)).toBeEnabled();
        await page.waitForTimeout(450);
        const after = await active(page);
        const inDialog = await page.evaluate(() => !!document.activeElement?.closest("dialog,[role=dialog]"));
        await lockFault(page, null);
        seen.push({ path: "remove", how, during, moved, after, inDialog });
        await closeDialogs();
      }
      // Remove what was copied stopped by an exception (the removal's own lock request rejects): its moves.
      for (const how of ["none", "script-nav", "tab"] as const) {
        const id = exceptionRemoveId;
        await page.evaluate((prefix) => {
          const w = window as unknown as Record<string, any>;
          w.__rvOrig ??= LockManager.prototype.request;
          const orig = w.__rvOrig as (...a: unknown[]) => Promise<unknown>;
          let n = 0;
          LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
            if (name.startsWith(prefix) && n++ === 0) return new Promise((_, no) => setTimeout(() => no(new TypeError("review: the removal's lock, late")), 1_200));
            return orig.call(this, name, ...rest);
          } as LockManager["request"];
        }, RESTORE_LOCK);
        await removeByKeyboard(page, `restore-remove-${id}`);
        await expect(page.getByTestId(testId)).toBeDisabled();
        await page.waitForTimeout(200);
        const moved = await moveDuring(how);
        await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
        await expect(page.getByTestId(testId)).toBeEnabled();
        await page.waitForTimeout(450);
        const after = await active(page);
        await lockFault(page, null);
        seen.push({ path: "remove-exception", how, moved, after: after.replace(id, "<removed-id>"), alert: (await page.getByTestId("import-error").textContent())?.slice(0, 60), rowStill: await page.getByTestId(`restore-remove-${id}`).count() });
        await closeDialogs();
      }
      note({ p: "A2", ref, v: versionOf(info), seen, errors });
      if (ASSERT) {
        // What the move itself did decides: focus left on another element stays there (a click on an empty part of the page
        // puts it on the main region, and counts); focus left nowhere, or on the action's own button, is restored.
        for (const s of seen) {
          const how = String(s.how);
          const target = s.path === "remove" ? "import-project" : s.path === "remove-exception" ? "restore-remove-<removed-id>" : "restore-finish-<id>";
          if (s.moved === "BODY" || s.moved === target) expect(s.after, `${s.path}:${how}: focus is restored to the action's target`).toBe(target);
          else if (how === "click-new-project") expect(s.inDialog, `${s.path}:${how}: focus stays in the dialog the designer opened`).toBe(true);
          else expect(s.after, `${s.path}:${how}: focus stays where the designer put it`).toBe(s.moved);
        }
        expect(errors).toEqual([]);
      }
    });
  }

  test("A3: Remove from the list while its check is slow, and Finish restoring on another row pressed meanwhile", async ({ page }, info) => {
    test.skip(!want("A3"));
    test.setTimeout(420_000);
    const ref: Ref = "astryx";
    const { ids, text } = await staged(page, ref, 1);
    const finishId = ids[0]!;
    const listedBefore = await listedIds(page);
    await restoreThroughChooser(page, asUpload(NAME, text));
    await closeArrived(page);
    const [gone] = (await listedIds(page)).filter((x) => !listedBefore.includes(x));
    await page.evaluate((i) => localStorage.removeItem(`composer.project.vocab.${i}`), gone!);
    await reshow(page);
    await expect(page.getByTestId(`restore-unlist-${gone}`)).toBeVisible({ timeout: 30_000 });
    await changeCopied(page, finishId);
    const errors = errorsOf(page);
    // The first restore-lock request (the check after the removal from the list) is 1.5 s late; the second (Finish
    // restoring's own) 4 s late.
    await page.evaluate((prefix) => {
      const w = window as unknown as Record<string, any>;
      w.__rvOrig ??= LockManager.prototype.request;
      const orig = w.__rvOrig as (...a: unknown[]) => Promise<unknown>;
      let n = 0;
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        if (name.startsWith(prefix)) {
          const i = n++;
          const ms = i === 0 ? 1_500 : i === 1 ? 4_000 : 0;
          if (ms) return new Promise((r) => setTimeout(r, ms)).then(() => orig.call(this, name, ...rest));
        }
        return orig.call(this, name, ...rest);
      } as LockManager["request"];
    }, RESTORE_LOCK);
    await removeByKeyboard(page, `restore-unlist-${gone}`);
    await page.waitForTimeout(250);
    const finish = page.getByTestId(`restore-finish-${finishId}`);
    const finishOffered = (await finish.count()) > 0 && (await finish.isEnabled());
    const timeline: Record<string, unknown>[] = [];
    const snap = async (at: string) => timeline.push({ at, ...(await says(page)), finishDisabled: (await finish.count()) ? await finish.isDisabled() : null });
    if (finishOffered) {
      await finish.focus();
      await page.keyboard.press("Enter");
      await snap("just after Finish restoring is pressed (the removal's check still pending)");
      await page.waitForTimeout(1_700);
      await snap("after the removal's check settled; Finish restoring still pending");
      // Finish restoring's own lock request is 4 s late: well after it has settled.
      await page.waitForTimeout(4_000);
      await expect(page.getByTestId("restore-status")).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
      await page.waitForTimeout(500);
      await snap("after Finish restoring settled");
    }
    await lockFault(page, null);
    note({ p: "A3", v: versionOf(info), finishOffered, timeline, errors });
  });
});
