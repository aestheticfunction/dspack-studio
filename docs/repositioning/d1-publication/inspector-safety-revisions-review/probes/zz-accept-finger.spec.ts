/**
 * Inspector Interaction Safety acceptance review only (not part of any suite): a finger is wider than a pointer.
 *
 * The corrections keep the acting button a few pixels clear of the control that was pressed (6 px in the Playground,
 * 8 px for the version menu and the canvas, 18 px and more in the inspector). A finger's contact is wider than that, and
 * Chromium gives a tap to a control near it (touch adjustment). Playwright's emulated tap has a contact 1 px in radius.
 *
 *   F  each control tapped once (a 1 px contact) at the point of its box nearest to where the acting button will stand,
 *      1 to 16 px inside the box, then tapped again at the same point with a contact of radius 1 and 16 px (ACCEPT_RADII)
 *      (CDP Input.dispatchTouchEvent, radiusX and radiusY). A listener at the window records where the second tap's
 *      click lands; one that lands on the acting button is counted and stopped there. The same point is then pressed
 *      twice with the mouse (no adjustment). Last, for real and with nothing stopped: Playwright's own tap, twice, half a
 *      second apart; and, if that does nothing, the narrowest contact that landed.
 *
 * ACCEPT_ROUTES and ACCEPT_SIZES narrow the cases. Whether a real phone's browser does the same is not shown here:
 * the contact a device reports, and how far its browser adjusts, are the device's (A8). Every value is synthetic.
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

/** Begin watching what stands under 21 points of `box`: at every frame, and in a tight loop for 250 ms once `acting` is there. */

const FSIZES: Record<string, string[]> = {
  "state-remove-dependents": ["320x568", "360x640", "844x390"],
  "state-remove-alone": ["320x568"],
  "withdraw-sample": ["320x568", "844x390"],
  "withdraw-project": ["320x568"],
  "restore-sample": ["320x568", "844x390"],
  "restore-project": ["320x568"],
  "playground-withdraw": ["320x568", "390x844", "844x390", "1024x768"],
  "menu-withdraw-sample": ["360x640", "640x360", "844x390"],
  "menu-withdraw-project": ["360x640", "640x360"],
  "menu-restore-sample": ["320x568", "390x844", "640x360", "844x390"],
  "menu-restore-project": ["360x640", "640x360"],
  "canvas-restore-sample": ["390x844", "640x360", "844x390"],
};
const RADII = (process.env.ACCEPT_RADII ?? "1,16").split(",").map(Number);
const INSETS = [1, 2, 3, 4, 6, 8, 10, 12, 16];
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
test.describe("F: a contact as wide as a finger", () => {
  test.use({ hasTouch: true });
  for (const r of ROUTE)
    for (const size of sizesOr(FSIZES[r.id] ?? []))
      test(`F ${r.id} ${size}: tapped again at the point nearest the acting button, with a wider contact`, async ({ page }, info) => {
        test.setTimeout(600_000);
        await r.setup(page, size);
        const cdp = await page.context().newCDPSession(page);
        // The place at which the two stand nearest once the confirmation has settled.
        const max = await r.put(page, 0);
        const cands: Array<{ at: number; gap: number }> = [];
        // Every 36 px of what scrolls it, until it has been tapped at eight places (the first form stopped at 1,440 px, short of the states).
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
          const dx = Math.max(a.left - o.right, o.left - a.right, 0);
          const dy = Math.max(a.top - o.bottom, o.top - a.bottom, 0);
          cands.push({ at, gap: Math.hypot(dx, dy) });
          await cancel(page, r);
        }
        expect(cands.length, "the control is tapped somewhere").toBeGreaterThan(0);
        const at = [...cands].sort((x, y) => x.gap - y.gap)[0]!.at;
        // The recorder, at the window, before the application's listeners.
        await page.evaluate((acting) => {
          const w = { clicks: [] as Array<{ on: string; acting: boolean }>, would: 0, stop: true };
          (window as unknown as { __f: typeof w }).__f = w;
          window.addEventListener(
            "click",
            (e) => {
              if (!e.isTrusted) return;
              const a = document.querySelector(acting);
              const t = e.target as Element;
              const on = !!a && (t === a || a.contains(t));
              w.clicks.push({ on: t.closest("[data-testid]")?.getAttribute("data-testid") ?? t.tagName.toLowerCase(), acting: on });
              if (on) {
                w.would += 1;
                if (w.stop) {
                  e.stopImmediatePropagation();
                  e.preventDefault();
                }
              }
            },
            true,
          );
        }, r.acting);
        const tapAt = async (x: number, y: number, radius: number) => {
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] });
          await sleep(60);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        };
        const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
        const arm = (stop: boolean) =>
          page.evaluate((s) => {
            const w = (window as unknown as { __f: { clicks: unknown[]; would: number; stop: boolean } }).__f;
            w.clicks = [];
            w.would = 0;
            w.stop = s;
          }, stop);
        const read = () => page.evaluate(() => (window as unknown as { __f: { clicks: Array<{ on: string; acting: boolean }>; would: number } }).__f);
        // Where the acting button comes to rest when the control is pressed from this place.
        await r.put(page, at);
        await frames(page, 2);
        const o0 = (await boxOf(page, r.opener))!;
        await page.touchscreen.tap((o0.left + o0.right) / 2, (o0.top + o0.bottom) / 2);
        await expect(page.locator(r.acting)).toHaveCount(1);
        await frames(page, 10);
        const rest = (await boxOf(page, r.acting))!;
        await cancel(page, r);
        /** The point of the control's box nearest the acting button's resting place, `inset` px inside the box. */
        const pointOf = async (inset: number) => {
          await r.put(page, at);
          await frames(page, 2);
          const o = (await boxOf(page, r.opener))!;
          return { x: clamp((rest.left + rest.right) / 2, o.left + inset, o.right - inset), y: clamp((rest.top + rest.bottom) / 2, o.top + inset, o.bottom - inset) };
        };
        const awayFrom = async (x: number, y: number) => {
          const a = await boxOf(page, r.acting);
          return a ? r1(Math.hypot(Math.max(a.left - x, x - a.right, 0), Math.max(a.top - y, y - a.bottom, 0))) : null;
        };
        const trial = async (inset: number, radius: number, stop: boolean) => {
          const { x, y } = await pointOf(inset);
          await arm(stop);
          await tapAt(x, y, 1);
          await page.waitForTimeout(500);
          const opened = (await page.locator(r.acting).count()) === 1;
          const away = await awayFrom(x, y);
          await tapAt(x, y, radius);
          await page.waitForTimeout(400);
          const got = await read();
          const acted = stop ? false : await r.acted(page);
          if (!acted && (await page.locator(r.acting).count()) === 1) await cancel(page, r);
          return { inset, radius, opened, away, secondClickOn: got.clicks[1]?.on ?? null, onActing: got.would > 0, acted };
        };
        const out: Array<Awaited<ReturnType<typeof trial>>> = [];
        for (const radius of RADII) for (const inset of INSETS) out.push(await trial(inset, radius, true));
        // The same point with the mouse, which has no such adjustment: 2 px inside, twice.
        const m = await pointOf(2);
        await arm(true);
        await page.mouse.click(m.x, m.y);
        await page.waitForTimeout(500);
        await page.mouse.click(m.x, m.y);
        await page.waitForTimeout(400);
        const mouse = { onActing: (await read()).would > 0 };
        if ((await page.locator(r.acting).count()) === 1) await cancel(page, r);
        // For real, last, with Playwright's own tap (a 1 px contact) and nothing stopped: twice, half a second apart, at the
        // innermost inset whose click landed with a 1 px contact; else at 2 px.
        const narrowest = out.filter((t) => t.radius === 1 && t.onActing).sort((a, b) => b.inset - a.inset)[0];
        const p = await pointOf(narrowest?.inset ?? 2);
        await arm(false);
        await page.touchscreen.tap(p.x, p.y);
        await page.waitForTimeout(500);
        const away = await awayFrom(p.x, p.y);
        await page.touchscreen.tap(p.x, p.y);
        await page.waitForTimeout(500);
        const plain = { inset: narrowest?.inset ?? 2, away, secondClickOn: (await read()).clicks[1]?.on ?? null, acted: await r.acted(page) };
        // And, if that did nothing, the widest contact that landed, for real.
        let real: Awaited<ReturnType<typeof trial>> | null = null;
        const landed = out.filter((t) => t.onActing).sort((a, b) => a.radius - b.radius || b.inset - a.inset);
        if (!plain.acted && landed.length) real = await trial(landed[0]!.inset, landed[0]!.radius, false);
        note({ p: "F", route: r.id, size, v: versionOf(info), at, rest: [r1(rest.left), r1(rest.top), r1(rest.right), r1(rest.bottom)], out, mouse, plain, real });
      });
});
