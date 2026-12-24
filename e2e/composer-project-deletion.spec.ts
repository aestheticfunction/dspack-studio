/**
 * Project Deletion Safety (docs/repositioning/d1-publication/functional/PROJECT-DELETION-SAFETY.md; A6-DECISIONS.md section 32), on
 * the default artifact, the one production serves. IS-RL-10: a repeated press, tap or key on a project's Remove does not remove the
 * project; removing it takes a different action. Written before the correction, against main at b7c2a66 (failing first).
 *
 *   - D1 (PDS-AC1)       Wherever Remove can be pressed, "Remove it" stands 36 px or more to the side of it, and "Keep it" over it.
 *   - D2 (PDS-AC2)       Pressed twice for real, by mouse and by tap, inside and just outside every edge, 0 to 1,000 ms apart; ten in a row.
 *   - D3 (PDS-AC3)       Enter twice, Space twice, Enter held.
 *   - D4 (PDS-AC4, AC10) Control: aimed at, it removes at once, that project's records and no other's. D5 (AC5) Control: leaving cancels.
 *   - D6 (PDS-AC5, AC6)  "Keep it" and Escape cancel; the focus opens on "Keep it" and goes back to Remove.
 *   - D7 (PDS-AC7)       What it says, axe, no overflow, target height. D8 (AC8) Control: a browser that does not focus a pressed button.
 *   - D11 (PDS-AC5)      Control: the press that leaves the question still does what it was aimed at, though the card becomes shorter.
 *   - D12 (PDS-AC6)      Pressed right under the application bar, where it stays in place: the question is brought out from under it.
 *   - D13 (PDS-AC6)      Nothing moves that need not: a card becomes taller only by what the question needs beyond its buttons, and the page stays.
 *   - D9 (PDS-AC1, AC2)  The text made larger; the page shown at half its size.
 *   - D14 (PDS-AC1, AC2) The page pinched larger, so that what is seen can move sideways over it: asking does not move it sideways.
 *   - D10 (PDS-AC2, AC4) The whole of it on a project made by hand, with a kept screen.
 *
 * Disposable projects in a fresh browser profile, on loopback. This file is in the suite of the local artifact only: it removes projects,
 * which is never done to a deployed site. Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { PROJECTS_KEY, expectUnchanged, snapshot, type Snapshot } from "./a6a";
import { buildAndAccept, newProject } from "./support/composer-browser";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
test.beforeEach(({ baseURL }) => {
  expect(baseURL, "a local artifact only").toMatch(/^http:\/\/(localhost|127\.0\.0\.1):/);
});

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** More than twice the furthest this browser moves a tap (16 px): one repeated tap cannot reach both (INSPECTOR-SAFETY.md, TR-D1). */
const CLEAR = 36;
const REACH = 16;
/** Evidence runs only: each case's observations as JSON lines. */
const note = (o: Record<string, unknown>) => {
  if (process.env.PDS_OBS) appendFileSync(process.env.PDS_OBS, JSON.stringify(o) + "\n");
};

const LONG = "A longer description, so that this card is taller than the ones beside it and they have room to spare above their buttons.";
const PROJECTS = [
  { id: "disposable-a", name: "Disposable A", description: "" },
  { id: "disposable-b", name: "Disposable B", description: LONG },
  { id: "disposable-c", name: "Disposable C", description: "Short." },
];
const IDS = PROJECTS.map((p) => p.id);

const removeOf = (id: string) => `[data-testid="project-delete-${id}"]`;
const actingOf = (id: string) => `[data-testid="project-delete-confirm-${id}"]`;
const keep = (page: Page, id: string) => page.getByTestId(`project-${id}`).getByRole("button", { name: "Keep it" });

/** The Projects page with three disposable projects, each with a journey of its own; the last opened is the first. */
async function projects(page: Page, size: string) {
  const [width, height] = size.split("x").map(Number);
  await page.setViewportSize({ width: width!, height: height! });
  await page.goto("/");
  await reseed(page);
}
async function reseed(page: Page, given = PROJECTS) {
  await page.evaluate(
    ({ ps, key }) => {
      localStorage.clear();
      const at = Date.now() - 1_000_000;
      localStorage.setItem(key, JSON.stringify(ps.map((p, i) => ({ ...p, source: { kind: "reference", referenceId: "shadcn" }, createdAt: at, updatedAt: at, lastOpenedAt: at - i * 1000 }))));
      for (const p of ps) {
        const step = { id: "step.one", title: "One", surfaceId: "ex.delete-account-confirmation", terminal: true };
        localStorage.setItem(`composer.project.flows.${p.id}`, JSON.stringify([{ id: `flow.${p.id}`, name: `Journey of ${p.name}`, steps: [step] }]));
      }
    },
    { ps: given, key: PROJECTS_KEY },
  );
  await page.reload();
  await expect(page.locator(removeOf(given[0]!.id))).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const held = (page: Page) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? "[]") as Array<{ id: string }>).map((p) => p.id), PROJECTS_KEY);
const frames = (page: Page, n = 2) =>
  page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);

interface Box { left: number; right: number; top: number; bottom: number }
/** The element's box, or null when it is absent or not shown. */
const boxOf = (page: Page, q: string): Promise<Box | null> =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e || getComputedStyle(e).visibility === "hidden") return null;
    const r = e.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  }, q);
const sideways = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right);
const scrolled = async (page: Page, y: number) => {
  await page.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" as ScrollBehavior }), y);
  await frames(page);
};
/** Every page scroll, `step` px apart, at which the element is wholly in view and nothing lies over it. */
async function placesOf(page: Page, q: string, step: number): Promise<number[]> {
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const out: number[] = [];
  for (let y = 0; y < max + step; y += step) {
    await scrolled(page, Math.min(y, max));
    const free = await page.evaluate((s) => {
      const e = document.querySelector(s)!, r = e.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= window.innerHeight && [r.top + 1, r.bottom - 1].every((yy) => e.contains(document.elementFromPoint((r.left + r.right) / 2, yy)));
    }, q);
    if (free) out.push(Math.min(y, max));
  }
  return out;
}
/** The question is closed again, whatever the build offers: Escape, or leaving it. */
async function closed(page: Page, id: string) {
  await page.keyboard.press("Escape");
  if (await boxOf(page, actingOf(id))) await page.mouse.click(2, 2);
  await expect(page.locator(removeOf(id))).toBeVisible();
}
/** Remove pressed once with the mouse, in its middle: its box, and what stands there afterwards. */
async function asked(page: Page, id: string) {
  const pressed = (await boxOf(page, removeOf(id)))!;
  await page.mouse.click((pressed.left + pressed.right) / 2, (pressed.top + pressed.bottom) / 2);
  await expect(page.locator(actingOf(id))).toBeVisible();
  await frames(page);
  return { pressed, acting: (await boxOf(page, actingOf(id)))! };
}
/** One tap: Playwright's own contact, or one of the given radius. */
async function tapped(page: Page, x: number, y: number, radius: number) {
  if (radius === 1) return page.touchscreen.tap(x, y);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
  await page.waitForTimeout(40);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
/** The centre card's Remove in the middle of the window, where nothing keeps the page from moving either way. */
async function centred(page: Page, id: string) {
  await page.evaluate((q) => document.querySelector(q)!.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }), removeOf(id));
  await frames(page);
}

const SIZES = ["280x653", "320x568", "360x640", "390x844", "600x960", "640x360", "844x390", "1024x480", "1440x900", "1920x1080"];

test.describe("IS-RL-10: a repeated press on Remove does not remove the project", () => {
  test("D1 every window width from 280 to 2560 px (PDS-AC1): the removing button is never in Remove's columns", async ({ page }) => {
    test.setTimeout(90_000);
    await projects(page, "280x800");
    const id = IDS[0]!;
    const near: Array<{ width: number; aside: number }> = [];
    for (let width = 280; width <= 2560; width += width < 1200 ? 10 : 80) {
      await page.setViewportSize({ width, height: 800 });
      await centred(page, id);
      const { pressed, acting } = await asked(page, id);
      near.push({ width, aside: Math.round(sideways(pressed, acting) * 10) / 10 });
      await closed(page, id);
    }
    note({ p: "D1w", least: near.reduce((a, b) => (b.aside < a.aside ? b : a)) });
    expect(near.filter((n) => n.aside < CLEAR), `widths at which it stands less than ${CLEAR} px to the side`).toEqual([]);
  });

  for (const size of SIZES)
    test(`D1 ${size} (PDS-AC1, AC6): each card, each page scroll: "Remove it" is to the side, "Keep it" where Remove was pressed, all in view`, async ({ page }) => {
      test.setTimeout(90_000);
      await projects(page, size);
      let places = 0;
      let least = Infinity;
      for (const id of IDS)
        for (const at of await placesOf(page, removeOf(id), 120)) {
          await scrolled(page, at);
          const where = `${id} at ${at}`;
          const { pressed, acting } = await asked(page, id);
          places++;
          least = Math.min(least, sideways(pressed, acting));
          expect(sideways(pressed, acting), `${where}: the removing button is ${CLEAR} px or more to the side of where Remove was pressed`).toBeGreaterThanOrEqual(CLEAR);
          const kept = (await keep(page, id).boundingBox())!;
          expect(kept.x, `${where}: "Keep it" reaches ${CLEAR} px beyond Remove's near edge`).toBeLessThanOrEqual(pressed.left - CLEAR + 0.5);
          expect(kept.x + kept.width, `${where}: and to its far edge`).toBeGreaterThanOrEqual(pressed.right - 0.5);
          // What a second press meets, at 21 points of the pressed place; and that the question and both buttons can be seen.
          const seen = await page.evaluate(({ p, q }) => {
            const acts = document.querySelector(q)!, group = acts.closest('[role="group"]')!;
            const at = (x: number, y: number) => document.elementFromPoint(x, y);
            const met = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1, 2].map((j) => at(p.left + 1 + ((p.right - p.left - 2) * i) / 6, p.top + 1 + ((p.bottom - p.top - 2) * j) / 2)));
            const shown = (e: Element) => { const r = e.getBoundingClientRect(); return [r.top + 2, r.bottom - 2].every((y) => e.contains(at(r.left + 4, y))); };
            return { onAnother: met.filter((e) => e && !group.contains(e) && e.closest("button, a, input, textarea, select")).length, onActing: met.filter((e) => acts.contains(e)).length, shown: [...group.querySelectorAll("p, button")].every(shown) };
          }, { p: pressed, q: actingOf(id) });
          expect(seen, where).toEqual({ onAnother: 0, onActing: 0, shown: true });
          await closed(page, id);
        }
      note({ p: "D1", size, places, least: Math.round(least * 10) / 10 });
      expect(places, "Remove was pressed at several places").toBeGreaterThan(3);
      expect(await held(page)).toEqual(IDS);
    });

  for (const size of ["280x653", "320x568", "390x844", "600x960", "844x390", "1440x900"])
    test(`D2 ${size} (PDS-AC2): Remove pressed twice with the mouse at one place removes nothing`, async ({ page }) => {
      test.setTimeout(90_000);
      await projects(page, size);
      const id = IDS[1]!;
      const before = await snapshot(page);
      const tries: Array<[gap: number, x: number, y: number]> = [[0, 0.5, 0.5], [60, 0.5, 0.5], [100, 0.5, 0.5], [250, 0.5, 0.5], [500, 0.5, 0.5], [1000, 0.5, 0.5]];
      for (const x of [0.03, 0.97]) for (const y of [0.08, 0.92]) tries.push([100, x, y]);
      for (const [gap, fx, fy] of tries) {
        await centred(page, id);
        const p = (await boxOf(page, removeOf(id)))!;
        const [x, y] = [p.left + (p.right - p.left) * fx, p.top + (p.bottom - p.top) * fy];
        await page.mouse.click(x, y);
        if (gap) await page.waitForTimeout(gap);
        await page.mouse.click(x, y);
        await page.waitForTimeout(60);
        expect(await held(page), `pressed twice, ${gap} ms apart, at ${fx}, ${fy} of Remove`).toEqual(IDS);
        await closed(page, id);
      }
      // A person who goes on pressing: the first card's Remove, where at main the next card came into its place.
      await centred(page, IDS[0]!);
      const p = (await boxOf(page, removeOf(IDS[0]!)))!;
      for (let n = 1; n <= 10; n++) {
        await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        await page.waitForTimeout(80);
        expect(await held(page), `pressed ${n} times at one place`).toEqual(IDS);
      }
      expectUnchanged(before, await snapshot(page));
    });

  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["280x653", "320x568", "390x844", "600x960", "844x390", "1440x900"])
      test(`D2 ${size} touch (PDS-AC2): Remove tapped twice at one place, inside and just outside every edge, removes nothing`, async ({ page }) => {
        test.setTimeout(120_000);
        await projects(page, size);
        const id = IDS[1]!;
        let before = await snapshot(page);
        let opened = 0;
        for (const radius of [1, REACH])
          for (const [edge, insets] of [["middle", [0]], ["left", [1, 3, 6, -1, -3, -6, -9, -12, -15]], ["right", [1, 3, -6, -12]], ["top", [1, 3, -6, -12]], ["bottom", [1, 3, -6, -12]]] as Array<[string, number[]]>)
            for (const inset of insets) {
              await centred(page, id);
              const p = (await boxOf(page, removeOf(id)))!;
              const x = edge === "left" ? p.left + inset : edge === "right" ? p.right - inset : (p.left + p.right) / 2;
              const y = edge === "top" ? p.top + inset : edge === "bottom" ? p.bottom - inset : (p.top + p.bottom) / 2;
              await tapped(page, x, y, radius);
              await page.waitForTimeout(120);
              const open = (await boxOf(page, actingOf(id))) !== null;
              // At 1 px a button's own pressed look, 3% smaller, can take its edge from under the tap, at main too.
              if (inset > 1 || edge === "middle") expect(open, `a tap on Remove (${edge}, ${inset} px inside) asks`).toBe(true);
              if (!open) {
                // From outside, this tap reached another control or none. In a narrow card Duplicate is right above Remove.
                if ((await held(page)).length !== IDS.length) await reseed(page), (before = await snapshot(page));
                continue;
              }
              opened++;
              await tapped(page, x, y, radius);
              await page.waitForTimeout(80);
              expect(await held(page), `tapped twice, ${radius} px contact, ${edge} edge, ${inset} px inside it`).toEqual(IDS);
              await closed(page, id);
            }
        note({ p: "D2t", size, opened });
        expect(opened, "taps from outside the edge are among them: the browser does move a tap").toBeGreaterThan(12);
        expectUnchanged(before, await snapshot(page));
      });

    test("D9 390x844 at half its size (PDS-AC1, AC2): the page zoomed out, tapped twice inside and just outside the edge removes nothing", async ({ page }) => {
      test.setTimeout(90_000);
      await projects(page, "390x844");
      await page.addStyleTag({ content: "html { zoom: 0.5 }" });
      const id = IDS[1]!;
      let opened = 0;
      for (const inset of [8, 1, -3, -6, -9, -12, -15]) {
        await centred(page, id);
        const p = (await boxOf(page, removeOf(id)))!;
        await tapped(page, p.left + inset, (p.top + p.bottom) / 2, REACH);
        await page.waitForTimeout(120);
        if (!(await boxOf(page, actingOf(id)))) continue;
        opened++;
        await tapped(page, p.left + inset, (p.top + p.bottom) / 2, REACH);
        await page.waitForTimeout(80);
        expect(await held(page), `tapped twice, ${inset} px inside the edge`).toEqual(IDS);
        await closed(page, id);
      }
      expect(opened).toBeGreaterThan(1);
    });

    test("D4 390x844 touch (PDS-AC4, control): the removing button tapped removes the project", async ({ page }) => {
      await projects(page, "390x844");
      await page.locator(removeOf(IDS[1]!)).tap();
      await page.locator(actingOf(IDS[1]!)).tap();
      await expect(page.getByTestId(`project-${IDS[1]}`)).toHaveCount(0);
      expect(await held(page)).toEqual([IDS[0], IDS[2]]);
    });
  });

  test.describe("emulated touch, the page pinched larger", () => {
    test.use({ hasTouch: true, isMobile: true });
    for (const [size, scale] of [["390x844", 2], ["844x390", 2], ["768x1024", 2.5]] as const)
      test(`D14 ${size} pinched to ${scale} (PDS-AC1, AC2): asking does not move the page sideways, and tapped twice removes nothing`, async ({ page }) => {
        test.setTimeout(90_000);
        await projects(page, size);
        const id = IDS[0]!; // in the first column, where there are two
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
        const seen = () => page.evaluate(() => { const v = window.visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft }; });
        // Remove at the left edge of what is seen, a quarter across, in the middle, at the right edge.
        for (const across of [0, 0.25, 0.5, 1])
          for (const [at, radius] of [[0.1, 1], [0.5, 1], [0.9, REACH]] as const) {
            await centred(page, id);
            const r = (await boxOf(page, removeOf(id)))!;
            await page.evaluate(
              ([x, y, w]) => {
                const mark = document.createElement("i");
                mark.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:1px`;
                document.body.append(mark);
                mark.scrollIntoView({ block: "nearest", inline: "start", behavior: "instant" as ScrollBehavior });
                mark.remove();
              },
              [Math.max(0, r.left - 3 - across * ((await seen()).w - (r.right - r.left) - 6)), r.top + (await page.evaluate(() => window.scrollY)), (await seen()).w - 1] as const,
            );
            await frames(page);
            // The browser takes a tap's place from the corner of what is seen, in the page's pixels.
            const was = await seen(), p = (await boxOf(page, removeOf(id)))!;
            const x = p.left + (p.right - p.left) * at - was.x, y = (p.top + p.bottom) / 2 - was.y;
            const where = `Remove ${across} across what is seen, tapped at ${at} of it`;
            expect(x > 0 && x < was.w && y > 0 && y < was.h, `${where}: it is in view`).toBe(true);
            await tapped(page, x, y, radius);
            await expect(page.locator(actingOf(id)), `${where}: asks`).toBeVisible();
            await frames(page);
            const now = await seen(), acting = (await boxOf(page, actingOf(id)))!;
            await tapped(page, x, y, radius);
            await page.waitForTimeout(80);
            expect.soft(await held(page), `${where}: tapped twice`).toEqual(IDS);
            expect.soft(now.left - was.left, `${where}: what is seen moved sideways`).toBeCloseTo(0, 0);
            expect(Math.max(acting.left - now.x - x, x - (acting.right - now.x)), `${where}: the removing button is to the side`).toBeGreaterThanOrEqual(CLEAR);
            await closed(page, id);
          }
      });
  });

  for (const [scale, size] of [[1.3, "280x653"], [1.5, "320x568"], [2, "360x640"], [2, "1440x900"]] as const)
    test(`D9 ${size} with the text at ${scale * 100}% (PDS-AC1): the removing button is still to the side`, async ({ page }) => {
      await projects(page, size);
      await page.addStyleTag({ content: `.af-card .st-btn { font-size: ${12 * scale}px !important } .af-card p, .af-card span, .af-card__title { font-size: ${14 * scale}px !important }` });
      for (const id of IDS) {
        await centred(page, id);
        const { pressed, acting } = await asked(page, id);
        note({ p: "D9", size, scale, id, aside: Math.round(sideways(pressed, acting) * 10) / 10 });
        expect(sideways(pressed, acting), `${id}: ${CLEAR} px or more to the side`).toBeGreaterThanOrEqual(CLEAR);
        const p = pressed;
        await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        expect(await held(page)).toEqual(IDS);
        await closed(page, id);
      }
    });

  for (const how of ["Enter twice", "Space twice", "Enter held"] as const)
    test(`D3 (PDS-AC3): ${how} on Remove removes nothing`, async ({ page }) => {
      await projects(page, "1440x900");
      const before = await snapshot(page);
      await page.locator(removeOf(IDS[1]!)).focus();
      if (how === "Enter held") {
        for (let i = 0; i < 12; i++) {
          await page.keyboard.down("Enter"); // the second and later are the key repeating
          expect(await held(page), `key-down ${i + 1}`).toEqual(IDS);
        }
        await page.keyboard.up("Enter");
      } else {
        const key = how.split(" ")[0]!;
        await page.keyboard.press(key);
        await expect(page.locator(actingOf(IDS[1]!)), "the first asks").toBeVisible();
        await page.keyboard.press(key);
      }
      await page.waitForTimeout(80);
      expect(await held(page)).toEqual(IDS);
      expectUnchanged(before, await snapshot(page));
    });
});

/** Everything stored except what is `id`'s: its entry, the records under its id, and the pointer to it. */
const without = (s: Snapshot, id: string) => {
  const local = Object.fromEntries(Object.entries(s.local).filter(([k, v]) => !k.includes(id) && v !== id));
  local[PROJECTS_KEY] = JSON.stringify((JSON.parse(s.local[PROJECTS_KEY]!) as Array<{ id: string }>).filter((p) => p.id !== id));
  return { local, idb: s.idb };
};

test.describe("What stays as it was", () => {
  for (const how of ["mouse", "Enter", "Space", "mouse, twice"] as const)
    test(`D4 (PDS-AC4, AC10, control): the removing button, ${how}, removes that project and its records, and nothing else`, async ({ page }) => {
      await projects(page, "1440x900");
      const id = IDS[0]!;
      const before = await snapshot(page);
      await page.locator(removeOf(id)).click();
      const acting = page.locator(actingOf(id));
      if (how.startsWith("mouse")) {
        const b = (await acting.boundingBox())!;
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { clickCount: 1 });
        expect(await held(page), "at once").toEqual(IDS.slice(1));
        if (how === "mouse, twice") await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      } else {
        await acting.focus();
        await page.keyboard.press(how);
      }
      await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
      const after = await snapshot(page);
      expect(Object.keys(after.local).filter((k) => k.includes(id)), "no record is left under its id").toEqual([]);
      if (how !== "mouse, twice") expect(after).toEqual(without(before, id));
      else expect(await held(page), "only that one").toEqual(IDS.slice(1));
    });

  for (const how of ["Tab", "Shift+Tab", "a press on the page", "a press on another control"] as const)
    test(`D5 (PDS-AC5, control): leaving by ${how} cancels, and changes nothing`, async ({ page }) => {
      await projects(page, "1440x900");
      const id = IDS[1]!;
      const before = await snapshot(page);
      await page.locator(removeOf(id)).click();
      await expect(page.locator(actingOf(id))).toBeVisible();
      if (how === "a press on the page") await page.locator("#your-projects-h").click();
      else if (how === "a press on another control") await page.getByTestId("new-project-name").click();
      else
        for (let i = 0; i < 3 && (await boxOf(page, actingOf(id))); i++) await page.keyboard.press(how);
      await expect(page.locator(actingOf(id))).toHaveCount(0);
      await expect(page.locator(removeOf(id))).toBeVisible();
      // The focus stays where the person went, not brought back.
      expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? "")).not.toBe(`project-delete-${id}`);
      if (how === "a press on another control") await expect(page.getByTestId("new-project-name")).toBeFocused();
      expectUnchanged(before, await snapshot(page));
    });

  // The question can be the taller, so that its card becomes shorter as it is left and the cards below move up.
  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["320x568", "390x844", "1440x900"])
      test(`D11 ${size} (PDS-AC5, control): a press on another card's control leaves the question, and does what it was aimed at`, async ({ page }) => {
        test.setTimeout(60_000);
        await projects(page, size);
        const [id, other] = [IDS[1]!, IDS[2]!];
        for (const how of ["mouse", "tap"])
          for (const what of ["delete", "duplicate"])
            for (const fy of [0.1, 0.5, 0.9]) {
              const where = `${how}, ${what}, ${fy} of its height`;
              await centred(page, id);
              await page.locator(removeOf(id)).click();
              const aimed = page.getByTestId(`project-${what}-${other}`);
              await aimed.scrollIntoViewIfNeeded();
              const b = (await aimed.boundingBox())!;
              const [x, y] = [b.x + b.width / 2, b.y + b.height * fy];
              if (how === "tap") await page.touchscreen.tap(x, y);
              else {
                await page.mouse.move(x, y);
                await page.mouse.down();
                await page.waitForTimeout(40);
                await page.mouse.up();
              }
              await expect(page.locator(actingOf(id)), where).toHaveCount(0);
              if (what === "delete") {
                await expect(page.locator(actingOf(other)), where).toBeVisible();
                await closed(page, other);
                expect(await held(page), where).toEqual(IDS);
              } else {
                await expect.poll(async () => (await held(page)).length, { message: where, timeout: 2000 }).toBe(4);
                await reseed(page);
              }
            }
      });
  });

  test("D8 (PDS-AC8, control): in a browser that does not focus a pressed button, the removing button still removes", async ({ page }) => {
    // Safari, and Firefox on a Mac: a press on a button takes the focus from what had it, and gives it to no button.
    await page.addInitScript(() =>
      window.addEventListener("mousedown", (e) => {
        if (!(e.target as Element).closest("button")) return;
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
      }),
    );
    await projects(page, "1440x900");
    await page.locator(removeOf(IDS[1]!)).click();
    await page.locator(actingOf(IDS[1]!)).click();
    await expect(page.getByTestId(`project-${IDS[1]}`)).toHaveCount(0);
    expect(await held(page)).toEqual([IDS[0], IDS[2]]);
  });
});

test.describe("The way out", () => {
  for (const how of ["Keep it", "Keep it, by Enter", "Escape"] as const)
    test(`D6 (PDS-AC5, AC6): ${how} cancels, changes nothing, and gives the focus back to Remove`, async ({ page }) => {
      await projects(page, "390x844");
      const id = IDS[1]!;
      const before = await snapshot(page);
      await page.locator(removeOf(id)).click();
      await expect(keep(page, id), "the focus opens on the safe button").toBeFocused();
      if (how === "Keep it") await keep(page, id).click();
      else await page.keyboard.press(how === "Escape" ? "Escape" : "Enter");
      await expect(page.locator(actingOf(id))).toHaveCount(0);
      await expect(page.locator(removeOf(id))).toBeFocused();
      expectUnchanged(before, await snapshot(page));
      // And it can be asked again.
      await page.keyboard.press("Enter");
      await expect(keep(page, id)).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(actingOf(id)), "the removing button is one Shift+Tab away").toBeFocused();
      await expect(page.locator(actingOf(id))).toBeVisible();
      await page.keyboard.press("Escape");
      expectUnchanged(before, await snapshot(page));
    });

  for (const size of ["1280x620", "1440x900"])
    test(`D12 ${size} (PDS-AC6): Remove pressed right under the application bar: the question and both its buttons are in view`, async ({ page }) => {
      await projects(page, size);
      // Enough projects below the first that the page can bring its Remove up to the bar.
      const many = Array.from({ length: 15 }, (_, i) => ({ id: `disposable-${i + 1}`, name: `Disposable ${i + 1}`, description: "" }));
      await reseed(page, many);
      const id = many[0]!.id;
      const bar = await page.evaluate(() => {
        const e = document.querySelector(".af-top")!;
        return { bottom: e.getBoundingClientRect().height, stays: getComputedStyle(e).position === "sticky" };
      });
      expect(bar.stays, "at this size the bar stays in place").toBe(true);
      await scrolled(page, (await boxOf(page, removeOf(id)))!.top + (await page.evaluate(() => window.scrollY)) - bar.bottom - 1);
      const { pressed } = await asked(page, id);
      expect(pressed.top, "Remove was right under the bar").toBeCloseTo(bar.bottom + 1, 0);
      const top = await page.evaluate((q) => document.querySelector(q)!.closest('[role="group"]')?.getBoundingClientRect().top ?? null, actingOf(id));
      const hidden = await page.evaluate((q) => {
        const group = document.querySelector(q)!.closest('[role="group"]');
        if (!group) return ["there is no question"];
        const inner = (e: Element) => { const r = e.getBoundingClientRect(); return [r.top + 2, r.bottom - 2].every((y) => e.contains(document.elementFromPoint(r.left + 4, y))); };
        return [...group.querySelectorAll("p, button")].filter((e) => !inner(e)).map((e) => e.textContent);
      }, actingOf(id));
      expect(hidden, "what of the question is under the bar or out of the window").toEqual([]);
      expect(top! - bar.bottom, "and the page has moved no further than that takes").toBeLessThan(24);
      expect(await held(page)).toEqual(many.map((p) => p.id));
    });

  for (const size of ["320x568", "390x844", "1440x900"])
    test(`D13 ${size} (PDS-AC6): a card becomes taller only by what the question needs beyond its buttons, the page stays, and it is itself again after`, async ({ page }) => {
      await projects(page, size);
      for (const id of IDS) {
        const card = `[data-testid="project-${id}"]`;
        await centred(page, id);
        const height = async (q: string) => { const b = (await boxOf(page, q))!; return b.bottom - b.top; };
        const [before, buttons, at] = [await height(card), await height(`${card} .af-btn-row`), await page.evaluate(() => window.scrollY)];
        await asked(page, id);
        // The browser itself may move the page by as much as the card has grown, to keep what is read in place.
        expect(Math.abs((await page.evaluate(() => window.scrollY)) - at), `${id}: in the middle of the window, the page stays`).toBeLessThanOrEqual((await height(card)) - before + 0.5);
        const question = await height(`${card} [role="group"]`);
        expect((await height(card)) - before, `${id}: by how much it is taller`).toBeLessThanOrEqual(Math.max(0, question - buttons) + 0.5);
        await closed(page, id);
        expect(await height(card), `${id}: as it was`).toBeCloseTo(before, 0);
      }
    });

  for (const size of ["320x568", "390x844", "1440x900"])
    test(`D7 ${size} (PDS-AC7): the question is named and says what is lost; no axe finding, no overflow, targets keep their height`, async ({ page }) => {
      await projects(page, size);
      const id = IDS[1]!;
      const height = (await page.locator(removeOf(id)).boundingBox())!.height;
      await page.locator(removeOf(id)).click();
      const group = page.getByTestId(`project-${id}`).getByRole("group", { name: /Remove “Disposable B”/ });
      await expect(group).toBeVisible();
      await expect(group).toContainText(/undone/);
      for (const other of ["build", "rename", "duplicate", "export", "delete"]) await expect(page.getByTestId(`project-${other}-${id}`), "the card's own buttons are not under it").toBeHidden();
      for (const b of [page.locator(actingOf(id)), keep(page, id)]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(height - 0.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      const found = await new AxeBuilder({ page }).withTags(TAGS).include(`[data-testid="project-${id}"]`).analyze();
      expect(found.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
});

test("D10 (PDS-AC2, AC4, AC10): a project made by hand, with a kept screen: pressed twice it is all still there; then removed on purpose", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await newProject(page, "shadcn", "Made by hand");
  const kept = await buildAndAccept(page, "destructive-action", "a confirmation for deleting a project");
  await page.getByTestId("nav-projects").click();
  const card = page.getByTestId("projects-grid").locator(".af-card").filter({ hasText: "Made by hand" });
  const id = (await card.getAttribute("data-testid"))!.replace("project-", "");
  const before = await snapshot(page);
  expect(before.local[`composer.project.examples.${id}`]).toContain(kept);
  await centred(page, id);
  const p = (await boxOf(page, removeOf(id)))!;
  await page.mouse.dblclick((p.left + p.right) / 2, (p.top + p.bottom) / 2);
  await page.waitForTimeout(80);
  expectUnchanged(before, await snapshot(page));
  await page.reload();
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-build-${id}`).click();
  await expect(page.getByTestId("project-context")).toContainText("Made by hand");
  await page.getByTestId("nav-surfaces").click();
  await expect(page.getByTestId(`scenario-${kept}`)).toBeVisible();
  await page.getByTestId("nav-projects").click();
  await page.locator(removeOf(id)).click();
  await page.locator(actingOf(id)).click();
  await expect(page.getByTestId("projects-empty")).toBeVisible();
  const after = await snapshot(page);
  expect(Object.entries(after.local).filter(([k, v]) => k.includes(id) || v.includes(id))).toEqual([]);
});
