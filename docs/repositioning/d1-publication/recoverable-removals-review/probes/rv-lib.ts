/**
 * The reviewer's own probe library for CSA-3 (independent acceptance review of pull request 205). It uses the candidate's helpers only to bring
 * the page to a list and to hand raw input to the browser; everything that is read, compared and judged is written here.
 */
import type { CDPSession, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect } from "./a2ui-version";
import { pressed, sample, sampleDraft, settled, sizeOf } from "./confirmations";
import { newProject, openNew, start } from "./v5";
import { draftFrom, showInspector } from "./workspace";

export type Json = Record<string, any>;
export const OUT = process.env.RV_OUTPUT ?? "";
export const note = (o: Json) => {
  if (OUT) appendFileSync(OUT, JSON.stringify(o) + "\n");
};
export const CONTROL = "button, a, input, select, textarea, summary, label, [role=option], [role=treeitem]";

/** What is drawn in the list, in order: an item or a receipt, by its key. Read from the document, not from the application's own arrangement. */
export interface Drawn {
  key: string;
  receipt: boolean;
}
export interface List {
  name: string;
  ready: (page: Page, size: string) => Promise<void>;
  /** Every live item, whole, in order. */
  items: (page: Page) => Promise<Json[]>;
  keyOf: (item: Json) => string;
  drawn: (page: Page) => Promise<Drawn[]>;
  removeSel: (page: Page, key: string) => Promise<string>;
  receiptSel: (page: Page, key: string) => Promise<string | null>;
  itemSel: (page: Page, key: string) => Promise<string>;
  /** Everything that is kept for the person, as one string: for "byte for byte". */
  whole: (page: Page) => Promise<string>;
}
const tid = (t: string) => `[data-testid="${t}"]`;
const titles = (page: Page) => page.locator('[data-testid^="flow-plan-title-"]').evaluateAll((all) => all.map((e) => (e as HTMLInputElement).value));

export const EXAMPLES: List = {
  name: "example",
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
  drawn: (page) =>
    page.locator('[data-testid="examples-list"] > li').evaluateAll((all) =>
      all.map((li) => {
        const r = li.querySelector("[data-receipt]");
        if (r) return { key: r.getAttribute("data-testid")!.slice("receipt-".length), receipt: true };
        return { key: li.querySelector('[data-testid^="example-"]')!.getAttribute("data-testid")!.slice("example-".length), receipt: false };
      }),
    ),
  removeSel: async (_, key) => tid(`remove-${key}`),
  receiptSel: async (page, key) => ((await page.locator(tid(`receipt-${key}`)).count()) ? tid(`receipt-${key}`) : null),
  itemSel: async (_, key) => tid(`example-${key}`),
  whole: async (page) => JSON.stringify(await sampleDraft(page)),
};

export const projectOf = new WeakMap<Page, string>();
export const OUTLINE: List = {
  name: "outline step",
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
  // Every field of every live step as the page holds it, and the screen as chosen, suggested or waiting, by its words.
  items: (page) =>
    page.locator("ol.bw-plan__steps > li").evaluateAll((all) =>
      all
        .filter((li) => !li.querySelector("[data-receipt]"))
        .map((li) => {
          // The step's own fields only: the picture of a suggested screen is drawn when there is time, and can hold fields of its own.
          const fields = [...li.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-testid^="flow-plan-title-"], [data-testid^="flow-plan-goal-"], [data-testid^="flow-plan-intent-"]')].map((e) => e.value);
          const pick = li.querySelector('[data-testid^="flow-plan-chosen-"], [data-testid^="flow-plan-suggested-"], [data-testid^="flow-plan-waiting-"], [data-testid^="flow-plan-drafted-"]');
          return { title: fields[0], fields, pick: pick ? `${pick.getAttribute("data-testid")!.split("-")[2]}: ${(pick.querySelector(".bw-item__text") ?? pick).textContent}` : null };
        }),
    ),
  keyOf: (s) => s.title as string,
  drawn: (page) =>
    page.locator("ol.bw-plan__steps > li").evaluateAll((all) =>
      all.map((li) => {
        const r = li.querySelector("[data-receipt]");
        if (r) return { key: /“(.*)”/.exec(r.querySelector(".cf-rc__words")!.childNodes[0]!.textContent!)![1]!, receipt: true };
        return { key: li.querySelector<HTMLInputElement>('[data-testid^="flow-plan-title-"]')!.value, receipt: false };
      }),
    ),
  removeSel: async (page, key) => tid(`flow-plan-remove-${(await titles(page)).indexOf(key)}`),
  receiptSel: async (page, key) => {
    const n = await page.locator('[data-testid^="flow-plan-gone-"][data-receipt]').evaluateAll((all, k) => all.findIndex((r) => r.querySelector(".cf-rc__words")!.textContent!.includes(`“${k}”`)), key);
    return n < 0 ? null : tid(`flow-plan-gone-${n}`);
  },
  itemSel: async (page, key) => tid(`flow-plan-step-${(await titles(page)).indexOf(key)}`),
  whole: async (page) => JSON.stringify(await OUTLINE.items(page)),
};
export const LISTS = [EXAMPLES, OUTLINE];

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** The items once they are as expected, or as they are after `ms`; then looked at again a little later, so that a change that lands late is seen. */
export async function itemsWhen(page: Page, list: List, expected: unknown, ms = 2500, late = 250) {
  let now = await list.items(page);
  for (let t = 0; t < ms && !same(now, expected); t += 50) {
    await page.waitForTimeout(50);
    now = await list.items(page);
  }
  if (late) {
    await page.waitForTimeout(late);
    now = await list.items(page);
  }
  return now;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
  /** Whether a press at its middle would reach it. */
  hit: boolean;
}
export const rect = (page: Page, sel: string): Promise<Rect | null> =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const [cx, cy] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    const top = document.elementFromPoint(cx, cy);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, cx, cy, hit: !!top && (e === top || e.contains(top)) };
  }, sel);
/** Scroll what scrolls a control so that its middle is `down` of the way down the window, as nearly as can be, and give the focus to nothing. */
export async function place(page: Page, sel: string, down: number) {
  await page.evaluate(
    ([s, f]) => {
      (document.activeElement as HTMLElement | null)?.blur();
      const e = document.querySelector(s as string)!;
      for (let i = 0; i < 3; i++) {
        const r = e.getBoundingClientRect();
        const by = (r.top + r.bottom) / 2 - (f as number) * innerHeight;
        let p = e.parentElement;
        while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
        if (!p || p === document.body || p === document.documentElement) window.scrollBy({ top: by, behavior: "instant" });
        else p.scrollTop += by;
      }
    },
    [sel, down] as const,
  );
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
}
/** Record, in the page, what every press reaches: pointerdown and click, with the control under it if any. */
export async function recording(page: Page) {
  await page.evaluate((CONTROL) => {
    const w = window as unknown as { rv: Array<{ t: string; at: string; x: number; y: number; ms: number }> };
    if (w.rv) return;
    w.rv = [];
    const what = (e: Event) => {
      const el = e.target as Element;
      const c = el.closest(CONTROL) as HTMLButtonElement | null;
      const m = e as MouseEvent;
      const at = c && !c.disabled ? `control:${c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 30)}` : el.closest("[data-receipt]") ? "receipt" : el.closest(".cf-said") ? "said" : "nothing";
      w.rv.push({ t: e.type, at, x: Math.round(m.clientX), y: Math.round(m.clientY), ms: Math.round(performance.now()) });
    };
    for (const t of ["pointerdown", "click"]) document.addEventListener(t, what, true);
  }, CONTROL);
}
export const recorded = (page: Page) => page.evaluate(() => (window as unknown as { rv: Array<{ t: string; at: string; x: number; y: number; ms: number }> }).rv.splice(0));
/** What is under a point in each of the next `n` frames: a control that can be pressed, the receipt, or nothing to press. */
export const under = (page: Page, x: number, y: number, n = 24) =>
  page.evaluate(
    ([a, b, frames, CONTROL]) =>
      new Promise<string[]>((res) => {
        const seen: string[] = [];
        let left = frames as number;
        const f = () => {
          const e = document.elementFromPoint(a as number, b as number);
          const c = e?.closest(CONTROL as string) as HTMLButtonElement | null;
          seen.push(c && !c.disabled ? `control:${c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 30)}` : e?.closest("[data-receipt]") ? "receipt" : e?.closest(".cf-said") ? "said" : "nothing");
          if (left-- > 0) requestAnimationFrame(f);
          else res(seen);
        };
        f();
      }),
    [x, y, n, CONTROL] as const,
  );
export const focusOf = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement!;
    return e.getAttribute("data-testid") ?? (e.id || e.tagName);
  });
export const named = (sel: string) => sel.slice(14, -2);
export const part = (receipt: string, p: string) => receipt.replace('"]', `-${p}"]`);
/** The least distance between two boxes, edge to edge, along the axis on which they are further apart. */
export const apart = (a: Rect, b: Rect) => Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);

export interface Seq {
  how: "mouse" | "tap";
  n: number;
  gap: number;
  hold: number;
}
/**
 * Remove `key` by pressing its Remove `n` times at one place; then Put back pressed `m` times at one place. Returns what was wrong, and what was
 * measured. Nothing here is taken from the application but what is drawn and what is stored.
 */
export async function removeAndReturn(page: Page, cdp: CDPSession, list: List, key: string, s: Seq, back: Seq, down: number, scale = 1) {
  const wrong: Json[] = [];
  const sel = await list.removeSel(page, key);
  if (scale === 1) await place(page, sel, down);
  const p = await rect(page, sel);
  const vv = await page.evaluate(() => ({ x: visualViewport!.offsetLeft, y: visualViewport!.offsetTop, w: visualViewport!.width, h: visualViewport!.height }));
  if (!p || !p.hit || p.cx < vv.x + 2 || p.cx > vv.x + vv.w - 2 || p.cy < vv.y + 2 || p.cy > vv.y + vv.h - 2) return { skipped: "not pressable there", wrong, clear: null as number | null };
  const [before, wholeBefore, drawnBefore] = [await list.items(page), await list.whole(page), await list.drawn(page)];
  await recorded(page);
  await pressed(page, cdp, s.how, p.cx - vv.x, p.cy - vv.y, s.n, s.gap, s.hold, 16 / scale);
  const seen = await under(page, p.cx, p.cy);
  const expected = before.filter((i) => list.keyOf(i) !== key);
  const after = await itemsWhen(page, list, expected);
  const presses = await recorded(page);
  const at = { list: list.name, key, ...s, down };
  const downs = presses.filter((e) => e.t === "pointerdown");
  const clicks = presses.filter((e) => e.t === "click");
  if (!downs.length || downs[0]!.at !== `control:${named(sel)}`) return { skipped: `the first press reached ${downs[0]?.at ?? "nothing"}`, wrong, clear: null as number | null };
  // A press acts by its click. In a burst of taps the later touches go down before the first click is handled, so a later pointerdown can still
  // fall on the control; what matters is where each click lands.
  if (clicks[0]?.at !== `control:${named(sel)}` || clicks.slice(1).some((e) => e.at.startsWith("control:"))) wrong.push({ ...at, laterPressesReached: presses.map((e) => `${e.t}:${e.at}`) });
  if (!same(after, expected)) wrong.push({ ...at, lost: before.length - after.length, left: after.map(list.keyOf) });
  if (seen.some((x) => x.startsWith("control:"))) wrong.push({ ...at, underThePress: [...new Set(seen)] });
  const receipt = await list.receiptSel(page, key);
  if (!receipt) return { wrong: [...wrong, { ...at, receipt: "none" }], clear: null as number | null };
  const drawnAfter = await list.drawn(page);
  if (!same(drawnAfter, drawnBefore.map((d) => (d.key === key && !d.receipt ? { key, receipt: true } : d)))) wrong.push({ ...at, drawn: drawnAfter, was: drawnBefore });
  const [r, b] = [(await rect(page, receipt))!, (await rect(page, part(receipt, "back")))!];
  if (!(r.left <= p.cx && r.right >= p.cx && r.top <= p.cy && r.bottom >= p.cy)) wrong.push({ ...at, receiptNotOverThePress: [r.left, r.top, r.right, r.bottom].map(Math.round), press: [p.cx, p.cy].map(Math.round) });
  const clear = Math.round(apart(p, b) * 10) / 10;
  if (clear < 35.9) wrong.push({ ...at, putBackOnly: clear });
  if ((await focusOf(page)) !== named(part(receipt, "words"))) wrong.push({ ...at, focusAfterRemove: await focusOf(page) });
  const a11y = await page.evaluate((q) => {
    const root = document.querySelector(q)!;
    const [w, k] = [root.querySelector(".cf-rc__words")!, root.querySelector<HTMLButtonElement>(".cf-rc__back")!];
    return { role: w.getAttribute("role"), words: w.textContent, name: k.getAttribute("aria-label"), describedBy: document.getElementById(k.getAttribute("aria-describedby") ?? "")?.textContent ?? null, disabled: k.disabled, height: k.getBoundingClientRect().height };
  }, receipt);
  if (a11y.role !== "status" || !a11y.name?.startsWith("Put back ") || a11y.describedBy !== a11y.words || a11y.disabled) wrong.push({ ...at, a11y });
  if (scale === 1) {
    await page.keyboard.press("Tab");
    if ((await focusOf(page)) !== named(part(receipt, "back"))) wrong.push({ ...at, afterTab: await focusOf(page) });
  }
  // Put back, pressed again and again at one place.
  if (scale === 1) await place(page, part(receipt, "back"), Math.min(0.75, Math.max(0.25, down)));
  const c = (await rect(page, part(receipt, "back")))!;
  if (!c.hit) return { wrong, clear, skipped: "Put back is under a bar of the page here" };
  await recorded(page);
  await pressed(page, cdp, back.how, c.cx - vv.x, c.cy - vv.y, back.n, back.gap, back.hold, 16 / scale);
  const seenBack = await under(page, c.cx, c.cy);
  const returned = await itemsWhen(page, list, before);
  const again = await recorded(page);
  const bdowns = again.filter((e) => e.t === "pointerdown");
  if (!bdowns.length || bdowns[0]!.at !== `control:${named(part(receipt, "back"))}`) return { wrong: [...wrong, { ...at, putBackFirstPressReached: bdowns[0]?.at ?? "nothing" }], clear };
  if (again.filter((e) => e.t === "click").slice(1).some((e) => e.at.startsWith("control:"))) wrong.push({ ...at, back, putBackLaterPressesReached: again.map((e) => `${e.t}:${e.at}`) });
  if (seenBack.slice(1).some((x) => x.startsWith("control:"))) wrong.push({ ...at, back, underPutBack: [...new Set(seenBack)] });
  if (!same(returned, before)) wrong.push({ ...at, back, notAsBefore: returned.map(list.keyOf) });
  if ((await list.whole(page)) !== wholeBefore) wrong.push({ ...at, back, wholeDiffers: true });
  if (await list.receiptSel(page, key)) wrong.push({ ...at, back, receiptStillThere: true });
  if (!same(await list.drawn(page), drawnBefore)) wrong.push({ ...at, back, drawnAfterBack: await list.drawn(page) });
  const f = await focusOf(page);
  // The item, or the words said over Put back's place if a later press fell on them (accepted for CSA-1's answers, RR-L5).
  if (f !== named(await list.itemSel(page, key)) && !(back.n > 1 && (await page.evaluate(() => !!document.activeElement?.closest(".cf-said"))))) wrong.push({ ...at, back, focusAfterBack: f });
  await page.keyboard.press("Shift");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
  return { wrong, clear, a11y };
}
