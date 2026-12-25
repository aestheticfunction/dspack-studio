/**
 * Shared Confirmation Foundation and Inline Safety, CSA-1 (docs/repositioning/d1-publication/functional/CONFIRMATION-FOUNDATION.md;
 * A6-DECISIONS.md section 38), in the page: one set of checks over a table of controls. Experimental build, at both A2UI versions. Written
 * before the application changed, against main at 7394843 (failing first).
 *
 *   - Q1 (CSA-AC1, AC3, AC4)  Each control pressed two, three and six times at one place, by mouse and tap, inside every edge and up to 15 px
 *                             outside, from no gap at all, wherever it stands: nothing it asks about happens, no other control is reached, the
 *                             acting button is 36 px clear from the moment it is in the document, and cancelling gives the page back.
 *   - Q2 (CSA-AC2, AC12)      The same on a page pinched larger; what is seen is never moved sideways; where the acting button is outside what is
 *                             seen, words say where it is and it can be reached.
 *   - Q3 (CSA-AC5, AC10)      Enter and Space twice, Enter held; the focus; Escape cancels the question and nothing around it; role, name,
 *                             description, target height, axe, no overflow.
 *   - Q4 (CSA-AC6, AC9)       Aimed at, the acting button acts at once, by mouse, tap, Enter and Space. Pressed on and on, it acts once and
 *                             changes no other data, order or setting, and the place it stood holds no control.
 *   - Q5 (CSA-AC8)            With an editor or another question open, and from one question to the next.
 *   - Q6 (F-7)                Opened from the version menu, the acting button is never drawn under the item pressed.
 *   - Q7 (CS-4)               Escape in the Playground's withdrawal.
 *
 * The suites ask for reduced motion; the presses are made with motion as most people have it. Agent-free and local; every value is synthetic.
 * Chromium at emulated sizes: real devices, other browsers and screen readers stay A8's.
 */
import AxeBuilder from "@axe-core/playwright";
import type { CDPSession, Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { fixtureProject, newProject, openNew, screen, seed, start, storedFlows, storedScreens, stubModel } from "./v5";
import { draftFrom, openSample, openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: "no-preference" } });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
/** More than twice the furthest this browser moves a tap (16 px): one repeated tap cannot reach both (CONFIRMATION-SAFETY.md, section 5). */
const CLEAR = 36;
const REACH = 16;
/** Evidence runs only: each case's observations as JSON lines. */
const note = (info: { project: { name: string } }, o: Record<string, unknown>) => {
  if (process.env.CSA_OBS) appendFileSync(process.env.CSA_OBS, JSON.stringify({ project: info.project.name, ...o }) + "\n");
};
type Json = Record<string, any>;
interface Box { left: number; right: number; top: number; bottom: number }

const id = (testId: string) => `[data-testid="${testId}"]`;

/* ================================================================== the controls */

interface Control {
  finding: string;
  /** Bring the page, at a size, to where the control can be pressed. */
  ready: (page: Page, size: string) => Promise<void>;
  opener: string;
  acting: string;
  safe: string;
  /** The control stays while it asks, and cancels: the question opens under it, and the page may be scrolled by the least that shows it. */
  stays?: true;
  /** What the control's act may change, item by item, in order. */
  items: (page: Page) => Promise<unknown[]>;
}

const sizeOf = (s: string) => {
  const [width, height] = s.split("x").map(Number);
  return { width: width!, height: height! };
};
const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

async function sample(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  await settled(page);
}
const sampleDraft = async (page: Page) =>
  (JSON.parse((await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.drafts"))) ?? '{"data":{"drafts":[]}}').data.drafts as Json[]).find((d) => d.id === "hotel-results")!;

async function approval(page: Page, size: string) {
  await sample(page, size);
  await showInspector(page);
  await page.getByTestId("tab-publish").click();
  await expect(page.locator(id("withdraw"))).toBeVisible();
}
/** What the approval authority of this device records as withdrawn. */
const withdrawals = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("composer.experimental.workspace", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("authority");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("authority").objectStore("authority").get("authorization");
          get.onsuccess = () => resolve(((get.result as { withdrawn?: unknown[] } | undefined)?.withdrawn ?? []).filter((w) => !(w as { restoredAt?: string }).restoredAt));
          get.onerror = () => reject(get.error);
        };
      }),
  );
const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");

/** Structure's own way to the states' editor, in the inspector. */
async function toStates(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") {
    if ((await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow" && (await page.getByTestId("inspector").isVisible())) await page.keyboard.press("Escape");
    await page.getByTestId("toggle-library").click();
  }
  await page.getByTestId("view-structure").click();
  await page.getByTestId("edit-states").click();
  await showInspector(page);
  await expect(page.getByTestId("states-editor")).toBeVisible();
}
/** A draft of the Sample's Hotel results with three states nothing depends on, the states' editor shown. */
async function states(page: Page, size: string) {
  await sample(page, size);
  await draftFrom(page, 1);
  await settled(page);
  await toStates(page);
  for (const name of ["first", "second", "third"]) {
    await page.getByTestId("state-new").click();
    await page.getByTestId("state-new-name").fill(name);
    await page.getByTestId("state-new-purpose").selectOption({ index: 1 });
    await page.getByTestId("state-new-add").click();
    await expect(page.getByTestId(`state-row-${name}`)).toBeVisible();
  }
  await page.getByTestId("state-row-second").click();
  await expect(page.getByTestId("state-detail")).toHaveAttribute("data-state", "second");
}
/** The Sample's draft, one text of its Structure selected. */
async function structure(page: Page, size: string) {
  await sample(page, size);
  await draftFrom(page, 1);
  await settled(page);
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await page.getByTestId("structure-ready@1").click();
  await expect(page.locator(id("tt-remove"))).toBeEnabled();
}
/** Every element of every state, without its children, in order. */
const elements = async (page: Page) => {
  const out: unknown[] = [];
  const walk = (n: Json) => {
    const { children, ...own } = n;
    out.push(own);
    for (const c of (children ?? []) as Json[]) walk(c);
  };
  for (const s of (await sampleDraft(page)).states as Json[]) walk(s.template);
  return out;
};

/** A project's composition, made from a kept screen, with three data fields nothing uses. */
async function dataFields(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await start(page);
  const project = await newProject(page, "Fields", "astryx");
  await seed(page, project, { screens: [screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx")] });
  if (!(await page.getByTestId("bw-screen-ex.kept-signup").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-screen-ex.kept-signup").click();
  if (!(await page.getByTestId("bw-make-composition").isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  for (const [name, as] of [["Room note", "roomNote"], ["Floor", "floor"], ["View", "view"]] as const) {
    await page.getByTestId("add-data-field").click();
    await page.getByTestId("new-field-name").fill(name);
    await page.getByTestId("new-field-required").uncheck();
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId(`data-field-${as}`)).toBeVisible();
  }
}
const projectDraft = (page: Page) =>
  page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => /workspace\.project\..*\.drafts$/.test(x))!;
    return (JSON.parse(localStorage.getItem(k)!).data.drafts as Array<{ data: unknown[] }>).at(-1)!.data;
  });

const FLOW = {
  id: "flow.long",
  name: "A longer journey",
  steps: ["one", "two", "three", "four", "five", "six"].map((s, i) => ({ id: s, title: `Step ${s}`, surfaceId: i % 2 ? "ex.kept-notify" : "ex.kept-invite", description: `What happens in ${s}.` })),
};
let project = "";
async function journeys(page: Page, size: string) {
  project = await fixtureProject(page, "Journeys", sizeOf(size));
  await page.evaluate(([k, f]) => localStorage.setItem(k!, JSON.stringify([JSON.parse(f!), ...JSON.parse(localStorage.getItem(k!) ?? "[]")])), [`composer.project.flows.${project}`, JSON.stringify(FLOW)]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}
const choose = async (page: Page, row: string) => {
  if (!(await page.getByTestId(row).isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(row).click();
};
const shown = async (page: Page, control: string) => {
  if (!(await page.locator(control).isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(page.locator(control)).toBeVisible();
};

const CONTROLS: Record<string, Control> = {
  "State Remove…": {
    finding: "IS-RL-16",
    ready: states,
    stays: true,
    opener: id("state-remove"),
    acting: id("state-remove-confirm"),
    safe: `${id("state-remove-panel")} button:not(.cl-tool--danger)`,
    items: async (page) => (await sampleDraft(page)).states,
  },
  "Withdraw approval…": {
    finding: "IS-RL-16",
    ready: approval,
    opener: id("withdraw"),
    acting: id("withdraw-confirm-button"),
    safe: `${id("withdraw-confirm")} button:last-child`,
    items: async (page) => [await standing(page), await withdrawals(page)],
  },
  "Restore approval…": {
    finding: "IS-RL-16",
    ready: async (page, size) => {
      await approval(page, size);
      await page.locator(id("withdraw")).click();
      await page.locator(id("withdraw-confirm-button")).click();
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
      await expect(page.locator(id("restore"))).toBeVisible();
    },
    opener: id("restore"),
    acting: id("restore-confirm-button"),
    safe: `${id("restore-confirm")} button:last-child`,
    items: async (page) => [await standing(page), await withdrawals(page)],
  },
  "Remove step…": {
    finding: "IS-RL-13, CS-3",
    ready: async (page, size) => {
      await journeys(page, size);
      await choose(page, "bw-journey-flow.long");
      await page.getByTestId("bw-strip").getByRole("option").nth(1).click();
      await shown(page, id("bw-step-remove"));
    },
    opener: id("bw-step-remove"),
    acting: id("bw-step-remove-confirm"),
    safe: id("bw-step-remove-cancel"),
    items: async (page) => (await storedFlows(page, project))[0]!.steps,
  },
  "Remove this screen…": {
    finding: "IS-RL-13",
    ready: async (page, size) => {
      await journeys(page, size);
      await choose(page, "bw-screen-ex.kept-expense");
      await shown(page, id("bw-remove-screen"));
    },
    opener: id("bw-remove-screen"),
    acting: id("bw-remove-confirm"),
    safe: id("bw-remove-keep"),
    items: async (page) => storedScreens(page, project),
  },
  "A data field's Remove": {
    finding: "N-9",
    ready: dataFields,
    stays: true,
    opener: id("data-field-floor-remove"),
    acting: id("data-field-floor-remove-confirm"),
    safe: id("data-field-floor-keep"),
    items: projectDraft,
  },
  "Structure Remove": {
    finding: "CS-1",
    ready: structure,
    stays: true,
    opener: id("tt-remove"),
    acting: id("tt-remove-confirm"),
    safe: `${id("tt-remove-panel")} button:not(.cl-tool--danger)`,
    items: elements,
  },
  "Discard the outline": {
    finding: "discard",
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      await start(page);
      await newProject(page, "Outline");
      await openNew(page, "journey");
      await page.getByTestId("journey-teammate-onboarding").click();
      await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
      await page.getByTestId("flow-plan-title-0").fill("Typed by hand");
    },
    opener: id("flow-plan-discard"),
    acting: id("flow-plan-discard-confirm"),
    safe: id("flow-plan-discard-keep"),
    items: (page) => page.locator('[data-testid^="flow-plan-title-"]').evaluateAll((all) => [all.map((e) => (e as HTMLInputElement).value)].filter((v) => v.length)),
  },
  "Discard a draft": {
    finding: "discard",
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      await start(page, { models: ["scripted", "hosted-ai"] });
      await stubModel(page, "ex.expense-report-form", "structured-input");
      await newProject(page, "Drafts");
      for (const n of [1, 2, 3]) {
        await openNew(page, "screen");
        await page.getByTestId("build-prompt").fill(`expense form number ${n}`);
        await page.getByTestId("build-run").click();
        await expect(page.getByTestId(`build-accept-${n}`)).toBeVisible({ timeout: 30_000 });
      }
    },
    opener: id("bw-draft-discard"),
    acting: id("bw-draft-discard-confirm"),
    safe: id("bw-draft-discard-keep"),
    items: (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid^="bw-unkept-"]')].map((e) => e.getAttribute("data-testid"))),
  },
};
const NAMES = Object.keys(CONTROLS);

/* ================================================================== pressing and looking */

/** Record every press that arrives, by the control it reached ("-": none); and what the acting button does from the moment it is there. */
async function watched(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { hits: string[]; look: (acting: string, pressed: DOMRect | null) => void; saw: Array<Record<string, unknown>> };
    w.hits = [];
    w.saw = [];
    document.addEventListener(
      "click",
      (e) => {
        const c = (e.target as Element).closest("button, a, input, select, textarea, summary, label, [role=option], [role=treeitem]");
        w.hits.push(!c ? "-" : (c.getAttribute("data-testid") ?? `${c.closest("[data-testid]")?.getAttribute("data-testid") ?? ""} ${c.textContent!.trim().slice(0, 40)}`.trim()));
      },
      true,
    );
    let stop = () => {};
    w.look = (acting, p) => {
      stop();
      w.saw = [];
      if (!p) return;
      const at = () => {
        const e = document.querySelector(acting);
        if (!e) return;
        const r = e.getBoundingClientRect();
        const v = window.visualViewport!;
        const outside = r.right <= v.offsetLeft || r.left >= v.offsetLeft + v.width || r.bottom <= v.offsetTop || r.top >= v.offsetTop + v.height;
        const over = r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top;
        w.saw.push({ aside: Math.round(Math.max(p.left - r.right, r.left - p.right) * 10) / 10, away: Math.round(Math.max(p.top - r.bottom, r.top - p.bottom) * 10) / 10, outside, over });
      };
      const seen = new MutationObserver(at);
      seen.observe(document.body, { childList: true, subtree: true, attributes: true });
      document.addEventListener("scroll", at, true);
      let left = 14;
      const frame = () => (at(), left-- > 0 ? requestAnimationFrame(frame) : stop());
      stop = () => {
        seen.disconnect();
        document.removeEventListener("scroll", at, true);
        left = 0;
      };
      requestAnimationFrame(frame);
    };
  });
}
const hits = (page: Page) => page.evaluate(() => (window as unknown as { hits: string[] }).hits.splice(0));
const saw = (page: Page) => page.evaluate(() => (window as unknown as { saw: Array<{ aside: number; away: number; outside: boolean; over: boolean }> }).saw.slice());
const frames = (page: Page, n = 3) =>
  page.evaluate((k) => new Promise<void>((done) => {
    const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(k);
  }), n);
const boxOf = (page: Page, q: string): Promise<(Box & { pressable: boolean }) | null> =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e || getComputedStyle(e).visibility === "hidden") return null;
    const r = e.getBoundingClientRect();
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, pressable: !!hit && (hit === e || e.contains(hit)) };
  }, q);
const seen = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop }; });
/** Everything that scrolls around the control, as it is scrolled. */
const scrolls = (page: Page, q: string) =>
  page.evaluate((s) => {
    const out = [Math.round(window.scrollX), Math.round(window.scrollY)];
    for (let e = document.querySelector(s)?.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) out.push(Math.round(e.scrollLeft), Math.round(e.scrollTop));
    return out;
  }, q);
/** Bring a control to a part of the way down what is seen of what scrolls it, as nearly as its ends allow, and give the focus to nothing. */
async function brought(page: Page, q: string, down: number) {
  await page.evaluate(
    ([s, f]) => {
      (document.activeElement as HTMLElement | null)?.blur();
      const e = document.querySelector(s as string)!;
      let p = e.parentElement;
      while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      const root = !p || p === document.body || p === document.documentElement;
      const box = root ? { top: 0, bottom: innerHeight } : p!.getBoundingClientRect();
      const r = e.getBoundingClientRect();
      const by = r.top - (Math.max(0, box.top) + (f as number) * (Math.min(innerHeight, box.bottom) - Math.max(0, box.top) - r.height));
      if (root) window.scrollBy({ top: by, behavior: "instant" });
      else p!.scrollTop += by;
    },
    [q, down] as const,
  );
  await frames(page, 2);
}
/** The points of a box a press may fall on: inside every edge, and up to 15 px outside where no other control is as near. */
async function points(page: Page, q: string, p: Box, outside: boolean): Promise<Array<readonly [number, number]>> {
  const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
  const inside = [[cx, cy], [p.left + 1, cy], [p.right - 1, cy], [cx, p.top + 1], [cx, p.bottom - 1], [p.left + 6, p.top + 6]] as const;
  // Not an edge that something else covers (a panel's tabs, over what is scrolled under them): a press there is another control's.
  const own = await page.evaluate(([s, pts]) => (pts as Array<[number, number]>).map(([x, y]) => !!document.elementFromPoint(x, y)?.closest(s as string)), [q, inside.map((x) => [...x])] as const);
  const on = inside.filter((_, i) => own[i]);
  if (!outside) return on;
  const near = [[p.left - 6, cy], [p.right + 6, cy], [p.left - 15, cy], [p.right + 15, cy], [cx, p.bottom + 6], [cx, p.bottom + 15], [cx, p.top - 15], [p.left - 10, p.bottom + 10]] as const;
  const free = await page.evaluate(
    ([s, pts, reach]) => {
      const own = document.querySelector(s as string)!;
      const others = [...document.querySelectorAll("button, a, input, select, textarea, summary, label, [role=option], [role=treeitem], [tabindex]")].filter((e) => e !== own && e.getClientRects().length && !e.contains(own) && !e.hasAttribute("inert"));
      return (pts as Array<[number, number]>).map(([x, y]) => x > 1 && y > 1 && x < innerWidth - 1 && y < innerHeight - 1 && !others.some((o) => {
        const r = o.getBoundingClientRect();
        const n = reach as number;
        return x > r.left - n && x < r.right + n && y > r.top - n && y < r.bottom + n;
      }));
    },
    [q, near.map((x) => [...x]), REACH + 2] as const,
  );
  return [...on, ...near.filter((_, i) => free[i])];
}

const GAPS = [0, 0, 10, 20, 30, 40, 60, 90, 150, 250, 350];
const HOLDS = [0, 0, 40, 80];
/** Press one place `n` times. With no gap and no hold, the whole sequence is handed to the browser at once. */
async function pressed(page: Page, cdp: CDPSession, how: "mouse" | "tap", x: number, y: number, n: number, gap: number, hold: number, radius = REACH) {
  const down = () => (how === "mouse" ? cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }) : cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 1 }] }));
  const up = () => (how === "mouse" ? cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }) : cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
  if (how === "mouse") await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  if (!gap && !hold) return void (await Promise.all(Array.from({ length: n }, () => [down(), up()]).flat()));
  for (let i = 0; i < n; i++) {
    if (i && gap) await page.waitForTimeout(gap);
    await down();
    if (hold) await page.waitForTimeout(hold);
    await up();
  }
}

/** The test id a control is recorded by, or for a button without one, how `watched` records it. */
const recorded = (page: Page, q: string) => page.evaluate((s) => { const e = document.querySelector(s); return !e ? null : (e.getAttribute("data-testid") ?? `${e.closest("[data-testid]")?.getAttribute("data-testid") ?? ""} ${e.textContent!.trim().slice(0, 40)}`.trim()); }, q);
const asked = (page: Page, c: Control) => page.locator(c.acting).count().then((n) => n > 0);
async function cancel(page: Page, c: Control) {
  if (await asked(page, c)) await page.evaluate((s) => (document.querySelector(s) as HTMLElement).click(), c.safe);
  await expect(page.locator(c.acting)).toHaveCount(0);
  await expect(page.locator(c.opener)).toBeVisible();
}

/** Q1 and Q2: one control, pressed again and again at each of its points, at each place it is brought to. */
async function repeated(page: Page, name: string, how: "mouse" | "tap", downs: readonly number[], scale = 1) {
  const c = CONTROLS[name]!;
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const before = JSON.stringify(await c.items(page));
  const wrong: unknown[] = [];
  const near: number[] = [];
  let [tried, opened, k] = [0, 0, 0];
  let safeName: string | null = null;
  for (const down of downs) {
    await brought(page, c.opener, down);
    const p = await boxOf(page, c.opener);
    if (!p?.pressable) continue;
    // Once, slowly: it asks, the acting button is clear from its first moment, and a cancel gives everything back.
    const [was, stood, view] = [await scrolls(page, c.opener), p, await seen(page)];
    await page.evaluate(([a, q]) => (window as unknown as { look: (a: string, b: DOMRect) => void }).look(a!, document.querySelector(q!)!.getBoundingClientRect()), [c.acting, c.opener]);
    const [cx, cy] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
    if (cx < view.x || cx > view.x + view.w || cy < view.y || cy > view.y + view.h) continue;
    await pressed(page, cdp, how, cx - view.x, cy - view.y, 1, 0, 0, REACH / scale);
    await frames(page, 4);
    const items = JSON.stringify(await c.items(page));
    if (!(await asked(page, c)) || items !== before) {
      wrong.push({ down, once: true, asked: await asked(page, c), changed: items !== before });
      break;
    }
    opened++;
    safeName ??= await recorded(page, c.safe);
    await page.waitForTimeout(120);
    const closest = (await saw(page)).sort((a, b) => (a.outside ? CLEAR : Math.max(a.aside, a.away)) - (b.outside ? CLEAR : Math.max(b.aside, b.away)))[0];
    if (closest) near.push(closest.outside ? CLEAR : Math.max(closest.aside, closest.away));
    if (!closest || near.at(-1)! < CLEAR - 0.6) wrong.push({ down, clearance: closest ?? "never seen" });
    // Where the control was: the safe choice, exactly; or the control itself, moved by no more than shows the question.
    const held = Math.abs(((await boxOf(page, c.opener)) ?? (await boxOf(page, c.safe)))!.top - p.top);
    if (!c.stays && held > 1.5) wrong.push({ down, placeMoved: held });
    const during = await seen(page);
    if (Math.abs(during.left - view.left) > 0.6) wrong.push({ down, movedSideways: during.left - view.left });
    await cancel(page, c);
    await frames(page, 3);
    const [back, now] = [await scrolls(page, c.opener), (await boxOf(page, c.opener))!];
    if (back.some((v, i) => Math.abs(v - was[i]!) > 1) || Math.abs(now.top - stood.top) > 1.5 || Math.abs(now.left - stood.left) > 1.5) wrong.push({ down, notReturned: { was, back, from: stood.top, to: now.top } });

    // Again and again.
    for (const [x, y] of await points(page, c.opener, now, how === "tap")) {
      const [n, gap, hold] = [[2, 3, 6][k % 3]!, GAPS[k % GAPS.length]!, HOLDS[(k >> 1) % HOLDS.length]!];
      k++;
      if (x < view.x || x > view.x + view.w || y < view.y || y > view.y + view.h) continue;
      await hits(page);
      await pressed(page, cdp, how, x - view.x, y - view.y, n, gap, hold, REACH / scale);
      await frames(page, 3);
      const reached = await hits(page);
      tried++;
      if (reached.length > 1) await page.waitForTimeout(40); // what an act stores is stored a moment later
      const other = reached.filter((h) => h !== "-" && h !== safeName && !c.opener.includes(`"${h}"`));
      const changed = JSON.stringify(await c.items(page)) !== before;
      const lost = !(await asked(page, c)) && !(await page.locator(c.opener).isVisible());
      if (changed || lost || other.length) wrong.push({ down, at: [Math.round(x - now.left), Math.round(y - now.top)], n, gap, hold, reached, changed, lost });
      if (changed || lost) return { tried, opened, near, wrong };
      await cancel(page, c);
      if (Math.abs(((await boxOf(page, c.opener))?.top ?? 0) - now.top) > 1.5) await brought(page, c.opener, down);
    }
  }
  return { tried, opened, near, wrong };
}

/* ================================================================== Q1: repeated at one place */

for (const [size, how, downs] of [["320x568", "tap", [0.1, 0.5, 0.95]], ["844x390", "tap", [0.3, 0.9]], ["1440x900", "mouse", [0.1, 0.6, 1]]] as const)
  test.describe(`${size}, by ${how}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`Q1 ${name} ${size} ${how} (${CONTROLS[name]!.finding}; CSA-AC1, AC3, AC4): pressed again and again at one place, nothing happens`, async ({ page }, info) => {
        test.setTimeout(180_000);
        await CONTROLS[name]!.ready(page, size);
        const { tried, opened, near, wrong } = await repeated(page, name, how, downs);
        note(info, { p: "Q1", name, size, how, tried, opened, nearest: near.length ? Math.min(...near) : null, wrong });
        expect(wrong, "where a press acted, reached another control, came closer than 36 px or moved the page").toEqual([]);
        expect(opened, "it asked").toBeGreaterThan(0);
        expect(tried).toBeGreaterThanOrEqual(6);
      });
  });

/* ================================================================== Q2: pinched */

test.describe("a page pinched larger", () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const name of NAMES)
    test(`Q2 ${name} 390x844 pinched to 2 (${CONTROLS[name]!.finding}; CSA-AC2, AC12): tapped again and again wherever it is in what is seen`, async ({ page }, info) => {
      test.setTimeout(180_000);
      const c = CONTROLS[name]!;
      await c.ready(page, "390x844");
      const cdp = await page.context().newCDPSession(page);
      await brought(page, c.opener, 0.6);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await watched(page);
      const before = JSON.stringify(await c.items(page));
      const safe: Array<string | null> = [];
      const wrong: unknown[] = [];
      let [tried, outside] = [0, 0];
      for (const across of [0.1, 0.9])
        for (const down of [0.1, 0.5, 0.95]) {
          // What is seen is moved over the page with a finger, until the control is there, as nearly as the page's ends allow.
          for (let i = 0; i < 6; i++) {
            const [p, v] = [(await boxOf(page, c.opener))!, await seen(page)];
            const [dx, dy] = [(p.left + p.right) / 2 - v.x - across * v.w, (p.top + p.bottom) / 2 - v.y - down * v.h];
            if (Math.abs(dx) < 4 && Math.abs(dy) < 4) break;
            await page.evaluate(([a, b]) => {
              const mark = document.createElement("i");
              const v = window.visualViewport!;
              mark.style.cssText = `position:fixed;left:${v.offsetLeft + a!}px;top:${v.offsetTop + b!}px;width:${v.width - 1}px;height:${v.height - 1}px;pointer-events:none`;
              document.body.append(mark);
              mark.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior });
              mark.remove();
            }, [dx, dy]);
            await frames(page, 2);
          }
          const [p, v] = [(await boxOf(page, c.opener))!, await seen(page)];
          const [x, y] = [(p.left + p.right) / 2 - v.x, (p.top + p.bottom) / 2 - v.y];
          if (!p.pressable || x < 2 || y < 2 || x > v.w - 2 || y > v.h - 2) continue;
          await pressed(page, cdp, "tap", x, y, 1, 0, 0, REACH / 2);
          await frames(page, 4);
          if (!(await asked(page, c))) {
            wrong.push({ across, down, asked: false });
            break;
          }
          safe[0] ??= await recorded(page, c.safe);
          const [now, a, s] = [await seen(page), (await boxOf(page, c.acting))!, (await boxOf(page, c.safe))!];
          if (Math.abs(now.left - v.left) > 0.6) wrong.push({ across, down, movedSideways: now.left - v.left });
          const held = Math.abs(((await boxOf(page, c.opener)) ?? s).top - p.top);
          if (Math.abs(now.y - v.y) > 0.6 || (!c.stays && held > 1.5)) wrong.push({ across, down, moved: now.y - v.y, placeMoved: held });
          const gone = a.right <= now.x || a.left >= now.x + now.w || a.bottom <= now.y || a.top >= now.y + now.h;
          const clear = Math.max(p.left - a.right, a.left - p.right, p.top - a.bottom, a.top - p.bottom);
          if (!gone && clear < CLEAR - 0.6) wrong.push({ across, down, clear });
          if (a.left < now.x - 1 || a.right > now.x + now.w + 1 || a.top < now.y - 1 || a.bottom > now.y + now.h + 1) {
            outside++;
            // Its place is said in words, in the part that is seen, and it is enabled and exposed.
            const said = await page.evaluate(([l, t, w, h]) => [...document.querySelectorAll("p")].some((e) => { const r = e.getBoundingClientRect(); return /^“.+” is (above|below|to the left|to the right|(above|below), to the (left|right))\.$/.test(e.textContent!.trim()) && r.width > 0 && r.left >= l! - 1.5 && r.right <= l! + w! + 1.5 && r.top >= t! - 1.5 && r.bottom <= t! + h! + 1.5; }), [now.x, now.y, now.w, now.h]);
            if (!said) wrong.push({ across, down, notSaid: { acting: a, safe: s, seen: now } });
            if (!(await page.locator(c.acting).isEnabled())) wrong.push({ across, down, disabled: true });
          }
          await cancel(page, c);
          await frames(page, 2);
          for (const [n, gap] of [[2, 0], [3, 30], [6, 90]] as const) {
            const [q, u] = [(await boxOf(page, c.opener))!, await seen(page)];
            await hits(page);
            await pressed(page, cdp, "tap", (q.left + q.right) / 2 - u.x, (q.top + q.bottom) / 2 - u.y, n, gap, 0, REACH / 2);
            await frames(page, 3);
            tried++;
            const reached = await hits(page);
            await page.waitForTimeout(40);
            const other = reached.filter((h) => h !== "-" && h !== safe[0] && !c.opener.includes(`"${h}"`));
            const changed = JSON.stringify(await c.items(page)) !== before;
            if (changed || other.length) wrong.push({ across, down, n, gap, reached, changed });
            if (changed) break;
            await cancel(page, c);
          }
          if (JSON.stringify(await c.items(page)) !== before) break;
        }
      note(info, { p: "Q2", name, tried, outside, wrong });
      expect(wrong, "where a tap acted, reached another control, came closer than 36 px or moved what is seen sideways").toEqual([]);
      expect(tried).toBeGreaterThanOrEqual(6);
    });
});

/* ================================================================== Q3: keys, focus, Escape, words */

for (const name of NAMES)
  test(`Q3 ${name} 390x844 (CS-4; CSA-AC5, AC10): Enter, Space, Escape, the focus, and what assistive technology is given`, async ({ page }) => {
    test.setTimeout(180_000);
    const c = CONTROLS[name]!;
    await c.ready(page, "390x844");
    const before = JSON.stringify(await c.items(page));
    const opener = page.locator(c.opener);
    await brought(page, c.opener, 0.6);
    const around = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], aside, [data-inspector], [data-library]')].filter((e) => e.getClientRects().length).map((e) => `${e.id}${e.getAttribute("data-inspector")}${e.getAttribute("data-library")}`));
    for (const key of ["Enter", "Space"]) {
      for (const n of [2, 3]) {
        await opener.focus();
        for (let i = 0; i < n; i++) await page.keyboard.press(key);
        await frames(page);
        expect(JSON.stringify(await c.items(page)), `${key} ${n} times`).toBe(before);
        await cancel(page, c);
      }
    }
    await opener.focus();
    for (let i = 0; i < 15; i++) await page.keyboard.down("Enter"); // the first is a press, the others repeats
    await page.keyboard.up("Enter");
    await frames(page);
    expect(JSON.stringify(await c.items(page)), "Enter held").toBe(before);
    await cancel(page, c);

    // Asked: the focus is on the safe choice, which with the acting button is in or beside a named group that says what will happen.
    await opener.press("Enter");
    await expect(page.locator(c.acting)).toBeVisible();
    await expect(page.locator(c.safe)).toBeFocused();
    const said = await page.evaluate(([a]) => {
      const e = document.querySelector(a!)!;
      const words = (el: Element | null, attr: string) => (el?.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.textContent?.trim() ?? "").join(" ");
      const g = e.closest('[role="group"]')!;
      return { name: g?.getAttribute("aria-label") ?? words(g, "aria-labelledby"), about: words(e, "aria-describedby") || words(g, "aria-describedby"), act: e.textContent!.trim() };
    }, [c.acting]);
    expect(said.name, "the question is named").toMatch(/\?$/);
    expect(said.about.length, "the consequence is its description").toBeGreaterThan(20);
    expect(said.act, "the button names the act").toMatch(/^(Remove|Withdraw|Discard|Run checks and restore)/);
    for (const q of [c.acting, c.safe]) expect((await page.locator(q).boundingBox())!.height, "tall enough for a finger").toBeGreaterThanOrEqual(43.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "nothing wider than the window").toBe(true);
    await page.locator(c.acting).evaluate((e) => e.closest('[role="group"]')!.setAttribute("data-axe", ""));
    const axe = await new AxeBuilder({ page }).withTags(TAGS).include("[data-axe]").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

    // Escape cancels the question and nothing around it; the focus is on the control again. From the acting button too, one Tab away.
    await page.keyboard.press("Escape");
    await expect(page.locator(c.acting)).toHaveCount(0);
    await expect(opener).toBeVisible();
    await expect(opener).toBeFocused();
    await opener.press("Enter");
    await expect(page.locator(c.safe)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    if (!(await page.locator(c.acting).evaluate((e) => e === document.activeElement))) {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
    }
    await expect(page.locator(c.acting)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(c.acting)).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], aside, [data-inspector], [data-library]')].filter((e) => e.getClientRects().length).map((e) => `${e.id}${e.getAttribute("data-inspector")}${e.getAttribute("data-library")}`)), "what was open around it is").toEqual(around);
    expect(JSON.stringify(await c.items(page))).toBe(before);
  });

/* ================================================================== Q4: aimed at, and pressed on and on */

const APPROVALS = ["Withdraw approval…", "Restore approval…"];
for (const [size, how, n, gap] of [["390x844", "tap", 6, 60], ["320x568", "tap", 3, 0], ["1440x900", "mouse", 6, 0], ["390x844", "Enter", 1, 0], ["390x844", "Space", 1, 0]] as const)
  test.describe(`${how} ${n}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`Q4 ${name} ${size} ${how} ${n} times (CSA-AC6, AC9): the acting button acts at once, once, and what follows it is not pressed`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const c = CONTROLS[name]!;
        await c.ready(page, size);
        const before = await c.items(page);
        await brought(page, c.opener, 0.7);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        await page.locator(c.opener).click();
        await expect(page.locator(c.acting)).toBeVisible();
        await frames(page, 3);
        const a = (await boxOf(page, c.acting))!;
        await hits(page);
        if (how === "tap" || how === "mouse") await pressed(page, cdp, how, (a.left + a.right) / 2, (a.top + a.bottom) / 2, n, gap, 0);
        else await page.locator(c.acting).press(how);
        await expect(page.locator(c.acting), "answered").toHaveCount(0);
        await expect.poll(async () => JSON.stringify(await c.items(page)), { message: "it acts" }).not.toBe(JSON.stringify(before));
        if (name === "Restore approval…") await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "withdrawn", { timeout: 20_000 });
        if (how === "tap" || how === "mouse") {
          // Then more, later, at every part of the place it stood, its edges and a tap's reach outside them included.
          await page.waitForTimeout(350);
          const settledAt = JSON.stringify(await c.items(page));
          for (const [x, y] of [[(a.left + a.right) / 2, (a.top + a.bottom) / 2], [a.left + 1, (a.top + a.bottom) / 2], [a.right - 1, (a.top + a.bottom) / 2], [(a.left + a.right) / 2, a.top - 14], [(a.left + a.right) / 2, a.bottom + 14]] as const)
            for (let i = 0; i < 2; i++) await pressed(page, cdp, how, Math.max(1, x), y, 1, 0, 0);
          await frames(page, 3);
          expect(JSON.stringify(await c.items(page)), "pressed on, it changes nothing more").toBe(settledAt);
          const reached = (await hits(page)).filter((h) => h !== "-" && !c.acting.includes(`"${h}"`));
          note(info, { p: "Q4", name, size, how, n, reached });
          expect(reached, "the controls that came to its place").toEqual([]);
        }
        const after = await c.items(page);
        if (!APPROVALS.includes(name)) {
          // One item goes, the one asked about; every other is as it was, in its order.
          expect(after.length).toBe(before.length - 1);
          const left = before.map((b) => JSON.stringify(b));
          const now = after.map((b) => JSON.stringify(b));
          const gone = left.findIndex((b, i) => b !== now[i]);
          expect([...left.slice(0, gone), ...left.slice(gone + 1)]).toEqual(now);
        }
        // The focus is somewhere, and named: never lost to the page.
        expect(await page.evaluate(() => document.activeElement !== document.body && document.activeElement !== null), "the focus is not lost").toBe(true);
      });
  });

for (const [size, how] of [["320x568", "tap"], ["1440x900", "mouse"]] as const)
  test.describe(`the safe choice, ${size}`, () => {
    test.use({ hasTouch: how === "tap" });
    for (const name of NAMES)
      test(`Q4 ${name} ${size} (CSA-AC1, AC5): the safe choice pressed on and on by ${how} changes nothing`, async ({ page }, info) => {
        test.setTimeout(180_000);
        const c = CONTROLS[name]!;
        await c.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        await watched(page);
        const before = JSON.stringify(await c.items(page));
        const reached: string[] = [];
        for (const [down, n, gap] of [[0.2, 2, 0], [0.5, 3, 40], [0.95, 6, 60], [0.95, 2, 250]] as const) {
          if (name === "Structure Remove") {
            // Presses that went on to the tree may have selected another element, or left the drawer: nothing authored, and enough was pressed then.
            if (!(await page.getByTestId("structure-ready@1").isVisible())) break;
            await page.getByTestId("structure-ready@1").click();
          }
          await brought(page, c.opener, down);
          await page.locator(c.opener).click();
          await expect(page.locator(c.acting)).toBeVisible();
          await frames(page, 3);
          const s = (await boxOf(page, c.safe))!;
          await hits(page);
          await pressed(page, cdp, how, (s.left + s.right) / 2, (s.top + s.bottom) / 2, n, gap, 0);
          await frames(page, 3);
          await page.waitForTimeout(40);
          reached.push(...(await hits(page)).slice(1));
          expect(JSON.stringify(await c.items(page)), `pressed ${n} times, ${gap} ms apart`).toBe(before);
          if (name === "Structure Remove") continue; // a press that went on may have selected something else, or closed the drawer
          await cancel(page, c);
        }
        note(info, { p: "Q4s", name, size, how, reached });
      });
  });

/* ================================================================== Q5: with something else open, and from one question to the next */

test("Q5 data fields 390x844 (CSA-AC8): one question at a time; what is typed in an open editor stays; from one to the next, nothing acts", async ({ page }) => {
  test.setTimeout(180_000);
  await dataFields(page, "390x844");
  const cdp = await page.context().newCDPSession(page);
  await watched(page);
  const before = JSON.stringify(await projectDraft(page));
  await page.getByTestId("add-data-field").click();
  await page.getByTestId("new-field-name").fill("Typed, and not added");
  const all = ["roomNote", "floor", "view"];
  for (const how of ["mouse", "tap"] as const)
    for (const [i, first] of all.entries())
      for (const second of all.filter((n) => n !== first)) {
        await page.locator(id(`data-field-${first}-remove`)).click();
        await expect(page.locator(id(`data-field-${first}-remove-confirm`))).toBeVisible();
        await frames(page, 3);
        const p = (await boxOf(page, id(`data-field-${second}-remove`)))!;
        const [n, gap] = [[3, 0], [2, 30], [6, 60]][i]! as [number, number];
        if (p.pressable) await pressed(page, cdp, how, (p.left + p.right) / 2, (p.top + p.bottom) / 2, n, gap, 0);
        await frames(page, 3);
        expect(await page.locator('[data-testid$="-remove-confirm"]').count(), `${first}, then ${second}: one question at a time`).toBeLessThanOrEqual(1);
        expect(JSON.stringify(await projectDraft(page)), `${first}, then ${second}: nothing removed`).toBe(before);
        for (const x of all) if (await page.locator(id(`data-field-${x}-keep`)).count()) await page.locator(id(`data-field-${x}-keep`)).click();
      }
  await expect(page.getByTestId("new-field-name"), "what was typed is still there").toHaveValue("Typed, and not added");
});

test.describe("the phone's sheet", () => {
  test.use({ hasTouch: true });
  test("Q5 state Remove… 390x844 (CSA-AC8): above the sheet's own button, which says Approve…, repeated taps ask for nothing but this", async ({ page }) => {
    test.setTimeout(180_000);
    await sample(page, "390x844");
    await draftFrom(page, 1);
    await settled(page);
    await showInspector(page);
    if ((await page.getByTestId("sheet-primary").getAttribute("data-primary-id")) !== "approve") await page.getByTestId("sheet-primary").click();
    await expect(page.getByTestId("sheet-primary")).toHaveText(/^Approve/, { timeout: 30_000 });
    await toStates(page);
    await page.getByTestId("state-row-empty").click();
    const c = CONTROLS["State Remove…"]!;
    const { wrong, tried } = await repeated(page, "State Remove…", "tap", [0.5, 0.75, 0.8, 0.85]);
    expect(wrong).toEqual([]);
    expect(tried).toBeGreaterThan(10);
    await expect(page.getByTestId("approve-confirm"), "approval was never asked about").toHaveCount(0);
    expect(await asked(page, c)).toBe(false);
  });
});

test("Q5 (CSA-AC4): a deliberate scroll while the question is open is kept; cancelled, the control has the focus and nothing is changed", async ({ page }) => {
  test.setTimeout(120_000);
  await states(page, "390x844");
  const c = CONTROLS["State Remove…"]!;
  const before = JSON.stringify(await c.items(page));
  await brought(page, c.opener, 0.5);
  await page.locator(c.opener).click();
  await expect(page.locator(c.acting)).toBeVisible();
  const panel = page.getByTestId("inspector");
  const box = (await panel.boundingBox())!;
  const at = () => panel.evaluate((p) => p.scrollTop);
  const was = await at();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -60);
  await expect.poll(at).toBeLessThan(was - 30);
  await frames(page, 6);
  const moved = await at();
  await page.keyboard.press("Escape");
  await expect(page.locator(c.acting)).toHaveCount(0);
  await expect(page.locator(c.opener)).toBeFocused();
  expect(Math.abs((await at()) - moved), "the panel stays where the person put it").toBeLessThanOrEqual(1);
  expect(JSON.stringify(await c.items(page))).toBe(before);
});

/* ================================================================== Q6: F-7 */

for (const size of ["360x640", "390x844", "320x568", "375x548"])
  test(`Q6 ${size} (F-7): from the version menu, the acting button is never drawn under the item pressed, from the moment it is there`, async ({ page }, info) => {
    test.setTimeout(180_000);
    const under: Record<string, unknown> = {};
    for (const which of ["withdraw", "restore"] as const) {
      await CONTROLS[which === "withdraw" ? "Withdraw approval…" : "Restore approval…"]!.ready(page, size);
      await page.getByTestId("inspector").getByRole("button", { name: "Close", exact: true }).click();
      await expect(page.getByTestId("inspector")).toBeHidden();
      await expect(page.getByTestId("toggle-inspector")).toBeFocused();
      await watched(page);
      await openVersionMenu(page);
      const item = `version-${which}`;
      await page.evaluate(([a, q]) => (window as unknown as { look: (a: string, b: DOMRect) => void }).look(a!, document.querySelector(q!)!.getBoundingClientRect()), [id(`${which}-confirm-button`), id(item)]);
      await page.getByTestId(item).click();
      await expect(page.locator(id(`${which}-confirm-button`))).toBeVisible();
      await page.waitForTimeout(300);
      const all = await saw(page);
      expect(all.length, "it was looked at").toBeGreaterThan(3);
      under[which] = { under: all.filter((s) => s.over).length, nearest: Math.min(...all.map((s) => (s.outside ? CLEAR : Math.max(s.aside, s.away)))) };
      expect(await page.evaluate((s) => document.activeElement === document.querySelector(s), `${id(`${which}-confirm`)} button:last-child`), "the focus is on the safe choice").toBe(true);
    }
    note(info, { p: "Q6", size, under });
    for (const [which, s] of Object.entries(under) as Array<[string, { under: number; nearest: number }]>) {
      expect.soft(s.under, `${which}: readings with it under the item`).toBe(0);
      expect.soft(s.nearest, `${which}: the nearest it came`).toBeGreaterThanOrEqual(CLEAR - 0.6);
    }
  });

/* ================================================================== Q7: the Playground */

test("Q7 (CS-4): Escape in the Playground's withdrawal cancels it, and the focus is where it was", async ({ page }) => {
  test.setTimeout(120_000);
  await sample(page, "1440x900");
  await page.getByTestId("seg-playground").click();
  await page.getByTestId("pg-start-reserve-hotel").or(page.getByTestId("pg-restart")).first().click();
  await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search", { timeout: 30_000 });
  await page.getByTestId("pg-mode-inspect").click();
  const withdraw = page.getByTestId("pg-withdraw");
  if ((await page.getByTestId("pg-conditions").getAttribute("open")) === null) await page.getByTestId("pg-conditions-toggle").click();
  const before = JSON.stringify(await withdrawals(page));
  await withdraw.click();
  await expect(page.getByTestId("pg-withdraw-confirm-button")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pg-withdraw-confirm-button")).toHaveCount(0);
  await expect(withdraw).toBeVisible();
  await expect(withdraw).toBeFocused();
  for (const key of ["Enter", "Space"]) {
    await withdraw.press(key);
    await expect(page.getByTestId("pg-withdraw-confirm-button")).toBeVisible();
    await page.keyboard.press(key);
    await expect(page.getByTestId("pg-withdraw-confirm-button")).toHaveCount(0);
    await expect(withdraw).toBeFocused();
  }
  expect(JSON.stringify(await withdrawals(page))).toBe(before);
});
