/**
 * Inspector Interaction Safety, targeted revisions review only (not part of any suite): one tap, repeated, at and around the
 * edge of the pressed control.
 *
 * The first review's finger-width probe (zz-accept-finger.spec.ts) tapped inside the control only, and made the first tap
 * with a 1 px contact. The candidate then showed that the first tap is moved too: a tap that lands outside the control,
 * on nothing pressable, is given to the control, and the same tap again is that much nearer the acting button. This probe
 * taps from both sides of the edge. The routes, their set-up and the recorder are that probe's, unchanged.
 *
 *   E  for each control, at the place where the acting button comes to rest nearest it: one tap, then the same tap again
 *      500 ms later, with the same contact (ACCEPT_RADII, default 1 and 16 px: the reach probe shows a wider contact
 *      reaches no further), at points on the line from the control towards the acting button: 6, 3 and 1 px inside the
 *      control's edge, and 1 to 15 px outside it; and, 3 px
 *      inside and 3 and 9 px outside, at both ends of that edge. A listener at the window records where each click
 *      lands. A first click that lands on anything but the control is stopped (so that a neighbouring control does
 *      nothing) and the trial counted as "not opened". A second click that lands on the acting button is counted and
 *      stopped. Last, for real and with nothing stopped: the point and contact nearest the edge at which a second click
 *      landed, if any; else Playwright's own tap twice 3 px outside the edge, and a 16 px contact twice 9 px outside it.
 *
 * ACCEPT_TOWARD names the edge to tap at (see below), for a build whose acting button stands in the control's own place.
 * ACCEPT_ROUTES and ACCEPT_SIZES narrow the cases. Whether a real phone's browser does the same is not shown here (A8).
 * Every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { openSample, openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });

const PARTS = (process.env.ACCEPT_PART ?? "").split(",").filter(Boolean);
const on = (p: string) => PARTS.includes(p);
const ROUTES = (process.env.ACCEPT_ROUTES ?? "").split(",").filter(Boolean);
const sizesOr = (d: string[]) => (process.env.ACCEPT_SIZES ? process.env.ACCEPT_SIZES.split(",").filter(Boolean) : d);
const STEP = Number(process.env.ACCEPT_STEP ?? 12);
const note = (o: Record<string, unknown>) => {
  if (process.env.ACCEPT_OBS) appendFileSync(process.env.ACCEPT_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
const r1 = (n: number) => Math.round(n * 10) / 10;
const sizeOf = (s: string) => {
  const [width, height] = s.split("x").map(Number);
  return { width: width!, height: height! };
};
const frames = async (page: Page, n = 3) => {
  await page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
};

/* ------------------------------------------------------------------ reaching each confirmation */

async function converted(page: Page, name: string) {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx")] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(page.getByTestId("data-fields")).toBeVisible();
}
const stateIds = (page: Page) => page.locator('[data-testid^="state-row-"]').evaluateAll((rows) => rows.map((r) => r.getAttribute("data-testid")!.slice("state-row-".length)));
async function withStates(page: Page, size: string, dependents: boolean) {
  await page.setViewportSize(sizeOf(size));
  await converted(page, `accept ${size}`);
  await page.getByTestId("state-new").click();
  await page.getByTestId("state-new-name").fill("second");
  await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
  await page.getByTestId("state-new-add").click();
  await expect(page.getByTestId("state-row-second")).toBeVisible();
  const id = dependents ? (await stateIds(page)).find((s) => s !== "second")! : "second";
  await page.getByTestId(`state-row-${id}`).click();
  await expect(page.getByTestId("state-detail")).toHaveAttribute("data-state", id);
}
async function sampleApproval(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  await showInspector(page);
  await page.getByTestId("tab-publish").click();
  await expect(page.getByTestId("withdraw")).toBeVisible();
}
const FINAL = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
async function projectApproval(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await start(page);
  const id = await newProject(page, `accept ${size}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await showInspector(page);
  await page.getByTestId("tab-checks").click();
  await page.getByTestId("approve-protocol").click();
  await page.getByTestId("approve-confirm-button").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
  await expect(page.getByTestId("withdraw")).toBeVisible();
}
async function withdrawnFirst(page: Page, go: (page: Page, size: string) => Promise<void>, size: string) {
  await go(page, size);
  await page.getByTestId("withdraw").click();
  await page.getByTestId("withdraw-confirm-button").click();
  await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
}
const narrow = async (page: Page) => (await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow";
/** The inspector's sheet closed, and the focus that closing gives back arrived (a zero timer in the application). */
async function closeSheet(page: Page) {
  if ((await narrow(page)) && (await page.getByTestId("inspector").isVisible())) {
    await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.getByTestId("inspector")).toBeHidden();
    await expect(page.getByTestId("toggle-inspector")).toBeFocused();
  }
}
async function conditionsOpen(page: Page, size: string) {
  await sampleApproval(page, size);
  await closeSheet(page);
  await page.getByTestId("seg-playground").click();
  await expect(page.getByTestId("pg-canvas")).toBeVisible();
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
  await page.getByTestId("pg-mode-inspect").click();
  const close = page.getByTestId("pg-inspector").getByRole("button", { name: "Close", exact: true });
  if (await close.isVisible()) await close.click();
  await page.getByTestId("pg-conditions-toggle").click();
  await expect(page.getByTestId("pg-withdraw")).toBeVisible();
}

/** The whole record the approval authority of this device keeps (IndexedDB), or null. */
const authority = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open("composer.experimental.workspace", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("authority");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("authority").objectStore("authority").get("authorization");
          get.onsuccess = () => {
            open.result.close();
            resolve(get.result ?? null);
          };
          get.onerror = () => reject(get.error);
        };
      }),
  );
/** The record with what differs from run to run (times, hashes of times) named, not valued. */
const shape = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(shape)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, /At$|^at$|time|Time/.test(k) && typeof x === "string" ? "<time>" : shape(x)]))
      : v;
const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");

type Box = { left: number; top: number; right: number; bottom: number };
type Route = {
  id: string;
  /** IS-RL-6's kind: the control stands elsewhere than its confirmation. */
  elsewhere?: boolean;
  sizes: string[];
  setup: (page: Page, size: string) => Promise<void>;
  opener: string;
  acting: string;
  confirm: string;
  /** Close the confirmation by its safe button. */
  safe: "first" | "last" | "other";
  /** Put the opener where it can be pressed, at position `at` of what scrolls it. Returns the furthest position. */
  put: (page: Page, at: number) => Promise<number>;
  /** Whether what the confirmation asks about has been done, or begun. */
  acted: (page: Page) => Promise<boolean>;
};
/** Scroll what scrolls the inspector's content: the panel or (a wide, short window) the page. Focus nowhere. */
const putPanel = (page: Page, at: number) =>
  page.getByTestId("inspector").evaluate((p, y) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const s = (p.scrollHeight - p.clientHeight > 20 ? p : document.scrollingElement!) as HTMLElement;
    s.scrollTop = y;
    return s.scrollHeight - s.clientHeight;
  }, at);
/** Scroll the nearest box that scrolls `sel`, or the page. */
const putNearest = (page: Page, sel: string, at: number) =>
  page.evaluate(([q, y]) => {
    (document.activeElement as HTMLElement | null)?.blur();
    let e = document.querySelector<HTMLElement>(q as string);
    while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement;
    const s = e ?? (document.scrollingElement as HTMLElement);
    s.scrollTop = y as number;
    return s.scrollHeight - s.clientHeight;
  }, [sel, at] as const);
const PHONES = ["280x653", "320x568", "344x882", "360x640", "375x548", "375x667", "390x664", "390x844", "412x915", "540x720"];
const SIDEWAYS = ["480x320", "568x320", "640x360", "667x375", "800x360", "844x390", "880x450", "932x430"];
const WIDE = ["899x700", "900x700", "1024x480", "1024x768", "1280x480", "1366x768", "1440x900"];
const ALL = [...PHONES, ...SIDEWAYS, ...WIDE];
const withdrawnNow = async (page: Page) => (await page.getByTestId("approval-withdrawn").count()) > 0 || (await standing(page)) === "withdrawn";
const restoredNow = async (page: Page) => (await standing(page)) !== "withdrawn" || (await page.locator('[data-testid="restore-confirm-button"]').filter({ hasText: "Checking…" }).count()) > 0;
const fromMenu = (which: "withdraw" | "restore") => async (page: Page, at: number) => {
  await closeSheet(page);
  const max = await page.evaluate((y) => {
    window.scrollTo(0, y);
    return document.documentElement.scrollHeight - window.innerHeight;
  }, at);
  await openVersionMenu(page);
  await page.getByTestId(`version-${which}`).scrollIntoViewIfNeeded();
  return max;
};
const EVERY: Route[] = [
  { id: "state-remove-dependents", sizes: ALL, setup: (p, s) => withStates(p, s, true), opener: '[data-testid="state-remove"]', acting: '[data-testid="state-remove-confirm"]', confirm: '[data-testid="state-remove-confirm"]', safe: "other", put: putPanel, acted: async (p) => (await stateIds(p)).length < 2 },
  { id: "state-remove-alone", sizes: ["320x568", "375x548", "640x360", "844x390", "1024x480", "1440x900"], setup: (p, s) => withStates(p, s, false), opener: '[data-testid="state-remove"]', acting: '[data-testid="state-remove-confirm"]', confirm: '[data-testid="state-remove-confirm"]', safe: "other", put: putPanel, acted: async (p) => (await stateIds(p)).length < 2 },
  { id: "withdraw-sample", sizes: ALL, setup: sampleApproval, opener: '[data-testid="withdraw"]', acting: '[data-testid="withdraw-confirm-button"]', confirm: '[data-testid="withdraw-confirm"]', safe: "last", put: putPanel, acted: withdrawnNow },
  { id: "withdraw-project", sizes: ["280x653", "320x568", "375x548", "640x360", "844x390", "899x700", "1024x480", "1440x900"], setup: projectApproval, opener: '[data-testid="withdraw"]', acting: '[data-testid="withdraw-confirm-button"]', confirm: '[data-testid="withdraw-confirm"]', safe: "last", put: putPanel, acted: withdrawnNow },
  { id: "restore-sample", sizes: ALL, setup: (p, s) => withdrawnFirst(p, sampleApproval, s), opener: '[data-testid="restore"]', acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', safe: "last", put: putPanel, acted: restoredNow },
  { id: "restore-project", sizes: ["280x653", "320x568", "375x548", "640x360", "844x390", "899x700", "1024x480", "1440x900"], setup: (p, s) => withdrawnFirst(p, projectApproval, s), opener: '[data-testid="restore"]', acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', safe: "last", put: putPanel, acted: restoredNow },
  { id: "playground-withdraw", sizes: ["280x653", "320x568", "390x844", "540x720", "568x320", "640x360", "844x390", "899x700", "1024x768", "1440x900"], setup: conditionsOpen, opener: '[data-testid="pg-withdraw"]', acting: '[data-testid="pg-withdraw-confirm-button"]', confirm: '[data-testid="pg-withdraw-confirm"]', safe: "first", put: (p, at) => putNearest(p, '[data-testid="pg-withdraw"]', at), acted: async (p) => (await p.getByTestId("pg-withdrawn").count()) > 0 },
  { id: "menu-withdraw-sample", elsewhere: true, sizes: ALL, setup: sampleApproval, opener: '[data-testid="version-withdraw"]', acting: '[data-testid="withdraw-confirm-button"]', confirm: '[data-testid="withdraw-confirm"]', safe: "last", put: fromMenu("withdraw"), acted: withdrawnNow },
  { id: "menu-withdraw-project", elsewhere: true, sizes: ["280x653", "320x568", "360x640", "390x664", "640x360", "844x390", "899x700", "1440x900"], setup: projectApproval, opener: '[data-testid="version-withdraw"]', acting: '[data-testid="withdraw-confirm-button"]', confirm: '[data-testid="withdraw-confirm"]', safe: "last", put: fromMenu("withdraw"), acted: withdrawnNow },
  { id: "menu-restore-sample", elsewhere: true, sizes: ALL, setup: (p, s) => withdrawnFirst(p, sampleApproval, s), opener: '[data-testid="version-restore"]', acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', safe: "last", put: fromMenu("restore"), acted: restoredNow },
  { id: "menu-restore-project", elsewhere: true, sizes: ["280x653", "320x568", "360x640", "390x664", "640x360", "844x390", "899x700", "1440x900"], setup: (p, s) => withdrawnFirst(p, projectApproval, s), opener: '[data-testid="version-restore"]', acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', safe: "last", put: fromMenu("restore"), acted: restoredNow },
  {
    id: "canvas-restore-sample",
    elsewhere: true,
    sizes: ALL,
    setup: (p, s) => withdrawnFirst(p, sampleApproval, s),
    opener: '[data-testid="refusal-restore"]',
    acting: '[data-testid="restore-confirm-button"]',
    confirm: '[data-testid="restore-confirm"]',
    safe: "last",
    put: async (p, at) => {
      await closeSheet(p);
      return putNearest(p, '[data-testid="refusal-restore"]', at);
    },
    acted: restoredNow,
  },
];
const ROUTE = EVERY.filter((r) => ROUTES.length === 0 || ROUTES.some((x) => r.id.startsWith(x)));

const boxOf = (page: Page, sel: string) =>
  page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, pressable: !!hit && (hit === e || e.contains(hit)), disabled: (e as HTMLButtonElement).disabled === true };
  }, sel);
async function cancel(page: Page, r: Route) {
  await page.evaluate(([q, safe, acting]) => {
    const c = document.querySelector(q!);
    if (!c) return;
    const b = safe === "other" ? c.parentElement!.querySelector<HTMLElement>("button:not(.cl-tool--danger)") : [...c.querySelectorAll<HTMLElement>("button")].filter((x) => !x.matches(acting!))[0];
    b?.click();
  }, [r.confirm, r.safe, r.acting] as const);
  await expect(page.locator(r.acting)).toHaveCount(0);
}

const ESIZES: Record<string, string[]> = {
  "state-remove-dependents": ["280x653", "320x568", "360x640", "375x548", "390x844", "844x390"],
  "state-remove-alone": ["320x568", "375x548", "844x390"],
  "withdraw-sample": ["320x568", "360x640", "375x548", "390x844", "844x390", "1024x768", "1440x900"],
  "withdraw-project": ["320x568", "375x548"],
  "restore-sample": ["320x568", "360x640", "375x548", "390x844", "844x390", "1024x768", "1440x900"],
  "restore-project": ["320x568", "375x548"],
  "playground-withdraw": ["280x653", "320x568", "390x844", "640x360", "844x390", "1024x768", "1440x900"],
  "menu-withdraw-sample": ["320x568", "360x640", "390x844", "640x360", "844x390", "1024x768"],
  "menu-withdraw-project": ["320x568", "360x640", "640x360", "844x390"],
  "menu-restore-sample": ["280x653", "320x568", "360x640", "390x844", "640x360", "844x390", "1024x768"],
  "menu-restore-project": ["320x568", "360x640", "640x360", "844x390"],
  "canvas-restore-sample": ["280x653", "300x580", "320x568", "360x640", "390x844", "640x360", "844x390", "1024x768"],
};
const RADII = (process.env.ACCEPT_RADII ?? "1,16").split(",").map(Number);
const INSETS = [6, 3, 1, -1, -3, -6, -9, -12, -15];
const ENDS = [3, -3, -9];
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
type W = { clicks: Array<{ on: string; opener: boolean; acting: boolean; stopped: boolean }>; would: number; stop: boolean };
test.describe("E: one tap, repeated, at and around the edge", () => {
  test.use({ hasTouch: true });
  for (const r of ROUTE)
    for (const size of sizesOr(ESIZES[r.id] ?? []))
      test(`E ${r.id} ${size}: tapped twice at one place, inside and outside the edge that faces the acting button`, async ({ page }, info) => {
        test.setTimeout(900_000);
        await r.setup(page, size);
        const cdp = await page.context().newCDPSession(page);
        const max = await r.put(page, 0);
        const cands: Array<{ at: number; gap: number }> = [];
        for (const at of r.id.startsWith("menu") ? [0] : Array.from({ length: Math.floor(max / 36) + 1 }, (_, i) => i * 36)) {
          if (cands.length >= 8) break;
          await r.put(page, at);
          await frames(page, 2);
          const o = await boxOf(page, r.opener);
          if (!o || !o.pressable || o.disabled) continue;
          await page.touchscreen.tap((o.left + o.right) / 2, (o.top + o.bottom) / 2);
          await expect(page.locator(r.acting)).toHaveCount(1);
          await frames(page, 10);
          const a = (await boxOf(page, r.acting))!;
          cands.push({ at, gap: Math.max(a.left - o.right, o.left - a.right, a.top - o.bottom, o.top - a.bottom) });
          await cancel(page, r);
        }
        expect(cands.length, "the control is tapped somewhere").toBeGreaterThan(0);
        const at = [...cands].sort((x, y) => x.gap - y.gap)[0]!.at;
        // The recorder, at the window, before the application's listeners.
        await page.evaluate(([opener, acting]) => {
          const w = { clicks: [] as Array<{ on: string; opener: boolean; acting: boolean; stopped: boolean }>, would: 0, stop: false };
          (window as unknown as { __e: typeof w }).__e = w;
          window.addEventListener(
            "click",
            (e) => {
              if (!e.isTrusted) return;
              const t = e.target as Element;
              const within = (q: string) => {
                const el = document.querySelector(q);
                return !!el && (t === el || el.contains(t));
              };
              const onActing = within(acting!);
              const onOpener = within(opener!);
              // While armed: the acting button does not act, and nothing but the control and the confirmation's own buttons is pressed.
              const stopped = w.stop && (onActing || (!onOpener && !t.closest("[data-accept-ok]")));
              w.clicks.push({ on: t.closest("[data-testid]")?.getAttribute("data-testid") ?? t.tagName.toLowerCase(), opener: onOpener, acting: onActing, stopped });
              if (onActing) w.would += 1;
              if (stopped) {
                e.stopImmediatePropagation();
                e.preventDefault();
              }
            },
            true,
          );
        }, [r.opener, r.acting] as const);
        const tapAt = async (x: number, y: number, radius: number) => {
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
          await sleep(60);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        };
        const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
        const arm = (stop: boolean) =>
          page.evaluate((s) => {
            const w = (window as unknown as { __e: W }).__e;
            w.clicks = [];
            w.would = 0;
            w.stop = s;
          }, stop);
        const read = () => page.evaluate(() => (window as unknown as { __e: W }).__e);
        // Where the acting button comes to rest when the control is pressed from this place.
        await r.put(page, at);
        await frames(page, 2);
        const o0 = (await boxOf(page, r.opener))!;
        await arm(false);
        await page.touchscreen.tap((o0.left + o0.right) / 2, (o0.top + o0.bottom) / 2);
        await expect(page.locator(r.acting)).toHaveCount(1);
        await frames(page, 10);
        const rest = (await boxOf(page, r.acting))!;
        await cancel(page, r);
        // ACCEPT_TOWARD (two numbers, such as "-1,0": the control's left edge) names the edge to tap at whatever the two boxes
        // say: for a build in which the acting button stands in the control's own place, so that the same taps can be compared.
        const forced = process.env.ACCEPT_TOWARD ? process.env.ACCEPT_TOWARD.split(",").map(Number) : null;
        const sx = forced ? forced[0]! : rest.left >= o0.right ? 1 : rest.right <= o0.left ? -1 : 0;
        const sy = forced ? forced[1]! : rest.top >= o0.bottom ? 1 : rest.bottom <= o0.top ? -1 : 0;
        const apart = { aside: r1(Math.max(rest.left - o0.right, o0.left - rest.right)), vertical: r1(Math.max(rest.top - o0.bottom, o0.top - rest.bottom)) };
        /** A point on the line from the control towards the acting button: `inset` px inside the control's edge (negative: outside); or at one end of that edge. */
        const pointOf = async (inset: number, along: "nearest" | "start" | "end") => {
          await r.put(page, at);
          await frames(page, 2);
          const o = (await boxOf(page, r.opener))!;
          const cx = (rest.left + rest.right) / 2;
          const cy = (rest.top + rest.bottom) / 2;
          const inside = Math.max(inset, 1);
          let x = sx > 0 ? o.right - inset : sx < 0 ? o.left + inset : clamp(cx, o.left + inside, o.right - inside);
          let y = sy > 0 ? o.bottom - inset : sy < 0 ? o.top + inset : clamp(cy, o.top + inside, o.bottom - inside);
          if (sx === 0 && sy === 0) {
            // Overlapping (a baseline): the control's middle.
            x = (o.left + o.right) / 2;
            y = (o.top + o.bottom) / 2;
          }
          if (along !== "nearest") {
            if (sx !== 0 && sy === 0) y = along === "start" ? o.top + 1 : o.bottom - 1;
            if (sy !== 0 && sx === 0) x = along === "start" ? o.left + 1 : o.right - 1;
          }
          return { x, y, o };
        };
        const awayFrom = async (x: number, y: number) => {
          const a = await boxOf(page, r.acting);
          return a ? { dx: r1(Math.max(a.left - x, x - a.right, 0)), dy: r1(Math.max(a.top - y, y - a.bottom, 0)) } : null;
        };
        const close = async () => {
          if ((await page.locator(r.acting).count()) === 1) await cancel(page, r);
        };
        const trial = async (inset: number, along: "nearest" | "start" | "end", radius: number, stop: boolean) => {
          const { x, y } = await pointOf(inset, along);
          await arm(stop);
          await tapAt(x, y, radius);
          await page.waitForTimeout(500);
          const first = (await read()).clicks[0] ?? null;
          const opened = (await page.locator(r.acting).count()) === 1;
          const away = await awayFrom(x, y);
          let onActing = false;
          let secondOn: string | null = null;
          if (opened) {
            await tapAt(x, y, radius);
            await page.waitForTimeout(300);
            const got = await read();
            onActing = got.would > 0;
            secondOn = got.clicks[1]?.on ?? null;
          }
          // Nothing is stopped outside the two taps: the probe's own presses (Cancel, the sheet's Close, the menu) must act.
          await page.evaluate(() => ((window as unknown as { __e: W }).__e.stop = false));
          const acted = stop ? false : await r.acted(page);
          if (!acted) await close();
          return { inset, along, radius, firstOn: first?.on ?? null, opened, away, secondOn, onActing, acted };
        };
        const out: Array<Awaited<ReturnType<typeof trial>>> = [];
        const diagonal = sx !== 0 && sy !== 0;
        for (const radius of RADII) {
          for (const inset of INSETS) out.push(await trial(inset, "nearest", radius, true));
          if (!diagonal && (sx !== 0 || sy !== 0)) for (const along of ["start", "end"] as const) for (const inset of ENDS) out.push(await trial(inset, along, radius, true));
        }
        // For real, with nothing stopped.
        const landed = out.filter((t) => t.onActing).sort((a, b) => a.radius - b.radius || Math.abs(a.inset) - Math.abs(b.inset));
        const real: Array<Awaited<ReturnType<typeof trial>> | Record<string, unknown>> = [];
        if (landed.length) real.push(await trial(landed[0]!.inset, landed[0]!.along, landed[0]!.radius, false));
        else {
          // Playwright's own tap, twice, 3 px outside the edge; then a 16 px contact twice 9 px outside it.
          const p = await pointOf(-3, "nearest");
          await arm(false);
          await page.touchscreen.tap(p.x, p.y);
          await page.waitForTimeout(500);
          const opened = (await page.locator(r.acting).count()) === 1;
          if (opened) await page.touchscreen.tap(p.x, p.y);
          await page.waitForTimeout(500);
          const acted = await r.acted(page);
          real.push({ how: "Playwright's own tap, twice, 3 px outside", opened, clicks: (await read()).clicks.map((c) => c.on), acted });
          if (!acted) {
            await close();
            real.push(await trial(-9, "nearest", 16, false));
          }
        }
        note({ p: "E", route: r.id, size, v: versionOf(info), at, opener: [r1(o0.left), r1(o0.top), r1(o0.right), r1(o0.bottom)], rest: [r1(rest.left), r1(rest.top), r1(rest.right), r1(rest.bottom)], toward: [sx, sy], apart, out, real });
      });
});
