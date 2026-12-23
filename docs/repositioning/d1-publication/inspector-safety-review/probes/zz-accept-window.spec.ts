/**
 * Inspector Interaction Safety acceptance review only (not part of any suite): IS-RL-6, the moment after the press.
 *
 * The reviewer's hazard map (zz-accept-is.spec.ts, part H) found that, where the version menu's item has no free column
 * (upright phones), the acting button stands under the pressed item for about one frame while the page settles, and then
 * comes to rest clear of it. This probe asks what that moment is worth:
 *
 *   W1  when it is, and how long: after one real press on the menu's item, 21 points of the item's box are hit-tested in
 *       a tight loop for 300 ms; the times at which the acting button is under any of them, from the first press's click.
 *   W2  whether a press can be delivered in it: a second press sent through the browser's input pipeline (CDP
 *       Input.dispatchMouseEvent / dispatchTouchEvent) at the same point, 0 to 100 ms after the first, held down for 0,
 *       40 or 80 ms. A listener at the window records where each event lands; a click that lands on the acting button
 *       is counted and stopped there, so the scan does not change the approval. Then the combination that landed most
 *       is sent for real, with nothing stopped: whether the approval was withdrawn or restored.
 *
 * ACCEPT_THROTTLE=4 slows the page's processor four times (CDP Emulation.setCPUThrottlingRate) for the presses.
 * ACCEPT_SIZES and ACCEPT_ROUTES narrow the cases. Every value is synthetic.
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

interface WRoute {
  id: string;
  which: "withdraw" | "restore";
  sizes: string[];
  tapSizes: string[];
  setup: (page: Page, size: string) => Promise<void>;
  acting: string;
  confirm: string;
  acted: (page: Page) => Promise<boolean>;
}
const WROUTES: WRoute[] = [
  { id: "menu-withdraw-sample", which: "withdraw", sizes: ["360x640", "390x844"], tapSizes: ["360x640"], setup: sampleApproval, acting: '[data-testid="withdraw-confirm-button"]', confirm: '[data-testid="withdraw-confirm"]', acted: withdrawnNow },
  { id: "menu-restore-sample", which: "restore", sizes: ["320x568", "375x548"], tapSizes: ["320x568"], setup: (p, s) => withdrawnFirst(p, sampleApproval, s), acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', acted: restoredNow },
  { id: "menu-restore-project", which: "restore", sizes: ["280x653", "360x640"], tapSizes: [], setup: (p, s) => withdrawnFirst(p, projectApproval, s), acting: '[data-testid="restore-confirm-button"]', confirm: '[data-testid="restore-confirm"]', acted: restoredNow },
].filter((r) => ROUTES.length === 0 || ROUTES.some((x) => r.id.startsWith(x))) as WRoute[];
const THROTTLE = Number(process.env.ACCEPT_THROTTLE ?? 1);
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
type B = { left: number; top: number; right: number; bottom: number };
const itemBox = (page: Page, which: string) =>
  page.evaluate((w) => {
    const r = document.querySelector(`[data-testid="version-${w}"]`)!.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }, which);
const closeConfirm = async (page: Page, r: WRoute) => {
  await page.evaluate(([q, acting]) => {
    const c = document.querySelector(q!);
    if (!c) return;
    [...c.querySelectorAll<HTMLElement>("button")].filter((x) => !x.matches(acting!))[0]?.click();
  }, [r.confirm, r.acting] as const);
  await expect(page.locator(r.acting)).toHaveCount(0);
};
/** W1's watch: from the click on the menu's item, which of 21 points of `box` the acting button is under, and when. */
const timeIt = (page: Page, box: B, r: WRoute) =>
  page.evaluate(([b, acting, which]) => {
    const pts: Array<[number, number]> = [];
    for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98]) for (const fy of [0.08, 0.5, 0.92]) pts.push([b.left + fx * (b.right - b.left), b.top + fy * (b.bottom - b.top)]);
    const w = { click: 0, shown: -1, first: -1, last: -1, hits: 0, ticks: 0, perPoint: pts.map(() => 0), rafs: [] as number[], spans: [] as Array<[number, number]> };
    (window as unknown as { __w1: typeof w }).__w1 = w;
    const ch = new MessageChannel();
    let open: number | null = null;
    ch.port1.onmessage = () => {
      const t = performance.now() - w.click;
      if (t > 300) {
        if (open !== null) w.spans.push([open, w.last]);
        return;
      }
      const a = document.querySelector(acting as string);
      w.ticks += 1;
      let any = false;
      if (a) {
        if (w.shown < 0) w.shown = t;
        pts.forEach(([x, y], i) => {
          const e = document.elementFromPoint(x, y);
          if (e && (e === a || a.contains(e))) {
            w.perPoint[i]! += 1;
            any = true;
          }
        });
      }
      if (any) {
        w.hits += 1;
        if (w.first < 0) w.first = t;
        w.last = t;
        if (open === null) open = t;
      } else if (open !== null) {
        w.spans.push([open, w.last]);
        open = null;
      }
      ch.port2.postMessage(0);
    };
    window.addEventListener(
      "click",
      (e) => {
        if (!(e.target as Element).closest(`[data-testid="version-${which}"]`)) return;
        w.click = performance.now();
        const raf = () => {
          const t = performance.now() - w.click;
          if (t > 300) return;
          w.rafs.push(Math.round(t * 10) / 10);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
        ch.port2.postMessage(0);
      },
      { capture: true, once: true },
    );
  }, [box, r.acting, r.which] as const);
const timed = (page: Page) => page.evaluate(() => (window as unknown as { __w1: { click: number; shown: number; first: number; last: number; hits: number; ticks: number; perPoint: number[]; rafs: number[]; spans: Array<[number, number]> } }).__w1);

/** W2's recorder, at the window (before the application's own listeners): where each event lands; a click on the acting button counted and, while `stop` is set, stopped. */
const record = (page: Page, r: WRoute) =>
  page.evaluate((acting) => {
    const w = { t0: 0, ev: [] as Array<{ type: string; t: number; on: string; acting: boolean; under: boolean }>, would: 0, stop: true, box: null as null | B };
    (window as unknown as { __w2: typeof w }).__w2 = w;
    const name = (e: Element | null) => (e ? (e.closest("[data-testid]")?.getAttribute("data-testid") ?? e.tagName.toLowerCase()) : "none");
    const is = (e: Element | null) => {
      const a = document.querySelector(acting);
      return !!a && !!e && (e === a || a.contains(e));
    };
    for (const type of ["pointerdown", "pointerup", "click"])
      window.addEventListener(
        type,
        (e) => {
          if (!e.isTrusted) return;
          const now = performance.now();
          const a = document.querySelector(acting)?.getBoundingClientRect();
          const b = w.box;
          const under = !!a && !!b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          const on = is(e.target as Element);
          if (type === "click" && !w.t0) w.t0 = now;
          w.ev.push({ type, t: now, on: name(e.target as Element), acting: on, under });
          if (type === "click" && on) {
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
const reset = (page: Page, box: B, stop: boolean) =>
  page.evaluate(([b, s]) => {
    const w = (window as unknown as { __w2: { t0: number; ev: unknown[]; would: number; stop: boolean; box: B | null } }).__w2;
    w.t0 = 0;
    w.ev = [];
    w.would = 0;
    w.stop = s as boolean;
    w.box = b as B;
  }, [box, stop] as const);
const recorded = (page: Page) =>
  page.evaluate(() => {
    const w = (window as unknown as { __w2: { t0: number; ev: Array<{ type: string; t: number; on: string; acting: boolean; under: boolean }>; would: number } }).__w2;
    return { would: w.would, ev: w.ev.map((e) => ({ ...e, t: Math.round((e.t - w.t0) * 10) / 10 })) };
  });

const DELAYS = [-1, 0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 33, 40, 50, 66, 100];
const HOLDS = [0, 40, 80];
for (const tap of [false, true])
  test.describe(tap ? "W: the moment after the press, emulated touch" : "W: the moment after the press, mouse", () => {
    test.use({ hasTouch: tap });
    for (const r of WROUTES)
      for (const size of sizesOr(tap ? r.tapSizes : r.sizes))
        test(`W ${r.id} ${size} ${tap ? "tap" : "mouse"}${THROTTLE > 1 ? ` processor slowed ${THROTTLE} times` : ""}: when the acting button passes under the pressed item, and whether a second press is delivered to it`, async ({ page }, info) => {
          test.setTimeout(900_000);
          await r.setup(page, size);
          const put = fromMenu(r.which);
          const cdp = await page.context().newCDPSession(page);
          // W1: when, and how long. Five single presses, at the processor's own speed and (if asked) slowed.
          const times: Array<Record<string, unknown>> = [];
          const perPoint = Array.from({ length: 21 }, () => 0);
          for (const rate of THROTTLE > 1 ? [1, THROTTLE] : [1])
            for (let i = 0; i < 5; i += 1) {
              await put(page, 0);
              await frames(page, 2);
              const box = await itemBox(page, r.which);
              await timeIt(page, box, r);
              await cdp.send("Emulation.setCPUThrottlingRate", { rate });
              await page.mouse.click((box.left + box.right) / 2, (box.top + box.bottom) / 2);
              await page.waitForTimeout(450 * rate);
              const t = await timed(page);
              await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
              t.perPoint.forEach((n, k) => (perPoint[k]! += n));
              times.push({ rate, shown: r1(t.shown), first: r1(t.first), last: r1(t.last), spans: t.spans.map(([a, b]) => [r1(a), r1(b)]), hits: t.hits, ticks: t.ticks, rafs: t.rafs.slice(0, 8) });
              await closeConfirm(page, r);
            }
          // The point of the item the acting button was under most.
          const best = perPoint.indexOf(Math.max(...perPoint));
          const fx = [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98][Math.floor(best / 3)]!;
          const fy = [0.08, 0.5, 0.92][best % 3]!;
          // W2: a second press through the input pipeline.
          await record(page, r);
          const mouse = (type: "mousePressed" | "mouseReleased", x: number, y: number, clickCount: number) => cdp.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount });
          const touch = (type: "touchStart" | "touchEnd", x: number, y: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchStart" ? [{ x, y }] : [] });
          const down = (x: number, y: number, n: number) => (tap ? touch("touchStart", x, y) : mouse("mousePressed", x, y, n));
          const up = (x: number, y: number, n: number) => (tap ? touch("touchEnd", x, y) : mouse("mouseReleased", x, y, n));
          const trial = async (delay: number, hold: number, stop: boolean) => {
            await put(page, 0);
            await frames(page, 2);
            const box = await itemBox(page, r.which);
            const x = box.left + fx * (box.right - box.left);
            const y = box.top + fy * (box.bottom - box.top);
            await reset(page, box, stop);
            if (!tap) await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
            await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
            if (delay < 0) {
              // All four at once: nothing waits for an answer.
              const all = [down(x, y, 1), up(x, y, 1), down(x, y, 2)];
              if (hold) await sleep(hold);
              all.push(up(x, y, 2));
              await Promise.all(all);
            } else {
              await down(x, y, 1);
              await up(x, y, 1);
              if (delay) await sleep(delay);
              const d = down(x, y, 2);
              if (hold) await sleep(hold);
              await d;
              await up(x, y, 2);
            }
            await page.waitForTimeout(300 * THROTTLE);
            await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
            const got = await recorded(page);
            const downs = got.ev.filter((e) => e.type === "pointerdown");
            const clicks = got.ev.filter((e) => e.type === "click");
            const second = downs[1];
            const acted = stop ? false : await r.acted(page);
            const out = { delay, hold, gap: second?.t ?? null, downOn: second?.on ?? null, downOnActing: second?.acting ?? false, underAtDown: second?.under ?? false, clickOn: clicks[1]?.on ?? null, clickOnActing: clicks[1]?.acting ?? false, would: got.would, acted };
            if (!acted && (await page.locator(r.acting).count()) > 0) await closeConfirm(page, r);
            return out;
          };
          const scan: Array<Awaited<ReturnType<typeof trial>>> = [];
          for (const hold of HOLDS) for (const delay of DELAYS) for (let n = 0; n < 2; n += 1) scan.push(await trial(delay, hold, true));
          // For real: the combination whose click landed on the acting button most, up to six times, nothing stopped.
          const landed = scan.filter((s) => s.would > 0);
          const real: Array<Awaited<ReturnType<typeof trial>>> = [];
          if (landed.length) {
            const by = new Map<string, number>();
            for (const s of landed) by.set(`${s.delay},${s.hold}`, (by.get(`${s.delay},${s.hold}`) ?? 0) + 1);
            const [delay, hold] = [...by.entries()].sort((a, b) => b[1] - a[1])[0]![0].split(",").map(Number) as [number, number];
            for (let n = 0; n < 6; n += 1) {
              const t = await trial(delay, hold, false);
              real.push(t);
              if (t.acted) break;
            }
          }
          note({ p: "W", route: r.id, size, how: tap ? "tap" : "mouse", v: versionOf(info), throttle: THROTTLE, point: [fx, fy], pointsUnder: perPoint.filter((n) => n > 0).length, times, scan, landed: landed.length, real });
        });
  });
