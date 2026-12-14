/**
 * A5 corrections (A5.md section 13): a gate for the simulation's lifecycle specs, adapted from the independent review's
 * probe harness (docs/repositioning/d1-publication/a5-review/probes/a5r-common.ts, preserved unedited).
 *
 * In the page only, it wraps `crypto.subtle.digest`, through which every step of discovery, authorization and
 * resolution hashes, and observes the device authority's reads (IndexedDB gets on the store named `authority`):
 * - "pass": nothing is held (the app as built);
 * - "hold": every new digest waits until released;
 * - "armed": digests pass until `reads` more authority reads have completed and then `digests` more digests have
 *   passed; after that the gate holds.
 * Holding a digest only delays the app's own promise; nothing is answered, skipped or changed. A test can also make the
 * project's IndexedDB transactions fail, as a closing connection does (`failTransactions`).
 */
import type { BrowserContext, Page } from "@playwright/test";
import { expect } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { confirmApproval, openPublish, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
export const PREFIX = "composer.experimental.workspace.";

const GATE = () => {
  const w = window as any;
  if (w.__g) return;
  const subtle = crypto.subtle;
  const orig = subtle.digest.bind(subtle);
  const g: any = { mode: "pass", reads: 0, digests: 0, armReads: 0, armDigests: 0, queue: [] as Array<() => void>, said: [] as string[], errors: [] as string[], failTx: false, log: false, events: [] as string[] };
  const t0 = performance.now();
  const note = (e: string) => g.log && g.events.push(`${Math.round(performance.now() - t0)} ${e}`);
  w.__g = g;
  (subtle as any).digest = function (alg: any, data: any) {
    g.digests++;
    note(`digest ${g.digests} (${g.mode})`);
    if (g.mode === "countdown" && --g.armDigests < 0) g.mode = "hold";
    if (g.mode === "hold") return new Promise((res, rej) => g.queue.push(() => orig(alg, data).then(res, rej)));
    return orig(alg, data);
  };
  const origGet = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: any[]) {
    const req = (origGet as any).apply(this, a) as IDBRequest;
    if (this.name === "authority")
      req.addEventListener("success", () => {
        g.reads++;
        note(`read ${g.reads} (${g.mode})`);
        if (g.mode === "armed" && --g.armReads <= 0) g.mode = g.armDigests > 0 ? "countdown" : "hold";
      });
    return req;
  };
  const origTx = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...args: any[]) {
    if (g.failTx && this.name.startsWith("composer.experimental.workspace.project.")) throw new DOMException("The database connection is closing.", "InvalidStateError");
    return (origTx as any).apply(this, args);
  };
  w.__release = (n?: number) => {
    let k = 0;
    while (g.queue.length && (n === undefined || k < n)) {
      g.queue.shift()!();
      k++;
    }
    return k;
  };
  // Every text the simulation's live region held, in order, and every uncaught error or unhandled rejection.
  new MutationObserver(() => {
    const said = document.querySelector('[data-testid="sim-said"]')?.textContent ?? "";
    if (said && g.said.at(-1) !== said) {
      g.said.push(said);
      note(`said: ${said.slice(0, 60)}`);
    }
  }).observe(document, { subtree: true, childList: true, characterData: true });
  // From `watch()` on: every moment a drawn surface is on the page (to catch one drawn even briefly).
  g.drawn = 0 as number;
  g.watching = false as boolean;
  new MutationObserver(() => {
    if (g.watching && document.querySelector('[data-testid="sim-surface"]')) g.drawn++;
  }).observe(document, { subtree: true, childList: true });
  // A5 N1: the authority's cross-tab messages can be held (a tab that has not been told yet) and delivered later, as
  // the corrections review's harness did (a5-corrections-review/probes/cr-gate.ts).
  g.bcHold = false;
  g.bcQueue = [] as Array<() => void>;
  const bcDesc = Object.getOwnPropertyDescriptor(BroadcastChannel.prototype, "onmessage")!;
  Object.defineProperty(BroadcastChannel.prototype, "onmessage", {
    configurable: true,
    get() {
      return (this as any).__a5Fn ?? null;
    },
    set(fn: any) {
      const ch = this as BroadcastChannel;
      (ch as any).__a5Fn = fn;
      bcDesc.set!.call(
        ch,
        fn
          ? (e: MessageEvent) => {
              if (g.bcHold && ch.name.endsWith(".authority")) return void g.bcQueue.push(() => fn.call(ch, e));
              fn.call(ch, e);
            }
          : null,
      );
    },
  });
  // A5 N1: additions and removals of chosen test ids, read from the mutation records themselves, so a node added and
  // removed within one batch is still seen (the corrections review's OT).
  g.nodes = [] as string[];
  g.nodeIds = [] as string[];
  const testIdsIn = (n: Node): string[] => {
    if (!(n instanceof Element)) return [];
    const all = [n, ...n.querySelectorAll("[data-testid]")];
    return all.map((e) => e.getAttribute("data-testid")).filter((t): t is string => !!t && g.nodeIds.includes(t));
  };
  new MutationObserver((records) => {
    if (!g.nodeIds.length) return;
    for (const r of records) {
      for (const n of r.addedNodes) for (const t of testIdsIn(n)) g.nodes.push(`+${t}`);
      for (const n of r.removedNodes) for (const t of testIdsIn(n)) g.nodes.push(`-${t}`);
    }
  }).observe(document, { subtree: true, childList: true });
  window.addEventListener("unhandledrejection", (e) => g.errors.push(`unhandled rejection: ${String((e.reason as Error)?.message ?? e.reason)}`));
  window.addEventListener("error", (e) => g.errors.push(`error: ${e.message}`));
};

export const gate = {
  install: (page: Page) => page.addInitScript(GATE),
  mode: (page: Page, mode: "pass" | "hold" | "armed", reads = 0, digests = 0) =>
    page.evaluate(([m, r, d]) => Object.assign((window as any).__g, { mode: m, armReads: r, armDigests: d }), [mode, reads, digests] as const),
  release: (page: Page, n?: number) => page.evaluate((k) => (window as any).__release(k ?? undefined), n ?? null),
  state: (page: Page) => page.evaluate(() => { const g = (window as any).__g; return { mode: g.mode as string, queued: g.queue.length as number, reads: g.reads as number, digests: g.digests as number }; }),
  said: (page: Page) => page.evaluate(() => [...(window as any).__g.said] as string[]),
  errors: (page: Page) => page.evaluate(() => [...(window as any).__g.errors] as string[]),
  /** From now on, count every moment a simulated surface is drawn, and mark how many announcements were made so far. */
  watch: (page: Page) => page.evaluate(() => { const g = (window as any).__g; g.drawn = 0; g.watching = true; return g.said.length as number; }),
  drawnSince: (page: Page) => page.evaluate(() => (window as any).__g.drawn as number),
  /** Record reads, digests and announcements with their times (for calibrating where to hold). */
  log: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__g.log = v), on),
  events: (page: Page) => page.evaluate(() => [...(window as any).__g.events] as string[]),
  /** Hold, or stop holding, this tab's cross-tab authority messages; `deliver` hands over the held ones. */
  holdBroadcast: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__g.bcHold = v), on),
  broadcastsHeld: (page: Page) => page.evaluate(() => (window as any).__g.bcQueue.length as number),
  deliver: (page: Page) => page.evaluate(() => { const q = (window as any).__g.bcQueue.splice(0); q.forEach((f: () => void) => f()); return q.length as number; }),
  /** From now on, record every addition and removal of these test ids (from the mutation records). */
  watchNodes: (page: Page, ids: string[]) => page.evaluate((list) => { const g = (window as any).__g; g.nodes = []; g.nodeIds = list; }, ids),
  nodes: (page: Page) => page.evaluate(() => [...(window as any).__g.nodes] as string[]),
  failTransactions: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__g.failTx = v), on),
  waitQueued: async (page: Page, n = 1) => expect.poll(async () => (await gate.state(page)).queued, { timeout: 15_000 }).toBeGreaterThanOrEqual(n),
  /** Release everything held, then let the app finish what it does next (nothing is held after this). */
  drain: async (page: Page) => {
    await gate.mode(page, "pass");
    await gate.release(page);
    await expect.poll(async () => (await gate.state(page)).queued).toBe(0);
  },
};

async function records(page: Page, id: string): Promise<Record<string, Json>> {
  return page.evaluate(
    ([prefix]) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix!)).map((k) => [k.slice(prefix!.length), JSON.parse(localStorage.getItem(k)!)])),
    [`${PREFIX}project.${id}.`],
  );
}
export async function compositionId(page: Page, id: string): Promise<string> {
  const r = await records(page, id);
  const all = [...((r.versions?.data.approved ?? []) as Json[]), ...((r.drafts?.data.drafts ?? []) as Json[])];
  return String(all.at(-1)!.id);
}
export async function openScreen(page: Page, id: string) {
  await page.getByTestId(`bw-screen-${id}`).click();
  await expect(page.getByTestId(`bw-screen-${id}`)).toHaveAttribute("aria-current", "true");
}
export async function convert(page: Page) {
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
}
export async function approve(page: Page) {
  await page.getByTestId("version-status").click();
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
}
export async function openAgents(page: Page) {
  await expect(page.getByTestId("project-agents-open").or(page.getByTestId("version-status")).first()).toBeVisible();
  if (await page.getByTestId("project-agents-open").isVisible()) await page.getByTestId("project-agents-open").click();
  else {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId("project-agents-open-panel").click();
  }
  await expect(page.getByTestId("agents-view")).toBeVisible();
  await expect(page.getByTestId("discovery")).toHaveAttribute("data-generation", /\d+/);
}
export async function tryIt(page: Page, c: string) {
  await page.getByTestId(`agents-try-${c}-1`).click();
  await expect(page.getByTestId("agent-simulation")).toBeVisible();
}

export const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");
export const SLOTS = (): Json => ({
  id: "ex.kept-slots",
  name: "Open slots",
  intent: "scheduling",
  prompt: "the open slots",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "scheduling",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Open slots" },
        ...[["Tuesday 10:00", "2 left"], ["Friday 09:30", "1 left"]].map(([time, left]) => ({ component: "card", children: [{ component: "text", text: time }, { component: "badge", props: { label: left } }] })),
      ],
    },
  },
});

/**
 * A project with the sign-up screen (A) and the open-slots screen (B), each converted as kept and approved through the
 * ordinary controls. With `headline`, A first gains a text data field "Headline" that nothing on it shows.
 */
export async function twoApproved(page: Page, name: string, options: { headline?: boolean } = {}): Promise<{ id: string; a: string; b: string }> {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
  await openScreen(page, "ex.kept-signup");
  await convert(page);
  if (options.headline) {
    await page.getByTestId("add-data-field").click();
    await page.getByTestId("new-field-name").fill("Headline");
    await page.getByTestId("new-field-example").fill("Welcome back");
    await page.getByTestId("new-field-add").click();
    await expect(page.getByTestId("data-field-headline")).toBeVisible();
    await page.getByTestId("draft-run-checks").click();
  }
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  const a = await compositionId(page, id);
  await page.getByTestId("nav-build").click();
  await openScreen(page, "ex.kept-slots");
  await convert(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  return { id, a, b: await compositionId(page, id) };
}

/** A second tab on the same project, on composition `c`. */
export async function otherTab(context: BrowserContext, c: string): Promise<Page> {
  const b = await context.newPage();
  await b.setViewportSize({ width: 1280, height: 800 });
  await b.goto("/");
  await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await expect(b.getByTestId(`gallery-open-${c}`).or(b.getByTestId("version-status")).first()).toBeVisible();
  if (await b.getByTestId(`gallery-open-${c}`).isVisible()) await b.getByTestId(`gallery-open-${c}`).click();
  await expect(b.getByTestId("version-status")).toBeVisible();
  return b;
}
export async function withdrawIn(b: Page) {
  await openVersionMenu(b);
  await b.getByTestId("version-option-1").click();
  await openPublish(b);
  await b.getByTestId("withdraw").click();
  await b.getByTestId("withdraw-confirm-button").click();
  await expect(b.getByTestId("approval-withdrawn")).toBeVisible({ timeout: 20_000 });
}
export async function restoreIn(b: Page) {
  await openPublish(b);
  await b.getByTestId("approval-withdrawn").getByTestId("restore").click();
  await b.getByTestId("restore-confirm-button").click();
  await expect(b.getByTestId("approval-withdrawn")).toHaveCount(0, { timeout: 20_000 });
}
