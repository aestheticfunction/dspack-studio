/**
 * SW-1, the list of projects, and two tabs writing at the same moment
 * (docs/repositioning/d1-publication/functional/STALE-WRITES.md, sections 4 and 5). Experimental build only, at A2UI 0.9.1 and
 * 1.0. Agent-free and local; every value is synthetic.
 *
 * **These run in Chromium itself (`channel: "chromium"`), not in the headless shell the other files use.** In Chromium a tab that
 * is given a lock can still read what was stored before the last holder wrote; the headless shell does not show it.
 *
 * - L1  Another tab holds the list's lock while a create, a rename, an opening, a duplicate and a removal are due: each waits
 *       its turn, and both tabs' projects survive. No race has to be won: the order is arranged with the lock alone.
 * - L2  Two tabs change the list at the same moment, arranged by stopping one between its decision and its write.
 * - L3  An entry this build does not recognize survives every change of the list, as it was.
 * - L4  A list that could not be written is said, and nothing is said to be made, renamed or removed.
 * - L5  A project renamed or removed in another tab is not renamed from a page that is out of date.
 * - L6  No Web Locks, or a browser that refuses them: projects are made, opened, renamed, duplicated and removed as before, and
 *       when two tabs change the list at the same moment the one whose change was lost says so.
 * - L7  A lock that is never given: the page says that nothing was made, and is not left waiting.
 * - L8  One tab: a project just made is not changed again behind the page, and Save a copy hands it over at the first press.
 * - L9  A project removed by keyboard, on a page that draws late: the focus goes to New project, and stays there.
 *       (L8 and L9 are the two defects that CI run 53082826924 found in this increment: section 11 of the record.)
 * - L10 A project that was only opened, late or in another tab, has not changed: Save a copy hands it over at the first press.
 * - L11 A project another tab did change is still not handed over as it was: a journey, a screen, a composition.
 * - M1  The same moment, journeys and compositions: one change is kept, and the tab whose change was not says so. (Since F-1, in
 *       the notice under the bar, which names the work and stays; and the tab that replaced it says so too.)
 * - M2  The same moment, an approval and an edit of the same draft: the approval stands, and the edit is not said to be kept.
 */
import type { Page } from "@playwright/test";
import { SETTLE_MS } from "../apps/composer/app/web-locks";
import { expect, test } from "./a2ui-version";
import {
  anotherTab, approvedOf, atTheSameMoment, copyExample, draftsOf, editExample, exampleTitle, freeList, holdList, list, listIdle, names, openComposition, openJourney,
  PROJECTS_KEY, refused, renameJourney, said, stoppable, toExample, toProjects, twoDrafts, WIDE, work, WORKSPACE,
} from "./stale-writes";
import { download, openSave } from "./a6-3b";
import { fixtureProject, newProject, start, storedFlows, storedScreens } from "./v5";
import { confirmApproval, projectAction } from "./workspace";

test.use({ channel: "chromium", actionTimeout: 15_000 });
test.describe.configure({ mode: "parallel" });
test.beforeEach(({}, info) => void info.setTimeout(150_000));

/** Another tab saved this at the same moment: what the tab whose change was not kept says. */
const SAME_MOMENT = /at the same moment.*may not be (kept|saved)|at the same moment.*not in the list/;

async function create(page: Page, name: string) {
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
}
const idOf = async (page: Page, name: string) => (await list(page)).find((p) => p.name === name)!.id as string;
async function rename(page: Page, id: string, to: string) {
  await projectAction(page, id, "rename");
  await page.getByTestId(`project-rename-input-${id}`).fill(to);
  await page.getByTestId(`project-rename-input-${id}`).press("Enter");
}
async function remove(page: Page, id: string) {
  await projectAction(page, id, "delete");
  await page.getByTestId(`project-delete-confirm-${id}`).click();
}
/** Three projects in the list; `page` is on Projects. */
async function three(page: Page) {
  await page.setViewportSize(WIDE);
  await start(page);
  for (const n of ["One", "Two", "Three"]) await newProject(page, n);
  await toProjects(page);
}
/** Adds a project to the list as another tab's write would, while that tab holds the list's lock. */
const addElsewhere = (page: Page, name: string) =>
  page.evaluate(
    ([key, n]) => {
      const now = Date.now();
      const all = JSON.parse(localStorage.getItem(key!) ?? "[]") as unknown[];
      localStorage.setItem(key!, JSON.stringify([{ id: `other-${n}`, name: n, description: "", source: { kind: "reference", referenceId: "shadcn" }, createdAt: now, updatedAt: now, lastOpenedAt: now }, ...all]));
    },
    [PROJECTS_KEY, name] as const,
  );

test.describe("SW-1: the list of projects", () => {
  for (const what of ["create", "rename", "open", "duplicate", "remove"] as const) {
    test(`L1 ${what}: due while another tab holds the list's lock, it waits its turn, and both tabs' projects survive`, async ({ page, context }) => {
      await three(page);
      const two = await idOf(page, "Two");
      const third = await context.newPage();
      await third.goto("/");
      await holdList(third);
      const before = await page.evaluate((k) => localStorage.getItem(k), PROJECTS_KEY);
      if (what === "create") await create(page, "Made in this tab");
      if (what === "rename") await rename(page, two, "Two, renamed");
      if (what === "open") await page.getByTestId(`project-open-${two}`).click();
      if (what === "duplicate") await projectAction(page, two, "duplicate");
      if (what === "remove") await remove(page, two);
      await page.waitForTimeout(400);
      expect(await page.evaluate((k) => localStorage.getItem(k), PROJECTS_KEY), "nothing writes the list while another tab holds its lock").toBe(before);
      // The other tab writes, and keeps the lock a little longer, as every holder in this build does (web-locks.ts). Let go at
      // once, this test lost that tab's project once in some dozens of runs: what the record's section 5 measures.
      await addElsewhere(third, "Made in the other tab");
      await third.waitForTimeout(SETTLE_MS);
      await freeList(third);
      const expected = { create: ["Made in this tab", "One", "Two", "Three"], rename: ["One", "Two, renamed", "Three"], open: ["One", "Two", "Three"], duplicate: ["One", "Two", "Two copy", "Three"], remove: ["One", "Three"] }[what];
      await expect.poll(async () => (await names(page)).sort()).toEqual([...expected, "Made in the other tab"].sort());
      if (what === "create" || what === "open") await expect(page.getByTestId("build-frame")).toBeVisible();
      if (what === "open") await expect.poll(async () => (await list(page)).find((p) => p.id === two)!.lastOpenedAt).toBeGreaterThan(JSON.parse(before!).find((p: { id: string }) => p.id === two).lastOpenedAt);
      if (what === "remove") await expect.poll(async () => Object.keys(await work(page, two))).toEqual([]);
      await listIdle(third);
    });
  }

  test("L2: two tabs make a project at the same moment: both are in the list", async ({ page, context }) => {
    await stoppable(context);
    await three(page);
    const b = await anotherTab(context);
    await toProjects(b);
    await atTheSameMoment(b, PROJECTS_KEY, () => create(b, "Made in tab B"), async () => {
      await create(page, "Made in tab A");
      // Tab A waits for its turn while tab B is in the middle of its own.
      await page.waitForTimeout(500);
    });
    await expect.poll(async () => (await names(page)).sort()).toEqual(["Made in tab A", "Made in tab B", "One", "Three", "Two"]);
    for (const p of [page, b]) await expect(p.getByTestId("build-frame")).toBeVisible();
    await listIdle(page);
  });

  test("L2, over and over: two tabs rename, as fast as they can, and no change is lost", async ({ page, context }) => {
    await three(page);
    const [one, two] = [await idOf(page, "One"), await idOf(page, "Two")];
    const b = await anotherTab(context);
    await toProjects(b);
    for (let i = 1; i <= 8; i++) {
      await Promise.all([rename(page, one, `One ${i}`), rename(b, two, `Two ${i}`)]);
      await expect.poll(async () => (await names(page)).sort(), { message: `round ${i}` }).toEqual([`One ${i}`, "Three", `Two ${i}`]);
    }
    expect(await said(page)).not.toMatch(SAME_MOMENT);
  });

  test("L3: an entry this build does not recognize survives every change of the list, as it was", async ({ page }) => {
    await three(page);
    const strange = { id: "from-a-later-build", name: "From a later build", source: { kind: "shared", where: "elsewhere" }, members: ["a", "b"] };
    const extra = await page.evaluate(
      ([key, entry]) => {
        const all = JSON.parse(localStorage.getItem(key as string)!) as Array<Record<string, unknown>>;
        all[1]!.fromALaterBuild = { kept: true };
        localStorage.setItem(key as string, JSON.stringify([all[0], entry, ...all.slice(1)]));
        return all[1]!.id as string;
      },
      [PROJECTS_KEY, strange] as const,
    );
    await page.reload();
    await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    const survives = async (what: string) => {
      const all = await list(page);
      expect(all.find((p) => p.id === strange.id), `${what}: the entry is as it was`).toEqual(strange);
      expect(all.find((p) => p.id === extra)?.fromALaterBuild, `${what}: so is what another entry holds beside what this build knows`).toEqual({ kept: true });
    };
    await toProjects(page);
    await survives("an opening (the reload)");
    await rename(page, extra, "Renamed");
    await expect.poll(() => names(page)).toContain("Renamed");
    await survives("a rename");
    await projectAction(page, extra, "duplicate");
    await expect.poll(() => names(page)).toContain("Renamed copy");
    await survives("a duplicate");
    await remove(page, await idOf(page, "Renamed copy"));
    await expect.poll(() => names(page)).not.toContain("Renamed copy");
    await survives("a removal");
    await create(page, "Made after it");
    await expect.poll(() => names(page)).toContain("Made after it");
    await survives("a new project");
  });

  test("L4: a list that cannot be written is said: nothing is said to be made, renamed, duplicated or removed", async ({ page }) => {
    await page.addInitScript((key) => {
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
        if (this === localStorage && k === key && (window as unknown as { __full?: boolean }).__full) throw new DOMException("simulated", "QuotaExceededError");
        return setItem.call(this, k, v);
      };
    }, PROJECTS_KEY);
    await three(page);
    const two = await idOf(page, "Two");
    const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^composer\.project/.test(k)).sort()));
    const unchanged = async () => expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^composer\.project/.test(k)).sort())), "nothing of any project changed").toBe(before);
    await page.evaluate(() => void ((window as unknown as { __full?: boolean }).__full = true));
    await create(page, "Not made");
    await expect.poll(() => said(page)).toMatch(/“Not made” was not created/);
    await unchanged();
    await expect(page.getByTestId("projects-home")).toBeVisible();
    await rename(page, two, "Not renamed");
    await expect.poll(() => said(page)).toMatch(/“Two” was not renamed/);
    await expect(page.getByTestId(`project-open-${two}`)).toHaveText("Two");
    await projectAction(page, two, "duplicate");
    await expect.poll(() => said(page)).toMatch(/“Two” was not duplicated/);
    await unchanged();
    await remove(page, two);
    await expect.poll(() => said(page)).toMatch(/“Two” was not removed/);
    expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/Removed “Two”/);
    await unchanged();
    await page.getByTestId(`project-open-${two}`).click();
    await expect(page.getByTestId("build-frame"), "a project still opens").toBeVisible();
    expect(await said(page)).not.toMatch(/another tab/);
  });

  test("L5: a project renamed, or removed, in another tab is not renamed from a page that is out of date", async ({ page, context }) => {
    await three(page);
    const [one, two] = [await idOf(page, "One"), await idOf(page, "Two")];
    const [b, c] = [await anotherTab(context), await anotherTab(context)];
    for (const p of [b, c]) await toProjects(p);
    await rename(page, one, "One, renamed in tab A");
    await expect.poll(() => names(b)).toContain("One, renamed in tab A");
    await remove(page, two);
    await expect.poll(() => names(b)).not.toContain("Two");
    await rename(b, one, "One, renamed in tab B");
    await refused(b, /“One” was not renamed: .*changed in another tab or window.*Reload the page/);
    await rename(c, two, "Two, renamed in tab C");
    await refused(c, /“Two” was not renamed: .*removed in another tab or window.*Reload the page/);
    expect((await names(page)).sort()).toEqual(["One, renamed in tab A", "Three"]);
  });

  for (const how of ["has none", "refuses them"] as const) {
    test(`L6, a browser that ${how}: projects are made, opened, renamed, duplicated and removed; a change lost at the same moment is said`, async ({ page, context }) => {
      await context.addInitScript((none) => {
        if (none) Object.defineProperty(Navigator.prototype, "locks", { get: () => undefined });
        else LockManager.prototype.request = (() => Promise.reject(new DOMException("refused", "SecurityError"))) as LockManager["request"];
      }, how === "has none");
      await stoppable(context);
      await three(page);
      const two = await idOf(page, "Two");
      await rename(page, two, "Two, renamed");
      await expect.poll(() => names(page)).toContain("Two, renamed");
      await projectAction(page, two, "duplicate");
      await expect.poll(() => names(page)).toContain("Two, renamed copy");
      await remove(page, two);
      await expect.poll(() => names(page)).not.toContain("Two, renamed");
      await page.getByTestId(`project-open-${await idOf(page, "One")}`).click();
      await expect(page.getByTestId("build-frame")).toBeVisible();
      expect(await said(page)).not.toMatch(SAME_MOMENT);
      // Nothing makes one tab wait for the other here. One of the two changes is lost, and its tab says so.
      await toProjects(page);
      const b = await anotherTab(context);
      await toProjects(b);
      await atTheSameMoment(b, PROJECTS_KEY, () => create(b, "Made in tab B"), async () => {
        await create(page, "Made in tab A");
        await expect.poll(() => names(page)).toContain("Made in tab A");
      });
      await expect.poll(() => names(page)).toContain("Made in tab B");
      expect(await names(page), "tab B's list, written from before tab A's").not.toContain("Made in tab A");
      await expect.poll(() => said(page)).toMatch(SAME_MOMENT);
      expect(await said(b)).not.toMatch(SAME_MOMENT);
    });
  }

  test("L7: the list's lock is never given: the page says that nothing was made, and is not left waiting", async ({ page, context }) => {
    await three(page);
    const third = await context.newPage();
    await third.goto("/");
    await holdList(third);
    await create(page, "Waiting");
    await expect.poll(() => said(page), { timeout: 20_000 }).toMatch(/“Waiting” was not created: another tab or window/);
    await freeList(third);
    await page.waitForTimeout(500);
    expect((await names(page)).sort(), "nor is it made later").toEqual(["One", "Three", "Two"]);
    await create(page, "Made once the lock is free");
    await expect.poll(() => names(page)).toContain("Made once the lock is free");
  });
});

test.describe("SW-1: one tab, and the list's turn", () => {
  test("L8: a project just made is not written to the list again behind the page, and Save a copy hands it over at the first press", async ({ page }) => {
    // Every text the new project's own entry has had, as the list was written.
    await page.addInitScript((key) => {
      const w = window as unknown as { __entry: string[] };
      w.__entry = [];
      const { setItem } = Storage.prototype;
      Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
        setItem.call(this, k, v);
        if (this !== localStorage || k !== key) return;
        const mine = JSON.stringify((JSON.parse(v) as Array<{ name: string }>).find((p) => p.name === "Copied at once") ?? null);
        if (w.__entry.at(-1) !== mine) w.__entry.push(mine);
      };
    }, PROJECTS_KEY);
    await page.setViewportSize(WIDE);
    await start(page);
    await toProjects(page);
    await create(page, "Copied at once");
    await page.getByTestId("project-context").click();
    await page.getByTestId("project-export").click();
    await expect(page.getByTestId("save-ready")).toBeVisible({ timeout: 30_000 });
    // Longer than an opening waits for its turn on the list, twice over: anything still to be written has been by now.
    await page.waitForTimeout(900);
    const download = page.waitForEvent("download", { timeout: 10_000 });
    await page.getByTestId("save-confirm").click();
    await expect(page.getByTestId("save-changed"), "one tab is never told that another changed its project").toHaveCount(0);
    expect((await download).suggestedFilename()).toMatch(/\.composerproject\.json$/);
    await expect(page.getByTestId("save-copy-dialog")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __entry: string[] }).__entry.length), "its entry was written once, and not changed since").toBe(1);
  });

  const openedAt = async (page: Page, id: string) => (await list(page)).find((p) => p.id === id)!.lastOpenedAt as number;
  const CHANGED_WORDS = "This project changed in another tab. This is the copy as it is now.";

  test("L10: an existing project opened right after this tab changed the list: its time of opening comes late, and Save a copy hands it over at the first press", async ({ page }) => {
    await three(page);
    const [one, two] = [await idOf(page, "One"), await idOf(page, "Two")];
    await listIdle(page);
    await rename(page, two, "Two, renamed");
    // Driven in the page itself: Save a copy has read the project before this tab's own turn on the list, for the rename, has ended.
    const order = await page.evaluate(
      async ([key, id]) => {
        const at = (t: string) => document.querySelector<HTMLElement>(`[data-testid="${t}"]`);
        const until = async (t: string) => {
          while (!at(t)) await new Promise((r) => setTimeout(r, 1));
          return at(t)!;
        };
        const opened = () => (JSON.parse(localStorage.getItem(key!)!) as Array<{ id: string; lastOpenedAt: number }>).find((p) => p.id === id)!.lastOpenedAt;
        const before = opened();
        at(`project-open-${id}`)!.click();
        (await until("project-context")).click();
        (await until("project-export")).click();
        await until("save-ready");
        return { readyFirst: opened() === before, before };
      },
      [PROJECTS_KEY, one] as const,
    );
    await expect.poll(() => openedAt(page, one), { message: "when it was opened is recorded, late" }).toBeGreaterThan(order.before);
    expect(order.readyFirst, "the copy was prepared before that: the case this test is about").toBe(true);
    const file = await download(page);
    expect(file.name).toBe("one.composerproject.json");
    await expect(page.getByTestId("save-copy-dialog")).toHaveCount(0);
  });

  test("L10, in another tab: a project only opened there has not changed here", async ({ page, context }) => {
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "Opened twice");
    const b = await anotherTab(context);
    await toProjects(b);
    const before = await openedAt(page, id);
    const dialog = await openSave(page, "chip");
    await expect(dialog.getByTestId("save-ready")).toBeVisible();
    await b.getByTestId(`project-open-${id}`).click();
    await expect(b.getByTestId("build-frame")).toBeVisible();
    await expect.poll(() => openedAt(page, id)).toBeGreaterThan(before);
    expect((await download(page)).name).toBe("opened-twice.composerproject.json");
  });

  test("L11: a journey, a screen and a composition changed in another tab while Save a copy is open: nothing downloads, it is said, and the next press has the change", async ({ page, context }) => {
    const id = await fixtureProject(page, "SW copied while changed");
    const [alpha] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await b.getByTestId("nav-build").click();
    let downloads = 0;
    page.on("download", () => downloads++);
    /** The other tab changes the project while this page's dialog is ready. Returns the copy the second press hands over. */
    const during = async (change: () => Promise<unknown>) => {
      const dialog = await openSave(page, "chip");
      await expect(dialog.getByTestId("save-ready")).toBeVisible();
      await change();
      const had = downloads;
      await page.getByTestId("save-confirm").click();
      await expect(dialog.getByTestId("save-changed")).toHaveText(CHANGED_WORDS);
      await expect(dialog.getByTestId("save-ready")).toBeVisible();
      await page.waitForTimeout(500);
      expect(downloads, "nothing is handed over at the press that found the change").toBe(had);
      const { text } = await download(page);
      await expect(dialog).toHaveCount(0);
      return JSON.parse(text) as Record<string, any>;
    };
    const journeys = await during(async () => {
      await renameJourney(b, "flow.states", "States, renamed in tab B");
      await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.states")!.name).toBe("States, renamed in tab B");
    });
    expect(JSON.stringify(journeys.flows)).toContain("States, renamed in tab B");
    const screens = (await storedScreens(page, id)).length;
    await during(async () => {
      await copyExample(b, "ex.notification-preferences");
      await expect.poll(async () => (await storedScreens(page, id)).length).toBe(screens + 1);
    });
    const compositions = await during(async () => {
      await openComposition(b, alpha);
      await toExample(b);
      await editExample(b, "Renamed in tab B");
      await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Renamed in tab B");
    });
    expect(JSON.stringify(compositions.compositions)).toContain("Renamed in tab B");
  });

  for (const which of ["the only project", "one of three"] as const)
    for (const key of ["Enter", "Space"] as const)
      test(`L9, ${which}, by ${key}: removed on a page that draws late, the focus goes to New project and stays there`, async ({ page }) => {
        // Once armed, whatever the page has queued to draw is drawn 120 ms late, as on a device that is slow or busy. React
        // queues its work through a message channel; nothing in the application is changed.
        await page.addInitScript(() => {
          const w = window as unknown as { __late?: boolean };
          const post = MessagePort.prototype.postMessage as (...a: unknown[]) => void;
          MessagePort.prototype.postMessage = function (this: MessagePort, ...a: unknown[]) {
            if (w.__late) setTimeout(() => post.apply(this, a), 120);
            else post.apply(this, a);
          } as MessagePort["postMessage"];
        });
        await page.setViewportSize({ width: 390, height: 844 });
        await start(page);
        for (const n of which === "the only project" ? ["Gone"] : ["One", "Gone", "Three"]) await newProject(page, n);
        await toProjects(page);
        const id = await idOf(page, "Gone");
        await projectAction(page, id, "delete");
        const act = page.getByTestId(`project-delete-confirm-${id}`);
        await act.focus();
        await page.evaluate(() => void ((window as unknown as { __late: boolean }).__late = true));
        await page.keyboard.press(key);
        await expect(page.getByTestId("project-remove-dialog")).toHaveCount(0);
        await expect.poll(() => names(page)).not.toContain("Gone");
        // Given time for everything late to be drawn: the focus is where it went, and was not lost with what was drawn after.
        await page.waitForTimeout(700);
        await expect(page.getByTestId("new-project-open")).toBeFocused();
        await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
      });
});

test.describe("SW-1: two tabs save at the same moment", () => {
  test("M1, journeys: one change is kept, the tab whose change was not says so, and its next edit is refused", async ({ page, context }) => {
    await stoppable(context);
    const id = await fixtureProject(page, "SW moment");
    const b = await anotherTab(context);
    await openJourney(page, "flow.onboard");
    await openJourney(b, "flow.states");
    await atTheSameMoment(b, `composer.project.flows.${id}`, () => renameJourney(b, "flow.states", "States, from tab B"), async () => {
      await renameJourney(page, "flow.onboard", "Onboard, from tab A");
      await expect.poll(async () => (await storedFlows(page, id)).find((f) => f.id === "flow.onboard")!.name).toBe("Onboard, from tab A");
    });
    await expect.poll(async () => (await storedFlows(page, id)).map((f) => f.name)).toContain("States, from tab B");
    expect((await storedFlows(page, id)).map((f) => f.name), "one of the two is kept").not.toContain("Onboard, from tab A");
    await expect(page.getByTestId("external-change")).toHaveAttribute("data-state", "not-kept");
    await expect(page.getByTestId("external-change")).toContainText("the journey “Onboard, from tab A”");
    await expect(page.getByTestId("external-change-guide")).toContainText("reload this page");
    await expect(b.getByTestId("external-change"), "the tab whose change is kept says what it replaced").toHaveAttribute("data-state", "overwrote");
    const saved = await work(b, id);
    await renameJourney(page, "flow.onboard", "Onboard, again");
    await refused(page);
    expect(await work(b, id)).toEqual(saved);
  });

  test("M1, compositions: a different draft edited in each: one change is kept, and the tab whose change was not says so", async ({ page, context }) => {
    await stoppable(context);
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW moment compositions");
    const [alpha, beta] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, beta);
    await toExample(b);
    await openComposition(page, alpha);
    await toExample(page);
    await atTheSameMoment(b, `${WORKSPACE}project.${id}.drafts`, () => editExample(b, "Beta, from tab B"), async () => {
      await editExample(page, "Alpha, from tab A");
      await expect.poll(async () => exampleTitle(await draftsOf(page, id), alpha)).toBe("Alpha, from tab A");
    });
    await expect.poll(async () => exampleTitle(await draftsOf(page, id), beta)).toBe("Beta, from tab B");
    expect(exampleTitle(await draftsOf(page, id), alpha)).not.toBe("Alpha, from tab A");
    await expect(page.getByTestId("external-change")).toHaveAttribute("data-state", "not-kept");
    await expect(page.getByTestId("external-change")).toContainText("the composition “Alpha”");
    await expect(b.getByTestId("external-change")).toHaveAttribute("data-state", "overwrote");
  });

  test("M2: a draft approved in one tab and edited in the other: the approval stands, and the edit is not left looking saved", async ({ page, context }) => {
    await stoppable(context);
    await page.setViewportSize(WIDE);
    await start(page);
    const id = await newProject(page, "SW moment approval");
    const [alpha] = await twoDrafts(page, id);
    const b = await anotherTab(context);
    await openComposition(b, alpha);
    await toExample(b);
    await openComposition(page, alpha);
    await expect(page.getByTestId("draft-approve")).toBeVisible({ timeout: 60_000 });
    await atTheSameMoment(b, `${WORKSPACE}project.${id}.drafts`, () => editExample(b, "Edited while it was approved"), async () => {
      await page.getByTestId("draft-approve").click();
      await confirmApproval(page);
      await expect.poll(async () => (await approvedOf(page, id)).length).toBe(1);
    });
    await expect(b.getByTestId("external-change")).toHaveAttribute("data-state", "not-kept");
    await expect(b.getByTestId("external-change")).toContainText("the composition “Alpha”");
    await expect(page.getByTestId("external-change"), "nothing the approving tab did is called lost").toHaveAttribute("data-state", "changed");
    expect((await approvedOf(b, id)).map((c) => `${c.id}@${c.version}`), "the approval stands").toEqual([`${alpha}@1`]);
    await b.reload();
    await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    await openComposition(b, alpha);
    await expect(b.getByTestId("version-status")).not.toHaveAttribute("data-standing", "draft");
  });
});
