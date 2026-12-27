/**
 * Independent acceptance review of CSA-2: the reviewer's own probes of the connected dialogs (IS-RL-14) in the local-only build, against the repository's
 * synthetic local authority. They fill the gaps the candidate's record lists as not measured: a pinched page, other letter widths, a slowed processor.
 * The way to the control (`connected`, the reset, the reading of what the authority holds) is the candidate's spec's, copied; the presses, the measures and
 * the judgement are this file's. One JSON line per case to RV_OUT. Publication records only, in a synthetic authority reset before each case: no execution.
 */
import type { APIRequestContext, CDPSession, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { aimed } from "./confirm-dialogs";
import { chooseVersion, openSample } from "./workspace";

const PRODUCT = "http://127.0.0.1:4517";
const HARNESS = "http://127.0.0.1:4518";
const OUT = process.env.RV_OUT ?? "/tmp/rv-connected.jsonl";
const note = (o: Record<string, unknown>) => appendFileSync(OUT, JSON.stringify({ build: "candidate", project: "rv-local", motion: "no-preference", fonts: process.env.RV_FONTS ?? "machine", cpu: 1, ...o }) + "\n");
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: "no-preference" } });

const held = async (request: APIRequestContext) => {
  const get = async (path: string) => (await (await request.get(`${PRODUCT}/runner/v1/${path}`, { headers: { "X-Composer-Runner": "1" } })).json()).result;
  return JSON.stringify([await get("authority"), await get("publications")], (k, v) => (/^(readAt|now|asOf|expiresAt|requestId)$/.test(k) ? undefined : v));
};
async function connected(page: Page, size: string, composition: string, version: number) {
  const [width, height] = size.split("x").map(Number);
  await page.setViewportSize({ width: width!, height: height! });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  const status = page.getByTestId("version-status");
  const quiet = () => expect.poll(async () => /loading|Asking/.test(`${await status.getAttribute("data-standing")} ${await status.textContent()}`), { timeout: 60_000 }).toBe(false);
  await quiet();
  const item = page.getByTestId(`library-item-${composition}`);
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await quiet();
  await chooseVersion(page, version);
  await quiet();
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await status.click();
  await expect(page.getByTestId("connected-panel")).toBeVisible();
  await frames(page, 4);
}
/** Every request that asks the authority to change something, with its body. */
const writes = (page: Page) => {
  const sent: Array<{ what: string; body: string | null }> = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/runner/v1/") && r.method() !== "GET" && !/\/(observations|validations)$/.test(pathname)) sent.push({ what: `${r.method()} ${pathname}`, body: r.postData() });
  });
  return sent;
};
const id = (t: string) => `[data-testid="${t}"]`;
const KINDS: Record<string, { opener: string; first?: (p: Page) => Promise<void>; path: RegExp }> = {
  approve: { opener: id("authority-approve-1.0"), path: /\/definitions\/hotel-results\/4\/approvals$/ },
  publish: { opener: id("authority-publish"), path: /\/publications$/, first: async (p) => void (await p.getByTestId("publish-group").selectOption("concierge-staging")) },
  stop: { opener: id("stop-concierge-test-0.9.1"), path: /\/publications\/[^/]+$/ },
  withdraw: { opener: id("authority-withdraw"), path: /\/definitions\/hotel-results\/4\/withdrawals$/, first: async (p) => void (await p.getByTestId("withdraw-reason").selectOption("incorrect")) },
};
const [DIALOG, ACT, SAFE] = [id("connected-dialog"), id("connected-confirm"), id("connected-cancel")];

const frames = (page: Page, n = 3) => page.evaluate((k) => new Promise<void>((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
const box = (page: Page, q: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
const view = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { ox: v.offsetLeft, oy: v.offsetTop, w: v.width, h: v.height, px: v.pageLeft, py: v.pageTop }; });
const within = (b: { left: number; right: number; top: number; bottom: number }, v: { ox: number; oy: number; w: number; h: number }) => b.left >= v.ox - 0.5 && b.right <= v.ox + v.w + 0.5 && b.top >= v.oy - 0.5 && b.bottom <= v.oy + v.h + 0.5;
async function instrument(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.rv = { clicks: [] as string[], min: null as any, stop: () => {} };
    document.addEventListener("click", (e) => { const c = (e.target as Element).closest("button, a, input, select, textarea, summary, label, [role=menuitem], [role=tab]"); w.rv.clicks.push(!c ? "-" : (c.getAttribute("data-testid") ?? (c.textContent ?? "").trim().slice(0, 30))); }, true);
    w.rv.watch = (acting: string, p: { left: number; right: number; top: number; bottom: number }) => {
      w.rv.stop();
      w.rv.min = null;
      let on = true;
      const at = () => {
        const e = document.querySelector(acting);
        if (!on || !e) return;
        const r = e.getBoundingClientRect();
        const sep = Math.max(Math.max(p.left - r.right, r.left - p.right), Math.max(p.top - r.bottom, r.top - p.bottom));
        if (w.rv.min === null || sep < w.rv.min) w.rv.min = sep;
      };
      const mo = new MutationObserver(at);
      mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
      const frame = () => on && (at(), requestAnimationFrame(frame));
      requestAnimationFrame(frame);
      w.rv.stop = () => { on = false; mo.disconnect(); };
    };
  });
}
const clicks = (page: Page) => page.evaluate(() => (window as any).rv.clicks.splice(0) as string[]);
const least = (page: Page) => page.evaluate(() => { const w = window as any; w.rv.stop(); return w.rv.min as number | null; });
async function tap(page: Page, cdp: CDPSession, x: number, y: number, n: number, gap: number, radius = 16) {
  const down = () => cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 7 }] });
  const up = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  if (!gap) return void (await Promise.all(Array.from({ length: n }, () => [down(), up()]).flat()));
  for (let i = 0; i < n; i++) { if (i) await page.waitForTimeout(gap); await down(); await up(); }
}
async function bring(page: Page, q: string, down: number) {
  await page.evaluate(([s, f]) => {
    const e = document.querySelector(s as string)!;
    let p = e.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    const root = !p || p === document.body || p === document.documentElement;
    const b = root ? { top: 0, bottom: innerHeight } : p!.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    const by = r.top - (Math.max(0, b.top) + (f as number) * (Math.min(innerHeight, b.bottom) - Math.max(0, b.top) - r.height));
    if (root) scrollBy({ top: by, behavior: "instant" as ScrollBehavior }); else p!.scrollTop += by;
  }, [q, down] as const);
  await frames(page, 2);
}
const cancel = async (page: Page) => { if (await page.locator(DIALOG).count()) await page.keyboard.press("Escape"); await expect(page.locator(DIALOG)).toHaveCount(0); await frames(page, 3); };

test.beforeEach(async ({ request }) => {
  const r = await request.post(`${HARNESS}/harness/v1/reset`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: {} });
  expect(r.status()).toBe(200);
});
test.use({ hasTouch: true });

/** One case: the control pressed again and again at several places, in the stated condition; then, once, the acting button pressed six times. */
const CASES: Array<{ p: string; label: string; size: string; pinch: number; spacing?: string; cpu?: number }> = [
  { p: "C1", label: "pinched to 2", size: "390x844", pinch: 2 },
  { p: "C1", label: "pinched to 3", size: "390x844", pinch: 3 },
  { p: "C2", label: "letters 1.2 px further apart", size: "390x844", pinch: 1, spacing: "1.2px" },
  { p: "C3", label: "processor slowed four times", size: "390x844", pinch: 1, cpu: 4 },
];
const ONLY = process.env.RV_ONLY;
for (const c of CASES.filter((x) => !ONLY || ONLY.includes(x.p)))
  for (const [kind, k] of Object.entries(KINDS))
    test(`${c.p} ${kind} ${c.size} ${c.label}`, async ({ page, request }) => {
      test.setTimeout(300_000);
      const sent = writes(page);
      await connected(page, c.size, "hotel-results", 4);
      const before = await held(request);
      const cdp = await page.context().newCDPSession(page);
      if (c.spacing) await page.addStyleTag({ content: `* { letter-spacing: ${c.spacing} !important; }` });
      if (c.cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: c.cpu });
      await instrument(page);
      if (c.pinch > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: c.pinch });
      await frames(page, 3);
      const rows: unknown[] = [];
      let i = 0;
      const places: Array<[number, number, number, number]> = c.pinch > 1 ? [[0.2, 0.2, 0, 0], [0.5, 0.5, 0, 0], [0.8, 0.8, 0, 0], [0.2, 0.8, 0, 0]] : [[0, 0.15, 0, 0], [0, 0.5, 0, 0], [0, 0.85, 0, 0], [0, 0.5, -1, 0], [0, 0.5, 1, 0], [0, 0.5, 0, 1]];
      for (const [across, down, ex, ey] of places) {
        if (c.pinch > 1) await aimed(page, k.opener, across, down);
        else await bring(page, k.opener, down);
        const p = await box(page, k.opener);
        const v0 = await view(page);
        if (!p) { rows.push({ across, down, skipped: "no opener" }); continue; }
        // The middle; or 1 px inside its left or right edge; or 1 px inside its foot.
        const [x, y] = [(ex < 0 ? p.left + 1 : ex > 0 ? p.right - 1 : (p.left + p.right) / 2) - v0.ox, (ey > 0 ? p.bottom - 1 : (p.top + p.bottom) / 2) - v0.oy];
        if (x < 3 || y < 3 || x > v0.w - 3 || y > v0.h - 3 || !(await page.evaluate(([s, a, b]) => !!document.elementFromPoint(a as number, b as number)?.closest(s as string), [k.opener, x + v0.ox, y + v0.oy] as const))) { rows.push({ across, down, skipped: "not in what is seen, or covered" }); continue; }
        const [n, gap] = [[2, 3, 6][i % 3]!, [0, 20, 40, 90, 150, 350][i % 6]!];
        i++;
        await clicks(page);
        await page.evaluate(([a, b]) => (window as any).rv.watch(a, b), [ACT, p] as const);
        await tap(page, cdp, x, y, n, gap, 16 / c.pinch);
        await frames(page, 4);
        await page.waitForTimeout(c.cpu ? 400 : 100);
        const got = await clicks(page);
        const sep = await least(page);
        const asked = (await page.locator(DIALOG).count()) > 0;
        const v1 = await view(page);
        const row: Record<string, unknown> = { across, down, edge: [ex, ey], n, gap, asked, clicks: got, sep: sep === null ? null : Math.round(sep * 100) / 100, writes: sent.length, moved: Math.round((Math.abs(v1.ox - v0.ox) + Math.abs(v1.oy - v0.oy) + Math.abs(v1.px - v0.px) + Math.abs(v1.py - v0.py)) * 10) / 10 };
        if (asked) {
          const [a, s] = [(await box(page, ACT))!, (await box(page, SAFE))!];
          row.actingSeen = within(a, v1);
          row.safeSeen = within(s, v1);
          row.where = await page.evaluate((q) => { const e = document.querySelector(`${q} .cf__where`) as HTMLElement | null; return e && !e.hidden ? e.textContent : null; }, DIALOG);
          row.actDisabled = await page.locator(ACT).isDisabled();
        }
        rows.push(row);
        if (sent.length) break;
        await cancel(page);
      }
      const unchanged = (await held(request)) === before;
      // Then aimed at: the acting button pressed six times asks the authority once.
      let once: Record<string, unknown> = {};
      if (!sent.length) {
        if (c.pinch > 1) await aimed(page, k.opener, 0.5, 0.5); else await bring(page, k.opener, 0.5);
        const p = (await box(page, k.opener))!;
        const v = await view(page);
        await tap(page, cdp, (p.left + p.right) / 2 - v.ox, (p.top + p.bottom) / 2 - v.oy, 1, 0, 16 / c.pinch);
        await expect(page.locator(DIALOG)).toHaveCount(1);
        await frames(page, 3);
        if (kind === "withdraw") {
          // No reason, no withdrawal: six taps on the acting button while it is not ready.
          const a0 = (await box(page, ACT))!;
          const v0 = await view(page);
          const disabled = await page.locator(ACT).isDisabled();
          if (within(a0, v0)) await tap(page, cdp, (a0.left + a0.right) / 2 - v0.ox, (a0.top + a0.bottom) / 2 - v0.oy, 6, 40, 16 / c.pinch);
          await page.locator(ACT).evaluate((e) => (e as HTMLElement).click());
          await page.waitForTimeout(300);
          once.withoutReason = { disabled, writes: sent.length, stillOpen: (await page.locator(DIALOG).count()) > 0 };
        }
        await k.first?.(page);
        await frames(page, 3);
        once.enabled = await page.locator(ACT).isEnabled();
        await page.locator(ACT).scrollIntoViewIfNeeded();
        const a = (await box(page, ACT))!;
        const v2 = await view(page);
        await clicks(page);
        await tap(page, cdp, (a.left + a.right) / 2 - v2.ox, (a.top + a.bottom) / 2 - v2.oy, 6, i % 2 ? 0 : 60, 16 / c.pinch);
        await expect(page.locator(DIALOG)).toHaveCount(0, { timeout: 60_000 });
        await page.waitForTimeout(c.cpu ? 1500 : 600);
        for (let j = 0; j < 4; j++) await tap(page, cdp, (a.left + a.right) / 2 - v2.ox, (a.top + a.bottom) / 2 - v2.oy, 1, 0, 16 / c.pinch);
        await page.waitForTimeout(500);
        once = { ...once, clicks: await clicks(page), writes: sent.map((s) => s.what), pathOk: sent.length === 1 && k.path.test(sent[0]!.what.split(" ")[1]!), body: sent[0]?.body?.slice(0, 200) ?? null, said: ((await page.getByTestId("authoring-notice").textContent().catch(() => null)) ?? "").slice(0, 90), heldChanged: (await held(request)) !== before, dialogAgain: (await page.locator("dialog[open]").count()) > 0 };
      }
      note({ p: c.p, kind, size: c.size, label: c.label, rows, writesWhileAsking: rows.length ? (rows.at(-1) as any).writes ?? 0 : 0, authorityUnchangedWhileAsking: unchanged, once });
    });
