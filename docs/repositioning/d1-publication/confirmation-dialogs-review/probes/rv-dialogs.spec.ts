/**
 * Independent acceptance review of CSA-2 (pull request 204 at 35803639): the reviewer's own probes of the seven device dialogs.
 *
 * Run from a scratch checkout of the candidate (copied into its e2e/ folder), against the reviewer's own builds. The candidate's helpers are used
 * ONLY to bring the page to each control (DIALOGS[..].ready / show, and the selectors) and to read what is stored. Every press, every measure and every
 * judgement below is this file's own: raw CDP input, its own observer in the page, and its own reading of the results. Each case writes one JSON line
 * to RV_OUT; the verdicts are drawn from those lines by probes/summarize.py, not from a pass or fail here.
 */
import AxeBuilder from "@axe-core/playwright";
import type { CDPSession, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { DIALOGS, aimed, stored, type Dialog } from "./confirm-dialogs";

const OUT = process.env.RV_OUT ?? "/tmp/rv-out.jsonl";
const BUILD = process.env.RV_BUILD ?? "candidate";
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => appendFileSync(OUT, JSON.stringify({ build: BUILD, project: info.project.name, motion: MOTION, fonts: process.env.RV_FONTS ?? "machine", cpu: CPU, ...o }) + "\n");
const MOTION = process.env.RV_MOTION === "reduce" ? "reduce" : "no-preference";
const CPU = Number(process.env.RV_CPU ?? "1");
const NAMES = (process.env.RV_NAMES ? JSON.parse(process.env.RV_NAMES) : Object.keys(DIALOGS)) as string[];
const GAPS = JSON.parse(process.env.RV_GAPS ?? "[0, 10, 20, 30, 40, 60, 90, 150, 250, 350]") as number[]; // 1,000 and 3,000 ms: RV_GAPS, in a run of their own
const HOLDS = [0, 40, 80];
const COUNTS = [2, 3, 6];
const SPACING = process.env.RV_SPACING; // letter-spacing, e.g. "1.2px"

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: MOTION as "reduce" | "no-preference" } });

/* ------------------------------------------------------------------ the reviewer's own instrument */

async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.rv = { clicks: [] as any[], min: null as any, stop: () => {} };
    const name = (c: Element | null) => (!c ? "-" : (c.getAttribute("data-testid") ?? `${c.closest("[data-testid]")?.getAttribute("data-testid") ?? ""}|${(c.textContent ?? "").trim().slice(0, 30)}`));
    document.addEventListener(
      "click",
      (e) => {
        const t = e.target as Element;
        const c = t.closest("button, a, input, select, textarea, summary, label, [role=option], [role=treeitem], [role=menuitem], [role=tab]");
        w.rv.clicks.push({ to: name(c), detail: e.detail, tag: t.tagName, cls: (t.getAttribute("class") ?? "").slice(0, 40), x: Math.round(e.clientX), y: Math.round(e.clientY) });
      },
      true,
    );
    /** From now on, the least separation of `acting` from the box `p`, at every change of the document and every frame. */
    w.rv.watch = (acting: string, p: { left: number; right: number; top: number; bottom: number }) => {
      w.rv.stop();
      w.rv.min = null;
      let on = true;
      const at = () => {
        const e = document.querySelector(acting);
        if (!on || !e) return;
        const r = e.getBoundingClientRect();
        const v = window.visualViewport!;
        const aside = Math.max(p.left - r.right, r.left - p.right);
        const away = Math.max(p.top - r.bottom, r.top - p.bottom);
        const sep = Math.max(aside, away);
        const out = r.right <= v.offsetLeft || r.left >= v.offsetLeft + v.width || r.bottom <= v.offsetTop || r.top >= v.offsetTop + v.height;
        const whole = r.left >= v.offsetLeft - 0.5 && r.right <= v.offsetLeft + v.width + 0.5 && r.top >= v.offsetTop - 0.5 && r.bottom <= v.offsetTop + v.height + 0.5;
        if (!w.rv.min || sep < w.rv.min.sep) w.rv.min = { sep, aside, away, out, whole, n: (w.rv.min?.n ?? 0) + 1 };
        else w.rv.min.n++;
      };
      const mo = new MutationObserver(at);
      mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
      const frame = () => on && (at(), requestAnimationFrame(frame));
      requestAnimationFrame(frame);
      w.rv.stop = () => {
        on = false;
        mo.disconnect();
      };
    };
  });
}
const clicks = (page: Page) => page.evaluate(() => (window as any).rv.clicks.splice(0) as Array<{ to: string; detail: number; tag: string; cls: string; x: number; y: number }>);
const least = (page: Page) => page.evaluate(() => { const w = window as any; w.rv.stop(); return w.rv.min as { sep: number; aside: number; away: number; out: boolean; whole: boolean; n: number } | null; });
const frames = (page: Page, n = 3) => page.evaluate((k) => new Promise<void>((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
const box = (page: Page, q: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
const view = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { ox: v.offsetLeft, oy: v.offsetTop, w: v.width, h: v.height, px: v.pageLeft, py: v.pageTop, scale: v.scale, sx: scrollX, sy: scrollY }; });
const focus = (page: Page) => page.evaluate(() => { const e = document.activeElement!; return e.getAttribute("data-testid") ?? (e.id || `${e.tagName}.${(e.getAttribute("class") ?? "").split(" ")[0]}|${(e.textContent ?? "").trim().slice(0, 24)}`); });
const count = (page: Page, q: string) => page.locator(q).count();
const within = (b: { left: number; right: number; top: number; bottom: number }, v: { ox: number; oy: number; w: number; h: number }) => b.left >= v.ox - 0.5 && b.right <= v.ox + v.w + 0.5 && b.top >= v.oy - 0.5 && b.bottom <= v.oy + v.h + 0.5;

/** `n` presses at one place of what is seen, by raw input. Coordinates are those of the visual viewport. */
async function press(page: Page, cdp: CDPSession, how: "mouse" | "tap", x: number, y: number, n: number, gap: number, hold: number, radius = 16) {
  const down = () => (how === "mouse" ? cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }) : cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 7 }] }));
  const up = () => (how === "mouse" ? cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }) : cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
  if (how === "mouse") await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  if (!gap && !hold) {
    await Promise.all(Array.from({ length: n }, () => [down(), up()]).flat());
    return;
  }
  for (let i = 0; i < n; i++) {
    if (i && gap) await page.waitForTimeout(gap);
    await down();
    if (hold) await page.waitForTimeout(hold);
    await up();
  }
}
async function session(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  if (SPACING) await page.addStyleTag({ content: `* { letter-spacing: ${SPACING} !important; }` });
  return cdp;
}
/** Scroll what scrolls the opener so that it stands `down` of the way through it (0..1), as nearly as its ends allow. */
async function bring(page: Page, q: string, down: number) {
  await page.evaluate(([s, f]) => {
    const e = document.querySelector(s as string);
    if (!e) return;
    let p = e.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    const root = !p || p === document.body || p === document.documentElement;
    const b = root ? { top: 0, bottom: innerHeight } : p!.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    const by = r.top - (Math.max(0, b.top) + (f as number) * (Math.min(innerHeight, b.bottom) - Math.max(0, b.top) - r.height));
    if (root) scrollBy({ top: by, behavior: "instant" as ScrollBehavior });
    else p!.scrollTop += by;
  }, [q, down] as const);
  await frames(page, 2);
}
async function shown(page: Page, d: Dialog, down: number | null) {
  if (down !== null && d.scrolls && !d.show) await bring(page, d.opener, down);
  await d.show?.(page);
  await frames(page, 2);
}
async function cancelled(page: Page, d: Dialog, by: "escape" | "safe") {
  if (!(await count(page, d.dialog))) return;
  if (by === "escape") await page.keyboard.press("Escape");
  else await page.evaluate((s) => (document.querySelector(s) as HTMLElement).click(), d.safe);
  await expect(page.locator(d.dialog)).toHaveCount(0);
  await frames(page, 3);
}
/** Is the point's nearest pressable thing the opener itself (so a 16 px contact is the opener's)? */
const owns = (page: Page, q: string, x: number, y: number) =>
  page.evaluate(([s, px, py]) => {
    const own = document.querySelector(s as string)!;
    const [x, y] = [px as number, py as number];
    if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) return false;
    const others = [...document.querySelectorAll("button, a, input, select, textarea, summary, label, [role=option], [role=treeitem], [role=menuitem], [role=tab], [tabindex]")].filter((e) => e !== own && e.getClientRects().length && !e.contains(own) && !own.contains(e) && !e.closest("[inert]"));
    return !others.some((o) => { const r = o.getBoundingClientRect(); return x > r.left - 18 && x < r.right + 18 && y > r.top - 18 && y < r.bottom + 18; });
  }, [q, x, y] as const);

/* ------------------------------------------------------------------ R1: repeated presses where it asks (AC1, AC3, AC4, AC8; S1, S2, S4, S5) */

const SIZES = JSON.parse(process.env.RV_SIZES ?? '[["320x568","tap"],["390x844","tap"],["844x390","tap"],["1440x900","mouse"]]') as Array<[string, "tap" | "mouse"]>;
if (!process.env.RV_ONLY || process.env.RV_ONLY.includes("R1"))
  for (const [size, how] of SIZES)
    test.describe(`R1 ${size} ${how}`, () => {
      test.use({ hasTouch: how === "tap" });
      for (const name of NAMES)
        test(`R1 ${name} ${size} ${how}`, async ({ page }, info) => {
          test.setTimeout(420_000);
          const d = DIALOGS[name]!;
          await d.ready(page, size);
          const cdp = await session(page);
          await instrument(page);
          const before = await stored(page);
          const rows: unknown[] = [];
          let k = Number(process.env.RV_ROT ?? "0");
          for (const down of d.scrolls && !d.show ? [0.1, 0.9] : [null]) {
            await shown(page, d, down);
            const p0 = await box(page, d.opener);
            if (!p0) { rows.push({ down, skipped: "no opener" }); continue; }
            const [cx, cy] = [(p0.left + p0.right) / 2, (p0.top + p0.bottom) / 2];
            const inside: Array<[string, number, number]> = [["mid", cx, cy], ["l+1", p0.left + 1, cy], ["r-1", p0.right - 1, cy], ["b-1", cx, p0.bottom - 1], ["tl+6", p0.left + 6, p0.top + 6]];
            // Beside a menu's item is the menu's edge or what the menu stands over: a press there is another control's from the first, and is not tried.
            const outsideP: Array<[string, number, number]> = how === "tap" && !d.show ? [["l-15", p0.left - 15, cy], ["r+15", p0.right + 15, cy], ["b+15", cx, p0.bottom + 15], ["t-6", cx, p0.top - 6], ["r+6", p0.right + 6, cy]] : [];
            for (const [label, dx, dy] of [...inside, ...outsideP].map(([l, x, y]) => [l, x - p0.left, y - p0.top] as const)) {
              await shown(page, d, down);
              const p = await box(page, d.opener);
              if (!p) { rows.push({ down, label, skipped: "no opener" }); continue; }
              const [x, y] = [p.left + dx, p.top + dy];
              const isOut = !/^(mid|l\+|r-|t\+|b-|tl|br)/.test(label);
              if (isOut && !(await owns(page, d.opener, x, y))) { rows.push({ down, label, skipped: "another control is as near" }); continue; }
              if (!isOut && !(await page.evaluate(([s, a, b]) => !!document.elementFromPoint(a as number, b as number)?.closest(s as string), [d.opener, x, y] as const))) { rows.push({ down, label, skipped: "covered there" }); continue; }
              const [n, gap, hold] = [COUNTS[k % 3]!, GAPS[k % GAPS.length]!, HOLDS[(k >> 2) % 3]!];
              k++;
              const stands = d.show ? `[data-testid^="${d.back}"]` : d.opener;
              const stood = await box(page, stands);
              const v0 = await view(page);
              await clicks(page);
              await page.evaluate(([a, b]) => (window as any).rv.watch(a, b), [d.acting, p] as const);
              await press(page, cdp, how, x, y, n, gap, hold);
              await frames(page, 4);
              await page.waitForTimeout(80);
              const got = await clicks(page);
              const min = await least(page);
              const asked = (await count(page, d.dialog)) > 0;
              const v1 = await view(page);
              const [a, s] = asked ? [await box(page, d.acting), await box(page, d.safe)] : [null, null];
              const acted = await d.acted(page);
              const changed = (await stored(page)) !== before;
              const first = asked ? await focus(page) : null;
              const row: Record<string, unknown> = { down, label, n, gap, hold, asked, acted, changed, clicks: got.map((c) => c.to), sep: min && Math.round(min.sep * 100) / 100, actingSeen: a && within(a, v1), safeSeen: s && within(s, v1), moved: Math.round(Math.abs(v1.ox - v0.ox) + Math.abs(v1.oy - v0.oy) + Math.abs(v1.sx - v0.sx) + Math.abs(v1.sy - v0.sy)), focusIn: first };
              if (acted || changed) { rows.push(row); note(info, { p: "R1", name, size, how, rows, ACTED: true }); return; }
              await cancelled(page, d, k % 2 ? "escape" : "safe");
              await page.waitForTimeout(60);
              const back = await box(page, stands);
              row.focusBack = await focus(page);
              row.back = back && stood ? Math.round(Math.abs(back.left - stood.left) + Math.abs(back.top - stood.top)) : "gone";
              rows.push(row);
            }
          }
          note(info, { p: "R1", name, size, how, rows });
        });
    });

/* ------------------------------------------------------------------ R2: a page pinched larger (AC2, AC3, AC4, AC12) */

const PINCH = JSON.parse(process.env.RV_PINCH ?? "[2, 3]") as number[];
const AIMS: Array<[number, number]> = [[0.15, 0.15], [0.5, 0.5], [0.85, 0.85], [0.15, 0.85]];
if (!process.env.RV_ONLY || process.env.RV_ONLY.includes("R2"))
  for (const pinch of PINCH)
    test.describe(`R2 pinched to ${pinch}`, () => {
      test.use({ hasTouch: true, isMobile: true });
      for (const name of NAMES)
        test(`R2 ${name} 390x844 pinched to ${pinch}`, async ({ page }, info) => {
          test.setTimeout(420_000);
          const d = DIALOGS[name]!;
          await d.ready(page, "390x844");
          const cdp = await session(page);
          await instrument(page);
          const before = await stored(page);
          await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: pinch });
          await frames(page, 3);
          const rows: unknown[] = [];
          let k = 0;
          for (const [across, down] of AIMS) {
            await d.show?.(page);
            await frames(page, 2);
            await aimed(page, d.opener, across, down);
            await d.show?.(page);
            await frames(page, 2);
            const p = await box(page, d.opener);
            const v0 = await view(page);
            if (!p) { rows.push({ across, down, skipped: "no opener" }); continue; }
            const [x, y] = [(p.left + p.right) / 2 - v0.ox, (p.top + p.bottom) / 2 - v0.oy];
            if (x < 3 || y < 3 || x > v0.w - 3 || y > v0.h - 3) { rows.push({ across, down, skipped: "opener's middle not in what is seen", x, y }); continue; }
            const [n, gap] = [COUNTS[k % 3]!, GAPS[(k * 3) % GAPS.length]!];
            k++;
            await clicks(page);
            await page.evaluate(([a, b]) => (window as any).rv.watch(a, b), [d.acting, p] as const);
            await press(page, cdp, "tap", x, y, n, gap, 0, 16 / pinch);
            await frames(page, 4);
            await page.waitForTimeout(80);
            const got = await clicks(page);
            const min = await least(page);
            const asked = (await count(page, d.dialog)) > 0;
            const v1 = await view(page);
            const acted = await d.acted(page);
            const changed = (await stored(page)) !== before;
            const row: Record<string, unknown> = { across, down, n, gap, at: [Math.round(x), Math.round(y)], asked, acted, changed, clicks: got.map((c) => c.to), sep: min && Math.round(min.sep * 100) / 100, moved: Math.round((Math.abs(v1.ox - v0.ox) + Math.abs(v1.oy - v0.oy) + Math.abs(v1.px - v0.px) + Math.abs(v1.py - v0.py)) * 10) / 10 };
            if (acted || changed) { rows.push(row); note(info, { p: "R2", name, pinch, rows, ACTED: true }); return; }
            if (asked) {
              const [a, s] = [(await box(page, d.acting))!, (await box(page, d.safe))!];
              row.actingSeen = within(a, v1);
              row.safeSeen = within(s, v1);
              row.focusIn = await focus(page);
              // Section 5: where the acting button is outside what is seen, words that are seen say where; it is enabled, exposed, one Tab away, and a key brings it into view.
              const where = await page.evaluate((q) => { const e = document.querySelector(`${q} .cf__where`) as HTMLElement | null; if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { text: e.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, d.dialog);
              row.where = where?.text ?? null;
              row.whereSeen = where ? within(where, v1) : null;
              const state = await page.evaluate((q) => { const e = document.querySelector(q) as HTMLButtonElement; return { disabled: e.disabled, hidden: !!e.closest("[hidden],[inert],[aria-hidden=true]"), aria: e.getAttribute("aria-disabled") }; }, d.acting);
              row.actingState = state;
              if (!row.actingSeen) {
                await page.keyboard.press("Tab");
                await frames(page, 3);
                const v2 = await view(page);
                const a2 = (await box(page, d.acting))!;
                row.tabTo = await focus(page);
                row.tabBrought = within(a2, v2);
                // In part at the least: what the owner retained for PJS-1 (O-1) is "not always wholly".
                row.tabBroughtPart = !(a2.right <= v2.ox || a2.left >= v2.ox + v2.w || a2.bottom <= v2.oy || a2.top >= v2.oy + v2.h);
              }
              await cancelled(page, d, "escape");
              const v3 = await view(page);
              row.afterCancelMoved = Math.round((Math.abs(v3.ox - v0.ox) + Math.abs(v3.oy - v0.oy) + Math.abs(v3.px - v0.px) + Math.abs(v3.py - v0.py)) * 10) / 10;
              row.focusBack = await focus(page);
              if (row.tabTo !== undefined) {
                // The reviewer's Tab moved what is seen on purpose; put it back before the next place.
                await aimed(page, d.opener, across, down).catch(() => {});
              }
            }
            rows.push(row);
          }
          note(info, { p: "R2", name, pinch, rows });
        });
    });

/* ------------------------------------------------------------------ R3: keys, focus, Escape, names (AC5, AC9, AC10; S8, S9) */

const KEYSIZES = JSON.parse(process.env.RV_KEYSIZES ?? '["390x844","1440x900","568x320"]') as string[];
if (!process.env.RV_ONLY || process.env.RV_ONLY.includes("R3"))
  for (const size of KEYSIZES)
    for (const name of NAMES)
      test(`R3 ${name} ${size} keys`, async ({ page }, info) => {
        test.setTimeout(240_000);
        const d = DIALOGS[name]!;
        await d.ready(page, size);
        await session(page);
        await instrument(page);
        const before = await stored(page);
        const o: Record<string, unknown> = { p: "R3", name, size };
        const toOpener = async () => {
          await d.show?.(page);
          await page.locator(d.opener).first().focus();
          await frames(page, 2);
        };
        const sheetsOpen = () => page.evaluate(() => [...document.querySelectorAll('[id^="cl-"][data-open], .cl-sheet, [data-testid="composition-library"]')].map((e) => `${e.getAttribute("data-inspector") ?? ""}/${e.getAttribute("data-library") ?? ""}`).join(","));
        // Enter twice, Space twice, Enter held: none acts.
        const tries: Record<string, unknown> = {};
        for (const [label, keys] of [["Enter x2", async () => { await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); }], ["Space x2", async () => { await page.keyboard.press("Space"); await page.keyboard.press("Space"); }], ["Enter x3 at once", async () => { await Promise.all([page.keyboard.press("Enter"), page.keyboard.press("Enter"), page.keyboard.press("Enter")]); }], ["Enter held", async () => { for (let i = 0; i < 12; i++) await page.keyboard.down("Enter"); await page.keyboard.up("Enter"); }]] as const) {
          await toOpener();
          await keys();
          await frames(page, 4);
          await page.waitForTimeout(80);
          tries[label] = { asked: (await count(page, d.dialog)) > 0, acted: await d.acted(page), changed: (await stored(page)) !== before, focus: await focus(page) };
          if ((tries[label] as any).acted || (tries[label] as any).changed) { o.tries = tries; o.ACTED = true; note(info, o); return; }
          await cancelled(page, d, "escape");
        }
        o.tries = tries;
        // Opened by a key: the safe choice has the focus; Tab and Shift+Tab stay inside; Escape cancels it alone; the focus returns.
        const sheets0 = await sheetsOpen();
        await toOpener();
        const openerName = await focus(page);
        await page.keyboard.press("Enter");
        await expect(page.locator(d.dialog)).toHaveCount(1);
        await frames(page, 3);
        const safeName = await page.evaluate((s) => { const e = document.querySelector(s)!; (e as any).__rv = 1; return e.textContent!.trim(); }, d.safe);
        const onSafe = () => page.evaluate((s) => document.activeElement === document.querySelector(s), d.safe);
        const onAct = () => page.evaluate((s) => document.activeElement === document.querySelector(s), d.acting);
        const inDialog = () => page.evaluate((s) => !!document.activeElement?.closest(s), d.dialog);
        o.initialOnSafe = await onSafe();
        o.safeName = safeName;
        const ring: string[] = [];
        for (let i = 0; i < 4; i++) { await page.keyboard.press("Tab"); ring.push(`${(await onAct()) ? "ACT" : (await onSafe()) ? "SAFE" : await focus(page)}${(await inDialog()) ? "" : " (OUTSIDE)"}`); }
        const back: string[] = [];
        for (let i = 0; i < 4; i++) { await page.keyboard.press("Shift+Tab"); back.push(`${(await onAct()) ? "ACT" : (await onSafe()) ? "SAFE" : await focus(page)}${(await inDialog()) ? "" : " (OUTSIDE)"}`); }
        o.tab = ring;
        o.shiftTab = back;
        // Names, roles, description, target heights, and axe.
        o.a11y = await page.evaluate(([q, a, s]) => {
          const e = document.querySelector(q!) as HTMLDialogElement;
          const txt = (ids: string | null) => (ids ?? "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.textContent?.trim() ?? "").join(" ");
          const h = (x: string) => Math.round((document.querySelector(x) as HTMLElement).getBoundingClientRect().height * 10) / 10;
          const cut = [...e.querySelectorAll("*")].filter((n) => { const st = getComputedStyle(n); return n.scrollWidth > n.clientWidth + 1 && st.overflowX !== "visible" && !n.classList.contains("cfd__words"); }).map((n) => n.className);
          return { tag: e.tagName, modal: e.matches(":modal"), role: e.getAttribute("role"), name: txt(e.getAttribute("aria-labelledby")).slice(0, 80), described: txt(e.getAttribute("aria-describedby")).slice(0, 60), actName: document.querySelector(a!)!.textContent!.trim(), actH: h(a!), safeH: h(s!), pageWider: document.documentElement.scrollWidth - innerWidth, dialogBox: (() => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), innerWidth, innerHeight]; })(), cut, wordsCut: !!e.querySelector(".cfd__words[data-cut]") };
        }, [d.dialog, d.acting, d.safe] as const);
        const axe = await new AxeBuilder({ page }).include(d.dialog).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        o.axe = axe.violations.map((v) => `${v.id}:${v.nodes.length}`);
        // Escape from the acting button.
        await page.locator(d.acting).focus();
        await page.keyboard.press("Escape");
        await frames(page, 4);
        await page.waitForTimeout(80);
        o.escape = { closed: (await count(page, d.dialog)) === 0, focusBack: await focus(page), opener: openerName, sheetsSame: (await sheetsOpen()) === sheets0, acted: await d.acted(page), changed: (await stored(page)) !== before };
        // Aimed at, by a key: it acts at once, once.
        await toOpener();
        await page.keyboard.press(size === "1440x900" ? "Space" : "Enter");
        await expect(page.locator(d.dialog)).toHaveCount(1);
        await page.keyboard.press("Tab");
        o.tabOnceToAct = await onAct();
        await page.keyboard.press(size === "390x844" ? "Space" : "Enter");
        await expect(page.locator(d.dialog)).toHaveCount(0, { timeout: 30_000 });
        await frames(page, 6);
        await page.waitForTimeout(400);
        o.byKey = { acted: await d.acted(page), focusAfter: await focus(page), expected: String(d.after) };
        note(info, o);
      });

/* ------------------------------------------------------------------ R4: the acting button pressed again and again (AC6, AC9; S6) */

const ONCE = JSON.parse(process.env.RV_ONCE ?? '[["390x844","tap",0],["844x390","tap",40],["1440x900","mouse",0]]') as Array<[string, "tap" | "mouse", number]>;
if (!process.env.RV_ONLY || process.env.RV_ONLY.includes("R4"))
  for (const [size, how, gap] of ONCE)
    test.describe(`R4 ${size} ${how} ${gap}`, () => {
      test.use({ hasTouch: how === "tap" });
      for (const name of NAMES)
        test(`R4 ${name} ${size} ${how} gap ${gap}`, async ({ page }, info) => {
          test.setTimeout(240_000);
          const d = DIALOGS[name]!;
          await d.ready(page, size);
          const cdp = await session(page);
          await instrument(page);
          const projects0 = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as unknown[]).length);
          await shown(page, d, 0.5);
          const p = (await box(page, d.opener))!;
          await press(page, cdp, how, (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0);
          await expect(page.locator(d.acting)).toBeVisible();
          await frames(page, 3);
          const a = (await box(page, d.acting))!;
          const v0 = await view(page);
          await clicks(page);
          const t0 = Date.now();
          await press(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, 6, gap, 0);
          const sixMs = Date.now() - t0;
          const six = await clicks(page);
          await expect(page.locator(d.dialog)).toHaveCount(0, { timeout: 30_000 });
          await frames(page, 6);
          // What it stored, once it has settled.
          let s1 = await stored(page);
          for (let i = 0; i < 20; i++) { await page.waitForTimeout(300); const s = await stored(page); if (s === s1) break; s1 = s; }
          const acted = await d.acted(page);
          const over = await page.evaluate(() => { const e = document.querySelector('[data-testid="confirm-answer-over"]'); return e ? e.textContent : null; });
          const focusAfter = await focus(page);
          const v1 = await view(page);
          // Ten more, at and around the place.
          const more: string[] = [];
          for (const [dx, dy, n, g] of [[0, 0, 3, 0], [0, 0, 2, 150], [-10, 6, 2, 40], [12, -8, 2, 350], [0, 14, 1, 0]] as const) {
            await press(page, cdp, how, (a.left + a.right) / 2 + dx, (a.top + a.bottom) / 2 + dy, n, g, 0);
            await frames(page, 2);
            more.push(...(await clicks(page)).map((c) => c.to));
          }
          await page.waitForTimeout(500);
          const s2 = await stored(page);
          const projects1 = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as unknown[]).length);
          note(info, { p: "R4", name, size, how, gap, sixMs, six: six.map((c) => c.to), acted, over, focusAfter, expectedFocus: String(d.after), moved: Math.round(Math.abs(v1.ox - v0.ox) + Math.abs(v1.oy - v0.oy) + Math.abs(v1.sx - v0.sx) + Math.abs(v1.sy - v0.sy)), more, sameAfterMore: s1 === s2, projects: [projects0, projects1], dialogAgain: (await count(page, d.dialog)) > 0 });
        });
    });

/* ------------------------------------------------------------------ R5: the safe choice pressed on and on (SD-RL-3; Class 3B, for the owner) */

const SAFES = JSON.parse(process.env.RV_SAFES ?? '[["390x844","tap"],["1440x900","mouse"]]') as Array<[string, "tap" | "mouse"]>;
if (!process.env.RV_ONLY || process.env.RV_ONLY.includes("R5"))
  for (const [size, how] of SAFES)
    test.describe(`R5 ${size} ${how}`, () => {
      test.use({ hasTouch: how === "tap" });
      for (const name of NAMES)
        test(`R5 ${name} ${size} ${how} safe choice`, async ({ page }, info) => {
          test.setTimeout(300_000);
          const d = DIALOGS[name]!;
          await d.ready(page, size);
          const cdp = await session(page);
          await instrument(page);
          const rows: unknown[] = [];
          let k = 0;
          for (const down of d.scrolls && !d.show ? (JSON.parse(process.env.RV_DOWNS ?? "[0.1, 0.9]") as number[]) : [null])
            for (const [n, gap] of [[2, 0], [3, 40], [6, 90]] as const) {
              const before = await stored(page);
              if (await d.acted(page)) { rows.push({ down, n, gap, skipped: "already acted earlier" }); continue; }
              const there = await shown(page, d, down).then(() => true, () => false);
              const p = there ? await box(page, d.opener) : null;
              if (!p) { rows.push({ down, n, gap, skipped: "the control is no longer there: the page was left by what the earlier presses reached", url: page.url().replace(/^https?:\/\/[^/]+/, "") }); break; }
              await press(page, cdp, how, (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0);
              await expect(page.locator(d.acting)).toBeVisible();
              await frames(page, 3);
              const s = (await box(page, d.safe))!;
              const under = await page.evaluate(([x, y, q]) => {
                // What stands behind the safe choice, in the page under the dialog.
                const dlg = document.querySelector(q as string) as HTMLElement;
                const all = document.elementsFromPoint(x as number, y as number).filter((e) => !dlg.contains(e));
                const c = all.map((e) => e.closest("button, a, input, select, textarea, summary, [role=menuitem], [role=tab]")).find(Boolean);
                return c ? (c.getAttribute("data-testid") ?? c.textContent!.trim().slice(0, 30)) : "-";
              }, [(s.left + s.right) / 2, (s.top + s.bottom) / 2, d.dialog] as const);
              await clicks(page);
              await press(page, cdp, how, (s.left + s.right) / 2, (s.top + s.bottom) / 2, n, gap, 0);
              await frames(page, 4);
              await page.waitForTimeout(700);
              const got = (await clicks(page)).map((c) => c.to);
              const after = await stored(page);
              const acted = await d.acted(page);
              const now = await page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map((e) => e.getAttribute("data-testid") ?? e.getAttribute("aria-label") ?? "dialog").join(","));
              const where = await page.evaluate(() => [...document.querySelectorAll('[data-testid="projects-home"], [data-testid="composition-library"], [data-testid="what-arrived"], [data-testid="data-field-form"], [data-testid="restore-rows"]')].map((e) => e.getAttribute("data-testid")).join(","));
              const projectsNow = await page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ name: string }>).map((x) => x.name).join("|"));
              const [was, is] = [JSON.parse(before) as Record<string, unknown>, JSON.parse(after) as Record<string, unknown>];
              const changedKeys = [...new Set([...Object.keys(was), ...Object.keys(is)])].filter((key) => JSON.stringify(was[key]) !== JSON.stringify(is[key])).map((key) => `${key in was ? (key in is ? "changed" : "removed") : "added"} ${key.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>")}`);
              rows.push({ down, n, gap, k: k++, under, clicks: got, changed: after !== before, changedKeys, acted, openNow: now, where, projectsNow, url: page.url().replace(/^https?:\/\/[^/]+/, "") });
              // Leave whatever it reached, for the next round.
              for (let i = 0; i < 3 && (await count(page, "dialog[open]")); i++) { await page.keyboard.press("Escape"); await frames(page, 2); }
              if (after !== before || acted) break;
            }
          note(info, { p: "R5", name, size, how, rows });
        });
    });
