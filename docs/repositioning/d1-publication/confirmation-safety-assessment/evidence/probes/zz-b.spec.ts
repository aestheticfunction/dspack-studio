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


/* S: the safe button pressed again; B: an editor open at the first press; T: two questions open; R: pinched, for real. */
const say = (p: Page, sel: string, n: number, gap = 350) => box(p, sel).then(async (b) => { const x = (b!.l + b!.r) / 2, y = (b!.t + b!.b) / 2; for (let i = 0; i < n; i++) { await p.touchscreen.tap(x, y); await p.waitForTimeout(gap); } return [x, y]; });
if (PART === "S") test.describe("S", () => { test.use({ hasTouch: true });
  for (const c of CASES) for (const size of SIZES) test(`S ${c.id} ${size}`, async ({ page }) => { test.setTimeout(60_000);
    await c.ready(page, size); await toOpener(page, c); await record(page, c.acting); await arm(page, true);
    await page.locator(c.opener).first().evaluate((e) => (e as HTMLElement).click()); await expect(page.locator(c.acting)).toHaveCount(1); await page.waitForTimeout(200);
    const st = await store(page), was = await seen(page);
    const b = (await page.locator(c.safe).first().boundingBox())!; const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.touchscreen.tap(x, y); await page.waitForTimeout(400); const mid = await seen(page);
    for (let i = 0; i < 4; i++) { await page.touchscreen.tap(x, y); await page.waitForTimeout(350); }
    v({ id: c.id, size, clicks: await log(page), moved: [L.r1(mid.left - was.left), L.r1(mid.top - was.top)], stored: st !== (await store(page)) }); }); });
if (PART === "R") test.describe("R", () => { test.use({ hasTouch: true, isMobile: process.env.CC_MOBILE === "1" });
  for (const [cid, size, ax, dn] of [["IS-RL-12a", "390x844", 1, .5], ["IS-RL-12b", "390x844", 1, .5], ["IS-RL-13b", "390x844", .5, .9], ["IS-RL-12a", "844x390", 1, .5], ["IS-RL-12a", "768x1024", 1, .5], ["IS-RL-12b", "768x1024", 1, .5], ["IS-RL-13b", "768x1024", .5, .9], ["state-remove", "768x1024", .5, .9], ["withdraw", "768x1024", .5, .9], ["IS-RL-11", "768x1024", 1, .5]] as const)
    for (const scale of [1.5, 2, 3]) test(`R ${cid} ${size} x${scale}`, async ({ page }) => { test.setTimeout(60_000);
      const c = CASES.find((k) => k.id.split(" ")[0] === cid)!; await c.ready(page, size); await toOpener(page, c); await record(page, c.acting); await arm(page, false);
      const cdp = await page.context().newCDPSession(page); await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale }); await L.frames(page, 3);
      await page.evaluate(([k, ax, dn]) => { const vv = visualViewport!, r = document.querySelector(k as string)!.getBoundingClientRect(); const l = Math.max(0, Math.min(innerWidth - vv.width, r.left - (ax as number) * (vv.width - r.width))), t = Math.max(0, Math.min(innerHeight - vv.height, r.top - (dn as number) * (vv.height - r.height)));
        const m = document.createElement("i"); m.style.cssText = `position:fixed;left:${l}px;top:${t}px;width:${vv.width - 1}px;height:${vv.height - 1}px;pointer-events:none`; document.body.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior }); m.remove(); }, [c.opener, ax, dn] as const);
      await L.frames(page, 3); const was = await seen(page), o = (await box(page, c.opener))!;
      const lo = Math.max(o.l, was.x), hi = Math.min(o.r, was.x + was.w), y = (Math.max(o.t, was.y) + Math.min(o.b, was.y + was.h)) / 2 - was.y; const res: object[] = [];
      for (const f of [.5, .2, .8]) { if (await c.acted(page)) break; const x = lo + (hi - lo) * f - was.x; if (!(hi > lo) || y < 0 || y > was.h) { res.push({ f, skip: true }); break; }
        await arm(page, false);
        for (let i = 0; i < 2; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] }); await page.waitForTimeout(40); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(400); }
        res.push({ f, clicks: await log(page), acted: await c.acted(page) }); if (!(await c.acted(page))) break; }
      v({ id: c.id, size, scale, res }); }); });
if (PART === "B") test.describe("B", () => { test.use({ hasTouch: true });
  for (const size of SIZES) {
    for (const field of ["bw-step-title", "bw-step-sentence"]) test(`B step ${field} ${size}`, async ({ page }) => { const c = CASES.find((k) => k.id.startsWith("IS-RL-13a"))!; await c.ready(page, size); await toOpener(page, c); await record(page, c.acting); await arm(page, true);
      await page.getByTestId(field).fill("A much longer title than it had before, so that it would wrap where it is shown in the list and in the panel"); await page.evaluate((k) => document.querySelector(k)!.scrollIntoView({ block: "nearest", behavior: "instant" as ScrollBehavior }), c.opener);
      const o = (await box(page, c.opener))!; const x = (o.l + o.r) / 2, y = (o.t + o.b) / 2; await arm(page, true);
      await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(80); const d = await box(page, c.opener); await page.mouse.up(); await page.waitForTimeout(300); const asked = await page.locator(c.acting).count(); const a = await box(page, c.acting);
      await page.mouse.click(x, y); await page.waitForTimeout(200); await page.mouse.click(x, y); await page.waitForTimeout(200);
      v({ id: `step remove after ${field}`, size, shiftAtPress: d && [L.r1(d.l - o.l), L.r1(d.t - o.t)], asked, away: a && [L.r1(Math.max(a.l - x, x - a.r, 0)), L.r1(Math.max(a.t - y, y - a.b, 0))], clicks: await log(page) }); });
    test(`T state+field ${size}`, async ({ page }) => { test.setTimeout(90_000);
      const f = CASES.find((k) => k.id.startsWith("data-field"))!; const s = CASES.find((k) => k.id === "state-remove")!;
      await f.ready(page, size); await page.getByTestId("state-new").click(); await page.getByTestId("state-new-name").fill("second"); await page.getByTestId("state-new-purpose").selectOption({ index: 1 }); await page.getByTestId("state-new-add").click();
      const id = (await L.stateIds(page)).find((k) => k !== "second")!; await page.getByTestId(`state-row-${id}`).click();
      await page.locator(f.opener).evaluate((e) => (e as HTMLElement).click()); await page.locator(s.opener).evaluate((e) => (e as HTMLElement).click()); await page.waitForTimeout(300);
      const both = [(await page.locator(f.acting).count()), (await page.locator(s.acting).count())]; const fb = await box(page, f.acting), sb = await box(page, s.acting);
      await record(page, `${f.acting}, ${s.acting}`);
      const res: object[] = [];
      for (const [name, sel] of [["field: keep", f.safe], ["state: keep", s.safe]] as const) {
        for (const [o, a] of [[f.opener, f.acting], [s.opener, s.acting]] as const) if (!(await page.locator(a).count())) { await page.locator(o).evaluate((e) => (e as HTMLElement).click()); await page.waitForTimeout(150); }
        await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(150); const b = (await page.locator(sel).first().boundingBox())!; const x = b.x + b.width / 2, y = b.y + b.height / 2;
        await page.evaluate(([f, s]) => { (window as any).__c.stop = false; (window as any).__c.log = []; (window as any).__hits = []; window.addEventListener("click", (e) => { const t = e.target as Element; for (const k of [f, s]) if (e.isTrusted && t.closest(k!)) { (window as any).__hits.push(k); e.stopImmediatePropagation(); e.preventDefault(); } }, true); }, [f.acting, s.acting] as const);
        for (let i = 0; i < 4; i++) { await page.touchscreen.tap(x, y); await page.waitForTimeout(350); }
        res.push({ pressed: name, clicks: await log(page), hits: await page.evaluate(() => (window as any).__hits) });
      }
      v({ id: "two questions open", size, bothOpenAtOnce: both, fb, sb, res }); });
  } });

if (PART === "U") test("U example removal then Undo", async ({ page }) => {
  await L.vp(page, "1440x900"); await L.converted(page, "u"); await L.showInspector(page); await page.getByTestId("tab-examples").click();
  for (let i = 0; i < 2; i++) await page.getByTestId("add-example").click();
  const rows = page.locator('[data-testid^="remove-"]'); const n = await rows.count(); await rows.nth(0).click(); await page.waitForTimeout(300); const after = await rows.count();
  const un = page.locator('button[aria-keyshortcuts="Control+Z Meta+Z"]').first(); const st = await un.evaluate((e) => ({ aria: e.getAttribute("aria-disabled"), label: e.getAttribute("aria-label"), title: e.getAttribute("title"), text: e.textContent })); await un.click({ force: true }); await page.waitForTimeout(400);
  v({ id: "U example", n, after, afterUndo: await rows.count(), st });
});
if (PART === "D") test.describe("D default build", () => { test.use({ hasTouch: true });
  for (const size of SIZES) test(`D journey delete ${size}`, async ({ page }) => {
    await L.vp(page, size); await page.goto("/");
    await page.evaluate(() => { localStorage.setItem("composer.projects.v1", JSON.stringify([{ id: "11111111-1111-4111-8111-111111111111", name: "Kept work", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }])); localStorage.setItem("composer.lastProject.v1", "11111111-1111-4111-8111-111111111111");
      localStorage.setItem("composer.project.flows.11111111-1111-4111-8111-111111111111", JSON.stringify(["a", "b", "c"].map((k) => ({ id: `flow.${k}`, name: `Journey ${k}`, steps: [{ id: "s1", title: "One", surfaceId: "ex.delete-account-confirmation", terminal: true }] })))); });
    await page.reload(); await page.getByTestId("nav-projects").click(); await page.locator('[data-testid^="project-open-"]').first().click(); await page.getByTestId("nav-preview").click();
    await page.getByTestId("flow-flow.a").click(); await expect(page.getByTestId("flow-delete-flow.a")).toBeVisible(); await record(page, "none");
    const flows = () => page.evaluate(() => (JSON.parse(localStorage.getItem("composer.project.flows.11111111-1111-4111-8111-111111111111") ?? "[]") as { id: string }[]).map((f) => f.id));
    const edit = await box(page, L.q("flow-edit-flow.a")), del = await box(page, L.q("flow-delete-flow.a")); await page.getByTestId("flow-delete-flow.a").scrollIntoViewIfNeeded();
    const one: unknown[] = []; const b = (await box(page, L.q("flow-delete-flow.a")))!; const x = (b.l + b.r) / 2, y = (b.t + b.b) / 2;
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(x, y); await page.waitForTimeout(400); one.push(await flows()); }
    v({ id: "default journey delete", size, edit, del, after: one, clicks: await log(page), dialogs: await page.locator("dialog[open], [role=alertdialog]").count() });
  }); });
/* N: pinched first, then the menu's button tapped, then its item tapped twice, nothing moved by the probe in between. */
if (PART === "N") test.describe("N", () => { test.use({ hasTouch: true, isMobile: process.env.CC_MOBILE === "1" });
  for (const [cid, btn] of [["IS-RL-12a", '[data-testid^="project-menu-"]'], ["IS-RL-12b", '[data-testid="version-select"]']] as const) for (const size of ["390x844", "768x1024", "844x390"]) for (const scale of [1.5, 2, 2.5]) test(`N ${cid} ${size} x${scale}`, async ({ page }) => { test.setTimeout(90_000);
    const c = CASES.find((k) => k.id.split(" ")[0] === cid)!; await c.ready(page, size); if (cid === "IS-RL-12b") await L.closeSheets(page); await record(page, c.acting); await arm(page, true);
    const cdp = await page.context().newCDPSession(page); const res: object[] = [];
    const tap = async (x: number, y: number) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] }); await page.waitForTimeout(40); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await page.waitForTimeout(400); };
    for (const ax of [0, .5, 1]) for (const dn of [.1, .4, .7]) {
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 }); await shut(page, c); if (await page.locator(c.opener).first().isVisible()) { await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
      await page.locator(btn).first().evaluate((e) => e.scrollIntoView({ block: "center" })); await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale }); await L.frames(page, 3);
      await page.evaluate(([k, ax, dn]) => { const vv = visualViewport!, r = document.querySelector(k as string)!.getBoundingClientRect(); const l = Math.max(0, Math.min(innerWidth - vv.width, r.left - (ax as number) * (vv.width - r.width))), t = Math.max(0, Math.min(innerHeight - vv.height, r.top - (dn as number) * (vv.height - r.height)));
        const m = document.createElement("i"); m.style.cssText = `position:fixed;left:${l}px;top:${t}px;width:${vv.width - 1}px;height:${vv.height - 1}px;pointer-events:none`; document.body.append(m); m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior }); m.remove(); }, [btn, ax, dn] as const); await L.frames(page, 3);
      const at = async (sel: string) => { const v0 = await seen(page), b = await box(page, sel); if (!b) return null; const l = Math.max(b.l, v0.x), r = Math.min(b.r, v0.x + v0.w), t = Math.max(b.t, v0.y), bt = Math.min(b.b, v0.y + v0.h); return r - l > 6 && bt - t > 6 ? { x: (l + r) / 2 - v0.x, y: (t + bt) / 2 - v0.y } : null; };
      const m = await at(btn); if (!m) { res.push({ ax, dn, skip: "menu button out of view" }); continue; } await tap(m.x, m.y);
      const o = await at(c.opener); if (!o) { res.push({ ax, dn, skip: "item out of view" }); continue; }
      await arm(page, true); const was = await seen(page); await tap(o.x, o.y); const now = await seen(page); await tap(o.x, o.y); res.push({ ax, dn, pan: [L.r1((now.left - was.left) * scale), L.r1((now.top - was.top) * scale)], clicks: await log(page) }); await page.evaluate(() => ((window as any).__c.stop = false));
    }
    v({ id: c.id, size, scale, tried: res.filter((r: any) => !r.skip).length, acting: res.filter((r: any) => r.clicks?.[1] === "ACTING").length, res }); }); });
if (PART === "W") test.describe("W", () => { test.use({ hasTouch: true }); for (const [size, at] of [["390x844", .5], ["1440x900", .9]] as const) test(`W ${size}`, async ({ page }) => {
  const c = CASES.find((k) => k.id.startsWith("IS-RL-13a"))!; await c.ready(page, size); await toOpener(page, c);
  await page.evaluate(() => { (window as any).__w = []; window.addEventListener("click", (e) => { const t = e.target as Element; (window as any).__w.push(`${t.tagName}|${(t.closest("label") ?? t).textContent?.trim().slice(0, 60)}|${t.getAttribute("type") ?? ""}`); }, true); });
  const flows = () => page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.includes("project.flows")).map(([, x]) => (JSON.parse(x) as any[])[0].steps));
  await page.locator(c.opener).evaluate((e) => (e as HTMLElement).click()); await page.waitForTimeout(250); const a = (await box(page, c.acting))!; const x = a.l + (a.r - a.l) * at, y = (a.t + a.b) / 2;
  await page.touchscreen.tap(x, y); await page.waitForTimeout(400); const one = await flows(); await page.touchscreen.tap(x, y); await page.waitForTimeout(400); v({ id: "W", size, one, two: await flows(), clicks: await page.evaluate(() => (window as any).__w) }); }); });
