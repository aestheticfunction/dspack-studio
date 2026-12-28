/**
 * Pilot A readiness assessment (not part of any suite): concurrent saves and stale writes (PJS-1's O-4, CSA-3's RA-4, the retained last-writer-wins
 * limits), in disposable projects in a fresh browser profile on loopback. Each probe records what is stored after every step; none judges.
 *   CS1  Two tabs on one project, each editing a DIFFERENT composition's draft.
 *   CS2  Two tabs on the SAME draft: an edit in each; then one approves and the other, out of date, edits again; then a reload.
 *   CS3  Two tabs on one project's journeys: a different journey renamed in each.
 *   CS4  One tab, edits made faster than they are applied (the browser's digest slowed, the application unchanged).
 *   CS5  One tab only, as a control for CS1: the same edits, the second composition opened in the same tab.
 */
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { settled } from "./a6-3b";
import { fixtureProject, start, storedFlows } from "./v5";
import { showInspector } from "./workspace";
import { note, openDraft, storedDrafts, toExamples, type Json } from "./ra-lib";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 15_000 });
const WAIT = 1200;

async function anotherTab(context: BrowserContext) {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  return page;
}
/** Open a composition of the open project, from the gallery or, with one already open, from the library panel. */
async function openComposition(page: Page, id: string) {
  await page.getByTestId("nav-compositions").click();
  const card = page.getByTestId(`gallery-open-${id}`);
  await expect(card.or(page.getByTestId("version-status")).first()).toBeVisible({ timeout: 30_000 });
  if (await card.isVisible()) await card.click();
  else {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId(`library-item-${id}`).click();
  }
  await settled(page);
  await expect(page.getByTestId("version-status")).toBeVisible();
}
const exampleOf = (drafts: Json[], id: string) => {
  const d = drafts.find((x) => x.id === id);
  const s = d?.scenarios?.[0];
  return d ? { name: s?.title ?? null, data: s?.data?.title ?? null, expect: s?.expect ?? null } : null;
};
const noticeOf = async (page: Page) => ((await page.getByTestId("authoring-notice").count()) ? (await page.getByTestId("authoring-notice").innerText()).replace(/\s+/g, " ") : null);
const shownOf = async (page: Page) => ({ name: await page.getByTestId("edit-example-title").inputValue().catch(() => null), data: await page.getByTestId("data-title").inputValue().catch(() => null) });
async function toExample(page: Page) {
  await toExamples(page);
  await page.getByTestId("example-example").click();
  await expect(page.getByTestId("example-editor")).toBeVisible();
}
async function type(page: Page, testId: string, value: string) {
  await page.getByTestId(testId).fill(value);
  await page.getByTestId(testId).blur();
  await page.waitForTimeout(WAIT);
}

for (const tabs of [2, 1] as const) {
  test(`${tabs === 2 ? "CS1 two tabs" : "CS5 one tab (control)"} on one project: a different composition's draft edited in each`, async ({ page, context }, info) => {
    test.setTimeout(240_000);
    const o = await openDraft(page, "project-shadcn", "Alpha");
    const alpha = o.id;
    // A second composition, with the first open: New composition… is in the library panel there.
    await page.getByTestId("nav-compositions").click();
    if (!(await page.getByTestId("new-composition-open").isVisible())) await page.getByTestId("toggle-library").click();
    await page.getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Beta");
    const purpose = await page.getByTestId("new-composition-purpose").evaluate((el) => [...(el as HTMLSelectElement).options].find((x) => x.value && !x.disabled)?.value ?? "");
    await page.getByTestId("new-composition-purpose").selectOption(purpose);
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
    await settled(page);
    const beta = (await storedDrafts(page, o.key)).find((d) => d.id !== alpha)!.id as string;
    const got: Json = { p: tabs === 2 ? "CS1" : "CS5", project: info.project.name, tabs, steps: [] as Json[] };
    const stored = async (step: string, extra: Json = {}) => {
      const d = await storedDrafts(page, o.key);
      (got.steps as Json[]).push({ step, alpha: exampleOf(d, alpha), beta: exampleOf(d, beta), ...extra });
    };
    await stored("both drafts made in tab A");
    // Tab B opens the same project, with both drafts as stored now, and goes to Beta. (With one tab, tab A does everything.)
    const b = tabs === 2 ? await anotherTab(context) : page;
    if (tabs === 2) {
      await openComposition(b, beta);
      await toExample(b);
    }
    await openComposition(page, alpha);
    await toExample(page);
    await type(page, "edit-example-title", "Alpha named in tab A");
    await stored("tab A names Alpha's example", { noticeA: await noticeOf(page) });
    if (tabs === 1) {
      await openComposition(page, beta);
      await toExample(page);
    }
    await type(b, "edit-example-title", "Beta named in tab B");
    await stored(`tab ${tabs === 2 ? "B" : "A"} names Beta's example`, { noticeB: await noticeOf(b), refusalB: await b.locator(".cl-field__error").allInnerTexts() });
    if (tabs === 1) {
      await openComposition(page, alpha);
      await toExample(page);
    }
    await type(page, "data-title", "Alpha data from tab A");
    await stored("tab A changes Alpha's data", { noticeA: await noticeOf(page), shownA: await shownOf(page) });
    if (tabs === 2) {
      got.shownB = await shownOf(b);
      // What each tab shows after a reload: what is stored.
      await page.reload();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await openComposition(page, beta);
      await toExample(page);
      got.afterReloadBeta = await shownOf(page);
    }
    note(got);
  });
}

test("CS2 two tabs on the same draft: an edit in each, an approval in one, a late edit in the other, a reload", async ({ page, context }, info) => {
  test.setTimeout(240_000);
  const o = await openDraft(page, "project-shadcn", "Alpha");
  const versionsKey = o.key.replace(/drafts$/, "versions");
  const got: Json = { p: "CS2", project: info.project.name, steps: [] as Json[] };
  const versions = async () => {
    const raw = await page.evaluate((k) => localStorage.getItem(k), versionsKey);
    const approved = raw ? ((JSON.parse(raw) as Json).data.approved as Json[]) : [];
    return approved.filter((c) => c.id === o.id).map((c) => ({ version: c.version, status: c.status, name: c.scenarios?.[0]?.title ?? null, data: c.scenarios?.[0]?.data?.title ?? null }));
  };
  const stored = async (step: string, extra: Json = {}) => {
    const d = await storedDrafts(page, o.key);
    (got.steps as Json[]).push({ step, draft: d.filter((x) => x.id === o.id).map((x) => ({ version: x.version, ...exampleOf([x], o.id) })), approved: await versions(), ...extra });
  };
  const b = await anotherTab(context);
  await openComposition(b, o.id);
  await toExample(b);
  await toExample(page);
  await type(page, "edit-example-title", "Named in tab A");
  await stored("tab A names the example");
  await type(b, "data-title", "Data from tab B");
  await stored("tab B changes its data", { noticeB: await noticeOf(b), shownB: await shownOf(b), refusalB: await b.locator(".cl-field__error").allInnerTexts() });
  // Tab A, which never saw tab B's change, runs the checks and approves what it shows.
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", /^(pass|fail)$/, { timeout: 60_000 });
  got.checksA = await page.getByTestId("version-status").innerText();
  if (await page.getByTestId("draft-approve").count()) {
    await page.getByTestId("draft-approve").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("approve-confirm")).toBeHidden();
    await page.waitForTimeout(WAIT);
  }
  got.afterApproveA = { status: await page.getByTestId("version-status").innerText(), notice: await noticeOf(page) };
  await stored("tab A approves what it shows");
  // Tab B still holds the draft, and edits it.
  await type(b, "edit-example-title", "Named late in tab B");
  await stored("tab B, out of date, names the example", { noticeB: await noticeOf(b), statusB: await b.getByTestId("version-status").innerText(), refusalB: await b.locator(".cl-field__error").allInnerTexts() });
  await b.reload();
  await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  await openComposition(b, o.id);
  await showInspector(b);
  got.afterReloadB = { status: await b.getByTestId("version-status").innerText(), version: await b.getByTestId("version-select").getAttribute("data-version"), notice: await noticeOf(b) };
  await stored("after tab B reloads");
  note(got);
});

test("CS3 two tabs on one project's journeys: a different journey renamed in each", async ({ page, context }, info) => {
  test.setTimeout(240_000);
  const id = await fixtureProject(page, "RA journeys");
  const got: Json = { p: "CS3", project: info.project.name, steps: [] as Json[] };
  const stored = async (step: string) => (got.steps as Json[]).push({ step, names: (await storedFlows(page, id)).map((f) => `${f.id}: ${f.name}`) });
  await stored("as seeded");
  const b = await anotherTab(context);
  await expect(b.getByTestId("build-frame")).toBeVisible();
  const rename = async (p: Page, row: string, to: string) => {
    if (!(await p.getByTestId(row).isVisible())) await p.getByTestId("bw-toggle-list").click();
    await p.getByTestId(row).click();
    if (!(await p.getByTestId("bw-journey-name").isVisible())) await p.getByTestId("bw-toggle-inspector").click();
    await p.getByTestId("bw-journey-name").fill(to);
    await p.getByTestId("bw-journey-name").press("Enter");
    await p.waitForTimeout(WAIT);
  };
  await rename(page, "bw-journey-flow.onboard", "Onboard, renamed in tab A");
  await stored("tab A renames the first journey");
  await rename(b, "bw-journey-flow.states", "States, renamed in tab B");
  await stored("tab B renames another journey");
  got.shownA = await page.getByTestId("bw-journey-flow.onboard").innerText().then((t) => t.replace(/\s+/g, " ").slice(0, 80));
  note(got);
});

test("CS4 one tab: edits made faster than they are applied", async ({ page }, info) => {
  test.setTimeout(240_000);
  // Slow the browser's own digest, which the loader awaits while an edit is validated (the review's technique, rv-contract.spec.ts): the application is not changed.
  await page.addInitScript(() => {
    const real = crypto.subtle.digest.bind(crypto.subtle);
    const w = window as unknown as { raDelay: number };
    w.raDelay = 0;
    crypto.subtle.digest = (async (...a: Parameters<typeof real>) => {
      if (w.raDelay) await new Promise((r) => setTimeout(r, w.raDelay));
      return real(...a);
    }) as typeof crypto.subtle.digest;
  });
  const o = await openDraft(page, "project-shadcn", "Alpha");
  await toExample(page);
  // At the browser's own speed first: how long one edit takes to reach the stored draft, measured in the page.
  const unslowed: number[] = [];
  for (const v of ["One", "Two", "Three", "Four", "Five"]) {
    const waiting = page.evaluate(
      ([k, id, want]) =>
        new Promise<number>((done) => {
          const t = performance.now();
          const look = () => {
            const d = (JSON.parse(localStorage.getItem(k!) ?? '{"data":{"drafts":[]}}').data.drafts as Array<{ id: string; scenarios: Array<{ title?: string }> }>).find((x) => x.id === id);
            if (d?.scenarios[0]?.title === want) done(Math.round(performance.now() - t));
            else setTimeout(look, 2);
          };
          look();
        }),
      [o.key, o.id, v] as const,
    );
    await page.getByTestId("edit-example-title").fill(v);
    unslowed.push(await waiting);
  }
  await page.evaluate(() => void ((window as unknown as { raDelay: number }).raDelay = 400));
  const t0 = Date.now();
  await page.getByTestId("edit-example-title").fill("Fast name");
  await page.getByTestId("data-title").fill("Fast data");
  await page.getByTestId("expect-refused").click();
  await page.getByTestId("expect-shown").click();
  await page.getByTestId("add-example").click();
  const pressedIn = Date.now() - t0;
  const immediately = exampleOf(await storedDrafts(page, o.key), o.id);
  await expect.poll(async () => (await storedDrafts(page, o.key)).find((d) => d.id === o.id)!.scenarios.length, { timeout: 60_000 }).toBe(2);
  await page.waitForTimeout(2500);
  const d = await storedDrafts(page, o.key);
  note({ p: "CS4", project: info.project.name, msToStoreOneEditUnslowed: unslowed, slowedDigestMs: 400, pressedInMs: pressedIn, storedImmediately: immediately, storedWhenQuiet: exampleOf(d, o.id), examples: d.find((x) => x.id === o.id)!.scenarios.map((s: Json) => s.id) });
});
