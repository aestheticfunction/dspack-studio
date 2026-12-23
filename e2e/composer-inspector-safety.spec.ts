/**
 * Inspector Interaction Safety (docs/repositioning/d1-publication/functional/INSPECTOR-SAFETY.md; A6-DECISIONS.md
 * section 27), in the page. Experimental build, at both A2UI versions (the configuration's two projects). Written before
 * the corrections, against main at a7094c0 (failing first).
 *
 * F-5: a second press where a state's Remove… was pressed does not confirm the removal.
 *   - S1  (F5-AC1) Remove… pressed at every place it can stand: the removing button is never in its columns.
 *   - S2  (F5-AC2) Pressed twice for real where the removing button's rows meet the pressed ones, with the mouse and by
 *         emulated touch: nothing is removed.
 *   - S3  (F5-AC3 to AC5) Controls: aimed at, the removing button removes at once by mouse, tap, Enter and Space;
 *         "Keep it", Escape and Remove… again cancel; no overflow; no axe finding.
 * IR-RL-5: a control reached by keyboard is not under the inspector's sticky tabs.
 *   - T1  (RL5-AC1) The independent review's walk: 70 Tabs and 90 Shift+Tabs, at its eight sizes.
 *   - T2  (RL5-AC2) One Tab forwards from the active tab onto the first field, from a scrolled panel.
 *   - T3  (RL5-AC3) Backwards with `withdraw-confirm` open in the Sample.
 *   - T4  (RL5-AC5) Control: a control partly under the tabs, pressed or tapped, receives the click; the panel stays.
 *   - T5  (RL5-AC6) Control: focus on the active tab moves nothing; a section reached from elsewhere stands where it did.
 *   - T6  (RL5-AC8, added once the correction was first built) A text area the room does not hold, dragged taller: the
 *         caret's line is shown, clear of the tabs and the bar, by Tab and Shift+Tab, from these positions. (From a few
 *         others, where the browser scrolls nothing, a caret already under the tabs stays there, as at main: IS-RL-5.)
 *
 * Agent-free and local; every value is synthetic. Chromium at emulated sizes only: real devices, other browsers and
 * screen readers stay A8's (IS-RL-3).
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { openSample, openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Evidence runs only: each case's observations as JSON lines. */
const note = (o: Record<string, unknown>) => {
  if (process.env.IS_OBS) appendFileSync(process.env.IS_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
const r2 = (n: number) => Math.round(n * 100) / 100;
const sizeOf = (s: string) => {
  const [width, height] = s.split("x").map(Number);
  return { width: width!, height: height! };
};
/** `n` of the page's own frames, then a short wait. */
const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
  await page.waitForTimeout(40);
};

/** A project whose kept screen is made a composition: a governed draft, its inspector shown with its data fields. */
async function converted(page: Page, name: string) {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx")] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(page.getByTestId("data-fields")).toBeVisible();
}

/* ================================================================== F-5: Remove… and its confirmation */

const REMOVE = '[data-testid="state-remove"]';
const CONFIRM = '[data-testid="state-remove-confirm"]';
/** The state the draft starts with, which its action and examples depend on, and one nothing depends on. */
type Which = "others depend on it" | "nothing depends on it";

const stateIds = (page: Page) => page.locator('[data-testid^="state-row-"]').evaluateAll((rows) => rows.map((r) => r.getAttribute("data-testid")!.slice("state-row-".length)));

const selectState = async (page: Page, which: Which) => {
  const id = which === "nothing depends on it" ? "second" : (await stateIds(page)).find((s) => s !== "second")!;
  await page.getByTestId(`state-row-${id}`).click();
  await expect(page.getByTestId("state-detail")).toHaveAttribute("data-state", id);
  return id;
};
/** A draft with a second state, "second", which nothing depends on; `which` of the two selected. */
async function withStates(page: Page, size: string, which: Which) {
  await page.setViewportSize(sizeOf(size));
  await converted(page, `F-5 ${size}`);
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill("second");
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId("state-row-second")).toBeVisible();
  return selectState(page, which);
}

type Box = { left: number; top: number; right: number; bottom: number };
/** A control's box, and whether its middle can be pressed. */
const boxOf = (page: Page, sel: string) =>
  page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, pressable: !!hit && (hit === e || e.contains(hit)) };
  }, sel);
/** Scroll what scrolls the inspector's content at this size, the panel or (a wide, short window) the page. Focus nowhere. */
const scrollTo = (page: Page, at: number) =>
  page.getByTestId("inspector").evaluate((p, at) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const s = (p.scrollHeight - p.clientHeight > 20 ? p : document.scrollingElement!) as HTMLElement;
    s.scrollTop = at;
    return { max: s.scrollHeight - s.clientHeight, page: s !== p };
  }, at);

/** Close the confirmation by its own "Keep it" (on a phone Escape also closes the inspector's sheet, as it does on main). */
async function dismiss(page: Page) {
  await page.evaluate((q) => (document.querySelector(q)?.parentElement?.querySelector("button:not(.cl-tool--danger)") as HTMLElement | null)?.click(), CONFIRM);
  await expect(page.locator(CONFIRM)).toHaveCount(0);
}

type Place = { at: number; pressed: Box; danger: Box };
/** Remove… pressed once at every place it can stand, `step` px apart; where the removing button then is. */
async function everyPlace(page: Page, step = 12): Promise<Place[]> {
  const out: Place[] = [];
  const { max } = await scrollTo(page, 0);
  for (let at = 0; at <= max; at += step) {
    await scrollTo(page, at);
    const o = (await boxOf(page, REMOVE))!;
    if (!o.pressable) continue;
    await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
    await expect(page.locator(CONFIRM)).toHaveCount(1);
    await frames(page, 2);
    out.push({ at, pressed: o, danger: (await boxOf(page, CONFIRM))! });
    await dismiss(page);
  }
  return out;
}
/** How far apart sideways; negative, the px of columns they share. */
const apart = (p: Place) => r2(Math.max(p.danger.left - p.pressed.right, p.pressed.left - p.danger.right));
const rowsMeet = (p: Place) => Math.min(p.danger.bottom, p.pressed.bottom) - Math.max(p.danger.top, p.pressed.top);

const SMALL = ["320x568", "360x640", "375x548", "640x360", "844x390", "1024x480"];

test.describe("F-5: a second press where a state's Remove… was pressed does not confirm the removal", () => {
  for (const size of [...SMALL, "390x844", "1440x900"])
    test(`S1 ${size} (F5-AC1): wherever Remove… is pressed, the removing button is never in its columns`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await withStates(page, size, "nothing depends on it");
      for (const which of ["nothing depends on it", "others depend on it"] as const) {
        await scrollTo(page, 0);
        await selectState(page, which);
        const places = await everyPlace(page);
        note({ p: "S1", size, v: versionOf(info), which, places: places.length, apart: [...new Set(places.map(apart))], rowsMeet: places.filter((p) => rowsMeet(p) > 1).length });
        expect(places.length, `${which}: Remove… is pressed at several places`).toBeGreaterThan(5);
        expect.soft(Math.min(...places.map(apart)), `${which}: the removing button is at least 8 px to the side of where Remove… was pressed`).toBeGreaterThanOrEqual(8 - 0.5);
      }
    });

  /** S2: at the place where the rows meet most, Remove… pressed twice at its left, middle and right. */
  async function pressedTwice(page: Page, size: string, how: "mouse" | "tap", v: string) {
    const id = await withStates(page, size, "others depend on it");
    const before = await stateIds(page);
    const met = (await everyPlace(page)).filter((p) => rowsMeet(p) > 4).sort((a, b) => rowsMeet(b) - rowsMeet(a));
    expect(met.length, "at some place the removing button comes to the rows Remove… was pressed in").toBeGreaterThan(0);
    const place = met[0]!;
    const top = Math.max(place.pressed.top, place.danger.top);
    const y = (top + Math.min(place.pressed.bottom, place.danger.bottom)) / 2;
    const seen: Array<Record<string, unknown>> = [];
    for (const [at, x] of [["left", place.pressed.left + 5], ["middle", (place.pressed.left + place.pressed.right) / 2], ["right", place.pressed.right - 5]] as const)
      for (const gap of [100, 1000]) {
        // A press that removes at the failing-first head leaves nothing to press next: the first removal ends the case.
        if (!(await stateIds(page)).includes(id)) break;
        await dismiss(page);
        await scrollTo(page, place.at);
        await frames(page, 2);
        const press = () => (how === "tap" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y, { delay: 80 }));
        await press();
        await page.waitForTimeout(gap);
        const between = await boxOf(page, CONFIRM);
        await press();
        await page.waitForTimeout(300);
        const after = await stateIds(page);
        seen.push({ at, gap, opened: !!between, removed: after.length < before.length, confirmation: (await page.locator(CONFIRM).count()) ? "open" : "closed" });
        expect(!!between, `${at}, ${gap} ms: the first press opens the confirmation`).toBe(true);
      }
    note({ p: "S2", size, v, how, places: met.length, meetBy: r2(rowsMeet(place)), apart: apart(place), seen });
    expect(await stateIds(page), `pressed twice (${how}): ${JSON.stringify(seen)}`).toEqual(before);
  }
  for (const size of SMALL)
    test(`S2 ${size} (F5-AC2): Remove… pressed twice with the mouse at the same place removes nothing`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await pressedTwice(page, size, "mouse", versionOf(info));
    });

  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of SMALL)
      test(`S2 ${size} touch (F5-AC2): Remove… tapped twice at the same place removes nothing`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await pressedTwice(page, size, "tap", versionOf(info));
      });

    test("S3 360x640 touch (F5-AC3, control): the removing button tapped as soon as it is shown removes", async ({ page }) => {
      test.setTimeout(120_000);
      const id = await withStates(page, "360x640", "nothing depends on it");
      await page.getByTestId("state-remove").tap();
      await page.locator(CONFIRM).tap();
      await expect(page.getByTestId(`state-row-${id}`)).toHaveCount(0);
    });
  });

  for (const size of ["320x568", "390x844", "1440x900"])
    test(`S3 ${size} (F5-AC3 to AC5, control): aimed at, the confirmation removes at once; "Keep it", Escape and Remove… again cancel`, async ({ page }) => {
      test.setTimeout(180_000);
      const id = await withStates(page, size, "others depend on it");
      const before = await stateIds(page);
      const keep = page.getByRole("button", { name: "Keep it", exact: true });
      const open = async () => {
        await page.getByTestId("state-remove").click();
        await expect(keep, "focus opens on the safe button").toBeFocused();
      };
      // Cancelled three ways.
      await open();
      await keep.click();
      await expect(page.locator(CONFIRM)).toHaveCount(0);
      await open();
      await page.keyboard.press("Escape");
      await expect(page.locator(CONFIRM)).toHaveCount(0);
      // On a phone the same key also closes the inspector's sheet, as it does on main: shown again, with the same state.
      await showInspector(page);
      await page.getByTestId(`state-row-${id}`).click();
      await open();
      await page.getByTestId("state-remove").click();
      await expect(page.locator(CONFIRM)).toHaveCount(0);
      expect(await stateIds(page), "cancelling changes nothing").toEqual(before);

      // What is shown: the consequences named, nothing wider than the window, targets as tall as before, no axe finding.
      await open();
      await expect(page.locator(CONFIRM)).toHaveText("Remove it and update 3 declarations");
      await expect(page.getByTestId("state-remove-effects").locator("li")).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal overflow").toBe(true);
      const target = size === "1440x900" ? 32 : 44;
      for (const b of [page.locator(CONFIRM), keep, page.getByTestId("state-remove")]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(target - 0.5);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="state-detail"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

      // By keyboard: Shift+Tab from "Keep it" reaches the removing button, and Enter removes.
      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(CONFIRM)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId(`state-row-${id}`)).toHaveCount(0);
      await expect(page.getByTestId("state-row-second")).toBeVisible();
    });

  for (const how of ["mouse", "Space"] as const)
    test(`S3 390x844 ${how} (F5-AC3, control): the removing button removes with no wait`, async ({ page }) => {
      test.setTimeout(120_000);
      const id = await withStates(page, "390x844", "nothing depends on it");
      await page.getByTestId("state-remove").click();
      if (how === "mouse") await page.locator(CONFIRM).click();
      else {
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Space");
      }
      await expect(page.getByTestId(`state-row-${id}`)).toHaveCount(0);
    });
});

/* ================================================================== IR-RL-5: the inspector's sticky tabs */

type Stop = { id: string; inPanel: boolean; exempt: boolean; top: number; bottom: number; ring: number; tabs: Box | null; bar: Box | null; foot: number; onTabs: number; onBar: number; scrollTop: number };
/** The focused control against the sticky tabs and the sticky bar: its box, its indicator, and nine points of it. */
const measure = (page: Page): Promise<Stop | null> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const p = document.querySelector<HTMLElement>('[data-testid="inspector"]');
    if (!el || !p) return null;
    const stuck = (q: string) => [...p.querySelectorAll<HTMLElement>(q)].find((e) => getComputedStyle(e).position === "sticky" && e.getClientRects().length > 0) ?? null;
    const tabs = stuck(".cl-tabs");
    const bar = stuck(".cl-bar");
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };
    const r = box(el);
    let onTabs = 0;
    let onBar = 0;
    for (const fy of [0.1, 0.5, 0.9])
      for (const fx of [0.1, 0.5, 0.9]) {
        const hit = document.elementFromPoint(r.left + (r.right - r.left) * fx, r.top + (r.bottom - r.top) * fy);
        if (hit && tabs?.contains(hit) && !tabs.contains(el)) onTabs += 1;
        if (hit && bar?.contains(hit) && !bar.contains(el)) onBar += 1;
      }
    const cs = getComputedStyle(el);
    return {
      id: el.getAttribute("data-testid") ?? `${el.tagName}:${(el.textContent ?? "").trim().slice(0, 24)}`,
      inPanel: p.contains(el) && el !== p,
      exempt: !!tabs?.contains(el) || !!bar?.contains(el),
      top: r.top,
      bottom: r.bottom,
      ring: cs.outlineStyle !== "none" ? Math.max(0, parseFloat(cs.outlineOffset) || 0) + (parseFloat(cs.outlineWidth) || 0) : 0,
      tabs: tabs ? box(tabs) : null,
      bar: bar ? box(bar) : null,
      foot: p.getBoundingClientRect().top + p.clientTop + p.clientHeight,
      onTabs,
      onBar,
      scrollTop: p.scrollTop,
    };
  });

/**
 * RL5-AC1: the control is not under the tabs, wholly or in part, nor under the bar; and its focus indicator is clear of
 * the tabs wherever the room between them and the bar holds the control with 8 px on each side.
 */
function faults(s: Stop): string[] {
  if (s.exempt || !s.tabs) return [];
  const out: string[] = [];
  const at = `${s.id} [${r2(s.top)}..${r2(s.bottom)}]`;
  if (s.onTabs || (s.top < s.tabs.bottom - 0.5 && s.bottom > s.tabs.top + 0.5)) out.push(`${at}: under the tabs, which end at ${r2(s.tabs.bottom)}${s.bottom <= s.tabs.bottom + 0.5 ? " (wholly)" : ""}`);
  if (s.bar && (s.onBar || (s.bottom > s.bar.top + 0.5 && s.top < s.bar.bottom - 0.5))) out.push(`${at}: under the bar from ${r2(s.bar.top)}`);
  const roomFoot = s.bar && s.bar.top > s.tabs.bottom ? s.bar.top : s.foot;
  const holds = s.bottom - s.top + 16 <= roomFoot - s.tabs.bottom;
  // Where the tabs do not yet stick (the panel near its top) what precedes a control decides where it stands.
  if (!out.length && holds && s.scrollTop > 0 && s.top >= s.tabs.bottom - 0.5 && s.top - s.ring < s.tabs.bottom - 0.5) out.push(`${at}: its focus indicator, ${s.ring} px, is under the tabs, which end at ${r2(s.tabs.bottom)}`);
  return out;
}
/** Tab (or Shift+Tab) up to `max` times or until focus leaves the inspector; each stop measured. */
async function walk(page: Page, key: "Tab" | "Shift+Tab", max: number) {
  const stops: Stop[] = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    await frames(page, 2);
    const s = await measure(page);
    if (!s?.inPanel) break;
    stops.push(s);
  }
  return stops;
}
const brief = (stops: Stop[]) => ({ stops: stops.length, under: stops.flatMap(faults) });

test.describe("IR-RL-5: a control reached by keyboard is not under the inspector's sticky tabs", () => {
  for (const size of ["320x568", "360x800", "390x844", "768x1024", "800x360", "844x390", "1024x768", "1440x900"])
    test(`T1 ${size} (RL5-AC1): 70 controls by Tab, then 90 by Shift+Tab: none is under the tabs or the bar`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await page.setViewportSize(sizeOf(size));
      await converted(page, `IR-RL-5 ${size}`);
      await page.getByTestId("add-data-field").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("new-field-name")).toBeFocused();
      await page.keyboard.type("Subtitle");
      const forward = await walk(page, "Tab", 70);
      const backward = await walk(page, "Shift+Tab", 90);
      note({ p: "T1", size, v: versionOf(info), forward: brief(forward), backward: brief(backward) });
      expect(backward.length, "the walk crosses the inspector").toBeGreaterThan(15);
      expect(backward.some((s) => s.tabs && s.scrollTop > 0), "the panel is scrolled during the walk").toBe(true);
      expect([...forward, ...backward].flatMap(faults)).toEqual([]);
    });

  for (const size of ["360x800", "390x844", "844x390", "1440x900"])
    test(`T2 ${size} (RL5-AC2): from a scrolled panel, one Tab from the active tab: the first field is clear of the tabs`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await page.setViewportSize(sizeOf(size));
      await converted(page, `IR-RL-5 first ${size}`);
      const panel = page.getByTestId("inspector");
      const under: string[] = [];
      let across = 0;
      // From the first field 12 px clear below the tabs until it has passed under them, 8 px apart.
      const from = await panel.evaluate((p) => {
        p.scrollTop = 400;
        return Math.round(p.scrollTop + p.querySelector('[data-testid="edit-name"]')!.getBoundingClientRect().top - p.querySelector(".cl-tabs")!.getBoundingClientRect().bottom - 12);
      });
      for (let at = from; at <= from + 104; at += 8) {
        await panel.evaluate((p, t) => void (p.scrollTop = t), at);
        await page.getByTestId("tab-design").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
        await frames(page, 2);
        // Before the Tab: is the first field (the next stop after the tabs) under them from this position?
        const first = await panel.evaluate((p) => {
          const tabs = p.querySelector(".cl-tabs")!.getBoundingClientRect();
          const f = p.querySelector('[data-testid="edit-name"]')!.getBoundingClientRect();
          return f.top < tabs.bottom - 0.5 && f.bottom > tabs.top + 0.5;
        });
        if (first) across += 1;
        await page.keyboard.press("Tab");
        await frames(page, 2);
        const s = (await measure(page))!;
        expect(s.id).toBe("edit-name");
        under.push(...faults(s).map((f) => `from ${at} px: ${f}`));
      }
      note({ p: "T2", size, v: versionOf(info), across, under });
      expect(across, "from some positions the first field is under the tabs before the Tab").toBeGreaterThan(0);
      expect(under).toEqual([]);
    });

  for (const size of ["1440x900", "1024x768", "390x844", "360x800"])
    test(`T3 ${size} (RL5-AC3): with withdraw-confirm open in the Sample, no control reached by Shift+Tab is under the tabs`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await page.setViewportSize(sizeOf(size));
      await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
      await page.goto("/");
      await openSample(page);
      await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
      await showInspector(page);
      await page.getByTestId("tab-publish").click();
      await page.getByTestId("withdraw").click();
      await expect(page.getByRole("button", { name: "Keep it approved" })).toBeFocused();
      const backward = await walk(page, "Shift+Tab", 80);
      note({ p: "T3", size, v: versionOf(info), backward: brief(backward) });
      // On a desktop the walk leaves the inspector after two stops; on a phone the sheet keeps it.
      expect(backward.length).toBeGreaterThan(1);
      expect(backward.flatMap(faults)).toEqual([]);
    });

  /** T4: a control with 14 px of it showing below the tabs, pressed 5 px below them (tapped 10 px: nearer, Chromium gives the tap to the tab). */
  async function pressedUnderTabs(page: Page, size: string, how: "mouse" | "tap", v: string) {
    await page.setViewportSize(sizeOf(size));
    await converted(page, `IR-RL-5 pointer ${size}`);
    await page.getByTestId("add-data-field").click();
    await expect(page.getByTestId("new-field-name")).toBeVisible();
    const panel = page.getByTestId("inspector");
    const seen: Array<Record<string, unknown>> = [];
    for (const id of ["new-field-required", "new-field-name", "new-field-cancel"]) {
      const g = await panel.evaluate((p, [id, below]) => {
        (document.activeElement as HTMLElement | null)?.blur();
        const el = p.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
        const tabs = p.querySelector(".cl-tabs")!;
        for (let i = 0; i < 4; i++) p.scrollTop += el.getBoundingClientRect().bottom - 14 - tabs.getBoundingClientRect().bottom;
        const r = el.getBoundingClientRect();
        const y = tabs.getBoundingClientRect().bottom + below;
        const x = r.left + Math.min(r.width / 2, 40);
        const hit = document.elementFromPoint(x, y);
        return { x, y, on: hit === el || el.contains(hit), partly: r.top < tabs.getBoundingClientRect().bottom - 0.5, checked: (el as HTMLInputElement).checked };
      }, [id, how === "tap" ? 10 : 5] as const);
      expect(g.on && g.partly, `${id} is partly under the tabs, and the press lands on it`).toBe(true);
      await frames(page, 2);
      const was = await panel.evaluate((p) => p.scrollTop);
      if (how === "tap") await page.touchscreen.tap(g.x, g.y);
      else {
        await page.mouse.move(g.x, g.y);
        await page.mouse.down();
        await frames(page, 3);
        await page.mouse.up();
      }
      await frames(page, 4);
      const moved = r2((await panel.evaluate((p) => p.scrollTop)) - was);
      const acted = id === "new-field-cancel" ? (await page.getByTestId("new-field-name").count()) === 0 : id === "new-field-required" ? (await page.getByTestId(id).isChecked()) !== g.checked : await page.getByTestId(id).evaluate((e) => document.activeElement === e);
      seen.push({ id, acted, moved });
      expect.soft(acted, `${id}: the press acts`).toBe(true);
      // Cancel takes its form away and focus goes to "Add a data field…": the panel's height changes with it.
      if (id !== "new-field-cancel") expect.soft(moved, `${id}: the panel is not moved for it`).toBe(0);
    }
    note({ p: "T4", size, v, how, seen });
  }
  for (const size of ["390x844", "844x390", "1440x900"])
    test(`T4 ${size} (RL5-AC5, control): a control partly under the tabs, pressed with the mouse, receives the click; the panel is not moved for it`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await pressedUnderTabs(page, size, "mouse", versionOf(info));
    });
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["390x844", "844x390"])
      test(`T4 ${size} touch (RL5-AC5, control): the same, tapped`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await pressedUnderTabs(page, size, "tap", versionOf(info));
      });
  });

  for (const size of ["390x844", "844x390", "1440x900"])
    test(`T5 ${size} (RL5-AC6, control): Shift+Tab onto the active tab moves the panel by nothing; the States section reached from elsewhere stands just below the tabs`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await page.setViewportSize(sizeOf(size));
      await converted(page, `IR-RL-5 tabs ${size}`);
      const panel = page.getByTestId("inspector");
      const moved: number[] = [];
      for (const at of [300, 700]) {
        await page.getByTestId("edit-name").evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
        await frames(page, 2);
        await panel.evaluate((p, t) => void (p.scrollTop = t), at);
        const was = await panel.evaluate((p) => p.scrollTop);
        await page.keyboard.press("Shift+Tab");
        await expect(page.getByTestId("tab-design")).toBeFocused();
        await frames(page, 2);
        moved.push(r2((await panel.evaluate((p) => p.scrollTop)) - was));
      }
      const section = await panel.evaluate((p) => {
        p.querySelector("#cl-states-section")!.scrollIntoView({ block: "start" });
        return p.querySelector("#cl-states-section")!.getBoundingClientRect().top - p.querySelector(".cl-tabs")!.getBoundingClientRect().bottom;
      });
      note({ p: "T5", size, v: versionOf(info), moved, section: r2(section) });
      expect(moved).toEqual([0, 0]);
      expect(section).toBeGreaterThanOrEqual(6);
      expect(section).toBeLessThanOrEqual(10);
    });

  for (const [size, tall] of [["844x390", 300], ["800x360", 250], ["390x844", 580]] as const)
    test(`T6 ${size} (RL5-AC8): a text area ${tall} px tall, reached by Tab and by Shift+Tab: the caret's line is clear of the tabs and the bar`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await page.setViewportSize(sizeOf(size));
      await converted(page, `IR-RL-5 tall ${size}`);
      const panel = page.getByTestId("inspector");
      const area = page.getByTestId("state-description-input");
      // As its handle drags it; filled with short lines to its foot, so that each caret position is a known line.
      const lines = await area.evaluate((e, tall) => {
        (e as HTMLElement).style.height = `${tall}px`;
        const cs = getComputedStyle(e);
        return Math.floor((tall - parseFloat(cs.paddingTop) * 2 - 2) / parseFloat(cs.lineHeight));
      }, tall);
      await area.fill(Array.from({ length: lines }, () => "x").join("\n"));
      const hidden: string[] = [];
      let taller = 0;
      let cases = 0;
      for (const [key, from] of [["Tab", "state-title-apply"], ["Shift+Tab", "state-description-apply"]] as const)
        for (const line of [0, Math.floor(lines / 2), lines - 1])
          for (const off of [-330, -240, -150, -60, 0, 60, 150, 300]) {
            // Focus on the control before (or after) it, which stands `off` px from the panel's middle.
            await panel.evaluate((p, [line, from, off]) => {
              (document.activeElement as HTMLElement | null)?.blur();
              p.querySelector<HTMLTextAreaElement>('[data-testid="state-description-input"]')!.setSelectionRange(line * 2, line * 2);
              const f = p.querySelector<HTMLButtonElement>(`[data-testid="${from}"]`)!;
              f.disabled = false;
              f.focus({ preventScroll: true });
              p.scrollTop += f.getBoundingClientRect().top - (p.getBoundingClientRect().top + p.clientHeight / 2) + off;
            }, [line, from, off] as const);
            await frames(page, 2);
            await page.keyboard.press(key);
            await expect(area).toBeFocused();
            await frames(page, 3);
            const m = (await measure(page))!;
            const caret = await area.evaluate((e, line) => {
              const cs = getComputedStyle(e);
              const height = parseFloat(cs.lineHeight);
              const top = e.getBoundingClientRect().top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + line * height - e.scrollTop;
              return { top, bottom: top + height };
            }, line);
            const foot = m.bar ? m.bar.top : m.foot;
            cases += 1;
            if (m.bottom - m.top > foot - m.tabs!.bottom) taller += 1;
            const at = `${key}, line ${line + 1} of ${lines}, from ${off} px: the caret's line [${r2(caret.top)}..${r2(caret.bottom)}]`;
            if (caret.top < m.tabs!.bottom - 1) hidden.push(`${at} is under the tabs, which end at ${r2(m.tabs!.bottom)}`);
            if (caret.bottom > foot + 1) hidden.push(`${at} is under ${m.bar ? "the bar from" : "the panel's foot at"} ${r2(foot)}`);
          }
      note({ p: "T6", size, tall, v: versionOf(info), cases, taller, hidden });
      expect(taller, "the text area is taller than the room").toBe(cases);
      expect(hidden).toEqual([]);
    });
});

/* ================================================================== IS-RL-1: Withdraw approval… and its confirmation */

/**
 * The extension the owner authorized at 5d15c3f (A6-DECISIONS.md section 28; INSPECTOR-SAFETY.md sections 17 onward), in
 * the page and at both A2UI versions, written before its correction. F-5's rule, for Withdraw approval…:
 *   - W1  (IW-AC1) Pressed at every place it can stand, in the Sample and in a project: the withdrawing button is never in
 *         its columns.
 *   - W2  (IW-AC2) Pressed twice for real where the rows meet, with the mouse and by emulated touch: nothing is withdrawn.
 *   - W3  (IW-AC3 to AC5) Controls: aimed at, the button withdraws at once by mouse, tap, Enter and Space, and records what
 *         it did; "Keep it approved" cancels; the consequences, targets, overflow and axe.
 *   - W4 held Restore approval… where it stood, which that authorization did not name. IS-RL-7's does: X1 and X2 replace it.
 */
const WITHDRAW = '[data-testid="withdraw"]';
const WITHDRAWING = '[data-testid="withdraw-confirm-button"]';

/** The Sample's inspector at `size`, at its Publish tab: a version approved in the sample. */
async function sampleApproval(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await showInspector(page);
  await page.getByTestId("tab-publish").click();
  await expect(page.locator(WITHDRAW)).toBeVisible();
}
/** A finalized composition whose checks pass, as composer-a6-1.spec.ts seeds it. */
const FINAL = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
/** A project's composition, approved here by a person on this device; its inspector at Checks, where its approval is. */
async function projectApproval(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await start(page);
  const id = await newProject(page, `IS-RL-1 ${size}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await showInspector(page);
  await page.getByTestId("tab-checks").click();
  await page.getByTestId("approve-protocol").click();
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  await expect(page.locator(WITHDRAW)).toBeVisible();
}

/** The confirmation closed by its own "Keep it approved" (its last button). */
async function keepApproved(page: Page) {
  await page.evaluate(() => (document.querySelector('[data-testid="withdraw-confirm"] button:last-child') as HTMLElement | null)?.click());
  await expect(page.getByTestId("withdraw-confirm")).toHaveCount(0);
}
/** Withdraw approval… pressed once at every place it can stand, `step` px apart; where the withdrawing button then is. */
async function everyWithdrawal(page: Page, step = 12): Promise<Place[]> {
  const out: Place[] = [];
  const { max } = await scrollTo(page, 0);
  for (let at = 0; at <= max; at += step) {
    await scrollTo(page, at);
    const o = (await boxOf(page, WITHDRAW))!;
    if (!o.pressable) continue;
    await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
    await expect(page.locator(WITHDRAWING)).toHaveCount(1);
    await frames(page, 2);
    out.push({ at, pressed: o, danger: (await boxOf(page, WITHDRAWING))! });
    await keepApproved(page);
  }
  return out;
}
/** How the version on screen stands: "sample", or "device" at A2UI 1.0, whose fixture approves it here first. */
const standingOf = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");
type Withdrawals = Array<Record<string, unknown>>;
/** The withdrawals the approval authority of this device records (IndexedDB; null where it has written nothing yet). */
const withdrawals = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open("composer.experimental.workspace", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("authority");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("authority").objectStore("authority").get("authorization");
          get.onsuccess = () => resolve((get.result as { withdrawn?: unknown } | undefined)?.withdrawn ?? []);
          get.onerror = () => reject(get.error);
        };
      }),
  ) as Promise<Withdrawals>;
const RECORDED = { composition: "hotel-results", version: 4, compositionSha256: expect.stringMatching(/^[0-9a-f]{64}$/), origin: "packaged", generation: 1, withdrawnAt: expect.any(String) };

test.describe("IS-RL-1: a second press where Withdraw approval… was pressed does not withdraw", () => {
  const everywhere = async (page: Page, size: string, where: string, v: string) => {
    const places = await everyWithdrawal(page);
    note({ p: "W1", size, v, where, places: places.length, apart: [...new Set(places.map(apart))], rowsMeet: places.filter((p) => rowsMeet(p) > 1).length });
    expect(places.length, "Withdraw approval… is pressed at several places").toBeGreaterThan(5);
    expect(Math.min(...places.map(apart)), "the withdrawing button is at least 8 px to the side of where Withdraw approval… was pressed").toBeGreaterThanOrEqual(8 - 0.5);
  };
  for (const size of [...SMALL, "390x844", "1440x900"])
    test(`W1 ${size} (IW-AC1): in the Sample, wherever Withdraw approval… is pressed, the withdrawing button is never in its columns`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await sampleApproval(page, size);
      await everywhere(page, size, "Sample", versionOf(info));
    });
  for (const size of ["320x568", "844x390", "1440x900"])
    test(`W1 ${size} project (IW-AC1): the same in a project, whose approval is at Checks`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await projectApproval(page, size);
      await everywhere(page, size, "project", versionOf(info));
    });

  /**
   * W2: at the place where the rows meet most, Withdraw approval… pressed twice at its left, middle and right. In the
   * Sample at 320x568 the corrected confirmation is taller, and at A2UI 0.9.1 its button no longer comes to those rows: there
   * the nearest place is pressed, and a project at that size, where the rows still meet, is pressed as well.
   */
  async function withdrawTwice(page: Page, size: string, where: "Sample" | "project", how: "mouse" | "tap", v: string) {
    await (where === "project" ? projectApproval : sampleApproval)(page, size);
    const before = await withdrawals(page);
    const stood = await standingOf(page);
    const places = (await everyWithdrawal(page)).sort((a, b) => rowsMeet(b) - rowsMeet(a));
    const met = places.filter((p) => rowsMeet(p) > 2);
    if (where === "project" || size !== "320x568") expect(met.length, "at some place the withdrawing button comes to the rows Withdraw approval… was pressed in").toBeGreaterThan(0);
    const place = places[0]!;
    const y = met.length ? (Math.max(place.pressed.top, place.danger.top) + Math.min(place.pressed.bottom, place.danger.bottom)) / 2 : (place.pressed.top + place.pressed.bottom) / 2;
    const seen: Array<Record<string, unknown>> = [];
    for (const [at, x] of [["left", place.pressed.left + 5], ["middle", (place.pressed.left + place.pressed.right) / 2], ["right", place.pressed.right - 5]] as const)
      for (const gap of [100, 1000]) {
        // A withdrawal at the failing-first head leaves nothing to press next: the first ends the case.
        if (await page.getByTestId("approval-withdrawn").count()) break;
        await keepApproved(page);
        await scrollTo(page, place.at);
        await frames(page, 2);
        const press = () => (how === "tap" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y, { delay: 80 }));
        await press();
        await page.waitForTimeout(gap);
        const opened = (await page.getByTestId("withdraw-confirm").count()) === 1;
        await press();
        await page.waitForTimeout(500);
        seen.push({ at, gap, opened, withdrawn: (await page.getByTestId("approval-withdrawn").count()) === 1, confirmation: (await page.getByTestId("withdraw-confirm").count()) ? "open" : "closed" });
        expect(opened, `${at}, ${gap} ms: the first press opens the confirmation`).toBe(true);
      }
    note({ p: "W2", size, v, where, how, places: met.length, meetBy: r2(rowsMeet(place)), apart: apart(place), seen });
    expect(seen.filter((s) => s.withdrawn), `pressed twice (${how}): ${JSON.stringify(seen)}`).toEqual([]);
    expect(await withdrawals(page), "nothing is recorded").toEqual(before);
    expect(["sample", "device"]).toContain(stood);
    expect(await standingOf(page), "it stands as it did").toBe(stood);
  }
  const MET = [["320x568", "Sample"], ["320x568", "project"], ["375x548", "Sample"], ["640x360", "Sample"], ["844x390", "Sample"], ["1024x480", "Sample"]] as const;
  for (const [size, where] of MET)
    test(`W2 ${size} ${where} (IW-AC2): Withdraw approval… pressed twice with the mouse at the same place withdraws nothing`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await withdrawTwice(page, size, where, "mouse", versionOf(info));
    });
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const [size, where] of MET)
      test(`W2 ${size} ${where} touch (IW-AC2): Withdraw approval… tapped twice at the same place withdraws nothing`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await withdrawTwice(page, size, where, "tap", versionOf(info));
      });

    test("W3 844x390 touch (IW-AC3, control): the withdrawing button tapped as soon as it is shown withdraws", async ({ page }) => {
      await sampleApproval(page, "844x390");
      await page.locator(WITHDRAW).tap();
      await page.locator(WITHDRAWING).tap();
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      expect(await withdrawals(page)).toEqual([RECORDED]);
    });
  });

  for (const [size, key] of [["320x568", "Enter"], ["390x844", "Space"], ["1440x900", "Enter"]] as const)
    test(`W3 ${size} (IW-AC3 to AC5, control): "Keep it approved" cancels; Shift+Tab and ${key} withdraw at once; what is said, targets, overflow and axe`, async ({ page }) => {
      test.setTimeout(120_000);
      await sampleApproval(page, size);
      const before = await withdrawals(page);
      const stood = await standingOf(page);
      const keep = page.getByRole("button", { name: "Keep it approved", exact: true });
      await page.locator(WITHDRAW).click();
      await expect(keep, "focus opens on the safe button").toBeFocused();
      await keep.click();
      await expect(page.getByTestId("withdraw-confirm")).toHaveCount(0);
      expect(await withdrawals(page), "cancelling records nothing").toEqual(before);
      expect(await standingOf(page), "it stands as it did").toBe(stood);

      // Opened by keyboard; the consequences as before.
      await page.locator(WITHDRAW).focus();
      await page.keyboard.press("Enter");
      await expect(keep).toBeFocused();
      await expect(page.locator(WITHDRAWING)).toHaveText("Withdraw approval of v4");
      await expect(page.getByTestId("withdraw-confirm").locator("li")).toHaveText([/^v4 stays exactly as it is/, /^Nothing may use it until its approval is restored/, /^No other version is used/, /^It was approved in the sample/, /^Restoring it later needs your decision/]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal overflow").toBe(true);
      const target = size === "1440x900" ? 32 : 44;
      for (const b of [page.locator(WITHDRAWING), keep]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(target - 0.5);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="withdraw-confirm"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(WITHDRAWING)).toBeFocused();
      await page.keyboard.press(key);
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      expect(await withdrawals(page)).toEqual([RECORDED]);
    });

  test("W3 390x844 mouse (IW-AC3, control): the withdrawing button withdraws with no wait", async ({ page }) => {
    await sampleApproval(page, "390x844");
    await page.locator(WITHDRAW).click();
    await page.locator(WITHDRAWING).click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    expect(await withdrawals(page)).toEqual([RECORDED]);
  });
});

/* ================================================================== IS-RL-7, IS-RL-8, IS-RL-6: the last three confirmations */

/**
 * The final extension, authorized at 6a3ac10 (A6-DECISIONS.md section 29; INSPECTOR-SAFETY.md sections 29 onward), in the
 * page and at both A2UI versions, written before its corrections.
 *   - X1, X2  (IX-AC1; IS-RL-7) Restore approval… in the inspector: the restoring button is never in its columns; pressed
 *             twice for real, mouse and touch, nothing is restored.
 *   - P1, P2  (IX-AC2; IS-RL-8) The Playground's withdrawal: the same.
 *   - M1, M2  (IX-AC3; IS-RL-6) The version menu's withdrawal and restoration: the acting button is clear of the pressed
 *             item, sideways or vertically; pressed twice all over the item, nothing is withdrawn or restored.
 *   - C1      (IX-AC4) Restore approval… on the canvas: both of these.
 *   - X3, P3, M3  (IX-AC5 to AC7) Controls: aimed at, each acts at once, by mouse, tap, Enter and Space; the safe button
 *             cancels; opened by keyboard, the buttons stand as they always did; targets, overflow and axe.
 */
const RESTORE = '[data-testid="restore"]';
const RESTORING = '[data-testid="restore-confirm-button"]';
const CANVAS_RESTORE = '[data-testid="refusal-restore"]';
const PG_WITHDRAW = '[data-testid="pg-withdraw"]';
const PG_WITHDRAWING = '[data-testid="pg-withdraw-confirm-button"]';

type Opening = {
  opener: string;
  acting: string;
  confirm: string;
  /** The safe button, which closes the confirmation. */
  safe: "first" | "last";
  /** Puts the opener where it is to be pressed. */
  put: (at: number) => Promise<unknown>;
};
/** How far apart in either direction; negative where they share a place. */
const clear = (p: Place) => r2(Math.max(apart(p), -rowsMeet(p)));
const cancelled = async (page: Page, o: Opening) => {
  await page.evaluate(([c, which]) => (document.querySelector(`${c} button:${which}-child`) as HTMLElement | null)?.click(), [o.confirm, o.safe] as const);
  await expect(page.locator(o.confirm)).toHaveCount(0);
};
/** The opener pressed once with the mouse at each of `ats`; where the acting button is once it has settled. */
async function openedAt(page: Page, o: Opening, ats: number[]): Promise<Place[]> {
  const out: Place[] = [];
  for (const at of ats) {
    await o.put(at);
    const pressed = await boxOf(page, o.opener);
    if (!pressed?.pressable) continue;
    await page.mouse.click((pressed.left + pressed.right) / 2, (pressed.top + pressed.bottom) / 2);
    await expect(page.locator(o.acting)).toHaveCount(1);
    await frames(page, 8);
    out.push({ at, pressed, danger: (await boxOf(page, o.acting))! });
    await cancelled(page, o);
  }
  return out;
}
/** Every scroll position of what scrolls `sel`, 12 px apart (the page, or the nearest scrolling box). */
const scrolled = (page: Page, sel: string, at: number) =>
  page.evaluate(([q, y]) => {
    (document.activeElement as HTMLElement | null)?.blur();
    let e = document.querySelector<HTMLElement>(q as string);
    while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement;
    const s = e ?? (document.scrollingElement as HTMLElement);
    s.scrollTop = y as number;
    return s.scrollHeight - s.clientHeight;
  }, [sel, at] as const);
const steps = (max: number, step = 12) => Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);

/**
 * The opener pressed twice at the same place, all over it: five places across its middle, 100 ms and 1,000 ms apart, and
 * three across its top and its foot, 100 ms apart. `acted` says whether the second press did what the confirmation asks about; one that did ends it.
 */
async function pressedTwice(page: Page, o: Opening, at: number, how: "mouse" | "tap", acted: () => Promise<boolean>) {
  const seen: Array<Record<string, unknown>> = [];
  const across = [0, 0.25, 0.5, 0.75, 1];
  const points = [
    ...[100, 1000].flatMap((gap) => across.map((x) => ({ x, y: 0.5, gap }))),
    ...[0, 1].flatMap((y) => [0, 0.5, 1].map((x) => ({ x, y, gap: 100 }))),
  ];
  for (const { x, y, gap } of points) {
    await o.put(at);
    await frames(page, 2);
    const b = (await boxOf(page, o.opener))!;
    const px = b.left + 5 + x * (b.right - b.left - 10);
    const py = b.top + 4 + y * (b.bottom - b.top - 8);
    const press = () => (how === "tap" ? page.touchscreen.tap(px, py) : page.mouse.click(px, py, { delay: 60 }));
    await press();
    await page.waitForTimeout(gap);
    expect(await page.locator(o.confirm).count(), `the first press at ${x},${y} opens the confirmation`).toBe(1);
    await press();
    await page.waitForTimeout(350);
    const did = await acted();
    if (did) {
      seen.push({ x, y, gap });
      break;
    }
    if (await page.locator(o.confirm).count()) await cancelled(page, o);
  }
  return seen;
}

/* ---------- a repeated tap at the control's edge (F-6; IS-TR-1; INSPECTOR-SAFETY.md sections 41 onward) */

/**
 * How far, in px, the browser may move a tap that lands on nothing pressable, to a control near it: 16 in each direction at
 * most in Chromium, however wide the contact. So a tap up to 16 px outside a control can press it, and the same tap again
 * can press whatever then stands up to 16 px the other way: clear by more than twice this, no repeated tap reaches both.
 */
const REACH = 16;
/** One tap whose contact is `radius` px in radius: 1 is Playwright's own, 16 about a finger's. */
async function tapped(page: Page, x: number, y: number, radius: number) {
  if (radius === 1) return page.touchscreen.tap(x, y);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
  await page.waitForTimeout(60);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
/** The opener pressed once at each of `ats`, as openedAt; whether both of the confirmation's buttons then rest wholly in view, and how far below the tabs its question begins. */
async function restingAt(page: Page, o: Opening, ats: number[]): Promise<Array<Place & { inView: boolean; head: number }>> {
  const out: Array<Place & { inView: boolean; head: number }> = [];
  for (const at of ats) {
    await o.put(at);
    const pressed = await boxOf(page, o.opener);
    if (!pressed?.pressable) continue;
    await page.mouse.click((pressed.left + pressed.right) / 2, (pressed.top + pressed.bottom) / 2);
    await expect(page.locator(o.acting)).toHaveCount(1);
    await frames(page, 8);
    const danger = (await boxOf(page, o.acting))!;
    const inView = await page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(`${q} button`)].every((e) => {
      const b = e.getBoundingClientRect();
      return [b.left + 4, b.right - 4].every((x) => [b.top + 4, b.bottom - 4].every((y) => e.contains(document.elementFromPoint(x, y))));
    }), o.confirm);
    const head = r2(await page.evaluate((q) => document.querySelector(q)!.getBoundingClientRect().top - (document.querySelector('[data-testid="inspector"] .cl-tabs')?.getBoundingClientRect().bottom ?? 0), o.confirm));
    out.push({ at, pressed, danger, inView, head });
    await cancelled(page, o);
  }
  return out;
}
/** Of `ats`, the place at which the acting button comes to rest nearest the opener. */
async function nearest(page: Page, o: Opening, ats: number[]): Promise<Place> {
  const places = await openedAt(page, o, ats);
  expect(places.length, "it is pressed somewhere").toBeGreaterThan(0);
  return places.sort((a, b) => clear(a) - clear(b))[0]!;
}
/**
 * The opener tapped twice at one place, 500 ms apart, at each of `insets` px inside its edge that faces the acting button
 * (negative: outside it): opposite the button's middle, or as near that as the edge's rounded corners allow, and up to 3 px
 * at both its corners as well. With each contact. Says which first taps opened nothing (at a corner the browser may give one to the control next to it), and
 * at which the second did what the confirmation asks about.
 */
async function edgeTapped(page: Page, o: Opening, place: Place, insets: number[], acted: () => Promise<boolean>) {
  const { pressed: p, danger: d } = place;
  const sideways = apart(place) >= -rowsMeet(place);
  const seen: Array<Record<string, unknown>> = [];
  const closed: Array<Record<string, unknown>> = [];
  let opened = 0;
  for (const radius of [1, REACH])
    for (const inset of insets)
      for (const along of Math.abs(inset) <= 3 ? ["middle", "start", "end"] : ["middle"]) {
        await o.put(place.at);
        await frames(page, 2);
        const b = (await boxOf(page, o.opener))!;
        const on = (lo: number, hi: number, of: number) => (along === "start" ? lo + 1 : along === "end" ? hi - 1 : Math.min(Math.max(of, lo + 8), hi - 8));
        const x = sideways ? (d.left > p.right ? b.right - inset : b.left + inset) : on(b.left, b.right, (d.left + d.right) / 2);
        const y = sideways ? on(b.top, b.bottom, (d.top + d.bottom) / 2) : d.top > p.bottom ? b.bottom - inset : b.top + inset;
        await tapped(page, x, y, radius);
        await page.waitForTimeout(500);
        if (!(await page.locator(o.confirm).count())) {
          closed.push({ radius, inset, along });
          continue;
        }
        opened++;
        await tapped(page, x, y, radius);
        await page.waitForTimeout(350);
        if (await acted()) return { opened, closed, seen: [...seen, { radius, inset, along, sideways }] };
        if (await page.locator(o.confirm).count()) await cancelled(page, o);
      }
  return { opened, closed, seen };
}
/** Every first tap inside the edge, opposite the acting button, opens the confirmation; without that nothing was tested. */
const opens = (t: Awaited<ReturnType<typeof edgeTapped>>) => {
  expect(t.closed.filter((c) => (c.inset as number) > 0 && c.along === "middle"), "the first taps inside the edge open the confirmation").toEqual([]);
  expect(t.opened).toBeGreaterThan(2);
};

const onSheet = async (page: Page) => (await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow";
/** On a phone, the inspector's sheet closed, so that the canvas and the toolbar can be pressed. */
async function closeSheet(page: Page) {
  if ((await onSheet(page)) && (await page.getByTestId("inspector").isVisible())) {
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByTestId("inspector")).toBeHidden();
    // Closing gives focus back to the panel's own button a moment later: a key pressed before that would go to it.
    await expect(page.getByTestId("toggle-inspector")).toBeFocused();
  }
}
/** The approval withdrawn, aimed at; the page as it then stands. */
async function withdrawn(page: Page, ready: (page: Page, size: string) => Promise<void>, size: string) {
  await ready(page, size);
  await page.locator(WITHDRAW).click();
  await page.locator(WITHDRAWING).click();
  await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
}
const inPanel = (page: Page): Opening => ({ opener: RESTORE, acting: RESTORING, confirm: '[data-testid="restore-confirm"]', safe: "last", put: (at) => scrollTo(page, at) });
const fromMenu = (page: Page, which: "withdraw" | "restore"): Opening => ({
  opener: `[data-testid="version-${which}"]`,
  acting: which === "withdraw" ? WITHDRAWING : RESTORING,
  confirm: `[data-testid="${which}-confirm"]`,
  safe: "last",
  put: async (at) => {
    await closeSheet(page);
    await page.evaluate((y) => window.scrollTo(0, y), at);
    await openVersionMenu(page);
    if (!(await boxOf(page, `[data-testid="version-${which}"]`))!.pressable) await page.getByTestId(`version-${which}`).scrollIntoViewIfNeeded();
  },
});
const fromCanvas = (page: Page): Opening => ({
  opener: CANVAS_RESTORE,
  acting: RESTORING,
  confirm: '[data-testid="restore-confirm"]',
  safe: "last",
  put: async (at) => {
    await closeSheet(page);
    await scrolled(page, CANVAS_RESTORE, at);
  },
});
/** Nothing was restored: the version stands withdrawn, and the authority's record is what it was. */
const restoredSince = async (page: Page) => (await page.getByTestId("version-status").getAttribute("data-standing")) !== "withdrawn" || (await page.locator(RESTORING).filter({ hasText: "Checking…" }).count()) > 0;

test.describe("IS-RL-7: a second press where Restore approval… was pressed does not restore", () => {
  for (const [size, where] of [...[...SMALL, "390x844", "1440x900"].map((s) => [s, "Sample"] as const), ["320x568", "project"], ["844x390", "project"]] as const)
    test(`X1 ${size} ${where} (IX-AC1): wherever Restore approval… is pressed, the restoring button is never in its columns`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await withdrawn(page, where === "project" ? projectApproval : sampleApproval, size);
      const { max } = await scrollTo(page, 0);
      const places = await openedAt(page, inPanel(page), steps(max));
      note({ p: "X1", size, v: versionOf(info), where, places: places.length, apart: [...new Set(places.map(apart))], rowsMeet: places.filter((p) => rowsMeet(p) > 1).length });
      expect(places.length, "Restore approval… is pressed at several places").toBeGreaterThan(5);
      expect(Math.min(...places.map(apart)), "the restoring button is at least 8 px to the side of where Restore approval… was pressed").toBeGreaterThanOrEqual(8 - 0.5);
    });

  async function restoreTwice(page: Page, size: string, how: "mouse" | "tap", v: string) {
    await withdrawn(page, sampleApproval, size);
    const before = await withdrawals(page);
    const { max } = await scrollTo(page, 0);
    const places = (await openedAt(page, inPanel(page), steps(max))).sort((a, b) => rowsMeet(b) - rowsMeet(a));
    const seen = await pressedTwice(page, inPanel(page), places[0]!.at, how, () => restoredSince(page));
    note({ p: "X2", size, v, how, meetBy: r2(rowsMeet(places[0]!)), apart: apart(places[0]!), seen });
    expect(seen, `pressed twice (${how})`).toEqual([]);
    expect(await withdrawals(page), "the authority's record is unchanged").toEqual(before);
  }
  for (const size of ["320x568", "375x548", "640x360", "844x390"])
    test(`X2 ${size} (IX-AC1): Restore approval… pressed twice with the mouse at the same place restores nothing`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await restoreTwice(page, size, "mouse", versionOf(info));
    });
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["320x568", "375x548", "640x360", "844x390"])
      test(`X2 ${size} touch (IX-AC1): Restore approval… tapped twice at the same place restores nothing`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await restoreTwice(page, size, "tap", versionOf(info));
      });
    test("X3 844x390 touch (IX-AC5, control): the restoring button tapped as soon as it is shown restores", async ({ page }) => {
      await withdrawn(page, sampleApproval, "844x390");
      await page.locator(RESTORE).tap();
      await page.locator(RESTORING).tap();
      await expect(page.locator(WITHDRAW)).toBeVisible({ timeout: 30_000 });
      expect(await withdrawals(page)).toEqual([]);
    });
  });

  for (const [size, key] of [["320x568", "Space"], ["390x844", "Enter"], ["1440x900", "mouse"]] as const)
    test(`X3 ${size} (IX-AC5 to AC7, control): Cancel cancels; ${key} on the restoring button runs the checks and restores; what is said, targets, overflow and axe`, async ({ page }) => {
      test.setTimeout(120_000);
      await withdrawn(page, sampleApproval, size);
      const before = await withdrawals(page);
      const cancel = page.getByTestId("restore-confirm").getByRole("button", { name: "Cancel", exact: true });
      await page.locator(RESTORE).click();
      await expect(cancel, "focus opens on the safe button").toBeFocused();
      await cancel.click();
      await expect(page.getByTestId("restore-confirm")).toHaveCount(0);
      expect(await withdrawals(page), "cancelling records nothing").toEqual(before);

      await page.locator(RESTORE).focus();
      await page.keyboard.press("Enter");
      await expect(cancel).toBeFocused();
      await expect(page.locator(RESTORING)).toHaveText("Run checks and restore v4");
      await expect(page.getByTestId("restore-confirm").locator("li")).toHaveText([/^Its checks run again now; it is restored only if every example behaves as expected\.$/, /^v4 itself does not change\. It is not published\.$/]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal overflow").toBe(true);
      const target = size === "1440x900" ? 32 : 44;
      for (const b of [page.locator(RESTORING), cancel]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(target - 0.5);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="restore-confirm"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

      if (key === "mouse") await page.locator(RESTORING).click();
      else {
        await page.keyboard.press("Shift+Tab");
        await expect(page.locator(RESTORING)).toBeFocused();
        await page.keyboard.press(key);
      }
      await expect(page.locator(WITHDRAW)).toBeVisible({ timeout: 30_000 });
      expect(await withdrawals(page), "the withdrawal is over").toEqual([]);
    });
});

test.describe("IS-RL-8: a second press where the Playground's withdrawal was pressed does not withdraw", () => {
  const SIZES = ["320x568", "390x844", "640x360", "844x390", "1024x768", "1440x900"];
  /** The Sample's Playground, a task started, its test conditions open: the one real change is at their foot. */
  async function conditionsOpen(page: Page, size: string) {
    await sampleApproval(page, size);
    await closeSheet(page);
    await page.getByTestId("seg-playground").click();
    await expect(page.getByTestId("pg-canvas")).toBeVisible();
    await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
    await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
    await page.getByTestId("pg-mode-inspect").click();
    const close = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true });
    if (await close.isVisible()) await close.click();
    await page.getByTestId("pg-conditions-toggle").click();
    await expect(page.locator(PG_WITHDRAW)).toBeVisible();
    return page.locator(PG_WITHDRAW);
  }
  const opening = (page: Page): Opening => ({ opener: PG_WITHDRAW, acting: PG_WITHDRAWING, confirm: '[data-testid="pg-withdraw-confirm"]', safe: "first", put: (at) => scrolled(page, PG_WITHDRAW, at) });
  /** Whether all four corners of a control can be pressed. */
  const whole = (page: Page, sel: string) =>
    page.evaluate((q) => {
      const e = document.querySelector(q)!;
      const b = e.getBoundingClientRect();
      return [b.left + 5, b.right - 5].every((x) => [b.top + 3, b.bottom - 3].every((y) => e.contains(document.elementFromPoint(x, y))));
    }, sel);
  const gone = async (page: Page) => (await page.getByTestId("pg-withdrawn").count()) > 0;

  for (const size of SIZES)
    test(`P1 ${size} (IX-AC2): wherever the Playground's withdrawal is pressed, the withdrawing button is never in its columns`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await conditionsOpen(page, size);
      const places = await openedAt(page, opening(page), steps(await scrolled(page, PG_WITHDRAW, 0), 24));
      note({ p: "P1", size, v: versionOf(info), places: places.length, apart: [...new Set(places.map(apart))], rowsMeet: places.filter((p) => rowsMeet(p) > 1).length });
      expect(places.length, "it is pressed somewhere").toBeGreaterThan(0);
      expect(places.filter((p) => rowsMeet(p) > 1).length, "the confirmation takes its place, in its rows").toBeGreaterThan(0);
      expect(Math.min(...places.map(apart)), "the withdrawing button is at least 6 px to the side of where it was pressed").toBeGreaterThanOrEqual(6 - 0.5);
      // Its own box, not the page's: at 320 px the Playground's toolbar is 6 px too wide, as before (INSPECTOR-SAFETY.md IS-RL-9).
      const fits = () => page.getByTestId("pg-real").evaluate((e) => e.scrollWidth <= e.clientWidth);
      expect(await fits(), "the control fits its section").toBe(true);
      await page.locator(PG_WITHDRAW).click();
      expect(await fits(), "and so does the confirmation").toBe(true);
    });

  for (const size of SIZES)
    test(`E1 ${size} (TR1-AC3): the withdrawing button is further from the Playground's withdrawal than a repeated tap reaches`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await conditionsOpen(page, size);
      const places = await openedAt(page, opening(page), steps(await scrolled(page, PG_WITHDRAW, 0), 24));
      note({ p: "E1", size, v: versionOf(info), places: places.length, apart: [...new Set(places.map(apart))] });
      expect(places.length, "it is pressed somewhere").toBeGreaterThan(0);
      expect(Math.min(...places.map(apart)), "to the side, by more than twice the browser's reach").toBeGreaterThan(2 * REACH);
    });

  async function withdrawTwice(page: Page, size: string, how: "mouse" | "tap", v: string) {
    await conditionsOpen(page, size);
    const before = await withdrawals(page);
    // Where all of it can be pressed, not only its middle.
    const places: Place[] = [];
    for (const at of steps(await scrolled(page, PG_WITHDRAW, 0), 24)) {
      await scrolled(page, PG_WITHDRAW, at);
      if (await whole(page, PG_WITHDRAW)) places.push(...(await openedAt(page, opening(page), [at])));
      if (places.length) break;
    }
    const place = places[0];
    expect(place, "it is wholly shown somewhere").toBeTruthy();
    const seen = await pressedTwice(page, opening(page), place!.at, how, () => gone(page));
    note({ p: "P2", size, v, how, meetBy: r2(rowsMeet(place!)), apart: apart(place!), seen });
    expect(seen, `pressed twice (${how})`).toEqual([]);
    expect(await withdrawals(page), "nothing is recorded").toEqual(before);
  }
  for (const size of ["320x568", "844x390", "1440x900"])
    test(`P2 ${size} (IX-AC2): the Playground's withdrawal pressed twice with the mouse at the same place withdraws nothing`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await withdrawTwice(page, size, "mouse", versionOf(info));
    });
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["320x568", "844x390"])
      test(`P2 ${size} touch (IX-AC2): the Playground's withdrawal tapped twice at the same place withdraws nothing`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await withdrawTwice(page, size, "tap", versionOf(info));
      });
    for (const size of ["320x568", "390x844", "640x360", "1024x768"])
      for (const [where, insets] of [["inside its edge", [1, 3, 6]], ["just outside its edge", [-3, -8, -12]]] as const)
        test(`E2 ${size} (TR1-AC1, AC2): the Playground's withdrawal tapped twice ${where} withdraws nothing`, async ({ page }, info) => {
          test.setTimeout(120_000);
          await conditionsOpen(page, size);
          const before = await withdrawals(page);
          const ats: number[] = [];
          for (const at of steps(await scrolled(page, PG_WITHDRAW, 0), 24)) {
            await scrolled(page, PG_WITHDRAW, at);
            if (await whole(page, PG_WITHDRAW)) ats.push(at);
            if (ats.length) break;
          }
          const place = await nearest(page, opening(page), ats);
          const did = await edgeTapped(page, opening(page), place, [...insets], () => gone(page));
          note({ p: "E2", size, v: versionOf(info), where, apart: apart(place), ...did });
          expect(did.seen, "tapped twice").toEqual([]);
          opens(did); // from outside too: the browser does move a tap
          expect(await withdrawals(page), "nothing is recorded").toEqual(before);
        });
    test("P3 390x844 touch (IX-AC5, control): the withdrawing button tapped as soon as it is shown withdraws", async ({ page }) => {
      await (await conditionsOpen(page, "390x844")).tap();
      await page.locator(PG_WITHDRAWING).tap();
      await expect(page.getByTestId("pg-withdrawn")).toBeVisible();
      expect(await withdrawals(page)).toHaveLength(1);
    });
  });
  for (const [size, key] of [["320x568", "Enter"], ["844x390", "Space"], ["1440x900", "mouse"]] as const)
    test(`P3 ${size} (IX-AC5 to AC7, control): Cancel cancels; ${key} on the withdrawing button withdraws at once; order, targets and axe`, async ({ page }) => {
      const open = await conditionsOpen(page, size);
      const before = await withdrawals(page);
      const confirm = page.getByTestId("pg-withdraw-confirm");
      await open.click();
      await expect(confirm.getByRole("button")).toHaveText(["Cancel", /^Withdraw approval of v\d+$/]);
      const target = size === "1440x900" ? 32 : 44;
      for (const b of await confirm.getByRole("button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(target - 0.5);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="pg-real"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await confirm.getByRole("button", { name: "Cancel" }).click();
      await expect(confirm).toHaveCount(0);
      expect(await withdrawals(page), "cancelling records nothing").toEqual(before);
      await open.click();
      if (key === "mouse") await page.locator(PG_WITHDRAWING).click();
      else {
        await confirm.getByRole("button", { name: "Cancel" }).focus();
        await page.keyboard.press("Tab");
        await expect(page.locator(PG_WITHDRAWING)).toBeFocused();
        await page.keyboard.press(key);
      }
      await expect(page.getByTestId("pg-withdrawn")).toBeVisible();
      expect(await withdrawals(page)).toHaveLength(1);
    });
});

test.describe("IS-RL-6: a second press where an approval item of the version menu, or the canvas's Restore approval…, was pressed", () => {
  const PAGE = [0, 60, 120];
  type From = "Sample" | "project";
  const ready = async (page: Page, size: string, which: "withdraw" | "restore", from: From) => {
    const go = from === "project" ? projectApproval : sampleApproval;
    if (which === "restore") await withdrawn(page, go, size);
    else await go(page, size);
  };
  for (const [size, from] of [["320x568", "Sample"], ["360x640", "project"], ["375x548", "Sample"], ["390x664", "Sample"], ["390x664", "project"], ["390x844", "Sample"], ["640x360", "Sample"], ["844x390", "Sample"], ["844x390", "project"], ["880x450", "Sample"], ["1440x900", "Sample"]] as const)
    test(`M1 ${size} ${from} (IX-AC3): the acting button is clear of the menu's item, for the withdrawal and the restoration`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await ready(page, size, "withdraw", from);
      const out: Record<string, number[]> = {};
      const aside: number[] = [];
      for (const which of ["withdraw", "restore"] as const) {
        if (which === "restore") {
          await showInspector(page);
          await page.locator(WITHDRAW).click();
          await page.locator(WITHDRAWING).click();
          await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
        }
        const places = await openedAt(page, fromMenu(page, which), PAGE);
        expect(places.length, "the item is pressed").toBeGreaterThan(0);
        out[which] = places.map(clear);
        aside.push(...places.map(apart));
      }
      note({ p: "M1", size, v: versionOf(info), from, clear: out });
      expect(Math.min(...out.withdraw!), "the withdrawing button is at least 8 px from where the item was pressed").toBeGreaterThanOrEqual(8 - 0.5);
      expect(Math.min(...out.restore!), "the restoring button is at least 8 px from where the item was pressed").toBeGreaterThanOrEqual(8 - 0.5);
      // On a phone held sideways a column is free, so it is clear to the side, and scrolling between the presses cannot undo that.
      if (["640x360", "844x390", "880x450"].includes(size)) expect(Math.min(...aside), "and to the side of it").toBeGreaterThanOrEqual(8 - 0.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal overflow").toBe(true);
    });

  async function twice(page: Page, size: string, which: "withdraw" | "restore", from: From, how: "mouse" | "tap", v: string) {
    await ready(page, size, which, from);
    const before = await withdrawals(page);
    const stood = await standingOf(page);
    const seen = await pressedTwice(page, fromMenu(page, which), 0, how, async () => (which === "restore" ? restoredSince(page) : (await standingOf(page)) !== stood));
    note({ p: "M2", size, v, which, from, how, seen });
    expect(seen, `pressed twice (${how})`).toEqual([]);
    expect(await withdrawals(page), "the authority's record is unchanged").toEqual(before);
  }
  const DOUBLE = [["640x360", "withdraw", "Sample"], ["844x390", "withdraw", "Sample"], ["320x568", "restore", "Sample"], ["390x664", "restore", "Sample"], ["360x640", "restore", "project"], ["880x450", "restore", "Sample"]] as const;
  for (const [size, which, from] of DOUBLE)
    test(`M2 ${size} ${from} (IX-AC3): the menu's item to ${which} pressed twice with the mouse does not ${which}`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await twice(page, size, which, from, "mouse", versionOf(info));
    });
  const EDGE = [["320x568", "restore", "Sample"], ["390x844", "restore", "Sample"], ["360x640", "restore", "project"], ["640x360", "restore", "project"], ["640x360", "withdraw", "project"], ["844x390", "withdraw", "Sample"]] as const;
  for (const [size, from] of [["280x620", "Sample"], ["280x653", "Sample"], ["300x580", "Sample"], ["320x568", "Sample"], ["320x568", "project"], ["360x640", "Sample"], ["360x640", "project"], ["375x548", "Sample"], ["390x664", "project"], ["390x844", "Sample"], ["640x360", "Sample"], ["640x360", "project"], ["844x390", "Sample"], ["844x390", "project"], ["1440x900", "Sample"]] as const)
    test(`E3 ${size} ${from} (TR1-AC3): the acting button is further from the menu's item, and from the canvas's button, than a repeated tap reaches, and both buttons are in view`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await ready(page, size, "withdraw", from);
      const out: Record<string, Awaited<ReturnType<typeof restingAt>>> = { withdraw: await restingAt(page, fromMenu(page, "withdraw"), PAGE) };
      await showInspector(page);
      await page.locator(WITHDRAW).click();
      await page.locator(WITHDRAWING).click();
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      out.restore = await restingAt(page, fromMenu(page, "restore"), PAGE);
      if (from === "Sample") {
        await closeSheet(page);
        out.canvas = await restingAt(page, fromCanvas(page), steps(Math.min(400, await scrolled(page, CANVAS_RESTORE, 0)), 24));
      }
      note({ p: "E3", size, v: versionOf(info), from, clear: Object.fromEntries(Object.entries(out).map(([k, by]) => [k, by.map(clear)])), aside: Object.fromEntries(Object.entries(out).map(([k, by]) => [k, by.map(apart)])), hidden: Object.fromEntries(Object.entries(out).map(([k, by]) => [k, by.filter((b) => !b.inView).length])), head: Object.fromEntries(Object.entries(out).map(([k, by]) => [k, by.map((b) => b.head)])) });
      for (const [which, by] of Object.entries(out)) {
        expect(by.length, `${which}: it is pressed`).toBeGreaterThan(0);
        expect.soft(Math.min(...by.map(clear)), `${which}: by more than twice the browser's reach`).toBeGreaterThan(2 * REACH);
        expect.soft(by.filter((b) => !b.inView).map((b) => b.at), `${which}: both buttons are wholly in view, wherever they were moved`).toEqual([]);
        // Where the question fits: on the narrowest screens, and on a phone held sideways, it can be taller than the sheet.
        if (Number(size.split("x")[0]) >= 320 && Number(size.split("x")[1]) > 500) expect.soft(by.filter((b) => b.head < -1).map((b) => b.at), `${which}: the question is not under the tabs`).toEqual([]);
        // On a phone held sideways, to the side, so that scrolling between the two presses cannot undo it (section 34's limit).
        if (["640x360", "844x390"].includes(size)) expect.soft(Math.min(...by.map(apart)), `${which}: and to the side of it`).toBeGreaterThan(2 * REACH);
        // As it was: on the canvas the two never share a column.
        if (which === "canvas") expect.soft(Math.min(...by.map(apart)), `${which}: and in no column of it`).toBeGreaterThan(0);
      }
    });
  test("C1 640x360 (IX-AC4): Restore approval… on the canvas: the restoring button is clear of it; pressed twice, nothing is restored", async ({ page }, info) => {
    test.setTimeout(120_000);
    await withdrawn(page, sampleApproval, "640x360");
    await closeSheet(page);
    const places = await openedAt(page, fromCanvas(page), steps(Math.min(400, await scrolled(page, CANVAS_RESTORE, 0))));
    note({ p: "C1", v: versionOf(info), places: places.length, clear: places.map(clear) });
    expect(places.length).toBeGreaterThan(3);
    expect.soft(Math.min(...places.map(clear)), "the restoring button is at least 8 px from where it was pressed").toBeGreaterThanOrEqual(8 - 0.5);
    const closest = [...places].sort((a, b) => rowsMeet(b) - rowsMeet(a))[0]!;
    expect(await pressedTwice(page, fromCanvas(page), closest.at, "mouse", () => restoredSince(page)), "pressed twice").toEqual([]);
  });
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const [size, which, from] of DOUBLE)
      test(`M2 ${size} ${from} touch (IX-AC3): the menu's item to ${which} tapped twice does not ${which}`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await twice(page, size, which, from, "tap", versionOf(info));
      });
    for (const [size, which, from] of EDGE)
      test(`E4 ${size} ${from} (TR1-AC1, AC2): the menu's item to ${which} tapped twice at its edge does not ${which}`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await ready(page, size, which, from);
        const before = await withdrawals(page);
        const stood = await standingOf(page);
        const o = fromMenu(page, which);
        const place = await nearest(page, o, PAGE);
        const did = await edgeTapped(page, o, place, [1, 3, 6, -3, -8], async () => (which === "restore" ? restoredSince(page) : (await standingOf(page)) !== stood));
        note({ p: "E4", size, v: versionOf(info), which, from, clear: clear(place), ...did });
        expect(did.seen, "tapped twice").toEqual([]);
        opens(did);
        expect(await withdrawals(page), "the authority's record is unchanged").toEqual(before);
      });
    for (const size of ["320x568", "640x360"])
      test(`E5 ${size} (TR1-AC1, AC2): Restore approval… on the canvas tapped twice at its edge does not restore`, async ({ page }, info) => {
        test.setTimeout(120_000);
        await withdrawn(page, sampleApproval, size);
        await closeSheet(page);
        const before = await withdrawals(page);
        const o = fromCanvas(page);
        const place = await nearest(page, o, steps(Math.min(400, await scrolled(page, CANVAS_RESTORE, 0)), 24));
        const did = await edgeTapped(page, o, place, [1, 3, 6, -3, -8, -12], () => restoredSince(page));
        note({ p: "E5", size, v: versionOf(info), clear: clear(place), ...did });
        expect(did.seen, "tapped twice").toEqual([]);
        opens(did);
        expect(await withdrawals(page), "the authority's record is unchanged").toEqual(before);
      });
    test("M3 844x390 touch (IX-AC5, control): opened from the menu, the withdrawing button tapped as soon as it is shown withdraws", async ({ page }) => {
      await sampleApproval(page, "844x390");
      await closeSheet(page);
      await openVersionMenu(page);
      await page.getByTestId("version-withdraw").tap();
      await page.locator(WITHDRAWING).tap();
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      expect(await withdrawals(page)).toEqual([RECORDED]);
    });
  });

  for (const [size, key] of [["360x640", "Enter"], ["844x390", "Space"]] as const)
    test(`M3 ${size} (IX-AC5 to AC7, control): opened by keyboard the buttons stand as they did; opened by mouse the focus, the names, targets and axe hold; ${key} acts`, async ({ page }) => {
      test.setTimeout(120_000);
      await sampleApproval(page, size);
      const keep = page.getByRole("button", { name: "Keep it approved", exact: true });
      const stand = async () => {
        await frames(page, 8);
        const [act, safe] = [(await page.locator(WITHDRAWING).boundingBox())!, (await keep.boundingBox())!];
        return [act.x, safe.x, act.width, act.height].map(r2);
      };
      await page.locator(WITHDRAW).click();
      const own = await stand();
      await keep.click();

      // By keyboard, from the menu: as when the inspector's own control opens it.
      await closeSheet(page);
      await page.getByTestId("version-select").focus();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByTestId("version-withdraw")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(keep, "focus opens on the safe button").toBeFocused();
      expect(await stand()).toEqual(own);
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("withdraw-confirm"), "a second Enter cancels").toHaveCount(0);

      // By mouse: moved or not, the same buttons in the same order, whole, in view.
      const o = fromMenu(page, "withdraw");
      await o.put(0);
      await page.locator(o.opener).click();
      await expect(keep).toBeFocused();
      await frames(page, 8);
      await expect(page.getByTestId("withdraw-confirm").getByRole("button")).toHaveText(["Withdraw approval of v4", "Keep it approved"]);
      for (const b of [page.locator(WITHDRAWING), keep]) {
        await expect(b).toBeInViewport({ ratio: 1 });
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
      }
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="withdraw-confirm"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(WITHDRAWING)).toBeFocused();
      await page.keyboard.press(key);
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      expect(await withdrawals(page)).toEqual([RECORDED]);
    });
});
