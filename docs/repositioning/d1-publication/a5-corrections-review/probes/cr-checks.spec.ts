/**
 * A5 CORRECTIONS REVIEW (reviewer's probes; not part of the candidate): S5 (the authority snapshot), O1 (what the
 * simulation asks the authority), L12 and section 13's earlier-data decisions, and S7 (arrival and return focus), against
 * the revised experimental build, at A2UI 0.9.1 and 1.0. Results are written to CR_OUT as JSON.
 */
import type { Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./a2ui-version";
import { cr, painted } from "./cr-gate";
import { addTextField, approve, compositionId, convert, openAgents, openScreen, otherTab, PREFIX, restoreIn, SIGNUP, tryIt, twoApproved, version, withdrawIn } from "./a5r-common";
import { newProject, seed, start } from "./v5";

type Json = Record<string, any>;
const OUT = process.env.CR_OUT ?? "/tmp/claude-0/s/061037598912/scratchpad/cr/ev/checks";
const record: Record<string, unknown> = {};
const keep = (k: string, v: unknown) => void (record[k] = v);
const surface = (page: Page) => page.getByTestId("sim-surface");

// ---- The candidate's corrected helper, copied verbatim from e2e/composer-a5-agents.spec.ts at f89ab9e (storeDump) ----
async function storeDump(page: Page, database: string, store = "authority"): Promise<string> {
  const r = await page.evaluate(
    async ([name, storeName]) => {
      if (!(await indexedDB.databases()).some((d) => d.name === name)) return { error: `no database ${name}` };
      const db = await new Promise<IDBDatabase>((ok, ko) => {
        const q = indexedDB.open(name);
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ko(q.error);
      });
      try {
        if (!db.objectStoreNames.contains(storeName)) return { error: `no store ${storeName} in ${name}` };
        const read = <T,>(f: (os: IDBObjectStore) => IDBRequest<T>) =>
          new Promise<T>((ok, ko) => {
            const q = f(db.transaction(storeName).objectStore(storeName));
            q.onsuccess = () => ok(q.result);
            q.onerror = () => ko(q.error);
          });
        const keys = await read((os) => os.getAllKeys());
        const values = await read((os) => os.getAll());
        return { entries: keys.map((k, i) => [k, values[i]]) };
      } finally {
        db.close();
      }
    },
    [database, store] as const,
  );
  if ("error" in r) throw new Error(String(r.error));
  return JSON.stringify(r.entries);
}
const authorityOf = (page: Page, id: string) => storeDump(page, `${PREFIX}project.${id}`);
// ---- end of the copied helper ----

/** The reviewer's own reading: every IndexedDB database on the origin, every store, keys and values. */
const allIdb = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, unknown> = {};
    for (const d of await indexedDB.databases()) {
      if (!d.name) continue;
      const db = await new Promise<IDBDatabase>((ok, ko) => { const q = indexedDB.open(d.name!); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
      for (const s of Array.from(db.objectStoreNames)) {
        const tx = db.transaction(s);
        const keys = await new Promise<IDBValidKey[]>((ok) => { const q = tx.objectStore(s).getAllKeys(); q.onsuccess = () => ok(q.result); });
        const values = await new Promise<unknown[]>((ok) => { const q = tx.objectStore(s).getAll(); q.onsuccess = () => ok(q.result); });
        out[`${d.name}/${s}`] = keys.map((k, i) => [k, values[i]]);
      }
      db.close();
    }
    return out;
  });
const localRecords = (page: Page, id: string) =>
  page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith(p)).sort().map((k) => [k, localStorage.getItem(k)])), `${PREFIX}project.${id}.`);
const active = (page: Page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute("data-testid") || document.activeElement?.tagName || "none");

test.describe("A5 corrections review: S5, O1, L12 and earlier data, S7", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await cr.install(page);
    for (const k of Object.keys(record)) delete record[k];
  });
  test.afterEach(async ({ page }, info) => {
    const errors = await cr.errors(page).catch(() => ["(page closed)"]);
    const dir = join(OUT, info.project.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${info.title.split(":")[0]}.json`), JSON.stringify({ title: info.title, status: info.status, a2ui: version(), errors, record }, null, 1));
    expect(errors).toEqual([]);
  });

  test("CK-S5: the snapshot is the project's own authority record; a whole simulation leaves it and the project's records unchanged; a real change is detected", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { id, a, b } = await twoApproved(page, "CK S5");
    await openAgents(page);
    const helper = await authorityOf(page, id);
    const mine = await allIdb(page);
    const projectStore = mine[`${PREFIX}project.${id}/authority`] as Array<[string, Json]>;
    keep("databases", Object.keys(mine));
    keep("helperBefore", JSON.parse(helper));
    expect(JSON.stringify(projectStore)).toBe(helper);
    const rec = projectStore.find(([k]) => k === "authorization")![1];
    keep("record", rec);
    expect(rec.version).toBe(2);
    expect(rec.withdrawn).toEqual([]);
    for (const c of [a, b]) expect(rec.approvals).toContainEqual(expect.objectContaining({ composition: c, version: 1, messageVersion: version(), compositionSha256: expect.stringMatching(/^[0-9a-f]{64}$/) }));
    const localBefore = await localRecords(page, id);
    const idbBefore = JSON.stringify(mine);

    // A whole simulation: A drawn, a press explained, B chosen and drawn, Show it again, back.
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await surface(page).getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("sim-action-note")).toBeVisible();
    await page.getByTestId(`sim-choice-${b}-1`).check();
    await expect(surface(page)).toContainText("Open slots");
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await page.waitForTimeout(800);
    const helperAfter = await authorityOf(page, id);
    const idbAfter = JSON.stringify(await allIdb(page));
    const localAfter = await localRecords(page, id);
    keep("unchanged", { helper: helperAfter === helper, idb: idbAfter === idbBefore, local: localAfter === localBefore });
    expect(helperAfter).toBe(helper);
    expect(idbAfter).toBe(idbBefore);
    expect(localAfter).toBe(localBefore);

    // A real change to the project's own record (B withdrawn in another tab) is detected by the same helper.
    const other = await otherTab(context, b);
    await withdrawIn(other);
    await page.waitForTimeout(800);
    const changed = await authorityOf(page, id);
    const rec2 = (JSON.parse(changed) as Array<[string, Json]>).find(([k]) => k === "authorization")![1];
    keep("afterRealChange", { equal: changed === helper, generation: [rec.generation, rec2.generation], withdrawn: rec2.withdrawn.map((w: Json) => ({ composition: w.composition, version: w.version })) });
    expect(changed).not.toBe(helper);
    expect(rec2.withdrawn).toContainEqual(expect.objectContaining({ composition: b, version: 1 }));
    await other.close();
  });

  test("CK-O1: idle and resizing ask nothing; one Show it asks once; a change elsewhere still reaches the simulation", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "CK O1");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await page.waitForTimeout(1500);
    const s0 = await cr.state(page);
    await page.waitForTimeout(5000);
    const s1 = await cr.state(page);
    for (const w of [1200, 1440, 1024, 768, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.waitForTimeout(400);
    }
    const s2 = await cr.state(page);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await page.waitForTimeout(800);
    const s3 = await cr.state(page);
    await withdrawIn(other);
    await page.waitForTimeout(1500);
    const s4 = await cr.state(page);
    const m = { idle: { reads: s1.reads - s0.reads, digests: s1.digests - s0.digests }, resize: { reads: s2.reads - s1.reads, digests: s2.digests - s1.digests }, showIt: { reads: s3.reads - s2.reads, digests: s3.digests - s2.digests }, changeElsewhere: { reads: s4.reads - s3.reads, digests: s4.digests - s3.digests } };
    keep("measurements", m);
    expect(m.idle).toEqual({ reads: 0, digests: 0 });
    expect(m.resize).toEqual({ reads: 0, digests: 0 });
    expect(m.showIt.reads).toBe(1);
    expect(m.changeElsewhere.reads).toBeGreaterThan(0);
    // The chosen composition withdrawn elsewhere: the simulation is evaluated again and says so.
    await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    keep("chosenWithdrawn", await painted(page));
    await other.close();
  });

  test("CK-L12: a showing set aside is said with an earlier surface drawn and with none; Show it draws again", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "CK L12");
    const other = await otherTab(context, b);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    // (i) With the earlier surface still drawn.
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await withdrawIn(other);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible({ timeout: 20_000 });
    const i1 = await painted(page);
    const m1 = await cr.mark(page);
    await cr.drain(page);
    await page.waitForTimeout(1000);
    const i2 = await painted(page);
    keep("withSurface", { setAside: i1, afterDrain: i2, said: (await cr.since(page, m1)).said });
    expect(i1.surface).toContain("Create your account");
    expect(i2.setAside).toContain("set aside");
    expect((await cr.since(page, m1)).said.map((x: any) => x.text)).not.toContainEqual(expect.stringMatching(/^Shown:/));
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-set-aside")).toHaveCount(0);
    await expect(surface(page)).toContainText("Create your account");
    // (ii) With no surface drawn: a failed showing, Check again (usable, nothing drawn), then a showing set aside.
    await cr.failTx(page, true);
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-unreadable")).toBeVisible({ timeout: 10_000 });
    await cr.failTx(page, false);
    await page.getByTestId("sim-retry").click();
    await expect(page.getByTestId("sim-show")).toHaveText("Show it");
    await expect(surface(page)).toHaveCount(0);
    await cr.mode(page, "hold");
    await page.getByTestId("sim-show").click();
    await cr.waitQueued(page);
    await cr.mode(page, "pass");
    await restoreIn(other);
    await expect(page.getByTestId("sim-set-aside")).toBeVisible({ timeout: 20_000 });
    const n1 = await painted(page);
    await cr.drain(page);
    await page.waitForTimeout(1000);
    const n2 = await painted(page);
    keep("withoutSurface", { setAside: n1, afterDrain: n2 });
    expect(n1.surface).toBeNull();
    expect(n2.surface).toBeNull();
    expect(n2.setAside).toContain("set aside");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Create your account");
    await other.close();
  });

  test("CK-EARLIER: a press on the surface drawn with earlier data is said to be, apart from the form's current data", async ({ page }) => {
    test.setTimeout(240_000);
    await start(page);
    const id = await newProject(page, "CK earlier", "astryx");
    await seed(page, id, { screens: [SIGNUP()] });
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    await addTextField(page, "Headline", "Welcome back", "headline");
    await page.getByTestId("draft-run-checks").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const a = await compositionId(page, id);
    await openAgents(page);
    await tryIt(page, a);
    await expect(surface(page)).toContainText("Create account");
    await page.getByTestId("data-sim-headline").fill("Changed in the form");
    await expect(page.getByTestId("sim-stale")).toBeVisible();
    const before = await painted(page);
    await surface(page).getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("sim-action-note")).toBeVisible();
    const after = await painted(page);
    keep("earlier", { stale: before, press: after, formValue: await page.getByTestId("data-sim-headline").inputValue() });
    expect(after.note).toContain("This was pressed on the surface drawn with the earlier data, not the data in the form now.");
    expect(after.said).toContain("earlier data");
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-stale")).toHaveCount(0);
    await surface(page).getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("sim-action-note")).toBeVisible();
    const current = await painted(page);
    keep("current", current);
    expect(current.note).not.toContain("earlier data");
  });

  test("CK-S7: arrival, keyboard only, delayed theft, return and fallback", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a } = await twoApproved(page, "CK S7");
    const rounds: unknown[] = [];
    for (let r = 0; r < 4; r++) {
      if (r > 0) {
        await page.getByTestId("agents-back").click();
        await expect(page.getByTestId("agents-view")).toHaveCount(0);
      }
      // Arrive by the keyboard from the Compositions panel's control.
      if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
      await page.getByTestId("view-compositions").click();
      await page.getByTestId("project-agents-open-panel").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("agents-view")).toBeVisible();
      const arrival = await active(page);
      // At once, one Tab: focus moves on and nothing takes it back.
      await page.keyboard.press("Tab");
      const moved = await active(page);
      await page.waitForTimeout(1200);
      const later = await active(page);
      // Tab to Try, Enter, Tab to Back, Enter.
      let tabs = 0;
      while ((await active(page)) !== `agents-try-${a}-1` && tabs < 40) { await page.keyboard.press("Tab"); tabs++; }
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("agent-simulation")).toBeVisible();
      const inSim = await active(page);
      await page.keyboard.press("Tab");
      const second = await active(page);
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("agents-view")).toBeVisible();
      await expect(page.getByTestId(`agents-try-${a}-1`)).toBeVisible();
      const back = await active(page);
      await page.waitForTimeout(1500);
      const backLater = await active(page);
      rounds.push({ r, arrival, moved, later, tabs, inSim, second, back, backLater });
    }
    keep("rounds", rounds);
    for (const x of rounds as Json[]) {
      expect(x.arrival).toBe("cl-agents-title");
      expect(x.later).toBe(x.moved);
      expect(x.inSim).not.toBe("BODY");
      expect(x.second).toBe("simulation-back");
      expect(x.back).toBe(`agents-try-${a}-1`);
      expect(x.backLater).toBe(`agents-try-${a}-1`);
    }
    // Fallback: the version withdrawn while simulating; Back finds no Try button and focuses the heading.
    const other = await otherTab(context, a);
    // Harness correction: the second tab may open on the composition last shown; A is chosen through All compositions.
    if (await other.getByTestId("gallery-open").isVisible()) {
      await other.getByTestId("gallery-open").click();
      await other.getByTestId(`gallery-open-${a}`).click();
    }
    await page.getByTestId(`agents-try-${a}-1`).click();
    await expect(page.getByTestId("agent-simulation")).toBeVisible();
    await withdrawIn(other);
    await expect(page.getByTestId("sim-unavailable")).toContainText("withdrawn", { timeout: 20_000 });
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await page.waitForTimeout(800);
    const fallback = await active(page);
    keep("fallback", { focus: fallback, tryCount: await page.getByTestId(`agents-try-${a}-1`).count() });
    expect(fallback).toBe("cl-agents-title");
    await other.close();
  });

  test("CK-PANEL: the shared Agents panel's refresh, with two revisions inside one discovery (the implementer's observation)", async ({ page, context }) => {
    test.setTimeout(300_000);
    const { a, b } = await twoApproved(page, "CK panel");
    const other = await otherTab(context, b);
    await openAgents(page);
    await expect(page.getByTestId(`agents-try-${a}-1`)).toBeVisible();
    await page.waitForTimeout(1000);
    // Calibrate: the reads this page makes while a change to B reaches it.
    const c0 = await cr.mark(page);
    await withdrawIn(other);
    await expect(page.getByTestId(`agents-try-${b}-1`)).toHaveCount(0, { timeout: 20_000 });
    await page.waitForTimeout(1500);
    const reads = (await cr.state(page)).reads - c0.reads;
    keep("calibration", { reads, events: (await cr.since(page, c0)).events });
    await restoreIn(other);
    await page.waitForTimeout(1500);
    // Revision 1 (B withdrawn again; A still usable): the panel's discovery is held after every read it makes.
    // Hold after the second read of the revision: the first is the library's syncAuthority, the second the panel's own
    // discovery (followed by its eligibility and description digests), as the calibration's event order shows.
    const holdAfter = Number(process.env.PANEL_READS ?? 2);
    keep("holdAfterReads", holdAfter);
    await cr.mode(page, "armed", holdAfter, 0);
    await withdrawIn(other);
    await cr.waitQueued(page);
    await page.waitForTimeout(500);
    keep("heldQueue", await cr.queue(page));
    await cr.mode(page, "pass");
    // Revision 2: A withdrawn. The panel's newer discovery says so.
    await other.getByTestId("gallery-open").click();
    await other.getByTestId(`gallery-open-${a}`).click();
    await withdrawIn(other);
    await expect(page.getByTestId(`agents-try-${a}-1`)).toHaveCount(0, { timeout: 20_000 });
    const newer = await page.getByTestId("agents-view").innerText();
    const r0 = (await cr.state(page)).reads;
    await cr.release(page, "all");
    await cr.mode(page, "pass");
    await page.waitForTimeout(2000);
    const readsDuringDrain = (await cr.state(page)).reads - r0;
    const tryVisible = await page.getByTestId(`agents-try-${a}-1`).isVisible().catch(() => false);
    const after = await page.getByTestId("agents-view").innerText();
    keep("panel", { readsDuringDrain, tryVisibleAfterOlderAnswer: tryVisible, newer: newer.slice(0, 1500), after: after.slice(0, 1500) });
    if (tryVisible) {
      // What Try it does from that stale card: the simulation evaluates A itself.
      await page.getByTestId(`agents-try-${a}-1`).click();
      await expect(page.getByTestId("agent-simulation")).toBeVisible();
      await expect(page.getByTestId("sim-unavailable").or(page.getByTestId("sim-surface"))).toBeVisible({ timeout: 15_000 });
      keep("tryFromStaleCard", await painted(page));
    }
    await other.close();
  });
});
