/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md): a tab never overwrites what another tab saved.
 * Experimental build only, at A2UI 0.9.1 and 1.0, with two real tabs of one browser. Agent-free and local; synthetic.
 *
 * A page writes a stored record only if it is still what this page last read or last successfully wrote. Otherwise it
 * writes nothing, says that another tab or window changed it and that this was not saved, and asks for a reload.
 *
 * - S1  Two tabs, a different composition edited in each (CS1).
 * - S2  Two tabs on one draft; one approves it; the other edits late (CS2).
 * - S3  Journeys: renamed, a step added, moved, removed, retitled and given a screen, from a tab that is out of date (CS3).
 * - S4  Screens: kept, copied, removed from a tab that is out of date. Never "Kept".
 * - S5  Every action on compositions, one after another, from one tab that is out of date.
 * - S6  The Sample: a version approved in one tab survives a packaged draft discarded in the other.
 * - S7  A project removed in one tab, then an edit of each kind in the other: no record is left behind.
 * - S8  The Back button: a page the browser had kept is out of date.
 * - C   Controls, which passed before too: one tab is never refused.
 */
import { chromium } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import {
  ANOTHER_TAB, anotherTab, approvedOf, caughtUp, copyExample, dismissAll, draftsOf, editExample, exampleTitle, newTab, openComposition, openJourney, openScreen, refused, REMOVED,
  renameJourney, said, sampleWork, settled, toExample, toProjects, twoDrafts, WIDE, work, WORKSPACE,
} from "./stale-writes";
import { fixtureProject, newProject, SCREENS, seed, start, storedFlows, storedScreens, stubModel } from "./v5";
import { sample } from "./confirmations";
import { askForScreen, confirmApproval, createDraft, chooseVersion, openFromBlock, openVersionMenu, projectAction, showInspector } from "./workspace";

const line = (page: import("@playwright/test").Page) => page.getByTestId("bw-step-line");
const KEPT = /Kept “/;
/** The draft on screen has passed its checks: they are run if they have not been. */
async function passes(page: import("@playwright/test").Page) {
  await expect(page.getByTestId("draft-run-checks").or(page.getByTestId("draft-approve")).first()).toBeVisible();
  if (await page.getByTestId("draft-run-checks").count()) await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("draft-approve")).toBeVisible({ timeout: 60_000 });
}
test.use({ actionTimeout: 15_000 });
test.describe.configure({ mode: "parallel" });

test.describe("SW-1: another tab's saved work is never put back", () => {
  test.beforeEach(({}, info) => void info.setTimeout(150_000));

  test("S1: a different composition edited in each tab: the second is refused, and the first tab's work is intact", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW two compositions");
    const [alpha, beta] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, beta);
    await toExample(b);
    await openComposition(page, alpha);
    await toExample(page);
    await editExample(page, "Alpha, named in tab A");
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Alpha, named in tab A");
    const saved = await work(page, id);
    await caughtUp(page, b, `${WORKSPACE}project.${id}.drafts`);

    await editExample(b, "Beta, named in tab B");
    await refused(b);
    expect(await said(b)).toContain("not saved");
    expect(await work(page, id), "nothing is written").toEqual(saved);
    await expect(b.getByTestId("edit-example-title"), "what was typed stays on screen").toHaveValue("Beta, named in tab B");

    // Tab A, which is current, goes on; tab B, reloaded, shows what is saved and edits again.
    await page.getByTestId("data-title").fill("Alpha data from tab A");
    await page.getByTestId("data-title").blur();
    await expect.poll(async () => (await draftsOf(page, id)).find((d) => d.id === alpha)!.scenarios[0].data.title).toBe("Alpha data from tab A");
    await b.reload();
    await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await openComposition(b, beta);
    await toExample(b);
    await editExample(b, "Beta, named after a reload");
    await expect.poll(async () => exampleTitle(await draftsOf(b, id), beta)).toBe("Beta, named after a reload");
    expect(exampleTitle(await draftsOf(b, id), alpha)).toBe("Alpha, named in tab A");
  });

  test("S2: one draft in both tabs; one approves it, the other edits late: refused, and no draft beside the approved version", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW one draft");
    const [alpha] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, alpha);
    await toExample(b);
    await openComposition(page, alpha);
    await passes(page);
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect.poll(async () => (await approvedOf(page, id)).map((c) => `${c.id}@${c.version}`)).toEqual([`${alpha}@1`]);
    const saved = await work(page, id);
    await caughtUp(page, b, `${WORKSPACE}project.${id}.drafts`);
    await editExample(b, "Named late in tab B");
    await refused(b);
    expect(await work(page, id)).toEqual(saved);
    expect((await draftsOf(page, id)).filter((d) => d.id === alpha), "no draft beside the approved version").toEqual([]);
  });

  test("S3: journeys from a tab that is out of date: every change is refused, and the selection does not move", async ({ page, context }) => {
    const id = await fixtureProject(page, "SW journeys");
    const b = await anotherTab(context);
    await openJourney(b, "flow.onboard");
    await b.getByTestId("bw-strip").focus();
    await b.keyboard.press("Home");
    await expect(line(b)).toContainText("Step 1 of 3");
    await renameJourney(page, "flow.states", "States, renamed in tab A");
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.states")!.name).toBe("States, renamed in tab A");
    const saved = await work(page, id);
    await caughtUp(page, b, `composer.project.flows.${id}`);

    const isRefused = async (what: string) => {
      await refused(b);
      await b.waitForTimeout(150);
      expect(await work(page, id), `${what}: nothing is written`).toEqual(saved);
      await expect(line(b), `${what}: the selection does not move`).toContainText("Step 1 of 3");
      await dismissAll(b);
    };
    await b.getByTestId("bw-add-step").click();
    await isRefused("a step added");
    await b.getByTestId("bw-step-later").click();
    await isRefused("a step moved");
    await b.getByTestId("bw-step-remove").click();
    await b.getByTestId("bw-step-remove-confirm").click();
    await isRefused("a step removed");
    expect(await said(b), "a removal is never said to be made").not.toMatch(/Step 1 is removed/);
    await b.getByTestId("bw-step-title").fill("Retitled in tab B");
    await b.getByTestId("bw-step-title").press("Enter");
    await isRefused("a step retitled");
    await expect(b.getByTestId("bw-step-title"), "what was typed stays on screen").toHaveValue("Retitled in tab B");
    await expect(b.getByTestId("bw-not-saved"), "and its field says that it is not saved").toHaveCount(1);
    await b.getByTestId("bw-step-title").fill("Invite a teammate");
    await b.getByTestId("bw-choose-screen").first().click();
    await b.getByTestId("bw-pick-ex.kept-expense").first().click();
    await isRefused("a step's screen chosen");
    await b.getByTestId("bw-journey-name").fill("Onboard, renamed in tab B");
    await b.getByTestId("bw-journey-name").press("Enter");
    await isRefused("the journey renamed");
    await expect(b.getByTestId("bw-not-saved")).toHaveCount(1);
  });

  test("S4: screens from a tab that is out of date: a draft kept, an example copied, a screen removed: each is refused, and never said to be kept", async ({ page, context }) => {
    const id = await fixtureProject(page, "SW screens");
    const b = await anotherTab(context, { models: ["hosted-ai"] });
    await stubModel(b, "ex.expense-report-form", "expense-entry");
    await askForScreen(b, "An expense report with a date and an amount");
    await expect(b.getByTestId("build-accept-1")).toBeVisible({ timeout: 30_000 });
    // Tab A keeps a screen: a copy of an example.
    await copyExample(page, "ex.notification-preferences");
    await expect.poll(async () => (await storedScreens(page, id)).length).toBe(SCREENS().length + 1);
    const saved = await work(page, id);
    await caughtUp(page, b, `composer.project.examples.${id}`);

    await b.getByTestId("build-accept-1").click();
    await refused(b);
    await b.waitForTimeout(300);
    expect(await said(b)).not.toMatch(KEPT);
    expect(await work(page, id), "nothing is written").toEqual(saved);
    await expect(b.getByTestId("build-accept-1"), "the draft stays on screen, not kept").toBeVisible();
    await expect(b.getByTestId("build-accept-1")).toBeEnabled();

    await dismissAll(b);
    await copyExample(b, "ex.notification-preferences");
    await expect.poll(() => b.evaluate(() => document.body.innerText)).toMatch(/It was not kept: This project’s screens changed in another tab or window/);
    expect(await work(page, id)).toEqual(saved);

    await dismissAll(b);
    await openScreen(b, "ex.kept-notify");
    await b.getByTestId("bw-remove-screen").click();
    await b.getByTestId("bw-remove-confirm").click();
    await expect.poll(() => b.evaluate(() => document.body.innerText)).toMatch(/“Notification settings” is not removed/);
    expect(await work(page, id)).toEqual(saved);
    await expect(b.getByTestId("bw-screen-ex.kept-notify")).toBeVisible();
  });

  test("S4, into a journey that changed in another tab: a draft is not said to be in it", async ({ page, context }) => {
    const id = await fixtureProject(page, "SW into a journey");
    const b = await anotherTab(context, { models: ["hosted-ai"] });
    await stubModel(b, "ex.expense-report-form", "expense-entry");
    await askForScreen(b, "An expense report with a date and an amount");
    await expect(b.getByTestId("build-accept-1")).toBeVisible({ timeout: 30_000 });
    await renameJourney(page, "flow.states", "States, renamed in tab A");
    const flows = await storedFlows(page, id);
    expect(flows.find((f) => f.id === "flow.states")!.name).toBe("States, renamed in tab A");
    await caughtUp(page, b, `composer.project.flows.${id}`);
    const before = await work(page, id);
    // As a new last step: the step cannot be added, so the draft is not kept without the place asked for.
    await b.getByTestId("bw-draft-into").selectOption("flow.onboard/+");
    await b.getByTestId("build-accept-1").click();
    await refused(b);
    await b.waitForTimeout(300);
    expect(await said(b)).not.toMatch(KEPT);
    expect(await work(page, id), "nothing is written").toEqual(before);
    await expect(b.getByTestId("build-accept-1")).toBeEnabled();
    // Into a step that waits: the screens have not changed, so the screen is kept; that the step has not got it is said.
    await b.getByTestId("bw-draft-into").selectOption("flow.onboard/project");
    await b.getByTestId("build-accept-1").click();
    await expect.poll(() => said(b)).toMatch(/binding it into flow step .* was not saved \(This project’s journeys changed in another tab or window/);
    expect(await said(b)).not.toMatch(/now step/);
    expect(await storedFlows(page, id), "the other tab's journeys are as they were").toEqual(flows);
  });

  test("S5: every action on compositions, one after another, from a tab that is out of date", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW every action");
    const [alpha, beta] = await twoDrafts(page, id);
    // Beta is approved, so that a draft can be made of it.
    await openComposition(page, beta);
    await passes(page);
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    const b = await anotherTab(context);
    await openComposition(b, alpha);
    await passes(b);
    await openComposition(page, alpha);
    await toExample(page);
    await editExample(page, "Alpha, named in tab A");
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Alpha, named in tab A");
    const saved = await work(page, id);
    await caughtUp(page, b, `${WORKSPACE}project.${id}.drafts`);
    const unchanged = async (what: string) => {
      await b.waitForTimeout(150);
      expect(await work(page, id), `${what}: nothing is written`).toEqual(saved);
    };

    // Approving.
    await b.getByTestId("draft-approve").click();
    await b.getByTestId("approve-confirm-button").click();
    await refused(b);
    expect(await said(b)).toContain("Not approved");
    await unchanged("an approval");
    // Discarding.
    await openVersionMenu(b);
    await b.getByTestId("version-discard").click();
    await b.getByTestId("discard-confirm-button").click();
    await refused(b);
    expect(await said(b)).toContain("not discarded");
    await unchanged("a discard");
    // Editing.
    await toExample(b);
    await editExample(b, "Alpha, named in tab B");
    await expect(b.locator(".cl-field__error"), "said at the field").toContainText("This change was not saved");
    await unchanged("an edit");
    // A new draft of an approved version.
    await openComposition(b, beta);
    await b.getByTestId("create-draft").click();
    await refused(b);
    expect(await said(b)).toContain("No draft was made");
    await unchanged("a draft of an approved version");
    // A new composition.
    if (!(await b.getByTestId("new-composition-open").isVisible())) await b.getByTestId("gallery-open").first().click();
    await b.getByTestId("new-composition-open").click();
    await b.getByTestId("new-composition-name").fill("Delta");
    await b.getByTestId("new-composition-purpose").selectOption({ index: 1 });
    await b.getByTestId("new-composition-create").click();
    await refused(b);
    expect(await said(b)).toContain("No composition was made");
    await unchanged("a new composition");
  });

  test("S5, a block: a draft made from a block in a tab that is out of date is refused", async ({ page, context }) => {
    await sample(page, "1440x900");
    const b = await newTab(context);
    await sample(b, "1440x900");
    await createDraft(page);
    await expect.poll(async () => Object.keys(await sampleWork(page))).toContain("drafts");
    const saved = await sampleWork(page);
    await caughtUp(page, b, `${WORKSPACE}drafts`);
    await openFromBlock(b);
    await b.getByTestId("promote-auth-form").click();
    await b.getByTestId("promote-confirm-button").click();
    await refused(b);
    expect(await said(b)).toContain("Nothing was made");
    expect(await sampleWork(page)).toEqual(saved);
  });

  test("S6: the Sample: a version approved in one tab survives a packaged draft discarded in the other", async ({ page, context }) => {
    await sample(page, "1440x900");
    const b = await newTab(context);
    await sample(b, "1440x900");
    const openPackagedDraft = async (p: typeof b) => {
      if ((await p.getByTestId("composition-library").getAttribute("data-library")) !== "open") await p.getByTestId("toggle-library").click();
      await p.getByTestId("library-item-estimate-review").click();
      await expect(p.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    };
    await openPackagedDraft(b);
    await chooseVersion(page, 1);
    const made = await createDraft(page);
    await passes(page);
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect.poll(async () => JSON.parse((await sampleWork(page)).versions ?? '{"data":{"approved":[]}}').data.approved.map((c: { id: string; version: number }) => `${c.id}@${c.version}`)).toEqual([`hotel-results@${made}`]);
    const saved = await sampleWork(page);
    await caughtUp(page, b, `${WORKSPACE}versions`);
    await openVersionMenu(b);
    await b.getByTestId("version-discard").click();
    await b.getByTestId("discard-confirm-button").click();
    await expect(b.getByTestId("discard-confirm")).toHaveCount(0);
    await refused(b);
    expect(await sampleWork(page), "the approved version, and everything else, as it was").toEqual(saved);
  });

  test("S7: a project removed in one tab, then an edit of each kind in the other: refused, and no record is left behind", async ({ page, context }) => {
    const id = await fixtureProject(page, "SW removed");
    const b = await anotherTab(context, { models: ["hosted-ai"] });
    await stubModel(b, "ex.expense-report-form", "expense-entry");
    await askForScreen(b, "An expense report with a date and an amount");
    await expect(b.getByTestId("build-accept-1")).toBeVisible({ timeout: 30_000 });
    await toProjects(page);
    await projectAction(page, id, "delete");
    await page.getByTestId(`project-delete-confirm-${id}`).click();
    await expect.poll(async () => Object.keys(await work(page, id))).toEqual([]);
    await caughtUp(page, b, "composer.projects.v1");
    await caughtUp(page, b, `composer.project.flows.${id}`);

    const none = async (what: string) => {
      await b.waitForTimeout(200);
      expect(Object.keys(await work(b, id)), `${what}: no record of a project that no longer exists`).toEqual([]);
    };
    await b.getByTestId("build-accept-1").click();
    await refused(b, REMOVED);
    expect(await said(b)).not.toMatch(KEPT);
    await none("a screen kept");
    await dismissAll(b);
    await renameJourney(b, "flow.onboard", "Renamed after the removal");
    await refused(b, REMOVED);
    await none("a journey renamed");
    await dismissAll(b);
    // Its compositions had no record yet, so there is nothing stored to compare with: only the list says it is gone.
    await b.getByTestId("nav-compositions").click();
    await b.getByTestId("new-composition-open").click();
    await b.getByTestId("new-composition-name").fill("Made after the removal");
    await b.getByTestId("new-composition-purpose").selectOption({ index: 1 });
    await b.getByTestId("new-composition-create").click();
    await refused(b, REMOVED);
    expect(await said(b)).toContain("No composition was made");
    await none("a new composition");
  });

  test("S8: the Back button: a page the browser had kept is out of date, and its edit is refused", async ({ baseURL }, info) => {
    // The browser's own back/forward cache, which Playwright turns off. After the page returns from it, Playwright's own
    // page no longer answers, so what follows goes through a CDP session, and a choice is a DOM event (the method of
    // functional/pilot-a-readiness-corrections-evidence/one-tab/).
    const browser = await chromium.launch({ ...info.project.use.launchOptions, channel: "chromium", ignoreDefaultArgs: ["--disable-back-forward-cache"] });
    try {
      const context = await browser.newContext({ baseURL: baseURL!, viewport: WIDE, reducedMotion: "reduce" });
      await context.addInitScript(() => addEventListener("pageshow", (e) => void ((window as unknown as { __kept: boolean }).__kept = e.persisted)));
      const p = await context.newPage();
      const id = await fixtureProject(p, "SW Back");
      await openJourney(p, "flow.onboard");
      const cdp = await context.newCDPSession(p);
      const ev = async (x: string) => {
        const r = await cdp.send("Runtime.evaluate", { expression: `(async () => (${x}))()`, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "failed in the page");
        return r.result.value as unknown;
      };
      const q = (t: string) => `document.querySelector('[data-testid="${t}"]')`;
      const until = (x: string) => expect.poll(() => ev(x).catch(() => false), { timeout: 30_000 }).toBe(true);
      const rename = (to: string) =>
        ev(`(() => { const i = ${q("bw-journey-name")}; i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(to)}); i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); return true; })()`);
      const stored = () => ev(`localStorage.getItem("composer.project.flows.${id}")`) as Promise<string>;
      // Nothing is asked of the page while it is being left: a question under way then would not be answered on its return.
      const left = () => new Promise((r) => setTimeout(r, 1500));
      const typed = (url: string) => cdp.send("Page.navigate", { url, transitionType: "typed" }).then(left);

      await rename("Renamed on the first page");
      expect(await stored()).toContain("Renamed on the first page");
      await typed("data:text/html,<title>elsewhere</title><p>another page");
      await until(`document.title === "elsewhere"`);
      await typed(`${baseURL}/`);
      await until(`!!${q("bw-journey-flow.states")}`);
      await ev(`(${q("bw-journey-flow.states")}.click(), 1)`);
      await until(`${q("bw-journey-name")}?.value === "Every state"`);
      await rename("Renamed on the later page");
      const saved = await stored();
      expect(saved).toContain("Renamed on the later page");
      await ev("(setTimeout(() => history.go(-2), 20), 1)");
      await left();
      await until(`window.__kept === true && ${q("bw-journey-name")}?.value === "Renamed on the first page"`);
      await rename("Renamed after Back");
      await until(`/changed in another tab or window after this page loaded/.test(document.body.innerText)`);
      expect(await stored(), "the later page's work is intact").toBe(saved);
    } finally {
      await browser.close();
    }
  });
});

test.describe("SW-1: one tab is never refused (controls: these passed before too)", () => {
  test.beforeEach(({}, info) => void info.setTimeout(150_000));

  test("C1: one tab, two compositions, edits to each (CS5), while a second tab only looks", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW one tab");
    const [alpha, beta] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, beta);
    for (const [which, title] of [[alpha, "Alpha 1"], [beta, "Beta 1"], [alpha, "Alpha 2"], [beta, "Beta 2"]] as const) {
      await openComposition(page, which);
      await toExample(page);
      await editExample(page, title);
      await expect.poll(async () => exampleTitle(await draftsOf(page, id), which)).toBe(title);
      await b.getByTestId("nav-build").click();
      await openComposition(b, which);
    }
    const d = await draftsOf(page, id);
    expect([exampleTitle(d, alpha), exampleTitle(d, beta)]).toEqual(["Alpha 2", "Beta 2"]);
    expect(await said(page)).not.toMatch(ANOTHER_TAB);
  });

  test("C2: one tab, edits made faster than they are stored (CS4), and a new composition begun before the last is stored", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await page.addInitScript(() => {
      // Slows the browser's own digest, which an edit's validation waits for. The application is not changed.
      const real = crypto.subtle.digest.bind(crypto.subtle);
      const w = window as unknown as { __slow: number };
      w.__slow = 0;
      crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
        if (w.__slow) await new Promise((r) => setTimeout(r, w.__slow));
        return real(...a);
      }) as typeof crypto.subtle.digest;
    });
    await start(page);
    const id = await newProject(page, "SW fast");
    const [alpha] = await twoDrafts(page, id);
    await openComposition(page, alpha);
    await toExample(page);
    await page.evaluate(() => void ((window as unknown as { __slow: number }).__slow = 250));
    await page.getByTestId("edit-example-title").fill("Fast name");
    await page.getByTestId("data-title").fill("Fast data");
    await page.getByTestId("expect-refused").click();
    await page.getByTestId("add-example").click();
    await expect.poll(async () => (await draftsOf(page, id)).find((d) => d.id === alpha)!.scenarios.length, { timeout: 60_000 }).toBe(2);
    const first = (await draftsOf(page, id)).find((d) => d.id === alpha)!.scenarios[0];
    expect([first.title, first.data.title, first.expect]).toEqual(["Fast name", "Fast data", "refused"]);
    expect(await said(page)).not.toMatch(ANOTHER_TAB);
  });

  test("C3: one tab, fast edits to journeys, all stored, in order", async ({ page }) => {
    const id = await fixtureProject(page, "SW fast journeys");
    await openJourney(page, "flow.onboard");
    await page.getByTestId("bw-journey-name").fill("First name");
    await page.getByTestId("bw-step-title").fill("First title");
    await page.getByTestId("bw-step-sentence").fill("First sentence.");
    await page.getByTestId("bw-step-later").click();
    await page.getByTestId("bw-add-step").click();
    await expect(line(page)).toContainText("Step 4 of 4");
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!.steps.length).toBe(4);
    const f = (await storedFlows(page, id)).find((x) => x.id === "flow.onboard")!;
    expect(f.name).toBe("First name");
    expect(f.steps[1]).toMatchObject({ id: "invite", title: "First title", description: "First sentence." });
    expect(await said(page)).not.toMatch(ANOTHER_TAB);
  });

  test("C4: a page whose own write failed is not told that another tab changed something, and saves again when it can", async ({ page }) => {
    await page.addInitScript(() => {
      const { setItem } = Storage.prototype;
      const w = window as unknown as { __full?: RegExp };
      Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
        if (this === localStorage && w.__full?.test(key)) throw new DOMException("simulated", "QuotaExceededError");
        return setItem.call(this, key, value);
      };
    });
    const full = (on: boolean) => page.evaluate((x) => void ((window as unknown as { __full?: RegExp }).__full = x ? /flows|examples|drafts/ : undefined), on);
    const id = await fixtureProject(page, "SW full");
    await openJourney(page, "flow.onboard");
    await full(true);
    for (const name of ["Not stored", "Not stored either"]) {
      await page.getByTestId("bw-journey-name").fill(name);
      await page.getByTestId("bw-journey-name").press("Enter");
      await expect.poll(() => said(page)).toContain("storage is full");
      expect(await said(page)).not.toMatch(ANOTHER_TAB);
    }
    await full(false);
    await page.getByTestId("bw-journey-name").fill("Stored");
    await page.getByTestId("bw-journey-name").press("Enter");
    await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!.name).toBe("Stored");
    expect(await said(page)).not.toMatch(ANOTHER_TAB);

    const [alpha] = await twoDrafts(page, id);
    await openComposition(page, alpha);
    await toExample(page);
    await full(true);
    for (const title of ["Kept for now", "Still only here"]) {
      await editExample(page, title);
      await expect.poll(() => said(page)).toContain("kept for this session only");
      expect(await said(page)).not.toMatch(ANOTHER_TAB);
    }
    await full(false);
    await editExample(page, "Stored again");
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Stored again");
    expect(await said(page)).not.toMatch(ANOTHER_TAB);
  });

  test("C5: a screen converted in Build, then the draft edited in Compositions, in the same tab", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW convert");
    await seed(page, id, { screens: SCREENS() });
    await twoDrafts(page, id);
    await openComposition(page, (await draftsOf(page, id))[0]!.id as string);
    await page.getByTestId("nav-build").click();
    await openScreen(page, "ex.kept-invite");
    await page.getByTestId("bw-make-composition").click();
    await page.getByTestId("bw-convert-make").click({ timeout: 30_000 });
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    await settled(page);
    const made = (await draftsOf(page, id)).at(-1)!.id as string;
    await showInspector(page);
    await page.getByTestId("tab-examples").click();
    await page.getByTestId("examples-list").locator('[data-testid^="example-"]').first().click();
    await editExample(page, "Edited after converting");
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), made)).toBe("Edited after converting");
    expect(await draftsOf(page, id)).toHaveLength(3);
    expect(await said(page)).not.toMatch(ANOTHER_TAB);
  });
});
