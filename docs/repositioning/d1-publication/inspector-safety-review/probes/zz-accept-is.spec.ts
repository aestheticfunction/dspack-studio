/**
 * Inspector Interaction Safety acceptance review only (pull request 200 at 8124f74; not part of any suite; copy to e2e/
 * and run through zz-review.playwright.config.ts). Written by the reviewer, independently of the candidate's spec: it
 * reaches each confirmation by the same steps a designer takes (the repository's own helpers), and measures differently.
 *
 * What is measured is what stands UNDER THE PRESSED CONTROL'S BOX, at every frame and between frames, after one press:
 * 21 points over the box are hit-tested from the frame the confirmation appears, for 45 frames, and in a tight loop for
 * the first 250 ms. A second press anywhere on the control can confirm only if the acting button is hit at one of them.
 * Then the press is repeated for real, and the outcome read from the page and from the authority's record.
 *
 * Parts (ACCEPT_PART, comma separated; ACCEPT_SIZES overrides the sizes; ACCEPT_ROUTES narrows the routes):
 *   H   one press at every place the control can stand: what is under its box afterwards (hazard map).
 *   D   the press repeated for real, mouse: twice at gaps of 0, 60, 150 and 1,000 ms at three points, and five times at 90 ms.
 *   DT  the same by emulated touch.
 *   SC  IS-RL-6 only: after one press, what a scroll of the sheet, or a change of the window's height, brings under the box;
 *       then the scroll made for real (wheel; a finger's drag) and the press repeated.
 *   K   keyboard: opened by Enter and Space, where focus goes, the order, what Escape does, the safe button, the acting button.
 *   A   aimed at: the acting button pressed as soon as it is shown (mouse; tap in AT), and what the authority then records.
 *   AT  the same by emulated touch.
 *   T   IR-RL-5: a walk by Tab and Shift+Tab through the inspector at sizes the candidate's tests do not name.
 *   TP  IR-RL-5: a pointer's press moves nothing; the next key does.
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

/** Begin watching what stands under 21 points of `box`: at every frame, and in a tight loop for 250 ms once `acting` is there. */
const watch = (page: Page, box: Box, acting: string) =>
  page.evaluate(([b, q]) => {
    const pts: Array<[number, number]> = [];
    for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98]) for (const fy of [0.08, 0.5, 0.92]) pts.push([b.left + fx * (b.right - b.left), b.top + fy * (b.bottom - b.top)]);
    const t = { frames: 0, shown: -1, hitFrames: [] as number[], most: 0, ticks: 0, hitTicks: 0, first: null as null | number, boxes: [] as Array<[number, string]>, under: {} as Record<string, number>, stop: false };
    const sample = () => {
      const a = document.querySelector(q);
      if (!a) return -1;
      let n = 0;
      for (const [x, y] of pts) {
        const e = document.elementFromPoint(x, y);
        if (e && (e === a || a.contains(e))) n += 1;
      }
      return n;
    };
    const frame = () => {
      if (t.stop) return;
      const n = sample();
      if (n >= 0) {
        if (t.shown < 0) t.shown = t.frames;
        const r = document.querySelector(q)!.getBoundingClientRect();
        const key = [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10).join(",");
        if (t.boxes[t.boxes.length - 1]?.[1] !== key) t.boxes.push([t.frames - t.shown, key]);
        if (n > 0) {
          t.hitFrames.push(t.frames - t.shown);
          t.most = Math.max(t.most, n);
        }
      }
      t.frames += 1;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const ch = new MessageChannel();
    let t0 = 0;
    ch.port1.onmessage = () => {
      if (t.stop || performance.now() - t0 > 250) return;
      const n = sample();
      t.ticks += 1;
      if (n > 0) t.hitTicks += 1;
      ch.port2.postMessage(0);
    };
    const seen = new MutationObserver(() => {
      if (t0 || !document.querySelector(q)) return;
      t0 = performance.now();
      t.first = sample();
      ch.port2.postMessage(0);
    });
    seen.observe(document.body, { childList: true, subtree: true });
    (window as unknown as { __accept: typeof t }).__accept = t;
  }, [box, acting] as const);
const watched = (page: Page, box: Box) =>
  page.evaluate((b) => {
    const t = (window as unknown as { __accept: { stop: boolean; under: Record<string, number> } }).__accept;
    t.stop = true;
    // What does stand under the box now, by name.
    for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98])
      for (const fy of [0.08, 0.5, 0.92]) {
        const e = document.elementFromPoint(b.left + fx * (b.right - b.left), b.top + fy * (b.bottom - b.top));
        const named = e?.closest("button, a, [role=menuitem], .cl-scrim, [data-testid]");
        const k = !e ? "nothing" : named ? (named.getAttribute("data-testid") ?? (named.classList.contains("cl-scrim") ? "scrim" : `${named.tagName.toLowerCase()}:${(named.textContent ?? "").trim().slice(0, 24)}`)) : e.tagName.toLowerCase();
        t.under[k] = (t.under[k] ?? 0) + 1;
      }
    return t;
  }, box) as Promise<{ frames: number; shown: number; hitFrames: number[]; most: number; ticks: number; hitTicks: number; first: number | null; boxes: Array<[number, string]>; under: Record<string, number> }>;

const how = (page: Page, r: Route) =>
  page.evaluate(([q]) => {
    const a = document.querySelector<HTMLElement>(q!);
    const row = a?.parentElement;
    if (!row) return null;
    return { swapped: row.hasAttribute("data-swapped"), over: row.style.paddingTop || "", under: row.style.paddingBottom || "", order: [...row.querySelectorAll("button")].map((b) => Math.round(b.getBoundingClientRect().left)) };
  }, [r.acting] as const);

/* ------------------------------------------------------------------ H: the hazard map */

if (on("H"))
  for (const r of ROUTE)
    test.describe(`H ${r.id}`, () => {
      for (const size of sizesOr(r.sizes))
        test(`H ${r.id} ${size}: pressed once at every place, the acting button is never under the control's box`, async ({ page }, info) => {
          test.setTimeout(420_000);
          await r.setup(page, size);
          const max = await r.put(page, 0);
          // A control elsewhere stands in the toolbar or on the canvas: the page's scroll moves the canvas's, not the menu's.
          const ats = r.id.startsWith("menu") ? [0, 60, 120, max].filter((y, i, a) => y <= max && a.indexOf(y) === i) : Array.from({ length: Math.floor(max / STEP) + 1 }, (_, i) => i * STEP);
          const out: Array<Record<string, unknown>> = [];
          let hazards = 0;
          let least = Infinity;
          for (const at of ats) {
            await r.put(page, at);
            await frames(page, 2);
            const o = await boxOf(page, r.opener);
            if (!o || !o.pressable || o.disabled) continue;
            await watch(page, o, r.acting);
            await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
            await expect(page.locator(r.acting)).toHaveCount(1);
            await frames(page, 45);
            const t = await watched(page, o);
            const a = (await boxOf(page, r.acting))!;
            const aside = Math.max(a.left - o.right, o.left - a.right);
            const apartV = Math.max(a.top - o.bottom, o.top - a.bottom);
            const clear = Math.max(aside, apartV);
            least = Math.min(least, clear);
            const hazard = t.hitFrames.length > 0 || t.hitTicks > 0 || (t.first ?? 0) > 0;
            if (hazard) hazards += 1;
            out.push({ at, aside: r1(aside), vertical: r1(apartV), hitFrames: t.hitFrames.length, firstHitFrame: t.hitFrames[0] ?? null, most: t.most, hitTicks: t.hitTicks, ticks: t.ticks, atOnce: t.first, moved: t.boxes.length, under: t.under, how: r.elsewhere ? await how(page, r) : undefined, w: r1(o.right - o.left) });
            await cancel(page, r);
          }
          const asides = out.map((x) => x.aside as number);
          note({ p: "H", route: r.id, size, v: versionOf(info), places: out.length, hazards, least: r1(least), leastAside: asides.length ? Math.min(...asides) : null, sidewaysEverywhere: asides.every((x) => x >= 7.5), out });
          expect(out.length, "the control is pressed somewhere").toBeGreaterThan(0);
          expect(hazards, `places at which the acting button came under the pressed control's box (of ${out.length})`).toBe(0);
        });
    });

/* ------------------------------------------------------------------ D, DT: the press repeated for real */

const whatAt = (page: Page, x: number, y: number) =>
  page.evaluate(([px, py]) => {
    const e = document.elementFromPoint(px!, py!);
    const c = e?.closest("button,a,[role=button],[role=menuitem],summary,[data-testid]");
    return c ? `${c.tagName.toLowerCase()}:${c.getAttribute("data-testid") ?? (c.textContent ?? "").trim().slice(0, 40)}` : (e?.tagName.toLowerCase() ?? null);
  }, [x, y]);
const pressTwice = async (page: Page, r: Route, tap: boolean, v: string, size: string) => {
  await r.setup(page, size);
  const before = shape(await authority(page));
  const stood = r.id.startsWith("state") || r.id.startsWith("playground") ? null : await standing(page);
  // Where the acting button's rows meet the control's most, where they are nearest sideways, and the first place.
  const max = await r.put(page, 0);
  const cands: Array<{ at: number; rows: number; aside: number }> = [];
  for (const at of r.id.startsWith("menu") ? [0, 120] : Array.from({ length: Math.floor(max / 24) + 1 }, (_, i) => i * 24)) {
    await r.put(page, at);
    await frames(page, 2);
    const o = await boxOf(page, r.opener);
    if (!o || !o.pressable || o.disabled) continue;
    await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
    await expect(page.locator(r.acting)).toHaveCount(1);
    await frames(page, 8);
    const a = (await boxOf(page, r.acting))!;
    cands.push({ at, rows: Math.min(o.bottom, a.bottom) - Math.max(o.top, a.top), aside: Math.max(a.left - o.right, o.left - a.right) });
    await cancel(page, r);
  }
  expect(cands.length, "the control is pressed somewhere").toBeGreaterThan(0);
  const byRows = [...cands].sort((x, y) => y.rows - x.rows)[0]!;
  const byAside = [...cands].sort((x, y) => x.aside - y.aside)[0]!;
  const ats = [...new Set([byRows.at, byAside.at, cands[0]!.at])];
  const seen: Array<Record<string, unknown>> = [];
  let acted = false;
  const press = (x: number, y: number) => (tap ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  outer: for (const at of ats) {
    for (const fx of [0.04, 0.5, 0.96])
      for (const gap of [0, 60, 150, 1000]) {
        await r.put(page, at);
        await frames(page, 2);
        const o = (await boxOf(page, r.opener))!;
        const x = o.left + fx * (o.right - o.left);
        const y = (o.top + o.bottom) / 2;
        await press(x, y);
        if (gap) await page.waitForTimeout(gap);
        // ACCEPT_TRACE=1: what stands at the pressed point just before the second press (this costs the press a few ms).
        const under = process.env.ACCEPT_TRACE === "1" ? await whatAt(page, x, y) : undefined;
        await press(x, y);
        await page.waitForTimeout(350);
        // A second press that took the page out of the editor (to the Playground, say) is recorded as that, not as a timeout.
        if (!r.id.startsWith("state") && !r.id.startsWith("playground") && (await page.getByTestId("version-status").count()) === 0) {
          const now = await page.evaluate(() => document.querySelector("main h1")?.textContent ?? document.title);
          seen.push({ at, fx, gap, acted: false, leftTheEditor: true, under, now });
          note({ p: tap ? "DT" : "D", route: r.id, size, v, ats, presses: seen.length, acted: [], leftTheEditor: seen.filter((q) => q.leftTheEditor), trace: seen, recordUnchanged: JSON.stringify(shape(await authority(page))) === JSON.stringify(before) });
          throw new Error(`a second press took the page out of the editor: ${JSON.stringify(seen[seen.length - 1])}`);
        }
        try {
          acted = await r.acted(page);
        } catch (e) {
          // The page changed under the question: record the presses so far, this one, and what is shown now.
          const now = await page.evaluate(() => ({ h1: document.querySelector("main h1")?.textContent ?? null, view: document.querySelector("[aria-current=page], nav [aria-pressed=true]")?.textContent ?? null, focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null }));
          note({ p: tap ? "DT" : "D", route: r.id, size, v, ats, presses: seen.length + 1, acted: [], pageChanged: { at, fx, gap, under, now }, trace: seen });
          throw e;
        }
        const open = (await page.locator(r.acting).count()) === 1;
        seen.push({ at, fx, gap, acted, after: open ? "open" : "closed", under });
        if (acted) break outer;
        if (open) await cancel(page, r);
      }
    // Five presses, 90 ms apart, at the middle; then four, 250 ms apart, at the left.
    for (const [n, gap, fx] of [[5, 90, 0.5], [4, 250, 0.1]] as const) {
      await r.put(page, at);
      await frames(page, 2);
      const o = (await boxOf(page, r.opener))!;
      const x = o.left + fx * (o.right - o.left);
      const y = (o.top + o.bottom) / 2;
      const unders: Array<string | null> = [];
      for (let i = 0; i < n; i += 1) {
        if (process.env.ACCEPT_TRACE === "1") unders.push(await whatAt(page, x, y));
        await press(x, y);
        await page.waitForTimeout(gap);
      }
      await page.waitForTimeout(350);
      try {
        acted = await r.acted(page);
      } catch (e) {
        const now = await page.evaluate(() => ({ h1: document.querySelector("main h1")?.textContent ?? null, focus: document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName ?? null }));
        note({ p: tap ? "DT" : "D", route: r.id, size, v, ats, presses: seen.length + 1, acted: [], pageChanged: { at, fx, presses: n, gap, unders, now }, recordUnchanged: JSON.stringify(shape(await authority(page))) === JSON.stringify(before), trace: seen });
        throw e;
      }
      const open = (await page.locator(r.acting).count()) === 1;
      seen.push({ at, fx, presses: n, gap, acted, after: open ? "open" : "closed" });
      if (acted) break outer;
      if (open) await cancel(page, r);
      // A run of presses may have closed the sheet or the menu: the next `put` restores the place.
    }
  }
  const after = shape(await authority(page));
  note({ p: tap ? "DT" : "D", route: r.id, size, v, ats, rowsMeet: r1(byRows.rows), leastAside: r1(byAside.aside), presses: seen.length, acted: seen.filter((s) => s.acted), recordUnchanged: JSON.stringify(after) === JSON.stringify(before), standing: stood === null ? null : [stood, await standing(page)], seen });
  expect(seen.filter((s) => s.acted), "a repeated press did what the confirmation asks about").toEqual([]);
  expect(after, "the authority's record is what it was").toEqual(before);
  if (stood !== null) expect(await standing(page)).toBe(stood);
};
const DSIZES: Record<string, string[]> = {
  "state-remove-dependents": ["320x568", "360x640", "375x548", "390x664", "568x320", "640x360", "844x390", "880x450", "1024x480"],
  "state-remove-alone": ["320x568", "1024x480"],
  "withdraw-sample": ["280x653", "320x568", "375x548", "568x320", "640x360", "844x390", "1024x480", "1280x480"],
  "withdraw-project": ["320x568", "640x360", "1024x480"],
  "restore-sample": ["280x653", "320x568", "360x640", "375x548", "568x320", "640x360", "844x390", "880x450"],
  "restore-project": ["320x568", "844x390"],
  "playground-withdraw": ["280x653", "320x568", "390x844", "844x390", "1440x900"],
  "menu-withdraw-sample": ["280x653", "320x568", "390x664", "568x320", "640x360", "844x390", "880x450", "899x700"],
  "menu-withdraw-project": ["360x640", "640x360"],
  "menu-restore-sample": ["280x653", "320x568", "375x548", "390x664", "640x360", "844x390", "880x450"],
  "menu-restore-project": ["360x640", "640x360", "844x390"],
  "canvas-restore-sample": ["320x568", "390x664", "568x320", "640x360", "844x390", "1024x480"],
};
for (const [key, tap] of [["D", false], ["DT", true]] as const)
  if (on(key))
    test.describe(`${key}: pressed again for real`, () => {
      test.use({ hasTouch: tap });
      for (const r of ROUTE)
        for (const size of sizesOr(DSIZES[r.id] ?? []))
          test(`${key} ${r.id} ${size}: the control ${tap ? "tapped" : "pressed"} twice and many times at one place does not act`, async ({ page }, info) => {
            test.setTimeout(420_000);
            await pressTwice(page, r, tap, versionOf(info), size);
          });
    });

/* ------------------------------------------------------------------ SC: IS-RL-6's limit, a scroll between the presses */

if (on("SC"))
  test.describe("SC: a scroll, or a change of the window, between the presses (IS-RL-6)", () => {
    for (const r of ROUTE.filter((x) => x.elsewhere))
      for (const size of sizesOr(r.sizes))
        test(`SC ${r.id} ${size}: what a scroll of the sheet or a change of height brings under the pressed box`, async ({ page }, info) => {
          test.setTimeout(240_000);
          await r.setup(page, size);
          await r.put(page, 0);
          await frames(page, 2);
          const o = await boxOf(page, r.opener);
          test.skip(!o || !o.pressable, "the control cannot be pressed at this size");
          await page.mouse.click((o!.left + o!.right) / 2, (o!.top + o!.bottom) / 2);
          await expect(page.locator(r.acting)).toHaveCount(1);
          await frames(page, 12);
          const placed = await how(page, r);
          // Every scroll position of every box that scrolls the acting button, 2 px apart: how much of the box it covers.
          const sweep = await page.evaluate(([b, q]) => {
            const a = document.querySelector<HTMLElement>(q as string)!;
            const pts: Array<[number, number]> = [];
            for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98]) for (const fy of [0.08, 0.5, 0.92]) pts.push([(b as Box).left + fx * ((b as Box).right - (b as Box).left), (b as Box).top + fy * ((b as Box).bottom - (b as Box).top)]);
            const hits = () => pts.filter(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && (e === a || a.contains(e)); }).length;
            const scrollers: HTMLElement[] = [];
            for (let e = a.parentElement; e; e = e.parentElement) if (/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1) scrollers.push(e);
            const sheetAt = document.elementFromPoint(((b as Box).left + (b as Box).right) / 2, ((b as Box).top + (b as Box).bottom) / 2);
            const out = scrollers.map((s) => {
              const base = s.scrollTop;
              const max = s.scrollHeight - s.clientHeight;
              const hit: Array<[number, number]> = [];
              for (let y = 0; y <= max; y += 2) {
                s.scrollTop = y;
                const n = hits();
                if (n) hit.push([y - base, n]);
              }
              s.scrollTop = base;
              return { scroller: s.getAttribute("data-testid") ?? s.className.toString().slice(0, 40), base, max, from: hit[0]?.[0] ?? null, to: hit[hit.length - 1]?.[0] ?? null, most: Math.max(0, ...hit.map((h) => h[1])), nearest: hit.length ? Math.min(...hit.map((h) => Math.abs(h[0]))) : null };
            });
            const pageBase = window.scrollY;
            const pageMax = document.documentElement.scrollHeight - window.innerHeight;
            const pageHit: number[] = [];
            for (let y = 0; y <= pageMax; y += 4) {
              window.scrollTo(0, y);
              if (hits()) pageHit.push(y - pageBase);
            }
            window.scrollTo(0, pageBase);
            return { scrollers: out, page: { max: pageMax, hits: pageHit.length }, hitsNow: hits(), underPress: sheetAt?.closest("[data-testid]")?.getAttribute("data-testid") ?? sheetAt?.className?.toString().slice(0, 30) ?? null, pressInSheet: !!sheetAt?.closest('[data-testid="inspector"]') };
          }, [o!, r.acting] as const);
          // The window's height changed, as a phone's browser changes it when its own bars come and go.
          const { width, height } = sizeOf(size);
          const heights: Array<Record<string, unknown>> = [];
          for (const dh of [-56, -40, 40, 56, 80]) {
            await page.setViewportSize({ width, height: height + dh });
            await frames(page, 4);
            const n = await page.evaluate(([b, q]) => {
              const a = document.querySelector<HTMLElement>(q as string);
              if (!a) return -1;
              let k = 0;
              for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98]) for (const fy of [0.08, 0.5, 0.92]) { const e = document.elementFromPoint((b as Box).left + fx * ((b as Box).right - (b as Box).left), (b as Box).top + fy * ((b as Box).bottom - (b as Box).top)); if (e && (e === a || a.contains(e))) k += 1; }
              return k;
            }, [o!, r.acting] as const);
            heights.push({ dh, points: n });
          }
          await page.setViewportSize({ width, height });
          await frames(page, 4);
          // For real: the nearest scroll that brings it under, made with the wheel over the pressed place, and the press repeated.
          const first = sweep.scrollers.find((s) => s.nearest !== null);
          let real: Record<string, unknown> | null = null;
          if (first && sweep.hitsNow === 0) {
            const delta = first.from! <= 0 && first.to! >= 0 ? 0 : Math.abs(first.from!) < Math.abs(first.to!) ? first.from! : first.to!;
            const mid = Math.round((first.from! + first.to!) / 2);
            const x = (o!.left + o!.right) / 2;
            const y = (o!.top + o!.bottom) / 2;
            await page.mouse.move(x, y);
            // (`from` and `to` are distances from where the scroller rests, so the wheel takes `mid` as it is. Two earlier forms
            // of this step were wrong, in different ways: the first pressed the item's middle, which the narrower acting button
            // does not reach; the second also turned the wheel by `mid - base`, the wrong distance. LIMITATIONS.md.)
            await page.mouse.wheel(0, mid);
            await page.waitForTimeout(350);
            // The acting button is narrower than the item: the press is repeated at a point of the pressed box that it now covers
            // (the first of the 21), or at the box's middle if it covers none.
            const at = await page.evaluate(([b, q]) => {
              const a = document.querySelector(q as string);
              for (const fx of [0.2, 0.35, 0.5, 0.65, 0.8, 0.02, 0.98]) for (const fy of [0.5, 0.08, 0.92]) {
                const px = (b as Box).left + fx * ((b as Box).right - (b as Box).left);
                const py = (b as Box).top + fy * ((b as Box).bottom - (b as Box).top);
                const e = document.elementFromPoint(px, py);
                if (e && a && (e === a || a.contains(e))) return { x: px, y: py, fx, fy };
              }
              return null;
            }, [o!, r.acting] as const);
            const under = at !== null;
            const moved = await page.evaluate((q) => { const a = document.querySelector(q)!; let e = a.parentElement; while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)) e = e.parentElement; return e ? e.scrollTop : null; }, r.acting);
            await page.mouse.click(at ? at.x : x, at ? at.y : y);
            await page.waitForTimeout(400);
            real = { pressedAt: at ? [at.fx, at.fy] : "the middle", nearest: delta, wheeledBy: mid, scrollTopAfterWheel: moved, actingUnderThePressAfterTheWheel: under, acted: await r.acted(page) };
          }
          note({ p: "SC", route: r.id, size, v: versionOf(info), placed, sweep, heights, real });
        });
  });

/* ------------------------------------------------------------------ K: the keyboard */

if (on("K"))
  test.describe("K: the keyboard", () => {
    for (const r of ROUTE)
      for (const size of sizesOr(r.id.startsWith("playground") ? ["320x568", "1440x900"] : ["320x568", "390x664", "640x360", "1440x900"]))
        for (const key of ["Enter", "Space"] as const)
          test(`K ${r.id} ${size} ${key}: opened by ${key}; focus, order, the safe button, Escape, then the acting button by ${key}`, async ({ page }, info) => {
            test.setTimeout(180_000);
            await r.setup(page, size);
            const before = shape(await authority(page));
            // As a pointer leaves it when the inspector's own control opens it (routes elsewhere: as the keyboard leaves it).
            await r.put(page, 0);
            const opener = page.locator(r.opener);
            if (r.id.startsWith("menu")) {
              // The menu was opened by `put` with a pointer; close it and open it again with the keyboard.
              await page.keyboard.press("Escape");
              await page.getByTestId("version-select").focus();
              await page.keyboard.press("ArrowUp");
              await expect(opener).toBeFocused();
            } else await opener.focus();
            await page.keyboard.press(key);
            await expect(page.locator(r.acting)).toHaveCount(1);
            await frames(page, 10);
            const read = () =>
              page.evaluate(([q, c]) => {
                const a = document.querySelector<HTMLElement>(q!)!;
                const row = a.parentElement!;
                const buttons = [...row.querySelectorAll<HTMLElement>("button")];
                const f = document.activeElement as HTMLElement | null;
                const inView = (e: HTMLElement) => { const b = e.getBoundingClientRect(); const h = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); return !!h && (h === e || e.contains(h)); };
                return { focus: f?.getAttribute("data-testid") ?? (f?.textContent ?? "").trim().slice(0, 30), focusInConfirm: !!f && (!!document.querySelector(c!)?.contains(f) || row.contains(f)), focusIsActing: f === a, names: buttons.map((b) => (b.textContent ?? "").trim()), lefts: buttons.map((b) => Math.round(b.getBoundingClientRect().left)), tops: buttons.map((b) => Math.round(b.getBoundingClientRect().top)), swapped: row.hasAttribute("data-swapped"), pad: [row.style.paddingTop, row.style.paddingBottom], actingInView: inView(a), focusInView: f ? inView(f) : false };
              }, [r.acting, r.confirm] as const);
            const opened = await read();
            // Escape: what it does.
            await page.keyboard.press("Escape");
            await frames(page, 4);
            const afterEscape = { confirmation: (await page.locator(r.acting).count()) ? "open" : "closed", acted: await r.acted(page) };
            if (afterEscape.confirmation === "closed" || !(await page.locator(r.acting).isVisible())) {
              // Open it again by keyboard. (Escape may have closed the sheet that holds it: show that first, then look.)
              if (!r.id.startsWith("playground") && !(await page.getByTestId("inspector").isVisible())) await showInspector(page);
              await frames(page, 4);
              if ((await page.locator(r.acting).count()) === 0) {
                await r.put(page, 0);
                if (r.id.startsWith("menu")) {
                  await page.keyboard.press("Escape");
                  await page.getByTestId("version-select").focus();
                  await page.keyboard.press("ArrowUp");
                } else await opener.focus();
                await page.keyboard.press(key);
              }
              await expect(page.locator(r.acting)).toBeVisible();
              await frames(page, 10);
            }
            // The safe button by key: closes, records nothing.
            const safeFocused = await read();
            let safe: Record<string, unknown> = { skipped: "focus is not in the confirmation" };
            if (safeFocused.focusInConfirm && !safeFocused.focusIsActing) {
              await page.keyboard.press(key);
              await frames(page, 4);
              safe = { closed: (await page.locator(r.acting).count()) === 0, acted: await r.acted(page), recordUnchanged: JSON.stringify(shape(await authority(page))) === JSON.stringify(before) };
              await r.put(page, 0);
              if (r.id.startsWith("menu")) {
                await page.keyboard.press("Escape");
                await page.getByTestId("version-select").focus();
                await page.keyboard.press("ArrowUp");
              } else await opener.focus();
              await page.keyboard.press(key);
              await expect(page.locator(r.acting)).toBeVisible();
              await frames(page, 10);
            }
            // To the acting button by the keyboard alone, and it acts at once.
            const again = await read();
            let steps = 0;
            if (!again.focusInConfirm) await page.locator(r.acting).focus();
            else
              for (const k of r.safe === "first" ? ["Tab"] : ["Shift+Tab"]) {
                await page.keyboard.press(k);
                steps += 1;
              }
            const onActing = await page.evaluate((q) => document.activeElement === document.querySelector(q), r.acting);
            const clearOfTabs = await page.evaluate((q) => {
              const a = document.querySelector<HTMLElement>(q)!;
              const b = a.getBoundingClientRect();
              const h = document.elementFromPoint((b.left + b.right) / 2, b.top + 2);
              return !!h && (h === a || a.contains(h));
            }, r.acting);
            if (onActing) await page.keyboard.press(key);
            await page.waitForTimeout(400);
            const acted = await r.acted(page);
            note({ p: "K", route: r.id, size, v: versionOf(info), key, opened, afterEscape, safe, again: { focus: again.focus, inConfirm: again.focusInConfirm }, toActing: { steps, onActing, clearOfTabs }, acted });
            expect.soft(opened.swapped, "opened by keyboard, the buttons are not changed over").toBe(false);
            expect.soft(opened.pad, "and no space is added").toEqual(["", ""]);
            expect.soft(afterEscape.acted, "Escape does not act").toBe(false);
            expect.soft(onActing, "the keyboard reaches the acting button").toBe(true);
            expect.soft(acted, `${key} on the acting button acts`).toBe(true);
          });
  });

/* ------------------------------------------------------------------ A, AT: aimed at */

for (const [key, tap] of [["A", false], ["AT", true]] as const)
  if (on(key))
    test.describe(`${key}: aimed at`, () => {
      test.use({ hasTouch: tap });
      for (const r of ROUTE)
        for (const size of sizesOr(r.id.startsWith("playground") ? ["320x568", "844x390", "1440x900"] : ["320x568", "390x664", "640x360", "844x390", "1440x900"]))
          test(`${key} ${r.id} ${size}: the acting button ${tap ? "tapped" : "pressed"} as soon as it is shown acts, once, and records what it did`, async ({ page }, info) => {
            test.setTimeout(180_000);
            await r.setup(page, size);
            const before = shape(await authority(page));
            const states = r.id.startsWith("state") ? await stateIds(page) : null;
            // The first place at which the control can be pressed.
            const max = await r.put(page, 0);
            let o = (await boxOf(page, r.opener))!;
            for (let at = 0; at <= max + 36 && !(o && o.pressable && !o.disabled); at += 36) {
              await r.put(page, at);
              await frames(page, 2);
              o = (await boxOf(page, r.opener))!;
            }
            expect(o && o.pressable, "the control can be pressed somewhere").toBeTruthy();
            const t0 = Date.now();
            if (tap) await page.touchscreen.tap((o.left + o.right) / 2, (o.top + o.bottom) / 2);
            else await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
            // No wait but for the button to exist: where it is in this very frame.
            await page.locator(r.acting).waitFor({ state: "attached" });
            const a = (await boxOf(page, r.acting))!;
            const placed = r.elsewhere ? await how(page, r) : null;
            if (tap) await page.touchscreen.tap((a.left + a.right) / 2, (a.top + a.bottom) / 2);
            else await page.mouse.click((a.left + a.right) / 2, (a.top + a.bottom) / 2);
            const took = Date.now() - t0;
            await expect.poll(() => r.acted(page), { timeout: 30_000 }).toBe(true);
            // Settled: a restoration runs its checks first.
            if (r.id.includes("restore")) await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
            await page.waitForTimeout(300);
            const after = shape(await authority(page));
            note({ p: key, route: r.id, size, v: versionOf(info), tookMs: took, actingPressable: a.pressable, placed, before, after, states: states ? [states, await stateIds(page)] : null, standing: r.id.startsWith("state") || r.id.startsWith("playground") ? null : await standing(page) });
          });
    });

/* ------------------------------------------------------------------ T, TP: IR-RL-5 */

type Stop = { id: string; top: number; bottom: number; tabsBottom: number | null; barTop: number | null; foot: number; inPanel: boolean; inTabs: boolean; h: number; byTabs: number; own: number };
const stopNow = (page: Page) =>
  page.evaluate(() => {
    const p = document.querySelector<HTMLElement>('[data-testid="inspector"]');
    const f = document.activeElement as HTMLElement | null;
    if (!p || !f) return null;
    const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => t.offsetParent !== null && getComputedStyle(t).position === "sticky") ?? null;
    const bar = [...p.querySelectorAll<HTMLElement>('[data-testid="sheet-next"], .cl-bar--confirm')].find((b) => b.offsetParent !== null && getComputedStyle(b).position === "sticky") ?? null;
    const b = f.getBoundingClientRect();
    // What stands over it: nine points of its box, each either the control's own, the tabs', or something else's.
    let byTabs = 0;
    let own = 0;
    for (const fy of [0.1, 0.5, 0.9])
      for (const fx of [0.1, 0.5, 0.9]) {
        const h = document.elementFromPoint(b.left + fx * b.width, b.top + fy * b.height);
        if (h && (h === f || f.contains(h) || h.contains(f))) own += 1;
        else if (h && tabs && tabs.contains(h)) byTabs += 1;
      }
    return { byTabs, own, id: f.getAttribute("data-testid") ?? `${f.tagName.toLowerCase()}:${(f.getAttribute("aria-label") ?? f.textContent ?? "").trim().slice(0, 24)}`, top: b.top, bottom: b.bottom, h: b.height, tabsBottom: tabs ? tabs.getBoundingClientRect().bottom : null, barTop: bar && !bar.contains(f) ? bar.getBoundingClientRect().top : null, foot: p.getBoundingClientRect().top + p.clientTop + p.clientHeight, inPanel: p.contains(f), inTabs: !!tabs && tabs.contains(f) };
  }) as Promise<Stop | null>;
const classify = (s: Stop) => {
  if (!s.inPanel || s.inTabs || s.tabsBottom === null) return "n/a";
  // Under the tabs: the tabs are what a press on it would reach. (A control that stands above the tabs in the panel's
  // head is not under them, whatever its place on the screen: the first form of this probe counted those, wrongly.)
  if (s.byTabs > 0 && s.own === 0) return "wholly under the tabs";
  if (s.byTabs > 0) return "partly under the tabs";
  if (s.top >= s.tabsBottom - 0.5 && s.top < s.tabsBottom + 7.5 && s.h + 16 <= (s.barTop ?? s.foot) - s.tabsBottom) return "nearer than 8 px";
  return "clear";
};
const TSIZES = ["280x653", "344x882", "412x915", "540x720", "568x320", "600x400", "720x540", "899x700", "900x700", "1180x820", "1366x768", "320x568", "390x844", "800x360", "844x390"];
if (on("T"))
  test.describe("T: a walk through the inspector by keyboard (IR-RL-5)", () => {
    for (const where of ["draft", "sample"] as const)
      for (const size of sizesOr(TSIZES))
        test(`T ${where} ${size}: 80 Tabs then 110 Shift+Tabs, twice over: no stop is under the sticky tabs`, async ({ page }, info) => {
          test.setTimeout(300_000);
          if (where === "draft") {
            await page.setViewportSize(sizeOf(size));
            await converted(page, `walk ${size}`);
          } else await sampleApproval(page, size);
          const tabs = await page.getByTestId("inspector").locator('.cl-tabs [role="tab"]').evaluateAll((ts) => ts.map((t) => t.getAttribute("data-testid")!));
          const tally: Record<string, Record<string, number>> = {};
          const worst: string[] = [];
          for (const tab of tabs) {
            await showInspector(page);
            await page.getByTestId(tab).click();
            await page.getByTestId(tab).focus();
            const count: Record<string, number> = {};
            for (const [keyName, n] of [["Tab", 80], ["Shift+Tab", 110], ["Tab", 40], ["Shift+Tab", 60]] as const)
              for (let i = 0; i < n; i += 1) {
                await page.keyboard.press(keyName);
                await frames(page, 2);
                const s = await stopNow(page);
                if (!s) continue;
                const c = classify(s);
                const k = `${keyName}: ${c}`;
                count[k] = (count[k] ?? 0) + 1;
                if (c.includes("under")) worst.push(`${tab} ${keyName} ${s.id}: ${c} [${r1(s.top)}..${r1(s.bottom)}] tabs end ${r1(s.tabsBottom!)}`);
                if (s.barTop !== null && s.bottom > s.barTop + 0.5 && s.inPanel) {
                  count[`${keyName}: under the bar`] = (count[`${keyName}: under the bar`] ?? 0) + 1;
                }
              }
            tally[tab] = count;
          }
          const under = Object.values(tally).flatMap((c) => Object.entries(c).filter(([k]) => k.includes("under the tabs")).map(([, n]) => n)).reduce((a, b) => a + b, 0);
          const bar = Object.values(tally).flatMap((c) => Object.entries(c).filter(([k]) => k.includes("under the bar")).map(([, n]) => n)).reduce((a, b) => a + b, 0);
          note({ p: "T", where, size, v: versionOf(info), tabs, under, underBar: bar, tally, worst: worst.slice(0, 12) });
          expect(under, `stops under the tabs: ${worst.slice(0, 6).join("; ")}`).toBe(0);
        });
  });
if (on("TP"))
  test.describe("TP: a pointer's press moves nothing; the next key does (IR-RL-5, IS-D6)", () => {
    for (const size of sizesOr(["344x882", "390x844", "720x540", "844x390", "1366x768"]))
      for (const tap of [false, true]) {
        test.describe(tap ? "touch" : "mouse", () => {
          test.use({ hasTouch: tap });
          test(`TP ${size} ${tap ? "tap" : "mouse"}: controls partly under the tabs, pressed; then Shift+Tab and Tab`, async ({ page }, info) => {
            test.setTimeout(240_000);
            await page.setViewportSize(sizeOf(size));
            await converted(page, `press ${size}`);
            const panel = page.getByTestId("inspector");
            const targets = await panel.evaluate((p) => [...p.querySelectorAll<HTMLElement>("input:not([type=hidden]), select, textarea, button")].filter((e) => !e.closest(".cl-tabs") && e.offsetParent !== null && !(e as HTMLButtonElement).disabled && e.getAttribute("data-testid")).map((e) => e.getAttribute("data-testid")!).slice(0, 14));
            const seen: Array<Record<string, unknown>> = [];
            for (const id of targets) {
              // Put the control so that the tabs cover its upper third, press its lower part.
              const placed = await panel.evaluate((p, id) => {
                (document.activeElement as HTMLElement | null)?.blur();
                const e = p.querySelector<HTMLElement>(`[data-testid="${id}"]`);
                const tabs = [...p.querySelectorAll<HTMLElement>(".cl-tabs")].find((t) => getComputedStyle(t).position === "sticky");
                if (!e || !tabs) return null;
                const s = (p.scrollHeight - p.clientHeight > 20 ? p : document.scrollingElement!) as HTMLElement;
                const b = e.getBoundingClientRect();
                s.scrollTop += b.top + b.height / 3 - tabs.getBoundingClientRect().bottom;
                const b2 = e.getBoundingClientRect();
                const t2 = tabs.getBoundingClientRect();
                return { covered: t2.bottom - b2.top, x: (b2.left + b2.right) / 2, y: Math.min(b2.bottom - 3, t2.bottom + (b2.bottom - t2.bottom) * 0.6), scrollTop: s.scrollTop, isPage: s !== p };
              }, id);
              if (!placed || placed.covered < 2) continue;
              const hit = await page.evaluate(([x, y, id]) => !!document.elementFromPoint(x as number, y as number)?.closest(`[data-testid="${id}"]`), [placed.x, placed.y, id] as const);
              if (!hit) continue;
              if (tap) await page.touchscreen.tap(placed.x, placed.y);
              else await page.mouse.click(placed.x, placed.y, { delay: 60 });
              await frames(page, 6);
              const after = await panel.evaluate((p, isPage) => ((isPage ? document.scrollingElement! : p) as HTMLElement).scrollTop, placed.isPage);
              const focused = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-testid") ?? null);
              // The next keys: away and back; the control is then clear of the tabs.
              let back: string | null = null;
              if (focused === id) {
                await page.keyboard.press("Tab");
                await frames(page, 3);
                await page.keyboard.press("Shift+Tab");
                await frames(page, 3);
                const s = await stopNow(page);
                back = s && s.id === id ? classify(s) : `focus on ${s?.id ?? "nothing"}`;
              }
              seen.push({ id, covered: r1(placed.covered), movedBy: r1(after - placed.scrollTop), focused: focused === id, back });
              // Close whatever the press opened.
              await page.keyboard.press("Escape").catch(() => {});
              if (!(await panel.isVisible())) await showInspector(page);
            }
            note({ p: "TP", size, v: versionOf(info), how: tap ? "tap" : "mouse", seen });
            expect(seen.length, "some control was pressed partly under the tabs").toBeGreaterThan(0);
            // What moved for a pointer's press is recorded, not required to be nothing: one field (the guard of a state) opens
            // its own editor above itself when pressed and the content moves by its height, at `main` as at the head.
            // Compared between the two artifacts in the summary.
            expect(seen.filter((s) => typeof s.back === "string" && (s.back as string).includes("under")), "reached again by keyboard, it is clear of the tabs").toEqual([]);
          });
        });
      }
  });
