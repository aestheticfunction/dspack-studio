/**
 * V5 (docs/repositioning/d1-publication/v5/V5.0.md): shared set-up for the journeys, layout and drawing specs.
 * Experimental build only. Agent-free and local: every request to /api is refused except the model list, which offers
 * the scripted Build (and, with `blocks`, the blocks beta, so a build can make a screen the project does not have).
 *
 * Projects are started through the New project dialog, then given screens and journeys by writing the project's own
 * stores (the examples delta and the flows record, as the app writes them) and reloading. The screens are copies of the
 * packaged reference's examples under new ids, so they are drawn by the same pipeline and registry as any kept result.
 */
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { expect } from "./a2ui-version";

const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const BLOCKS_ON = { enabled: true, references: ["shadcn", "astryx"], blocks: ["records-table", "auth-form", "guide-steps"] };

export async function start(page: Page, options: { models?: string[]; blocks?: boolean } = {}) {
  const models = options.models ?? ["scripted"];
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models, ...(options.blocks ? { blocks: BLOCKS_ON } : {}) }) }),
  );
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  if (options.blocks) await page.addInitScript(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
  await page.goto("/");
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

/** Start a project on a packaged design system, through the New project dialog. It opens on Build. Returns its id. */
export async function newProject(page: Page, name: string, source: "shadcn" | "astryx" = "shadcn"): Promise<string> {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  // V6b: Build opens on its workspace; the request box is in New…, not on the page.
  await expect(page.getByTestId("build-frame")).toBeVisible();
  const id = await page.evaluate((n) => (JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>).filter((p) => p.name === n).at(-1)?.id ?? null, name);
  if (!id) throw new Error(`no project named ${name}`);
  return id;
}

/**
 * V6b: open New… from Build's list (opening the list first where it is a panel or sheet) and choose what to make. The
 * dialog's request box takes focus.
 */
export async function openNew(page: Page, kind: "screen" | "journey" = "screen") {
  if (!(await page.getByTestId("bw-new").isVisible())) await page.getByTestId("bw-toggle-list").click();
  await page.getByTestId("bw-new").click();
  await expect(page.getByTestId("build-new-dialog")).toBeVisible();
  await page.getByTestId(kind === "screen" ? "build-kind-screen" : "build-kind-flow").click();
  await expect(page.getByTestId(kind === "screen" ? "build-prompt" : "build-flow-goal")).toBeVisible();
}

type Json = Record<string, unknown>;
const contract = (file: string) => JSON.parse(readFileSync(new URL(`../packages/contracts/${file}`, import.meta.url), "utf8")) as { examples: Json[] };
const SHADCN = contract("shadcn-v3.dspack.json");
const ASTRYX = contract("astryx.dspack.json");

/**
 * V6b: the deployed origin's hosted model, stubbed as composer-v6b.spec.ts stubs it, so a request makes a draft. No model
 * is called: /api/propose answers with a plan for `intent`, then the design system's own worked example `example`. Call
 * after `start` with "hosted-ai" among the models.
 */
export async function stubModel(page: Page, example: string, intent: string, source: "shadcn" | "astryx" = "shadcn") {
  const surface = (source === "shadcn" ? SHADCN : ASTRYX).examples.find((e) => e.id === example)!.surface;
  const ok = (json: unknown) => ({ json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] });
  await page.route("**/api/propose", (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Json;
    const json = "$defs" in ((body.jsonSchema ?? {}) as Json) ? surface : { intent, feasible: true, restated: `A ${intent} surface.`, reason: "it fits", block: null, blockReason: "nothing fits" };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ok(json)) });
  });
}

/** A kept screen: a reference example's surface under a new id and name. */
export function screen(from: string, id: string, name: string, source: "shadcn" | "astryx" = "shadcn"): Json {
  const base = (source === "shadcn" ? SHADCN : ASTRYX).examples.find((e) => e.id === from);
  if (!base) throw new Error(`no example ${from}`);
  return { ...base, id, name, prompt: String(base.prompt ?? name) };
}

export interface SeedStep {
  id: string;
  title: string;
  surfaceId: string;
  description?: string;
  advanceOn?: string[];
  terminal?: boolean;
  on?: unknown;
}
export interface SeedFlow {
  id: string;
  name: string;
  description?: string;
  steps: SeedStep[];
}

/** Give a project screens and journeys, as the app stores them, and reload into it. */
export async function seed(page: Page, projectId: string, data: { screens?: Json[]; flows?: SeedFlow[] }) {
  await page.evaluate(
    ({ id, screens, flows }) => {
      if (screens) localStorage.setItem(`composer.project.examples.${id}`, JSON.stringify(screens));
      if (flows) localStorage.setItem(`composer.project.flows.${id}`, JSON.stringify(flows));
    },
    { id: projectId, screens: data.screens, flows: data.flows },
  );
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await expect(page.getByTestId("build-frame")).toBeVisible();
}

export const storedFlows = (page: Page, projectId: string) =>
  page.evaluate((id) => JSON.parse(localStorage.getItem(`composer.project.flows.${id}`) ?? "[]") as SeedFlow[], projectId);
export const storedScreens = (page: Page, projectId: string) =>
  page.evaluate((id) => JSON.parse(localStorage.getItem(`composer.project.examples.${id}`) ?? "[]") as Json[], projectId);

/**
 * The fixture most specs use, on shadcn/ui: four kept screens (one the design system refuses now: it uses a
 * breadcrumb), a three-step journey with a waiting step, a journey with a waiting, a removed and a refused step, and
 * two journeys with the same name and the same number of steps.
 */
export const SCREENS = () => [
  screen("ex.invite-teammates-dialog", "ex.kept-invite", "Invite a teammate"),
  screen("ex.notification-preferences", "ex.kept-notify", "Notification settings"),
  screen("ex.expense-report-form", "ex.kept-expense", "Expense report"),
  screen("ex.docs-article-trail", "ex.kept-trail", "Help article"),
];
export const FLOWS = (): SeedFlow[] => [
  {
    id: "flow.onboard",
    name: "Bring a new customer on board",
    steps: [
      { id: "invite", title: "Invite a teammate", surfaceId: "ex.kept-invite" },
      { id: "notify", title: "Choose how to hear from us", surfaceId: "ex.kept-notify", description: "A settings panel for notification preferences." },
      { id: "project", title: "The project", surfaceId: "", description: "Show them the project they were invited to." },
    ],
  },
  {
    id: "flow.states",
    name: "Every state",
    steps: [
      { id: "plan", title: "Plan", surfaceId: "", description: "Pick a plan." },
      { id: "gone", title: "Old receipt", surfaceId: "ex.gone", description: "The receipt we used to show." },
      { id: "help", title: "Help", surfaceId: "ex.kept-trail", description: "Where to find help." },
    ],
  },
  {
    id: "flow.teammate-1",
    name: "Bring a teammate on board",
    steps: [
      { id: "a", title: "Invite", surfaceId: "ex.kept-invite" },
      { id: "b", title: "Notify", surfaceId: "ex.kept-notify" },
    ],
  },
  {
    id: "flow.teammate-2",
    name: "Bring a teammate on board",
    steps: [
      { id: "a", title: "Expenses", surfaceId: "ex.kept-expense" },
      { id: "b", title: "Notify", surfaceId: "ex.kept-notify" },
    ],
  },
];

/** A project with the fixture above, on Build, at the given size. Returns its id. */
export async function fixtureProject(page: Page, name: string, size: { width: number; height: number } = { width: 1440, height: 900 }) {
  await page.setViewportSize(size);
  await start(page);
  const id = await newProject(page, name);
  await seed(page, id, { screens: SCREENS(), flows: FLOWS() });
  return id;
}

/** No element inside `selector` can take focus, and nothing inside announces itself. */
export const quietInside = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const roots = [...document.querySelectorAll(sel)];
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
    return {
      roots: roots.length,
      focusable: roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(focusable)].filter((el) => !el.closest("[inert]")).length, 0),
      live: roots.reduce((n, r) => n + r.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="alert"], [role="status"], [role="log"]').length, 0),
      notInert: roots.filter((r) => !r.closest("[inert]")).length,
      notHidden: roots.filter((r) => r.closest('[aria-hidden="true"]') === null).length,
    };
  }, selector);

export const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/**
 * V5-2: a long journey. `count` steps over copies of the design system's examples, every step with a screen, plus the
 * screens. Astryx draws all six of its examples; shadcn/ui's are the ones it draws.
 */
export function longJourney(count: number, source: "shadcn" | "astryx", id = `flow.long-${count}`): { screens: Json[]; flow: SeedFlow } {
  const from =
    source === "astryx"
      ? ["ex.delete-project-confirmation", "ex.book-consultation", "ex.recipe-creator", "ex.support-ticket-triage", "ex.signup-basic", "ex.plan-comparison"]
      : ["ex.invite-teammates-dialog", "ex.notification-preferences", "ex.expense-report-form", "ex.support-ticket-queue", "ex.order-detail-summary", "ex.import-run-status"];
  const screens = Array.from({ length: count }, (_, i) => screen(from[i % from.length]!, `ex.${id.replace(/^flow\./, "")}-s${String(i + 1).padStart(2, "0")}`, `Screen ${i + 1} of ${count}`, source));
  const flow: SeedFlow = {
    id,
    name: `A ${count}-step journey`,
    steps: screens.map((s, i) => ({ id: `s${i + 1}`, title: `Step ${i + 1} title`, surfaceId: String(s.id), description: `What step ${i + 1} is for.` })),
  };
  return { screens, flow };
}

/** The strip's selected card and the strip, measured against the window and each other. */
export const stripPlacement = (page: Page) =>
  page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>('[data-testid="bw-strip"]');
    const card = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!strip || !card) return null;
    const s = strip.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    return {
      cardWhole: c.left >= s.left - 0.5 && c.right <= s.right + 0.5 && c.left >= -0.5 && c.right <= innerWidth + 0.5,
      cardOnScreen: c.top >= -0.5 && c.bottom <= innerHeight + 0.5,
      stripBottom: Math.round(s.bottom),
      height: innerHeight,
      sideways: document.documentElement.scrollWidth - innerWidth,
    };
  });

/**
 * V5-5's budget (V5.0 section 12): select a step with the strip's keys and wait, frame by frame, until its line, its
 * artboard and every thumbnail in sight in the strip are drawn. Returns the time taken, the thumbnails mounted in the
 * strip and the number of elements on the stage and on the page once drawn.
 */
export const timeStripSelection = (page: Page, key: "Home" | "End" | "ArrowRight" | "ArrowLeft") =>
  page.evaluate(async (key) => {
    const strip = document.querySelector<HTMLElement>('[data-testid="bw-strip"]')!;
    const total = strip.querySelectorAll('[role="option"]').length;
    const at = [...strip.querySelectorAll('[role="option"]')].findIndex((o) => o.getAttribute("aria-selected") === "true");
    const to = key === "End" ? total - 1 : key === "Home" ? 0 : key === "ArrowRight" ? Math.min(at + 1, total - 1) : Math.max(at - 1, 0);
    const want = `Step ${to + 1} of ${total}`;
    const canvas = () => document.querySelector<HTMLElement>('[data-testid="bw-artboard"] [data-project-canvas]');
    // Already there: nothing new to draw, so only the thumbnails in sight are waited for.
    const moves = !document.querySelector('[data-testid="bw-step-line"]')?.textContent?.includes(want);
    const before = canvas()?.textContent ?? "";
    strip.focus();
    const t0 = performance.now();
    strip.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const drawn = () => {
      if (!document.querySelector('[data-testid="bw-step-line"]')?.textContent?.includes(want)) return false;
      const text = canvas()?.textContent?.trim() ?? "";
      if (!text || (moves && text === before.trim())) return false;
      const s = strip.getBoundingClientRect();
      return [...strip.querySelectorAll<HTMLElement>('[role="option"][data-state="ready"]')].every((card) => {
        const r = card.getBoundingClientRect();
        if (r.right <= s.left || r.left >= s.right) return true;
        return !!card.querySelector('.bw-thumb[data-mounted="true"] .bw-thumb__scale')?.textContent?.trim();
      });
    };
    await new Promise<void>((done) => {
      const tick = () => (drawn() ? done() : requestAnimationFrame(tick));
      tick();
    });
    const ms = performance.now() - t0;
    return {
      ms,
      mounted: strip.querySelectorAll('.bw-thumb[data-mounted="true"]').length,
      stageElements: document.querySelector('[data-testid="bw-stage"]')!.querySelectorAll("*").length,
      pageElements: document.querySelectorAll("*").length,
    };
  }, key);

/**
 * The same for Overview: press 1 on the Storyboard and wait until every card in sight is drawn. The cards' grid scrolls
 * inside the stage, so "in sight" is what the stage's board shows.
 */
export const timeOverview = (page: Page) =>
  page.evaluate(async () => {
    const t0 = performance.now();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true }));
    const drawn = () => {
      const grid = document.querySelector<HTMLElement>('[data-testid="bw-overview"]');
      const board = grid?.closest<HTMLElement>(".bw-journey__main");
      if (!grid || !board) return false;
      const b = board.getBoundingClientRect();
      return [...grid.querySelectorAll<HTMLElement>('[role="option"][data-state="ready"]')].every((card) => {
        const r = card.getBoundingClientRect();
        if (r.bottom <= b.top || r.top >= b.bottom) return true;
        return !!card.querySelector('.bw-thumb[data-mounted="true"] .bw-thumb__scale')?.textContent?.trim();
      });
    };
    await new Promise<void>((done) => {
      const tick = () => (drawn() ? done() : requestAnimationFrame(tick));
      tick();
    });
    const ms = performance.now() - t0;
    const grid = document.querySelector<HTMLElement>('[data-testid="bw-overview"]')!;
    return {
      ms,
      mounted: grid.querySelectorAll('.bw-thumb[data-mounted="true"]').length,
      stageElements: document.querySelector('[data-testid="bw-stage"]')!.querySelectorAll("*").length,
      pageElements: document.querySelectorAll("*").length,
    };
  });
