/**
 * Production Journey Deletion Safety, PJS-1 (docs/repositioning/d1-publication/functional/JOURNEY-DELETION-SAFETY.md; A6-DECISIONS.md
 * section 36), on the default artifact, the one production serves. CS-5: in Preview, "delete" removed a journey on one press. Now it asks, in
 * place. Written before the correction, against application code identical to main at 2cbb171 (failing first).
 *
 *   - J1 (PJS-AC1)        One press, tap, Enter or Space asks; no journey is removed and nothing stored changes.
 *   - J2 (PJS-AC3)        From 280 to 2560 px, with the text enlarged, on a page shown at half and twice its size: "Delete it" is 36 px or
 *                         more to the side of the pressed place, and "Keep it" is that place.
 *   - J3 (PJS-AC2)        Pressed two to ten times for real, by mouse, tap and a 16 px contact, inside every edge and up to 15 px outside, 0 to
 *                         350 ms apart, near the top and the foot of the window, with another journey's editor open below.
 *   - J4 (PJS-AC2)        Enter and Space twice and more, Enter held.
 *   - J5 (PJS-AC4)        The page pinched larger: the same, and asking never moves what is seen sideways. Where "Delete it" is outside what is
 *                         seen, words say where it is, and it can be reached.
 *   - J6 (PJS-AC5)        "Keep it" and Escape: everything stored, the step shown, an open editor with what is typed in it, the focus and the
 *                         page's place are as they were; the page stays where the person has moved it, sideways included.
 *   - J7 (PJS-AC6)        Control: aimed at, "Delete it" removes that journey at once, and only that. J8 (AC7) pressed on and on, nothing more.
 *   - J9 (PJS-AC8)        What it says, whom it warns, role, name, description, target height, axe, no overflow.
 *   - J10 (PJS-D7)        One question at a time: another journey, a surface, another project.
 *   - J11 (PJS-AC5, AC6)  The whole of it on a journey made by hand over a kept screen, which stays.
 *
 * The suites ask for reduced motion; the presses here are made with motion as most people have it as well. A disposable project in a fresh
 * browser profile, on loopback. This file is in the suite of the local artifact only: it removes journeys, which is never done to a deployed
 * site. Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { LAST_KEY, PROJECTS_KEY, expectUnchanged, snapshot, type Snapshot } from "./a6a";
import { buildAndAccept, newProject } from "./support/composer-browser";
import { goToView } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
test.beforeEach(({ baseURL }) => {
  expect(baseURL, "a local artifact only").toMatch(/^http:\/\/(localhost|127\.0\.0\.1):/);
});

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** More than twice the furthest this browser moves a tap (16 px): one repeated tap cannot reach both (CONFIRMATION-SAFETY.md, section 5). */
const CLEAR = 36;
const REACH = 16;
/** Evidence runs only: each case's observations as JSON lines. */
const note = (o: Record<string, unknown>) => {
  if (process.env.PJS_OBS) appendFileSync(process.env.PJS_OBS, JSON.stringify(o) + "\n");
};

const PROJECT = "disposable-journeys";
const FLOWS_KEY = `composer.project.flows.${PROJECT}`;
const step = (id: string, title: string, surfaceId: string, more: Record<string, unknown> = {}) => ({ id: `step.${id}`, title, surfaceId, ...more });
const [ORDER, ACCOUNT] = ["ex.order-detail-summary", "ex.delete-account-confirmation"];
const CHECKOUT = {
  id: "flow.checkout",
  name: "Checkout",
  steps: [step("review", "Review the order", ORDER, { advanceOn: ["continue"] }), step("account", "Delete the account", ACCOUNT), step("thanks", "Say thank you", "")],
  description: "Pay for an order.", // in the order the project stores it
};
const RETURNS = { id: "flow.returns", name: "Returns", steps: [step("one", "Delete the account", ACCOUNT, { terminal: true })] };
const LONG = {
  id: "flow.long",
  name: "Return a damaged order, choose a refund or a replacement, and follow the parcel until it is back at the warehouse",
  steps: [step("a", "Choose the order that arrived damaged", ORDER), step("b", "Say what is wrong with it", ORDER), step("c", "Choose a refund or a replacement", ACCOUNT), step("d", "Print the label", ""), step("e", "Done", "", { terminal: true })],
};
const EMPTY = { id: "flow.empty", name: "Empty", steps: [] };
const JOURNEYS = [CHECKOUT, RETURNS, LONG, EMPTY];
type Journey = { id: string; name: string; steps: unknown[] };

const deleteOf = (id: string) => `[data-testid="flow-delete-${id}"]`;
const actingOf = (id: string) => `[data-testid="flow-delete-confirm-${id}"]`;
const question = (page: Page, name: string) => page.getByRole("group", { name: `Delete “${name}”?`, exact: true });
const keep = (page: Page) => page.getByRole("button", { name: "Keep it" });

/** Preview, in any of the three builds; the Flows entry, which opens the same view on its first journey, only where there is one. */
async function toPreview(page: Page, view: "preview" | "flows" = "preview") {
  await expect(page.getByTestId("nav-build")).toBeVisible();
  if (view === "flows" && (await page.getByTestId("nav-flows").count())) await page.getByTestId("nav-flows").click();
  else await goToView(page, "nav-preview");
  await expect(page.getByTestId("preview-flows")).toBeVisible();
}
async function seed(page: Page, journeys: Journey[] = JOURNEYS, view: "preview" | "flows" = "preview") {
  await page.evaluate(
    ([id, js, projects, last]) => {
      localStorage.clear();
      const at = Date.now() - 1_000_000;
      const other = { id: "disposable-other", name: "Another", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: at, updatedAt: at, lastOpenedAt: at };
      localStorage.setItem(projects, JSON.stringify([{ ...other, id, name: "Disposable", lastOpenedAt: at + 1 }, other]));
      localStorage.setItem(last, id);
      localStorage.setItem(`composer.project.flows.${id}`, js);
      localStorage.setItem("composer.project.flows.disposable-other", JSON.stringify([{ id: "flow.other", name: "Not this one", steps: [] }]));
    },
    [PROJECT, JSON.stringify(journeys), PROJECTS_KEY, LAST_KEY] as const,
  );
  await page.reload();
  await toPreview(page, view);
  await page.evaluate(() => {
    // Every press that arrives, by the control it reached ("-": none).
    const hits: string[] = ((window as unknown as { hits: string[] }).hits = []);
    document.addEventListener("click", (e) => {
      const c = (e.target as Element).closest("button, a, input, select, textarea, summary, label");
      hits.push(c ? (c.getAttribute("data-testid") ?? c.textContent!.trim()) : "-");
    }, true);
    return document.fonts.ready.then(() => undefined);
  });
}
async function open(page: Page, size: string, journeys: Journey[] = JOURNEYS, view: "preview" | "flows" = "preview") {
  const [width, height] = size.split("x").map(Number);
  await page.setViewportSize({ width: width!, height: height! });
  await page.goto("/");
  await seed(page, journeys, view);
}
const pick = (page: Page, id: string) => page.getByTestId(`flow-${id}`).click();
const hits = (page: Page) => page.evaluate(() => (window as unknown as { hits: string[] }).hits.splice(0));
const held = (page: Page) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? "[]") as Array<{ id: string }>).map((f) => f.id), FLOWS_KEY);
const frames = (page: Page, n = 3) =>
  page.evaluate((k) => new Promise<void>((done) => {
    const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(k);
  }), n);
interface Box { left: number; right: number; top: number; bottom: number }
/** The element's box in the window, or null when it is absent or not shown. */
const boxOf = (page: Page, q: string): Promise<Box | null> =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e || getComputedStyle(e).visibility === "hidden") return null;
    const r = e.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  }, q);
const sideways = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right);
const seen = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop }; });
/** "delete" brought to a part of the way across and down what is seen, as nearly as the page's ends allow, and clear of the application bar: its box there, and what is seen. */
async function placed(page: Page, id: string, across: number, down: number) {
  const r = (await boxOf(page, deleteOf(id)))!, v = await seen(page), [sx, sy, wide, bar] = await page.evaluate(() => [window.scrollX, window.scrollY, document.documentElement.clientWidth, parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0] as const);
  await page.evaluate(
    ([l, t, w, h]) => {
      const mark = document.createElement("i");
      mark.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;scroll-margin-top:-${getComputedStyle(document.documentElement).scrollPaddingTop}`;
      document.body.append(mark);
      mark.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior });
      mark.remove();
    },
    [Math.max(0, Math.min(r.left + sx - across * (v.w - (r.right - r.left)), wide - v.w)), Math.max(0, r.top + sy - Math.max(down * (v.h - (r.bottom - r.top)), page.viewportSize()!.height - v.h > 1 ? 0 : bar + 2)), v.w - 1, v.h - 1] as const,
  );
  await frames(page);
  return { was: await seen(page), p: (await boxOf(page, deleteOf(id)))! };
}
/** One tap, in the place given from the corner of what is seen: Playwright's own contact, or one of the given radius. */
async function tapped(page: Page, x: number, y: number, radius = 1, hold = 0) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
  if (hold) await page.waitForTimeout(hold);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
/** Another journey's editor open under the rows, with something typed in it, and this journey chosen. */
async function withEditorOf(page: Page, other: string, id: string) {
  await pick(page, other);
  await page.getByTestId(`flow-edit-${other}`).click();
  await page.getByTestId("flow-name").fill("Typed, and not saved");
  await pick(page, id);
}
/** What presses reached, from the first that reached "delete" on, but "delete" itself, "Keep it" and no control at all. */
const elsewhere = (reached: string[], id: string) => (reached.includes(`flow-delete-${id}`) ? reached.slice(reached.indexOf(`flow-delete-${id}`)) : []).filter((h) => h !== "-" && h !== `flow-delete-${id}` && !/^keep it$/i.test(h) && h !== `flow-keep-${id}`);
/** Where a press may fall on a control's box: inside every edge and up to 15 px outside. */
const edges = (p: Box) => {
  const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
  return [[cx, cy], [p.left + 1, cy], [p.right - 1, cy], [cx, p.top + 1], [cx, p.bottom - 1], [p.left - 6, cy], [p.right + 6, cy], [cx, p.bottom + 6], [p.left - 15, cy], [cx, p.bottom + 15], [p.left - 10, p.bottom + 10]] as const;
};
/** Asked: the journey is still listed, and "Delete it" is offered. */
const asks = async (page: Page, id: string) => {
  await frames(page);
  await expect(page.getByTestId(`flow-${id}`), "the journey pressed once is still there").toHaveCount(1);
  await expect(page.locator(actingOf(id))).toBeVisible();
  await frames(page);
};
const stored = (js: Journey[]) => JSON.stringify(js);
const expectOnlyDeleted = (before: Snapshot, after: Snapshot, left: Journey[]) => {
  const local: Record<string, string> = { ...before.local, [FLOWS_KEY]: stored(left) };
  if (left.length === 0) delete local[FLOWS_KEY];
  expect(after.local, "the project's journeys, and no other record").toEqual(local);
  expect(after.idb).toEqual(before.idb);
};

const SIZES = ["280x653", "320x568", "390x844", "640x360", "844x390", "768x1024", "1440x900"];

test.describe("CS-5: a journey is deleted only by a second, different action", () => {
  for (const how of ["mouse", "tap", "Enter", "Space"] as const)
    test.describe(() => {
      test.use({ hasTouch: how === "tap" });
      test(`J1 ${how} (PJS-AC1): one activation asks, and deletes nothing`, async ({ page }) => {
        for (const size of ["280x653", "1440x900"]) {
          await open(page, size);
          const before = await snapshot(page);
          for (const j of JOURNEYS) {
            await pick(page, j.id);
            const control = page.locator(deleteOf(j.id));
            if (how === "mouse") await control.click();
            else if (how === "tap") await control.tap();
            else await control.press(how);
            await asks(page, j.id);
            await expect(question(page, j.name)).toBeVisible();
            await expect(page.locator(deleteOf(j.id))).toBeHidden();
            await expect(keep(page)).toBeFocused();
            expectUnchanged(before, await snapshot(page));
            await page.keyboard.press("Escape");
          }
        }
      });
    });

  test("J2 every window width from 280 to 2560 px (PJS-AC3): never under or near the pressed place, which holds the safe choice", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, "280x800");
    const near: Array<{ width: number; id: string; aside: number }> = [];
    for (const j of [CHECKOUT, LONG]) {
      await pick(page, j.id);
      for (let width = 280; width <= 2560; width += width < 1200 ? 40 : 160) {
        await page.setViewportSize({ width, height: 800 });
        const pressed = (await boxOf(page, deleteOf(j.id)))!;
        await page.locator(deleteOf(j.id)).click();
        await asks(page, j.id);
        const [acting, safe] = [(await boxOf(page, actingOf(j.id)))!, (await keep(page).boundingBox())!];
        near.push({ width, id: j.id, aside: Math.round(sideways(pressed, acting) * 10) / 10 });
        expect([safe.x, safe.width, safe.height].map(Math.round), `${width}: "Keep it" is the pressed place`).toEqual([pressed.left, pressed.right - pressed.left, pressed.bottom - pressed.top].map(Math.round));
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}: nothing overflows`).toBeLessThanOrEqual(0);
        await page.keyboard.press("Escape");
      }
    }
    note({ p: "J2w", least: near.reduce((a, b) => (b.aside < a.aside ? b : a)) });
    expect(near.filter((n) => n.aside < CLEAR), `widths at which it stands less than ${CLEAR} px to the side`).toEqual([]);
  });

  for (const [what, size, css] of [
    ["the text at 130%", "280x653", ".st-btn { font-size: 15.6px !important } p, strong, span { font-size: 18px !important }"],
    ["the text at 150%", "320x568", ".st-btn { font-size: 18px !important } p, strong, span { font-size: 21px !important }"],
    ["the text at 200%", "390x844", ".st-btn { font-size: 24px !important } p, strong, span { font-size: 28px !important }"],
    ["the text at 200%", "1440x900", ".st-btn { font-size: 24px !important } p, strong, span { font-size: 28px !important }"],
    ["the page at half its size", "1440x900", "html { zoom: 0.5 }"],
    ["the page at twice its size", "1440x900", "html { zoom: 2 }"],
  ] as const)
    test(`J2 ${size}, ${what} (PJS-AC2, AC3)`, async ({ page }) => {
      await open(page, size);
      await page.addStyleTag({ content: css });
      const before = await snapshot(page);
      for (const j of JOURNEYS) {
        await pick(page, j.id);
        const pressed = (await boxOf(page, deleteOf(j.id)))!;
        await page.locator(deleteOf(j.id)).click();
        await asks(page, j.id);
        expect(sideways(pressed, (await boxOf(page, actingOf(j.id)))!), `${j.name}: to the side`).toBeGreaterThanOrEqual(CLEAR - 0.05);
        await page.keyboard.press("Escape");
        await hits(page);
        const { p } = await placed(page, j.id, 0, 0.6);
        for (let i = 0; i < 3; i++) await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        expect(elsewhere(await hits(page), j.id), j.name).toEqual([]);
        if (await boxOf(page, actingOf(j.id))) await keep(page).press("Escape");
      }
      expectUnchanged(before, await snapshot(page));
    });

  for (const motion of ["no-preference", "reduce"] as const)
    for (const [i, size] of SIZES.entries())
      if (motion === "no-preference" || i % 3 === 0)
        test.describe(() => {
          test.use({ hasTouch: true, contextOptions: { reducedMotion: motion } });
          test(`J3 ${size}, ${motion === "reduce" ? "reduced" : "normal"} motion (PJS-AC2): pressed again and again at the first place`, async ({ page }) => {
            test.setTimeout(180_000);
            await open(page, size);
            await withEditorOf(page, RETURNS.id, LONG.id);
            const before = await snapshot(page);
            const wrong: unknown[] = [];
            let [tried, asked] = [0, 0];
            for (const down of [0.02, 0.3, 0.7, 0.98]) {
              const { p } = await placed(page, LONG.id, 0, down);
              await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
              await asks(page, LONG.id);
              const [safe, acting] = [(await boxOf(page, `[data-testid="flow-keep-${LONG.id}"]`))!, (await boxOf(page, actingOf(LONG.id)))!];
              expect(Math.max(Math.abs(safe.left - p.left), Math.abs(safe.top - p.top), Math.abs(safe.right - p.right), Math.abs(safe.bottom - p.bottom)), `${down}: "Keep it" stands where "delete" was pressed`).toBeLessThan(1);
              const [bar, foot] = await page.evaluate(() => [parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0, window.innerHeight] as const);
              if (Number(size.split("x")[1]) > 400) expect(acting.top >= bar - 1 && acting.bottom <= foot + 1, `${down}: "Delete it" is in view`).toBe(true);
              await page.keyboard.press("Escape");
            }
            for (const [n, gap] of [[2, 0], [3, 30], [6, 0], [10, 60], [3, 350]] as const)
              for (const by of ["mouse", "tap", "wide"] as const) {
                const down = [0.02, 0.5, 0.98][tried % 3]!;
                const { was, p } = await placed(page, LONG.id, 0, down);
                const at = edges(p)[(tried * 4) % edges(p).length]!;
                const [x, y] = [Math.min(Math.max(at[0], 1), was.w - 1), Math.min(Math.max(at[1], 1), was.h - 1)];
                await hits(page);
                for (let press = 0; press < n; press++) {
                  if (press && gap) await page.waitForTimeout(gap);
                  if (by === "mouse") await page.mouse.click(x, y);
                  else await tapped(page, x, y, by === "wide" ? REACH : 1, gap ? 40 : 0);
                }
                await frames(page);
                tried++;
                const all = await hits(page), reached = elsewhere(all, LONG.id);
                const still = JSON.stringify(await held(page)) === JSON.stringify(JOURNEYS.map((j) => j.id));
                if (all.includes(`flow-delete-${LONG.id}`)) asked++;
                if (!still || reached.length) wrong.push({ down, n, gap, by, at: [Math.round(x - p.left), Math.round(y - p.top)], all, still });
                // A press beside "delete" may have reached what stands there: begin again.
                if (!still || !all.every((h) => h === "-" || !elsewhere([`flow-delete-${LONG.id}`, h], LONG.id).length)) await seed(page).then(() => withEditorOf(page, RETURNS.id, LONG.id));
                else if (await boxOf(page, actingOf(LONG.id))) await keep(page).press("Escape");
              }
            expect(asked, "most of them asked").toBeGreaterThan(6);
            note({ p: "J3", size, motion, tried, asked, wrong });
            expect(wrong, "where a press deleted something, or reached another control").toEqual([]);
            expectUnchanged(before, await snapshot(page));
          });
        });

  test("J4 (PJS-AC2): Enter, Space, and Enter held", async ({ page }) => {
    await open(page, "1440x900");
    await withEditorOf(page, RETURNS.id, CHECKOUT.id);
    const before = await snapshot(page);
    await page.locator(deleteOf(CHECKOUT.id)).press("Enter");
    await asks(page, CHECKOUT.id);
    await page.keyboard.press("Escape");
    await hits(page);
    for (const key of ["Enter", "Space"])
      for (const n of [2, 3, 4, 7]) {
        await page.locator(deleteOf(CHECKOUT.id)).focus();
        for (let i = 0; i < n; i++) await page.keyboard.press(key);
        expect(elsewhere(await hits(page), CHECKOUT.id), `${key} ${n} times`).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(page.locator(deleteOf(CHECKOUT.id))).toBeFocused();
      }
    await page.locator(deleteOf(CHECKOUT.id)).focus();
    for (let i = 0; i < 25; i++) await page.keyboard.down("Enter"); // the first is a press, the others repeats
    await page.keyboard.up("Enter");
    expectUnchanged(before, await snapshot(page));
    expect(await held(page)).toEqual(JOURNEYS.map((j) => j.id));
  });

  test.describe("emulated touch, the page pinched larger", () => {
    test.use({ hasTouch: true, isMobile: true, contextOptions: { reducedMotion: "no-preference" } });
    for (const [size, scale] of [["390x844", 1.5], ["390x844", 2], ["390x844", 3], ["844x390", 2], ["768x1024", 2.5], ["1024x768", 3]] as const)
      test(`J5 ${size} pinched to ${scale} (PJS-AC4): tapped again and again, wherever "delete" is in what is seen`, async ({ page }) => {
        test.setTimeout(150_000);
        await open(page, size);
        const cdp = await page.context().newCDPSession(page);
        await withEditorOf(page, RETURNS.id, CHECKOUT.id);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
        const before = await snapshot(page);
        const [wrong, moved]: [unknown[], number[]] = [[], []];
        let tried = 0, outside = 0;
        for (const across of [0, 0.5, 1])
          for (const down of [0, 0.1, 0.5, 0.9, 1])
            for (const n of [1, [2, 3, 6][tried % 3]!]) {
              const { was, p } = await placed(page, CHECKOUT.id, across, down);
              const [x, y] = [(p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y];
              if (!(x > 0 && x < was.w && y > 0 && y < was.h)) continue;
              const under = await page.evaluate(([q, a, b]) => document.querySelector(q)!.contains(document.elementFromPoint(a, b)), [deleteOf(CHECKOUT.id), x + was.x, y + was.y] as const);
              if (!under) continue; // the application bar is over it there
              await hits(page);
              for (let i = 0; i < n; i++) await tapped(page, x, y, REACH / scale);
              await frames(page);
              tried++;
              const reached = elsewhere(await hits(page), CHECKOUT.id), now = await seen(page);
              moved.push(Math.abs(now.left - was.left));
              if (reached.length || (await held(page)).length !== JOURNEYS.length) wrong.push({ across, down, n, reached });
              if (n === 1) {
                await asks(page, CHECKOUT.id);
                const acting = (await boxOf(page, actingOf(CHECKOUT.id)))!;
                expect(sideways(p, acting), `${across}, ${down}: to the side`).toBeGreaterThanOrEqual(CLEAR);
                const safe = (await boxOf(page, `[data-testid="flow-keep-${CHECKOUT.id}"]`))!;
                expect(Math.abs(safe.left - now.x - (p.left - was.x)) + Math.abs(safe.top - now.y - (p.top - was.y)), `${across}, ${down}: "Keep it" stands on the screen where "delete" was pressed`).toBeLessThan(1.5);
                if (acting.left < now.x || acting.top < now.y - 0.5 || acting.bottom > now.y + now.h + 0.5) {
                  outside++;
                  const hint = page.getByText(/^“Delete it” is (above|below|to the left|above, to the left|below, to the left)\.$/);
                  await expect(hint, `${across}, ${down}: says where it is`).toBeVisible();
                  const h = await hint.evaluate((e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; });
                  expect(h.left >= now.x - 1 && h.right <= now.x + now.w + 1 && h.top >= now.y - 1 && h.bottom <= now.y + now.h + 1, `${across}, ${down}: in what is seen`).toBe(true);
                }
              }
              if (await boxOf(page, actingOf(CHECKOUT.id))) await keep(page).press("Escape");
            }
        note({ p: "J5", size, scale, tried, outside, wrong, movedSideways: Math.max(...moved) });
        expect(tried, "tapped at several places").toBeGreaterThan(12);
        expect(wrong, "where a tap deleted something, or reached another control").toEqual([]);
        expect(Math.max(...moved), "by how much what is seen moved sideways").toBeLessThan(0.5);
        expectUnchanged(before, await snapshot(page));
      });

    test("J5 390x844 pinched to 3 (PJS-AC4, D8): \"Delete it\" outside what is seen is one Tab away, comes into view, and acts at once", async ({ page }) => {
      await open(page, "390x844");
      await pick(page, CHECKOUT.id);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 3 });
      const before = await snapshot(page);
      const { was, p } = await placed(page, CHECKOUT.id, 1, 0.3);
      await tapped(page, (p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y);
      await asks(page, CHECKOUT.id);
      const acting = (await boxOf(page, actingOf(CHECKOUT.id)))!;
      expect(acting.right, "outside what is seen").toBeLessThan((await seen(page)).x);
      await expect(page.locator(actingOf(CHECKOUT.id))).toBeEnabled();
      await page.keyboard.press("Tab");
      await expect(page.locator(actingOf(CHECKOUT.id))).toBeFocused();
      await page.keyboard.press("Enter");
      await expect.poll(() => held(page)).toEqual([RETURNS.id, LONG.id, EMPTY.id]);
      expectOnlyDeleted(before, await snapshot(page), [RETURNS, LONG, EMPTY]);
    });

    for (const [dx, dy] of [[70, 0], [0, 40], [0, 0]] as const)
      test(`J6 390x844 pinched to 2 (PJS-AC5): ${dx ? "drawn sideways only" : dy ? "drawn up or down" : "not moved"}, a cancel ${dx || dy ? "leaves what is seen there" : "puts the page back"}`, async ({ page }) => {
        await open(page, "390x844");
        await pick(page, CHECKOUT.id);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
        const { was, p } = await placed(page, CHECKOUT.id, 1, 0.95);
        await tapped(page, (p.left + p.right) / 2 - was.x, (p.top + p.bottom) / 2 - was.y);
        await asks(page, CHECKOUT.id);
        const asking = await seen(page);
        expect(asking.top - was.top, "asking moved the page").toBeGreaterThan(20);
        if (dx || dy) {
          const [x, y] = [asking.w / 2, asking.h * 0.7];
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
          for (let i = 1; i <= 12; i++) {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12, id: 1 }] });
            await page.waitForTimeout(16);
          }
          await page.waitForTimeout(150);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await frames(page, 4);
        }
        const moved = await seen(page), stood = (await boxOf(page, `[data-testid="flow-keep-${CHECKOUT.id}"]`))!;
        if (dx) expect(asking.left - moved.left, "drawn sideways").toBeGreaterThan(20);
        if (dy) expect(asking.top - moved.top, "drawn down").toBeGreaterThan(9);
        await page.keyboard.press("Escape");
        await expect(page.locator(deleteOf(CHECKOUT.id))).toBeFocused();
        await frames(page, 4);
        const now = await seen(page), back = (await boxOf(page, deleteOf(CHECKOUT.id)))!;
        expect(Math.abs(now.left - (dx ? moved.left : was.left)), "sideways").toBeLessThan(1);
        if (!dx && !dy) expect(Math.abs(now.top - was.top), "the page is where it was").toBeLessThan(1.5);
        expect(Math.abs(back.top - now.y - (stood.top - moved.y)), "\"delete\" stands on the screen where \"Keep it\" did").toBeLessThan(1.5);
      });
  });

  for (const how of ["Keep it", "Escape", "Enter"] as const)
    for (const [size, down] of [["1440x900", 0.4], ["390x844", 0.98]] as const)
      test(`J6 ${size}, by ${how} (PJS-AC5): cancelled, everything is as it was`, async ({ page }) => {
        await open(page, size);
        await pick(page, CHECKOUT.id);
        await page.getByTestId("flow-step-step.account").click(); // the second step is shown
        await page.getByTestId(`flow-edit-${CHECKOUT.id}`).click();
        await page.getByTestId("flow-step-title-1").fill("Typed, and not saved");
        await page.getByTestId("flow-step-remove-2").click();
        const before = await snapshot(page);
        const { p, was } = await placed(page, CHECKOUT.id, 0, down);
        const text = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="preview-flows"] button, [data-testid="flow-navigator"], [data-testid="flow-editor"] span')].filter((e) => getComputedStyle(e).visibility !== "hidden").map((e) => e.textContent).join("|"));
        const shown = await text();
        await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        await asks(page, CHECKOUT.id);
        if (how === "Keep it") await keep(page).click();
        else await page.keyboard.press(how);
        await expect(page.locator(actingOf(CHECKOUT.id))).toHaveCount(0);
        await expect(page.locator(deleteOf(CHECKOUT.id))).toBeFocused();
        await frames(page);
        expect(await text()).toBe(shown);
        await expect(page.getByTestId("flow-step-title-1")).toHaveValue("Typed, and not saved");
        await expect(page.getByTestId("flow-step-title-2")).toHaveCount(0);
        await expect(page.getByTestId("flow-step-step.account")).toHaveClass(/st-btn--active/);
        expect(Math.abs((await seen(page)).top - was.top), "the page is where it was").toBeLessThan(1);
        const now = (await boxOf(page, deleteOf(CHECKOUT.id)))!;
        expect([now.left, now.top].map(Math.round)).toEqual([p.left, p.top].map(Math.round));
        expectUnchanged(before, await snapshot(page));
        // And it can still be saved: what was typed was not lost.
        await page.getByTestId("flow-save").click();
        await expect.poll(async () => JSON.parse((await snapshot(page)).local[FLOWS_KEY]!)[0].steps.map((s: { title: string }) => s.title)).toEqual(["Review the order", "Typed, and not saved"]);
      });

  for (const size of ["390x844", "844x390", "1440x900"])
    test(`J6 ${size} (PJS-AC5): "Keep it" pressed again and again only asks and keeps, wherever it stands`, async ({ page }) => {
      await open(page, size);
      await withEditorOf(page, RETURNS.id, CHECKOUT.id);
      const before = await snapshot(page);
      for (const down of [0.02, 0.5, 0.75, 0.98])
        for (const [n, gap] of [[2, 0], [3, 60], [6, 0]] as const) {
          const { p } = await placed(page, CHECKOUT.id, 0, down);
          await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
          await asks(page, CHECKOUT.id);
          const k = (await boxOf(page, `[data-testid="flow-keep-${CHECKOUT.id}"]`))!;
          await hits(page);
          for (let i = 0; i < n; i++) {
            if (i && gap) await page.waitForTimeout(gap);
            await page.mouse.click((k.left + k.right) / 2, (k.top + k.bottom) / 2);
          }
          expect(await hits(page), `${down}, ${n} times`).toEqual(Array.from({ length: n }, (_, i) => `flow-${i % 2 ? "delete" : "keep"}-${CHECKOUT.id}`));
          if (await boxOf(page, actingOf(CHECKOUT.id))) await keep(page).press("Escape");
          await frames(page);
          expect(Math.abs((await boxOf(page, deleteOf(CHECKOUT.id)))!.top - p.top), `${down}, ${n} times: and "delete" is where it was`).toBeLessThan(0.1);
        }
      expectUnchanged(before, await snapshot(page));
    });

  for (const how of ["mouse", "tap", "Enter", "Space"] as const)
    test.describe(() => {
      test.use({ hasTouch: how === "tap" });
      test(`J7 ${how} (PJS-AC6, control): aimed at, "Delete it" deletes that journey at once, and no other`, async ({ page }) => {
        for (const [size, i] of [["390x844", 0], ["1440x900", 1], ["1440x900", 2], ["390x844", 3]] as const) {
          const j = JOURNEYS[i]!;
          await open(page, size);
          await withEditorOf(page, JOURNEYS[(i + 1) % 4]!.id, j.id);
          const before = await snapshot(page);
          await page.locator(deleteOf(j.id)).click();
          await asks(page, j.id);
          const acting = page.locator(actingOf(j.id));
          if (how === "mouse") await acting.click();
          else if (how === "tap") await acting.tap();
          else {
            await page.keyboard.press("Tab");
            await expect(acting).toBeFocused();
            await page.keyboard.press(how);
          }
          expectOnlyDeleted(before, await snapshot(page), JOURNEYS.filter((other) => other !== j));
          await expect(page.getByTestId(`flow-${j.id}`)).toHaveCount(0);
          await expect(page.getByTestId("flow-name"), "the other journey's editor keeps what is typed in it").toHaveValue("Typed, and not saved");
          const said = page.getByRole("status").filter({ hasText: `Deleted “${j.name}”.` });
          await expect(said).toContainText("Every surface stays in the project.");
          await expect(said).toBeFocused();
        }
      });
    });

  test("J7 (PJS-AC6): the last journey, with its own editor open: both go, and the record as it does on main", async ({ page }) => {
    await open(page, "1440x900", [CHECKOUT]);
    await pick(page, CHECKOUT.id);
    await page.getByTestId(`flow-edit-${CHECKOUT.id}`).click();
    const before = await snapshot(page);
    await page.locator(deleteOf(CHECKOUT.id)).click();
    await asks(page, CHECKOUT.id);
    await page.locator(actingOf(CHECKOUT.id)).click();
    expectOnlyDeleted(before, await snapshot(page), []);
    await expect(page.getByTestId("flow-editor")).toHaveCount(0);
    await expect(page.getByTestId("flow-navigator")).toHaveCount(0);
  });

  for (const [size, view, own] of [["390x844", "preview", false], ["390x844", "flows", true], ["1440x900", "preview", true], ["1440x900", "flows", false], ["844x390", "flows", false], ["280x653", "preview", true]] as const)
    test.describe(() => {
      test.use({ hasTouch: true, contextOptions: { reducedMotion: "no-preference" } });
      test(`J8 ${size}, ${view}, ${own ? "its own" : "another's"} editor open (PJS-AC7): "Delete it" pressed again and again deletes one journey and reaches nothing else`, async ({ page }) => {
        test.setTimeout(120_000);
        const wrong: unknown[] = [];
        await open(page, size, JOURNEYS, view);
        for (const [k, j] of [CHECKOUT, LONG].entries())
          for (const [i, [n, gap, by]] of ([[2, 0, "mouse"], [6, 0, "tap"], [10, 40, "mouse"], [3, 350, "tap"]] as const).entries()) {
            const down = (i + k) % 2 ? 0.95 : 0.1;
            await seed(page, JOURNEYS, view);
            if (own) {
              await pick(page, j.id);
              await page.getByTestId(`flow-edit-${j.id}`).click();
            } else await withEditorOf(page, RETURNS.id, j.id);
            const before = await snapshot(page);
            const { p } = await placed(page, j.id, 0, down);
            await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
            await asks(page, j.id);
            await hits(page);
            const b = (await boxOf(page, actingOf(j.id)))!, [x, y] = [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
            for (let i = 0; i < n; i++) {
              if (i && gap) await page.waitForTimeout(gap);
              if (by === "mouse") await page.mouse.click(x, y);
              else await tapped(page, x, y, REACH, gap ? 40 : 0);
            }
            await frames(page);
            const reached = (await hits(page)).filter((h) => h !== "-"), after = await snapshot(page);
            expect(await held(page), `${j.name}, ${down}, ${n} by ${by} ${gap} ms apart, reached ${reached}`).not.toContain(j.id);
            if (JSON.stringify(reached) !== JSON.stringify([`flow-delete-confirm-${j.id}`])) wrong.push({ j: j.id, down, n, gap, by, reached });
            expectOnlyDeleted(before, after, JOURNEYS.filter((o) => o.id !== j.id));
          }
        note({ p: "J8", size, view, own, wrong });
        expect(wrong, "where a further press reached a control").toEqual([]);
      });
    });

  for (const size of ["1080x1920", "1440x1200"])
    test(`J8 ${size}, the page at its foot (PJS-AC7): it is shorter afterwards, and nothing moves under the pointer`, async ({ page }) => {
      await open(page, size);
      const was = size === "1080x1920" ? CHECKOUT : RETURNS;
      await pick(page, was.id);
      await page.getByTestId(`flow-edit-${was.id}`).click();
      const foot = () => page.evaluate(() => (scrollTo({ top: 1e6, behavior: "instant" }), scrollY));
      await foot();
      await page.locator(deleteOf(was.id)).click();
      await asks(page, was.id);
      expect(await foot(), "a page that is scrolled").toBeGreaterThan(50);
      const row = (await boxOf(page, '[data-testid="preview-flows"]'))!, b = (await boxOf(page, actingOf(was.id)))!;
      await hits(page);
      for (let i = 0; i < 6; i++) await page.mouse.click((b.left + b.right) / 2, (b.top + b.bottom) / 2);
      expect(await held(page)).toEqual(JOURNEYS.filter((j) => j !== was).map((j) => j.id));
      expect((await hits(page)).filter((h) => h !== "-")).toEqual([`flow-delete-confirm-${was.id}`]);
      expect(Math.abs((await boxOf(page, '[data-testid="preview-flows"]'))!.top - row.top), "how far the row moved").toBeLessThan(1);
    });

  test("J9 (PJS-AC8): what the question says, for each journey, and exactly when it warns", async ({ page }) => {
    await open(page, "1440x900");
    const says = async (j: Journey) => {
      await page.locator(deleteOf(j.id)).click();
      await asks(page, j.id);
      const text = (await question(page, j.name).innerText()).replace(/\s+/g, " ");
      await expect(question(page, j.name)).toHaveAccessibleDescription(/Every surface stays in the project\./);
      await expect(keep(page)).toHaveAccessibleDescription(new RegExp(`^Delete “.*”\\? .*Every surface stays in the project\\.`));
      await keep(page).press("Escape");
      return text;
    };
    for (const [j, steps] of [
      [CHECKOUT, "Its 3 steps go with it: Review the order, Delete the account, Say thank you."],
      [RETURNS, "Its one step goes with it: Delete the account."],
      [LONG, "Its 5 steps go with it: Choose the order that arrived damaged, Say what is wrong with it, Choose a refund or a replacement and 2 more."],
      [EMPTY, "It has no steps."],
    ] as const) {
      await pick(page, j.id);
      const text = await says(j);
      expect(text).toContain(steps);
      expect(text).toContain("Every surface stays in the project.");
      expect(text).toContain("This cannot be undone.");
      expect(text).not.toMatch(/not saved/);
    }
    // Its own editor, open and unchanged; changed; changed back; another's.
    const WARNS = "Its editor is open, and what you have not saved there goes too.";
    await pick(page, CHECKOUT.id);
    await page.getByTestId(`flow-edit-${CHECKOUT.id}`).click();
    expect(await says(CHECKOUT)).not.toContain(WARNS);
    await page.getByTestId("flow-name").fill("Check out");
    expect(await says(CHECKOUT)).toContain(WARNS);
    await page.getByTestId("flow-name").fill("Checkout");
    expect(await says(CHECKOUT)).not.toContain(WARNS);
    await page.getByTestId("flow-step-remove-2").click();
    expect(await says(CHECKOUT)).toContain(WARNS);
    await pick(page, RETURNS.id);
    expect(await says(RETURNS)).not.toContain(WARNS);
    // Renamed, and a step fewer, while it is asked about: the question says so, and the words after it.
    await pick(page, CHECKOUT.id);
    await page.locator(deleteOf(CHECKOUT.id)).click();
    await asks(page, CHECKOUT.id);
    await page.getByTestId("flow-name").fill("Pay");
    await page.getByTestId("flow-save").click();
    await expect(question(page, "Pay")).toContainText("Its 2 steps go with it: Review the order, Delete the account.");
    await expect(question(page, "Pay")).not.toContainText(WARNS);
    await page.locator(actingOf(CHECKOUT.id)).click();
    await expect(page.getByTestId("preview-flows").getByRole("status")).toHaveText("Deleted “Pay”. Every surface stays in the project.");
  });

  for (const size of ["280x653", "390x844", "1440x900"])
    test(`J9 ${size} (PJS-AC8): axe, the height of the targets, nothing cut off`, async ({ page }) => {
      await open(page, size);
      await pick(page, LONG.id);
      await page.locator(deleteOf(LONG.id)).click();
      await asks(page, LONG.id);
      const check = async (what: string) => {
        const found = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="preview-flows"]').analyze();
        expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), what).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${what}: nothing overflows`).toBeLessThanOrEqual(0);
      };
      await check("asking");
      const [acting, safe] = [(await boxOf(page, actingOf(LONG.id)))!, (await keep(page).boundingBox())!];
      if (Number(size.split("x")[0]) <= 720) expect(Math.min(acting.bottom - acting.top, safe.height)).toBeGreaterThanOrEqual(44);
      await page.locator(actingOf(LONG.id)).click();
      await check("deleted");
    });

  test("J10 (PJS-D7): another journey, a surface or another project closes the question, and nothing is deleted", async ({ page }) => {
    await open(page, "1440x900");
    await withEditorOf(page, RETURNS.id, CHECKOUT.id);
    const before = await snapshot(page);
    const ask = async (j: Journey) => {
      await pick(page, j.id);
      await page.locator(deleteOf(j.id)).click();
      await asks(page, j.id);
    };
    await ask(CHECKOUT);
    await pick(page, LONG.id);
    await expect(page.locator(actingOf(CHECKOUT.id))).toHaveCount(0);
    await expect(page.locator(deleteOf(LONG.id))).toBeVisible();
    await expect(page.locator(actingOf(LONG.id)), "the other journey is not asked about").toHaveCount(0);

    // A surface, chosen under the question: nothing comes up from below under the pointer.
    await ask(CHECKOUT);
    const s = (await page.getByTestId(`surface-${ORDER}`).boundingBox())!;
    await hits(page);
    for (let i = 0; i < 4; i++) await page.mouse.click(s.x + s.width / 2, s.y + s.height / 2);
    expect([...new Set(await hits(page))]).toEqual([`surface-${ORDER}`]);
    await expect(page.locator(actingOf(CHECKOUT.id))).toHaveCount(0);
    await expect(page.getByText("“Checkout” is kept.")).toBeVisible();
    // Chosen again, it is not still being asked about.
    await pick(page, CHECKOUT.id);
    await expect(page.locator(deleteOf(CHECKOUT.id))).toBeVisible();
    await expect(page.locator(actingOf(CHECKOUT.id))).toHaveCount(0);
    await expect(page.getByText("“Checkout” is kept.")).toHaveCount(0);
    expectUnchanged(before, await snapshot(page));

    await ask(CHECKOUT);
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("project-disposable-other").getByRole("button", { name: /open/i }).first().click();
    await toPreview(page);
    await expect(page.getByTestId("flow-flow.other")).toBeVisible();
    await expect(page.locator('[data-testid^="flow-delete-confirm-"]')).toHaveCount(0);
    expect(await held(page)).toEqual(JOURNEYS.map((j) => j.id));
  });

  test("J11 (PJS-AC5, AC6): made by hand over a kept screen: kept, then deleted, and the screen stays", async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await newProject(page, "shadcn", "Made by hand");
    await buildAndAccept(page, "destructive-action", "Confirm deleting a workspace");
    await toPreview(page);
    const mine = () => page.getByTestId("preview-your-surfaces").innerText();
    const surfaces = await mine();
    expect(surfaces).toMatch(/ex\./i);
    for (const name of ["First", "Second"]) {
      await page.getByTestId("new-flow").click();
      await page.getByTestId("flow-name").fill(name);
      await page.getByTestId("flow-add-step").click();
      await page.getByTestId("flow-save").click();
      await expect(page.getByTestId("flow-editor")).toHaveCount(0);
    }
    const before = await snapshot(page);
    const key = Object.keys(before.local).find((k) => k.startsWith("composer.project.flows."))!;
    await page.locator(deleteOf("flow.flow-2")).click();
    await asks(page, "flow.flow-2");
    await expect(question(page, "Second")).toBeVisible();
    await keep(page).click();
    expectUnchanged(before, await snapshot(page));
    await page.locator(deleteOf("flow.flow-2")).click();
    await page.locator(actingOf("flow.flow-2")).click();
    const after = await snapshot(page);
    expect(JSON.parse(after.local[key]!)).toEqual(JSON.parse(before.local[key]!).slice(0, 1));
    expect({ ...after.local, [key]: "" }).toEqual({ ...before.local, [key]: "" });
    expect(await mine()).toBe(surfaces);
    await page.reload();
    await toPreview(page);
    await expect(page.getByTestId("flow-flow.flow-1")).toBeVisible();
    await expect(page.getByTestId("flow-flow.flow-2")).toHaveCount(0);
    expect(await mine()).toBe(surfaces);
  });
});
