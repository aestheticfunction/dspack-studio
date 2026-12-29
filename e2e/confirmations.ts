/**
 * Shared Confirmation Foundation, CSA-1: the controls that ask before they act, how each is reached, and pressing them. For composer-confirmations.spec.ts
 * and the evidence probes (docs/repositioning/d1-publication/functional/confirmation-foundation-evidence/).
 */
import type { CDPSession, Page } from "@playwright/test";
import { expect } from "./a2ui-version";
import { fixtureProject, newProject, openNew, screen, seed, start, storedFlows, storedScreens, stubModel } from "./v5";
import { chooseVersion, draftFrom, openSample, openVersionMenu, showInspector } from "./workspace";

/** More than twice the furthest this browser moves a tap (16 px): one repeated tap cannot reach both (CONFIRMATION-SAFETY.md, section 5). */
export const CLEAR = 36;
export const REACH = 16;
export type Json = Record<string, any>;
export interface Box { left: number; right: number; top: number; bottom: number }
/** What `boxOf` found around a control as it measured it, for a test that has to say why it did not press. */
export interface Why {
  told?: { hit: { is: string | null; layer: { is: string | null } | null } | null; depth: number | null; control: { disabled: boolean; inert: boolean; display: string } | null; setup: { editor: boolean; question: boolean }; view: { w: number; h: number; pageLeft: number; pageTop: number }; layout: { page: number[] } } & Record<string, unknown> | null;
}

export const id = (testId: string) => `[data-testid="${testId}"]`;

/* ================================================================== the controls */

export interface Control {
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

export const sizeOf = (s: string) => {
  const [width, height] = s.split("x").map(Number);
  return { width: width!, height: height! };
};
export const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

export async function sample(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await openSample(page);
  await settled(page);
}
export const sampleDraft = async (page: Page) =>
  (JSON.parse((await page.evaluate(() => localStorage.getItem("composer.experimental.workspace.drafts"))) ?? '{"data":{"drafts":[]}}').data.drafts as Json[]).find((d) => d.id === "hotel-results")!;

export async function approval(page: Page, size: string) {
  await sample(page, size);
  await showInspector(page);
  await page.getByTestId("tab-publish").click();
  await expect(page.locator(id("withdraw"))).toBeVisible();
}
/** What the approval authority of this device records as withdrawn. */
export const withdrawals = (page: Page) =>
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
export const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");

/** Structure's own way to the states' editor, in the inspector. */
export async function toStates(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") {
    if ((await page.getByTestId("composition-library").getAttribute("data-layout")) === "narrow" && (await page.getByTestId("inspector").isVisible())) await page.keyboard.press("Escape");
    await page.getByTestId("toggle-library").click();
  }
  await page.getByTestId("view-structure").click();
  await page.getByTestId("edit-states").click();
  await showInspector(page);
  await expect(page.getByTestId("states-editor")).toBeVisible();
}
/** A draft from the Sample's version 1: connected (the local-only artifact), it is one of the version's own actions. */
async function draftOf1(page: Page) {
  await chooseVersion(page, 1);
  const asPrimary = page.getByTestId("create-draft");
  const primary = page.locator('[data-primary="true"]');
  await expect(primary.first()).toBeVisible();
  if (await asPrimary.count()) await draftFrom(page, 1);
  else {
    await openVersionMenu(page);
    await page.getByTestId("version-create-draft").click();
    await expect(page.getByTestId("version-status")).toContainText("Draft on this device");
    const lib = page.getByTestId("composition-library");
    if ((await lib.getAttribute("data-layout")) === "narrow" && (await lib.getAttribute("data-inspector")) === "open") await page.keyboard.press("Escape");
  }
  await settled(page);
}
/** A draft of the Sample's Hotel results with three states nothing depends on, the states' editor shown. */
export async function states(page: Page, size: string) {
  await sample(page, size);
  await draftOf1(page);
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
export async function structure(page: Page, size: string) {
  await sample(page, size);
  await draftOf1(page);
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await page.getByTestId("structure-ready@1").click();
  await expect(page.locator(id("tt-remove"))).toBeEnabled();
}
/** Every element of every state, without its children, in order. */
export const elements = async (page: Page) => {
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
export async function dataFields(page: Page, size: string) {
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
    // Adding gives the focus back to this button a moment later, and what the test does next must come after that.
    await expect(page.getByTestId("add-data-field")).toBeFocused();
  }
}
export const projectDraft = (page: Page) =>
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
export async function journeys(page: Page, size: string) {
  project = await fixtureProject(page, "Journeys", sizeOf(size));
  await page.evaluate(([k, f]) => localStorage.setItem(k!, JSON.stringify([JSON.parse(f!), ...JSON.parse(localStorage.getItem(k!) ?? "[]")])), [`composer.project.flows.${project}`, JSON.stringify(FLOW)]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}
export const choose = async (page: Page, row: string) => {
  if (!(await page.getByTestId(row).isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(row).click();
};
export const shown = async (page: Page, control: string) => {
  if (!(await page.locator(control).isVisible())) await page.getByTestId("bw-toggle-inspector").click();
  await expect(page.locator(control)).toBeVisible();
};

export const CONTROLS: Record<string, Control> = {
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
      // Opening the outline gives its heading the focus two frames later: a scroll made by script before that is undone by it (Q2, CI run 52505885283).
      await expect(page.getByRole("heading", { name: "The journey’s outline" })).toBeFocused();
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
      // What was said of the new project stands in the draft's bar, and goes by itself: the page is then shorter, though no control moves.
      await expect(page.getByTestId("toast")).toHaveCount(0, { timeout: 20_000 });
    },
    opener: id("bw-draft-discard"),
    acting: id("bw-draft-discard-confirm"),
    safe: id("bw-draft-discard-keep"),
    items: (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid^="bw-unkept-"]')].map((e) => e.getAttribute("data-testid"))),
  },
};
/* ================================================================== pressing and looking */

/** Record every press that arrives, by the control it reached ("-": none); and what the acting button does from the moment it is there. */
export async function watched(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { hits: string[]; look: (acting: string, pressed: DOMRect | null, frames?: number) => void; saw: Array<Record<string, unknown>> };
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
    w.look = (acting, p, frames = 14) => {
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
      let left = frames;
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
export const hits = (page: Page) => page.evaluate(() => (window as unknown as { hits: string[] }).hits.splice(0));
export const saw = (page: Page) => page.evaluate(() => (window as unknown as { saw: Array<{ aside: number; away: number; outside: boolean; over: boolean }> }).saw.slice());
export const frames = (page: Page, n = 3) =>
  page.evaluate((k) => new Promise<void>((done) => {
    const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(k);
  }), n);
export const boxOf = async (page: Page, q: string, why?: Why): Promise<(Box & { pressable: boolean; hidden: number }) | null> => {
  const [box, told] = await page.evaluate(([s, tell]) => {
    const e = document.querySelector(s);
    // Diagnosis only, where it is asked for: what is at a point, and how everything stands, read in the same call as the measure itself.
    const said = (hit: Element | null, x: number, y: number) => {
      const n = (k: number) => Math.round(k * 10) / 10;
      const box = (o: Element) => { const b = o.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(n); };
      const named = (o: Element | null) => o && `${o.tagName.toLowerCase()}${o.getAttribute("data-testid") ? `[${o.getAttribute("data-testid")}]` : ""}${(o.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 3).map((k) => "." + k).join("")}`;
      const up = (o: Element | null) => { const all: Element[] = []; for (let k = o; k; k = k.parentElement) all.push(k); return all; };
      const [v, d, stack] = [window.visualViewport!, document.documentElement, document.elementsFromPoint(x, y)];
      const [layer, css] = [up(hit).find((o) => getComputedStyle(o).position !== "static"), e && getComputedStyle(e)];
      const toast = document.querySelector('[data-testid="toast"]');
      return {
        middle: [n(x), n(y)],
        hit: hit && { is: named(hit), within: named(hit.closest("[data-testid]")), box: box(hit), layer: layer ? { is: named(layer), position: getComputedStyle(layer).position, z: getComputedStyle(layer).zIndex, box: box(layer) } : null },
        stack: stack.slice(0, 8).map(named),
        depth: e ? stack.findIndex((o) => o === e || e.contains(o)) : null,
        corners: e && [[4, 4], [-4, 4], [4, -4], [-4, -4]].map(([a, b]) => { const r = e.getBoundingClientRect(); const o = document.elementFromPoint(a! > 0 ? r.left + a! : r.right + a!, b! > 0 ? r.top + b! : r.bottom + b!); return o && (o === e || e.contains(o)) ? "own" : named(o); }),
        control: e && css && { is: named(e), box: box(e), disabled: (e as HTMLButtonElement).disabled, inert: !!e.closest("[inert]"), display: css.display, visibility: css.visibility, opacity: css.opacity, pointer: css.pointerEvents },
        scrollers: up(e).slice(1).filter((o) => o.scrollHeight > o.clientHeight + 1 || o.scrollWidth > o.clientWidth + 1).map((o) => ({ is: named(o), overflow: getComputedStyle(o).overflowY, top: n(o.scrollTop), left: n(o.scrollLeft), height: [o.scrollHeight, o.clientHeight], width: [o.scrollWidth, o.clientWidth] })),
        view: { x: n(v.offsetLeft), y: n(v.offsetTop), w: n(v.width), h: n(v.height), scale: n(v.scale), pageLeft: n(v.pageLeft), pageTop: n(v.pageTop) },
        layout: { inner: [innerWidth, innerHeight], client: [d.clientWidth, d.clientHeight], scroll: [n(scrollX), n(scrollY)], page: [d.scrollWidth, d.scrollHeight], ratio: devicePixelRatio },
        setup: {
          ready: document.readyState, fonts: document.fonts.status, hash: location.hash, editor: !!document.querySelector('[data-testid="flow-plan-editor"]'), question: !!document.querySelector('[data-testid="flow-plan-discard-question"]'),
          typed: document.querySelector<HTMLInputElement>('[data-testid="flow-plan-title-0"]')?.value ?? null, open: [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')].map(named), toast: toast && box(toast),
          focus: named(document.activeElement), moving: document.getAnimations().filter((a) => a.playState === "running").map((a) => named((a.effect as KeyframeEffect | null)?.target ?? null)).slice(0, 6), ms: Math.round(performance.now()),
        },
      };
    };
    if (!e || getComputedStyle(e).visibility === "hidden") return [null, tell ? said(null, 0, 0) : null] as const;
    const [r, v] = [e.getBoundingClientRect(), window.visualViewport!];
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    // How much of its height a bar, or an edge of what is seen, covers.
    const own = (y: number) => y >= v.offsetTop && y <= v.offsetTop + v.height && !!document.elementFromPoint((r.left + r.right) / 2, y)?.closest(s);
    let shown = 0;
    for (let y = r.top + 0.5; y < r.bottom; y++) if (own(y)) shown++;
    const box = { left: r.left, right: r.right, top: r.top, bottom: r.bottom, pressable: !!hit && (hit === e || e.contains(hit)), hidden: Math.max(0, Math.round(r.height) - shown) };
    return [box, tell ? said(hit, (r.left + r.right) / 2, (r.top + r.bottom) / 2) : null] as const;
  }, [q, !!why] as const);
  if (why) why.told = told;
  return box;
};
export const seen = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height, left: v.pageLeft, top: v.pageTop }; });
/**
 * Why a place was not pressed, on one line of the log itself: CI keeps no report of a failure. From the measures that judged it; it presses,
 * waits for and changes nothing. `x` and `y` are the control's middle in what is seen, `ax` and `ay` where it was to be brought.
 */
export function unpressed(o: { x: number; y: number; ax: number; ay: number; p: { pressable: boolean } | null; v: { w: number; h: number }; why: Why } & Record<string, unknown>) {
  const { x, y, ax, ay, p, v, why } = o;
  const [t, because] = [why.told, [] as string[]];
  if (!p || !t?.control || !t.setup.editor || t.setup.question || t.control.disabled || t.control.inert) because.push("SETUP: the control is not there, or not ready to be pressed");
  if (p && (x < 2 || y < 2 || x > v.w - 2 || y > v.h - 2)) because.push("OUTSIDE: its middle is outside the visual viewport");
  if (p && !p.pressable && t?.hit && (t.depth ?? -1) > 0) because.push(`COVERED: by ${t.hit.is}, in ${t.hit.layer?.is ?? "no layer"}`);
  if (p && !p.pressable && (!t?.hit || (t.depth ?? -1) <= 0)) because.push(`HIT TEST: ${t?.hit ? `${t.hit.is} is hit in its box, and the control is not under it` : "nothing is hit at its middle"}`);
  // As far as the page goes is as near as it is brought, which is no fault; short of that is.
  const ends = (off: number, at: number, size: number, all: number) => Math.abs(off) < 4 || (off > 0 ? at + size >= all - 2 : at <= 2);
  const end = t && ends(x - ax, t.view.pageLeft, t.view.w, t.layout.page[0]!) && ends(y - ay, t.view.pageTop, t.view.h, t.layout.page[1]!);
  if (p && (Math.abs(x - ax) >= 4 || Math.abs(y - ay) >= 4)) because.push(`GEOMETRY: ${Math.round(x - ax)}, ${Math.round(y - ay)} px from where it was to be brought, ${end ? "as near as the page's ends allow" : "THOUGH THE PAGE GOES FURTHER"}`);
  const { why: _, ...rest } = o;
  console.log(`Q2 not pressed: ${because.join("; ") || "no reason found"} ${JSON.stringify({ ...rest, ...t }, (_k, n) => (typeof n === "number" ? Math.round(n * 10) / 10 : n))}`);
}
/** Everything that scrolls around the control, as it is scrolled. */
export const scrolls = (page: Page, q: string) =>
  page.evaluate((s) => {
    const out = [Math.round(window.scrollX), Math.round(window.scrollY)];
    for (let e = document.querySelector(s)?.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) out.push(Math.round(e.scrollLeft), Math.round(e.scrollTop));
    return out;
  }, q);
/** Bring a control to a part of the way down what is seen of what scrolls it, as nearly as its ends allow, and give the focus to nothing. */
export async function brought(page: Page, q: string, down: number) {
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
export async function points(page: Page, q: string, p: Box, outside: boolean): Promise<Array<readonly [number, number]>> {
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

/** Between two presses, in ms. CSA_GAPS: evidence sweeps only. */
export const GAPS = JSON.parse(process.env.CSA_GAPS ?? "[0, 0, 10, 20, 30, 40, 60, 90, 150, 250, 350]") as number[];
export const HOLDS = [0, 0, 40, 80];
/** Press one place `n` times. With no gap and no hold, the whole sequence is handed to the browser at once. */
export async function pressed(page: Page, cdp: CDPSession, how: "mouse" | "tap", x: number, y: number, n: number, gap: number, hold: number, radius = REACH) {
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
export const recorded = (page: Page, q: string) => page.evaluate((s) => { const e = document.querySelector(s); return !e ? null : (e.getAttribute("data-testid") ?? `${e.closest("[data-testid]")?.getAttribute("data-testid") ?? ""} ${e.textContent!.trim().slice(0, 40)}`.trim()); }, q);
export const asked = (page: Page, c: Control) => page.locator(c.acting).count().then((n) => n > 0);
export async function cancel(page: Page, c: Control) {
  if (await asked(page, c)) await page.evaluate((s) => (document.querySelector(s) as HTMLElement).click(), c.safe);
  await expect(page.locator(c.acting)).toHaveCount(0);
  await expect(page.locator(c.opener)).toBeVisible();
}
