/**
 * A5 INDEPENDENT REVIEW (reviewer's harness; not part of the candidate). Shared set-up for the reviewer's browser probes:
 * projects made through ordinary controls (a kept screen converted, checked and approved), a second tab that withdraws
 * and restores, and a controllable gate.
 *
 * The gate. Every async step of discovery, authorization and resolution hashes (composition pins, definition hashes)
 * through `crypto.subtle.digest`, and reads the device authority from IndexedDB. The probe wraps both, in the page only:
 * - mode "pass": nothing is held (the default; the app behaves as built);
 * - mode "hold": every new digest waits in a queue until released;
 * - mode "armed": digests pass until `armReads` more authority reads have completed, then the gate holds.
 * `__release(n)` lets the oldest n held digests run. Holding a digest only delays the app's own promise; nothing is
 * changed, skipped or answered by the probe. This is how a slow device, a long composition or a busy tab would order
 * the same work, made deterministic.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start } from "./v5";
import { confirmApproval, openPublish, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
export const PREFIX = "composer.experimental.workspace.";
export const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
export const SHOTS = process.env.A5R_SHOTS ?? "/tmp/claude-0/s/061037598912/scratchpad/ev/shots";

export const GATE = () => {
  const w = window as any;
  if (w.__g) return;
  const subtle = crypto.subtle;
  const orig = subtle.digest.bind(subtle);
  const g = { mode: "pass", armReads: 0, armDigests: 0, logDigests: false, queue: [] as Array<() => void>, digests: 0, reads: 0, held: 0, events: [] as string[] };
  w.__g = g;
  const t0 = performance.now();
  (subtle as any).digest = function (alg: any, data: any) {
    g.digests++;
    if (g.logDigests) g.events.push(`${Math.round(performance.now() - t0)} digest #${g.digests} (${data?.byteLength ?? "?"} bytes, mode ${g.mode})`);
    if (g.mode === "countdown") {
      g.armDigests--;
      if (g.armDigests < 0) g.mode = "hold";
    }
    if (g.mode === "hold") {
      g.held++;
      g.events.push(`${Math.round(performance.now() - t0)} digest HELD #${g.digests}`);
      return new Promise((res, rej) => g.queue.push(() => orig(alg, data).then(res, rej)));
    }
    return orig(alg, data);
  };
  const origGet = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: any[]) {
    const req = (origGet as any).apply(this, a) as IDBRequest;
    if (this.name === "authority") {
      req.addEventListener("success", () => {
        g.reads++;
        g.events.push(`${Math.round(performance.now() - t0)} authority read #${g.reads} (mode ${g.mode})`);
        if (g.mode === "armed") {
          g.armReads--;
          if (g.armReads <= 0) g.mode = g.armDigests > 0 ? "countdown" : "hold";
        }
      });
    }
    return req;
  };
  w.__release = (n?: number) => {
    let k = 0;
    while (g.queue.length && (n === undefined || k < n)) {
      g.queue.shift()!();
      k++;
    }
    g.events.push(`${Math.round(performance.now() - t0)} released ${k}`);
    return k;
  };
  // Every text the simulation's live region ever held, and every moment the drawn surface and the chosen reference
  // disagree (checked on each DOM change).
  w.__said = [] as string[];
  w.__mismatch = [] as string[];
  new MutationObserver(() => {
    const said = document.querySelector('[data-testid="sim-said"]')?.textContent ?? "";
    if (said && w.__said.at(-1) !== said) w.__said.push(said);
  }).observe(document, { subtree: true, childList: true, characterData: true });
};

export const gate = {
  install: (page: Page) => page.addInitScript(GATE),
  mode: (page: Page, mode: "pass" | "hold" | "armed", armReads = 0, armDigests = 0) => page.evaluate(([m, n, d]) => { const g = (window as any).__g; g.mode = m; g.armReads = n; g.armDigests = d; }, [mode, armReads, armDigests] as const),
  logDigests: (page: Page, on: boolean) => page.evaluate((v) => ((window as any).__g.logDigests = v), on),
  release: (page: Page, n?: number) => page.evaluate((k) => (window as any).__release(k ?? undefined), n ?? null),
  state: (page: Page) => page.evaluate(() => { const g = (window as any).__g; return { mode: g.mode, queued: g.queue.length, digests: g.digests, reads: g.reads, held: g.held }; }),
  events: (page: Page) => page.evaluate(() => (window as any).__g.events.slice(-60) as string[]),
  said: (page: Page) => page.evaluate(() => (window as any).__said as string[]),
  waitQueued: async (page: Page, n = 1, timeout = 15_000) => {
    await expect.poll(async () => (await gate.state(page)).queued, { timeout }).toBeGreaterThanOrEqual(n);
  },
};

export async function records(page: Page, id: string): Promise<Record<string, Json>> {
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
export async function tryIt(page: Page, c: string, n = 1) {
  await page.getByTestId(`agents-try-${c}-${n}`).click();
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
        ...[["Tuesday 10:00", "2 left"], ["Wednesday 14:00", "5 left"], ["Friday 09:30", "1 left"]].map(([time, left]) => ({ component: "card", children: [{ component: "text", text: time }, { component: "badge", props: { label: left } }] })),
      ],
    },
  },
});

/** A project with the sign-up screen (A) and the open-slots screen (B), each converted as kept and approved. */
export async function twoApproved(page: Page, name: string): Promise<{ id: string; a: string; b: string }> {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
  await openScreen(page, "ex.kept-signup");
  await convert(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  const a = await compositionId(page, id);
  await page.getByTestId("nav-build").click();
  await openScreen(page, "ex.kept-slots");
  await convert(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  const b = await compositionId(page, id);
  return { id, a, b };
}

/** A second tab on the same project, showing composition `c` v1's Approval section. */
export async function otherTab(context: BrowserContext, c: string): Promise<Page> {
  const b = await context.newPage();
  await b.setViewportSize({ width: 1280, height: 800 });
  await b.goto("/");
  await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await expect(b.getByTestId(`gallery-open-${c}`).or(b.getByTestId("version-status")).first()).toBeVisible();
  if (await b.getByTestId(`gallery-open-${c}`).isVisible()) await b.getByTestId(`gallery-open-${c}`).click();
  await expect(b.getByTestId("version-status")).toBeVisible();
  if (!(await b.getByTestId("version-select").getAttribute("aria-label").then((l) => l ?? "")).length) void 0;
  return b;
}
export async function showComposition(b: Page, c: string) {
  if (!(await b.getByTestId("version-status").isVisible()) || !(await b.url()).length) return;
  await b.getByTestId("nav-compositions").click();
  if (await b.getByTestId(`gallery-open-${c}`).isVisible()) await b.getByTestId(`gallery-open-${c}`).click();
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

/** What the simulation shows now, read from the page. */
export async function simState(page: Page) {
  return page.evaluate(() => {
    const q = (t: string) => document.querySelector(`[data-testid="${t}"]`) as HTMLElement | null;
    const surface = q("sim-surface");
    const tech = q("sim-technical");
    return {
      chosen: q("agent-simulation")?.getAttribute("data-reference") ?? null,
      surface: surface ? surface.innerText.replace(/\s+/g, " ").trim().slice(0, 160) : null,
      stale: !!q("sim-stale"),
      unavailable: q("sim-unavailable")?.innerText.replace(/\s+/g, " ").trim() ?? null,
      refusal: q("sim-refusal")?.innerText.replace(/\s+/g, " ").trim().slice(0, 200) ?? null,
      description: q("sim-description")?.querySelector("strong")?.textContent ?? null,
      found: q("sim-found-count")?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      show: q("sim-show")?.textContent ?? null,
      fill: q("sim-step-fill")?.innerText.replace(/\s+/g, " ").trim().slice(0, 120) ?? null,
      technical: tech ? tech.textContent!.replace(/\s+/g, " ").trim().slice(0, 240) : null,
      note: q("sim-action-note")?.innerText.replace(/\s+/g, " ").trim() ?? null,
      said: q("sim-said")?.textContent ?? null,
    };
  });
}

/** A data field added through the editor's own control (as the A5 spec's helper does). */
export async function addTextField(page: Page, name: string, example: string, as: string) {
  await page.getByTestId("add-data-field").click();
  await expect(page.getByTestId("add-data-field-form")).toBeVisible();
  await page.getByTestId("new-field-name").fill(name);
  await page.getByTestId("new-field-example").fill(example);
  await page.getByTestId("new-field-add").click();
  await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
  await expect(page.getByTestId(`data-field-${as}`)).toBeVisible();
}
/** A project whose sign-up composition declares a text field "Headline" that nothing on the surface shows (unused). */
export async function withUnusedField(page: Page, name: string): Promise<{ id: string; a: string; b: string }> {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
  await openScreen(page, "ex.kept-signup");
  await convert(page);
  await addTextField(page, "Headline", "Welcome back", "headline");
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /pass|fail/, { timeout: 30_000 });
  const checks = await page.getByTestId("version-status").getAttribute("data-checks");
  if (checks === "pass") await approve(page);
  const a = await compositionId(page, id);
  await page.getByTestId("nav-build").click();
  await openScreen(page, "ex.kept-slots");
  await convert(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  const b = await compositionId(page, id);
  return { id, a: checks === "pass" ? a : `UNAPPROVED:${a}`, b };
}
