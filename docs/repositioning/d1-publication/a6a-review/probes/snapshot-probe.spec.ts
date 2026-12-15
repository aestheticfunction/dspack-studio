/**
 * A6a independent review: is the candidate's byte-identity assertion (e2e/a6a.ts: snapshot, expectOnlyANewProject,
 * expectUnchanged) real? Two questions, on the candidate's own built artifacts:
 *
 * 1. Coverage: does its snapshot hold actual existing records, and the same ones the reviewer's own snapshot finds?
 * 2. Sensitivity: after a real import, does the assertion pass (the control), and does it FAIL when one unrelated
 *    record is changed, added or removed behind its back? Each tamper is made from the test with page.evaluate (the
 *    product is untouched), checked, and undone before the next.
 */
import { expect, test, type Page } from "@playwright/test";
import { buildAndAccept, newProject as newDefaultProject } from "./support/composer-browser";
import { newProject, start } from "./v5";
import { createDraft, openSample } from "./workspace";
import { expectOnlyANewProject, expectUnchanged, snapshot } from "./a6a";
import { BUILD, ITEM, importByChooser, projectFile, record, section, shape, snap, toProjects, upload } from "./zz-a6a-review-lib";

const D = Number(process.env.A6A_DEFAULT_PORT ?? 4313);
const NAVIGATION = ["composer.experimental.workspace.view", "composer.experimental.workspace.context"];
const settled = (page: Page) => expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });

const verdict = (f: () => unknown) => {
  try { f(); return { threw: false, message: null as string | null }; }
  catch (e) { return { threw: true, message: String((e as Error).message).replace(/\x1b\[[0-9;]*m/g, "").split("\n").filter((l) => l.trim()).slice(0, 14).join(" | ").slice(0, 700) }; }
};

/** Change one localStorage record, run the check, put it back. `to: null` removes it; a key not there before is added. */
async function tamperLocal(page: Page, key: string, to: (was: string | null) => string | null, check: () => Promise<{ threw: boolean; message: string | null }>) {
  const was = await page.evaluate((k) => localStorage.getItem(k), key);
  const next = to(was);
  await page.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v)), [key, next] as const);
  const r = await check();
  await page.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v)), [key, was] as const);
  return r;
}

/** Add one field to the first record of an IndexedDB store, run the check, put the record back. */
async function tamperIdb(page: Page, dbName: string, store: string, check: () => Promise<{ threw: boolean; message: string | null }>) {
  const put = (value: unknown, key: unknown, how: "tamper" | "restore") =>
    page.evaluate(async ([n, s, v, k, h]) => {
      const db = await new Promise<IDBDatabase>((ok, ko) => { const q = indexedDB.open(n as string); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); });
      try {
        const tx = db.transaction(s as string, "readwrite"); const os = tx.objectStore(s as string);
        const first = await new Promise<{ key: IDBValidKey; value: any } | null>((ok) => { const c = os.openCursor(); c.onsuccess = () => ok(c.result ? { key: c.result.key, value: c.result.value } : null); });
        if (h === "tamper") {
          if (!first) return null;
          const changed = typeof first.value === "object" && first.value ? { ...first.value, rvTamper: 1 } : `${first.value} `;
          os.keyPath === null ? os.put(changed, first.key) : os.put(changed);
          await new Promise((ok) => (tx.oncomplete = ok));
          return { key: first.key, value: first.value, inline: os.keyPath !== null };
        }
        os.keyPath === null ? os.put(v, k as IDBValidKey) : os.put(v);
        await new Promise((ok) => (tx.oncomplete = ok));
        return null;
      } finally { db.close(); }
    }, [dbName, store, value, key, how] as const);
  const original = await put(null, null, "tamper");
  if (!original) return { threw: false, message: "store empty: nothing to tamper" };
  const r = await check();
  await put(original.value, original.key, "restore");
  return r;
}

test("S-D: the default build: coverage and sensitivity of the candidate's byte-identity assertion", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`http://localhost:${D}/`);
  await newDefaultProject(page, "shadcn", "Other work");
  await buildAndAccept(page, "destructive-action", "let people delete their account");
  await toProjects(page);
  await importByChooser(page, upload("Earlier import", projectFile("Earlier import")));
  await expect(page.getByTestId("project-context")).toContainText("Earlier import");
  await toProjects(page);

  const theirsBefore = await snapshot(page);
  const mineBefore = await snap(page);
  const out: Record<string, unknown> = { build: BUILD };
  out.coverage = {
    theirLocalKeys: Object.keys(theirsBefore.local).length, myLocalKeys: Object.keys(mineBefore.local).length,
    sameLocalKeysAndValues: JSON.stringify(Object.entries(theirsBefore.local).sort()) === JSON.stringify(Object.entries(mineBefore.local).sort()),
    theirIdbStores: Object.keys(theirsBefore.idb), myIdbStores: Object.keys(mineBefore.idb), shape: shape(mineBefore),
  };

  await importByChooser(page, upload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) })));
  await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
  await page.waitForTimeout(300);
  const check = async () => { const after = await snapshot(page); return verdict(() => expectOnlyANewProject(theirsBefore, after)); };
  out.control = await check();

  const list = JSON.parse(theirsBefore.local["composer.projects.v1"]!) as Array<{ id: string; name: string; source: { kind: string } }>;
  const other = list.find((p) => p.name === "Other work")!;
  const earlier = list.find((p) => p.name === "Earlier import")!;
  const tampers: Record<string, unknown> = {};
  tampers["another project's kept screens (examples), one space appended"] = await tamperLocal(page, `composer.project.examples.${other.id}`, (w) => `${w} `, check);
  tampers["an earlier import's vocabulary, one space appended"] = await tamperLocal(page, `composer.project.vocab.${earlier.id}`, (w) => `${w} `, check);
  tampers["an earlier import's journeys, removed"] = await tamperLocal(page, `composer.project.flows.${earlier.id}`, () => null, check);
  tampers["an earlier project renamed in the project list"] = await tamperLocal(page, "composer.projects.v1", (w) => w!.replace('"Other work"', '"Other work!"'), check);
  tampers["an earlier project removed from the project list"] = await tamperLocal(page, "composer.projects.v1", (w) => JSON.stringify((JSON.parse(w!) as Array<{ id: string }>).filter((p) => p.id !== other.id)), check);
  tampers["an unrelated record added (a stray composition store)"] = await tamperLocal(page, "composer.rv.stray", () => "{}", check);
  tampers["the appearance preference changed"] = await tamperLocal(page, "composer.appearance.v1", (w) => `${w ?? ""} `, check);
  out.tampers = tampers;
  out.controlAgain = await check();

  // expectUnchanged, after a refused import.
  await toProjects(page);
  const b2 = await snapshot(page);
  await importByChooser(page, upload("Bad", '{ "compositions": [1], not json'));
  await expect(page.getByTestId("import-error")).toBeVisible();
  const check2 = async () => { const after = await snapshot(page); return verdict(() => expectUnchanged(b2, after)); };
  out.unchangedControl = await check2();
  out.unchangedTamper = await tamperLocal(page, `composer.project.vocab.${earlier.id}`, (w) => `${w} `, check2);
  record(`snapshot-default-${BUILD}`, out);
});

test("S-E: the experimental build: coverage and sensitivity, the Sample and IndexedDB included", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await openSample(page);
  await settled(page);
  await createDraft(page);
  const fieldNotes = await newProject(page, "Field notes", "astryx");
  // A composition of the project's own.
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill("Site visit");
  await page.getByTestId("new-composition-purpose").selectOption("data-collection");
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
  await toProjects(page);

  const theirsBefore = await snapshot(page);
  const mineBefore = await snap(page);
  const out: Record<string, unknown> = { build: BUILD };
  out.coverage = {
    theirLocalKeys: Object.keys(theirsBefore.local).length, myLocalKeys: Object.keys(mineBefore.local).length,
    sameLocalKeysAndValues: JSON.stringify(Object.entries(theirsBefore.local).sort()) === JSON.stringify(Object.entries(mineBefore.local).sort()),
    theirIdbStores: Object.keys(theirsBefore.idb).map((k) => k.replace(fieldNotes, "<project>")), myIdbStores: Object.keys(mineBefore.idb).map((k) => k.replace(fieldNotes, "<project>")),
    theirIdbBytes: Object.fromEntries(Object.entries(theirsBefore.idb).map(([k, v]) => [k.replace(fieldNotes, "<project>"), v.length])),
    theirIdbHoldsRecords: Object.values(theirsBefore.idb).every((v) => v !== "[]"),
    opaqueValues: mineBefore.idbOpaque && Object.values(mineBefore.idbOpaque).reduce((a, b) => a + b, 0),
    sampleRecords: Object.keys(theirsBefore.local).filter((k) => /^composer\.experimental\.workspace\.(drafts|library|approvals)$/.test(k)).map((k) => `${k}: ${theirsBefore.local[k]!.length} bytes`),
    projectRecords: Object.keys(theirsBefore.local).filter((k) => k.includes(fieldNotes)).map((k) => `${k.replace(fieldNotes, "<project>")}: ${theirsBefore.local[k]!.length} bytes`),
    shape: shape(mineBefore),
  };

  await importByChooser(page, upload("Checkout copy", projectFile("Checkout copy", { compositions: section([ITEM]) })));
  await expect(page.getByTestId("project-context")).toContainText("Checkout copy");
  await page.waitForTimeout(400);
  const check = async () => { const after = await snapshot(page); return verdict(() => expectOnlyANewProject(theirsBefore, after, NAVIGATION)); };
  out.control = await check();

  const tampers: Record<string, unknown> = {};
  tampers["the Sample's drafts, one space appended"] = await tamperLocal(page, "composer.experimental.workspace.drafts", (w) => `${w} `, check);
  tampers["the Sample's library record, one space appended"] = await tamperLocal(page, "composer.experimental.workspace.library", (w) => `${w} `, check);
  tampers["the Sample's approvals, one space appended"] = await tamperLocal(page, "composer.experimental.workspace.approvals", (w) => `${w} `, check);
  tampers["another project's drafts (its composition), one space appended"] = await tamperLocal(page, `composer.experimental.workspace.project.${fieldNotes}.drafts`, (w) => `${w} `, check);
  tampers["another project's composition library, removed"] = await tamperLocal(page, `composer.experimental.workspace.project.${fieldNotes}.library`, () => null, check);
  tampers["the Sample's authority record in IndexedDB, one field added"] = await tamperIdb(page, "composer.experimental.workspace", "authority", check);
  tampers["another project's authority record in IndexedDB, one field added"] = await tamperIdb(page, `composer.experimental.workspace.project.${fieldNotes}`, "authority", check);
  // By design the two navigation records may change (opening any project rewrites them): recorded, not a defect.
  tampers["(allowed by design) the workspace's own 'where am I' record"] = await tamperLocal(page, "composer.experimental.workspace.view", (w) => `${w} `, check);
  out.tampers = tampers;
  out.controlAgain = await check();
  record(`snapshot-experimental-${BUILD}`, out);
});
