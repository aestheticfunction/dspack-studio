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
 * The independent review's F-1 (the record's sections 17 to 20). Written before that correction, against 172449a (failing first):
 *   - D15 (PDS-AC13)     Ten presses at one place with Remove 0 to 48 px below the application bar: each reaches Remove, the question or
 *                        nothing pressable, and the data is unchanged. D16 (AC14) The same on a page pinched larger.
 *   - D19 (PDS-AC13)     Six taps at one place in the gap above Remove, with motion as most people have it (the suites ask for less).
 *   - D17 (PDS-AC15)     A cancel puts the page back where it was when Remove was pressed; not once the person has moved on.
 *   - D18 (PDS-AC6)      Control: asked near the top of what a pinched page shows, the question is brought into what is seen, no further.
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

/**
 * F-1 of the independent review. Asking can move the page, to bring the question into view. Were the page left there when the question is
 * cancelled, the third press at one place would reach what had come into it: Duplicate, or Export.
 */
test.describe("F-1: pressed again and again at one place, Remove duplicates and exports nothing", () => {
  const FIVE = [...PROJECTS, { id: "disposable-d", name: "Disposable D with a longer name than the others have", description: "" }, { id: "disposable-e", name: "Disposable E", description: "Last." }];

  /** Every control that a click reaches from now on, but `id`'s Remove, its question's words and "Keep it". */
  const watched = (page: Page, id: string) =>
    page.evaluate((q) => {
      const w = window as unknown as { __other: string[]; __clicks: number };
      const first = !w.__other;
      w.__other = [];
      w.__clicks = 0;
      (w as unknown as { __id: string }).__id = q;
      if (!first) return;
      document.addEventListener(
        "click",
        (e) => {
          w.__clicks++;
          const c = (e.target as Element).closest?.("button, a, input, textarea, select");
          if (!c || c.matches((w as unknown as { __id: string }).__id) || (c.closest('[role="group"]') && c.textContent === "Keep it")) return;
          w.__other.push(c.getAttribute("data-testid") ?? c.textContent ?? c.tagName);
        },
        true,
      );
    }, removeOf(id));
  const reached = (page: Page) => page.evaluate(() => { const w = window as unknown as { __other: string[]; __clicks: number }; return { other: w.__other, clicks: w.__clicks }; });

  /** `times` presses at one place, then what they reached and whether anything stored differs. Null when all is as it was. */
  async function again(page: Page, id: string, before: Snapshot, times: number, press: () => Promise<void>) {
    await watched(page, id);
    for (let n = 0; n < times; n++) {
      await press();
      await frames(page);
    }
    const { other, clicks } = await reached(page);
    const same = JSON.stringify(await snapshot(page)) === JSON.stringify(before);
    expect(await held(page), "no project is removed").toEqual(expect.arrayContaining(FIVE.map((p) => p.id)));
    expect(clicks, "the presses are presses").toBeGreaterThan(2);
    return other.length || !same ? { reached: [...new Set(other)], unchanged: same } : null;
  }

  test.describe("emulated touch", () => {
    test.use({ hasTouch: true });
    for (const size of ["280x653", "360x640", "412x915", "600x960", "640x360", "844x390", "1024x480", "1024x768"])
      for (const [how, radius] of [["a finger-wide tap", REACH], ["a narrow tap", 1], ["the mouse", 0]] as const) {
        // By mouse the second press meets the question's words, and nothing further happens: a control, at two sizes.
        if (how === "the mouse" && size !== "844x390" && size !== "1024x768") continue;
        test(`D15 ${size}, ${how} (PDS-AC13): ten presses at one place, with Remove 0 to 48 px below the application bar`, async ({ page }) => {
          test.setTimeout(120_000);
          await projects(page, size);
          await reseed(page, FIVE);
          let before = await snapshot(page);
          const bar = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
          const wrong: unknown[] = [];
          let tried = 0;
          for (const id of radius === REACH ? [FIVE[0]!.id, FIVE[1]!.id] : [FIVE[1]!.id])
            for (let below = 0; below <= 48; below += 3) {
              await scrolled(page, (await boxOf(page, removeOf(id)))!.top + (await page.evaluate(() => window.scrollY)) - bar - below);
              const p = (await boxOf(page, removeOf(id)))!;
              if (Math.abs(p.top - bar - below) > 1.5) continue; // the page ends before it can bring Remove there
              const [x, y] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
              const found = await again(page, id, before, 10, () => (radius ? tapped(page, x, y, radius) : page.mouse.click(x, y)));
              tried++;
              if (found) {
                wrong.push({ id, below, ...found });
                await reseed(page, FIVE);
                before = await snapshot(page);
              } else await closed(page, id);
            }
          note({ p: "D15", size, how, tried, wrong });
          expect(tried, "Remove was brought to several places").toBeGreaterThan(12);
          expect(wrong, "where a press reached another control, or something stored changed").toEqual([]);
        });
      }
  });

  test.describe("emulated touch, with motion", () => {
    test.use({ hasTouch: true, contextOptions: { reducedMotion: "no-preference" } });
    // In the 8 px between Remove and the row above it the browser gives a tap to whichever button is nearer. What moves the card by 2 px moves that choice:
    // a card that lifts under the pointer is lifted for one tap and at rest for the next. The suites ask for less motion, so that nothing lifts; most people do not.
    for (const size of ["390x844", "600x960", "768x1024", "1024x768"])
      test(`D19 ${size} (PDS-AC13): six taps at one place, just above Remove and nearly as near to the button there`, async ({ page }) => {
        test.setTimeout(150_000);
        await projects(page, size);
        await reseed(page, FIVE);
        let before = await snapshot(page);
        const wrong: unknown[] = [];
        let tried = 0;
        for (const id of [FIVE[1]!.id, FIVE[3]!.id])
          for (const across of [0, 14])
            for (let up = 1; up <= 6; up++) {
              await page.mouse.move(1, 1);
              await centred(page, id);
              await page.waitForTimeout(200);
              const p = (await boxOf(page, removeOf(id)))!;
              await page.mouse.move(p.right - 4, p.top - 60); // over the card, as an earlier tap on it leaves things
              await page.waitForTimeout(200);
              const tap = () => tapped(page, p.left + across, p.top - up, REACH);
              await tap();
              await frames(page);
              // Given to the button above from the first, it is not a press on Remove.
              const found = (await page.locator(actingOf(id)).isVisible())
                ? await again(page, id, before, 5, async () => {
                    await tap();
                    await page.waitForTimeout(300);
                  })
                : undefined;
              if (found !== undefined) tried++;
              if (found) wrong.push({ id, across, up, ...found });
              if (found === null) await closed(page, id);
              else {
                await reseed(page, FIVE);
                before = await snapshot(page);
              }
            }
        note({ p: "D19", size, tried, wrong });
        expect(tried, "taps there that Remove was given").toBeGreaterThan(5);
        expect(wrong, "where a press reached another control, or something stored changed").toEqual([]);
      });
  });

  /** What is seen of a page pinched larger, in the page's pixels. */
  const seen = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop }; });
  /** Remove at a part of the way across and down what is seen, as nearly as the page's ends allow: its box there. */
  async function placed(page: Page, id: string, across: number, down: number) {
    await centred(page, id);
    const r = (await boxOf(page, removeOf(id)))!, v = await seen(page), y = await page.evaluate(() => window.scrollY);
    const left = Math.max(0, r.left - across * (v.w - (r.right - r.left))), top = r.top + y - down * (v.h - (r.bottom - r.top));
    await page.evaluate(
      ([l, t, w, h]) => {
        const mark = document.createElement("i");
        mark.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;scroll-margin-top:-${getComputedStyle(document.documentElement).scrollPaddingTop}`;
        document.body.append(mark);
        mark.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior });
        mark.remove();
      },
      [left, top, v.w - 1, v.h - 1] as const,
    );
    await frames(page);
    return { was: await seen(page), p: (await boxOf(page, removeOf(id)))! };
  }

  test.describe("emulated touch, the page pinched larger", () => {
    test.use({ hasTouch: true, isMobile: true });
    for (const [size, scale] of [["1024x768", 2], ["1024x768", 3], ["844x390", 2], ["768x1024", 2.5], ["390x844", 2]] as const)
      test(`D16 ${size} pinched to ${scale} (PDS-AC14): ten taps at one place, wherever Remove is in what is seen`, async ({ page }) => {
        test.setTimeout(120_000);
        await projects(page, size);
        const cdp = await page.context().newCDPSession(page);
        const fresh = async () => {
          await reseed(page, FIVE);
          await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
          return snapshot(page);
        };
        let before = await fresh();
        const wrong: unknown[] = [];
        let tried = 0;
        for (const [id, places] of [[FIVE[0]!.id, [0.1, 0.5]], [FIVE[1]!.id, [0.5]]] as const)
          for (const across of places)
            for (const down of [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.5, 1]) {
              const { was, p } = await placed(page, id, across, down);
              const [x, y] = [(p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y];
              if (!(x > 0 && x < was.w && y > 0 && y < was.h)) continue;
              const under = await page.evaluate(([q, a, b]) => document.querySelector(q)!.contains(document.elementFromPoint(a, b)), [removeOf(id), x + was.x, y + was.y] as const);
              if (!under) continue; // the application bar is over it there
              const found = await again(page, id, before, 10, () => tapped(page, x, y, REACH / scale));
              tried++;
              if (found) {
                wrong.push({ id, across, down, ...found });
                before = await fresh();
              } else await closed(page, id);
            }
        note({ p: "D16", size, scale, tried, wrong });
        expect(tried, "Remove was brought to several places").toBeGreaterThan(12);
        expect(wrong, "where a tap reached another control, or something stored changed").toEqual([]);
      });

    for (const [size, scale] of [["1024x768", 2], ["844x390", 2], ["390x844", 2]] as const)
      test(`D17 ${size} pinched to ${scale} (PDS-AC15): once a finger has drawn the page elsewhere, a cancel leaves it there`, async ({ page }) => {
        await projects(page, size);
        await reseed(page, FIVE);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
        /** One finger drawn across the screen, in the page's pixels, and at rest before it is lifted. One direction at a time: the browser keeps to one. */
        const drawn = async (dx: number, dy: number) => {
          const v = await seen(page), [x, y] = [v.w / 2 - dx / 2, v.h / 2 - dy / 2];
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
          for (let i = 1; i <= 12; i++) {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12, id: 1 }] });
            await page.waitForTimeout(16);
          }
          await page.waitForTimeout(150);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await frames(page, 4);
        };
        const height = (id: string) => page.evaluate((q) => document.querySelector(q)!.closest(".af-btn-row")!.parentElement!.getBoundingClientRect().height, removeOf(id));
        for (const { id } of FIVE.slice(0, 2)) {
          const { was, p } = await placed(page, id, 0.5, 0);
          await tapped(page, (p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y, 1);
          await expect(page.locator(actingOf(id))).toBeVisible();
          await frames(page);
          const asking = await seen(page);
          // Towards the page's middle, so that there is room, and up or down by less than takes Remove out of what is seen.
          await drawn((p.left > page.viewportSize()!.width / 2 ? 1 : -1) * was.w * 0.7, 0);
          await drawn(0, 30);
          const [moved, tall] = [await seen(page), await height(id)];
          expect(Math.abs(moved.left - asking.left), `${id}: drawn sideways`).toBeGreaterThan(30);
          expect(Math.abs(moved.top - asking.top), `${id}: and up or down`).toBeGreaterThan(9);
          await page.keyboard.press("Escape");
          await expect(page.locator(removeOf(id))).toBeFocused();
          await frames(page, 4);
          const now = await seen(page), shrunk = tall - (await height(id));
          note({ p: "D17d", size, id, asking: was.top - asking.top, drawn: [asking.left - moved.left, asking.top - moved.top], after: [now.left - moved.left, now.top - moved.top], shrunk });
          expect(now.left - moved.left, `${id}: by how much the cancel moved it sideways`).toBeCloseTo(0, 0);
          // The browser itself may move the page by as much as the card is now less.
          expect(Math.abs(now.top - moved.top), `${id}: and up or down`).toBeLessThanOrEqual(shrunk + 0.5);
        }
      });

    for (const [size, scale] of [["1024x768", 2], ["844x390", 2], ["768x1024", 2.5]] as const)
      test(`D18 ${size} pinched to ${scale} (PDS-AC6, control): asked near the top of what is seen, the question is brought into what is seen, and no further`, async ({ page }) => {
        await projects(page, size);
        await reseed(page, FIVE);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
        const id = FIVE[0]!.id;
        for (const down of [0, 0.05]) {
          const { was, p } = await placed(page, id, 0.5, down);
          await tapped(page, (p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y, 1);
          await expect(page.locator(actingOf(id))).toBeVisible();
          await frames(page);
          const now = await seen(page), question = (await boxOf(page, `[data-testid="project-${id}"] [role="group"]`))!;
          expect(was.top - now.top, `Remove ${down} down: it was cut off, so the page has moved`).toBeGreaterThan(9);
          expect(Math.abs(question.top - now.y), `Remove ${down} down: the question's top is at the top of what is seen`).toBeLessThanOrEqual(2);
          await closed(page, id);
        }
      });
  });

  test.describe("the page itself", () => {
    const barOf = (page: Page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    /** The page scrolls smoothly: until it has come to rest. */
    const settled = (page: Page) =>
      expect.poll(async () => { const a = await page.evaluate(() => window.scrollY); await page.waitForTimeout(120); return (await page.evaluate(() => window.scrollY)) - a; }).toBe(0);
    /** Remove 18 px below the bar's foot, asked: where it was on the screen, and by how much asking moved the page. */
    async function askedUnderTheBar(page: Page, id: string) {
      await scrolled(page, (await boxOf(page, removeOf(id)))!.top + (await page.evaluate(() => window.scrollY)) - (await barOf(page)) - 18);
      const at = await page.evaluate(() => window.scrollY);
      const { pressed } = await asked(page, id);
      const moved = Math.abs((await page.evaluate(() => window.scrollY)) - at);
      expect(moved, "asking moved the page").toBeGreaterThan(9);
      return { pressed, moved };
    }

    for (const how of ["Keep it", "Escape", "Enter", "a press on the bare page"] as const)
      test(`D17 (PDS-AC15): cancelled by ${how}, Remove stands again where it was pressed`, async ({ page }) => {
        for (const size of ["1024x768", "412x915"]) {
          await projects(page, size);
          await reseed(page, FIVE);
          const id = FIVE[0]!.id;
          const { pressed } = await askedUnderTheBar(page, id);
          if (how === "Keep it") await keep(page, id).click();
          else if (how === "a press on the bare page") await page.mouse.click(2, 300);
          else await page.keyboard.press(how);
          await expect(page.locator(actingOf(id))).toHaveCount(0);
          await frames(page);
          expect((await boxOf(page, removeOf(id)))!.top - pressed.top, `${size}: how far Remove is from where it was pressed`).toBeCloseTo(0, -0.7);
          if (how !== "a press on the bare page") await expect(page.locator(removeOf(id))).toBeFocused();
        }
      });

    for (const size of ["390x844", "844x390", "1024x768", "1440x900"])
      test(`D17 ${size} (PDS-AC15, control): in the middle of the window, where asking need not move the page, Remove stands again where it was pressed`, async ({ page }) => {
        await projects(page, size);
        await reseed(page, FIVE);
        for (const { id } of FIVE.slice(0, 3))
          for (const how of ["Keep it", "Escape"]) {
            await centred(page, id);
            const { pressed } = await asked(page, id);
            await frames(page, 4);
            if (how === "Escape") await page.keyboard.press("Escape");
            else await keep(page, id).click();
            await expect(page.locator(removeOf(id))).toBeFocused();
            await frames(page, 4);
            expect(Math.abs((await boxOf(page, removeOf(id)))!.top - pressed.top), `${id}, ${how}: how far Remove is from where it was pressed`).toBeLessThanOrEqual(2.5);
          }
      });

    test("D17 (PDS-AC15, control): once the person has scrolled, the page is theirs, and Remove is in view with the focus", async ({ page }) => {
      const id = FIVE[0]!.id;
      for (const [size, by] of [["1024x768", -150], ["390x844", 900], ["390x844", -900]] as const) {
        await projects(page, size);
        await reseed(page, FIVE);
        await askedUnderTheBar(page, id);
        await page.mouse.wheel(0, by);
        await settled(page);
        const at = await page.evaluate(() => window.scrollY), bar = await barOf(page), foot = page.viewportSize()!.height;
        const question = (await boxOf(page, `[data-testid="project-${id}"] [role="group"]`))!;
        const away = question.bottom < bar || question.top > foot;
        expect(away, `${size}, scrolled by ${by}: whether the question has gone out of the window`).toBe(Math.abs(by) === 900);
        await page.keyboard.press("Escape");
        await expect(page.locator(removeOf(id))).toBeFocused();
        await frames(page);
        const b = (await boxOf(page, removeOf(id)))!;
        expect(b.top, `${size}, scrolled by ${by}: clear of the bar`).toBeGreaterThanOrEqual(bar - 8.5);
        expect(b.bottom, `${size}, scrolled by ${by}: in the window`).toBeLessThanOrEqual(foot + 0.5);
        // Where it was still in view the page stays, but for what the card itself has shrunk by.
        if (!away) expect(Math.abs((await page.evaluate(() => window.scrollY)) - at), "the page stays").toBeLessThanOrEqual(32);
      }
    });

    for (const how of ["Tab", "a press on another card's Export"] as const)
      test(`D17 (PDS-AC15, control): left by ${how}, the page is not moved from under what the person has gone to`, async ({ page }) => {
        await projects(page, "1024x768");
        await reseed(page, FIVE);
        const id = FIVE[0]!.id;
        const { moved } = await askedUnderTheBar(page, id);
        // The place of the card's buttons, which the question makes taller.
        const height = () => page.evaluate((q) => document.querySelector(q)!.closest(".af-btn-row")!.parentElement!.getBoundingClientRect().height, removeOf(id));
        const y = () => page.evaluate(() => window.scrollY);
        // Up to the moment it is left: the browser has then brought into view what the person goes to.
        const other = page.getByTestId(`project-export-${FIVE[1]!.id}`);
        if (how === "Tab") await page.keyboard.down("Tab");
        else await other.hover();
        await settled(page);
        const [at, tall] = [await y(), await height()];
        if (how === "Tab") await page.keyboard.up("Tab");
        else await Promise.all([page.waitForEvent("download"), page.mouse.down().then(() => page.mouse.up())]);
        await expect(page.locator(actingOf(id))).toHaveCount(0);
        await frames(page);
        // The browser itself may move the page by as much as that is now less.
        const shrunk = tall - (await height());
        expect(shrunk, "little enough to tell it from being put back").toBeLessThan(moved);
        expect(Math.abs((await y()) - at), "how far leaving moved the page").toBeLessThanOrEqual(shrunk + 0.5);
      });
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
