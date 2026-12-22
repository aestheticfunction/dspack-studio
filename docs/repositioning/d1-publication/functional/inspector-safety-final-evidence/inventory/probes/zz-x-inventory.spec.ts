// Evidence only (no suite runs it): the bounded inventory of INSPECTOR-SAFETY.md section 38. For each remaining control that opens an
// approval or a destructive confirmation: pressed for real at each place it can stand (24 px of scroll apart), where the acting
// button then is; then, where the two shared a place, pressed twice there, and whether the second press acted.
// INV_KIND=default runs the default build's own list instead (ART=w-default).
import { expect, frames, note, r2, start, newProject, converted, test, versionOf } from "./lib";
import type { Page } from "@playwright/test";
import { FLOWS, SCREENS, seed } from "/home/user/dspack-studio/e2e/v5";
import { asUpload, newIds, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "/home/user/dspack-studio/e2e/a6-3b";
import { openVersionMenu, showInspector } from "/home/user/dspack-studio/e2e/workspace";
test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, hasTouch: true });
const SIZES = (process.env.IS_SIZES ?? "320x568,390x844,640x360,844x390,1440x900").split(",");
type B = { l: number; t: number; r: number; b: number; hit: boolean };
const box = (page: Page, s: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; const m = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return { l: r.left, t: r.top, r: r.right, b: r.bottom, hit: !!m && (m === e || e.contains(m)) }; }, s) as Promise<B | null>;
const q = (t: string) => `[data-testid="${t}"]`;
const scroller = (page: Page, s: string, at: number) => page.evaluate(([s, at]) => { (document.activeElement as HTMLElement | null)?.blur(); let e: HTMLElement | null = document.querySelector(s as string); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4)) e = e.parentElement; const x = e ?? (document.scrollingElement as HTMLElement); x.scrollTop = at as number; return x.scrollHeight - x.clientHeight; }, [s, at] as const);
const click = (page: Page, s: string) => page.locator(s).first().evaluate((e) => (e as HTMLElement).click());
interface Case { name: string; opener: string; acting: string; safe: string; ready: (page: Page, size: string) => Promise<void>; before?: (page: Page) => Promise<void>; acted: (page: Page) => Promise<boolean> }
const vp = (page: Page, s: string) => { const [width, height] = s.split("x").map(Number) as [number, number]; return page.setViewportSize({ width, height }); };
const FINAL = { id: "notification-settings", version: 1, status: "approved", name: "Notification settings", summary: "Choose how often to hear from us.", parameters: [], data: [], inputs: [], actions: [], states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }], scenarios: [{ id: "example", data: {}, expect: "ok" }] };
async function finalized(page: Page, s: string) {
  await vp(page, s); await start(page); const id = await newProject(page, `inv ${s}`, "shadcn");
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [`composer.experimental.workspace.project.${id}.versions`, JSON.stringify({ schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [FINAL], retired: [] } })]);
  await page.reload(); await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await page.getByTestId("nav-compositions").click(); await page.getByTestId(`gallery-open-${FINAL.id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
const closeSheet = async (page: Page) => { if ((await page.getByTestId("composition-library").getAttribute("data-layout")) !== "narrow") return; for (const p of ["inspector", "library"]) { const c = page.locator(`#cl-${p}`).getByRole("button", { name: "Close", exact: true }); if (await c.isVisible()) { await c.click(); await frames(page); } } };
const build = async (page: Page, s: string) => { await vp(page, s); await start(page); const id = await newProject(page, `inv ${s}`); await seed(page, id, { screens: SCREENS(), flows: FLOWS() }); };
const listed = async (page: Page, id: string) => { if (!(await page.getByTestId(id).isVisible())) await page.getByTestId("bw-toggle-list").click(); await page.getByTestId(id).click(); };
const standing = (page: Page) => page.getByTestId("version-status").getAttribute("data-standing");
const CASES: Case[] = [
  { name: "Discard draft vN… (version menu) > dialog", opener: q("version-discard"), acting: q("discard-confirm-button"), safe: `${q("discard-confirm")} button:last-child`, ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); }, before: async (p) => { await closeSheet(p); await openVersionMenu(p); await p.getByTestId("version-discard").scrollIntoViewIfNeeded(); }, acted: async (p) => (await p.getByTestId("version-status").count()) === 0 || (await standing(p)) !== "draft" },
  { name: "Approve on this device… (Checks tab) > dialog", opener: q("approve-protocol"), acting: q("approve-confirm-button"), safe: `${q("approve-confirm")} button:last-child`, ready: async (p, s) => { await finalized(p, s); await showInspector(p); await p.getByTestId("tab-checks").click(); await expect(p.getByTestId("approve-protocol")).toBeVisible(); }, acted: async (p) => (await standing(p)) === "device" },
  { name: "Approve on this device… (toolbar) > dialog", opener: q("primary-approve-protocol"), acting: q("approve-confirm-button"), safe: `${q("approve-confirm")} button:last-child`, ready: finalized, before: closeSheet, acted: async (p) => (await standing(p)) === "device" },
  { name: "Remove, a data field (inspector)", opener: q("data-field-roomNote-remove"), acting: q("data-field-roomNote-remove-confirm"), safe: q("data-field-roomNote-keep"), ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); await p.getByTestId("add-data-field").click(); await p.getByTestId("new-field-name").fill("Room note"); await p.getByTestId("new-field-required").uncheck(); await p.getByTestId("new-field-add").click(); await expect(p.getByTestId("data-field-roomNote")).toBeVisible(); }, acted: async (p) => (await p.getByTestId("data-field-roomNote").count()) === 0 },
  { name: "Remove, an element (Structure's toolbar)", opener: q("tt-remove"), acting: q("tt-remove-confirm"), safe: `${q("tt-remove-panel")} .cl-tt__actions button:last-child`, ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); const lib = async () => { if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") { await closeSheet(p); await p.getByTestId("toggle-library").click(); } if (!(await p.getByTestId("structure-tree").isVisible())) await p.getByTestId("view-structure").click(); await expect(p.getByTestId("structure-tree")).toBeVisible(); }; await lib(); await p.getByTestId("structure-tree").getByRole("treeitem").last().evaluate((e) => (e as HTMLElement).click()); await frames(p, 6); await lib(); await expect(p.getByTestId("tt-remove")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { n: number }).n = document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length)); }, acted: (p) => p.evaluate(() => document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length < (window as unknown as { n: number }).n) },
  { name: "Remove…, a kept screen (Build)", opener: q("bw-remove-screen"), acting: q("bw-remove-confirm"), safe: q("bw-remove-keep"), ready: async (p, s) => { await build(p, s); await listed(p, "bw-screen-ex.kept-notify"); if (!(await p.getByTestId("bw-remove-screen").isVisible())) await p.getByTestId("bw-toggle-inspector").click(); await expect(p.getByTestId("bw-remove-screen")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { k: number }).k = JSON.stringify(localStorage).split("ex.kept-notify").length)); }, acted: async (p) => (await p.getByTestId("bw-remove-screen").count()) === 0 && (await p.getByTestId("bw-remove-question").count()) === 0 },
  { name: "Remove step…, a journey's step (Build)", opener: q("bw-step-remove"), acting: q("bw-step-remove-confirm"), safe: q("bw-step-remove-cancel"), ready: async (p, s) => { await build(p, s); await listed(p, "bw-journey-flow.onboard"); if (!(await p.getByTestId("bw-step-remove").isVisible())) await p.getByTestId("bw-toggle-inspector").click(); await expect(p.getByTestId("bw-step-remove")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { f: string }).f = JSON.stringify(Object.entries(localStorage).filter(([k]) => k.includes("project.flows"))))); }, acted: (p) => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.includes("project.flows"))) !== (window as unknown as { f: string }).f) },
  { name: "Remove…, a project (its card's menu) > dialog", opener: '[data-testid^="project-delete-"]', acting: '[data-testid^="project-delete-confirm-"]', safe: `${q("project-remove-dialog")} .sh-dialog__actions button:first-child`, ready: async (p, s) => { await vp(p, s); await start(p); await newProject(p, `inv ${s}`); await toProjects(p); }, before: async (p) => { await p.locator('[data-testid^="project-menu-"]').first().click(); await expect(p.locator('[data-testid^="project-delete-"]')).toBeVisible(); }, acted: (p) => p.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as unknown[]).length === 0) },
  { name: "Remove what was copied (an unfinished restore) > dialog", opener: '[data-testid^="restore-remove-"]:not([data-testid="restore-remove-confirm"]):not([data-testid="restore-remove-dialog"])', acting: q("restore-remove-confirm"), safe: `${q("restore-remove-dialog")} .sh-dialog__actions button:first-child`, ready: async (p, s) => { await vp(p, s); const { text } = await seededCopy(p, "Pilot copy"); const before = await storedKeys(p);
    await p.evaluate(() => { const proto = Storage.prototype as unknown as Record<string, any>, set = proto.setItem; let done = false; proto.setItem = function (k: string, v: string) { const r = set.call(this, k, v); if (!done && this === localStorage && k === "composer.projects.v1" && v.includes("Pilot copy")) { done = true; const w = JSON.stringify((JSON.parse(v) as { name: string }[]).filter((x) => x.name !== "Pilot copy")); setTimeout(() => set.call(localStorage, k, w), 0); } return r; }; });
    await restoreThroughChooser(p, asUpload("Pilot copy", text)); await expect(p.getByTestId("restore-row-did-not-finish")).toBeVisible({ timeout: 30_000 }); expect(newIds(before, await storedKeys(p)).length).toBe(1); }, acted: async (p) => (await p.getByTestId("restore-rows").count()) === 0 },
];
const DEFAULT: Case[] = [
  { name: "Remove, a project (the default build's Projects page)", opener: '[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm"])', acting: '[data-testid^="project-delete-confirm-"]', safe: "body", ready: async (p, s) => { await vp(p, s); await p.goto("/"); await expect(p.getByTestId("app-bar").or(p.getByTestId("nav-projects")).first()).toBeVisible(); await p.evaluate(() => localStorage.setItem("composer.projects.v1", JSON.stringify([{ id: "11111111-1111-4111-8111-111111111111", name: "Kept work", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }]))); await p.reload(); await p.getByTestId("nav-projects").click(); await expect(p.locator('[data-testid^="project-delete-"]').first()).toBeVisible(); }, acted: (p) => p.evaluate(() => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as unknown[]).length === 0) },
];
for (const c of process.env.INV_KIND === "default" ? DEFAULT : CASES)
  for (const s of SIZES)
    test(`${c.name} ${s}`, async ({ page }, info) => {
      test.setTimeout(150_000); await c.ready(page, s);
      const put = async (at: number) => { await c.before?.(page); if (!c.before) await scroller(page, c.opener, at); };
      await put(0); const max = c.before ? 0 : await scroller(page, c.opener, 0);
      const seen: { at: number; o: B; d: B; x: number; y: number }[] = [];
      for (let at = 0; at <= Math.min(max, 1920); at += 24) {
        if (at) await put(at); else if (!c.before) await scroller(page, c.opener, 0);
        const o = await box(page, c.opener); if (!o?.hit) continue;
        await page.mouse.click((o.l + o.r) / 2, (o.t + o.b) / 2); await expect(page.locator(c.acting)).toHaveCount(1); await frames(page, 6);
        const d = (await box(page, c.acting))!; seen.push({ at, o, d, x: Math.min(o.r, d.r) - Math.max(o.l, d.l), y: Math.min(o.b, d.b) - Math.max(o.t, d.t) });
        if (c.safe === "body") { await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); } else await click(page, c.safe);
        await expect(page.locator(c.acting)).toHaveCount(0); await frames(page, 2); if (c.before) break;
      }
      const met = seen.filter((p) => p.x > 1 && p.y > 1).sort((a, b) => b.y * b.x - a.y * a.x);
      const twice: Record<string, unknown> = {};
      if (met[0]) { const m = met[0]; await put(m.at); await frames(page, 2); const o = (await box(page, c.opener))!;
        const x = (Math.max(o.l, m.d.l) + Math.min(o.r, m.d.r)) / 2, y = (Math.max(o.t, m.d.t) + Math.min(o.b, m.d.b)) / 2;
        await page.mouse.click(x, y, { delay: 80 }); await page.waitForTimeout(100); await page.mouse.click(x, y, { delay: 80 }); await page.waitForTimeout(1200); twice.at100ms = await c.acted(page); }
      const best = met[0] ?? seen.sort((a, b) => Math.min(b.x, 0) + Math.min(b.y, 0) - Math.min(a.x, 0) - Math.min(a.y, 0))[0];
      note({ case: c.name, size: s, v: versionOf(info), places: seen.length, share: met.length, columns: best && r2(best.x), rows: best && r2(best.y), pressed: best && [best.o.l, best.o.r, best.o.t, best.o.b].map(Math.round), acting: best && [best.d.l, best.d.r, best.d.t, best.d.b].map(Math.round), ...twice });
      expect(seen.length).toBeGreaterThan(0);
    });
