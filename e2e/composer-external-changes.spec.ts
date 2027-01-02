/**
 * F-1: a page says that another tab changed the open project, without being edited again, and for as long as it is open
 * (docs/repositioning/d1-publication/functional/EXTERNAL-CHANGES.md). Experimental build only, at A2UI 0.9.1 and 1.0.
 * Agent-free and local; every value is synthetic.
 *
 * **These run in Chromium itself (`channel: "chromium"`), not in the headless shell.** The shell takes another tab's write in at
 * once, and so shows none of this (stale-writes-evidence/locks/).
 *
 * - E1  A busy tab: another tab saves, and a save is asked for by a key pressed while this one is busy. Before F-1 the
 *       first tab's work was replaced, and after a second nothing said so. Journeys, at four lengths; and a composition.
 * - E2  A tab still showing the OLD interface, from the same origin: it writes over newer work, and the new tab says so.
 * - E3  What is only changed is not called lost: the page's own work is named as not kept when it is not, and only then.
 * - E4  Delayed and missed events: a suspended tab, an event that never came, and a page the browser had kept.
 * - E5  Nothing is said that is not so: this tab's own work, its opening time, another project, view settings, a tab that looks.
 * - E6  Nothing is done for the designer: no reload, no write, nothing typed or generated is taken away; refusals stand.
 * - E7  It is persistent and accessible: said by a live region, takes no focus, stays across places, works by keyboard, fits.
 * - E8  Removed, renamed.
 */
import AxeBuilder from "@axe-core/playwright";
import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "./a2ui-version";
import {
  anotherTab as openTab, approvedOf, atTheSameMoment, copyExample, dismissAll, draftsOf, editExample, exampleTitle, listIdle, newTab, openComposition, openJourney, refused, renameJourney, said, stoppable, toExample, toProjects, twoDrafts,
  WIDE, work, WORKSPACE,
} from "./stale-writes";
import { fixtureProject, newProject, start, storedFlows, storedScreens, stubModel } from "./v5";
import { askForScreen, confirmApproval, projectAction } from "./workspace";

test.use({ channel: "chromium", actionTimeout: 15_000 });
test.describe.configure({ mode: "parallel" });
test.beforeEach(({}, info) => void info.setTimeout(150_000));

/** What the page says of other tabs. Absent when there is nothing to say. */
const strip = (page: Page) => page.getByTestId("external-change");
const says = (page: Page, state: string) => expect(strip(page)).toHaveAttribute("data-state", state, { timeout: 15_000 });
const words = async (page: Page) => (await strip(page).innerText()).replace(/\s+/g, " ");
/** Long enough for an event, and for the look that follows it, to have come and gone. */
const settle = (page: Page) => page.waitForTimeout(1_500);
const nameOf = async (page: Page, project: string, flow: string) => (await storedFlows(page, project)).find((f) => f.id === flow)?.name;
const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** Another tab, once Build has drawn the journeys it lists (or that there are none): a press before that would fold the list away. */
async function anotherTab(context: BrowserContext): Promise<Page> {
  const tab = await openTab(context);
  await expect(tab.getByTestId("build-frame").or(tab.getByTestId("gallery-open").first()).first()).toBeVisible({ timeout: 30_000 });
  const some = await tab.evaluate(() => { const id = localStorage.getItem("composer.lastProject.v1") ?? ""; return (localStorage.getItem(`composer.project.flows.${id.replace(/"/g, "")}`) ?? "[]").length > 2; });
  if (some) await expect(tab.locator('[data-testid^="bw-journey-flow"]').first()).toBeVisible({ timeout: 30_000 });
  return tab;
}
/** One long task in the page, `ms` long, begun now. */
async function busy(page: Page, ms: number) {
  await page.evaluate((ms) => void setTimeout(() => { const until = performance.now() + ms; while (performance.now() < until); }, 40), ms);
  await new Promise((r) => setTimeout(r, 70));
}

/* ------------------------------------------------------------------ the old interface */

const OLD = fileURLToPath(new URL("../apps/composer/out", import.meta.url));
const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain", ".woff2": "font/woff2" };
/** A tab of the same origin that is given the public site's present files, as one opened before the promotion has. */
async function oldTab(context: BrowserContext): Promise<Page> {
  const old = await context.newPage();
  await old.setViewportSize(WIDE);
  await old.route("**/*", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.startsWith("/api/")) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) });
    const file = join(OLD, pathname === "/" ? "index.html" : pathname);
    return existsSync(file) ? route.fulfill({ status: 200, contentType: TYPES[extname(file)] ?? "application/octet-stream", body: readFileSync(file) }) : route.fulfill({ status: 404, body: "" });
  });
  await old.goto("/");
  await old.getByTestId("nav-preview").click();
  await expect(old.getByTestId("preview-flows")).toBeVisible({ timeout: 30_000 });
  return old;
}
async function renameInOld(old: Page, flow: string, to: string) {
  await old.getByTestId(`flow-${flow}`).click();
  await old.getByTestId(`flow-edit-${flow}`).click();
  await old.getByTestId("flow-name").fill(to);
  await old.getByTestId("flow-save").click();
}
const builtOld = () => test.skip(!process.env.CI && !existsSync(OLD), "apps/composer/out is not built: pnpm --filter composer build");

/* ------------------------------------------------------------------ the tests */

test.describe("F-1: a busy tab", () => {
  for (const ms of [300, 700, 1500, 3000])
    test(`E1, journeys, busy for ${ms} ms: the tab whose saved change was replaced says so by itself, and so does the tab that replaced it`, async ({ page, context }) => {
      const id = await fixtureProject(page, "F1 busy");
      const b = await anotherTab(context);
      await openJourney(page, "flow.onboard");
      await openJourney(b, "flow.states");
      // Both names are typed and neither is given, so that each tab's save is one key.
      await page.getByTestId("bw-journey-name").fill("Onboard, from tab A");
      await b.getByTestId("bw-journey-name").fill("States, from tab B");
      await busy(b, ms);
      await page.keyboard.press("Enter");
      expect(await nameOf(page, id, "flow.onboard")).toBe("Onboard, from tab A");
      // Raw input: queued while the page is busy, and handled ahead of the other tab's write once it is free.
      await b.keyboard.press("Enter");
      await expect.poll(() => nameOf(page, id, "flow.states")).toBe("States, from tab B");
      expect(await nameOf(page, id, "flow.onboard"), "the case this is about: tab A's saved change is replaced").toBe("Bring a new customer on board");

      await says(page, "not-kept");
      expect(await words(page)).toContain("the journey “Onboard, from tab A”");
      await says(b, "overwrote");
      expect(await words(b)).toContain("the journey “Onboard, from tab A”");
      // It stays, and nothing was done about it.
      await page.waitForTimeout(3_000);
      await says(page, "not-kept");
      await expect(page.getByTestId("bw-journey-name")).toHaveValue("Onboard, from tab A");
      // SW-1's refusal stands.
      const saved = await work(b, id);
      await renameJourney(page, "flow.onboard", "Onboard, again");
      await refused(page);
      expect(await work(b, id)).toEqual(saved);
    });

  test("E1, compositions, stopped for 1.6 s before it stores: the same", async ({ page, context }) => {
    await stoppable(context);
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "F1 busy compositions");
    const [alpha, beta] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, beta);
    await toExample(b);
    await openComposition(page, alpha);
    await toExample(page);
    // An edit of a composition is validated before it is stored, so a tab that is busy once takes the other's write in
    // meanwhile, and is refused. What is arranged is a tab stopped between its decision to store and the store (SW-1's M1).
    await atTheSameMoment(b, `${WORKSPACE}project.${id}.drafts`, () => editExample(b, "Beta, from tab B"), async () => {
      await editExample(page, "Alpha, from tab A");
      await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Alpha, from tab A");
      await page.waitForTimeout(1_600);
    });
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), beta)).toBe("Beta, from tab B");
    expect(exampleTitle(await draftsOf(page, id), alpha)).not.toBe("Alpha, from tab A");
    await says(page, "not-kept");
    expect(await words(page)).toContain("the composition “Alpha”");
    await expect(page.getByTestId("external-change-guide")).toContainText("changes you make to its compositions here are not saved");
    await says(b, "overwrote");
    // The workspace is left and opened again: it reads what is stored. The loss stays said, as past, until it is put away.
    await page.getByTestId("nav-build").click();
    await says(page, "not-kept");
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("external-change-guide")).toContainText("This page no longer shows your version of it");
    expect(await words(page)).toContain("the composition “Alpha”");
    await page.getByTestId("external-change-dismiss").click();
    await expect(strip(page)).toHaveCount(0);
  });
});

test.describe("F-1: a tab still showing the old interface", () => {
  test("E2: it writes over what the new tab saved; the new tab says so by itself, names it, and says what an old tab does", async ({ page, context }) => {
    builtOld();
    const id = await fixtureProject(page, "F1 old tab");
    const old = await oldTab(context);
    await expect(old.getByTestId("bw-toggle-list")).toHaveCount(0);
    await openJourney(page, "flow.onboard");
    await renameJourney(page, "flow.onboard", "Renamed in the new interface");
    await expect.poll(() => nameOf(page, id, "flow.onboard")).toBe("Renamed in the new interface");
    await page.waitForTimeout(2_000);
    await expect(strip(page)).toHaveCount(0);
    await renameInOld(old, "flow.states", "Renamed in the old interface");
    await expect.poll(() => nameOf(page, id, "flow.states")).toBe("Renamed in the old interface");
    expect(await nameOf(page, id, "flow.onboard"), "an old tab still replaces newer work: this is said, not prevented").toBe("Bring a new customer on board");
    await says(page, "not-kept");
    expect(await words(page)).toContain("the journey “Renamed in the new interface”");
    await expect(page.getByTestId("external-change-guide")).toContainText(/opened before Composer was updated/);
  });

  test("E2: it changes something the new tab had not touched: changed, and nothing of the designer's called lost", async ({ page, context }) => {
    builtOld();
    const id = await fixtureProject(page, "F1 old tab, looking");
    const old = await oldTab(context);
    await renameInOld(old, "flow.states", "Renamed in the old interface");
    await expect.poll(() => nameOf(page, id, "flow.states")).toBe("Renamed in the old interface");
    await says(page, "changed");
    expect(await words(page)).toMatch(/changed “F1 old tab, looking”: its journeys/);
  });
});

test.describe("F-1: changed, and not kept, are told apart", () => {
  test("E3, journeys: another tab built on this tab's change, then a stale one dropped it", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 apart");
    const stale = await anotherTab(context);
    await openJourney(stale, "flow.teammate-1");
    await renameJourney(page, "flow.onboard", "Onboard, from tab A");
    const fresh = await anotherTab(context);
    await renameJourney(fresh, "flow.states", "States, from a fresh tab");
    await says(page, "changed");
    expect(await words(page)).not.toMatch(/Not kept|saved over your/);
    expect(await nameOf(page, id, "flow.onboard")).toBe("Onboard, from tab A");
    // The stale tab is refused (SW-1), so what drops tab A's change is arranged: the record as an old tab would write it.
    await stale.evaluate((k) => localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; name: string }>).map((f) => (f.id === "flow.onboard" ? { ...f, name: "Bring a new customer on board" } : f)))), `composer.project.flows.${id}`);
    await says(page, "not-kept");
    expect(await words(page)).toContain("the journey “Onboard, from tab A”");
    // And back again: what is said follows what is so.
    await stale.evaluate((k) => localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; name: string }>).map((f) => (f.id === "flow.onboard" ? { ...f, name: "Onboard, from tab A" } : f)))), `composer.project.flows.${id}`);
    await says(page, "changed");
  });

  test("E3, screens and compositions: named, each as its own kind", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 kinds");
    const b = await anotherTab(context);
    await copyExample(b, "ex.notification-preferences");
    await says(page, "changed");
    expect(await words(page)).toMatch(/its screens/);
    expect((await storedScreens(page, id)).length).toBe(5);
    await twoDrafts(b, id);
    await expect.poll(() => words(page)).toMatch(/its screens and compositions/);
  });
});

test.describe("F-1: delayed and missed events", () => {
  test("E4, suspended: nothing can be said while the browser has stopped the tab; it is said when the tab runs again", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 suspended");
    const b = await anotherTab(context);
    await renameJourney(b, "flow.onboard", "Onboard, from the tab that is stopped");
    await page.reload();
    const cdp = await context.newCDPSession(b);
    await cdp.send("Page.setWebLifecycleState", { state: "frozen" });
    // As an old tab writes: from before.
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; name: string }>).map((f) => (f.id === "flow.onboard" ? { ...f, name: "Bring a new customer on board" } : f)))), `composer.project.flows.${id}`);
    await page.waitForTimeout(2_000);
    await cdp.send("Page.setWebLifecycleState", { state: "active" });
    await says(b, "not-kept");
    expect(await words(b)).toContain("the journey “Onboard, from the tab that is stopped”");
  });

  for (const back of ["visibilitychange", "focus", "resume"] as const)
    test(`E4, an event that never came: the page looks when it is returned to (${back})`, async ({ page, context }) => {
      // Before the application: this page is never told of another tab's writes, as when a browser drops them.
      await page.addInitScript(() => window.addEventListener("storage", (e) => e.stopImmediatePropagation(), true));
      await fixtureProject(page, "F1 missed");
      const b = await anotherTab(context);
      await renameJourney(b, "flow.states", "States, from tab B");
      await settle(page);
      await expect(strip(page)).toHaveCount(0);
      await page.evaluate((type) => void (type === "focus" ? window : document).dispatchEvent(new Event(type)), back);
      await says(page, "changed");
    });

  test("E4, the Back button: a page the browser had kept says that it is out of date before anything is edited, though nothing told it", async ({ baseURL }, info) => {
    // The browser's own back/forward cache, which Playwright turns off; after it Playwright's own page no longer answers, so
    // what follows goes through a CDP session (the method of SW-1's S8, here at the A2UI version under test).
    const browser = await chromium.launch({ ...info.project.use.launchOptions, channel: "chromium", ignoreDefaultArgs: ["--disable-back-forward-cache"] });
    try {
      const context = await browser.newContext({ baseURL: baseURL!, viewport: WIDE, reducedMotion: "reduce" });
      await context.addInitScript(() => addEventListener("pageshow", (e) => void ((window as unknown as { __kept: boolean }).__kept = e.persisted)));
      const p = await newTab(context);
      // Chromium tells a page that comes back what it missed. No specification asks for it, so this page is never told.
      await p.addInitScript(() => window.addEventListener("storage", (e) => e.stopImmediatePropagation(), true));
      const id = await fixtureProject(p, "F1 Back");
      const cdp = await context.newCDPSession(p);
      const ev = async (x: string) => {
        const r = await cdp.send("Runtime.evaluate", { expression: `(async () => (${x}))()`, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "failed in the page");
        return r.result.value as unknown;
      };
      const until = (what: string, x: string) => expect.poll(() => ev(x).catch(() => false), { timeout: 30_000, message: what }).toBe(true);
      const left = () => new Promise((r) => setTimeout(r, 1500));
      // A page left while it has the list's lock is not kept once another tab asks for it: it loads anew, and is not out of date.
      await listIdle(p);
      await cdp.send("Page.navigate", { url: "data:text/html,<title>elsewhere</title><p>another page", transitionType: "typed" }).then(left);
      await until("another page", `document.title === "elsewhere"`);
      const q = await anotherTab(context);
      await renameJourney(q, "flow.states", "States, while it was kept");
      await expect.poll(() => nameOf(q, id, "flow.states")).toBe("States, while it was kept");
      await ev("(setTimeout(() => history.back(), 20), 1)");
      await left();
      await until("the page the browser had kept is back", "window.__kept === true");
      await until("it says that it is out of date, and nothing was edited", `document.querySelector('[data-testid="external-change"]')?.getAttribute("data-state") === "changed"`);
    } finally {
      await browser.close();
    }
  });
});

test.describe("F-1: nothing is said that is not so", () => {
  /** The page looks at every chance it can be given: about sixty times a second, in the middle of whatever it is doing. */
  const alwaysLooking = (page: Page) => page.addInitScript(() => void setInterval(() => window.dispatchEvent(new Event("focus")), 16));
  /** Everything the page ever said of other tabs. */
  const watched = (page: Page) =>
    page.addInitScript(() => {
      const w = window as unknown as { __said: string[] };
      w.__said = [];
      new MutationObserver(() => {
        const el = document.querySelector('[data-testid="external-change"]');
        if (el && w.__said.at(-1) !== el.textContent) w.__said.push(el.textContent ?? "");
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
  const everSaid = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said);

  test("E5, one tab: every kind of edit, opening, renaming, approving and discarding, with the page looking all the while", async ({ page }) => {
    await alwaysLooking(page);
    await watched(page);
    const id = await fixtureProject(page, "F1 alone");
    for (const to of ["One", "Two", "Three", "Two", "One"]) await renameJourney(page, "flow.onboard", to);
    await copyExample(page, "ex.notification-preferences");
    const [alpha, beta] = await twoDrafts(page, id);
    await openComposition(page, beta);
    await toExample(page);
    for (const to of ["First", "Second", "First"]) await editExample(page, to);
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), beta)).toBe("First");
    await openComposition(page, alpha);
    await expect(page.getByTestId("draft-approve")).toBeVisible({ timeout: 60_000 });
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect.poll(async () => (await approvedOf(page, id)).length).toBe(1);
    await page.getByTestId("nav-build").click();
    await expect(page.getByTestId("build-frame")).toBeVisible();
    await toProjects(page);
    await projectAction(page, id, "rename");
    await page.getByTestId(`project-rename-input-${id}`).fill("F1 alone, renamed");
    await page.getByTestId(`project-rename-input-${id}`).press("Enter");
    await expect.poll(async () => page.evaluate(() => localStorage.getItem("composer.projects.v1"))).toContain("F1 alone, renamed");
    await page.getByTestId(`project-open-${id}`).click();
    await settle(page);
    await toProjects(page);
    await projectAction(page, id, "delete");
    await page.getByTestId(`project-delete-confirm-${id}`).click();
    await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
    await settle(page);
    expect(await everSaid(page)).toEqual([]);
  });

  test("E5, two tabs: the other only opens this project, changes another one, or changes what it shows", async ({ page, context }) => {
    await watched(page);
    const other = await fixtureProject(page, "F1 the other project");
    await toProjects(page);
    const id = await newProject(page, "F1 this project");
    await renameJourneyless(page);
    const b = await anotherTab(context); // opens this project: its time of opening is written
    await b.getByTestId("nav-compositions").click();
    await b.getByTestId("nav-settings").click();
    await toProjects(b);
    await b.getByTestId(`project-open-${other}`).click();
    await expect(b.getByTestId("build-frame")).toBeVisible();
    await renameJourney(b, "flow.states", "In the other project");
    await expect.poll(() => nameOf(b, other, "flow.states")).toBe("In the other project");
    await toProjects(b);
    await b.getByTestId(`project-open-${id}`).click();
    await settle(page);
    expect(await everSaid(page)).toEqual([]);
  });

  test("E5: another tab's change that was taken back leaves nothing to say", async ({ page, context }) => {
    await fixtureProject(page, "F1 taken back");
    const b = await anotherTab(context);
    await renameJourney(b, "flow.states", "For a moment");
    await says(page, "changed");
    await renameJourney(b, "flow.states", "Every state");
    await expect(strip(page)).toHaveCount(0);
  });
});
/** Nothing: a project with no journey has none to rename. Kept as a step so the tab has done something of its own. */
const renameJourneyless = (page: Page) => page.getByTestId("nav-build").click();

test.describe("F-1: nothing is done for the designer", () => {
  test("E6: what is typed and what is generated stay, nothing is reloaded or written, and a refused edit is still refused", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    const id = await fixtureProject(page, "F1 left alone");
    await page.goto("about:blank");
    await start(page, { models: ["hosted-ai"] });
    await stubModel(page, "ex.expense-report-form", "expense-entry");
    await askForScreen(page, "An expense report with a date and an amount");
    await expect(page.getByTestId("build-accept-1")).toBeVisible({ timeout: 30_000 });
    await page.evaluate(() => void ((window as unknown as { __same: boolean }).__same = true));
    const b = await anotherTab(context);
    await copyExample(b, "ex.notification-preferences");
    const saved = await work(b, id);
    await says(page, "changed");
    await expect(page.getByTestId("build-accept-1")).toBeEnabled();
    expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same), "the page was not loaded again").toBe(true);
    expect(await work(b, id), "nothing was written").toEqual(saved);
    await page.getByTestId("build-accept-1").click();
    await refused(page);
    expect(await work(b, id)).toEqual(saved);
    await expect(page.getByTestId("build-accept-1")).toBeVisible();
    await says(page, "changed");
  });

  test("E6: a reload, by the designer, shows what is saved and ends it; opening the project again does too", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 read again");
    const b = await anotherTab(context);
    await renameJourney(b, "flow.states", "States, from tab B");
    await says(page, "changed");
    await toProjects(page);
    await page.getByTestId(`project-open-${id}`).click();
    await expect(page.getByTestId("bw-journey-flow.states")).toContainText("States, from tab B");
    await expect(strip(page)).toHaveCount(0);
    await renameJourney(page, "flow.onboard", "Onboard, from tab A");
    await expect.poll(() => nameOf(page, id, "flow.onboard")).toBe("Onboard, from tab A");
    await says(b, "changed");
    await b.reload();
    await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await settle(b);
    await expect(strip(b)).toHaveCount(0);
  });
});

test.describe("F-1: persistent and accessible", () => {
  test("E7: a live region says it; it takes no focus, stays across the application's places and a dismissed notice, and is worked by keyboard", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 said");
    const b = await anotherTab(context);
    // The regions are in the page before there is anything to say, or a screen reader may not say it.
    await expect(page.getByTestId("external-change-status")).toHaveAttribute("role", "status");
    await expect(page.getByTestId("external-change-alert")).toHaveAttribute("role", "alert");
    await openJourney(page, "flow.onboard");
    await renameJourney(page, "flow.onboard", "Onboard, from tab A");
    await page.getByTestId("bw-journey-name").focus();
    await renameJourney(b, "flow.states", "x").catch(() => undefined); // refused: tab B is out of date
    await b.evaluate((k) => localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k)!) as Array<{ id: string; name: string }>).map((f) => (f.id === "flow.onboard" ? { ...f, name: "Bring a new customer on board" } : f)))), `composer.project.flows.${id}`);
    await says(page, "not-kept");
    await expect(page.getByTestId("external-change-alert")).toContainText("Onboard, from tab A");
    await expect(page.getByTestId("bw-journey-name"), "focus stays where it was").toBeFocused();
    for (const place of ["nav-compositions", "nav-design", "nav-settings", "nav-build"]) {
      if (!(await page.getByTestId(place).count())) continue;
      await page.getByTestId(place).click();
      await says(page, "not-kept");
    }
    await dismissAll(page);
    await says(page, "not-kept");
    const more = page.getByTestId("external-change-what");
    const open = (await more.getAttribute("aria-expanded")) === "true";
    await more.focus();
    await page.keyboard.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", String(!open));
    await expect(page.getByTestId("external-change-guide")).toHaveCount(open ? 0 : 1);
    await page.keyboard.press("Enter");
    await expect(more).toHaveAttribute("aria-expanded", String(open));
    expect((await new AxeBuilder({ page }).include('[data-testid="external-change"]').withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  });

  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 390, height: 667 }, { width: 320, height: 720 }])
    test(`E7, ${size.width} by ${size.height}: it fits, and a control reached by keyboard is not behind it`, async ({ page, context }) => {
      await fixtureProject(page, "F1 a project with quite a long name for a phone", size);
      const b = await anotherTab(context);
      await renameJourney(b, "flow.states", "States, from tab B");
      await says(page, "changed");
      expect(await noSidewaysScroll(page)).toBe(true);
      // In Settings, where the page itself scrolls (Build scrolls inside its panels): from its last control up.
      await page.getByTestId("nav-settings").click();
      await says(page, "changed");
      expect(await noSidewaysScroll(page)).toBe(true);
      await expect(strip(page).locator("xpath=ancestor::*[@data-sticky][1]"), "it stays in view").toHaveAttribute("data-sticky", "on");
      expect(await page.evaluate(() => {
        const all = [...document.querySelectorAll<HTMLElement>("main button, main input, main select, main a[href]")].filter((e) => e.offsetParent && !(e as HTMLButtonElement).disabled);
        all.at(-1)!.focus();
        return window.scrollY;
      }), "the page is scrolled").toBeGreaterThan(100);
      const hidden: string[] = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Shift+Tab");
        const behind = await page.evaluate(() => {
          const s = document.querySelector('[data-testid="external-change"]')!;
          const a = document.activeElement as HTMLElement | null;
          if (!a || a === document.body || s.contains(a)) return null;
          const [x, y] = [s.getBoundingClientRect(), a.getBoundingClientRect()];
          return y.height > 0 && y.top >= x.top && y.bottom <= x.bottom && y.left >= x.left && y.right <= x.right ? (a.getAttribute("data-testid") ?? a.tagName) : null;
        });
        if (behind) hidden.push(behind);
      }
      expect(hidden, "wholly covered while it has the focus").toEqual([]);
    });

  test("E7: the tab that saved over another's change can put its notice away, and only then", async ({ page, context }) => {
    await fixtureProject(page, "F1 put away");
    const b = await anotherTab(context);
    await openJourney(b, "flow.states");
    await openJourney(page, "flow.onboard");
    await page.getByTestId("bw-journey-name").fill("Onboard, from tab A");
    await b.getByTestId("bw-journey-name").fill("States, from tab B");
    await busy(b, 1200);
    await page.keyboard.press("Enter");
    await b.keyboard.press("Enter");
    await says(b, "overwrote");
    await says(page, "not-kept");
    await expect(page.getByTestId("external-change-dismiss"), "what is still so is not put away").toHaveCount(0);
    await b.getByTestId("external-change-dismiss").click();
    await expect(strip(b)).toHaveCount(0);
  });
});

test.describe("F-1: removed, renamed", () => {
  test("E8: removed in another tab: said at once, and not as a change; renamed: the new name is said", async ({ page, context }) => {
    const id = await fixtureProject(page, "F1 going");
    const b = await anotherTab(context);
    await toProjects(b);
    await projectAction(b, id, "rename");
    await b.getByTestId(`project-rename-input-${id}`).fill("F1 gone");
    await b.getByTestId(`project-rename-input-${id}`).press("Enter");
    await says(page, "changed");
    expect(await words(page)).toContain("“F1 gone”");
    await projectAction(b, id, "delete");
    await b.getByTestId(`project-delete-confirm-${id}`).click();
    await says(page, "removed");
    expect(await said(page)).toMatch(/was removed in another tab or window/);
  });
});
