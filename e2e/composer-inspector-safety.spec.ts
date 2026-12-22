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
import { openSample, showInspector } from "./workspace";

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
 *   - W4  (IW-AC6) Control: Restore approval… and its confirmation stand where they did.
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

  for (const size of ["390x844", "1440x900"])
    test(`W4 ${size} (IW-AC6, control): Restore approval… and its confirmation stand at the panel's left, as they did`, async ({ page }, info) => {
      await sampleApproval(page, size);
      await page.locator(WITHDRAW).click();
      await page.locator(WITHDRAWING).click();
      await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
      const left = await page.getByTestId("inspector").evaluate((p) => p.getBoundingClientRect().left + p.clientLeft + parseFloat(getComputedStyle(p).paddingLeft));
      const opener = (await boxOf(page, '[data-testid="restore"]'))!;
      await page.getByTestId("restore").click();
      const restoring = (await boxOf(page, '[data-testid="restore-confirm-button"]'))!;
      const cancel = (await page.getByTestId("restore-confirm").getByRole("button", { name: "Cancel" }).boundingBox())!;
      const at = [opener.left, restoring.left, cancel.x - restoring.right].map((n, i) => r2(i < 2 ? n - left : n));
      note({ p: "W4", size, v: versionOf(info), at });
      expect(at).toEqual([0, 0, 8]);
    });
});
