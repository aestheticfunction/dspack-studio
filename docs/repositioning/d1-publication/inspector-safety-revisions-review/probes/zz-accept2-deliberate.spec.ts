/**
 * Inspector Interaction Safety, targeted revisions review only (not part of any suite): the two buttons of a placed
 * confirmation used on purpose, once it has come to rest.
 *
 *   G  for each control whose confirmation is placed (the version menu's items, Restore approval… on the canvas) and the
 *      Playground's withdrawal, at each size, by tap and by mouse: the control pressed once in its middle and left for
 *      twelve frames and 400 ms. Then (1) the safe button pressed once in its middle: the confirmation closes, nothing
 *      is done and the authority's record is what it was; (2) opened again the same way, the acting button pressed once
 *      in its middle: it acts, once, and what the authority then records is noted. Each button must be on top at its
 *      middle before it is pressed (so nothing has to be scrolled to reach it), and its box is given.
 *
 * ACCEPT_ROUTES and ACCEPT_SIZES narrow the cases. Routes and set-up are the first review's finger-width probe's,
 * unchanged. Every value is synthetic.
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


const GSIZES: Record<string, string[]> = {
  "playground-withdraw": ["280x653", "320x568", "390x844", "640x360", "1024x768"],
  "menu-withdraw-sample": ["280x653", "320x568", "360x640", "640x360", "1024x768"],
  "menu-withdraw-project": ["280x653", "360x640", "640x360"],
  "menu-restore-sample": ["280x653", "320x568", "360x640", "640x360", "1024x768"],
  "menu-restore-project": ["280x653", "360x640", "640x360"],
  "canvas-restore-sample": ["280x653", "300x580", "320x568", "360x640", "640x360", "1024x768"],
};
const delta = (a: unknown, b: unknown) => {
  const x = (a ?? {}) as Record<string, unknown>;
  const y = (b ?? {}) as Record<string, unknown>;
  const n = (v: unknown) => (Array.isArray(v) ? `${v.length} entries` : v === undefined || v === null ? "none" : typeof v === "object" ? `${Object.keys(v as object).length} keys` : String(v));
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => `${k}: ${n(x[k])} -> ${n(y[k])}`).sort().join("; ") || "-";
};
test.describe("G: the safe button and the acting button used on purpose, at rest", () => {
  test.use({ hasTouch: true });
  for (const r of ROUTE.filter((x) => x.elsewhere || x.id === "playground-withdraw"))
    for (const size of sizesOr(GSIZES[r.id] ?? []))
      for (const how of ["tap", "mouse"] as const)
        test(`G ${r.id} ${size} by ${how}`, async ({ page }, info) => {
          test.setTimeout(300_000);
          await r.setup(page, size);
          const press = (x: number, y: number) => (how === "tap" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
          const open = async () => {
            const max = await r.put(page, 0);
            for (let at = 0; at <= max + 1; at += 40) {
              await r.put(page, at);
              await frames(page, 2);
              const o = await boxOf(page, r.opener);
              if (!o || !o.pressable || o.disabled) continue;
              await press((o.left + o.right) / 2, (o.top + o.bottom) / 2);
              await expect(page.locator(r.acting)).toHaveCount(1);
              await frames(page, 12);
              await page.waitForTimeout(400);
              return o;
            }
            throw new Error("the control could not be pressed anywhere");
          };
          const buttons = () =>
            page.evaluate(([q, safe, acting]) => {
              const c = document.querySelector(q!)!;
              const a = document.querySelector<HTMLElement>(acting!)!;
              const s = safe === "other" ? c.parentElement!.querySelector<HTMLElement>("button:not(.cl-tool--danger)")! : [...c.querySelectorAll<HTMLElement>("button")].filter((x) => !x.matches(acting!))[0]!;
              const of = (e: HTMLElement) => {
                const b = e.getBoundingClientRect();
                const hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2);
                return { box: [b.left, b.top, b.right, b.bottom].map((n) => Math.round(n * 10) / 10), onTop: !!hit && (hit === e || e.contains(hit)), inWindow: b.top >= 0 && b.bottom <= window.innerHeight && b.left >= 0 && b.right <= window.innerWidth, text: (e.textContent ?? "").trim() };
              };
              return { acting: of(a), safe: of(s) };
            }, [r.confirm, r.safe, r.acting] as const);
          const before = shape(await authority(page));
          const stood = await standing(page).catch(() => null);
          // 1. The safe button.
          const o1 = await open();
          const b1 = await buttons();
          await press((b1.safe.box[0]! + b1.safe.box[2]!) / 2, (b1.safe.box[1]! + b1.safe.box[3]!) / 2);
          await page.waitForTimeout(600);
          const closed = (await page.locator(r.acting).count()) === 0;
          const afterSafe = shape(await authority(page));
          const cancelled = { closed, acted: await r.acted(page), record: delta(before, afterSafe) };
          if (!closed) await cancel(page, r);
          // 2. The acting button.
          await open();
          const b2 = await buttons();
          await press((b2.acting.box[0]! + b2.acting.box[2]!) / 2, (b2.acting.box[1]! + b2.acting.box[3]!) / 2);
          let acted = false;
          try {
            await expect.poll(() => r.acted(page), { timeout: 30_000 }).toBe(true);
            acted = true;
          } catch {
            acted = false;
          }
          if (acted && r.id.includes("restore")) await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 30_000 });
          await page.waitForTimeout(400);
          const after = shape(await authority(page));
          note({ p: "G", route: r.id, size, v: versionOf(info), how, pressed: [r1(o1.left), r1(o1.top), r1(o1.right), r1(o1.bottom)], atRest: b1, cancelled, againAtRest: b2, acted, record: delta(before, after), stood, stands: await standing(page).catch(() => null) });
          expect(b1.safe.onTop && b1.safe.inWindow, "the safe button can be pressed where it rests").toBe(true);
          expect(cancelled, "the safe button closes it and nothing is done").toEqual({ closed: true, acted: false, record: "-" });
          expect(b2.acting.onTop && b2.acting.inWindow, "the acting button can be pressed where it rests").toBe(true);
          expect(acted, "the acting button, pressed on purpose, acts").toBe(true);
        });
});
