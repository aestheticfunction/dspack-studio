/**
 * The pre-Pilot interaction-readiness increment (docs/repositioning/d1-publication/functional/INTERACTION-READINESS.md;
 * A6-DECISIONS.md section 23), in the page. Experimental build, at both A2UI versions (the configuration's two
 * projects). Written before the corrections, against Recovery UX's closure 91315e9 (failing first).
 *
 * I4 (I4-AC1 to AC6): a control reached by keyboard in the inspector is not hidden by its sticky bar, and the guidance
 *   that follows it ends above the bar.
 *   - P1  The A4 review's own path at 390 and 360 px, by keyboard alone: "Always supplied" and its hint, before and after
 *         Space; no horizontal overflow; no axe finding.
 *   - P2  Every control reached by Tab, forwards and backwards, at 390, 360 and 768 px with `sheet-next` shown.
 *   - P3  An approval confirmation (`withdraw-confirm`) open in the Sample at 1440, 1024, 390 and 360 px.
 *   - P4  Controls: at 1024 and 1440 px no bar is shown and the panel's scroll padding is left alone; the padding
 *         follows `sheet-next` as it appears, changes height and goes; `sheet-next`'s primary reached and used by keyboard.
 *   - P5  (added at step 3, run at the baseline's artifact) With `withdraw-confirm` open, the panel scrolled by the wheel
 *         until the confirmation is over the tabs, then Tab to the active tab, at 1440, 1024, 390 and 360 px.
 *   - P6  (added at the targeted revisions, TR-1, written against 143e516: section 22) The two multi-line fields,
 *         `edit-summary` and `state-description-input`: from every panel position at which the field is across the
 *         bar's line, one Tab from the control before it, at 360 × 800, 390 × 844, 768 × 1024, 800 × 360 and 844 × 390.
 *   - P7  (TR-1, as P6) Every control reached by Tab, forwards and backwards, at 800 × 360 and 844 × 390.
 *   - P8  (added at the second targeted revisions, TR-4, written against a520dda: section 24) The two multi-line fields
 *         from every whole-pixel position near or under the bar's line, one Tab, at 800 × 360 and 844 × 390: each ends at
 *         or above the bar, its focus indicator too, and Summary's hint 8 px above it.
 *   - P9  (TR-3, as P8) A checkbox and a button pressed with the mouse, held as a click is, partly under `sheet-next` and
 *         (the checkbox) wholly above it with its hint under it, at 390 × 844, 768 × 1024 and 844 × 390: each receives
 *         the click; once the press is over the checkbox and its hint are clear of the bar.
 *   - P10 (TR-3, as P8) Preserved: the mouse on Summary partly under the bar (focus, typing, then cleared); focus moved
 *         during a press stays where it was moved; and with emulated touch, taps on the same controls.
 *   - P11 (TR-3, as P8) A press whose release the page never sees does not hold back the keyboard's reveal (Summary placed
 *         where the browser's own scroll does not clear it: section 25, E-15).
 * RU-RL-1 (RL1-AC1 to AC5, AC7, AC8): a check for unfinished restores that rejects is said, never left busy.
 *   - K1  Check again while every Web Locks request rejects, by keyboard alone; again under the fault; again without it.
 *   - K2  Finish restoring returns a refusal, then its sweep rejects, by keyboard alone.
 *   - K3  Remove what was copied removes, then its sweep rejects, with a second unfinished restore present.
 *   - K4  Projects shown while every Web Locks request rejects; shown again without the fault.
 *   - K5  Restore a copy of a file that is not a copy while every Web Locks request rejects.
 *   - K6  Controls, with no fault.
 *   - K7  (added after the failing-first commit, run at the baseline's artifact before the corrections were built)
 *         Remove from the list, then its sweep rejects, with an earlier alert shown: the removal said, RL1-D1's alert
 *         inserted anew (RL1-D4), focus on Restore a copy.
 * RU-RL-1a and the focus-stealing concern (RL1a-AC1 to AC4, AC6):
 *   - A1  The page's frames answered on the next microtask: after a returned refusal of Finish restoring, and after R-1's
 *         exception, pressed by Enter, focus is on the row's Finish restoring, 10 of 10.
 *   - A2  Ordinary timing, repeated: IR_REPEAT presses of Enter and IR_REPEAT clicks (default 25 each).
 *   - A3  A delayed restore lock: focus moved by Tab or by script while Finish restoring (refusal, exception) or Remove
 *         what was copied is pending stays where it was moved; with no move, or a key that moves nothing, focus goes to
 *         the action's target.
 *
 * Faults and timing are injected into this page's own browser objects (LockManager, SubtleCrypto,
 * requestAnimationFrame), never into Composer's code, as the recovery UX spec does (IR-RL-2). Agent-free and local;
 * every value is synthetic. Chromium at emulated widths only: real devices and screen readers stay A8's (IR-RL-1).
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

test.describe("I4: a control reached by keyboard in the inspector is not hidden by its sticky bar", () => {
  for (const size of ["390x844", "360x800"] as const) {
    test(`P1 ${size} (I4-AC1, AC6): the A4 review's path by keyboard alone: "Always supplied" and its hint are wholly above sheet-next, before and after Space; no overflow; no axe finding`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `I4 ${size}`);
      await newFieldForm(page);
      for (const name of ["new-field-kind", "new-field-maxLength", "new-field-required"]) {
        await page.keyboard.press("Tab");
        await expect(page.getByTestId(name)).toBeFocused();
      }
      await frames(page);
      const reached = (await measure(page))!;
      note({ p: "I4-P1", size, v: versionOf(info), step: "reached", stop: reached });
      expect(reached.bar?.id, "sheet-next is shown").toBe("sheet-next");
      expect(faults(reached, true), "reached by Tab").toEqual([]);
      expect(reached.points.filter((p) => p === "bar"), "no sampled point of the checkbox is the bar").toEqual([]);
      expect(reached.hints.length, "the checkbox is described by its hint").toBeGreaterThan(0);

      await page.keyboard.press("Space");
      await expect(page.getByTestId("new-field-required")).not.toBeChecked();
      const hint = page.getByTestId("new-field-required-hint");
      await expect(hint).toHaveText("It may be left out. Text that shows it alone then shows nothing; text that joins it with other text cannot be drawn without it.");
      await frames(page);
      const spaced = (await measure(page))!;
      note({ p: "I4-P1", size, v: versionOf(info), step: "space", stop: spaced });
      expect(faults(spaced, true), "after Space").toEqual([]);
      const h = spaced.hints.find((x) => x.id === "new-field-required-hint");
      expect(h, "the new hint is shown").toBeTruthy();
      expect(h!.bottom, "the new hint ends above the bar").toBeLessThanOrEqual(spaced.bar!.top + 0.5);
      expect(h!.top, "the new hint is within the panel, below its tabs").toBeGreaterThanOrEqual(spaced.tabsBottom - 0.5);

      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal overflow").toBe(true);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="tabpanel-design"]').include('[data-testid="sheet-next"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }

  for (const size of ["390x844", "360x800", "768x1024"] as const) {
    test(`P2 ${size} (I4-AC2, AC3): every control reached by Tab, forwards and backwards, is wholly above sheet-next; its guidance ends above it`, async ({ page }, info) => {
      test.setTimeout(300_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `I4 ${size}`);
      await newFieldForm(page);
      const forward = await traverse(page, "Tab");
      const backward = await traverse(page, "Shift+Tab");
      note({ p: "I4-P2", size, v: versionOf(info), forward, backward });
      expect(forward.length, "the traversal stays in the inspector").toBeGreaterThan(20);
      expect(forward.every((s) => s.bar?.id === "sheet-next"), "sheet-next is shown throughout").toBe(true);
      expect([...forward.flatMap((s) => faults(s, true)), ...backward.flatMap((s) => faults(s, false))]).toEqual([]);
    });
  }

  /** The Sample's inspector at `size`, its Publish tab, and `withdraw-confirm` open (focus on Keep it approved). */
  async function withdrawConfirmOpen(page: Page, size: keyof typeof VIEWPORTS) {
    await page.setViewportSize(VIEWPORTS[size]);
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
    await expect(page.getByRole("button", { name: "Keep it approved" })).toBeFocused();
  }

  for (const size of ["1440x900", "1024x768", "390x844", "360x800"] as const) {
    test(`P3 ${size} (I4-AC4): with withdraw-confirm open in the Sample, every control reached by Tab in the inspector is wholly clear of it`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await withdrawConfirmOpen(page, size);
      const opened = (await measure(page))!;
      expect(opened.bar?.id, "the confirmation is the sticky bar").toBe("withdraw-confirm");
      // Backwards from the confirmation to the panel's top, then forwards through every control to the confirmation.
      const backward = await traverse(page, "Shift+Tab", 80);
      await page.getByTestId("tab-publish").focus();
      const forward = await traverse(page, "Tab", 80);
      note({ p: "I4-P3", size, v: versionOf(info), forward, backward });
      expect(forward.some((s) => s.inBar), "the confirmation's own controls are reached").toBe(true);
      expect([...forward.flatMap((s) => faults(s, true)), ...backward.flatMap((s) => faults(s, false))]).toEqual([]);
    });
  }

  for (const size of ["1440x900", "1024x768", "390x844", "360x800"] as const) {
    test(`P5 ${size} (I4-AC4): with withdraw-confirm open, the panel scrolled by the wheel until the confirmation is over the tabs, then Tab to the active tab: the tab is wholly clear of it`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await withdrawConfirmOpen(page, size);
      // From the control before the active tab (in the panel's header, or before the panel), by keyboard.
      await page.getByTestId("tab-publish").focus();
      await page.keyboard.press("Shift+Tab");
      await frames(page);
      // The designer scrolls the panel with the wheel, 20 px at a time, until the confirmation, which stands in the panel's
      // flow, is first drawn over the tabs (the tabs themselves move up until they stick).
      const panel = page.getByTestId("inspector");
      const geometry = () =>
        panel.evaluate((p) => {
          const bar = p.querySelector<HTMLElement>('[data-testid="withdraw-confirm"]')!.getBoundingClientRect();
          const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && t.getClientRects().length > 0)!.getBoundingClientRect();
          const r = p.getBoundingClientRect();
          return { over: bar.top < tabs.bottom - 0.5 && bar.bottom > tabs.top + 0.5, scrollTop: p.scrollTop, x: r.left + r.width / 2, y: (r.top + r.bottom) / 2 };
        });
      let g = await geometry();
      await page.mouse.move(g.x, g.y);
      let steps = 0;
      while (!g.over && steps < 60) {
        const was = g.scrollTop;
        await page.mouse.wheel(0, 20);
        await expect.poll(async () => (g = await geometry()).scrollTop, { message: "the panel scrolls" }).toBeGreaterThan(was);
        steps += 1;
      }
      expect(g.over, "the confirmation is drawn over the tabs before the tab is reached").toBe(true);
      await frames(page);
      await page.keyboard.press("Tab");
      await expect(page.getByTestId("tab-publish")).toBeFocused();
      await frames(page);
      const reached = (await measure(page))!;
      note({ p: "I4-P5", size, v: versionOf(info), steps, stop: reached });
      expect(reached.bar?.id, "the confirmation is the sticky bar").toBe("withdraw-confirm");
      expect(faults(reached, true)).toEqual([]);
    });
  }

  for (const size of ["1024x768", "1440x900"] as const) {
    test(`P4 ${size} (I4-AC5, control): no sticky bar is shown and the panel's scroll padding is left alone at every stop`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `I4 ${size}`);
      await newFieldForm(page);
      const forward = await traverse(page, "Tab");
      const backward = await traverse(page, "Shift+Tab");
      note({ p: "I4-P4", size, v: versionOf(info), forward: forward.map((s) => [s.id, s.scrollTop]), backward: backward.map((s) => [s.id, s.scrollTop]) });
      expect(forward.length).toBeGreaterThan(5);
      for (const s of [...forward, ...backward]) {
        expect(s.bar, `${s.id}: no sticky bar`).toBeNull();
        expect(s.padding, `${s.id}: scroll padding untouched`).toBe("");
      }
      expect(await page.getByTestId("inspector").evaluate((p) => getComputedStyle(p).scrollPaddingBottom)).toBe("auto");
    });
  }

  test("P4 390x844 (I4-AC5): the padding follows sheet-next as it appears, changes height and goes; its primary is reached and used by keyboard", async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(VIEWPORTS["390x844"]);
    await converted(page, "I4 follow");
    const panel = page.getByTestId("inspector");
    const bar = page.getByTestId("sheet-next");
    await expect(bar).toBeVisible();
    await expect(bar.locator(".cl-bar__line")).not.toHaveText("");
    const padding = () => panel.evaluate((p) => parseFloat(p.style.scrollPaddingBottom || "0"));
    const height = () => bar.evaluate((b) => b.getBoundingClientRect().height);
    await expect.poll(async () => Math.abs((await padding()) - ((await height()) + 8)), { message: "the bar's height and 8 px" }).toBeLessThanOrEqual(1);
    // The bar grows (its text wraps, or more is said): the padding follows.
    const was = await height();
    await bar.evaluate((b) => void (b.style.paddingBottom = "48px"));
    await expect.poll(height).toBeGreaterThan(was + 20);
    await expect.poll(async () => Math.abs((await padding()) - ((await height()) + 8))).toBeLessThanOrEqual(1);
    await bar.evaluate((b) => void (b.style.paddingBottom = ""));
    await expect.poll(async () => Math.abs((await padding()) - ((await height()) + 8))).toBeLessThanOrEqual(1);

    // Its primary, by keyboard: reached, wholly visible, used.
    await page.getByTestId("tab-design").focus();
    await tabTo(page, "sheet-primary", 120);
    await frames(page);
    const s = (await measure(page))!;
    expect(s.inBar).toBe(true);
    expect(s.points.every((p) => p === "self")).toBe(true);
    const primaryId = await page.getByTestId("sheet-primary").getAttribute("data-primary-id");
    const statusBefore = await bar.locator(".cl-bar__line").textContent();
    // What the primary does: its step's status or the primary changes, the bar goes, or it opens its own dialog (Approve
    // asks first, in a dialog of its own beside the inspector's sheet).
    const dialogs = () => page.getByRole("dialog").count();
    const dialogsBefore = await dialogs();
    await page.keyboard.press("Enter");
    await expect
      .poll(async () => `${await bar.locator(".cl-bar__line").textContent().catch(() => "")}|${await page.getByTestId("sheet-primary").getAttribute("data-primary-id").catch(() => "")}|${await bar.count()}|${await dialogs()}`, { timeout: 30_000, message: `the primary (${primaryId}) did something` })
      .not.toBe(`${statusBefore}|${primaryId}|1|${dialogsBefore}`);
    if ((await dialogs()) > dialogsBefore) {
      await page.keyboard.press("Escape");
      await expect.poll(dialogs).toBe(dialogsBefore);
    }

    // The bar goes (a wide layout shows none): the padding goes with it.
    await page.setViewportSize(VIEWPORTS["1440x900"]);
    await expect(page.getByTestId("sheet-next")).toHaveCount(0);
    await expect.poll(() => panel.evaluate((p) => p.style.scrollPaddingBottom)).toBe("");
  });

  /** TR-1: the inspector's two multi-line fields on the review's walk, each with the control before it in the Tab order. */
  const FIELDS = [
    { from: "edit-name", to: "edit-summary", described: true },
    { from: "state-title-input", to: "state-description-input", described: false },
  ] as const;

  for (const size of ["360x800", "390x844", "768x1024", "800x360", "844x390"] as const) {
    test(`P6 ${size} (TR1-AC1): from every panel position with the field across the bar's line, one Tab from the control before it: edit-summary and state-description-input are wholly clear of sheet-next, and Summary's hint ends above it`, async ({ page }, info) => {
      test.setTimeout(420_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `TR-1 ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      const cases: Array<{ field: string; at: number; before: { top: number; bottom: number }; stop: Stop; faults: string[] }> = [];
      const skipped: Array<{ field: string; at: number; why: string }> = [];
      for (const f of FIELDS) {
        // The panel positions, 20 px apart, at which the control before the field is wholly shown (a tap could focus it)
        // and the field is not wholly clear of the bar's 8 px line but begins above the panel's foot. Found with focus
        // nowhere, by setting the panel's scroll position (the module does not listen for scrolling; the wheel would
        // leave the panel in the same place).
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await frames(page);
        const found = await panel.evaluate(
          (p, { from, to }) => {
            const a = p.querySelector<HTMLElement>(`[data-testid="${from}"]`);
            const b = p.querySelector<HTMLElement>(`[data-testid="${to}"]`);
            const shown = (e: HTMLElement) => e.getClientRects().length > 0;
            const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && shown(x));
            const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t));
            if (!a || !b || !bar) return { error: `missing: ${!a ? from : ""} ${!b ? to : ""} ${!bar ? "bar" : ""}`, positions: [] as number[] };
            const pr = p.getBoundingClientRect();
            const foot = pr.top + p.clientTop + p.clientHeight;
            const max = p.scrollHeight - p.clientHeight;
            const was = p.scrollTop;
            const out = new Set<number>();
            for (let t = 0; t <= max + 19; t += 20) {
              p.scrollTop = Math.min(t, max);
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              const top = bar.getBoundingClientRect().top;
              const room = tabs ? tabs.getBoundingClientRect().bottom : pr.top + p.clientTop;
              const hit = document.elementFromPoint(ra.left + ra.width / 2, ra.top + ra.height / 2);
              const tappable = ra.top >= room - 0.5 && ra.bottom <= top + 0.5 && !!hit && (hit === a || a.contains(hit));
              const across = rb.bottom > top - 8 + 0.5 && rb.top < foot - 0.5;
              if (tappable && across) out.add(p.scrollTop);
            }
            p.scrollTop = was;
            return { error: "", positions: [...out] };
          },
          { from: f.from, to: f.to },
        );
        expect(found.error, `${f.to}: the field, the control before it and the bar are in the panel`).toBe("");
        for (const at of found.positions) {
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await panel.evaluate((p, t) => void (p.scrollTop = t), at);
          await frames(page);
          // The designer taps the control before the field (focus, no scroll), then presses Tab.
          await panel.getByTestId(f.from).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
          await frames(page);
          const held = (await measure(page))!;
          const before = await panel.getByTestId(f.to).evaluate((e) => {
            const r = e.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom };
          });
          // Still across the line once focus is on the control before it (the module may have moved the panel for that
          // control's own guidance); otherwise this position is not a case.
          if (held.id !== f.from || !held.bar || !(before.bottom > held.bar.top - 8 + 0.5 && before.top < held.foot - 0.5)) {
            skipped.push({ field: f.to, at, why: held.id !== f.from ? `focus on ${held.id}` : `the field at ${Math.round(before.top)}..${Math.round(before.bottom)}, clear of the bar's line` });
            continue;
          }
          await page.keyboard.press("Tab");
          await expect(panel.getByTestId(f.to), `Tab from ${f.from} reaches ${f.to}`).toBeFocused();
          await frames(page);
          const stop = (await measure(page))!;
          cases.push({ field: f.to, at, before, stop, faults: faults(stop, true) });
          expect(stop.bar?.id, "sheet-next is shown").toBe("sheet-next");
          if (f.described) expect(stop.hints.length, `${f.to} is described by its hint`).toBeGreaterThan(0);
        }
      }
      note({ p: "TR1-P6", size, v: versionOf(info), cases: cases.map((c) => ({ field: c.field, at: c.at, before: c.before, box: c.stop.box, bar: c.stop.bar, tabsBottom: c.stop.tabsBottom, hints: c.stop.hints, points: c.stop.points, scrollTop: c.stop.scrollTop, faults: c.faults })), skipped });
      for (const f of FIELDS) expect(cases.filter((c) => c.field === f.to).length, `${size}: at least one position with ${f.to} across the bar's line`).toBeGreaterThan(0);
      expect(cases.flatMap((c) => c.faults.map((x) => `from ${c.at} px: ${x}`))).toEqual([]);
    });
  }

  for (const size of ["800x360", "844x390"] as const) {
    test(`P7 ${size} (TR1-AC2): a phone on its side: every control reached by Tab, forwards and backwards, is wholly above sheet-next; its guidance ends above it`, async ({ page }, info) => {
      test.setTimeout(300_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `TR-1 ${size}`);
      await newFieldForm(page);
      const forward = await traverse(page, "Tab", 70);
      const backward = await traverse(page, "Shift+Tab", 90);
      note({ p: "TR1-P7", size, v: versionOf(info), forward, backward });
      expect(forward.length, "the traversal stays in the inspector").toBeGreaterThan(20);
      expect(forward.every((s) => s.bar?.id === "sheet-next"), "sheet-next is shown throughout").toBe(true);
      expect(forward.some((s) => s.id === "edit-summary"), "the walk reaches Summary").toBe(true);
      expect([...forward.flatMap((s) => faults(s, true)), ...backward.flatMap((s) => faults(s, false))]).toEqual([]);
    });
  }

  /* ---------------------------------------------------------------- the second targeted revisions (section 24) */

  /** The focused control's box, its guidance, the bar, the tabs, and its focus indicator's lower edge (box + outline). */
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

  for (const size of ["800x360", "844x390"] as const) {
    test(`P8 ${size} (TR4-AC1): from every whole-pixel panel position near or under the bar's line, one Tab: each multi-line field ends at or above sheet-next, its focus indicator too, and Summary's hint 8 px above it`, async ({ page }, info) => {
      test.setTimeout(1_200_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `TR-4 ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      const cases: Array<{ field: string; at: number; g: Geometry; faults: string[] }> = [];
      const skipped: Array<{ field: string; at: number; why: string }> = [];
      for (const f of FIELDS) {
        // Every whole-pixel position at which the control before the field can be tapped and the field's foot lies from
        // 10 px above the bar's top to the panel's foot. Found with focus nowhere, by setting the panel's scroll position.
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await frames(page);
        const found = await panel.evaluate(
          (p, { from, to }) => {
            const a = p.querySelector<HTMLElement>(`[data-testid="${from}"]`);
            const b = p.querySelector<HTMLElement>(`[data-testid="${to}"]`);
            const shown = (e: HTMLElement) => e.getClientRects().length > 0;
            const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && shown(x));
            const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky" && shown(t));
            if (!a || !b || !bar) return { error: `missing: ${!a ? from : ""} ${!b ? to : ""} ${!bar ? "bar" : ""}`, positions: [] as number[] };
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
            return { error: "", positions: [...out] };
          },
          { from: f.from, to: f.to },
        );
        expect(found.error, `${f.to}: the field, the control before it and the bar are in the panel`).toBe("");
        for (const at of found.positions) {
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          await panel.evaluate((p, t) => void (p.scrollTop = t), at);
          await frames(page, 2);
          await panel.getByTestId(f.from).evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
          await frames(page, 2);
          const held = (await geometry(page))!;
          const before = await panel.getByTestId(f.to).evaluate((e) => e.getBoundingClientRect().bottom);
          if (held.id !== f.from || held.barTop === null || !(before > held.barTop - 10)) {
            skipped.push({ field: f.to, at, why: held.id !== f.from ? `focus on ${held.id}` : `the field's foot at ${r2(before)}, more than 10 px above the bar` });
            continue;
          }
          await page.keyboard.press("Tab");
          await expect(panel.getByTestId(f.to), `Tab from ${f.from} reaches ${f.to}`).toBeFocused();
          await frames(page, 4);
          const g = (await geometry(page))!;
          const out: string[] = [];
          const at2 = `${f.to} [${r2(g.top)}..${r2(g.bottom)}], bar from ${g.barTop === null ? "none" : r2(g.barTop)}`;
          if (g.barTop === null || g.barId !== "sheet-next") out.push(`${at2}: sheet-next not shown`);
          else {
            if (g.bottom > g.barTop + 0.01) out.push(`${at2}: the field ends under the bar`);
            if (g.bottom + g.ring > g.barTop + 0.01) out.push(`${at2}: its focus indicator (${g.outline}) ends at ${r2(g.bottom + g.ring)}, under the bar`);
            if (g.top < g.tabsBottom - 0.5) out.push(`${at2}: under the tabs, which end at ${r2(g.tabsBottom)}`);
            if (f.described) {
              if (g.hint === null) out.push(`${at2}: not described by a shown hint`);
              else if (g.hint - g.top <= g.barTop - g.tabsBottom - 8 && g.hint > g.barTop - 8 + 0.5) out.push(`${at2}: its hint ends at ${r2(g.hint)}, not 8 px above the bar`);
            }
          }
          cases.push({ field: f.to, at, g, faults: out });
        }
      }
      note({ p: "TR4-P8", size, v: versionOf(info), cases: cases.map((c) => ({ field: c.field, at: c.at, top: r2(c.g.top), bottom: r2(c.g.bottom), ring: c.g.ring, hint: c.g.hint === null ? null : r2(c.g.hint), barTop: c.g.barTop === null ? null : r2(c.g.barTop), tabsBottom: r2(c.g.tabsBottom), faults: c.faults })), skipped });
      for (const f of FIELDS) expect(cases.filter((c) => c.field === f.to).length, `${size}: positions with ${f.to} near or under the bar's line`).toBeGreaterThan(20);
      expect(cases.flatMap((c) => c.faults.map((x) => `from ${c.at} px: ${x}`))).toEqual([]);
    });
  }

  /** Scroll the inspector, focus nowhere and the pointer away, so that the control `id` has `visible` px of its box above the bar's top, or (`visible` null) is wholly above it with `clear` px between. */
  async function place(page: Page, id: string, visible: number | null, clear = 0) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(2, 2);
    await page.getByTestId("inspector").evaluate(
      (p, { id, visible, clear }) => {
        const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
        const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0)!;
        for (let i = 0; i < 4; i++) {
          const r = el.getBoundingClientRect();
          const top = bar.getBoundingClientRect().top;
          p.scrollTop += r.top - (visible === null ? top - clear - r.height : top - visible);
        }
      },
      { id, visible, clear },
    );
    await frames(page, 2);
    return control(page, id);
  }
  /** A control's box, its guidance's foot, the bar's top, and what is drawn at a point. */
  const control = (page: Page, id: string, at?: { x: number; y: number }) =>
    page.getByTestId("inspector").evaluate(
      (p, { id, at }) => {
        const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
        const bar = [...p.querySelectorAll<HTMLElement>(".cl-bar")].find((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length > 0) ?? null;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const hints = (el.getAttribute("aria-describedby") ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((h) => document.getElementById(h))
          .filter((h): h is HTMLElement => !!h && h.getClientRects().length > 0 && h.getBoundingClientRect().top >= r.top)
          .map((h) => h.getBoundingClientRect().bottom);
        const hit = at ? document.elementFromPoint(at.x, at.y) : null;
        return {
          top: r.top,
          bottom: r.bottom,
          x: r.left + Math.min(r.width / 2, 40),
          hint: hints.length ? Math.max(...hints) : null,
          barTop: bar ? bar.getBoundingClientRect().top : null,
          barId: bar?.getAttribute("data-testid") ?? null,
          checked: el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : null,
          focused: document.activeElement === el,
          scrollTop: p.scrollTop,
          hitsIt: at ? !!hit && (hit === el || el.contains(hit)) : null,
        };
      },
      { id, at },
    );
  /** A press of the mouse held as a click is: button down, three of the page's frames and 80 ms, button up. */
  async function heldClick(page: Page, x: number, y: number) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await frames(page, 3);
    await page.waitForTimeout(40);
    await page.mouse.up();
  }
  const reopen = async (page: Page) => {
    if ((await page.getByTestId("new-field-name").count()) === 0) await newFieldForm(page);
  };

  for (const size of ["390x844", "768x1024", "844x390"] as const) {
    test(`P9 ${size} (TR3-AC1, AC2): a checkbox and a button pressed with the mouse near sheet-next receive the click; once the press is over the checkbox and its hint are clear of the bar`, async ({ page }, info) => {
      test.setTimeout(300_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `TR-3 ${size}`);
      await newFieldForm(page);
      const seen: Array<Record<string, unknown>> = [];
      const cases = [
        { name: "F-2: the checkbox, 14 px above the bar, pressed 3 px above the bar", id: "new-field-required", visible: 14, clear: 0, y: (g: { top: number; bottom: number; barTop: number }) => g.barTop - 3 },
        { name: "F-2: the checkbox, 14 px above the bar, pressed 3 px below its top", id: "new-field-required", visible: 14, clear: 0, y: (g: { top: number; bottom: number; barTop: number }) => g.top + 3 },
        { name: "F-3: the checkbox wholly shown 9 px above the bar, its hint under the bar, pressed at its centre", id: "new-field-required", visible: null, clear: 9, y: (g: { top: number; bottom: number; barTop: number }) => (g.top + g.bottom) / 2 },
        { name: "F-2: Cancel, 14 px above the bar, pressed 3 px above the bar", id: "new-field-cancel", visible: 14, clear: 0, y: (g: { top: number; bottom: number; barTop: number }) => g.barTop - 3 },
      ];
      for (const c of cases)
        for (let trial = 0; trial < 2; trial++) {
          await reopen(page);
          const g = (await place(page, c.id, c.visible, c.clear))!;
          expect(g.barId, `${c.name}: sheet-next is shown`).toBe("sheet-next");
          const barTop = g.barTop!;
          const y = c.y({ top: g.top, bottom: g.bottom, barTop });
          const pre = (await control(page, c.id, { x: g.x, y }))!;
          expect(pre.hitsIt, `${c.name}: the press lands on the control`).toBe(true);
          if (c.visible === null) expect(pre.hint !== null && pre.hint > barTop + 0.5, `${c.name}: its hint is under the bar before the press`).toBe(true);
          await heldClick(page, g.x, y);
          await frames(page, 4);
          if (c.id === "new-field-cancel") {
            const closed = (await page.getByTestId("new-field-name").count()) === 0;
            seen.push({ case: c.name, trial, acted: closed });
            // Soft, case by case: each case's outcome is reported, not only the first to fail.
            expect.soft(closed, `${c.name} (trial ${trial + 1}): Cancel acts, the form closes`).toBe(true);
            continue;
          }
          const a = (await control(page, c.id))!;
          seen.push({ case: c.name, trial, changed: a.checked !== g.checked, focused: a.focused, top: r2(a.top), bottom: r2(a.bottom), hint: a.hint === null ? null : r2(a.hint), barTop: a.barTop === null ? null : r2(a.barTop), moved: r2(a.scrollTop - g.scrollTop) });
          expect.soft(a.checked, `${c.name} (trial ${trial + 1}): the checkbox changes`).toBe(!g.checked);
          expect.soft(a.focused, `${c.name} (trial ${trial + 1}): the checkbox keeps focus`).toBe(true);
          expect.soft(a.bottom, `${c.name} (trial ${trial + 1}): once the press is over, the checkbox is wholly clear of the bar`).toBeLessThanOrEqual(a.barTop! + 0.5);
          expect.soft(a.hint ?? 0, `${c.name} (trial ${trial + 1}): once the press is over, its hint ends above the bar`).toBeLessThanOrEqual(a.barTop! + 0.5);
        }
      note({ p: "TR3-P9", size, v: versionOf(info), seen });
    });
  }

  for (const size of ["390x844", "844x390"] as const) {
    test(`P10 ${size} (TR3-AC4): the mouse on a text field partly under sheet-next: focused, typed into, then cleared with its hint; a press during which focus is moved elsewhere leaves focus there`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await page.setViewportSize(VIEWPORTS[size]);
      await converted(page, `TR-3 mouse ${size}`);
      await newFieldForm(page);
      const panel = page.getByTestId("inspector");
      // edit-summary with 20 px of its box above the bar, pressed 8 px above the bar.
      const g = (await place(page, "edit-summary", 20))!;
      expect(g.barId).toBe("sheet-next");
      const y = g.barTop! - 8;
      expect((await control(page, "edit-summary", { x: g.x, y }))!.hitsIt, "the press lands on Summary").toBe(true);
      await heldClick(page, g.x, y);
      await expect(panel.getByTestId("edit-summary"), "Summary has focus").toBeFocused();
      // Cleared before anything is typed: a key press would itself ask for the reveal.
      await frames(page, 4);
      const s = (await control(page, "edit-summary"))!;
      expect(s.bottom, "once the press is over, Summary is wholly clear of the bar").toBeLessThanOrEqual(s.barTop! + 0.5);
      expect(s.hint ?? Infinity, "and its hint ends above the bar").toBeLessThanOrEqual(s.barTop! - 8 + 0.5);
      // To the end of the text (End alone goes to the end of the line the caret is on).
      await page.keyboard.press("Control+End");
      await page.keyboard.type("Q");
      await expect(panel.getByTestId("edit-summary"), "Summary takes what is typed").toHaveValue(/Q$/);

      // A press held on the checkbox, focus moved meanwhile by script to the new field's name (assistive technology):
      // when the press ends, focus is still on the name, and the panel is not scrolled for the checkbox.
      const c = (await place(page, "new-field-required", 14))!;
      await page.mouse.move(c.x, c.barTop! - 3);
      await page.mouse.down();
      await frames(page, 3);
      await panel.getByTestId("new-field-name").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
      await frames(page, 3);
      const beforeUp = await panel.evaluate((p) => p.scrollTop);
      await page.mouse.up();
      await frames(page, 4);
      const afterUp = await panel.evaluate((p) => p.scrollTop);
      note({ p: "TR3-P10", size, v: versionOf(info), summary: { top: r2(s.top), bottom: r2(s.bottom), hint: s.hint === null ? null : r2(s.hint), barTop: r2(s.barTop!) }, moved: { beforeUp, afterUp } });
      await expect(panel.getByTestId("new-field-name"), "focus stays where it was moved").toBeFocused();
      expect(afterUp, "the panel is not scrolled for the checkbox when the press ends").toBe(beforeUp);
    });
  }

  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["390x844", "844x390"] as const) {
      test(`P10 ${size} touch (TR3-AC3): tapped near sheet-next, the checkbox changes, Cancel acts, and Summary has focus and is then cleared with its hint`, async ({ page }, info) => {
        test.setTimeout(240_000);
        await page.setViewportSize(VIEWPORTS[size]);
        await converted(page, `TR-3 touch ${size}`);
        await newFieldForm(page);
        const panel = page.getByTestId("inspector");
        const seen: Array<Record<string, unknown>> = [];
        for (const [visible, clear, label] of [[14, 0, "14 px above the bar, tapped 3 px above it"], [null, 9, "wholly shown 9 px above the bar, its hint under it, tapped at its centre"]] as const) {
          const g = (await place(page, "new-field-required", visible, clear))!;
          const y = visible === null ? (g.top + g.bottom) / 2 : g.barTop! - 3;
          await page.touchscreen.tap(g.x, y);
          await frames(page, 4);
          const a = (await control(page, "new-field-required"))!;
          seen.push({ case: `the checkbox ${label}`, changed: a.checked !== g.checked, bottom: r2(a.bottom), hint: a.hint === null ? null : r2(a.hint), barTop: r2(a.barTop!) });
          expect(a.checked, `the checkbox ${label}: changes`).toBe(!g.checked);
          expect(a.bottom, `the checkbox ${label}: then wholly clear of the bar`).toBeLessThanOrEqual(a.barTop! + 0.5);
        }
        const k = (await place(page, "new-field-cancel", 14))!;
        await page.touchscreen.tap(k.x, k.barTop! - 3);
        await frames(page, 4);
        expect(await page.getByTestId("new-field-name").count(), "Cancel tapped 3 px above the bar acts").toBe(0);
        const g = (await place(page, "edit-summary", 20))!;
        await page.touchscreen.tap(g.x, g.barTop! - 8);
        await expect(panel.getByTestId("edit-summary"), "Summary tapped above the bar has focus").toBeFocused();
        await frames(page, 4);
        const s = (await control(page, "edit-summary"))!;
        seen.push({ case: "Summary, 20 px above the bar, tapped 8 px above it", bottom: r2(s.bottom), hint: s.hint === null ? null : r2(s.hint), barTop: r2(s.barTop!) });
        note({ p: "TR3-P10-touch", size, v: versionOf(info), seen });
        expect(s.bottom, "Summary is then wholly clear of the bar").toBeLessThanOrEqual(s.barTop! + 0.5);
        expect(s.hint ?? Infinity, "and its hint ends above the bar").toBeLessThanOrEqual(s.barTop! - 8 + 0.5);
      });
    }
  });

  test("P11 390x844 (TR3-AC5): a press whose release the page never sees does not hold the keyboard back: Tab onto Summary partly under sheet-next clears it", async ({ page }, info) => {
    test.setTimeout(180_000);
    await page.setViewportSize(VIEWPORTS["390x844"]);
    await converted(page, "TR-3 keyboard");
    await newFieldForm(page);
    const panel = page.getByTestId("inspector");
    // Summary placed so that its first line ends 2 px above the scroll padding, its box across the bar: the browser keeps
    // the caret's line in view and so has no reason to scroll for it (F-1's case); only the module's move clears it.
    const room = await panel.evaluate((p) => {
      const ta = p.querySelector<HTMLTextAreaElement>('[data-testid="edit-summary"]')!;
      const cs = getComputedStyle(ta);
      const line = parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2);
      return { line, pad: parseFloat(p.style.scrollPaddingBottom) || 0, foot: p.getBoundingClientRect().top + p.clientTop + p.clientHeight };
    });
    const g0 = (await place(page, "edit-summary", 20))!;
    const visible = Math.ceil(g0.barTop! - (room.foot - room.pad - room.line - 2));
    const g = (await place(page, "edit-summary", visible))!;
    const name = (await control(page, "edit-name"))!;
    expect(name.bottom <= g.barTop! && name.top > 0, "the control before Summary is shown").toBe(true);
    expect(g.top + room.line, "Summary's first line ends above the scroll padding").toBeLessThanOrEqual(room.foot - room.pad);
    expect(g.bottom, "Summary's box crosses the bar's top").toBeGreaterThan(g.barTop! + 0.5);
    // A primary press in the panel, as a context menu or a lost window would leave it: no release follows.
    await panel.evaluate((p) => p.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, composed: true, button: 0, buttons: 1, isPrimary: true, pointerType: "mouse", pointerId: 1 })));
    await panel.getByTestId("edit-name").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
    await frames(page, 3);
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("edit-summary")).toBeFocused();
    await frames(page, 4);
    const s = (await control(page, "edit-summary"))!;
    note({ p: "TR3-P11", v: versionOf(info), visible, room: { line: r2(room.line), pad: r2(room.pad), foot: r2(room.foot) }, before: { top: r2(g.top), bottom: r2(g.bottom), barTop: r2(g.barTop!) }, after: { top: r2(s.top), bottom: r2(s.bottom), hint: s.hint === null ? null : r2(s.hint), barTop: r2(s.barTop!) } });
    expect(s.bottom, "Summary is wholly clear of the bar").toBeLessThanOrEqual(s.barTop! + 0.5);
    expect(s.hint ?? Infinity, "its hint ends 8 px above the bar").toBeLessThanOrEqual(s.barTop! - 8 + 0.5);
  });
});

/* ================================================================== RU-RL-1 and RU-RL-1a: Projects' recovery rows */

type LockFault = { reject?: { from: number; prefix?: string }; delay?: { ms: number; prefix: string; count: number } };
/**
 * From now on, Web Locks requests (those whose name starts with `prefix`, or all) reject from the `from`-th on, counted
 * from now; or the first `delay.count` of those whose name starts with `delay.prefix` are made `delay.ms` later (the
 * action's own request, not the sweep's after it). The page's own LockManager only.
 */
async function lockFault(page: Page, f: LockFault) {
  await page.evaluate((fault) => {
    const w = window as unknown as Record<string, any>;
    w.__irLock ??= LockManager.prototype.request;
    const orig = w.__irLock as (...a: unknown[]) => Promise<unknown>;
    let n = 0;
    let delayed = 0;
    LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
      if (fault.reject && (!fault.reject.prefix || name.startsWith(fault.reject.prefix))) {
        n += 1;
        if (n >= fault.reject.from) return Promise.reject(new TypeError(`injected: lock request ${n} (${name})`));
      }
      if (fault.delay && name.startsWith(fault.delay.prefix) && delayed++ < fault.delay.count) return new Promise((r) => setTimeout(r, fault.delay!.ms)).then(() => orig.call(this, name, ...rest));
      return orig.call(this, name, ...rest);
    } as LockManager["request"];
  }, f);
}
async function digestFault(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    w.__irDigest ??= SubtleCrypto.prototype.digest;
    SubtleCrypto.prototype.digest = () => Promise.reject(new TypeError("injected: digest"));
  });
}
async function unfault(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (w.__irLock) LockManager.prototype.request = w.__irLock;
    if (w.__irDigest) SubtleCrypto.prototype.digest = w.__irDigest;
  });
}
/** The page's requestAnimationFrame answered on the next microtask: a frame comes before React draws a change. */
async function fastFrames(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { requestAnimationFrame: unknown }).requestAnimationFrame = (cb: FrameRequestCallback) => (queueMicrotask(() => cb(performance.now())), 0);
  });
}
/** Every key and its text, without the view state a page writes when it is shown. */
const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
/**
 * What is stored, with the time each listed project was last opened left out: a reload opens the project last opened
 * again (the workspace's own behaviour, not the sweep's), which sets that time. Everything else is compared as stored.
 */
const storedApartFromOpening = async (page: Page) => {
  const all = await stored(page);
  const list = all["composer.projects.v1"];
  if (list) all["composer.projects.v1"] = JSON.stringify((JSON.parse(list) as Record<string, unknown>[]).map(({ lastOpenedAt: _opened, ...rest }) => rest));
  return all;
};

/**
 * `count` restores of one copy, each stopped after "staged" and unlisted (A6.3b's F-3 path: the registry lock cannot be
 * requested while restoring), each with its row shown; the alert dismissed and no fault left. Returns their ids.
 */
async function staged(page: Page, ref: Ref, count = 1) {
  const { id: seeded, text } = await seededCopy(page, NAME, ref);
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const before = await storedKeys(page);
    await lockFault(page, { reject: { from: 1, prefix: "composer.projects.v1" } });
    await restoreThroughChooser(page, asUpload(NAME, text));
    await expect(page.getByTestId("import-error")).toBeVisible({ timeout: 30_000 });
    await unfault(page);
    const [id] = newIds(before, await storedKeys(page));
    expect(id).toBeTruthy();
    await expect(page.getByTestId(`restore-finish-${id}`)).toBeVisible();
    await page.getByTestId("import-error-dismiss").click();
    await expect(page.getByTestId("import-error")).toHaveCount(0);
    ids.push(id!);
  }
  return { ids, text, seeded };
}
/**
 * A journal that cannot be read, beside the listed project `id`: its row offers Check again, and only that (A6.3b's
 * rows: Check again is offered where Finish restoring is not). Shown at the next sweep.
 */
const unreadableJournal = (page: Page, id: string) => page.evaluate((k) => localStorage.setItem(k, "{not a journal"), `composer.experimental.workspace.project.${id}.restoring`);
/** Projects shown again, from a reload (its first showing sweeps). */
async function reshow(page: Page) {
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true", { timeout: 30_000 });
  if (!(await page.getByTestId("projects-home").isVisible())) await toProjects(page);
  await expect(page.getByTestId("projects-home")).toBeVisible();
}
/** Change what a restore copied, so that Finish restoring returns a refusal ("no longer as it was copied"). */
const changeCopied = (page: Page, id: string) => page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)! + " "), `composer.project.flows.${id}`);

const status = (page: Page) => page.getByTestId("restore-status");
const alert = (page: Page) => page.getByTestId("import-error");
async function checkStopped(page: Page) {
  await expect(alert(page)).toHaveText(CHECK, { timeout: 30_000 });
  await expect(alert(page)).toHaveAttribute("role", "alert");
  await expect(page.locator(".ph__next")).toHaveText(CHECK_NEXT);
}
async function notBusy(page: Page) {
  await expect(status(page)).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
  await expect(status(page)).not.toHaveText(/^(Checking…|Restoring )/);
  await expect(page.getByTestId("import-project")).not.toHaveAttribute("aria-disabled", "true");
}
const markAlert = (page: Page) => alert(page).evaluate((el) => void ((el as unknown as { __ir?: boolean }).__ir = true));
const alertIsNew = (page: Page) => alert(page).evaluate((el) => !(el as unknown as { __ir?: boolean }).__ir);
/** Remove what was copied for `id`, chosen and confirmed by keyboard alone. */
async function removeByKeyboard(page: Page, id: string) {
  await page.getByTestId(`restore-remove-${id}`).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByTestId("restore-remove-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
  await page.keyboard.press("Enter");
}

test.describe("RU-RL-1: a check for unfinished restores that rejects is said, never left busy", () => {
  for (const ref of REFS) {
    test(`K1 ${ref} (RL1-AC1, AC8): Check again while every Web Locks request rejects, by keyboard alone: not busy; the alert; focus stays; the rows and storage as they were; again, alerted anew; without the fault, "Checked again."`, async ({ page }) => {
      test.setTimeout(240_000);
      const { ids, seeded } = await staged(page, ref);
      await unreadableJournal(page, seeded);
      await reshow(page);
      await expect(page.getByTestId("restore-row-unreadable-journal").getByTestId("restore-check-again")).toBeVisible({ timeout: 30_000 });
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.getByTestId("import-project").focus();
      await tabTo(page, "restore-check-again", 40);

      await lockFault(page, { reject: { from: 1 } });
      await page.keyboard.press("Enter");
      await checkStopped(page);
      await notBusy(page);
      await expect(page.getByTestId("restore-check-again")).toBeFocused();
      await expect(page.getByTestId(`restore-finish-${ids[0]}`)).toBeVisible();
      await expect(page.getByTestId("restore-row-unreadable-journal")).toBeVisible();
      expect(await stored(page)).toEqual(was);
      expect(errors, "the rejection is handled").toEqual([]);

      await markAlert(page);
      await page.keyboard.press("Enter");
      await expect.poll(() => alertIsNew(page), { timeout: 30_000 }).toBe(true);
      await checkStopped(page);
      await notBusy(page);
      await expect(page.getByTestId("restore-check-again")).toBeFocused();
      expect(await stored(page)).toEqual(was);
      expect(errors).toEqual([]);

      await unfault(page);
      await page.keyboard.press("Enter");
      await expect(status(page)).toHaveText("Checked again.");
      await expect(status(page)).toHaveClass(/ph__sr/);
      await notBusy(page);
      await expect(alert(page)).toHaveCount(0);
      await expect(page.getByTestId("restore-check-again")).toBeFocused();
      expect(await stored(page)).toEqual(was);
      expect(errors).toEqual([]);
    });

    test(`K2 ${ref} (RL1-AC2, AC8): Finish restoring returns a refusal, then its sweep's lock request rejects, by keyboard alone: the refusal said, not busy; the alert; focus on Finish restoring; storage unchanged`, async ({ page }) => {
      test.setTimeout(240_000);
      const { ids } = await staged(page, ref);
      const [id] = ids;
      await changeCopied(page, id!);
      const errors = pageErrors(page);
      const was = await stored(page);
      await page.getByTestId("import-project").focus();
      await tabTo(page, `restore-finish-${id}`, 40);
      await lockFault(page, { reject: { from: 2 } });
      await page.keyboard.press("Enter");
      await checkStopped(page);
      await expect(status(page)).toHaveText(CHANGED);
      await expect(status(page)).not.toHaveClass(/ph__sr/);
      await notBusy(page);
      await expect(page.getByTestId(`restore-finish-${id}`)).toBeFocused();
      expect(await stored(page)).toEqual(was);
      expect(errors, "the rejection is handled").toEqual([]);
    });

    test(`K3 ${ref} (RL1-AC3): Remove what was copied removes, then its sweep's lock request rejects: the removal said, not busy; the alert; focus on Restore a copy; only that restore's keys gone`, async ({ page }) => {
      test.setTimeout(300_000);
      const { ids } = await staged(page, ref, 2);
      const [gone, kept] = ids as [string, string];
      const errors = pageErrors(page);
      const was = await stored(page);
      await lockFault(page, { reject: { from: 2 } });
      await removeByKeyboard(page, gone);
      await checkStopped(page);
      await expect(status(page)).toHaveText(REMOVED);
      await notBusy(page);
      await expect(page.getByTestId("import-project")).toBeFocused();
      const after = await stored(page);
      expect(Object.keys(after).filter((k) => k.includes(gone))).toEqual([]);
      for (const [k, v] of Object.entries(was)) if (!k.includes(gone)) expect(after[k], k).toBe(v);
      expect(Object.keys(after).filter((k) => k.includes(kept)).length).toBeGreaterThan(0);
      expect(errors, "the rejection is handled").toEqual([]);
    });

    test(`K4 ${ref} (RL1-AC4): Projects shown while every Web Locks request rejects: the alert, no page error, storage unchanged; shown again without the fault: the row, no alert`, async ({ page }) => {
      test.setTimeout(240_000);
      const { ids } = await staged(page, ref);
      const was = await storedApartFromOpening(page);
      await page.addInitScript(() => {
        if (sessionStorage.getItem("ir.fault") !== "locks") return;
        LockManager.prototype.request = function () {
          return Promise.reject(new TypeError("injected: every lock request"));
        } as LockManager["request"];
      });
      await page.evaluate(() => sessionStorage.setItem("ir.fault", "locks"));
      const errors = pageErrors(page);
      await reshow(page);
      await checkStopped(page);
      await notBusy(page);
      expect(await storedApartFromOpening(page)).toEqual(was);
      expect(errors, "the rejection is handled").toEqual([]);

      await page.evaluate(() => sessionStorage.removeItem("ir.fault"));
      await reshow(page);
      await expect(page.getByTestId(`restore-finish-${ids[0]}`)).toBeVisible({ timeout: 30_000 });
      await expect(alert(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test(`K5 ${ref} (RL1-AC5): a file that is not a copy, while every Web Locks request rejects: its own refusal, not busy, no page error, storage unchanged`, async ({ page }) => {
      test.setTimeout(240_000);
      await staged(page, ref);
      const errors = pageErrors(page);
      const was = await stored(page);
      await lockFault(page, { reject: { from: 1 } });
      await restoreThroughChooser(page, { name: "notes.composerproject.json", mimeType: "application/json", buffer: Buffer.from("not json") });
      await expect(alert(page)).toHaveText(NOT_COPY, { timeout: 30_000 });
      await expect(alert(page)).toHaveAttribute("role", "alert");
      await notBusy(page);
      await page.waitForTimeout(500);
      await expect(alert(page)).toHaveText(NOT_COPY);
      expect(await stored(page)).toEqual(was);
      expect(errors, "the rejection is handled").toEqual([]);
    });

    test(`K6 ${ref} (RL1-AC7, control): with no fault, Check again says "Checked again.", a refusal of Finish restoring keeps focus on it, and Remove what was copied focuses Restore a copy`, async ({ page }) => {
      test.setTimeout(300_000);
      const { ids, seeded } = await staged(page, ref, 2);
      const [refused, removed] = ids as [string, string];
      await unreadableJournal(page, seeded);
      await changeCopied(page, refused);
      const errors = pageErrors(page);

      await page.getByTestId(`restore-finish-${refused}`).focus();
      await page.keyboard.press("Enter");
      await expect(status(page)).toHaveText(CHANGED, { timeout: 30_000 });
      await notBusy(page);
      await expect(page.getByTestId(`restore-finish-${refused}`)).toBeFocused();
      await expect(alert(page)).toHaveCount(0);

      // The sweep after it shows the unreadable journal's row, with Check again.
      await page.getByTestId("restore-row-unreadable-journal").getByTestId("restore-check-again").focus();
      await page.keyboard.press("Enter");
      await expect(status(page)).toHaveText("Checked again.");
      await expect(status(page)).toHaveClass(/ph__sr/);
      await notBusy(page);
      await expect(alert(page)).toHaveCount(0);
      await expect(page.getByTestId("restore-check-again")).toBeFocused();

      await removeByKeyboard(page, removed);
      await expect(status(page)).toHaveText(REMOVED, { timeout: 30_000 });
      await notBusy(page);
      await expect(page.getByTestId("import-project")).toBeFocused();
      await expect(alert(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test(`K7 ${ref} (RL1-D4, RL1-AC3): Remove from the list, then its sweep's lock request rejects, with an earlier alert shown: the removal said; the alert of RL1-D1 inserted anew; focus on Restore a copy`, async ({ page }) => {
      test.setTimeout(300_000);
      // An unfinished restore (so the sweep requests a lock), and a restored project whose content has gone (its row
      // offers Remove from the list: A6.3b's X15).
      const { text } = await staged(page, ref);
      const was = await listedIds(page);
      await restoreThroughChooser(page, asUpload(NAME, text));
      await closeArrived(page);
      const [gone] = (await listedIds(page)).filter((x) => !was.includes(x));
      expect(gone).toBeTruthy();
      await page.evaluate((i) => localStorage.removeItem(`composer.project.vocab.${i}`), gone!);
      await reshow(page);
      await expect(page.getByTestId(`restore-unlist-${gone}`)).toBeVisible({ timeout: 30_000 });
      // An earlier alert: a file that is not a copy.
      await restoreThroughChooser(page, { name: "notes.composerproject.json", mimeType: "application/json", buffer: Buffer.from("not json") });
      await expect(alert(page)).toHaveText(NOT_COPY, { timeout: 30_000 });
      await markAlert(page);
      const errors = pageErrors(page);

      await lockFault(page, { reject: { from: 1 } });
      await page.getByTestId(`restore-unlist-${gone}`).focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByTestId("restore-remove-dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByTestId("restore-remove-confirm")).toBeFocused();
      await page.keyboard.press("Enter");
      await checkStopped(page);
      await expect.poll(() => alertIsNew(page), { timeout: 30_000 }).toBe(true);
      await expect(status(page)).toHaveText(`Removed “${NAME}” from your projects.`);
      await notBusy(page);
      await expect(page.getByTestId("import-project")).toBeFocused();
      expect(await listedIds(page)).not.toContain(gone);
      expect(errors, "the rejection is handled").toEqual([]);
    });
  }
});

/** Counts the status line's returns from busy, from now on: one for each Finish restoring that settles. */
async function countSettles(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    const el = document.querySelector('[data-testid="restore-status"]')!;
    w.__irSettled = 0;
    w.__irObserver?.disconnect();
    w.__irObserver = new MutationObserver((records) => {
      for (const r of records) if (r.attributeName === "aria-busy" && r.oldValue === "true") w.__irSettled += 1;
    });
    w.__irObserver.observe(el, { attributes: true, attributeFilter: ["aria-busy"], attributeOldValue: true });
  });
}
const settles = (page: Page) => page.evaluate(() => (window as unknown as { __irSettled: number }).__irSettled);
/** One press of Finish restoring, by Enter (focus put on it first only if it is not there) or by click; where focus is after it settles. */
async function pressFinish(page: Page, finish: Locator, testId: string, how: "Enter" | "click") {
  const n = await settles(page);
  if (how === "Enter") {
    if ((await active(page)) !== testId) await finish.focus();
    await page.keyboard.press("Enter");
  } else await finish.click();
  await expect.poll(() => settles(page), { timeout: 30_000 }).toBeGreaterThan(n);
  await frames(page, 3);
  return active(page);
}
const tally = (seen: string[], id: string) => seen.reduce<Record<string, number>>((t, a) => ((t[a.replace(id, "<id>")] = (t[a.replace(id, "<id>")] ?? 0) + 1), t), {});

test.describe("RU-RL-1a: focus after a refused recovery action is never lost, and never taken from where the designer moved it", () => {
  for (const ref of REFS) {
    test(`A1 ${ref} (RL1a-AC1): the page's frames answered on the next microtask: after a returned refusal of Finish restoring, and after R-1's exception, pressed by Enter, focus is on Finish restoring 10 of 10`, async ({ page }, info) => {
      test.setTimeout(240_000);
      const { ids } = await staged(page, ref);
      const id = ids[0]!;
      const testId = `restore-finish-${id}`;
      const finish = page.getByTestId(testId);
      await changeCopied(page, id);
      const errors = pageErrors(page);
      await countSettles(page);
      await fastFrames(page);
      const refusal: string[] = [];
      for (let i = 0; i < 10; i++) refusal.push(await pressFinish(page, finish, testId, "Enter"));
      await expect(status(page)).toHaveText(CHANGED);
      await digestFault(page);
      const exception: string[] = [];
      for (let i = 0; i < 10; i++) {
        if ((await active(page)) !== testId) await finish.focus();
        if (await alert(page).count()) await markAlert(page);
        await page.keyboard.press("Enter");
        await expect(alert(page)).toHaveText(FINISH_STOPPED, { timeout: 30_000 });
        await expect.poll(() => alertIsNew(page), { timeout: 30_000 }).toBe(true);
        await notBusy(page);
        await frames(page, 3);
        exception.push(await active(page));
      }
      note({ p: "RL1a-A1", ref, v: versionOf(info), refusal: tally(refusal, id), exception: tally(exception, id) });
      expect(tally(refusal, id), "after a returned refusal").toEqual({ "restore-finish-<id>": 10 });
      expect(tally(exception, id), "after R-1's exception").toEqual({ "restore-finish-<id>": 10 });
      expect(errors).toEqual([]);
    });

    test(`A2 ${ref} (RL1a-AC2): ordinary timing, repeated: after a returned refusal pressed by Enter and by click, focus is on Finish restoring after every press`, async ({ page }, info) => {
      test.setTimeout(Math.max(300_000, REPEAT * 2 * 3_000));
      const { ids } = await staged(page, ref);
      const id = ids[0]!;
      const testId = `restore-finish-${id}`;
      const finish = page.getByTestId(testId);
      await changeCopied(page, id);
      await countSettles(page);
      await finish.focus();
      const out: Record<string, string[]> = { Enter: [], click: [] };
      for (const how of ["Enter", "click"] as const) for (let i = 0; i < REPEAT; i++) out[how]!.push(await pressFinish(page, finish, testId, how));
      const result = { Enter: tally(out.Enter!, id), click: tally(out.click!, id) };
      note({ p: "RL1a-A2", ref, v: versionOf(info), repeat: REPEAT, result });
      expect(result).toEqual({ Enter: { "restore-finish-<id>": REPEAT }, click: { "restore-finish-<id>": REPEAT } });
    });

    test(`A3 ${ref} (RL1a-AC3, AC4): a delayed restore lock: focus moved by Tab or by script while Finish restoring (refusal, exception) or Remove what was copied is pending stays there; with no move, or a key that moves nothing, focus goes to the target`, async ({ page }, info) => {
      test.setTimeout(420_000);
      const MOVES = ["script", "tab", "none", "key"] as const;
      const { ids } = await staged(page, ref, 1 + MOVES.length);
      const [finishId, ...removeIds] = ids as [string, ...string[]];
      await changeCopied(page, finishId);
      const errors = pageErrors(page);
      const seen: Record<string, string> = {};
      const fails: string[] = [];
      const moveDuring = async (how: (typeof MOVES)[number]) => {
        if (how === "script") await page.getByTestId("nav-library").focus();
        // Tab onward to the next control. After the removal's dialog has closed, the first Tab can leave the document (focus
        // on the body); a designer tabbing on reaches the page's first control.
        if (how === "tab") for (let i = 0; i < 3 && (i === 0 || (await active(page)) === "BODY"); i++) await page.keyboard.press("Tab");
        if (how === "key") await page.keyboard.press("Shift");
        return active(page);
      };

      for (const path of ["refusal", "exception"] as const) {
        for (const how of MOVES) {
          const testId = `restore-finish-${finishId}`;
          await lockFault(page, { delay: { ms: 1_200, prefix: RESTORE_LOCK, count: 1 } });
          if (path === "exception") await digestFault(page);
          await page.getByTestId(testId).focus();
          await page.keyboard.press("Enter");
          await expect(page.getByTestId(testId)).toBeDisabled();
          await page.waitForTimeout(200);
          const moved = await moveDuring(how);
          await expect(status(page)).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
          await expect(page.getByTestId(testId)).toBeEnabled();
          await page.waitForTimeout(400);
          const after = await active(page);
          await unfault(page);
          seen[`${path}:${how}`] = `moved=${moved.replace(finishId, "<id>")} after=${after.replace(finishId, "<id>")}`;
          const want = how === "script" || how === "tab" ? moved : testId;
          if (how === "script" || how === "tab") expect(moved, `${path}:${how} moved focus to another control`).not.toMatch(new RegExp(`^(${testId}|BODY)$`));
          if (after !== want) fails.push(`${path}:${how}: focus on ${after}, expected ${want}`);
          if (path === "exception") await expect(alert(page)).toHaveText(FINISH_STOPPED);
        }
      }

      for (const [i, how] of MOVES.entries()) {
        const id = removeIds[i]!;
        await lockFault(page, { delay: { ms: 1_200, prefix: RESTORE_LOCK, count: 1 } });
        await removeByKeyboard(page, id);
        await expect(page.getByTestId(`restore-finish-${finishId}`)).toBeDisabled();
        await page.waitForTimeout(200);
        const moved = await moveDuring(how);
        await expect(page.getByTestId(`restore-remove-${id}`)).toHaveCount(0, { timeout: 30_000 });
        await expect(page.getByTestId(`restore-finish-${finishId}`)).toBeEnabled();
        await page.waitForTimeout(400);
        const after = await active(page);
        await unfault(page);
        seen[`remove:${how}`] = `moved=${moved} after=${after}`;
        const want = how === "script" || how === "tab" ? moved : "import-project";
        if (how === "script" || how === "tab") expect(moved, `remove:${how} moved focus to another control`).not.toMatch(/^(import-project|BODY)$/);
        if (after !== want) fails.push(`remove:${how}: focus on ${after}, expected ${want}`);
      }
      note({ p: "RL1a-A3", ref, v: versionOf(info), seen });
      expect(fails).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});
