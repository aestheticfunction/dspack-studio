/**
 * Recoverable removals, CSA-3 (docs/repositioning/d1-publication/functional/CONFIRMATION-RECEIPTS.md; A6-DECISIONS.md section 46; the contract is
 * CONFIRMATION-SAFETY.md, section 7), in the page: one set of checks over the two lists a receipt is for, an example in a draft and a step in an
 * outline. Experimental build, at both A2UI versions. Run first against main's own artifact at efa45d9, where it fails (failing first).
 *
 *   - R1 (CSA-AC6, AC7, AC9)   Remove pressed two, three and six times at one place, by mouse and tap, inside every edge and up to 15 px outside,
 *                              from no gap at all: one item goes, the one pressed; no other control is reached, so nothing more is removed and
 *                              nothing is put back; a receipt stands where the item stood, Put back 36 px clear of the pressed control; the focus
 *                              is on its words and Put back is the next Tab stop. Aimed at, Put back acts at once and the list is exactly as before.
 *   - R2 (CSA-AC6, AC9)        Put back pressed again and again: the item returns once, whole; nothing else is reached; the focus is on the item.
 *   - R3 (CSA-AC10)            Enter and Space twice, Enter held, on Remove and on Put back.
 *   - R4 (section 7)           Every row of the contract: position, several receipts in any order, an edit, a removal, a reorder and an addition in
 *                              between, an id a receipt holds, a state that is gone, a data field that is gone, a draft changed in another tab.
 *   - R5 (section 7)           How long: gone with a reload, another version, another composition, an approval, a discard, another project; the
 *                              outline's with its creation and its discard. Kept while the same draft or outline is only looked away from.
 *   - R6 (CSA-AC10, AC11)      Role, name, description, target size, axe, no overflow, at five sizes and from 280 px; the text drawn wider.
 *   - R7 (CSA-AC13)            Nothing new is stored: the draft after a put back is the draft before; a created journey holds no key.
 *   - R8 (section 7)           Ported from the independent review of CSA-3 (recoverable-removals-review/probes/rv-contract.spec.ts, G1a, G1b and G2), for the
 *                              two protections no test above fails without (its negative controls f and i): what is pressed is what goes, decided
 *                              at the press, though the edit is applied later; and another project opened while the workspace is not on screen.
 *   - CF-N1                    A data field added or removed: "The checks need to run again." is said until the checks run, and then no longer.
 *
 * The suites ask for reduced motion; the presses are made with motion as most people have it (CSA_MOTION=reduce for the other). Agent-free and
 * local; every value is synthetic. Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";
import { appendFileSync, readFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { aimed, focused, stored } from "./confirm-dialogs";
import { CLEAR, GAPS, HOLDS, REACH, boxOf, brought, frames, hits, id, points, pressed, sample, sampleDraft, seen, settled, sizeOf, toStates, watched } from "./confirmations";
import { newProject, noSidewaysScroll, openNew, SCREENS, seed, start, storedFlows } from "./v5";
import { chooseVersion, confirmApproval, draftFrom, openSample, openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: process.env.CSA_MOTION === "reduce" ? "reduce" : "no-preference" } });

type Json = Record<string, any>;
type How = "mouse" | "tap";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** Evidence runs only: each case's observations as JSON lines. */
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => {
  if (process.env.CSA_OBS) appendFileSync(process.env.CSA_OBS, JSON.stringify({ project: info.project.name, ...o }) + "\n");
};
/** Which of section 6's counts, gaps and holds a sequence gets is turned by this, so that a sweep (CSA_TURN=1, 2, …) makes other combinations than the suite's. */
const TURN = Number(process.env.CSA_TURN ?? 0);
const SIZES = JSON.parse(process.env.CSA_SIZES ?? '[["320x568","tap",[0.15,0.8]],["390x844","tap",[0.3,0.7]],["360x640","tap",[0.2,0.8]],["844x390","tap",[0.4,0.7]],["768x1024","tap",[0.3,0.6]],["1440x900","mouse",[0.2,0.6]]]') as Array<[string, How, number[]]>;

/* ================================================================== the two lists */

interface List {
  /** Bring the page, at a size, to the list, with five items. */
  ready: (page: Page, size: string) => Promise<void>;
  /** Every item, whole and in order: what a removal and a put back may change. */
  items: (page: Page) => Promise<Json[]>;
  keyOf: (item: Json) => string;
  /** The items' keys in the order drawn. */
  keys: (page: Page) => Promise<string[]>;
  remove: (page: Page, key: string) => Promise<string>;
  receipt: (page: Page, key: string) => Promise<string | null>;
  /** What has the focus once an item is back. */
  item: (page: Page, key: string) => Promise<string>;
}
const part = (receipt: string, p: string) => receipt.replace('"]', `-${p}"]`);
const named = (selector: string) => selector.slice(14, -2);
const titles = (page: Page) => page.locator('[data-testid^="flow-plan-title-"]').evaluateAll((all) => all.map((e) => (e as HTMLInputElement).value));
const projectOf = new WeakMap<Page, string>();

const LISTS: Record<string, List> = {
  "an example": {
    ready: async (page, size) => {
      await sample(page, size);
      await draftFrom(page, 1);
      await settled(page);
      await showInspector(page);
      await page.getByTestId("tab-examples").click();
      await expect(page.getByTestId("examples-list")).toBeVisible();
    },
    items: async (page) => (await sampleDraft(page)).scenarios as Json[],
    keyOf: (s) => s.id as string,
    keys: (page) => page.locator('[data-testid="examples-list"] [data-testid^="example-"]').evaluateAll((all) => all.map((e) => e.getAttribute("data-testid")!.slice(8))),
    remove: async (_, key) => id(`remove-${key}`),
    receipt: async (page, key) => ((await page.locator(id(`receipt-${key}`)).count()) ? id(`receipt-${key}`) : null),
    item: async (_, key) => id(`example-${key}`),
  },
  "an outline's step": {
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      await start(page);
      projectOf.set(page, await newProject(page, "Outline"));
      await openNew(page, "journey");
      await page.getByTestId("journey-teammate-onboarding").click();
      await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
      for (const [i, title] of [[3, "Billing"], [4, "All set"]] as const) {
        await page.getByTestId("flow-plan-add").click();
        await page.getByTestId(`flow-plan-title-${i}`).fill(title);
        await page.getByTestId(`flow-plan-goal-${i}`).fill(`What “${title}” is for.`);
      }
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    },
    items: (page) =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLInputElement>('[data-testid^="flow-plan-title-"]')].map((t, i) => {
          const g = (k: string) => document.querySelector<HTMLInputElement>(`[data-testid="flow-plan-${k}-${i}"]`);
          // The screen as chosen, suggested or left waiting: its name and what it is, not its picture, which is drawn when there is time.
          const pick = g("chosen") ?? g("suggested");
          return { title: t.value, goal: g("goal")!.value, intent: g("intent")!.value, pick: pick ? `${pick.getAttribute("data-testid")!.split("-")[2]}: ${pick.querySelector(".bw-item__text")!.textContent}` : ((g("waiting") ?? g("drafted"))?.textContent ?? null) };
        }),
      ),
    keyOf: (s) => s.title as string,
    keys: titles,
    remove: async (page, key) => id(`flow-plan-remove-${(await titles(page)).indexOf(key)}`),
    receipt: async (page, key) => {
      const n = await page.locator('[data-testid^="flow-plan-gone-"][data-receipt]').evaluateAll((all, k) => all.findIndex((r) => r.querySelector(".cf-rc__words")!.textContent!.includes(`“${k}”`)), key);
      return n < 0 ? null : id(`flow-plan-gone-${n}`);
    },
    item: async (page, key) => id(`flow-plan-step-${(await titles(page)).indexOf(key)}`),
  },
};
const NAMES = Object.keys(LISTS);
const EXAMPLES = LISTS["an example"]!;
const OUTLINE = LISTS["an outline's step"]!;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** The items once they are as expected, or as they are after two seconds: what an edit stores is stored a moment later, later still on a busy machine. */
async function itemsWhen(page: Page, list: List, expected: unknown) {
  let now = await list.items(page);
  for (let i = 0; i < 40 && !same(now, expected); i++) {
    await page.waitForTimeout(50);
    now = await list.items(page);
  }
  return now;
}
/** The control at a point, if one is there to press. */
const controlAt = (page: Page, x: number, y: number) =>
  page.evaluate(([a, b]) => {
    const c = document.elementFromPoint(a!, b!)?.closest("button, a, input, select, textarea, summary, label, [role=option]") as HTMLButtonElement | null;
    return c && !c.disabled ? (c.getAttribute("data-testid") ?? c.textContent) : null;
  }, [x, y]);
/** Remove one item, once, and wait for its receipt. */
async function removed(page: Page, list: List, key: string) {
  await page.locator(await list.remove(page, key)).click();
  await expect.poll(() => list.receipt(page, key), { message: `a receipt for “${key}”` }).not.toBeNull();
  return (await list.receipt(page, key))!;
}
/** Put one item back, once. */
async function putBack(page: Page, list: List, key: string) {
  await page.locator(part((await list.receipt(page, key))!, "back")).click();
  await expect.poll(() => list.receipt(page, key)).toBeNull();
  // What is said over the pressed place goes with the next thing the person does.
  await page.keyboard.press("Shift");
}

/* ================================================================== R1: Remove, again and again */

/** One list: Remove of its first, a middle and its last item pressed again and again at one of its points; then put back, once. */
async function removes(page: Page, list: List, how: How, downs: readonly number[], k: number, scale = 1) {
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const wrong: unknown[] = [];
  const tried: unknown[] = [];
  const clear: number[] = [];
  let missed = 0;
  for (const down of downs)
    for (const which of [1, 0, -1]) {
      const key = (await list.keys(page)).at(which)!;
      const sel = await list.remove(page, key);
      if (scale === 1) await brought(page, sel, down);
      else await aimed(page, sel, [0.2, 0.5, 0.8][k % 3]!, down);
      const [p, view] = [await boxOf(page, sel), await seen(page)];
      if (!p?.pressable) continue;
      const pts = await points(page, sel, p, how === "tap");
      const [x, y] = pts[k % pts.length]!;
      const [n, gap, hold] = [[2, 3, 6][(k + TURN) % 3]!, GAPS[(k + TURN) % GAPS.length]!, HOLDS[((k + TURN) >> 1) % HOLDS.length]!];
      k++;
      if (x < view.x + 2 || x > view.x + view.w - 2 || y < view.y + 2 || y > view.y + view.h - 2) continue;
      const before = await list.items(page);
      await hits(page);
      await pressed(page, cdp, how, x - view.x, y - view.y, n, gap, hold, REACH / scale);
      await frames(page, 3);
      await page.waitForTimeout(60);
      const reached = (await hits(page)).filter((h) => h !== "-");
      const at = { down, key, at: [Math.round(x - p.left), Math.round(y - p.top)], n, gap, hold };
      const after = await itemsWhen(page, list, before.filter((i) => list.keyOf(i) !== key));
      // Outside its edge, a press may reach nothing.
      if (!reached.length && same(after, before)) {
        missed++;
        continue;
      }
      tried.push([n, gap, hold]);
      if (reached.length !== 1 || reached[0] !== named(sel)) wrong.push({ ...at, reached });
      if (!same(after, before.filter((i) => list.keyOf(i) !== key))) wrong.push({ ...at, removed: before.length - after.length, left: after.map(list.keyOf) });
      const receipt = await list.receipt(page, key);
      if (!receipt) return { tried, missed, clear, wrong: [...wrong, { ...at, receipt: "none" }] };
      // Where the item stood: the receipt, over the pressed control; nothing to press at the pressed place; Put back 36 px from the control.
      const [r, b, now] = [(await boxOf(page, receipt))!, (await boxOf(page, part(receipt, "back")))!, await seen(page)];
      if (r.left > p.left + 1.5 || r.right < p.right - 1.5 || r.top > p.top + 1.5 || r.bottom < p.bottom - 1.5) wrong.push({ ...at, receiptAt: [r.left, r.top, r.right, r.bottom].map(Math.round), pressedAt: [p.left, p.top, p.right, p.bottom].map(Math.round) });
      const under = await controlAt(page, x, y);
      if (under) wrong.push({ ...at, under });
      clear.push(Math.round(Math.max(p.left - b.right, b.left - p.right, p.top - b.bottom, b.top - p.bottom) * 10) / 10);
      if (clear.at(-1)! < CLEAR - 0.1) wrong.push({ ...at, clear: clear.at(-1) });
      if (Math.abs(now.left - view.left) > 0.6) wrong.push({ ...at, movedSideways: now.left - view.left });
      if ((await focused(page)) !== named(part(receipt, "words"))) wrong.push({ ...at, focus: await focused(page) });
      await page.keyboard.press("Tab");
      if ((await focused(page)) !== named(part(receipt, "back"))) wrong.push({ ...at, afterTab: await focused(page) });
      // Aimed at, Put back acts at once: the list is exactly as it was, the focus is on the item, and no control is under the press.
      if (scale !== 1) await aimed(page, part(receipt, "back"), 0.5, 0.5);
      // Tab has brought it into what scrolls; where a bar of the page is over it there, it is scrolled clear of the bar, as a person would.
      else if (!(await boxOf(page, part(receipt, "back")))!.pressable) await brought(page, part(receipt, "back"), 0.5);
      const [c, v] = [(await boxOf(page, part(receipt, "back")))!, await seen(page)];
      const [bx, by] = [(c.left + c.right) / 2, (c.top + c.bottom) / 2];
      await hits(page);
      await pressed(page, cdp, how, bx - v.x, by - v.y, 1, 0, 0, REACH / scale);
      await frames(page, 3);
      const back = await itemsWhen(page, list, before);
      const again = (await hits(page)).filter((h) => h !== "-");
      if (!same(back, before) || (await list.receipt(page, key)) || !same(again, [named(part(receipt, "back"))])) {
        wrong.push({ ...at, back: back.map(list.keyOf), receipt: await list.receipt(page, key), again });
        return { tried, missed, clear, wrong };
      }
      if ((await focused(page)) !== named(await list.item(page, key))) wrong.push({ ...at, focusBack: await focused(page) });
      const below = await controlAt(page, bx, by);
      if (below) wrong.push({ ...at, underPutBack: below });
      await page.keyboard.press("Shift");
      await frames(page, 2);
    }
  return { tried, missed, clear, wrong };
}

for (const [size, how, downs] of SIZES)
  test.describe(`${size}, by ${how}`, () => {
    test.use({ hasTouch: how === "tap" });
    NAMES.forEach((name, i) =>
      test(`R1 ${name} ${size} ${how} (CS-2; CSA-AC6, AC7, AC9): Remove pressed again and again at one place takes one item, and Put back gives it back`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await LISTS[name]!.ready(page, size);
        const { tried, missed, clear, wrong } = await removes(page, LISTS[name]!, how, downs, SIZES.findIndex((s) => s[0] === size) * 7 + i * 3);
        note(info, { p: "R1", name, size, how, tried, missed, clear: clear.length ? Math.min(...clear) : null, wrong });
        expect(wrong, "more or other than the one item went, another control was reached, the receipt is not where the item stood, Put back is nearer than 36 px, or the focus is elsewhere").toEqual([]);
        expect(tried.length, "removals tried").toBeGreaterThanOrEqual(2);
      }),
    );
  });

test.describe("the text drawn wider", () => {
  test.use({ hasTouch: true });
  for (const name of NAMES)
    for (const [size, spacing] of [["320x568", 1.2], ["390x844", 0.6]] as const)
      test(`R1 ${name} ${size}, letters ${spacing} px further apart: as R1`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await LISTS[name]!.ready(page, size);
        await page.addStyleTag({ content: `* { letter-spacing: ${spacing}px !important; }` });
        await frames(page, 3);
        const { tried, missed, clear, wrong } = await removes(page, LISTS[name]!, "tap", [0.5], 4);
        note(info, { p: "R1 wider", name, size, spacing, tried, missed, clear: clear.length ? Math.min(...clear) : null, wrong });
        expect(wrong).toEqual([]);
        expect(tried.length).toBeGreaterThanOrEqual(2);
      });
});

test.describe("a page pinched larger", () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const name of NAMES)
    test(`R1 ${name} 390x844 pinched to 2 (CSA-AC7): tapped again and again wherever it is in what is seen`, async ({ page }, info) => {
      test.setTimeout(180_000);
      await LISTS[name]!.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await brought(page, await LISTS[name]!.remove(page, (await LISTS[name]!.keys(page))[1]!), 0.5);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      const { tried, missed, clear, wrong } = await removes(page, LISTS[name]!, "tap", [0.3, 0.7], 2, 2);
      note(info, { p: "R1 pinched", name, tried, missed, clear: clear.length ? Math.min(...clear) : null, wrong });
      expect(wrong).toEqual([]);
      expect(tried.length).toBeGreaterThanOrEqual(2);
    });
});

test.describe("a slower machine, and a press repeated late", () => {
  test.use({ hasTouch: true });
  for (const name of NAMES) {
    test(`R1 ${name} 390x844, the processor four times slower: as R1`, async ({ page }, info) => {
      test.setTimeout(240_000);
      await LISTS[name]!.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const { tried, missed, clear, wrong } = await removes(page, LISTS[name]!, "tap", [0.5], 0);
      note(info, { p: "R1 slower", name, tried, missed, clear: clear.length ? Math.min(...clear) : null, wrong });
      expect(wrong).toEqual([]);
      expect(tried.length).toBeGreaterThanOrEqual(2);
    });
    test(`R1 ${name} 390x844 (CSA-AC7): a second tap one and three seconds after the first, at the same place, does nothing`, async ({ page }, info) => {
      test.setTimeout(120_000);
      const list = LISTS[name]!;
      await list.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await watched(page);
      for (const gap of [1000, 3000]) {
        const key = (await list.keys(page))[1]!;
        const sel = await list.remove(page, key);
        await brought(page, sel, 0.5);
        const [p, before] = [(await boxOf(page, sel))!, await list.items(page)];
        await hits(page);
        await pressed(page, cdp, "tap", (p.left + p.right) / 2, (p.top + p.bottom) / 2, 2, gap, 40);
        await frames(page, 3);
        const reached = (await hits(page)).filter((h) => h !== "-");
        note(info, { p: "R1 late", name, gap, reached });
        expect(reached, `${gap} ms: one press reached Remove, the other nothing`).toEqual([named(sel)]);
        expect(await itemsWhen(page, list, before.filter((i) => list.keyOf(i) !== key)), `${gap} ms: one item went`).toEqual(before.filter((i) => list.keyOf(i) !== key));
        await putBack(page, list, key);
        expect(await itemsWhen(page, list, before)).toEqual(before);
      }
    });
  }
});

/* ================================================================== R2: Put back, again and again */

async function backs(page: Page, list: List, how: How, downs: readonly number[], k: number) {
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const wrong: unknown[] = [];
  const tried: unknown[] = [];
  let missed = 0;
  for (const down of downs)
    for (const which of [1, 0, -1]) {
      const key = (await list.keys(page)).at(which)!;
      const before = await list.items(page);
      await brought(page, await list.remove(page, key), down);
      const receipt = await removed(page, list, key);
      const back = part(receipt, "back");
      // Where a bar of the page is over it, it is scrolled clear of the bar, as a person would.
      if (!(await boxOf(page, back))!.pressable) await brought(page, back, 0.5);
      const [p, view] = [(await boxOf(page, back))!, await seen(page)];
      const pts = await points(page, back, p, how === "tap");
      const [x, y] = pts[k % pts.length]!;
      const [n, gap, hold] = [[2, 3, 6][(k + TURN) % 3]!, GAPS[(k + TURN) % GAPS.length]!, HOLDS[((k + TURN) >> 1) % HOLDS.length]!];
      k++;
      const at = { down, key, at: [Math.round(x - p.left), Math.round(y - p.top)], n, gap, hold };
      if (!p.pressable || x < view.x + 2 || x > view.x + view.w - 2 || y < view.y + 2 || y > view.y + view.h - 2) {
        await putBack(page, list, key);
        continue;
      }
      await hits(page);
      await pressed(page, cdp, how, x - view.x, y - view.y, n, gap, hold);
      await frames(page, 3);
      await page.waitForTimeout(60);
      const reached = (await hits(page)).filter((h) => h !== "-");
      if (!reached.length && (await list.receipt(page, key))) {
        missed++;
        await putBack(page, list, key);
        continue;
      }
      tried.push([n, gap, hold]);
      const after = await itemsWhen(page, list, before);
      // Once, whole, where it was; no other control was reached, so nothing was removed again; the focus is on the item.
      if (!same(reached, [named(back)])) wrong.push({ ...at, reached });
      if (!same(after, before)) wrong.push({ ...at, now: after.map(list.keyOf) });
      if (await list.receipt(page, key)) {
        wrong.push({ ...at, receipt: "still there" });
        return { tried, missed, wrong };
      }
      // The focus is on the item; a press repeated on what is said over Put back's place gives those words the focus, as after any question (CSA-1).
      if (![named(await list.item(page, key)), "confirm-answer-over"].includes(await focused(page))) wrong.push({ ...at, focus: await focused(page) });
      const under = await controlAt(page, x, y);
      if (under) wrong.push({ ...at, under });
      await page.keyboard.press("Shift");
      await frames(page, 2);
    }
  return { tried, missed, wrong };
}

for (const [size, how, downs] of SIZES)
  test.describe(`${size}, by ${how}, Put back`, () => {
    test.use({ hasTouch: how === "tap" });
    NAMES.forEach((name, i) =>
      test(`R2 ${name} ${size} ${how} (CS-2; CSA-AC6, AC9): Put back pressed again and again at one place gives the item back once, and removes nothing`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await LISTS[name]!.ready(page, size);
        const { tried, missed, wrong } = await backs(page, LISTS[name]!, how, downs, SIZES.findIndex((s) => s[0] === size) * 5 + i * 4 + 1);
        note(info, { p: "R2", name, size, how, tried, missed, wrong });
        expect(wrong, "it is not back whole and once, another control was reached, or the focus is elsewhere").toEqual([]);
        expect(tried.length, "returns tried").toBeGreaterThanOrEqual(2);
      }),
    );
  });

/* ================================================================== R3: keys */

for (const name of NAMES)
  for (const size of ["390x844", "1440x900"])
    test(`R3 ${name} ${size} (CS-4; CSA-AC10): Enter and Space twice and Enter held, on Remove and on Put back; the focus`, async ({ page }) => {
      test.setTimeout(120_000);
      const list = LISTS[name]!;
      await list.ready(page, size);
      const before = await list.items(page);
      const stroke = async (how: string) => {
        if (how === "held") {
          for (let i = 0; i < 5; i++) await page.keyboard.down("Enter");
          await page.keyboard.up("Enter");
        } else {
          await page.keyboard.press(how);
          await page.keyboard.press(how);
        }
        await frames(page, 3);
      };
      for (const [how, which] of [["Enter", 1], ["Space", 0], ["held", -1]] as const) {
        const key = (await list.keys(page)).at(which)!;
        const rest = before.filter((i) => list.keyOf(i) !== key);
        await page.locator(await list.remove(page, key)).focus();
        await stroke(how);
        expect(await itemsWhen(page, list, rest), `${how} on Remove: one item went, the one that had the focus`).toEqual(rest);
        const receipt = (await list.receipt(page, key))!;
        expect(receipt, `${how}: a receipt`).not.toBeNull();
        expect(await focused(page), `${how}: the focus is on the receipt's words`).toBe(named(part(receipt, "words")));
        await page.keyboard.press("Tab");
        expect(await focused(page), `${how}: Put back is the next Tab stop`).toBe(named(part(receipt, "back")));
        await stroke(how);
        expect(await itemsWhen(page, list, before), `${how} on Put back: the list is exactly as it was`).toEqual(before);
        expect(await list.receipt(page, key), `${how}: the receipt is gone`).toBeNull();
        expect(await focused(page), `${how}: the focus is on the item`).toBe(named(await list.item(page, key)));
      }
    });

/* ================================================================== R4: the contract, row by row */

/** Every order of `all`. */
const orders = <T,>(all: T[]): T[][] => (all.length <= 1 ? [all] : all.flatMap((x, i) => orders([...all.slice(0, i), ...all.slice(i + 1)]).map((rest) => [x, ...rest])));

for (const name of NAMES)
  test(`R4 ${name} (section 7: how many, position, another removed): three neighbours and both ends, put back in every order, return to their first order`, async ({ page }) => {
    test.setTimeout(240_000);
    const list = LISTS[name]!;
    await list.ready(page, "1440x900");
    const before = await list.items(page);
    const keys = before.map(list.keyOf);
    for (const gone of [[keys[1]!, keys[2]!, keys[3]!], [keys[0]!, keys[2]!, keys[4]!]])
      for (const order of orders(gone)) {
        for (const key of gone) await removed(page, list, key);
        expect((await list.items(page)).map(list.keyOf), "three are gone").toEqual(keys.filter((k) => !gone.includes(k)));
        for (const [i, key] of order.entries()) {
          await putBack(page, list, key);
          const still = order.slice(i + 1);
          expect((await itemsWhen(page, list, null)).map(list.keyOf), `${order.join(", ")}: after “${key}”`).toEqual(keys.filter((k) => !still.includes(k)));
          for (const other of still) expect(await list.receipt(page, other), `the receipt for “${other}” stays`).not.toBeNull();
        }
        expect(await itemsWhen(page, list, before), `${order.join(", ")}: exactly as before`).toEqual(before);
      }
  });

test("R4 an example (section 7: edited, added, an id a receipt holds): an edit in between is untouched; a new example or a copy is not given a held id; the last one stays", async ({ page }) => {
  test.setTimeout(180_000);
  await EXAMPLES.ready(page, "1440x900");
  const before = await EXAMPLES.items(page);
  // Edited in between.
  await removed(page, EXAMPLES, "two");
  await page.getByTestId("example-one").click();
  await page.getByTestId("edit-example-title").fill("Only one, renamed");
  await page.getByTestId("edit-example-title").blur();
  await expect.poll(async () => ((await EXAMPLES.items(page)).find((s) => s.id === "one") as Json).title).toBe("Only one, renamed");
  await putBack(page, EXAMPLES, "two");
  const edited = before.map((s) => (s.id === "one" ? { ...s, title: "Only one, renamed" } : s));
  expect(await itemsWhen(page, EXAMPLES, edited), "the edit stands, and “two” is back whole, where it was").toEqual(edited);
  // Added in between, and an id that a receipt holds.
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  const first = (await EXAMPLES.items(page)).at(-1)!;
  await removed(page, EXAMPLES, "new-example");
  await page.getByTestId("add-example").click();
  await expect.poll(async () => (await EXAMPLES.items(page)).length).toBe(6);
  const second = (await EXAMPLES.items(page)).at(-1)!;
  expect(second.id, "the new example is not given the id the receipt holds").not.toBe("new-example");
  await putBack(page, EXAMPLES, "new-example");
  expect(await itemsWhen(page, EXAMPLES, [...edited, first, second]), "both are there: the first under its own id, after its earlier neighbour; the added one stays").toEqual([...edited, first, second]);
  await expect(page.locator(".cf-rc__refused")).toHaveCount(0);
  // The same for Duplicate: a copy is made and removed, and a second copy is not given the id the receipt holds.
  const count = (await EXAMPLES.items(page)).length;
  await page.getByTestId("duplicate-three").click();
  await expect.poll(async () => (await EXAMPLES.items(page)).length).toBe(count + 1);
  const copy = (await EXAMPLES.items(page)).find((x) => ![...edited, first, second].some((y) => y.id === x.id))!;
  await removed(page, EXAMPLES, copy.id as string);
  await page.getByTestId("duplicate-three").click();
  await expect.poll(async () => (await EXAMPLES.items(page)).length).toBe(count + 1);
  const again = (await EXAMPLES.items(page)).find((x) => ![...edited, first, second].some((y) => y.id === x.id))!;
  expect(again.id, "the second copy is not given the id the receipt holds").not.toBe(copy.id);
  await putBack(page, EXAMPLES, copy.id as string);
  await expect.poll(async () => new Set((await EXAMPLES.items(page)).map(EXAMPLES.keyOf)).size, { message: "both copies are there, each under its own id" }).toBe(count + 2);
  await expect(page.locator(".cf-rc__refused")).toHaveCount(0);
  // The last example stays; a receipt does not count as one.
  const keys = (await EXAMPLES.items(page)).map(EXAMPLES.keyOf);
  for (const key of keys.slice(1)) await removed(page, EXAMPLES, key);
  await expect(page.locator(id(`remove-${keys[0]}`)), "the last example's Remove").toBeDisabled();
  await page.locator(id(`remove-${keys[0]}`)).click({ force: true });
  expect((await EXAMPLES.items(page)).map(EXAMPLES.keyOf)).toEqual([keys[0]]);
  await expect(page.getByTestId("examples-list").locator("[data-receipt]")).toHaveCount(keys.length - 1);
  await putBack(page, EXAMPLES, keys[3]!);
  await expect(page.locator(id(`remove-${keys[0]}`))).toBeEnabled();
});

test("R4 an example (section 7: its state is gone): refused, naming the state; nothing changes and the receipt stays; with the state there again it returns whole", async ({ page }) => {
  test.setTimeout(180_000);
  await EXAMPLES.ready(page, "1440x900");
  // A state nothing else depends on, and an example shown in it.
  const addState = async () => {
    await toStates(page);
    await page.getByTestId("state-new").click();
    await page.getByTestId("state-new-name").fill("quiet");
    await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
    await page.getByTestId("state-new-add").click();
    await expect(page.getByTestId("state-row-quiet")).toBeVisible();
  };
  const toExamples = async () => {
    await showInspector(page);
    await page.getByTestId("tab-examples").click();
    await expect(page.getByTestId("examples-list")).toBeVisible();
  };
  await addState();
  // The example is given its state where the draft is kept: this test was written while the editor's State field kept no choice (RR-N1). That field has
  // tests of its own now (composer-example-fields.spec.ts); what is tested here is the receipt, however the example came by its state.
  await page.evaluate(() => {
    const k = "composer.experimental.workspace.drafts";
    const r = JSON.parse(localStorage.getItem(k)!);
    r.data.drafts.find((d: { id: string }) => d.id === "hotel-results").scenarios.find((x: { id: string }) => x.id === "two").state = "quiet";
    localStorage.setItem(k, JSON.stringify(r));
  });
  await page.reload();
  await settled(page);
  await chooseVersion(page, 5);
  await toExamples();
  expect(((await EXAMPLES.items(page)).find((s) => s.id === "two") as Json).state).toBe("quiet");
  await page.getByTestId("example-two").click();
  await expect(page.getByTestId("example-state")).toHaveValue("quiet");
  const before = await EXAMPLES.items(page);
  const receipt = await removed(page, EXAMPLES, "two");
  const rest = await EXAMPLES.items(page);
  // The state goes.
  await toStates(page);
  await page.getByTestId("state-row-quiet").click();
  await page.getByTestId("state-remove").click();
  await page.getByTestId("state-remove-confirm").click();
  await expect(page.getByTestId("state-row-quiet")).toHaveCount(0);
  await toExamples();
  await expect(page.locator(receipt), "the receipt is still there: the draft is the same").toBeVisible();
  const draft = JSON.stringify(await sampleDraft(page));
  await page.locator(part(receipt, "back")).click();
  const refused = page.locator(part(receipt, "refused"));
  await expect(refused).toContainText("Not put back");
  await expect(refused, "it names the state").toContainText("“quiet”");
  await expect(refused).toHaveAttribute("role", "alert");
  expect(JSON.stringify(await sampleDraft(page)), "nothing changed").toBe(draft);
  expect(await EXAMPLES.items(page)).toEqual(rest);
  await expect(page.locator(part(receipt, "back")), "Put back is there for when the state is").toBeEnabled();
  expect(await focused(page), "the focus is on the receipt's words").toBe(named(part(receipt, "words")));
  // With the state again, it returns as it was.
  await addState();
  await toExamples();
  await putBack(page, EXAMPLES, "two");
  expect(await itemsWhen(page, EXAMPLES, before), "whole, with its state, where it was").toEqual(before);
});

test("R4 an example (section 7: a data field is gone): it returns unchanged, with its value; the receipt says which value has no field", async ({ page }) => {
  test.setTimeout(180_000);
  await EXAMPLES.ready(page, "1440x900");
  await page.getByTestId("tab-design").click();
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Room note");
  await page.getByTestId("new-field-required").uncheck();
  await page.getByTestId("new-field-add").click();
  await expect(page.getByTestId("data-field-roomNote")).toBeVisible();
  await page.getByTestId("tab-examples").click();
  await page.getByTestId("example-two").click();
  await page.getByTestId("data-roomNote").fill("Quiet side");
  await page.getByTestId("data-roomNote").blur();
  await expect.poll(async () => ((await EXAMPLES.items(page)).find((s) => s.id === "two") as Json).data.roomNote).toBe("Quiet side");
  const before = await EXAMPLES.items(page);
  const receipt = await removed(page, EXAMPLES, "two");
  await expect(page.locator(part(receipt, "note"))).toHaveCount(0);
  await page.getByTestId("tab-design").click();
  await page.getByTestId("data-field-roomNote-remove").click();
  await page.getByTestId("data-field-roomNote-remove-confirm").click();
  await expect(page.getByTestId("data-field-roomNote")).toHaveCount(0);
  await page.getByTestId("tab-examples").click();
  await expect(page.locator(part(receipt, "note")), "the receipt says which value no longer has a field").toContainText("“roomNote”");
  await putBack(page, EXAMPLES, "two");
  const now = await itemsWhen(page, EXAMPLES, before);
  expect(now.map(EXAMPLES.keyOf), "where it was").toEqual(before.map(EXAMPLES.keyOf));
  expect(now.find((s) => s.id === "two"), "unchanged, with its value").toEqual(before.find((s) => s.id === "two"));
  expect((await sampleDraft(page)).data.some((f: Json) => f.name === "roomNote"), "the field is not brought back").toBe(false);
});

test("R4 an outline's step (section 7: edited, reordered, added): the new order and the edit stand; the step follows its nearest earlier neighbour, whole", async ({ page }) => {
  test.setTimeout(120_000);
  await OUTLINE.ready(page, "1440x900");
  const before = await OUTLINE.items(page);
  const [a, b, c, d, e] = before as [Json, Json, Json, Json, Json];
  await removed(page, OUTLINE, b.title);
  // Edited: another step's sentence. Reordered: the first step goes after the third. Added: a step at the end.
  await page.getByTestId("flow-plan-goal-2").fill("Changed while another step was away.");
  await page.getByTestId("flow-plan-down-0").click();
  await page.getByTestId("flow-plan-add").click();
  const added = (await OUTLINE.items(page)).at(-1)!;
  const d2 = { ...d, goal: "Changed while another step was away." };
  expect(await OUTLINE.items(page)).toEqual([c, a, d2, e, added]);
  await putBack(page, OUTLINE, b.title);
  expect(await OUTLINE.items(page), "after the step that stood before it, wherever that now is; nothing else moved or changed").toEqual([c, a, b, d2, e, added]);
  // With no earlier neighbour left: before the nearest later one. With neither: last.
  await removed(page, OUTLINE, c.title);
  await removed(page, OUTLINE, a.title);
  await putBack(page, OUTLINE, a.title);
  expect((await OUTLINE.items(page)).map(OUTLINE.keyOf)).toEqual([a, b, d2, e, added].map(OUTLINE.keyOf));
  await putBack(page, OUTLINE, c.title);
  expect(await OUTLINE.items(page), "first again, before the nearest that came after it").toEqual([c, a, b, d2, e, added]);
  for (const s of [c, a, b, d2, e, added]) await removed(page, OUTLINE, s.title);
  expect(await OUTLINE.items(page)).toEqual([]);
  await putBack(page, OUTLINE, e.title);
  await putBack(page, OUTLINE, c.title);
  await putBack(page, OUTLINE, added.title);
  expect(await OUTLINE.items(page), "among none: last; then each by its own neighbours").toEqual([c, e, added]);
});

/* ---- a draft changed in another tab: the block-made draft of A6.3a's fixture, whose record another tab removes (composer-a6-3a-r1.spec.ts) */

const PREFIX = "composer.experimental.workspace.";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<"astryx", { ids: { promoted: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
const appSettled = (page: Page) => expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const g = page.getByTestId("composition-gallery");
  await expect(g.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await g.isVisible())) await page.getByTestId("gallery-open").first().click();
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
async function anotherTab(context: BrowserContext): Promise<Page> {
  const other = await context.newPage();
  await other.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await other.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"], blocks: true }) }));
  await other.goto("/");
  await appSettled(other);
  return other;
}

test("R4 an example (section 7: the draft was changed in another tab): the existing check for a stale draft refuses, and the receipt says so; nothing is written", async ({ page, context }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, { blocks: true });
  const project = await newProject(page, "Stale", "astryx");
  const promoted = FIXTURE.astryx.ids.promoted;
  await page.evaluate(([entries]) => { for (const [k, v] of entries as Array<[string, string]>) localStorage.setItem(k, v); }, [Object.entries(FIXTURE.astryx.records).map(([kind, v]) => [`${PREFIX}project.${project}.${kind}`, JSON.stringify(v)])] as const);
  await page.reload();
  await appSettled(page);
  await openComposition(page, promoted);
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  // Two examples at least, so one can go.
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  const key = `${PREFIX}project.${project}.drafts`;
  const draftNow = async () => (JSON.parse((await page.evaluate((k) => localStorage.getItem(k), key)) ?? "{}").data?.drafts ?? []).find((d: Json) => d.id === promoted) as Json | undefined;
  await page.locator(id("remove-new-example")).click();
  const receipt = id("receipt-new-example");
  await expect(page.locator(receipt)).toBeVisible();
  await expect.poll(async () => (await draftNow())!.scenarios.some((s: Json) => s.id === "new-example")).toBe(false);
  // Another tab discards the block-made draft, with its block information.
  const other = await anotherTab(context);
  await openComposition(other, promoted);
  await openVersionMenu(other);
  await other.getByTestId("version-discard").click();
  await other.getByTestId("discard-confirm-button").click();
  await expect.poll(draftNow, { timeout: 30_000 }).toBeUndefined();
  await other.close();
  const records = () => page.evaluate((prefix) => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith(prefix)).sort().map((k) => [k, localStorage.getItem(k)])), `${PREFIX}project.${project}.`);
  const before = await records();
  await page.locator(part(receipt, "back")).click();
  const refused = page.locator(part(receipt, "refused"));
  await expect(refused).toContainText("Not put back");
  await expect(refused, "the existing check's own reason").toContainText("changed in another tab or window");
  await expect(refused).toContainText("Reload the page");
  expect(await records(), "nothing written").toBe(before);
  await expect(page.locator(receipt), "the receipt stays").toBeVisible();
  await expect(page.getByTestId("example-new-example")).toHaveCount(0);
});

/* ================================================================== R5: how long */

test("R5 an example (section 7: how long): the receipt stays while the draft is only looked away from, and is gone with another version, another composition, a discard and a reload", async ({ page }) => {
  test.setTimeout(240_000);
  await EXAMPLES.ready(page, "1440x900");
  const before = await EXAMPLES.items(page);
  const rest = before.filter((s) => s.id !== "two");
  const receipt = await removed(page, EXAMPLES, "two");
  const toExamples = async () => {
    await showInspector(page);
    await page.getByTestId("tab-examples").click();
    await expect(page.getByTestId("examples-list")).toBeVisible();
  };
  // Kept: another tab of the inspector, and back.
  await page.getByTestId("tab-design").click();
  await page.getByTestId("tab-examples").click();
  await expect(page.locator(receipt), "kept across the inspector's tabs").toBeVisible();
  await putBack(page, EXAMPLES, "two");
  expect(await itemsWhen(page, EXAMPLES, before)).toEqual(before);
  // Another version, and back to the draft.
  await removed(page, EXAMPLES, "two");
  await chooseVersion(page, 1);
  await chooseVersion(page, 5);
  await toExamples();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "another version was shown: no receipt").toHaveCount(0);
  expect(await EXAMPLES.items(page), "what was removed stays removed").toEqual(rest);
  // Another composition, and back.
  await removed(page, EXAMPLES, "one");
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("library-item-hotel-search").click();
  await settled(page);
  await page.getByTestId("library-item-hotel-results").click();
  await settled(page);
  await chooseVersion(page, 5);
  await toExamples();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "another composition was shown: no receipt").toHaveCount(0);
  // A reload.
  await removed(page, EXAMPLES, "none");
  const stored3 = await EXAMPLES.items(page);
  await page.reload();
  await settled(page);
  await chooseVersion(page, 5);
  await toExamples();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "reloaded: no receipt").toHaveCount(0);
  expect(await EXAMPLES.items(page)).toEqual(stored3);
  // Discarded, and a new draft made with the same number.
  await removed(page, EXAMPLES, "confirm");
  await openVersionMenu(page);
  await page.getByTestId("version-discard").click();
  await page.getByTestId("discard-confirm-button").click();
  await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "draft");
  expect(await draftFrom(page, 1), "the new draft has the discarded one's number").toBe(5);
  await settled(page);
  await toExamples();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "discarded: the new draft has no receipt").toHaveCount(0);
  expect((await EXAMPLES.items(page)).map(EXAMPLES.keyOf)).toEqual(before.map(EXAMPLES.keyOf));
});

test("R5 an example (section 7: how long, what it is not): put back, the checks are not passed again; approved, the receipt is gone", async ({ page }) => {
  test.setTimeout(240_000);
  await EXAMPLES.ready(page, "1440x900");
  const status = page.getByTestId("version-status");
  await page.getByTestId("draft-run-checks").click();
  await expect(status).toHaveAttribute("data-checks", "pass");
  await removed(page, EXAMPLES, "two");
  await expect(status, "a removal is an edit").toHaveAttribute("data-checks", "unchecked");
  await putBack(page, EXAMPLES, "two");
  await expect(status, "putting back is an edit too: the earlier pass is not restored").toHaveAttribute("data-checks", "unchecked");
  await expect(page.getByTestId("draft-approve")).toHaveCount(0);
  // Approved with one example away: its receipt goes, and the approved version is what was approved.
  await removed(page, EXAMPLES, "one");
  await page.getByTestId("draft-run-checks").click();
  await expect(status).toHaveAttribute("data-checks", "pass");
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(status).not.toHaveAttribute("data-standing", "draft");
  await expect(page.locator("[data-receipt]"), "approved: no receipt").toHaveCount(0);
  expect(await draftFrom(page, 5), "a draft of what was approved").toBe(6);
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await expect(page.getByTestId("examples-list")).toBeVisible();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "the next draft has no receipt").toHaveCount(0);
  await expect(page.getByTestId("example-one"), "what was approved without it is without it").toHaveCount(0);
});

test("R5 an example (section 7: how long): another project opened, and the first again: the draft has what it had, and no receipt", async ({ page }) => {
  test.setTimeout(240_000);
  await EXAMPLES.ready(page, "1440x900");
  const before = await EXAMPLES.items(page);
  await removed(page, EXAMPLES, "two");
  // A project is made and opened; then the Sample, where the draft is, is opened again.
  await newProject(page, "Another");
  await expect(page.getByTestId("app-bar")).not.toHaveAttribute("data-context", "sample");
  await openSample(page);
  await settled(page);
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("library-item-hotel-results").click();
  await settled(page);
  await chooseVersion(page, 5);
  await showInspector(page);
  await page.getByTestId("tab-examples").click();
  await expect(page.getByTestId("examples-list")).toBeVisible();
  // The same draft of the same composition of the same project is shown again: what was removed from it before the other project was opened has lapsed.
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "another project was opened: no receipt").toHaveCount(0);
  expect(await EXAMPLES.items(page), "what was removed stays removed").toEqual(before.filter((x) => x.id !== "two"));
});

test("R5 an outline's step (section 7: how long): looked away from, its receipt stays; another project opened, and the first again: it is not there", async ({ page }) => {
  test.setTimeout(240_000);
  await OUTLINE.ready(page, "1440x900");
  const first = projectOf.get(page)!;
  const steps = await OUTLINE.items(page);
  await removed(page, OUTLINE, steps[1]!.title);
  // Kept: the outline is only looked away from, within its project.
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId("nav-build").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  await expect(page.locator("[data-receipt]"), "kept while its outline is").toHaveCount(1);
  await newProject(page, "Another");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-open-${first}`).click();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-build").click();
  await expect(page.locator("[data-receipt]"), "another project was opened: no receipt").toHaveCount(0);
});

test("R5, R7 an outline's step (section 7: how long, identity; CSA-AC13): discarded or created, its receipts are gone; the created journey holds the steps and no key", async ({ page }) => {
  test.setTimeout(180_000);
  await OUTLINE.ready(page, "1440x900");
  const steps = await OUTLINE.items(page);
  await removed(page, OUTLINE, steps[1]!.title);
  // Discarded, and the same outline begun again.
  await page.getByTestId("flow-plan-discard").click();
  await page.getByTestId("flow-plan-discard-confirm").click();
  await expect(page.getByTestId("flow-plan-editor")).toHaveCount(0);
  await openNew(page, "journey");
  await page.getByTestId("journey-teammate-onboarding").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  await expect(page.locator("[data-receipt]"), "a new outline has no receipt").toHaveCount(0);
  expect((await OUTLINE.items(page)).map(OUTLINE.keyOf)).toEqual(steps.slice(0, 3).map(OUTLINE.keyOf));
  // Removed, put back, moved, one left away: created.
  const [a, b, c] = (await OUTLINE.items(page)) as [Json, Json, Json];
  await removed(page, OUTLINE, a.title);
  await putBack(page, OUTLINE, a.title);
  await page.getByTestId("flow-plan-down-0").click();
  await removed(page, OUTLINE, c.title);
  expect((await OUTLINE.items(page)).map(OUTLINE.keyOf)).toEqual([b.title, a.title]);
  await page.getByTestId("flow-plan-accept").click();
  await expect(page.getByTestId("flow-plan-editor")).toHaveCount(0);
  const flows = (await storedFlows(page, projectOf.get(page)!)) as Json[];
  const made = flows.at(-1)!;
  expect(made.steps.map((s: Json) => s.title), "the steps that were there, in their order").toEqual([b.title, a.title]);
  for (const s of made.steps as Json[]) expect(Object.keys(s).sort().filter((k) => !["description", "id", "surfaceId", "title"].includes(k)), "a step holds what a step held before, and no key").toEqual([]);
  expect(Object.keys(made).sort(), "a journey holds what a journey held before").toEqual(["description", "id", "name", "steps"]);
  expect(JSON.stringify(flows)).not.toMatch(/"(key|n|receipt|gone|before|after)"/);
  await expect(page.locator("[data-receipt]"), "created: no receipt").toHaveCount(0);
});

/* ================================================================== R6: what assistive technology is given, and room */

for (const name of NAMES)
  for (const size of ["280x653", "320x568", "390x844", "844x390", "768x1024", "1440x900"])
    test(`R6 ${name} ${size} (CSA-AC10, AC11): role, name, description, target size, axe, and nothing wider than the page`, async ({ page }) => {
      test.setTimeout(120_000);
      const list = LISTS[name]!;
      await list.ready(page, size);
      const key = (await list.keys(page))[1]!;
      const title = name === "an example" ? await page.locator(id(`example-${key}`)).locator(".cl-examples__name").innerText() : key;
      const receipt = await removed(page, list, key);
      const [words, back] = [page.locator(part(receipt, "words")), page.locator(part(receipt, "back"))];
      await expect(words).toHaveAttribute("role", "status");
      await expect(words).toHaveText(`Removed “${title}”.`);
      await expect(back).toHaveText("Put back");
      await expect(back).toHaveAccessibleName(`Put back ${title}`);
      await expect(back).toHaveAccessibleDescription(`Removed “${title}”.`);
      const box = (await back.boundingBox())!;
      expect(box.height, "Put back's height").toBeGreaterThanOrEqual(sizeOf(size).width <= 900 ? 44 : 24);
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(await noSidewaysScroll(page), "nothing wider than the page").toBe(true);
      const [r, w] = [(await boxOf(page, receipt))!, (await boxOf(page, part(receipt, "words")))!];
      expect(w.left >= r.left - 0.5 && w.right <= r.right + 0.5 && box.x >= r.left - 0.5 && box.x + box.width <= r.right + 0.5, "the words and Put back are inside the receipt").toBe(true);
      // The receipt, and the list it stands in. Of the list, what is not the receipt's is as it was (the outline's two small buttons at 320 px are main's).
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include(receipt).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), "the receipt").toEqual([]);
      const around = await new AxeBuilder({ page }).withTags(TAGS).include(name === "an example" ? id("examples-list") : id("flow-plan-editor")).analyze();
      await putBack(page, list, key);
      const again = await new AxeBuilder({ page }).withTags(TAGS).include(name === "an example" ? id("examples-list") : id("flow-plan-editor")).analyze();
      const told = (r: typeof axe) => r.violations.map((v) => `${v.id}: ${v.nodes.length}`);
      expect(told(around), "the list with a receipt in it has no finding that the list without one has not").toEqual(told(again));
    });

test("R6 an outline's step (section 7: the screen chosen for it is gone): the receipt says so, and the step returns whole, with that choice, waiting for a screen", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const project = await newProject(page, "Outline");
  await seed(page, project, { screens: SCREENS() });
  await openNew(page, "journey");
  await page.getByTestId("journey-teammate-onboarding").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  // No screen is gone: the receipt says nothing of one, and the step returns as it was, suggested screen and all.
  const first = await OUTLINE.items(page);
  const plain = await removed(page, OUTLINE, first[1]!.title);
  await expect(page.locator(part(plain, "note"))).toHaveCount(0);
  await putBack(page, OUTLINE, first[1]!.title);
  expect(await OUTLINE.items(page), "with its screen as it was").toEqual(first);

  // A kept screen is chosen for the first step, the step is removed, and then the screen is removed from the project.
  const title = first[0]!.title;
  await page.getByTestId("flow-plan-change-0").click();
  await page.getByTestId("bw-pick-ex.kept-invite").click();
  await expect(page.getByTestId("flow-plan-chosen-0")).toContainText("Invite a teammate");
  const before = await OUTLINE.items(page);
  const receipt = await removed(page, OUTLINE, title);
  await expect(page.locator(part(receipt, "note")), "the screen is still there: nothing is said of it").toHaveCount(0);
  await page.getByTestId("bw-screen-ex.kept-invite").click();
  await page.getByTestId("bw-remove-screen").click();
  await page.getByTestId("bw-remove-confirm").click();
  await expect(page.getByTestId("bw-screen-ex.kept-invite")).toHaveCount(0);
  await page.getByTestId("bw-outline-item").click();
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();

  // The receipt is still there, and now says what will not come back with the step.
  await expect(page.locator(part(receipt, "note"))).toHaveText("The screen chosen for it is gone. It comes back with that choice, and waits for a screen like any step.");
  // The note is part of the receipt's words, which describe Put back: it is heard before the press.
  await expect(page.locator(part(receipt, "words"))).toHaveText(`Removed “${title}”. The screen chosen for it is gone. It comes back with that choice, and waits for a screen like any step.`);
  await expect(page.locator(part(receipt, "back"))).toHaveAccessibleDescription(new RegExp("The screen chosen for it is gone"));
  await putBack(page, OUTLINE, title);
  // Whole: its title and its purpose, at its place. Its screen is not replaced by another: the step waits for one, as any step whose screen is gone.
  const after = await OUTLINE.items(page);
  expect(after.map((s) => [s.title, s.goal]), "title and purpose, in the first order").toEqual(before.map((s) => [s.title, s.goal]));
  await expect(page.getByTestId("flow-plan-chosen-0"), "no other screen is put in its place").toHaveCount(0);
  await expect(page.getByTestId("flow-plan-suggested-0")).toHaveCount(0);
  await expect(page.getByTestId("flow-plan-waiting-0")).toBeVisible();
  expect(after.slice(1), "the other steps are as they were").toEqual(before.slice(1));
});

/* ================================================================== R7: nothing new is stored */

test("R7 an example (section 7: where; CSA-AC13): removed and put back, everything kept for the person is what it was but the draft's checks; no new key", async ({ page }) => {
  test.setTimeout(120_000);
  await EXAMPLES.ready(page, "1440x900");
  const kept = async () => JSON.parse(await stored(page)) as Record<string, string>;
  const [before, draft] = [await kept(), JSON.stringify(await sampleDraft(page))];
  await removed(page, EXAMPLES, "two");
  await removed(page, EXAMPLES, "none");
  const during = await kept();
  expect(Object.keys(during), "a receipt adds no key").toEqual(Object.keys(before));
  expect(JSON.stringify(during)).not.toMatch(/receipt|Put back/);
  expect(await page.evaluate(() => JSON.stringify(Object.entries(sessionStorage))), "nor anything for this page alone").not.toMatch(/receipt|Put back|Removed/);
  await putBack(page, EXAMPLES, "none");
  await putBack(page, EXAMPLES, "two");
  await expect.poll(async () => JSON.stringify(await sampleDraft(page))).toBe(draft);
  const after = await kept();
  expect(Object.keys(after)).toEqual(Object.keys(before));
  for (const k of Object.keys(before)) if (!/checks|journal/.test(k)) expect(JSON.stringify(after[k]), k).toBe(JSON.stringify(before[k]));
});

/* ================================================================== CF-N1: the words after a data field is changed */

/* ================================================================== R8: at the press, and another project */

/** Slow the browser's own digest, which the loader awaits while an edit is checked, so that an edit is applied late: the application is not changed. */
const slowEdits = (page: Page) =>
  page.addInitScript(() => {
    const real = crypto.subtle.digest.bind(crypto.subtle);
    const w = window as unknown as { digestDelay: number };
    w.digestDelay = 0;
    crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
      if (w.digestDelay) await new Promise((done) => setTimeout(done, w.digestDelay));
      return real(...a);
    }) as typeof crypto.subtle.digest;
  });
const applyAfter = (page: Page, ms: number) => page.evaluate((d) => void ((window as unknown as { digestDelay: number }).digestDelay = d), ms);
/** The examples' ids once they have not changed for a second and a half: every edit that was waiting has been applied. */
async function idsAtRest(page: Page) {
  const ids = async () => (await EXAMPLES.items(page)).map(EXAMPLES.keyOf);
  let now = await ids();
  for (let since = Date.now(); Date.now() - since < 1500; ) {
    await page.waitForTimeout(100);
    const next = await ids();
    if (!same(next, now)) [now, since] = [next, Date.now()];
  }
  return now;
}

for (const [n, gap] of [[2, 0], [3, 40], [6, 100], [2, 250]] as const)
  test(`R8 an example (section 7: an edit applied late): Remove pressed ${n} times, ${gap} ms apart, before the first is applied: the one pressed goes, and no other`, async ({ page }) => {
    await slowEdits(page);
    await EXAMPLES.ready(page, "1440x900");
    const before = (await EXAMPLES.items(page)).map(EXAMPLES.keyOf);
    const at = (await page.getByTestId("remove-two").boundingBox())!;
    await applyAfter(page, 1500);
    const seen: Array<{ stored: number; receipt: number; canPutBack: number }> = [];
    for (let i = 0; i < n; i++) {
      if (i && gap) await page.waitForTimeout(gap);
      await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
      seen.push({ stored: (await EXAMPLES.items(page)).length, receipt: await page.getByTestId("receipt-two").count(), canPutBack: await page.locator(`${id("receipt-two-back")}:not([disabled])`).count() });
    }
    const after = await idsAtRest(page);
    await applyAfter(page, 0);
    expect(seen.at(-1)!.stored, "this is a test of an edit that waits: every press came before the removal was applied").toBe(before.length);
    expect(after, "one example went, the one pressed").toEqual(before.filter((x) => x !== "two"));
    expect(seen.map((x) => x.receipt), "its receipt stood from the first press").toEqual(seen.map(() => 1));
    expect(seen.map((x) => x.canPutBack), "and offered nothing to put back until the removal was applied").toEqual(seen.map(() => 0));
    await expect(page.getByTestId("receipt-two-back")).toBeEnabled();
  });

test("R8 an example (section 7: an edit applied late): two different Removes pressed before either is applied take those two, by what they are and not where they stood; both return whole", async ({ page }) => {
  await slowEdits(page);
  await EXAMPLES.ready(page, "1440x900");
  const before = await EXAMPLES.items(page);
  await applyAfter(page, 400);
  // Both are pressed as drawn before either removal is applied.
  await page.evaluate(() => {
    const [a, b] = ["remove-two", "remove-one"].map((x) => document.querySelector<HTMLElement>(`[data-testid="${x}"]`)!);
    a!.click();
    b!.click();
  });
  const after = await idsAtRest(page);
  await applyAfter(page, 0);
  expect(after, "the two pressed went").toEqual(before.map(EXAMPLES.keyOf).filter((x) => x !== "two" && x !== "one"));
  await putBack(page, EXAMPLES, "one");
  await putBack(page, EXAMPLES, "two");
  expect(await itemsWhen(page, EXAMPLES, before), "as before, each where it was and whole").toEqual(before);
});

test("R8 an example (section 7: how long): the workspace left for Projects, another project opened there, and the first again: what was removed has no receipt, and stays removed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, { blocks: true });
  const project = await newProject(page, "First", "astryx");
  const { ids, records } = FIXTURE.astryx;
  await page.evaluate((entries) => entries.forEach(([k, v]) => localStorage.setItem(k, v)), Object.entries(records).map(([kind, v]) => [`${PREFIX}project.${project}.${kind}`, JSON.stringify(v)] as const));
  await page.reload();
  await appSettled(page);
  const toExamples = async () => {
    await showInspector(page);
    await page.getByTestId("tab-examples").click();
    await expect(page.getByTestId("examples-list")).toBeVisible();
  };
  const examples = async () => {
    const drafts = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), `${PREFIX}project.${project}.drafts`))!).data.drafts as Json[];
    return (drafts.find((d) => d.id === ids.promoted)!.scenarios as Json[]).map((s) => s.id as string);
  };
  await openComposition(page, ids.promoted);
  await toExamples();
  await page.getByTestId("add-example").click();
  await expect(page.getByTestId("example-new-example")).toBeVisible();
  const receipt = await removed(page, EXAMPLES, "new-example");
  await expect(page.locator(part(receipt, "back"))).toBeEnabled();
  // Looked away from within the project, it stays: so what is gone below is gone because of the other project, not of leaving.
  await page.getByTestId("nav-build").click();
  await page.getByTestId("nav-compositions").click();
  if (!(await page.getByTestId("version-status").isVisible())) await openComposition(page, ids.promoted);
  await toExamples();
  await expect(page.locator(receipt), "kept while only looked away from").toBeVisible();
  // Projects first: the workspace is not on screen when the other project opens, so it cannot be what sees it.
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("composition-library")).toHaveCount(0);
  await newProject(page, "Second");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-open-${project}`).click();
  await appSettled(page);
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("version-status").or(page.getByTestId("composition-gallery")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await page.getByTestId("version-status").isVisible())) await openComposition(page, ids.promoted);
  await toExamples();
  await expect(page.getByTestId("examples-list").locator("[data-receipt]"), "another project was opened: no receipt").toHaveCount(0);
  expect(await examples(), "what was removed stays removed").not.toContain("new-example");
});

test("CF-N1 a data field (CONFIRMATION-FOUNDATION.md, CF-N1): added or removed, it says the checks need to run again until they run, and then no longer", async ({ page }) => {
  test.setTimeout(120_000);
  await EXAMPLES.ready(page, "1440x900");
  const [status, said] = [page.getByTestId("version-status"), page.getByTestId("data-fields-said")];
  const checked = async () => {
    await page.getByTestId("draft-run-checks").click();
    await expect(status).toHaveAttribute("data-checks", /^(pass|fail)$/);
    return status.getAttribute("data-checks");
  };
  const first = await checked();
  await page.getByTestId("tab-design").click();
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Room note");
  await page.getByTestId("new-field-required").uncheck();
  await page.getByTestId("new-field-add").click();
  await expect(said).toContainText("“Room note” was added.");
  await expect(said).toContainText("The checks need to run again.");
  await expect(status, "an edit: not checked").toHaveAttribute("data-checks", "unchecked");
  expect(await checked(), "the checks decide what they decided").toBe(first);
  await expect(said, "the checks have run: it no longer says they need to").toHaveCount(0);
  await page.getByTestId("data-field-roomNote-remove").click();
  await page.getByTestId("data-field-roomNote-remove-confirm").click();
  await expect(said).toContainText("“Room note” was removed");
  await expect(said).toContainText("The checks need to run again.");
  await expect(status).toHaveAttribute("data-checks", "unchecked");
  expect(await checked()).toBe(first);
  await expect(said, "nor after a removal").toHaveCount(0);
});
