/**
 * Shared Confirmation Foundation and Inline Safety, CSA-1 (docs/repositioning/d1-publication/functional/CONFIRMATION-FOUNDATION.md;
 * A6-DECISIONS.md section 38), in the page: one set of checks over a table of controls. Experimental build, at both A2UI versions. Written
 * before the application changed, against main at 7394843 (failing first).
 *
 *   - Q1 (CSA-AC1, AC3, AC4)  Each control pressed two, three and six times at one place, by mouse and tap, inside every edge and up to 15 px
 *                             outside, from no gap at all, wherever it stands: nothing it asks about happens, no other control is reached, the
 *                             acting button is 36 px clear from the moment it is in the document, and cancelling gives the page back.
 *   - Q2 (CSA-AC2, AC12)      The same on a page pinched larger; what is seen is never moved sideways; where the acting button is outside what is
 *                             seen, words say where it is and it can be reached.
 *   - Q3 (CSA-AC5, AC10)      Enter and Space twice, Enter held; the focus; Escape cancels the question and nothing around it; role, name,
 *                             description, target height, axe, no overflow.
 *   - Q4 (CSA-AC6, AC9)       Aimed at, the acting button acts at once, by mouse, tap, Enter and Space. Pressed on and on, it acts once and
 *                             changes no other data, order or setting, and the place it stood holds no control.
 *   - Q5 (CSA-AC8)            With an editor or another question open, and from one question to the next.
 *   - Q6 (F-7)                Opened from the version menu, the acting button is never drawn under the item pressed.
 *   - Q7 (CS-4)               Escape in the Playground's withdrawal.
 *   - Q8 (IS-RL-6)            The text drawn at several widths, as other machines draw it: on the canvas the acting button is beside the control,
 *                             and the two buttons stand the same whether a pointer or a key asked. Written after CI drew it wider and failed.
 *   - Q9 (CFR-1, CFR-3)       The canvas's Restore approval… pressed three and six times at one place on the narrowest screens, inside its edges and
 *                             up to 15 px outside, the text as it is and wider: nothing is restored, the open question does not move, and the
 *                             acting button is 36 px clear, not 35.6. Written from the independent review's probes; it failed at 5ea3f9b.
 *   - Q10 (CSA-2, CF-N4)      Escape after a press on the question's own words, which gives the focus to the panel around it: it cancels the
 *                             question, on a phone too, and the panel stays. Written before that was corrected; it failed at main d1a0f92.
 *
 * The suites ask for reduced motion; the presses are made with motion as most people have it. Agent-free and local; every value is synthetic.
 * Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { CLEAR, CONTROLS, GAPS, HOLDS, REACH, type Why, asked, boxOf, brought, cancel, dataFields, frames, hits, id, points, pressed, projectDraft, recorded, sample, sampleDraft, saw, scrolls, seen, settled, states, toStates, unpressed, watched, withdrawals } from "./confirmations";
import { newProject, openNew, start, stubModel } from "./v5";
import { draftFrom, openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: process.env.CSA_MOTION === "reduce" ? "reduce" : "no-preference" } });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Evidence runs only: each case's observations as JSON lines. */
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => {
  if (process.env.CSA_OBS) appendFileSync(process.env.CSA_OBS, JSON.stringify({ project: info.project.name, ...o }) + "\n");
};
const NAMES = Object.keys(CONTROLS);
/** Evidence sweeps only: other sizes for Q1 (`[["280x653","tap",[0.1,0.5]],...]`), another pinch for Q2. */
const SIZES = JSON.parse(process.env.CSA_SIZES ?? '[["320x568","tap",[0.1,0.5,0.95]],["844x390","tap",[0.3,0.9]],["1440x900","mouse",[0.1,0.6,1]]]') as Array<[string, "tap" | "mouse", number[]]>;
const PINCH = Number(process.env.CSA_PINCH ?? 2);
/** One size more, for one control: on a phone on its side Structure's bar has room to move before it stops at the top, its second line, with Undo, where Remove was. */
const LOW = process.env.CSA_SIZES ? [] : ([["800x360", "tap", [0.02, 0.1, 0.2, 0.3, 0.5], ["Structure Remove"]]] as const);

/** Q1 and Q2: one control, pressed again and again at each of its points, at each place it is brought to. */
async function repeated(page: Page, name: string, how: "mouse" | "tap", downs: readonly number[], scale = 1) {
  const c = CONTROLS[name]!;
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const before = JSON.stringify(await c.items(page));
  const wrong: unknown[] = [];
  const near: number[] = [];
  let [tried, opened, k] = [0, 0, 0];
  let safeName: string | null = null;
  for (const down of downs) {
    await brought(page, c.opener, down);
    const p = await boxOf(page, c.opener);
    if (!p?.pressable) continue;
    // Once, slowly: it asks, the acting button is clear from its first moment, and a cancel gives everything back.
    const [was, stood, view] = [await scrolls(page, c.opener), p, await seen(page)];
    await page.evaluate(([a, q]) => (window as unknown as { look: (a: string, b: DOMRect) => void }).look(a!, document.querySelector(q!)!.getBoundingClientRect()), [c.acting, c.opener]);
    const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
    if (cx < view.x || cx > view.x + view.w || cy < view.y || cy > view.y + view.h) continue;
    await pressed(page, cdp, how, cx - view.x, cy - view.y, 1, 0, 0, REACH / scale);
    await frames(page, 4);
    const items = JSON.stringify(await c.items(page));
    if (!(await asked(page, c)) || items !== before) {
      wrong.push({ down, once: true, asked: await asked(page, c), changed: items !== before });
      break;
    }
    opened++;
    safeName ??= await recorded(page, c.safe);
    await page.waitForTimeout(120);
    const closest = (await saw(page)).sort((a, b) => (a.outside ? CLEAR : Math.max(a.aside, a.away)) - (b.outside ? CLEAR : Math.max(b.aside, b.away)))[0];
    if (closest) near.push(closest.outside ? CLEAR : Math.max(closest.aside, closest.away));
    if (!closest || near.at(-1)! < CLEAR - 0.6) wrong.push({ down, clearance: closest ?? "never seen" });
    // Where the control was: the safe choice, exactly, or further in by what was covered of the control; or the control itself, moved by no more than shows the question.
    const held = Math.abs(((await boxOf(page, c.opener)) ?? (await boxOf(page, c.safe)))!.top - p.top);
    if (!c.stays && held > p.hidden + 1.5) wrong.push({ down, placeMoved: held, hidden: p.hidden });
    const during = await seen(page);
    if (Math.abs(during.left - view.left) > 0.6) wrong.push({ down, movedSideways: during.left - view.left });
    await cancel(page, c);
    await frames(page, 3);
    const [back, now] = [await scrolls(page, c.opener), (await boxOf(page, c.opener))!];
    if (back.some((v, i) => Math.abs(v - was[i]!) > 1) || Math.abs(now.top - stood.top) > 1.5 || Math.abs(now.left - stood.left) > 1.5) wrong.push({ down, notReturned: { was, back, from: stood.top, to: now.top } });

    // Again and again.
    for (const [x, y] of await points(page, c.opener, now, how === "tap")) {
      const [n, gap, hold] = [[2, 3, 6][k % 3]!, GAPS[k % GAPS.length]!, HOLDS[(k >> 1) % HOLDS.length]!];
      k++;
      if (x < view.x || x > view.x + view.w || y < view.y || y > view.y + view.h) continue;
      await hits(page);
      await pressed(page, cdp, how, x - view.x, y - view.y, n, gap, hold, REACH / scale);
      await frames(page, 3);
      const reached = await hits(page);
      tried++;
      if (reached.length > 1) await page.waitForTimeout(40); // what an act stores is stored a moment later
      const other = reached.filter((h) => h !== "-" && h !== safeName && !c.opener.includes(`"${h}"`));
      const changed = JSON.stringify(await c.items(page)) !== before;
      const lost = !(await asked(page, c)) && !(await page.locator(c.opener).isVisible());
      if (changed || lost || other.length) wrong.push({ down, at: [Math.round(x - now.left), Math.round(y - now.top)], n, gap, hold, reached, changed, lost });
      if (changed || lost) return { tried, opened, near, wrong };
      await cancel(page, c);
      if (Math.abs(((await boxOf(page, c.opener))?.top ?? 0) - now.top) > 1.5) await brought(page, c.opener, down);
    }
  }
  return { tried, opened, near, wrong };
}

/* ================================================================== Q1: repeated at one place */

for (const [size, how, downs, names] of [...SIZES.map((s) => [...s, NAMES] as const), ...LOW])
  test.describe(`${size}, by ${how}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of names)
      test(`Q1 ${name} ${size} ${how} (${CONTROLS[name]!.finding}; CSA-AC1, AC3, AC4): pressed again and again at one place, nothing happens`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await CONTROLS[name]!.ready(page, size);
        const { tried, opened, near, wrong } = await repeated(page, name, how, downs);
        note(info, { p: "Q1", name, size, how, tried, opened, nearest: near.length ? Math.min(...near) : null, wrong });
        expect(wrong, "where a press acted, reached another control, came closer than 36 px or moved the page").toEqual([]);
        expect(opened, "it asked").toBeGreaterThan(0);
        expect(tried).toBeGreaterThanOrEqual(6);
      });
  });

/* ================================================================== Q2: pinched */

test.describe("a page pinched larger", () => {
  test.use({ hasTouch: true, isMobile: true });
  // To three times as well, the two that failed there: a part of the page is seen that is shorter than the question and what is around it.
  const all = NAMES.map((name) => [name, PINCH] as const);
  if (!process.env.CSA_PINCH) all.push(["Structure Remove", 3], ["Discard the outline", 3]);
  for (const [name, pinch] of all)
    test(`Q2 ${name} 390x844 pinched to ${pinch} (${CONTROLS[name]!.finding}; CSA-AC2, AC12): tapped again and again wherever it is in what is seen`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const c = CONTROLS[name]!;
      await c.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await brought(page, c.opener, 0.6);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: pinch });
      await watched(page);
      const before = JSON.stringify(await c.items(page));
      const safe: Array<string | null> = [];
      const wrong: unknown[] = [];
      let [tried, outside] = [0, 0];
      // The outline's failed in CI with nothing pressed (run 52037814039): it says in the log why a place is not pressed. Nothing else is told, and no check is changed.
      const why: Why | undefined = name === "Discard the outline" ? {} : undefined;
      let unmade = 0;
      for (const across of [0.1, 0.9])
        for (const down of [0.1, 0.5, 0.95]) {
          // What is seen is moved over the page with a finger, until the control is there, as nearly as the page's ends allow.
          const moves: number[][] = [];
          for (let i = 0; i < 6; i++) {
            const [p, v] = [(await boxOf(page, c.opener, why))!, await seen(page)];
            if (!p && why) unpressed({ name, pinch, across, down, x: 0, y: 0, ax: 0, ay: 0, p, v, moves, why });
            moves.push([p.left, p.top, v.x, v.y, v.left, v.top]);
            const [dx, dy] = [(p.left + p.right) / 2 - v.x - across * v.w, (p.top + p.bottom) / 2 - v.y - down * v.h];
            if (Math.abs(dx) < 4 && Math.abs(dy) < 4) break;
            await page.evaluate(([a, b]) => {
              const mark = document.createElement("i");
              const v = window.visualViewport!;
              mark.style.cssText = `position:fixed;left:${v.offsetLeft + a!}px;top:${v.offsetTop + b!}px;width:${v.width - 1}px;height:${v.height - 1}px;pointer-events:none`;
              document.body.append(mark);
              mark.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior });
              mark.remove();
            }, [dx, dy]);
            await frames(page, 2);
          }
          const [p, v] = [(await boxOf(page, c.opener, why))!, await seen(page)];
          if (!p && why) unpressed({ name, pinch, across, down, x: 0, y: 0, ax: 0, ay: 0, p, v, moves, why });
          const [x, y] = [(p.left + p.right) / 2 - v.x, (p.top + p.bottom) / 2 - v.y];
          if (!p.pressable || x < 2 || y < 2 || x > v.w - 2 || y > v.h - 2) {
            unmade++;
            if (why) unpressed({ name, pinch, across, down, x, y, ax: across * v.w, ay: down * v.h, p, v, moves, why });
            continue;
          }
          await pressed(page, cdp, "tap", x, y, 1, 0, 0, REACH / pinch);
          await frames(page, 4);
          if (!(await asked(page, c))) {
            wrong.push({ across, down, asked: false });
            break;
          }
          safe[0] ??= await recorded(page, c.safe);
          const [now, a, s] = [await seen(page), (await boxOf(page, c.acting))!, (await boxOf(page, c.safe))!];
          if (Math.abs(now.left - v.left) > 0.6) wrong.push({ across, down, movedSideways: now.left - v.left });
          const held = Math.abs(((await boxOf(page, c.opener)) ?? s).top - p.top);
          if (Math.abs(now.y - v.y) > 0.6 || (!c.stays && held > p.hidden + 1.5)) wrong.push({ across, down, moved: now.y - v.y, placeMoved: held, hidden: p.hidden });
          const gone = a.right <= now.x || a.left >= now.x + now.w || a.bottom <= now.y || a.top >= now.y + now.h;
          const clear = Math.max(p.left - a.right, a.left - p.right, p.top - a.bottom, a.top - p.bottom);
          if (!gone && clear < CLEAR - 0.6) wrong.push({ across, down, clear });
          if (a.left < now.x - 1 || a.right > now.x + now.w + 1 || a.top < now.y - 1 || a.bottom > now.y + now.h + 1) {
            outside++;
            // Its place is said in words, in the part that is seen, and it is enabled and exposed.
            const said = await page.evaluate(([l, t, w, h]) => [...document.querySelectorAll("p")].some((e) => { const r = e.getBoundingClientRect(); return /^“.+” is (above|below|to the left|to the right|(above|below), to the (left|right))\.$/.test(e.textContent!.trim()) && r.width > 0 && r.left >= l! - 1.5 && r.right <= l! + w! + 1.5 && r.top >= t! - 1.5 && r.bottom <= t! + h! + 1.5; }), [now.x, now.y, now.w, now.h]);
            if (!said) wrong.push({ across, down, notSaid: { acting: a, safe: s, seen: now } });
            if (!(await page.locator(c.acting).isEnabled())) wrong.push({ across, down, disabled: true });
          }
          await cancel(page, c);
          await frames(page, 3);
          const back = await seen(page);
          if (Math.abs(back.left - v.left) > 0.6 || Math.abs(back.top - v.top) > 0.6) wrong.push({ across, down, notBack: [back.left - v.left, back.top - v.top] });
          for (const [n, gap] of [[2, 0], [3, 30], [6, 90]] as const) {
            const [q, u] = [(await boxOf(page, c.opener))!, await seen(page)];
            await hits(page);
            await pressed(page, cdp, "tap", (q.left + q.right) / 2 - u.x, (q.top + q.bottom) / 2 - u.y, n, gap, 0, REACH / pinch);
            await frames(page, 3);
            tried++;
            const reached = await hits(page);
            await page.waitForTimeout(40);
            const other = reached.filter((h) => h !== "-" && h !== safe[0] && !c.opener.includes(`"${h}"`));
            const changed = JSON.stringify(await c.items(page)) !== before;
            if (changed || other.length) wrong.push({ across, down, n, gap, reached, changed });
            if (changed) break;
            await cancel(page, c);
          }
          if (JSON.stringify(await c.items(page)) !== before) break;
        }
      note(info, { p: "Q2", name, pinch, tried, outside, wrong });
      if (why) console.log(`Q2 ${name}, pinched to ${pinch}, ${info.project.name}: ${unmade} of 6 places not pressed, ${tried} sequences of presses made`);
      expect(wrong, "where a tap acted, reached another control, came closer than 36 px or moved what is seen sideways").toEqual([]);
      expect(tried).toBeGreaterThanOrEqual(6);
    });
});

/* ================================================================== Q3: keys, focus, Escape, words */

for (const name of NAMES)
  test(`Q3 ${name} 390x844 (CS-4; CSA-AC5, AC10): Enter, Space, Escape, the focus, and what assistive technology is given`, async ({ page }) => {
    test.setTimeout(180_000);
    const c = CONTROLS[name]!;
    await c.ready(page, "390x844");
    const before = JSON.stringify(await c.items(page));
    const opener = page.locator(c.opener);
    await brought(page, c.opener, 0.6);
    const around = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], aside, [data-inspector], [data-library]')].filter((e) => e.getClientRects().length).map((e) => `${e.id}${e.getAttribute("data-inspector")}${e.getAttribute("data-library")}`));
    for (const key of ["Enter", "Space"]) {
      for (const n of [2, 3]) {
        await opener.focus();
        for (let i = 0; i < n; i++) await page.keyboard.press(key);
        await frames(page);
        expect(JSON.stringify(await c.items(page)), `${key} ${n} times`).toBe(before);
        await cancel(page, c);
      }
    }
    await opener.focus();
    for (let i = 0; i < 15; i++) await page.keyboard.down("Enter"); // the first is a press, the others repeats
    await page.keyboard.up("Enter");
    await frames(page);
    expect(JSON.stringify(await c.items(page)), "Enter held").toBe(before);
    await cancel(page, c);

    // Asked: the focus is on the safe choice, which with the acting button is in or beside a named group that says what will happen.
    await opener.press("Enter");
    await expect(page.locator(c.acting)).toBeVisible();
    await expect(page.locator(c.safe)).toBeFocused();
    const said = await page.evaluate(([a]) => {
      const e = document.querySelector(a!)!;
      const words = (el: Element | null, attr: string) => (el?.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.textContent?.trim() ?? "").join(" ");
      const g = e.closest('[role="group"]')!;
      return { name: g?.getAttribute("aria-label") ?? words(g, "aria-labelledby"), about: words(e, "aria-describedby") || words(g, "aria-describedby"), act: e.textContent!.trim() };
    }, [c.acting]);
    expect(said.name, "the question is named").toMatch(/\?$/);
    expect(said.about.length, "the consequence is its description").toBeGreaterThan(20);
    expect(said.act, "the button names the act").toMatch(/^(Remove|Withdraw|Discard|Run checks and restore)/);
    for (const q of [c.acting, c.safe]) expect((await page.locator(q).boundingBox())!.height, "tall enough for a finger").toBeGreaterThanOrEqual(43.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "nothing wider than the window").toBe(true);
    await page.locator(c.acting).evaluate((e) => e.closest('[role="group"]')!.setAttribute("data-axe", ""));
    const axe = await new AxeBuilder({ page }).withTags(TAGS).include("[data-axe]").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

    // Escape cancels the question and nothing around it; the focus is on the control again. From the acting button too, one Tab away.
    await page.keyboard.press("Escape");
    await expect(page.locator(c.acting)).toHaveCount(0);
    await expect(opener).toBeVisible();
    await expect(opener).toBeFocused();
    await opener.press("Enter");
    await expect(page.locator(c.safe)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    if (!(await page.locator(c.acting).evaluate((e) => e === document.activeElement))) {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
    }
    await expect(page.locator(c.acting)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(c.acting)).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], aside, [data-inspector], [data-library]')].filter((e) => e.getClientRects().length).map((e) => `${e.id}${e.getAttribute("data-inspector")}${e.getAttribute("data-library")}`)), "what was open around it is").toEqual(around);
    expect(JSON.stringify(await c.items(page))).toBe(before);
  });

/* ================================================================== Q10: Escape, after a press on the question's words */

for (const size of ["390x844", "844x390", "1440x900"])
  test.describe(`Q10 ${size}`, () => {
    test.use({ hasTouch: size !== "1440x900" });
    for (const name of NAMES)
      test(`Q10 ${name} ${size} (CF-N4): pressed on its words, Escape cancels the question alone`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const c = CONTROLS[name]!;
        await c.ready(page, size);
        const before = JSON.stringify(await c.items(page));
        await brought(page, c.opener, 0.6);
        const around = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"], aside, [data-inspector], [data-library]')].filter((e) => e.getClientRects().length).map((e) => `${e.id}${e.getAttribute("data-inspector")}${e.getAttribute("data-library")}`));
        const was = await around();
        for (const twice of [false, true]) {
          await page.locator(c.opener).click();
          await expect(page.locator(c.safe)).toBeFocused();
          const words = page.locator(".cf__words").first();
          const press = () => (size === "1440x900" ? words.click({ position: { x: 4, y: 4 } }) : words.tap({ position: { x: 4, y: 4 } }));
          await press();
          if (twice) await press();
          await expect(page.locator(c.acting), "a press on the words leaves it open").toBeVisible();
          const on = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
          await page.keyboard.press("Escape");
          note(info, { p: "Q10", name, size, focusWasOn: on, stillAsked: await page.locator(c.acting).count(), around: await around() });
          await expect(page.locator(c.acting), "Escape cancels it").toHaveCount(0);
          expect(await around(), "and nothing around it").toEqual(was);
          await expect(page.locator(c.opener)).toBeFocused();
        }
        expect(JSON.stringify(await c.items(page))).toBe(before);
      });
  });

test("Q10 the Playground's withdrawal (CF-N4): pressed on its words, Escape cancels it", async ({ page }, info) => {
  test.setTimeout(120_000);
  await sample(page, "1440x900");
  await page.getByTestId("seg-playground").click();
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search", { timeout: 30_000 });
  await page.getByTestId("pg-mode-inspect").click();
  if ((await page.getByTestId("pg-conditions").getAttribute("open")) === null) await page.getByTestId("pg-conditions-toggle").click();
  await page.getByTestId("pg-withdraw").click();
  const acting = page.getByTestId("pg-withdraw-confirm-button");
  await expect(acting).toBeVisible();
  await page.locator(".pg-cnote--real").click();
  note(info, { p: "Q10", name: "Playground", focusWasOn: await page.evaluate(() => document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName) });
  await page.keyboard.press("Escape");
  await expect(acting).toHaveCount(0);
  await expect(page.getByTestId("pg-withdraw")).toBeFocused();
});

/* ================================================================== Q4: aimed at, and pressed on and on */

const APPROVALS = ["Withdraw approval…", "Restore approval…"];
for (const [size, how, n, gap] of [["390x844", "tap", 6, 60], ["320x568", "tap", 3, 0], ["1440x900", "mouse", 6, 0], ["390x844", "Enter", 1, 0], ["390x844", "Space", 1, 0]] as const)
  test.describe(`${how} ${n}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`Q4 ${name} ${size} ${how} ${n} times (CSA-AC6, AC9): the acting button acts at once, once, and what follows it is not pressed`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const c = CONTROLS[name]!;
        await c.ready(page, size);
        const before = await c.items(page);
        await brought(page, c.opener, 0.7);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        await page.locator(c.opener).click();
        await expect(page.locator(c.acting)).toBeVisible();
        await frames(page, 3);
        const a = (await boxOf(page, c.acting))!;
        await hits(page);
        if (how === "tap" || how === "mouse") await pressed(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, n, gap, 0);
        else await page.locator(c.acting).press(how);
        await expect(page.locator(c.acting), "answered").toHaveCount(0);
        await expect.poll(async () => JSON.stringify(await c.items(page)), { message: "it acts" }).not.toBe(JSON.stringify(before));
        if (name === "Restore approval…") await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 20_000 });
        if (how === "tap" || how === "mouse") {
          // Then more, later, at every part of the place it stood, its edges and a tap's reach outside them included.
          await page.waitForTimeout(350);
          const settledAt = JSON.stringify(await c.items(page));
          for (const [x, y] of [[(a.left + a.right) / 2, (a.top + a.bottom) / 2], [a.left + 1, (a.top + a.bottom) / 2], [a.right - 1, (a.top + a.bottom) / 2], [(a.left + a.right) / 2, a.top - 14], [(a.left + a.right) / 2, a.bottom + 14]] as const)
            for (let i = 0; i < 2; i++) await pressed(page, cdp, how, Math.max(1, x), y, 1, 0, 0);
          await frames(page, 3);
          expect(JSON.stringify(await c.items(page)), "pressed on, it changes nothing more").toBe(settledAt);
          const reached = (await hits(page)).filter((h) => h !== "-" && !c.acting.includes(`"${h}"`));
          note(info, { p: "Q4", name, size, how, n, reached });
          expect(reached, "the controls that came to its place").toEqual([]);
        }
        const after = await c.items(page);
        if (!APPROVALS.includes(name)) {
          // One item goes, the one asked about; every other is as it was, in its order.
          expect(after.length).toBe(before.length - 1);
          const left = before.map((b) => JSON.stringify(b));
          const now = after.map((b) => JSON.stringify(b));
          const gone = left.findIndex((b, i) => b !== now[i]);
          expect([...left.slice(0, gone), ...left.slice(gone + 1)]).toEqual(now);
        }
        // The focus is somewhere, and named: never lost to the page. An act can take the focused button with it, and the focus is given its new
        // place a frame or two later (shell/focus-later.ts): so it is waited for, on an element that is in the page, drawn, and says what it is.
        const focused = () =>
          page.evaluate(() => {
            const e = document.activeElement;
            if (!e || e === document.body || e === document.documentElement) return "nothing";
            const says = e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.textContent?.trim();
            return e.isConnected && e.getClientRects().length > 0 && says ? "an element" : `not one a person can find: ${e.outerHTML.slice(0, 120)}`;
          });
        await expect.poll(focused, { message: "the focus is not lost" }).toBe("an element");
      });
  });

for (const [size, how] of [["320x568", "tap"], ["1440x900", "mouse"]] as const)
  test.describe(`the safe choice, ${size}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`Q4 ${name} ${size} (CSA-AC1, AC5): the safe choice pressed on and on by ${how} changes nothing`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const c = CONTROLS[name]!;
        await c.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        const before = JSON.stringify(await c.items(page));
        const reached: string[] = [];
        for (const [down, n, gap] of [[0.2, 2, 0], [0.5, 3, 40], [0.95, 6, 60], [0.95, 2, 250]] as const) {
          if (name === "Structure Remove") {
            // Presses that went on to the tree may have selected another element, or left the drawer: nothing authored, and enough was pressed then.
            if (!(await page.getByTestId("structure-ready@1").isVisible())) break;
            await page.getByTestId("structure-ready@1").click();
          }
          await brought(page, c.opener, down);
          await page.locator(c.opener).click();
          await expect(page.locator(c.acting)).toBeVisible();
          await frames(page, 3);
          const s = (await boxOf(page, c.safe))!;
          await hits(page);
          await pressed(page, cdp, how, (s.left + s.right) / 2, (s.top + s.bottom) / 2, n, gap, 0);
          await frames(page, 3);
          await page.waitForTimeout(40);
          reached.push(...(await hits(page)).slice(1));
          expect(JSON.stringify(await c.items(page)), `pressed ${n} times, ${gap} ms apart`).toBe(before);
          if (name === "Structure Remove") continue; // a press that went on may have selected something else, or closed the drawer
          await cancel(page, c);
        }
        note(info, { p: "Q4s", name, size, how, reached });
      });
  });

test("Q4 the words after a removal (CSA-AC6): they stay until the checks run, and then no longer say that they need to", async ({ page }) => {
  test.setTimeout(120_000);
  await states(page, "1440x900");
  await page.getByTestId("state-remove").click();
  await page.getByTestId("state-remove-confirm").click();
  const said = page.getByTestId("confirm-answer");
  await expect(said).toHaveText("The second state is removed. The checks need to run again.");
  await expect(said).toBeFocused();
  await page.getByTestId("draft-run-checks").click();
  await settled(page);
  await expect(page.getByText("The checks need to run again.")).toHaveCount(0);
});

/* ================================================================== Q5: with something else open, and from one question to the next */

test("Q5 data fields 390x844 (CSA-AC8): one question at a time; what is typed in an open editor stays; from one to the next, nothing acts", async ({ page }) => {
  test.setTimeout(180_000);
  await dataFields(page, "390x844");
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const before = JSON.stringify(await projectDraft(page));
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Typed, and not added");
  const all = ["roomNote", "floor", "view"];
  for (const how of ["mouse", "tap"] as const)
    for (const [i, first] of all.entries())
      for (const second of all.filter((n) => n !== first)) {
        await page.locator(id(`data-field-${first}-remove`)).click();
        await expect(page.locator(id(`data-field-${first}-remove-confirm`))).toBeVisible();
        await frames(page, 3);
        const p = (await boxOf(page, id(`data-field-${second}-remove`)))!;
        const [n, gap] = [[3, 0], [2, 30], [6, 60]][i]! as [number, number];
        if (p.pressable) await pressed(page, cdp, how, (p.left + p.right) / 2, (p.top + p.bottom) / 2, n, gap, 0);
        await frames(page, 3);
        expect(await page.locator('[data-testid$="-remove-confirm"]').count(), `${first}, then ${second}: one question at a time`).toBeLessThanOrEqual(1);
        expect(JSON.stringify(await projectDraft(page)), `${first}, then ${second}: nothing removed`).toBe(before);
        for (const x of all) if (await page.locator(id(`data-field-${x}-keep`)).count()) await page.locator(id(`data-field-${x}-keep`)).click();
      }
  await expect(page.getByTestId("new-field-name"), "what was typed is still there").toHaveValue("Typed, and not added");
});

test("Q5 a data field and a state 1440x900 (CSA-AC8): two questions of one panel, one at a time; from one to the next, and pressed on, nothing acts", async ({ page }) => {
  test.setTimeout(120_000);
  await states(page, "1440x900");
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Room note");
  await page.getByTestId("new-field-required").uncheck();
  await page.getByTestId("new-field-add").click();
  await expect(page.getByTestId("data-field-roomNote")).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  const now = async () => JSON.stringify(await sampleDraft(page));
  const before = await now();
  const field = { opener: id("data-field-roomNote-remove"), acting: id("data-field-roomNote-remove-confirm") };
  const state = CONTROLS["State Remove…"]!;
  for (const [first, second] of [[field, state], [state, field]] as const)
    for (const n of [1, 3, 5]) {
      await page.locator(first.opener).click();
      await expect(page.locator(first.acting)).toBeVisible();
      await brought(page, second.opener, 0.5);
      const p = (await boxOf(page, second.opener))!;
      expect(p.pressable, "the other control is there to be pressed").toBe(true);
      await pressed(page, cdp, "mouse", (p.left + p.right) / 2, (p.top + p.bottom) / 2, n, 40, 0);
      await frames(page, 3);
      await expect(page.locator(first.acting), `the first question has gone (${n} presses)`).toHaveCount(0);
      await expect(page.locator(second.acting), `the second is asked: each control opens and closes its own, and the presses are odd (${n})`).toBeVisible();
      expect(await now(), "nothing removed").toBe(before);
      await page.keyboard.press("Escape");
      await expect(page.locator(second.acting)).toHaveCount(0);
    }
});

test.describe("the phone's sheet", () => {
  test.use({ hasTouch: true });
  test("Q5 state Remove… 390x844 (CSA-AC8): above the sheet's own button, which says Approve…, repeated taps ask for nothing but this", async ({ page }) => {
    test.setTimeout(180_000);
    await sample(page, "390x844");
    await draftFrom(page, 1);
    await settled(page);
    await showInspector(page);
    if ((await page.getByTestId("sheet-primary").getAttribute("data-primary-id")) !== "approve") await page.getByTestId("sheet-primary").click();
    await expect(page.getByTestId("sheet-primary")).toHaveText(/^Approve/, { timeout: 30_000 });
    await toStates(page);
    await page.getByTestId("state-row-empty").click();
    const c = CONTROLS["State Remove…"]!;
    const { wrong, tried } = await repeated(page, "State Remove…", "tap", [0.5, 0.75, 0.8, 0.85]);
    expect(wrong).toEqual([]);
    expect(tried).toBeGreaterThan(10);
    await expect(page.getByTestId("approve-confirm"), "approval was never asked about").toHaveCount(0);
    expect(await asked(page, c)).toBe(false);
  });
});

test("Q5 discard 320x568 (S11): what is said in the draft's bar goes by itself while the question is open; neither answer moves", async ({ page }) => {
  test.setTimeout(120_000);
  const c = CONTROLS["Discard a draft"]!;
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, { models: ["scripted", "hosted-ai"] });
  await stubModel(page, "ex.expense-report-form", "structured-input");
  await newProject(page, "Drafts");
  await openNew(page, "screen");
  await page.getByTestId("build-prompt").fill("expense form");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-accept-1")).toBeVisible({ timeout: 30_000 });
  const toast = page.getByTestId("toast");
  await expect(toast, "it is still said, in the bar").toHaveAttribute("data-placed", "docked");
  await page.locator(c.opener).click();
  await frames(page, 3);
  const at = async () => [await boxOf(page, c.acting), await boxOf(page, c.safe)].map((b) => [b!.left, b!.top, b!.right, b!.bottom].map(Math.round));
  const before = await at();
  await expect(toast, "still there when the question was open").toHaveCount(1);
  await page.mouse.move(1, 1); // over nothing that would hold it
  await expect(toast).toHaveCount(0, { timeout: 20_000 });
  await frames(page, 3);
  expect(await at()).toEqual(before);
});

test("Q5 (CSA-AC4): a deliberate scroll while the question is open is kept; cancelled, the control has the focus and nothing is changed", async ({ page }) => {
  test.setTimeout(120_000);
  await states(page, "390x844");
  const c = CONTROLS["State Remove…"]!;
  const before = JSON.stringify(await c.items(page));
  await brought(page, c.opener, 0.5);
  await page.locator(c.opener).click();
  await expect(page.locator(c.acting)).toBeVisible();
  const panel = page.getByTestId("inspector");
  const box = (await panel.boundingBox())!;
  const at = () => panel.evaluate((p) => p.scrollTop);
  const was = await at();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -60);
  await expect.poll(at).toBeLessThan(was - 30);
  await frames(page, 6);
  const moved = await at();
  await page.keyboard.press("Escape");
  await expect(page.locator(c.acting)).toHaveCount(0);
  await expect(page.locator(c.opener)).toBeFocused();
  expect(Math.abs((await at()) - moved), "the panel stays where the person put it").toBeLessThanOrEqual(1);
  expect(JSON.stringify(await c.items(page))).toBe(before);
});

/* ================================================================== Q6: F-7 */

for (const size of ["360x640", "390x844", "320x568", "375x548"])
  test(`Q6 ${size} (F-7): from the version menu, the acting button is never drawn under the item pressed, from the moment it is there`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const under: Record<string, unknown> = {};
    for (const which of ["withdraw", "restore"] as const) {
      await CONTROLS[which === "withdraw" ? "Withdraw approval…" : "Restore approval…"]!.ready(page, size);
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("inspector")).toBeHidden();
      await expect(page.getByTestId("toggle-inspector")).toBeFocused();
      await watched(page);
      await openVersionMenu(page);
      const item = `version-${which}`;
      await page.evaluate(([a, q]) => (window as unknown as { look: (a: string, b: DOMRect) => void }).look(a!, document.querySelector(q!)!.getBoundingClientRect()), [id(`${which}-confirm-button`), id(item)]);
      await page.getByTestId(item).click();
      await expect(page.locator(id(`${which}-confirm-button`))).toBeVisible();
      await page.waitForTimeout(300);
      const all = await saw(page);
      expect(all.length, "it was looked at").toBeGreaterThan(3);
      under[which] = { under: all.filter((s) => s.over).length, nearest: Math.min(...all.map((s) => (s.outside ? CLEAR : Math.max(s.aside, s.away)))) };
      expect(await page.evaluate((s) => document.activeElement === document.querySelector(s), `${id(`${which}-confirm`)} button:last-child`), "the focus is on the safe choice").toBe(true);
    }
    note(info, { p: "Q6", size, under });
    for (const [which, s] of Object.entries(under) as Array<[string, { under: number; nearest: number }]>) {
      expect.soft(s.under, `${which}: readings with it under the item`).toBe(0);
      expect.soft(s.nearest, `${which}: the nearest it came`).toBeGreaterThanOrEqual(CLEAR - 0.6);
    }
  });

/* ================================================================== Q7: the Playground */

test("Q7 (CS-4): Escape in the Playground's withdrawal cancels it, and the focus is where it was", async ({ page }) => {
  test.setTimeout(120_000);
  await sample(page, "1440x900");
  await page.getByTestId("seg-playground").click();
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search", { timeout: 30_000 });
  await page.getByTestId("pg-mode-inspect").click();
  const withdraw = page.getByTestId("pg-withdraw");
  if ((await page.getByTestId("pg-conditions").getAttribute("open")) === null) await page.getByTestId("pg-conditions-toggle").click();
  const before = JSON.stringify(await withdrawals(page));
  await withdraw.click();
  await expect(page.getByTestId("pg-withdraw-confirm-button")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pg-withdraw-confirm-button")).toHaveCount(0);
  await expect(withdraw).toBeVisible();
  await expect(withdraw).toBeFocused();
  for (const key of ["Enter", "Space"]) {
    await withdraw.press(key);
    await expect(page.getByTestId("pg-withdraw-confirm-button")).toBeVisible();
    await page.keyboard.press(key);
    await expect(page.getByTestId("pg-withdraw-confirm-button")).toHaveCount(0);
    await expect(withdraw).toBeFocused();
  }
  expect(JSON.stringify(await withdrawals(page))).toBe(before);
});

for (const size of ["280x653", "320x568", "360x640"])
  test(`Q8 ${size} (IS-RL-6): however wide the text is drawn, Restore approval… on the canvas is beside its question's acting button, and a key's question stands as a pointer's`, async ({ page }, info) => {
    test.setTimeout(120_000);
    const own = CONTROLS["Restore approval…"]!;
    await own.ready(page, size);
    const canvas = id("refusal-restore");
    const shut = async () => {
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("inspector")).toBeHidden();
      await expect(page.getByTestId("toggle-inspector")).toBeFocused();
    };
    /** The two buttons: where they stand across, and how large they are. */
    const stand = () => page.evaluate((qs) => qs.flatMap((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return [r.left, r.width, r.height].map((n) => Math.round(n * 100) / 100); }), [own.acting, own.safe]);
    const whole = () => page.evaluate((qs) => qs.filter((q) => {
      const e = document.querySelector<HTMLElement>(q)!;
      const r = e.getBoundingClientRect();
      const seen = [r.left + 4, r.right - 4].every((x) => [r.top + 4, r.bottom - 4].every((y) => e.contains(document.elementFromPoint(x, y))));
      return !seen || e.scrollWidth > e.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth;
    }), [own.acting, own.safe]);
    const wrong: unknown[] = [];
    let least = Infinity;
    // Wider still, at 280 px, the longest word no longer fits beside the control: then only above or below it, as before.
    for (const wider of [-0.2, 0, 0.25, 0.5]) {
      await page.evaluate((n) => {
        const e = document.getElementById("wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "wider" }));
        e.textContent = `body * { letter-spacing: ${n}px !important; }`;
      }, wider);
      await showInspector(page);
      await page.locator(own.opener).click();
      const pointer = await stand();
      await cancel(page, own);
      await shut();
      await page.getByTestId("version-select").focus();
      await page.keyboard.press("ArrowUp");
      await expect(page.getByTestId("version-restore")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator(own.safe)).toBeFocused();
      const key = await stand();
      if (key.some((n, i) => Math.abs(n - pointer[i]!) > 0.1)) wrong.push({ wider, key, pointer });
      await cancel(page, own);
      for (const down of [1, 0.9, 0.82, 0.76, 0.7]) {
        await shut();
        await brought(page, canvas, down);
        const p = (await boxOf(page, canvas))!;
        await page.mouse.click((p.left + p.right) / 2, (p.top + p.bottom) / 2);
        await frames(page, 4);
        const a = (await boxOf(page, own.acting))!;
        const [side, away] = [Math.max(a.left - p.right, p.left - a.right), Math.max(a.top - p.bottom, p.top - a.bottom)];
        least = Math.min(least, side);
        const not = await whole();
        if (side <= 0 || Math.max(side, away) < CLEAR - 0.5 || not.length) wrong.push({ wider, down, side, away, not });
        await cancel(page, own);
      }
    }
    note(info, { q: "Q8", size, least });
    expect(wrong).toEqual([]);
  });

for (const size of ["280x620", "300x580", "320x568"])
  for (const how of ["tap", "mouse"] as const)
    test(`Q9 ${size} ${how} (CFR-1, CFR-3; CSA-AC1, AC3): Restore approval… on the canvas, pressed on and on at one place, restores nothing, and the open question stays where it is`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const own = CONTROLS["Restore approval…"]!;
      await own.ready(page, size);
      const cdp = await page.context().newCDPSession(page);
      const canvas = id("refusal-restore");
      const [W, H] = size.split("x").map(Number) as [number, number];
      const before = JSON.stringify(await own.items(page));
      await watched(page);
      const wrong: unknown[] = [];
      let [tried, least, k] = [0, Infinity, 0];
      pressing: for (const wider of [0, 1]) {
        await page.evaluate((n) => {
          const e = document.getElementById("wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "wider" }));
          e.textContent = `body * { letter-spacing: ${n}px !important; }`;
        }, wider);
        // At the foot of what is seen, where the question opens above the control; and higher, where it opens under it.
        for (const down of [1, 0.7])
          for (const [edge, out] of [["", 0], ["left", -1], ["right", -1], ["top", -1], ["bottom", -1], ...(how === "tap" ? [["left", 10], ["right", 10], ["top", 10], ["left", 15], ["right", 15], ["bottom", 15]] : [["left", -6], ["right", -6]])] as Array<[string, number]>) {
            await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
            await expect(page.getByTestId("inspector")).toBeHidden();
            await expect(page.getByTestId("toggle-inspector")).toBeFocused();
            await brought(page, canvas, down);
            const p = (await boxOf(page, canvas))!;
            const x = edge === "left" ? p.left - out : edge === "right" ? p.right + out : (p.left + p.right) / 2;
            const y = edge === "top" ? p.top - out : edge === "bottom" ? p.bottom + out : (p.top + p.bottom) / 2;
            const inside = x > 0 && y > 0 && x < W && y < H;
            await hits(page);
            if (inside) await pressed(page, cdp, how, x, y, 1, 0, 0, 12 + 4 * (k % 2));
            await frames(page, 3);
            // Outside the window, or so near another control that the tap was that one's: nothing was asked.
            if (!(await asked(page, own))) {
              await showInspector(page);
              continue;
            }
            const [first, safe] = [(await boxOf(page, own.acting))!, (await boxOf(page, own.safe))!];
            const clear = Math.max(first.left - p.right, p.left - first.right, first.top - p.bottom, p.top - first.bottom);
            least = Math.min(least, clear);
            const [n, gap] = [k % 2 ? 3 : 6, [70, 0, 140, 25, 250][k % 5]!];
            k++;
            await page.waitForTimeout(gap);
            await pressed(page, cdp, how, x, y, n - 1, gap, 0, 12 + 4 * (k % 2));
            await frames(page, 5);
            tried++;
            const reached = await hits(page);
            const last = await boxOf(page, own.acting);
            const changed = reached.some((h) => own.acting.includes(`"${h}"`)) || JSON.stringify(await own.items(page)) !== before;
            // The question may close only by its own safe choice, if that is where the presses fell from the first.
            const over = Math.max(safe.left - x, x - safe.right, safe.top - y, y - safe.bottom) <= REACH;
            const moved = last ? Math.abs(last.top - first.top) > 0.5 || Math.abs(last.left - first.left) > 0.5 : !over;
            if (changed || moved || clear < CLEAR - 0.01) wrong.push({ wider, down, edge, out, n, gap, clear, changed, moved: last ? last.top - first.top : "gone", reached });
            if (changed) break pressing;
            await cancel(page, own);
          }
      }
      note(info, { q: "Q9", size, how, tried, least, wrong });
      expect(wrong).toEqual([]);
      expect(tried, "the places it was pressed at").toBeGreaterThan(20);
      // Meant, it is cancelled and restored at once, from the same place.
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("toggle-inspector")).toBeFocused();
      const meant = async (q: string) => {
        const b = (await boxOf(page, q))!;
        await pressed(page, cdp, how, (b.left + b.right) / 2, (b.top + b.bottom) / 2, 1, 0, 0);
      };
      for (const answer of [own.safe, own.acting]) {
        if (answer === own.acting) {
          await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
          await expect(page.getByTestId("toggle-inspector")).toBeFocused();
        }
        await brought(page, canvas, 1);
        await meant(canvas);
        await expect(page.locator(own.acting)).toBeVisible();
        await frames(page, 3);
        await page.locator(answer).evaluate((e) => e.scrollIntoView({ block: "nearest", behavior: "instant" }));
        await meant(answer);
        await expect(page.locator(own.acting)).toHaveCount(0, { timeout: 30_000 });
        if (answer === own.safe) expect(JSON.stringify(await own.items(page)), "cancelled, nothing is changed").toBe(before);
      }
      await expect(page.getByTestId("version-status"), "meant, it restores").not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
    });
