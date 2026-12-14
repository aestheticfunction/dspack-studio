/**
 * A5 CORRECTIONS REVIEW (reviewer's harness; not part of the candidate). An independent gate and recorder for the
 * revised simulation's lifecycle, written for this review; it does not use the candidate's e2e/a5-gate.ts.
 *
 * Gate (in the page only; nothing is answered, skipped or changed, only delayed):
 * - every `crypto.subtle.digest` call can be held: mode "pass" (none), "hold" (all new), or "armed" (pass until `armReads`
 *   more authority reads have completed, then `armDigests` more digests, then hold). Held calls can be released oldest
 *   first, newest first, or by index, so operations can complete in an order other than the one they started in;
 * - every authority read (IndexedDB `get` on the store named "authority") is logged with what it saw: the record's
 *   generation, how many approvals and withdrawals it held;
 * - BroadcastChannel delivery on any channel whose name ends in ".authority" can be held and later delivered (a tab that
 *   has not yet received another tab's change);
 * - the project's IndexedDB transactions can be made to throw (a closing connection).
 *
 * Recorder: every mutation record that adds or removes a simulation element of interest (surface, refusal, unavailable,
 * unreadable, set-aside, action note, technical details, earlier-data marks) is logged from the record itself, with the
 * reference chosen at that moment, so an element added and removed before any observer callback is still seen. A
 * requestAnimationFrame sampler logs every distinct painted state. The live region's every text is logged in order.
 */
import type { Page } from "@playwright/test";
import { expect } from "./a2ui-version";

export const CR_GATE = () => {
  const w = window as any;
  if (w.__cr) return;
  const t0 = performance.now();
  const now = () => Math.round(performance.now() - t0);
  const g: any = {
    mode: "pass", armReads: 0, armDigests: 0, queue: [] as Array<{ n: number; at: number; run: () => void }>, digests: 0, reads: 0,
    readLog: [] as string[], events: [] as string[], failTx: false, bcHold: false, bcQueue: [] as Array<() => void>, bcSeen: 0,
    adds: [] as any[], frames: [] as any[], said: [] as any[], errors: [] as string[], log: true,
  };
  w.__cr = g;
  const ev = (e: string) => g.log && g.events.push(`${now()} ${e}`);
  // Digests.
  const subtle = crypto.subtle;
  const orig = subtle.digest.bind(subtle);
  (subtle as any).digest = function (alg: any, data: any) {
    const n = ++g.digests;
    if (g.mode === "countdown" && --g.armDigests < 0) g.mode = "hold";
    if (g.mode === "hold") {
      ev(`digest ${n} HELD`);
      return new Promise((res, rej) => g.queue.push({ n, at: now(), run: () => orig(alg, data).then(res, rej) }));
    }
    ev(`digest ${n}`);
    return orig(alg, data);
  };
  const run = (items: Array<{ n: number; run: () => void }>) => items.forEach((i) => { ev(`release digest ${i.n}`); i.run(); });
  w.__crRelease = (how: "oldest" | "newest" | "all" | number[], count = 1) => {
    let out: Array<{ n: number; run: () => void }> = [];
    if (how === "all") out = g.queue.splice(0);
    else if (how === "oldest") out = g.queue.splice(0, count);
    else if (how === "newest") out = g.queue.splice(Math.max(0, g.queue.length - count)).reverse();
    else {
      const idx = new Set(how);
      out = g.queue.filter((_: unknown, i: number) => idx.has(i));
      g.queue = g.queue.filter((_: unknown, i: number) => !idx.has(i));
    }
    run(out);
    return out.map((o) => o.n);
  };
  // Authority reads.
  const origGet = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: any[]) {
    const req = (origGet as any).apply(this, a) as IDBRequest;
    if (this.name === "authority")
      req.addEventListener("success", () => {
        const r = req.result as any;
        g.reads++;
        const seen = r ? `gen ${r.generation} approvals ${r.approvals?.length ?? "?"} withdrawn ${r.withdrawn?.length ?? "?"}` : "none";
        g.readLog.push(`${now()} read ${g.reads} (${g.mode}) ${seen}`);
        ev(`read ${g.reads} ${seen}`);
        if (g.mode === "armed" && --g.armReads <= 0) g.mode = g.armDigests > 0 ? "countdown" : "hold";
      });
    return req;
  };
  const origTx = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...args: any[]) {
    if (g.failTx && this.name.startsWith("composer.experimental.workspace.project.")) {
      ev("transaction refused (closing)");
      throw new DOMException("The database connection is closing.", "InvalidStateError");
    }
    return (origTx as any).apply(this, args);
  };
  // BroadcastChannel: the authority's change messages can be held.
  const desc = Object.getOwnPropertyDescriptor(BroadcastChannel.prototype, "onmessage")!;
  Object.defineProperty(BroadcastChannel.prototype, "onmessage", {
    configurable: true,
    get() { return (this as any).__crFn ?? null; },
    set(fn: any) {
      const ch = this as BroadcastChannel;
      (ch as any).__crFn = fn;
      desc.set!.call(ch, fn ? (e: MessageEvent) => {
        if (ch.name.endsWith(".authority")) {
          g.bcSeen++;
          if (g.bcHold) { ev(`broadcast HELD on ${ch.name.slice(-30)}`); g.bcQueue.push(() => fn.call(ch, e)); return; }
          ev("broadcast delivered");
        }
        fn.call(ch, e);
      } : null);
    },
  });
  w.__crDeliver = () => { const q = g.bcQueue.splice(0); q.forEach((f: () => void) => { ev("broadcast delivered (late)"); f(); }); return q.length; };
  // Recorder.
  const IDS = ["sim-surface", "sim-refusal", "sim-unavailable", "sim-unreadable", "sim-set-aside", "sim-action-note", "sim-technical", "sim-stale", "sim-earlier-press"];
  const chosen = () => document.querySelector('[data-testid="agent-simulation"]')?.getAttribute("data-reference") ?? null;
  const find = (n: Node): Element[] => {
    if (!(n instanceof Element)) return [];
    const out: Element[] = [];
    if (IDS.includes(n.getAttribute("data-testid") ?? "")) out.push(n);
    n.querySelectorAll(IDS.map((i) => `[data-testid="${i}"]`).join(",")).forEach((e) => out.push(e));
    return out;
  };
  const text = (e: Element | null, k = 140) => (e ? ((e as HTMLElement).innerText || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, k) : null);
  new MutationObserver((records) => {
    for (const r of records) {
      for (const n of r.addedNodes) for (const e of find(n)) g.adds.push({ t: now(), op: "add", id: e.getAttribute("data-testid"), surface: e.getAttribute("data-surface"), chosen: chosen(), text: text(e) });
      for (const n of r.removedNodes) for (const e of find(n)) g.adds.push({ t: now(), op: "remove", id: e.getAttribute("data-testid"), surface: e.getAttribute("data-surface"), chosen: chosen(), text: text(e, 60) });
    }
    const said = document.querySelector('[data-testid="sim-said"]')?.textContent ?? "";
    if (said && g.said.at(-1)?.text !== said) g.said.push({ t: now(), chosen: chosen(), text: said });
  }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-reference", "aria-disabled"] });
  const q = (id: string) => document.querySelector(`[data-testid="${id}"]`);
  const frame = () => {
    const show = q("sim-show");
    const s = {
      chosen: chosen(),
      surface: q("sim-surface") ? `${q("sim-surface")!.getAttribute("data-surface")}: ${text(q("sim-surface"), 50)}` : null,
      technical: text(q("sim-technical"), 90),
      refusal: text(q("sim-refusal"), 60),
      unavailable: text(q("sim-unavailable"), 80),
      unreadable: text(q("sim-unreadable"), 60),
      setAside: !!q("sim-set-aside"),
      stale: !!q("sim-stale"),
      note: text(q("sim-action-note"), 80),
      show: show ? `${show.textContent}${show.getAttribute("aria-disabled") ? " (disabled)" : ""}` : null,
      busy: /Showing…/.test(text(q("sim-step-show"), 400) ?? ""),
    };
    const k = JSON.stringify(s);
    if (g.frames.at(-1)?.k !== k) g.frames.push({ t: now(), k, s });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.addEventListener("unhandledrejection", (e) => g.errors.push(`unhandled rejection: ${String((e.reason as Error)?.message ?? e.reason)}`));
  window.addEventListener("error", (e) => g.errors.push(`error: ${e.message}`));
};

export const cr = {
  install: (page: Page) => page.addInitScript(CR_GATE),
  mode: (page: Page, mode: "pass" | "hold" | "armed", armReads = 0, armDigests = 0) =>
    page.evaluate(([m, r, d]) => Object.assign((window as any).__cr, { mode: m, armReads: r, armDigests: d }), [mode, armReads, armDigests] as const),
  release: (page: Page, how: "oldest" | "newest" | "all" | number[], count = 1) => page.evaluate(([h, c]) => (window as any).__crRelease(h, c), [how, count] as const),
  state: (page: Page) => page.evaluate(() => { const g = (window as any).__cr; return { mode: g.mode as string, queued: g.queue.length as number, reads: g.reads as number, digests: g.digests as number, bcQueued: g.bcQueue.length as number, bcSeen: g.bcSeen as number }; }),
  queue: (page: Page) => page.evaluate(() => (window as any).__cr.queue.map((x: any) => ({ n: x.n, at: x.at }))),
  bcHold: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__cr.bcHold = v), on),
  deliver: (page: Page) => page.evaluate(() => (window as any).__crDeliver() as number),
  failTx: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__cr.failTx = v), on),
  /** Marks: the current lengths of every log, so a check can look only at what came after. */
  mark: (page: Page) => page.evaluate(() => { const g = (window as any).__cr; return { adds: g.adds.length, frames: g.frames.length, said: g.said.length, events: g.events.length, reads: g.reads as number, readLog: g.readLog.length }; }),
  since: (page: Page, m: { adds: number; frames: number; said: number; events: number; readLog: number }) =>
    page.evaluate((mm) => { const g = (window as any).__cr; return { adds: g.adds.slice(mm.adds), frames: g.frames.slice(mm.frames).map((f: any) => ({ t: f.t, ...f.s })), said: g.said.slice(mm.said), events: g.events.slice(mm.events), readLog: g.readLog.slice(mm.readLog) }; }, m),
  errors: (page: Page) => page.evaluate(() => [...(window as any).__cr.errors] as string[]),
  waitQueued: async (page: Page, n = 1, timeout = 15_000) => expect.poll(async () => (await cr.state(page)).queued, { timeout }).toBeGreaterThanOrEqual(n),
  /** Release every held digest and stop holding, then let the app finish. */
  drain: async (page: Page) => {
    await cr.mode(page, "pass");
    await cr.release(page, "all");
    await expect.poll(async () => (await cr.state(page)).queued).toBe(0);
  },
};

/** The simulation as painted now. */
export const painted = (page: Page) =>
  page.evaluate(() => {
    const q = (t: string) => document.querySelector(`[data-testid="${t}"]`) as HTMLElement | null;
    const t = (e: HTMLElement | null, k = 200) => (e ? e.innerText.replace(/\s+/g, " ").trim().slice(0, k) : null);
    return {
      chosen: q("agent-simulation")?.getAttribute("data-reference") ?? null,
      surfaceId: q("sim-surface")?.getAttribute("data-surface") ?? null,
      surface: t(q("sim-surface"), 120),
      technical: q("sim-technical")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 300) ?? null,
      description: q("sim-description")?.querySelector("strong")?.textContent ?? null,
      fill: t(q("sim-step-fill"), 200),
      refusal: t(q("sim-refusal")),
      unavailable: t(q("sim-unavailable")),
      unreadable: t(q("sim-unreadable")),
      setAside: t(q("sim-set-aside")),
      stale: !!q("sim-stale"),
      note: t(q("sim-action-note")),
      show: q("sim-show") ? `${q("sim-show")!.textContent}${q("sim-show")!.getAttribute("aria-disabled") ? " (disabled)" : ""}` : null,
      step4: t(q("sim-step-show"), 300),
      said: q("sim-said")?.textContent ?? null,
    };
  });
