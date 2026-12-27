/**
 * Shared Confirmation Dialogs, CSA-2: the controls whose confirmation is a modal dialog, how each is reached, and what each may change. For
 * composer-confirm-dialogs.spec.ts, its local-only counterpart and the evidence probes. Pressing and looking are confirmations.ts's.
 */
import type { Locator, Page } from "@playwright/test";
import { expect } from "./a2ui-version";
import { asUpload, newIds, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "./a6-3b";
import { CLEAR, GAPS, HOLDS, boxOf, brought, frames, hits, id, points, pressed, sample, saw, seen, settled, sizeOf, watched } from "./confirmations";
import { newProject, start } from "./v5";
import { draftFrom, showInspector } from "./workspace";

export interface Dialog {
  finding: string;
  /** Bring the page, at a size, to where the control is. */
  ready: (page: Page, size: string) => Promise<void>;
  /** Before each opening: a menu it is an item of. */
  show?: (page: Page) => Promise<void>;
  opener: string;
  dialog: string;
  acting: string;
  safe: string;
  /** Where the focus is once it is cancelled, if not on the opener. */
  back?: string;
  /** Where the focus is once it has acted. */
  after: string | RegExp;
  /** It has acted. */
  acted: (page: Page) => Promise<boolean>;
  /** Pressed at more than one place of what scrolls it. */
  scrolls?: true;
}

/** All that is kept for a person: every project, composition, approval, journal. Not how the page was left (panels, what is selected), nor when a project was last opened or its name kept. */
export const stored = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(localStorage).sort()) if (!/(\.(view|library|context|onboarding|prefs|layout|seen)|lastOpened|workspace)$/.test(k)) out[k] = localStorage.getItem(k)!.replace(/"(updatedAt|lastOpenedAt)":\d+/g, '"$1":0');
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((done, no) => {
        const r = indexedDB.open(name!);
        r.onsuccess = () => done(r.result);
        r.onerror = () => no(r.error);
      });
      for (const s of db.objectStoreNames) {
        const store = db.transaction(s).objectStore(s);
        const all = (r: IDBRequest) => new Promise<unknown>((done) => (r.onsuccess = () => done(r.result)));
        out[`idb ${name}/${s}`] = [await all(store.getAllKeys()), await all(store.getAll())];
      }
      db.close();
    }
    return JSON.stringify(out);
  });

const FINAL = { id: "notification-settings", version: 1, status: "approved", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
/** A project whose one composition is final, and approved for no A2UI version. */
async function finalized(page: Page, size: string) {
  await page.setViewportSize(sizeOf(size));
  await start(page);
  const project = await newProject(page, "Final", "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${project}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await settled(page);
}
export async function closeSheets(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-layout")) !== "narrow") return;
  for (const panel of ["inspector", "library"]) {
    const close = page.locator(`#cl-${panel}`).getByRole("button", { name: "Close", exact: true });
    if (await close.isVisible()) await close.click();
  }
}
/** The Sample's draft of Hotel results v1. */
async function draft(page: Page, size: string) {
  await sample(page, size);
  await draftFrom(page, 1);
  await settled(page);
}
/** A menu's button, as assistive technology clicks it: a pointer's click is misplaced on a page pinched larger, and is not what is tried here. */
const opened = async (menu: Locator) => {
  if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.evaluate((e) => (e as HTMLElement).click());
};
/** Projects' picture is drawn later than the page, taller than the place kept for it, and moves what is under it. */
export const pictured = (page: Page) => expect(page.locator(".ph-art-wait")).toHaveCount(0, { timeout: 30_000 });
/** What is stored, once nothing more of what was done is still being stored. */
export async function settledStore(page: Page) {
  for (let [last, i] = [await stored(page), 0]; ; i++) {
    await page.waitForTimeout(350);
    const now = await stored(page);
    if (now === last || i > 20) return now;
    last = now;
  }
}
const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing", { timeout: 1_000 }).catch(() => null);
const approve = { dialog: id("approve-confirm"), acting: id("approve-confirm-button"), safe: `${id("approve-confirm")} button:not(${id("approve-confirm-button")})` };
const restores = { dialog: id("restore-remove-dialog"), acting: id("restore-remove-confirm"), safe: `${id("restore-remove-dialog")} button:not(${id("restore-remove-confirm")})` };

export const DIALOGS: Record<string, Dialog> = {
  "Approve, the Checks tab": {
    finding: "IS-RL-11",
    ready: async (page, size) => {
      await finalized(page, size);
      await showInspector(page);
      await page.getByTestId("tab-checks").click();
      await expect(page.getByTestId("approve-protocol")).toBeEnabled();
    },
    opener: id("approve-protocol"),
    ...approve,
    // What asked is gone. The sheet stands over the status on a phone: the tab shown.
    after: /^(version-status|tab-checks)$/,
    acted: async (page) => (await standing(page)) === "device",
    scrolls: true,
  },
  "Approve, the bar": {
    finding: "IS-RL-11",
    ready: async (page, size) => {
      await finalized(page, size);
      await closeSheets(page);
    },
    opener: id("primary-approve-protocol"),
    ...approve,
    after: /^version-status$/,
    acted: async (page) => (await standing(page)) === "device",
  },
  "Approve a draft, the phone's sheet": {
    finding: "IS-RL-11",
    ready: async (page, size) => {
      await draft(page, size);
      await showInspector(page);
      if (await page.getByTestId("sheet-primary").count()) {
        const next = page.getByTestId("sheet-primary");
        if (!/^Approve/.test((await next.textContent())!)) await next.click();
        await expect(next).toHaveText(/^Approve/, { timeout: 30_000 });
      } else {
        if (await page.getByTestId("draft-run-checks").count()) await page.getByTestId("draft-run-checks").click();
        await expect(page.getByTestId("draft-approve")).toBeVisible({ timeout: 30_000 });
      }
    },
    // Where there is no sheet, the bar's own.
    opener: `${id("sheet-primary")}, .cl:not([data-layout="narrow"]) ${id("draft-approve")}`,
    ...approve,
    after: /^(version-status|tab-design)$/,
    acted: async (page) => (await standing(page)) === "device",
  },
  "Discard draft…, the version menu": {
    finding: "IS-RL-12",
    ready: async (page, size) => {
      await draft(page, size);
      await closeSheets(page);
    },
    show: async (page) => {
      await opened(page.getByTestId("version-select"));
      await page.getByTestId("version-discard").scrollIntoViewIfNeeded();
    },
    opener: id("version-discard"),
    dialog: id("discard-confirm"),
    acting: id("discard-confirm-button"),
    safe: `${id("discard-confirm")} button:not(${id("discard-confirm-button")})`,
    back: "version-select",
    after: "cl-canvas-title",
    acted: async (page) => (await standing(page)) !== "draft",
  },
  "Remove…, a project's menu": {
    finding: "IS-RL-12",
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      await start(page);
      await newProject(page, "Stays");
      await toProjects(page);
      await newProject(page, "Goes");
      await toProjects(page);
      await pictured(page);
    },
    show: async (page) => {
      await opened(page.locator('[data-testid^="project-menu-"]').first());
      await expect(page.locator('[data-testid^="project-delete-"]').first()).toBeVisible();
    },
    opener: '[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm-"])',
    dialog: id("project-remove-dialog"),
    acting: '[data-testid^="project-delete-confirm-"]',
    safe: `${id("project-remove-dialog")} button:not([data-testid^="project-delete-confirm-"])`,
    back: "project-menu-",
    after: "new-project-open",
    acted: async (page) => (await projects(page)).length === 1,
    scrolls: true,
  },
  "Remove what was copied": {
    finding: "IS-RL-12",
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      const { text } = await seededCopy(page, "Pilot copy");
      const before = await storedKeys(page);
      // As a tab closed at the wrong moment leaves it: copied, and not in the list.
      await page.evaluate(() => {
        const proto = Storage.prototype as unknown as Record<string, any>;
        const set = proto.setItem;
        let done = false;
        proto.setItem = function (k: string, v: string) {
          const r = set.call(this, k, v);
          if (!done && this === localStorage && k === "composer.projects.v1" && v.includes("Pilot copy")) {
            done = true;
            const without = JSON.stringify((JSON.parse(v) as Array<{ name: string }>).filter((x) => x.name !== "Pilot copy"));
            setTimeout(() => set.call(localStorage, k, without), 0);
          }
          return r;
        };
      });
      await restoreThroughChooser(page, asUpload("Pilot copy", text));
      await expect(page.getByTestId("restore-row-did-not-finish")).toBeVisible({ timeout: 30_000 });
      await pictured(page);
      expect(newIds(before, await storedKeys(page)).length).toBe(1);
    },
    opener: '[data-testid^="restore-remove-"]:not([data-testid="restore-remove-confirm"]):not([data-testid="restore-remove-dialog"])',
    ...restores,
    after: "import-project",
    acted: async (page) => (await page.getByTestId("restore-rows").count()) === 0,
    scrolls: true,
  },
  "Remove from the list": {
    finding: "IS-RL-12",
    ready: async (page, size) => {
      await page.setViewportSize(sizeOf(size));
      const { text } = await seededCopy(page, "Pilot copy");
      const was = await projects(page);
      await restoreThroughChooser(page, asUpload("Pilot copy", text));
      await page.getByTestId("what-arrived-close").click();
      const [made] = (await projects(page)).filter((p) => !was.includes(p));
      await page.evaluate((i) => localStorage.removeItem(`composer.project.vocab.${i}`), made);
      await page.reload();
      await toProjects(page);
      await expect(page.getByTestId("restore-row-content-missing")).toBeVisible({ timeout: 30_000 });
      await pictured(page);
    },
    opener: '[data-testid^="restore-unlist-"]',
    ...restores,
    after: "import-project",
    acted: async (page) => (await page.getByTestId("restore-rows").count()) === 0,
    scrolls: true,
  },
};
export const projects = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string }>).map((p) => p.id));

/** Ask, with one press of a pointer or a key, wherever the control is now. */
export async function ask(page: Page, d: Dialog, by: "press" | "key" = "press") {
  await d.show?.(page);
  if (by === "press") await page.locator(d.opener).first().click();
  else {
    await page.locator(d.opener).first().focus();
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(d.acting)).toBeVisible();
  await frames(page, 2);
}
export const open = (page: Page, d: Dialog) => page.locator(d.dialog).count().then((n) => n > 0);
export async function keep(page: Page, d: Dialog) {
  if (await open(page, d)) await page.evaluate((s) => (document.querySelector(s) as HTMLElement).click(), d.safe);
  await expect(page.locator(d.dialog)).toHaveCount(0);
}
/** On a page pinched larger, what is seen is moved over the page, as a finger would, until `q` is there, as nearly as the page's ends allow. */
export async function aimed(page: Page, q: string, across: number, down: number) {
  for (let i = 0; i < 6; i++) {
    const [p, v] = [(await boxOf(page, q))!, await seen(page)];
    const [dx, dy] = [(p.left + p.right) / 2 - v.x - across * v.w, (p.top + p.bottom) / 2 - v.y - down * v.h];
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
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
}
/** What has the focus: its test id, its id, or its kind. */
export const focused = (page: Page) => page.evaluate(() => { const e = document.activeElement!; return e.getAttribute("data-testid") ?? (e.id || e.tagName); });

/** M1: one control, pressed again and again at each of its points, at each place it is brought to. `kept`: what a press may not change. */
export async function repeated(page: Page, d: Dialog, how: "mouse" | "tap", downs: readonly number[], kept: (page: Page) => Promise<string> = stored) {
  const cdp = await page.context().newCDPSession(page);
  if (process.env.CSA_CPU) await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.CSA_CPU) }); // evidence sweeps only
  await watched(page);
  const before = await kept(page);
  const wrong: unknown[] = [];
  const near: number[] = [];
  let [tried, opened, k] = [0, 0, 0];
  for (const down of d.scrolls ? downs : [0]) {
    const show = async () => {
      if (d.scrolls && !d.show) await brought(page, d.opener, down);
      await d.show?.(page);
      if (d.scrolls && d.show) {
        // The page is scrolled with its menu open; a press outside it, or a scroll, would close it.
        await brought(page, d.opener, down);
        await d.show(page);
      }
      await frames(page, 2);
    };
    await show();
    const p = await boxOf(page, d.opener);
    if (!p?.pressable) continue;
    // Once, slowly: it asks, and the acting button is clear from its first moment. Looked for until it has been seen, however late a busy machine presses.
    await page.evaluate(([a, q]) => (window as unknown as { look: (a: string, b: DOMRect, frames: number) => void }).look(a!, document.querySelector(q!)!.getBoundingClientRect(), 3_000), [d.acting, d.opener]);
    // Where it, or the button of the menu it is in, stands: content that arrives above it changes how far the page is scrolled, and not this.
    const stands = d.show ? `[data-testid^="${d.back}"]` : d.opener;
    const at = () => boxOf(page, stands).then((b) => b && [Math.round(b.left), Math.round(b.top)]);
    const stood = await at();
    await pressed(page, cdp, how, (p.left + p.right) / 2, (p.top + p.bottom) / 2, 1, 0, 0);
    await expect(page.locator(d.acting), "it asks").toBeVisible();
    await page.waitForTimeout(120);
    opened++;
    const closest = (await saw(page)).sort((a, b) => Math.max(a.aside, a.away) - Math.max(b.aside, b.away))[0];
    await page.evaluate(() => (window as unknown as { look: (a: string, b: null) => void }).look("", null));
    if (closest) near.push(Math.max(closest.aside, closest.away));
    if (!closest || near.at(-1)! < CLEAR) wrong.push({ down, clearance: closest ?? "never seen" });
    const v = await seen(page);
    for (const part of [d.acting, d.safe]) {
      const b = await boxOf(page, part);
      if (!b || !b.pressable || b.left < 0 || b.right > v.w + 0.5 || b.top < 0 || b.bottom > v.h + 0.5) wrong.push({ down, notSeen: part, b });
    }
    await keep(page, d);
    await frames(page, 2);
    const back = await at();
    if (JSON.stringify(back) !== JSON.stringify(stood)) wrong.push({ down, cancelledTo: back, from: stood });
    // Again and again.
    await show();
    // Beside a menu's item is the menu, or what it stands over: a press there is another control's from the first.
    const all = await points(page, d.opener, (await boxOf(page, d.opener))!, how === "tap" && !d.show);
    for (const [x, y] of all) {
      const [n, gap, hold] = [[2, 3, 6][k % 3]!, GAPS[k % GAPS.length]!, HOLDS[(k >> 1) % HOLDS.length]!];
      k++;
      await show();
      await hits(page);
      await pressed(page, cdp, how, x, y, n, gap, hold);
      await frames(page, 3);
      tried++;
      const reached = await hits(page);
      if (reached.length > 1) await page.waitForTimeout(60); // what an act stores is stored a moment later
      const acted = reached.some((h) => d.acting.includes(`"${h}"`) || h.startsWith("project-delete-confirm-")) || (await d.acted(page));
      const changed = (await kept(page)) !== before;
      if (acted || changed) {
        wrong.push({ down, at: [Math.round(x - p.left), Math.round(y - p.top)], n, gap, hold, reached, acted, changed });
        return { tried, opened, near, wrong };
      }
      await keep(page, d);
    }
  }
  return { tried, opened, near, wrong };
}

