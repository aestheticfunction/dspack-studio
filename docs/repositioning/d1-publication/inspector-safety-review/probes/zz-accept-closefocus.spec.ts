/**
 * Inspector Interaction Safety acceptance review only (not part of any suite): what the helper correction at ef61734
 * waits for.
 *
 * Closing the inspector's sheet gives focus back to its toggle from a zero timer (library.tsx, closeDrawer; not changed
 * by the pull request). The candidate's tests closed the sheet, focused the version button and pressed a key; ef61734
 * makes them wait for the toggle to have focus first. This probe shows the application's side of that, in the page
 * itself and with no test timing in it:
 *
 *   CF1  the sheet closed by its Close button 12 times: how long after the click the toggle has focus, and how long
 *        after the sheet is gone.
 *   CF2  the same, but the version button is focused from inside the page in the same task as the click, after the
 *        sheet is gone: where focus is 150 ms later (the timer takes it back, or it does not), and what ArrowUp then does.
 *   CF3  the same, with the focus made only once the toggle has had it: where focus is 150 ms later.
 *   CF4  in each: how far the page has scrolled when the sheet has gone and once the toggle has focus, and what then
 *        stands where Close was pressed.
 *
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


for (const size of sizesOr(["360x640", "640x360"]))
  test(`CF ${size}: closing the sheet gives focus back to its toggle from a timer; a focus made before that is taken back`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await sampleApproval(page, size);
    const run = (mode: "none" | "at-once" | "after") =>
      page.evaluate(async (mode) => {
        const panel = document.querySelector<HTMLElement>('[data-testid="inspector"]')!;
        const close = [...panel.querySelectorAll<HTMLButtonElement>("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim() === "Close")!;
        const version = document.querySelector<HTMLElement>('[data-testid="version-select"]')!;
        const toggle = () => document.querySelector<HTMLElement>('[data-testid="toggle-inspector"]');
        // CF4: where the page is scrolled to, and what stands where Close was pressed, when the sheet has gone and again
        // once the toggle has focus (taking focus can scroll the page to show the toggle).
        const cb = close.getBoundingClientRect();
        const [cx, cy] = [(cb.left + cb.right) / 2, (cb.top + cb.bottom) / 2];
        const whatAt = () => { const e = document.elementFromPoint(cx, cy); return e?.closest("[data-testid]")?.getAttribute("data-testid") ?? e?.tagName.toLowerCase() ?? null; };
        const scrollBefore = window.scrollY;
        const t0 = performance.now();
        let toggleAt = -1;
        let goneAt = -1;
        const seen = (e: FocusEvent) => { if (toggleAt < 0 && e.target === toggle()) toggleAt = performance.now() - t0; };
        document.addEventListener("focusin", seen, true);
        close.click();
        // The sheet is gone when the panel is no longer shown; looked for at once and then every microtask and task.
        // (Not offsetParent: the sheet is fixed, and a fixed box has none. The first form of this probe used it and so took the
        // sheet for gone at once.)
        const gone = () => { const p = document.querySelector<HTMLElement>('[data-testid="inspector"]'); return !p || p.getClientRects().length === 0 || getComputedStyle(p).visibility === "hidden" || !p.contains(document.elementFromPoint(cx, cy)); };
        let focusedVersionAt = -1;
        const first = gone();
        const whenGone = first ? { scrollY: window.scrollY, under: whatAt() } : null;
        const focusVersion = () => { version.focus(); focusedVersionAt = performance.now() - t0; };
        if (first) goneAt = 0;
        if (mode === "at-once" && first) focusVersion();
        for (let i = 0; i < 400 && (goneAt < 0 || (mode === "after" && focusedVersionAt < 0)); i += 1) {
          await new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
          if (goneAt < 0 && gone()) { goneAt = performance.now() - t0; if (mode === "at-once") focusVersion(); }
          if (mode === "after" && toggleAt >= 0 && focusedVersionAt < 0) focusVersion();
        }
        await new Promise((r) => setTimeout(r, 150));
        document.removeEventListener("focusin", seen, true);
        const active = document.activeElement as HTMLElement | null;
        return { pageScrolledBy: Math.round((window.scrollY - scrollBefore) * 10) / 10, underCloseWhenGone: whenGone?.under ?? null, scrolledWhenGone: whenGone ? whenGone.scrollY - scrollBefore : null, underCloseAfter: whatAt(), goneAt: Math.round(goneAt * 10) / 10, toggleAt: Math.round(toggleAt * 10) / 10, focusedVersionAt: Math.round(focusedVersionAt * 10) / 10, focusAfter: active?.getAttribute("data-testid") ?? active?.tagName ?? null };
      }, mode);
    const out: Record<string, unknown[]> = { none: [], "at-once": [], after: [] };
    for (const mode of ["none", "at-once", "after"] as const)
      for (let i = 0; i < 12; i += 1) {
        await showInspector(page);
        await frames(page, 6);
        const r = await run(mode);
        // What ArrowUp then does: the menu opens with its last item focused only if the version button has focus.
        let key: string | null = null;
        if (mode !== "none") {
          await page.keyboard.press("ArrowUp");
          await frames(page, 4);
          key = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-testid") ?? null);
          await page.keyboard.press("Escape");
          await frames(page, 2);
        }
        out[mode]!.push({ ...r, afterArrowUp: key });
      }
    note({ p: "CF", size, v: versionOf(info), out });
  });
