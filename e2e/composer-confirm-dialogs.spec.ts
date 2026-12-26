/**
 * Shared Confirmation Dialogs, CSA-2 (docs/repositioning/d1-publication/functional/CONFIRMATION-DIALOGS.md; A6-DECISIONS.md section 43), in the page:
 * one set of checks over a table of the controls whose confirmation is a modal dialog (confirm-dialogs.ts). Experimental build, at both A2UI
 * versions. Written before the application changed, against main at d1a0f92 (failing first). The connected dialogs are composer-local-confirm-dialogs.spec.ts's.
 *
 *   - M1 (CSA-AC1, AC3, AC4)  Each control pressed two, three and six times at one place, by mouse and tap, inside every edge and up to 15 px outside,
 *                             from no gap at all, wherever it stands: nothing it asks about happens, the acting button is 36 px clear from the
 *                             moment it is in the document, both buttons and some words are seen, and cancelling gives the page back.
 *   - M2 (CSA-AC2, AC12)      The same on a page pinched larger; where the acting button is outside what is seen, words say where, and it can be reached.
 *   - M3 (CSA-AC5, AC10)      Enter and Space twice, Enter held; the focus; Escape, from the dialog's words too, cancels it and nothing behind it; role,
 *                             name, description, target height, axe, no overflow; words that do not fit are scrolled, by key as well.
 *   - M4 (CSA-AC6, AC9)       Aimed at, the acting button acts at once, by mouse, tap, Enter and Space, once; pressed on and on, nothing else is
 *                             reached, and what is stored does not change again.
 *   - M5 (CSA-AC8)            With an editor or another question open.
 *   - M7 (CSA-AC2, AC6; S4)   Pinched, and acted on: nothing moves, and the taps that go on meet no control.
 *   - M6 (S2, S9)             The text drawn at other widths, as other machines draw it: as M1.
 *
 * The suites ask for reduced motion; these presses are made with motion as most people have it. Agent-free and local; every value is synthetic.
 * Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { DIALOGS, aimed, ask, focused, keep, open, projects, repeated, stored } from "./confirm-dialogs";
import { CLEAR, REACH, boxOf, brought, dataFields, frames, hits, id, pressed, projectDraft, seen, watched } from "./confirmations";
import { toProjects } from "./a6-3b";
import { newProject } from "./v5";
import { openVersionMenu } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: process.env.CSA_MOTION === "reduce" ? "reduce" : "no-preference" } });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Evidence runs only: each case's observations as JSON lines. */
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => {
  if (process.env.CSA_OBS) appendFileSync(process.env.CSA_OBS, JSON.stringify({ project: info.project.name, ...o }) + "\n");
};
const NAMES = Object.keys(DIALOGS);
/** Evidence sweeps only: more sizes for M3, M4 and M6, other sizes for M1, another pinch for M2. */
const WIDE = !!process.env.CSA_WIDE;
const SIZES = JSON.parse(process.env.CSA_SIZES ?? '[["320x568","tap",[0.1,0.5,0.95]],["390x844","tap",[0.35,0.65]],["844x390","tap",[0.2,0.8]],["1440x900","mouse",[0.1,0.6]]]') as Array<[string, "tap" | "mouse", number[]]>;
/** Where a dialog's words do not all fit: a phone on its side. */
const TALL = [["Approve a draft, the phone's sheet", "568x320"], ["Approve, the Checks tab", "360x320"]] as const;
/** Where in what is seen M7 presses. */
const AIM = JSON.parse(process.env.CSA_AIM ?? "[0.5, 0.5]") as [number, number];
const PINCH = JSON.parse(process.env.CSA_PINCH ?? "[2]") as number[];

/* ================================================================== M1: repeated at one place */

for (const [size, how, downs, names] of [...SIZES.map((s) => [...s, NAMES] as const), ...(process.env.CSA_SIZES ? [] : TALL.map(([name, size]) => [size, "tap", [0.5], [name]] as const))])
  test.describe(`${size}, by ${how}, ${names.length}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of names)
      test(`M1 ${name} ${size} ${how} (${DIALOGS[name]!.finding}; CSA-AC1, AC3, AC4): pressed again and again at one place, nothing happens`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await DIALOGS[name]!.ready(page, size);
        const { tried, opened, near, wrong } = await repeated(page, DIALOGS[name]!, how, downs);
        note(info, { p: "M1", name, size, how, tried, opened, nearest: near.length ? Math.min(...near) : null, wrong });
        expect(wrong, "where a press acted, or the acting button was nearer than 36 px or not seen").toEqual([]);
        expect(opened, "it asked").toBeGreaterThan(0);
        expect(tried).toBeGreaterThanOrEqual(5);
      });
  });

/* ================================================================== M6: the text drawn at other widths */

test.describe("other fonts", () => {
  test.use({ hasTouch: true });
  for (const name of NAMES)
    for (const [size, spacing] of [["320x568", 1.2], ["390x844", 0.6], ...(WIDE ? ([["844x390", 0.6], ["1440x900", 1.2]] as const) : [])] as const)
      test(`M6 ${name} ${size}, letters ${spacing} px further apart: as M1`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await DIALOGS[name]!.ready(page, size);
        await page.addStyleTag({ content: `* { letter-spacing: ${spacing}px !important; }` });
        await frames(page, 3);
        const { tried, opened, near, wrong } = await repeated(page, DIALOGS[name]!, "tap", [0.5]);
        note(info, { p: "M6", name, size, spacing, tried, opened, nearest: near.length ? Math.min(...near) : null, wrong });
        expect(wrong).toEqual([]);
        expect(opened).toBeGreaterThan(0);
      });
});

/* ================================================================== M2: pinched */

test.describe("a page pinched larger", () => {
  test.use({ hasTouch: true, isMobile: true });
  const all = PINCH.flatMap((pinch) => NAMES.map((name) => [name, pinch] as const));
  if (!process.env.CSA_PINCH) all.push(["Approve, the Checks tab", 3], ["Remove what was copied", 3], ["Remove…, a project's menu", 1.5]);
  for (const [name, pinch] of all)
    test(`M2 ${name} 390x844 pinched to ${pinch} (${DIALOGS[name]!.finding}; CSA-AC2, AC12): tapped again and again wherever it is in what is seen`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const d = DIALOGS[name]!;
      await d.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await watched(page);
      const before = await stored(page);
      if (d.scrolls && !d.show) await brought(page, d.opener, 0.5);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: pinch });
      const wrong: unknown[] = [];
      let [tried, outside] = [0, 0];
      const aim = async (across: number, down: number) => {
        await d.show?.(page);
        await aimed(page, d.opener, across, down);
      };
      for (const across of [0.15, 0.85])
        for (const down of [0.1, 0.5, 0.9]) {
          await aim(across, down);
          const [p, v] = [(await boxOf(page, d.opener))!, await seen(page)];
          const [x, y] = [(p.left + p.right) / 2 - v.x, (p.top + p.bottom) / 2 - v.y];
          if (!p.pressable || x < 2 || y < 2 || x > v.w - 2 || y > v.h - 2) continue;
          await pressed(page, cdp, "tap", x, y, 1, 0, 0, REACH / pinch);
          await expect(page.locator(d.acting), "it asks").toBeVisible();
          await frames(page, 4);
          const [now, a, s] = [await seen(page), (await boxOf(page, d.acting))!, (await boxOf(page, d.safe))!];
          if (Math.abs(now.x - v.x) > 0.6 || Math.abs(now.y - v.y) > 0.6) wrong.push({ across, down, moved: [now.x - v.x, now.y - v.y] });
          const clear = Math.max(p.left - a.right, a.left - p.right, p.top - a.bottom, a.top - p.bottom);
          if (clear < CLEAR) wrong.push({ across, down, clear });
          if (s.left < now.x - 1 || s.right > now.x + now.w + 1 || s.top < now.y - 1 || s.bottom > now.y + now.h + 1) wrong.push({ across, down, safeNotSeen: s, seen: now });
          if (a.left < now.x - 1 || a.right > now.x + now.w + 1 || a.top < now.y - 1 || a.bottom > now.y + now.h + 1) {
            outside++;
            const said = await page.evaluate(([l, t, w, h]) => [...document.querySelectorAll("dialog p")].some((e) => { const r = e.getBoundingClientRect(); return /^“.+” is (above|below|to the left|to the right|(above|below), to the (left|right))\.$/.test(e.textContent!.trim()) && r.width > 0 && r.left >= l! - 1.5 && r.right <= l! + w! + 1.5 && r.top >= t! - 1.5 && r.bottom <= t! + h! + 1.5; }), [now.x, now.y, now.w, now.h]);
            if (!said) wrong.push({ across, down, notSaid: { acting: a, safe: s, seen: now } });
            if (!(await page.locator(d.acting).isEnabled())) wrong.push({ across, down, disabled: true });
            // One Tab from the safe choice, which brings it into view.
            await page.keyboard.press("Tab");
            await frames(page, 3);
            const [then, b] = [await seen(page), (await boxOf(page, d.acting))!];
            if (!(await page.locator(d.acting).evaluate((e) => e === document.activeElement)) || b.right < then.x || b.left > then.x + then.w || b.bottom < then.y || b.top > then.y + then.h) wrong.push({ across, down, notReached: b, then });
          }
          else {
            await keep(page, d);
            await frames(page, 2);
            const then = await seen(page);
            if (Math.abs(then.x - v.x) > 0.6 || Math.abs(then.y - v.y) > 0.6) wrong.push({ across, down, cancelledTo: [then.x - v.x, then.y - v.y] });
          }
          await keep(page, d);
          for (const [n, gap] of [[2, 0], [3, 30], [6, 90]] as const) {
            await aim(across, down);
            const [q, u] = [(await boxOf(page, d.opener))!, await seen(page)];
            await hits(page);
            await pressed(page, cdp, "tap", (q.left + q.right) / 2 - u.x, (q.top + q.bottom) / 2 - u.y, n, gap, 0, REACH / pinch);
            await frames(page, 3);
            tried++;
            const reached = await hits(page);
            await page.waitForTimeout(60);
            const changed = (await stored(page)) !== before || (await d.acted(page));
            if (changed) {
              wrong.push({ across, down, n, gap, reached, changed });
              break;
            }
            await keep(page, d);
          }
          if ((await stored(page)) !== before) break;
        }
      note(info, { p: "M2", name, pinch, tried, outside, wrong });
      expect(wrong, "where a tap acted, or the acting button was nearer than 36 px or could not be found").toEqual([]);
      expect(tried).toBeGreaterThanOrEqual(6);
    });
});

test.describe("a page pinched larger, acted on", () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const pinch of process.env.CSA_PINCH ? PINCH : [2])
    for (const [name, others] of [...NAMES.map((n) => [n, 0] as const), ["Remove…, a project's menu", 3] as const])
      test(`M7 ${name}${others ? ", of five" : ""} 390x844 pinched to ${pinch} (${DIALOGS[name]!.finding}; CSA-AC2, AC6): once it has acted what is seen does not move, and taps that go on meet no control`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const d = DIALOGS[name]!;
        await d.ready(page, "390x844");
        // More of them below, which come up to the place.
        for (let i = 0; i < others; i++) {
          await newProject(page, `Another ${i}`);
          await toProjects(page);
        }
        const count = (await projects(page)).length;
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        const before = await stored(page);
        if (d.scrolls && !d.show) await brought(page, d.opener, 0.5);
        await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: pinch });
        await d.show?.(page);
        const on = async (q: string) => {
          const [b, v] = [(await boxOf(page, q))!, await seen(page)];
          return { x: (b.left + b.right) / 2 - v.x, y: (b.top + b.bottom) / 2 - v.y };
        };
        await aimed(page, d.opener, 0.5, 0.5);
        const o = await on(d.opener);
        await pressed(page, cdp, "tap", o.x, o.y, 1, 0, 0, REACH / pinch);
        await expect(page.locator(d.acting), "it asks").toBeVisible();
        await frames(page, 3);
        await aimed(page, d.acting, AIM[0], AIM[1]);
        const [a, v] = [await on(d.acting), await seen(page)];
        await hits(page);
        await pressed(page, cdp, "tap", a.x, a.y, 6, 90, 0, REACH / pinch);
        await expect.poll(async () => (others ? (await projects(page)).length === count - 1 : d.acted(page)), { message: "it acts" }).toBe(true);
        await page.waitForTimeout(350);
        const settledAt = await stored(page);
        expect(settledAt).not.toBe(before);
        for (let i = 0; i < 3; i++) await pressed(page, cdp, "tap", a.x, a.y, 1, 0, 0, REACH / pinch);
        await frames(page, 3);
        const w = await seen(page);
        const reached = (await hits(page)).filter((h) => h !== "-" && !d.acting.includes(`"${h}"`) && !h.startsWith("project-delete-confirm-"));
        note(info, { p: "M7", name, others, pinch, moved: [Math.round(w.x - v.x), Math.round(w.y - v.y)], reached });
        expect(reached, "the controls that came to its place").toEqual([]);
        expect(Math.max(Math.abs(w.x - v.x), Math.abs(w.y - v.y)), "what is seen is where it was").toBeLessThan(1);
        expect(await stored(page), "pressed on, it changes nothing more").toBe(settledAt);
      });
});

/* ================================================================== M3: keys, focus, Escape, words */

for (const name of NAMES)
  for (const size of ["390x844", "740x360", ...(WIDE ? ["280x653", "320x568"] : []), ...TALL.filter(([n]) => n === name).map(([, s]) => s)])
    test(`M3 ${name} ${size} (CSA-AC5, AC10): Enter, Space, Escape, the focus, and what assistive technology is given`, async ({ page }) => {
      test.setTimeout(180_000);
      const d = DIALOGS[name]!;
      await d.ready(page, size);
      const before = await stored(page);
      const opener = page.locator(d.opener).first();
      const around = () => page.evaluate(() => [...document.querySelectorAll("aside, [data-inspector], [data-library]")].filter((e) => e.getClientRects().length).map((e) => `${e.id} ${e.getAttribute("data-inspector")} ${e.getAttribute("data-library")}`).join());
      const panels = await around();
      const wide = await page.evaluate(() => Math.max(window.innerWidth, document.documentElement.scrollWidth));
      const on = async (what: string | undefined, why: string) => {
        if (what === "new-project-open") return;
        await expect.poll(() => focused(page), { message: why }).toMatch(new RegExp(`^${what ?? ""}`));
        if (!what) await expect(opener).toBeFocused();
      };
      for (const key of ["Enter", "Space"])
        for (const n of [2, 3]) {
          await d.show?.(page);
          await opener.focus();
          for (let i = 0; i < n; i++) await page.keyboard.press(key);
          await frames(page);
          expect(await stored(page), `${key} ${n} times`).toBe(before);
          await keep(page, d);
        }
      await d.show?.(page);
      await opener.focus();
      for (let i = 0; i < 15; i++) await page.keyboard.down("Enter"); // the first is a press, the others repeats
      await page.keyboard.up("Enter");
      await frames(page);
      expect(await stored(page), "Enter held").toBe(before);
      await keep(page, d);

      // Asked: a modal dialog, named by its question; the focus is on the safe choice, and the acting button is one Tab after it.
      await ask(page, d, "key");
      const dialog = page.locator(d.dialog);
      expect(await dialog.evaluate((e) => e.matches("dialog:modal"))).toBe(true);
      await expect(page.locator(d.safe)).toBeFocused();
      const said = await dialog.evaluate((e) => {
        const words = (attr: string) => (e.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.textContent?.trim() ?? "").join(" ");
        return { name: words("aria-labelledby"), about: words("aria-describedby"), all: e.textContent!.trim() };
      });
      expect(said.name, "the question is named").toMatch(/\?/);
      // What happens is its description; the two restore dialogs say it in the question itself (words.ts).
      expect((said.about || said.name.split("?")[1]!).length, "the consequence is given").toBeGreaterThan(20);
      expect(await page.locator(d.acting).textContent(), "the button names the act").toMatch(/^(Remove|Discard draft|Approve for A2UI)/);
      for (const q of [d.acting, d.safe]) {
        const b = (await boxOf(page, q))!;
        expect(b.bottom - b.top, "tall enough for a finger").toBeGreaterThanOrEqual(43.5);
        expect(b.pressable && b.top >= 0 && b.bottom <= Number(size.split("x")[1]), "seen, however tall the dialog").toBe(true);
      }
      const whole = (await boxOf(page, d.dialog))!;
      const words = page.locator(`${d.dialog} .cfd__words, ${d.dialog}:not(:has(.cfd__words))`);
      expect(await words.evaluate((e) => e.scrollWidth - e.clientWidth), "no word is cut off at its side").toBeLessThanOrEqual(1);
      expect(whole.top >= 0 && whole.left >= 0 && whole.bottom <= Number(size.split("x")[1]) && whole.right <= Number(size.split("x")[0]), "all of it is in the window: its words scroll, it does not leave").toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "it makes the page no wider").toBeLessThanOrEqual(wide);
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include(d.dialog).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.keyboard.press("Tab");
      await expect(page.locator(d.acting)).toBeFocused();
      // Round and round inside it, either way.
      for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
        await page.keyboard.press(key);
        expect(await dialog.evaluate((e) => e.contains(document.activeElement) && e !== document.activeElement), key).toBe(true);
      }
      await expect(page.locator(d.acting)).toBeFocused();
      // And from a press on its words, which leaves the focus on the dialog itself.
      await page.locator(`${d.dialog} h2`).click();
      await page.keyboard.press("Shift+Tab");
      await expect(page.locator(d.acting)).toBeFocused();
      // Words that do not all fit are reached and scrolled by key.
      if (TALL.some(([n, s]) => n === name && s === size)) expect(await words.evaluate((e) => e.scrollHeight - e.clientHeight), "its words do not all fit here").toBeGreaterThan(1);
      if (await words.evaluate((e) => e.scrollHeight > e.clientHeight + 1)) {
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(words).toBeFocused();
        await page.keyboard.press("End");
        await expect.poll(() => words.evaluate((e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 2)).toBe(true);
      }

      // Escape cancels it and nothing behind it, from the safe choice, from the acting button, and after a press on its words (CF-N4). So does the safe choice.
      for (const from of ["safe", "acting", "words", "words", "chosen"]) {
        if (await open(page, d)) await page.keyboard.press("Escape"), await expect(dialog).toHaveCount(0);
        await ask(page, d, "key");
        if (from === "acting") await page.keyboard.press("Tab");
        if (from === "words") await page.locator(`${d.dialog} h2`).click();
        await expect(page.locator(d.acting), "a press on its words leaves it open").toBeVisible();
        await page.keyboard.press(from === "chosen" ? "Enter" : "Escape");
        await expect(dialog).toHaveCount(0);
        expect(await around(), `what was open behind it is (${from})`).toBe(panels);
        await on(d.back, `the focus, once cancelled (${from})`);
      }
      expect(await stored(page)).toBe(before);
    });

/* ================================================================== M4: aimed at, and pressed on and on */

for (const [size, how, n, gap] of [["390x844", "tap", 6, 60], ["1440x900", "mouse", 6, 0], ["390x844", "Enter", 1, 0], ["1440x900", "Space", 1, 0], ["390x844", "Enter held", 1, 0], ...(WIDE ? ([["320x568", "tap", 3, 0], ["844x390", "tap", 6, 150], ["768x1024", "tap", 2, 350]] as const) : [])] as const)
  test.describe(`${how} ${n}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`M4 ${name} ${size} ${how} ${n} times (CSA-AC6, AC9): the acting button acts at once, once, and what follows it is not pressed`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const d = DIALOGS[name]!;
        await d.ready(page, size);
        const before = await stored(page);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        await ask(page, d);
        await frames(page, 2);
        const a = (await boxOf(page, d.acting))!;
        await hits(page);
        // Where the focus is whenever the page has changed and the dialog is gone: never on what asked, where a key held down would ask again.
        await page.evaluate((opener) => {
          const again: string[] = ((window as unknown as { again: string[] }).again = []);
          new MutationObserver(() => !document.querySelector("dialog[open]") && document.activeElement?.matches(opener) && again.push(document.activeElement.textContent!)).observe(document, { childList: true, subtree: true, attributes: true });
        }, d.opener);
        if (how === "tap" || how === "mouse") await pressed(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, n, gap, 0);
        else {
          await page.locator(d.acting).focus();
          if (how === "Enter held") {
            for (let i = 0; i < 12; i++) {
              await page.keyboard.down("Enter");
              await page.waitForTimeout(33);
            }
            await page.keyboard.up("Enter");
          } else await page.keyboard.press(how);
        }
        await expect(page.locator(d.dialog), "answered").toHaveCount(0, { timeout: 30_000 });
        await expect.poll(() => d.acted(page), { message: "it acts" }).toBe(true);
        await page.waitForTimeout(350);
        const settledAt = await stored(page);
        expect(settledAt).not.toBe(before);
        if (how === "tap" || how === "mouse") {
          // Then more, later, at every part of the place it stood, its edges and a tap's reach outside them included.
          for (const [x, y] of [[(a.left + a.right) / 2, (a.top + a.bottom) / 2], [a.left + 1, (a.top + a.bottom) / 2], [a.right - 1, (a.top + a.bottom) / 2], [(a.left + a.right) / 2, a.top - 14], [(a.left + a.right) / 2, a.bottom + 14]] as const)
            for (let i = 0; i < 2; i++) await pressed(page, cdp, how, Math.max(1, x), y, 1, 0, 0);
          await frames(page, 3);
        } else if (how !== "Enter held") await expect.poll(() => focused(page), { message: "the focus has a named place" }).toMatch(typeof d.after === "string" ? new RegExp(`^${d.after}`) : d.after);
        expect(await stored(page), "pressed on, it changes nothing more").toBe(settledAt);
        expect(await page.evaluate(() => (window as unknown as { again: string[] }).again), "the focus is not given back to what asked").toEqual([]);
        const reached = (await hits(page)).filter((h) => h !== "-" && !d.acting.includes(`"${h}"`) && !h.startsWith("project-delete-confirm-"));
        note(info, { p: "M4", name, size, how, n, reached, focus: await focused(page) });
        // A key held is pressed on what has the focus then, and changes nothing (above).
        if (how !== "Enter held") expect(reached, "the controls that came to its place").toEqual([]);
        else expect(await page.locator(d.dialog).count() || reached.some((h) => d.opener.includes(`"${h}"`)), "it is not asked again").toBeFalsy();
        // Enter held after a removal is pressed on what has the focus then, New project: its form opens, and nothing is made.
        if (how !== "Enter held") expect(await page.locator("dialog[open]").count()).toBe(0);
      });
  });

/* ================================================================== M5: with something else open */

test("M5 (CSA-AC8; S7): a question open in the inspector is cancelled when the version menu's Discard draft… asks, and an editor's text stays", async ({ page }) => {
  test.setTimeout(180_000);
  await dataFields(page, "1440x900");
  const fields = JSON.stringify(await projectDraft(page));
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Half typed");
  const d = DIALOGS["Discard draft…, the version menu"]!;
  await ask(page, d);
  await page.keyboard.press("Escape");
  await expect(page.locator(d.dialog)).toHaveCount(0);
  await expect(page.getByTestId("new-field-name"), "what was typed is there").toHaveValue("Half typed");
  await page.getByTestId("new-field-cancel").or(page.getByTestId("add-data-field")).first().click();
  await page.locator(id("data-field-floor-remove")).click();
  await expect(page.locator(id("data-field-floor-remove-confirm"))).toBeVisible();
  await openVersionMenu(page);
  await page.getByTestId("version-discard").click();
  await expect(page.locator(d.acting)).toBeVisible();
  await expect(page.locator(id("data-field-floor-remove-confirm")), "one question at a time").toHaveCount(0);
  await page.locator(d.safe).click();
  await expect(page.locator(d.dialog)).toHaveCount(0);
  expect(JSON.stringify(await projectDraft(page))).toBe(fields);
});
