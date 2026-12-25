/* Assessment helpers (scratch only): set-up copied unchanged from the two review probes. */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect } from "./a2ui-version";
import { FLOWS, SCREENS, newProject, screen, seed, start } from "./v5";
import { toProjects } from "./a6-3b";
import { openSample, openVersionMenu, showInspector } from "./workspace";
const note = (o: Record<string, unknown>) => {
  if (process.env.ACCEPT_OBS) appendFileSync(process.env.ACCEPT_OBS, JSON.stringify(o) + "\n");
};
export const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
const r1 = (n: number) => Math.round(n * 10) / 10;
const vp = (page: Page, s: string) => {
  const [width, height] = s.split("x").map(Number) as [number, number];
  return page.setViewportSize({ width, height });
};
const frames = (page: Page, n = 3) =>
  page.evaluate((k) => new Promise<void>((done) => {
    const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done());
    step(k);
  }), n);
const q = (t: string) => `[data-testid="${t}"]`;
type Box = { left: number; top: number; right: number; bottom: number };
const boxOf = (page: Page, sel: string) =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    if (!r.width) return null;
    const hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, pressable: !!hit && (hit === e || e.contains(hit)) };
  }, sel);
const putNearest = (page: Page, sel: string, at: number) =>
  page.evaluate(([s, y]) => {
    (document.activeElement as HTMLElement | null)?.blur();
    let e = document.querySelector<HTMLElement>(s as string);
    while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement;
    const x = e ?? (document.scrollingElement as HTMLElement);
    x.scrollTop = y as number;
    return x.scrollHeight - x.clientHeight;
  }, [sel, at] as const);
/** How many of 21 points over `box` the acting button is under, now. */
const under = (page: Page, box: Box, acting: string) =>
  page.evaluate(([b, s]) => {
    const a = document.querySelector(s as string);
    if (!a) return -1;
    let n = 0;
    for (const fx of [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98])
      for (const fy of [0.08, 0.5, 0.92]) {
        const e = document.elementFromPoint((b as Box).left + fx * ((b as Box).right - (b as Box).left), (b as Box).top + fy * ((b as Box).bottom - (b as Box).top));
        if (e && (e === a || a.contains(e))) n += 1;
      }
    return n;
  }, [box, acting] as const);

interface Case {
  id: string;
  name: string;
  sizes: string[];
  opener: string;
  acting: string;
  /** Closes the confirmation without acting. */
  safe: string;
  ready: (page: Page, size: string) => Promise<void>;
  /** Before each press: `at` is a scroll position. */
  before?: (page: Page, at: number) => Promise<void>;
  /** The page scrolls the control, not a box of its own. */
  pages?: boolean;
  acted: (page: Page) => Promise<boolean>;
}
const FINAL = { id: "notification-settings", version: 1, status: "approved", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
async function finalized(page: Page, s: string) {
  await vp(page, s);
  await start(page);
  const id = await newProject(page, `inv ${s}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click();
  await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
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
}
const closeSheets = async (page: Page) => {
  if ((await page.getByTestId("composition-library").getAttribute("data-layout")) !== "narrow") return;
  for (const p of ["inspector", "library"]) {
    const c = page.locator(`#cl-${p}`).getByRole("button", { name: "Close", exact: true });
    if (await c.isVisible()) {
      await c.click();
      await frames(page, 4);
    }
  }
};
const build = async (page: Page, s: string) => {
  await vp(page, s);
  await start(page);
  const id = await newProject(page, `inv ${s}`);
  await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
};
const listed = async (page: Page, id: string) => {
  if (!(await page.getByTestId(id).isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId(id).click();
};
const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");
const SMALL = ["320x568", "360x640", "390x844", "640x360", "844x390", "1024x768", "1440x900"];
const projects = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as unknown[]).length);
const EXPERIMENTAL: Case[] = [
  { id: "IS-RL-11", name: "Approve on this device… (Checks tab)", sizes: SMALL, opener: q("approve-protocol"), acting: q("approve-confirm-button"), safe: `${q("approve-confirm")} button:last-child`, ready: async (p, s) => { await finalized(p, s); await showInspector(p); await p.getByTestId("tab-checks").click(); await expect(p.getByTestId("approve-protocol")).toBeVisible(); }, acted: async (p) => (await standing(p)) === "device" },
  { id: "IS-RL-11t", name: "Approve on this device… (toolbar)", sizes: ["320x568", "390x844", "640x360", "1440x900"], opener: q("primary-approve-protocol"), acting: q("approve-confirm-button"), safe: `${q("approve-confirm")} button:last-child`, ready: finalized, before: closeSheets, pages: true, acted: async (p) => (await standing(p)) === "device" },
  { id: "IS-RL-12a", name: "Remove…, a project (its card's menu)", sizes: SMALL, opener: '[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm"])', acting: '[data-testid^="project-delete-confirm-"]', safe: `${q("project-remove-dialog")} button:not([data-testid^="project-delete-confirm"])`, ready: async (p, s) => { await vp(p, s); await start(p); await newProject(p, `inv ${s}`); await toProjects(p); }, pages: true, before: async (p, at) => { await p.evaluate((y) => window.scrollTo(0, y), at); if (!(await p.locator('[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm"])').isVisible())) await p.locator('[data-testid^="project-menu-"]').first().click(); await expect(p.locator('[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm"])')).toBeVisible(); }, acted: async (p) => (await projects(p)) === 0 },
  { id: "IS-RL-12b", name: "Discard draft vN… (version menu)", sizes: SMALL, opener: q("version-discard"), acting: q("discard-confirm-button"), safe: `${q("discard-confirm")} button:last-child`, ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); }, pages: true, before: async (p, at) => { await closeSheets(p); await p.evaluate((y) => window.scrollTo(0, y), at); await openVersionMenu(p); await p.getByTestId("version-discard").scrollIntoViewIfNeeded(); }, acted: async (p) => (await p.getByTestId("version-status").count()) === 0 || (await standing(p)) !== "draft" },
  { id: "IS-RL-13a", name: "Remove step…, a journey's step (Build)", sizes: SMALL, opener: q("bw-step-remove"), acting: q("bw-step-remove-confirm"), safe: q("bw-step-remove-cancel"), ready: async (p, s) => { await build(p, s); await listed(p, "bw-journey-flow.onboard"); if (!(await p.getByTestId("bw-step-remove").isVisible())) await p.getByTestId("bw-toggle-inspector").click(); await expect(p.getByTestId("bw-step-remove")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { f: string }).f = JSON.stringify(Object.entries(localStorage).filter(([k]) => k.includes("project.flows"))))); }, acted: (p) => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.includes("project.flows"))) !== (window as unknown as { f: string }).f) },
  { id: "IS-RL-13b", name: "Remove…, a kept screen (Build)", sizes: SMALL, opener: q("bw-remove-screen"), acting: q("bw-remove-confirm"), safe: q("bw-remove-keep"), ready: async (p, s) => { await build(p, s); await listed(p, "bw-screen-ex.kept-notify"); if (!(await p.getByTestId("bw-remove-screen").isVisible())) await p.getByTestId("bw-toggle-inspector").click(); await expect(p.getByTestId("bw-remove-screen")).toBeVisible(); }, acted: async (p) => (await p.getByTestId("bw-remove-screen").count()) === 0 && (await p.getByTestId("bw-remove-question").count()) === 0 },
];
const NEAR: Case[] = [
  { id: "data-field", name: "Remove, a data field (inspector)", sizes: ["320x568", "360x640", "390x844", "1440x900"], opener: q("data-field-roomNote-remove"), acting: q("data-field-roomNote-remove-confirm"), safe: q("data-field-roomNote-keep"), ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); await showInspector(p); await p.getByTestId("add-data-field").click(); await p.getByTestId("new-field-name").fill("Room note"); await p.getByTestId("new-field-required").uncheck(); await p.getByTestId("new-field-add").click(); await expect(p.getByTestId("data-field-roomNote")).toBeVisible(); }, acted: async (p) => (await p.getByTestId("data-field-roomNote").count()) === 0 },
  { id: "structure", name: "Remove, an element (Structure's toolbar)", sizes: ["390x844", "640x360", "844x390"], opener: q("tt-remove"), acting: q("tt-remove-confirm"), safe: `${q("tt-remove-panel")} .cl-tt__actions button:last-child`, ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); const lib = async () => { if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") { await closeSheets(p); await p.getByTestId("toggle-library").click(); } if (!(await p.getByTestId("structure-tree").isVisible())) await p.getByTestId("view-structure").click(); await expect(p.getByTestId("structure-tree")).toBeVisible(); }; await lib(); await p.getByTestId("structure-tree").getByRole("treeitem").last().evaluate((e) => (e as HTMLElement).click()); await frames(p, 6); await lib(); await expect(p.getByTestId("tt-remove")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { n: number }).n = document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length)); }, acted: (p) => p.evaluate(() => document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length < (window as unknown as { n: number }).n) },
];
const sizeOf = (s: string) => { const [width, height] = s.split("x").map(Number); return { width: width!, height: height! }; };
const stateIds = (page: Page) => page.locator('[data-testid^="state-row-"]').evaluateAll((rows) => rows.map((r) => r.getAttribute("data-testid")!.slice("state-row-".length)));
async function withStates(page: Page, size: string, dependents: boolean) {
  await page.setViewportSize(sizeOf(size));
  await converted(page, `accept ${size}`); await showInspector(page);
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

export { note, r1, vp, frames, q, boxOf, putNearest, finalized, converted, closeSheets, build, listed, standing, projects, EXPERIMENTAL, NEAR, withStates, stateIds, sampleApproval, projectApproval, withdrawnFirst, conditionsOpen, start, newProject, seed, screen, SCREENS, FLOWS, toProjects, showInspector, openVersionMenu, openSample };
export type { Case };
