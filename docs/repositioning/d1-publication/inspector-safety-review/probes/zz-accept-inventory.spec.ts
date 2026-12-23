/**
 * Inspector Interaction Safety acceptance review only (not part of any suite): IS-RL-10 to IS-RL-13, the confirmations the
 * pull request's inventory reports and does not change, pressed by the reviewer. The steps that reach each control are the
 * repository's own helpers and the recipes of the candidate's inventory; the measurement is this review's (see
 * zz-accept-is.spec.ts): what stands under the pressed control's box at every frame after one press, then the press
 * repeated for real with the mouse and by emulated touch, and what the page offers afterwards to take it back.
 *
 * ACCEPT_INV=default runs IS-RL-10 against the default artifact (REVIEW_OUT_DIR=out or out-base-default);
 * ACCEPT_INV=near two confirmations the candidate's inventory reports clear with only a few pixels between the control
 * and the acting button, pressed twice just inside the control's near edge; otherwise IS-RL-11 to IS-RL-13 against an
 * experimental artifact. ACCEPT_SIZES overrides the sizes.
 */
import type { Page } from "@playwright/test";
import { appendFileSync } from "node:fs";
import { expect, test } from "./a2ui-version";
import { FLOWS, SCREENS, newProject, screen, seed, start } from "./v5";
import { toProjects } from "./a6-3b";
import { openVersionMenu, showInspector } from "./workspace";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000 });
const note = (o: Record<string, unknown>) => {
  if (process.env.ACCEPT_OBS) appendFileSync(process.env.ACCEPT_OBS, JSON.stringify(o) + "\n");
};
const versionOf = (info: { project: { metadata: unknown } }) => (info.project.metadata as { a2uiVersion?: string } | undefined)?.a2uiVersion ?? "0.9.1";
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
const DEFAULT: Case[] = [
  {
    id: "IS-RL-10",
    name: "Remove, a project (the default build's Projects page)",
    sizes: ["320x568", "390x844", "640x360", "844x390", "1024x768", "1440x900", "1920x1080"],
    opener: '[data-testid^="project-delete-"]:not([data-testid^="project-delete-confirm"])',
    acting: '[data-testid^="project-delete-confirm-"]',
    safe: "body",
    pages: true,
    ready: async (p, s) => {
      await vp(p, s);
      await p.goto("/");
      await expect(p.getByTestId("app-bar").or(p.getByTestId("nav-projects")).first()).toBeVisible();
      await p.evaluate(() => localStorage.setItem("composer.projects.v1", JSON.stringify([{ id: "11111111-1111-4111-8111-111111111111", name: "Kept work", description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 }])));
      await p.reload();
      await p.getByTestId("nav-projects").click();
      await expect(p.locator('[data-testid^="project-delete-"]').first()).toBeVisible();
    },
    acted: async (p) => (await projects(p)) === 0,
  },
];
/** Reported clear by the candidate's inventory, with less than 8 px between the two at some size. */
const NEAR: Case[] = [
  { id: "data-field", name: "Remove, a data field (inspector)", sizes: ["320x568", "360x640", "390x844", "1440x900"], opener: q("data-field-roomNote-remove"), acting: q("data-field-roomNote-remove-confirm"), safe: q("data-field-roomNote-keep"), ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); await showInspector(p); await p.getByTestId("add-data-field").click(); await p.getByTestId("new-field-name").fill("Room note"); await p.getByTestId("new-field-required").uncheck(); await p.getByTestId("new-field-add").click(); await expect(p.getByTestId("data-field-roomNote")).toBeVisible(); }, acted: async (p) => (await p.getByTestId("data-field-roomNote").count()) === 0 },
  { id: "structure", name: "Remove, an element (Structure's toolbar)", sizes: ["390x844", "640x360", "844x390"], opener: q("tt-remove"), acting: q("tt-remove-confirm"), safe: `${q("tt-remove-panel")} .cl-tt__actions button:last-child`, ready: async (p, s) => { await vp(p, s); await converted(p, `inv ${s}`); const lib = async () => { if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") { await closeSheets(p); await p.getByTestId("toggle-library").click(); } if (!(await p.getByTestId("structure-tree").isVisible())) await p.getByTestId("view-structure").click(); await expect(p.getByTestId("structure-tree")).toBeVisible(); }; await lib(); await p.getByTestId("structure-tree").getByRole("treeitem").last().evaluate((e) => (e as HTMLElement).click()); await frames(p, 6); await lib(); await expect(p.getByTestId("tt-remove")).toBeVisible(); await p.evaluate(() => void ((window as unknown as { n: number }).n = document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length)); }, acted: (p) => p.evaluate(() => document.querySelectorAll('[data-testid="structure-tree"] [role="treeitem"]').length < (window as unknown as { n: number }).n) },
];
const CASES = process.env.ACCEPT_INV === "default" ? DEFAULT : process.env.ACCEPT_INV === "near" ? NEAR : EXPERIMENTAL;
const sizesOr = (d: string[]) => (process.env.ACCEPT_SIZES ? process.env.ACCEPT_SIZES.split(",").filter(Boolean) : d);
const dismiss = async (page: Page, c: Case) => {
  if (c.safe === "body") await page.mouse.click(2, 2);
  else await page.locator(c.safe).first().evaluate((e) => (e as HTMLElement).click());
  await expect(page.locator(c.acting)).toHaveCount(0);
};

for (const tap of [false, true])
  test.describe(tap ? "inventory, emulated touch" : "inventory, mouse", () => {
    test.use({ hasTouch: tap });
    for (const c of CASES)
      for (const size of sizesOr(c.sizes))
        test(`${c.id} ${size} ${tap ? "tap" : "mouse"}: ${c.name}: what is under the control after one press; then pressed twice`, async ({ page }, info) => {
          test.setTimeout(300_000);
          await c.ready(page, size);
          const put = async (at: number) => {
            if (c.before) await c.before(page, at);
            return c.pages ? page.evaluate((y) => { if (y >= 0) window.scrollTo(0, y); return document.documentElement.scrollHeight - window.innerHeight; }, c.before ? -1 : at) : putNearest(page, c.opener, at);
          };
          const max = await put(0);
          const map: Array<{ at: number; points: number; aside: number; vertical: number; toTheLeft: boolean; band: [number, number] }> = [];
          for (let at = 0; at <= Math.min(max, 1600); at += 24) {
            await put(at);
            await frames(page, 2);
            const o = await boxOf(page, c.opener);
            if (!o || !o.pressable) continue;
            await page.mouse.click((o.left + o.right) / 2, (o.top + o.bottom) / 2);
            await expect(page.locator(c.acting)).toHaveCount(1);
            await frames(page, 10);
            const a = (await boxOf(page, c.acting))!;
            map.push({ at, points: await under(page, o, c.acting), aside: r1(Math.max(a.left - o.right, o.left - a.right)), vertical: r1(Math.max(a.top - o.bottom, o.top - a.bottom)), toTheLeft: a.right <= o.left, band: [Math.max(a.top, o.top), Math.min(a.bottom, o.bottom)] });
            await dismiss(page, c);
          }
          expect(map.length, "the control is pressed somewhere").toBeGreaterThan(0);
          const worst = [...map].sort((x, y) => y.points - x.points)[0]!;
          const seen: Array<Record<string, unknown>> = [];
          let acted = false;
          let offered: string[] = [];
          if (worst.points > 0)
            for (const gap of [1000, 150, 60]) {
              // Where the acting button was found under the box: try the middle, then a quarter and three quarters across.
              for (const fx of [0.5, 0.25, 0.75, 0.05, 0.95]) {
                if (acted) break;
                if ((await page.locator(c.acting).count()) > 0) await dismiss(page, c);
                await put(worst.at);
                await frames(page, 4);
                const o = await boxOf(page, c.opener);
                if (!o || !o.pressable) {
                  seen.push({ gap, fx, acted: false, note: "the control was not there to press" });
                  continue;
                }
                const x = o.left + fx * (o.right - o.left);
                const y = (o.top + o.bottom) / 2;
                const press = () => (tap ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
                await press();
                await page.waitForTimeout(gap);
                await press();
                await page.waitForTimeout(400);
                acted = await c.acted(page);
                seen.push({ gap, fx, acted });
              }
              if (acted) break;
            }
          // Clear, but close: the acting button beside the control, level with it and less than 20 px away. A finger is wider
          // than a pointer, and Chromium gives a tap to a target near it. Pressed twice just inside the control's near edge.
          const close = map.filter((m) => m.points === 0 && m.vertical < 0 && m.aside >= 0 && m.aside < 20).sort((x, y) => x.aside - y.aside)[0];
          if (worst.points === 0 && close)
            for (const inside of [1, 3, 6]) {
              if (acted) break;
              if ((await page.locator(c.acting).count()) > 0) await dismiss(page, c);
              await put(close.at);
              await frames(page, 4);
              const o = await boxOf(page, c.opener);
              if (!o || !o.pressable) {
                seen.push({ nearEdge: inside, acted: false, note: "the control was not there to press" });
                continue;
              }
              const x = close.toTheLeft ? o.left + inside : o.right - inside;
              const y = (close.band[0] + close.band[1]) / 2;
              const press = () => (tap ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
              await press();
              await page.waitForTimeout(400);
              const opened = (await page.locator(c.acting).count()) > 0;
              await press();
              await page.waitForTimeout(400);
              acted = await c.acted(page);
              seen.push({ nearEdge: inside, aside: close.aside, opened, acted });
            }
          if (acted) {
            await page.waitForTimeout(300);
            offered = await page.evaluate(() => [...document.querySelectorAll("button, a")].filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => (e.textContent ?? "").trim()).filter((t) => /undo|put back|bring back|restore|withdraw/i.test(t)).slice(0, 8));
          }
          note({ id: c.id, name: c.name, size, how: tap ? "tap" : "mouse", v: versionOf(info), places: map.length, sharing: map.filter((m) => m.points > 0).length, mostPoints: worst.points, leastAside: Math.min(...map.map((m) => m.aside)), acted, presses: seen, offeredAfter: offered });
        });
  });
