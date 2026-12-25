/* Confirmation safety assessment, scratch only. P pinched; M motion; K keyboard; A the acting button pressed again; X removals that never ask. */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import * as L from "./zzlib";
const PART = process.env.CC_PART ?? "P";
const SIZES = (process.env.CC_SIZES ?? "390x844").split(",");
const ONLY = (process.env.CC_ONLY ?? "").split(",").filter(Boolean);
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
type C = { id: string; opener: string; acting: string; safe: string; ready: (p: Page, s: string) => Promise<void>; before?: (p: Page) => Promise<void>; acted: (p: Page) => Promise<boolean> };
const inv = (id: string) => { const c = [...L.EXPERIMENTAL, ...L.NEAR].find((x) => x.id === id)!; return { id: `${id} ${c.name}`, opener: c.opener, acting: c.acting, safe: c.safe, ready: c.ready, before: c.before && ((p: Page) => c.before!(p, 0)), acted: c.acted } as C; };
const q = L.q;
const CASES: C[] = [
  { id: "state-remove", opener: q("state-remove"), acting: q("state-remove-confirm"), safe: `${q("state-remove-panel")} button:not(${q("state-remove-confirm")})`, ready: (p, s) => L.withStates(p, s, true), acted: async (p) => (await L.stateIds(p)).length < 2 },
  { id: "withdraw", opener: q("withdraw"), acting: q("withdraw-confirm-button"), safe: `${q("withdraw-confirm")} button:not(${q("withdraw-confirm-button")})`, ready: L.sampleApproval, acted: async (p) => (await p.getByTestId("approval-withdrawn").count()) > 0 },
  { id: "restore", opener: q("restore"), acting: q("restore-confirm-button"), safe: `${q("restore-confirm")} button:not(${q("restore-confirm-button")})`, ready: (p, s) => L.withdrawnFirst(p, L.sampleApproval, s), acted: async (p) => (await L.standing(p)) !== "withdrawn" },
  { id: "pg-withdraw", opener: q("pg-withdraw"), acting: q("pg-withdraw-confirm-button"), safe: `${q("pg-withdraw-confirm")} button:not(${q("pg-withdraw-confirm-button")})`, ready: L.conditionsOpen, acted: async (p) => (await p.getByTestId("pg-withdrawn").count()) > 0 },
  inv("IS-RL-11"), inv("IS-RL-11t"), inv("IS-RL-12a"), inv("IS-RL-12b"), inv("IS-RL-13a"), inv("IS-RL-13b"), inv("data-field"), inv("structure"),
].filter((c) => !ONLY.length || ONLY.some((o) => c.id.startsWith(o)));
const seen = (p: Page) => p.evaluate(() => { const v = visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop, s: v.scale }; });
const box = (p: Page, s: string) => p.evaluate((k) => { const e = document.querySelector(k); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, s);
const record = (p: Page, acting: string) => p.evaluate((a) => {
  const w = { log: [] as string[], stop: false }; (window as any).__c = w;
  window.addEventListener("click", (e) => { if (!e.isTrusted) return; const t = e.target as Element; const el = document.querySelector(a); const on = !!el && (el === t || el.contains(t));
    const n = t.closest("button,a,input,select,textarea,summary,[role=button],[role=treeitem]"); w.log.push(on ? "ACTING" : n ? (n.getAttribute("data-testid") ?? `${n.tagName.toLowerCase()}:${(n.textContent ?? "").trim().slice(0, 20)}`) : `(${t.tagName.toLowerCase()})`);
    if (on && w.stop) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}, acting);
const arm = (p: Page, stop: boolean) => p.evaluate((s) => { (window as any).__c.stop = s; (window as any).__c.log = []; }, stop);
const log = (p: Page) => p.evaluate(() => (window as any).__c.log as string[]);
const store = (p: Page) => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/\.(view|library|context)$/.test(k)).sort()));
async function shut(p: Page, c: C) { if (await p.locator(c.acting).count()) { await p.locator(c.safe).first().evaluate((e) => (e as HTMLElement).click()); await expect(p.locator(c.acting)).toHaveCount(0); } }
async function toOpener(p: Page, c: C) {
  await p.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  if (c.before) await c.before(p);
  await expect(p.locator(c.opener).first()).toBeVisible();
  await p.evaluate((k) => document.querySelector(k)!.scrollIntoView({ block: "center", inline: "center", behavior: "instant" as ScrollBehavior }), c.opener);
  await L.frames(p, 3);
}
const v = (o: object) => L.note({ part: PART, ...o });

if (PART === "P") test.describe("P", () => {
  test.use({ hasTouch: true, isMobile: process.env.CC_MOBILE === "1" });
  for (const c of CASES) for (const size of SIZES) for (const [ax0, dn0] of [[0, .5], [.5, .1], [.5, .5], [.5, .9], [1, .5]] as const) test(`P ${c.id} ${size} ${ax0} ${dn0}`, async ({ page }) => {
    test.setTimeout(60_000);
    const scale = Number(process.env.CC_SCALE ?? 2);
    await c.ready(page, size);
    const cdp = await page.context().newCDPSession(page);
    await record(page, c.acting);
    const tap = async (x: number, y: number, r: number) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: r, radiusY: r, force: 1, id: 1 }] }); await page.waitForTimeout(40); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const rows: object[] = [];
    for (const [ax, dn] of [[ax0, dn0]]) {
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
      await shut(page, c);
      await toOpener(page, c);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
      await L.frames(page, 3);
      // Move what is seen over the layout, by a fixed mark, so that the opener stands where wanted.
      await page.evaluate(([k, ax, dn]) => { const vv = visualViewport!, r = document.querySelector(k as string)!.getBoundingClientRect(); const l = Math.max(0, Math.min(innerWidth - vv.width, r.left - (ax as number) * (vv.width - r.width))), t = Math.max(0, Math.min(innerHeight - vv.height, r.top - (dn as number) * (vv.height - r.height)));
        const m = document.createElement("i"); m.style.cssText = `position:fixed;left:${l}px;top:${t}px;width:${vv.width - 1}px;height:${vv.height - 1}px;pointer-events:none`; const open = document.querySelector("dialog[open]") ?? document.body; open.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior }); m.remove(); }, [c.opener, ax, dn] as const);
      await L.frames(page, 3);
      const was = await seen(page), o = await box(page, c.opener);
      if (!o) { rows.push({ ax, dn, skip: "no opener" }); continue; }
      const x = (Math.max(o.l, was.x) + Math.min(o.r, was.x + was.w)) / 2 - was.x, y = (Math.max(o.t, was.y) + Math.min(o.b, was.y + was.h)) / 2 - was.y;
      if (!(x > 0 && x < was.w && y > 0 && y < was.h)) { rows.push({ ax, dn, skip: "out of view" }); continue; }
      const st = await store(page);
      await arm(page, true);
      await tap(x, y, 16 / scale);
      await page.waitForTimeout(450);
      const opened = (await page.locator(c.acting).count()) === 1;
      if (!opened) { rows.push({ ax, dn, skip: "not opened", log: await log(page) }); continue; }
      const now = await seen(page), a = (await box(page, c.acting))!;
      const fx = x + now.x, fy = y + now.y;
      const away = L.r1(Math.hypot(Math.max(a.l - fx, fx - a.r, 0), Math.max(a.t - fy, fy - a.b, 0)) * scale);
      for (let i = 0; i < 5; i++) { await tap(x, y, 16 / scale); await page.waitForTimeout(160); }
      const clicks = await log(page);
      const st2 = await store(page);
      // Closing by the safe button, from a fresh opening: what is seen before and after.
      await page.evaluate(() => ((window as any).__c.stop = false));
      let closing: unknown = null;
      if ((await page.locator(c.acting).count()) && (await box(page, c.acting))) { const b4 = await seen(page); await shut(page, c); await page.waitForTimeout(150); const af = await seen(page); closing = [L.r1((af.left - b4.left) * scale), L.r1((af.top - b4.top) * scale)]; }
      rows.push({ ax, dn, open: [L.r1((now.left - was.left) * scale), L.r1((now.top - was.top) * scale)], away, clicks, stored: st !== st2, closing });
    }
    v({ id: c.id, size, scale, rows });
  });
});

if (PART === "M") test.describe("M", () => {
  test.use({ hasTouch: true });
  for (const c of CASES) for (const size of SIZES) test(`M ${c.id} ${size}`, async ({ page }) => {
    test.setTimeout(60_000);
    await c.ready(page, size); await toOpener(page, c); await record(page, c.acting);
    const o = (await box(page, c.opener))!;
    await page.evaluate((k) => { const out: number[][] = []; (window as any).__m = out; const t0 = performance.now(); const f = () => { const e = document.querySelector(k); const n = document.getAnimations().length; if (e) { const r = e.getBoundingClientRect(); out.push([Math.round(performance.now() - t0), r.left, r.top, r.right, r.bottom, n]); } if (performance.now() - t0 < 1500) requestAnimationFrame(f); }; requestAnimationFrame(f); }, c.acting);
    await page.touchscreen.tap((o.l + o.r) / 2, (o.t + o.b) / 2);
    await page.waitForTimeout(1600);
    const m = (await page.evaluate(() => (window as any).__m)) as number[][];
    const last = m.at(-1), moved = last ? Math.max(...m.map((f) => Math.max(...[1, 2, 3, 4].map((i) => Math.abs(f[i]! - last[i]!))))) : null;
    const settle = last ? (m.filter((f) => [1, 2, 3, 4].some((i) => Math.abs(f[i]! - last[i]!) > .5)).at(-1)?.[0] ?? m[0]![0]!) - m[0]![0]! : null;
    v({ id: c.id, size, reduced: await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), frames: m.length, moved: moved && L.r1(moved), settleMs: settle, firstOverOpener: m[0] ? !(m[0]![1]! >= o.r || m[0]![3]! <= o.l || m[0]![2]! >= o.b || m[0]![4]! <= o.t) : null, animations: Math.max(0, ...m.map((f) => f[5]!)) });
  });
});

if (PART === "K") test.describe("K", () => {
  for (const c of CASES) for (const size of SIZES) test(`K ${c.id} ${size}`, async ({ page }) => {
    test.setTimeout(90_000);
    await c.ready(page, size);
    const out: Record<string, unknown> = {};
    const focus = () => page.evaluate(() => { const e = document.activeElement as HTMLElement | null; return e ? (e.getAttribute("data-testid") ?? `${e.tagName.toLowerCase()}:${(e.textContent ?? "").trim().slice(0, 24)}`) : null; });
    for (const how of ["Enter twice", "Space twice", "Enter held"] as const) {
      if (await c.acted(page)) break;
      await shut(page, c); await toOpener(page, c);
      await page.locator(c.opener).first().evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
      if (how === "Enter held") { for (let i = 0; i < 9; i++) { await page.keyboard.down("Enter"); await page.waitForTimeout(33); } await page.keyboard.up("Enter"); }
      else { const k = how.split(" ")[0]!; await page.keyboard.press(k); await page.waitForTimeout(250); out[`${how}: focus when asked`] = await focus(); await page.keyboard.press(k); }
      await page.waitForTimeout(300);
      out[how] = (await c.acted(page)) ? "ACTED" : (await page.locator(c.acting).count()) ? "still asking" : "closed"; out[`${how}: focus after`] = await focus();
    }
    if (!(await c.acted(page))) {
      await shut(page, c); await toOpener(page, c); await page.locator(c.opener).first().evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }));
      await page.keyboard.press("Enter"); await page.waitForTimeout(250); await page.keyboard.press("Escape"); await page.waitForTimeout(250);
      out["Escape"] = (await page.locator(c.acting).count()) ? "still asking" : "closed"; out["Escape: focus after"] = await focus();
    }
    v({ id: c.id, size, out });
  });
});

if (PART === "A") test.describe("A", () => {
  test.use({ hasTouch: true });
  for (const c of CASES) for (const size of SIZES) for (const at of [.5, .1, .9]) test(`A ${c.id} ${size} ${at}`, async ({ page }) => {
    test.setTimeout(60_000);
    await c.ready(page, size); await toOpener(page, c); await record(page, c.acting);
    await page.locator(c.opener).first().evaluate((e) => (e as HTMLElement).click());
    await expect(page.locator(c.acting)).toHaveCount(1); await page.waitForTimeout(250);
    const a = (await box(page, c.acting))!; const x = a.l + (a.r - a.l) * at, y = (a.t + a.b) / 2;
    await arm(page, false);
    await page.touchscreen.tap(x, y); await page.waitForTimeout(400);
    const one = await store(page), url = page.url();
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(x, y); await page.waitForTimeout(400); }
    v({ id: c.id, size, at, acted: await c.acted(page), clicks: await log(page), storedAfterFirstChanged: one !== (await store(page)), moved: url !== page.url() });
  });
});

if (PART === "X") test.describe("X", () => {
  for (const tap of [false, true]) test.describe(tap ? "tap" : "mouse", () => {
    test.use({ hasTouch: tap });
    for (const size of SIZES) {
      const twice = async (page: Page, sel: string, n: number) => { const b = (await box(page, sel))!; const x = (b.l + b.r) / 2, y = (b.t + b.b) / 2; for (let i = 0; i < n; i++) { if (tap) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(350); } };
      test(`X example ${size} ${tap}`, async ({ page }) => {
        await L.vp(page, size); await L.converted(page, `x ${size}`); await L.showInspector(page); await page.getByTestId("tab-examples").click();
        for (let i = 0; i < 3; i++) await page.getByTestId("add-example").click();
        const rows = page.locator('[data-testid^="remove-"]'); const n = await rows.count();
        await rows.nth(0).scrollIntoViewIfNeeded(); const id = await rows.nth(0).getAttribute("data-testid");
        await record(page, "none"); await twice(page, q(id!), 2);
        const undo = await page.evaluate(() => [...document.querySelectorAll("button")].filter((e) => e.offsetParent && /undo/i.test(e.textContent + (e.getAttribute("aria-label") ?? ""))).map((e) => `${e.textContent}|${(e as HTMLButtonElement).disabled}`));
        v({ id: "example Remove", size, how: tap ? "tap" : "mouse", before: n, after: await rows.count(), clicks: await log(page), undo });
      });
      test(`X outline ${size} ${tap}`, async ({ page }) => {
        await L.vp(page, size); await L.start(page); await L.newProject(page, "Outline");
        if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
        await page.getByTestId("bw-new").click(); await page.getByTestId("build-kind-flow").click(); await page.getByTestId("journey-teammate-onboarding").click();
        await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
        const rows = page.locator('[data-testid^="flow-plan-remove-"]'); const n = await rows.count(); await rows.nth(0).scrollIntoViewIfNeeded(); await record(page, "none"); await twice(page, q("flow-plan-remove-0"), 2);
        v({ id: "outline step Remove", size, how: tap ? "tap" : "mouse", before: n, after: await rows.count(), clicks: await log(page) });
      });
    }
  });
});
