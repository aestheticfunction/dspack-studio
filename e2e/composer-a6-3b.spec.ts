/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md): Save a copy, Restore a copy and What arrived, in the
 * page. Experimental build only, at A2UI 0.9.1 and 1.0, on Astryx and shadcn/ui. Agent-free and local; every value is
 * synthetic.
 *
 * The source project is made through New project and given the records the real writers store (A6.3a's fixture: an
 * ordinary composition finalized at v1 with a draft v2, a block-made draft whose block items are unresolved, a block-made
 * version finalized), a kept screen and a twelve-step journey. It is saved through the real dialog and restored through
 * the real file chooser into a second, empty browser profile.
 *
 * - R1, R2, R24  The dialog's counts are the file's; everything arrives; the journey keeps its twelve steps.
 * - R3, R4       Restored finalized versions read "Finalized · not approved on this device"; a new draft is numbered higher.
 * - R5, N20      The restore opens no database and writes no approval or authorization key.
 * - R12          The block-made draft arrives with its gate applying.
 * - R17, N23, N24 What arrived opens once, from the record; the chip item and the Compositions line reach it after a
 *                reload; the line's dismissal holds across a reload and leaves the chip item.
 * - R21, R26     No A6a warning in this build; the rewritten sentences.
 * - R15, N26     A refused composition is named in the report and the rest arrives; a copy with no section restores
 *                unbound; a bound, empty section restores composable.
 * - R10, N1      A copy of a project with a real approval carries none, nor any planted sentinel.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, openPublish, openVersionMenu } from "./workspace";
import {
  FIXTURE,
  KEPT,
  NAMES,
  PROJECTS_KEY,
  WORKSPACE,
  asUpload,
  closeArrived,
  contractOf,
  databases,
  download,
  freshPage,
  idOf,
  journeyFor,
  local,
  openSave,
  restoreThroughChooser,
  seedProject,
  toProjects,
  workspaceKey,
  type Ref,
} from "./a6-3b";

type Json = Record<string, any>;
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const FINAL_NOT_APPROVED = "Finalized · not approved on this device";
const NOT_KEPT = "This file has compositions; this build does not keep them.";
const APPROVAL = "Nothing is approved on this device yet. A copy never carries approval: run the checks here and approve each version you want agents to use.";

/** Open Compositions, then composition `c` from the gallery. */
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}

/** The file's own counts, as the dialog must say them. */
function countsOf(file: Json) {
  const items = (file.compositions?.items ?? []) as Array<{ versions: unknown[]; finalized: number[] }>;
  const finalized = items.reduce((n, i) => n + i.finalized.length, 0);
  return { compositions: items.length, finalized, drafts: items.reduce((n, i) => n + i.versions.length, 0) - finalized, journeys: (file.flows ?? []).length, screens: (file.contract.examples as unknown[]).length };
}

/** A project on `ref` with the fixture's records, a kept screen and a journey; saved through the card's Save a copy. */
async function savedCopy(page: Page, ref: Ref, name: string) {
  await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  await seedProject(page, ref, id);
  await toProjects(page);
  const dialog = await openSave(page, { card: id });
  return { id, dialog };
}

for (const ref of ["astryx", "shadcn"] as const) {
  const { ordinary, promoted, promotedFinal } = FIXTURE[ref].ids;
  const label = ref === "astryx" ? "Astryx" : "shadcn/ui";

  test.describe(`A6.3b (${ref}): save a copy, restore it in another browser`, () => {
    test(`R1, R2, R24, R3, R4, R5, N20, R12, R21 (${ref}): the dialog's counts are the file's; everything arrives in a fresh profile, unapproved, with no database opened`, async ({ page, browser }, info) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      const name = `A6.3b ${ref} round trip`;
      const { dialog } = await savedCopy(page, ref, name);
      const examples = (contractOf(ref).examples as unknown[]).length;
      await expect(dialog.getByTestId("save-screens")).toHaveText("1 screen kept in Build");
      await expect(dialog.getByTestId("save-examples")).toHaveText(`${examples} example screens from the design system, which a restored copy lists among its screens`);
      await expect(dialog.getByTestId("save-in")).toContainText("1 journey");
      await expect(dialog.getByTestId("save-compositions")).toHaveText("3 compositions: 2 finalized versions and 2 drafts");
      await expect(dialog.getByTestId("save-older")).toBeVisible();
      await expect(dialog.getByTestId("save-before")).toHaveCount(0);
      await expect(dialog.getByTestId("save-details")).not.toHaveAttribute("open", "");
      const { text, name: filename } = await download(page);
      expect(filename).toBe("a6-3b-" + ref + "-round-trip.composerproject.json");
      const file = JSON.parse(text) as Json;
      // R24: the numbers said are the file's own.
      expect(countsOf(file)).toEqual({ compositions: 3, finalized: 2, drafts: 2, journeys: 1, screens: examples + 1 });
      expect(file.compositions.reference).toBe(ref);
      expect(file.flows[0].steps).toHaveLength(12);
      await expect(page.getByTestId("restore-status")).toHaveText(`Saved a copy of “${name}”.`);

      // Another browser: an empty profile on the same build.
      const fresh = await freshPage(browser, info);
      const other = fresh.page;
      await start(other, { blocks: true });
      await toProjects(other);
      const dbsBefore = await databases(other);
      await restoreThroughChooser(other, asUpload(name, text));
      const arrived = other.getByTestId("what-arrived");
      await expect(arrived).toBeVisible({ timeout: 30_000 });
      const id = (await idOf(other, name))!;
      expect(id).toMatch(/^[0-9a-f-]{36}$/);

      // N20, R5: no database was opened, and no approval or authorization was written, by the restore.
      expect(await databases(other)).toEqual(dbsBefore);
      const keys = Object.keys(await local(other)).filter((k) => k.includes(id));
      expect(keys.filter((k) => /approv|authoriz/i.test(k))).toEqual([]);
      expect(keys.sort()).toEqual(
        [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...["promotions", "versions", "drafts", "conversions", "restore"].map((k) => workspaceKey(id, k))].sort(),
      );

      // What arrived, from the record: what arrived, and what an agent needs before it can use any of it.
      await expect(arrived.getByRole("heading", { level: 2 })).toHaveText(`What arrived in “${name}”`);
      await expect(arrived.getByTestId("wa-arrived")).toContainText(`${examples + 1} screens`);
      await expect(arrived.getByTestId("wa-arrived")).toContainText("1 journey");
      await expect(arrived.getByTestId("wa-arrived")).toContainText("3 compositions: 2 finalized versions and 2 drafts");
      await expect(arrived.getByTestId("wa-before-agents")).toContainText(APPROVAL);
      for (const c of [promoted, promotedFinal]) await expect(arrived.getByTestId("wa-before-agents")).toContainText(`“${NAMES[ref][c]}” came from a block and has block items to resolve before it can be approved.`);
      await expect(arrived.getByTestId("wa-did-not-arrive")).toHaveCount(0);
      await expect(arrived.getByTestId("wa-kept")).toHaveCount(0);
      await expect(arrived.getByTestId("wa-details")).not.toHaveAttribute("open", "");
      // R21: the experimental build raises no A6a warning; the report speaks instead.
      await expect(other.getByTestId("notice-import-warning")).toHaveCount(0);
      await expect(other.getByText(NOT_KEPT)).toHaveCount(0);
      await closeArrived(other);

      // R1: the kept screen and the twelve-step journey are the project's.
      const vocab = JSON.parse((await local(other))[`composer.project.vocab.${id}`]!) as Json;
      expect((vocab.contract.examples as Array<{ id: string }>).some((e) => e.id === KEPT.id)).toBe(true);
      expect(JSON.parse((await local(other))[`composer.project.flows.${id}`]!)).toEqual([journeyFor(ref)]);

      // R3: a restored finalized version is not approved here.
      await openComposition(other, ordinary);
      await chooseVersion(other, 1);
      const status = other.getByTestId("version-status");
      await expect(status).toHaveAttribute("data-standing", "not-here", { timeout: 30_000 });
      await expect(status).toContainText(FINAL_NOT_APPROVED);
      await openPublish(other);
      await expect(other.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
      await expect(other.getByTestId("agent-eligibility")).toContainText(`A person has not approved it for A2UI ${version()}.`);
      await other.keyboard.press("Escape");

      // R4: the finalized version is not edited; a new draft of the finalized block-made version is numbered higher.
      await openComposition(other, promotedFinal);
      await chooseVersion(other, 1);
      await expect(other.getByTestId("version-status")).toContainText(FINAL_NOT_APPROVED);
      await openVersionMenu(other);
      await other.getByTestId("version-create-draft").click();
      await expect(other.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      await expect(other.getByTestId("version-select")).toHaveAttribute("data-version", "2");

      // R12: the block-made draft arrives with its gate: approval is not offered while its block items are unresolved.
      await openComposition(other, promoted);
      await expect(other.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      const primary = other.locator('.cl-vbar [data-primary="true"]');
      await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
      await expect(primary).not.toHaveAttribute("data-testid", "draft-approve");
      await fresh.context.close();
    });

    test(`R17, N23, N24 (${ref}): What arrived opens once; after a reload the chip item and the Compositions line reach it; Dismiss holds and leaves the chip item`, async ({ page, browser }, info) => {
      test.setTimeout(180_000);
      const name = `A6.3b ${ref} report`;
      await savedCopy(page, ref, name);
      const { text } = await download(page);
      const fresh = await freshPage(browser, info);
      const other = fresh.page;
      await start(other, { blocks: true });
      await toProjects(other);
      await restoreThroughChooser(other, asUpload(name, text));
      await closeArrived(other);
      const id = (await idOf(other, name))!;

      // The Compositions line: a status on its first appearance; its count is this device's authority's.
      await other.getByTestId("nav-compositions").click();
      const line = other.getByTestId("restore-line");
      await expect(line).toBeVisible({ timeout: 30_000 });
      await expect(line).toHaveAttribute("role", "status");
      await expect(line).toContainText(/^Restored from a copy on .+\. 3 compositions arrived; none is approved on this device yet\./);
      await expect(other.getByTestId("project-scope-note")).toContainText("Save a copy… in the project menu includes compositions, without their approvals.");

      // After a reload: not opened again; the chip reaches it; the line is no longer announced.
      await other.reload();
      await expect(other.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await expect(other.getByTestId("what-arrived")).toHaveCount(0);
      await other.getByTestId("project-context").click();
      const item = other.getByTestId("project-what-arrived");
      await expect(item).toBeVisible();
      await expect(item).toHaveAccessibleName("What arrived…");
      await expect(item).toHaveAccessibleDescription(/^From the copy restored on .+$/);
      await expect(other.getByTestId("project-export")).toHaveAccessibleName("Save a copy…");
      await expect(other.getByTestId("project-export")).toHaveAccessibleDescription("A file with this project’s screens, journeys and compositions. Approvals stay on this device");
      await item.click();
      await expect(other.getByTestId("what-arrived")).toBeVisible();
      await closeArrived(other);
      await expect(other.getByTestId("project-context")).toBeFocused();
      await other.getByTestId("nav-compositions").click();
      await expect(line).toBeVisible({ timeout: 30_000 });
      await expect(line).not.toHaveAttribute("role", "status");
      await line.getByTestId("restore-line-report").click();
      await expect(other.getByTestId("what-arrived")).toBeVisible();
      await closeArrived(other);
      await expect(line.getByTestId("restore-line-report")).toBeFocused();

      // N24: Dismiss writes the device preference only, holds across a reload, and leaves the chip item.
      const before = await local(other);
      await line.getByTestId("restore-line-dismiss").click();
      await expect(line).toHaveCount(0);
      const after = await local(other);
      const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => before[k] !== after[k]);
      expect(changed.filter((k) => !k.endsWith(".view") && !k.endsWith(".library"))).toEqual([workspaceKey(id, "restore-notice")]);
      await other.reload();
      await expect(other.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await other.getByTestId("nav-compositions").click();
      await expect(other.getByTestId("composition-gallery")).toBeVisible({ timeout: 30_000 });
      await expect(other.getByTestId("restore-line")).toHaveCount(0);
      await other.getByTestId("project-context").click();
      await expect(other.getByTestId("project-what-arrived")).toBeVisible();
      await other.keyboard.press("Escape");

      // Removed with the project: nothing of it stays behind.
      await toProjects(other);
      await expect(other.getByTestId(`project-${id}`)).toContainText("Restored copy");
      await other.getByTestId(`project-menu-${id}`).click();
      await other.getByTestId(`project-delete-${id}`).click();
      await other.getByTestId(`project-delete-confirm-${id}`).click();
      await expect(other.getByTestId(`project-${id}`)).toHaveCount(0);
      await expect.poll(async () => Object.keys(await local(other)).filter((k) => k.includes(id))).toEqual([]);
      await fresh.context.close();
    });

    test(`R15, N23 (${ref}): a composition the file cannot be trusted for does not arrive and is named; the rest arrives`, async ({ page }) => {
      test.setTimeout(180_000);
      const name = `A6.3b ${ref} partial`;
      await savedCopy(page, ref, name);
      const { text } = await download(page);
      const file = JSON.parse(text) as Json;
      const item = (file.compositions.items as Json[]).find((i) => i.composition === ordinary)!;
      item.versions[0].definition.summary = "Not what the digest beside it was taken of.";
      await toProjects(page);
      const before = (JSON.parse((await local(page))[PROJECTS_KEY]!) as unknown[]).length;
      await restoreThroughChooser(page, asUpload(name, file));
      const arrived = page.getByTestId("what-arrived");
      await expect(arrived).toBeVisible({ timeout: 30_000 });
      await expect(arrived).toContainText("This project was made from a copy. Part of the copy did not arrive; the copy was not changed, and no other project was.");
      const refused = arrived.getByTestId("wa-did-not-arrive");
      await expect(refused).toContainText(`“${ordinary}” did not arrive: the content of v1 does not match the digest written beside it. The file you chose still has it.`);
      await expect(refused).not.toContainText(/changed|edited|tamper/i);
      await expect(arrived.getByTestId("wa-arrived")).toContainText("2 compositions: 1 finalized version and 1 draft");
      await expect(arrived.getByTestId("wa-details")).toHaveAttribute("open", "");
      await expect(arrived.getByTestId("wa-details")).toContainText("content-hash-mismatch");
      // A refused composition is not a storage failure: a project was added.
      expect((JSON.parse((await local(page))[PROJECTS_KEY]!) as unknown[]).length).toBe(before + 1);
    });

    test(`N26 (${ref}): a copy with no compositions restores unbound; a bound, empty section restores composable`, async ({ page }) => {
      test.setTimeout(180_000);
      await start(page);
      const id = await newProject(page, `A6.3b ${ref} empty`, ref);
      await seedProject(page, ref, id, {});
      await toProjects(page);
      await openSave(page, { card: id });
      const { text } = await download(page);
      const file = JSON.parse(text) as Json;
      expect(file.compositions).toMatchObject({ reference: ref, items: [] });

      // A bound, empty section: composable, its compositions empty.
      await restoreThroughChooser(page, asUpload("Bound empty", file));
      await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId("wa-before-agents")).toHaveCount(0);
      await closeArrived(page);
      const bound = (await idOf(page, `A6.3b ${ref} empty`))!;
      const listed = (JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; source: Json }>).filter((p) => p.source.kind === "imported");
      expect(listed.map((p) => p.source)).toEqual([{ kind: "imported", compositions: { reference: ref } }]);
      await page.getByTestId("nav-compositions").click();
      await expect(page.getByTestId("composition-gallery").or(page.getByTestId("composition-library")).first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId("compositions-unavailable")).toHaveCount(0);
      void bound;

      // No section at all: an ordinary imported project, unbound; the report says what arrived and nothing about agents.
      delete file.compositions;
      file.name = "No section";
      await toProjects(page);
      await restoreThroughChooser(page, asUpload("No section", file));
      const arrived = page.getByTestId("what-arrived");
      await expect(arrived).toBeVisible({ timeout: 30_000 });
      await expect(arrived.getByTestId("wa-arrived")).not.toContainText("composition");
      await expect(arrived.getByTestId("wa-before-agents")).toHaveCount(0);
      await closeArrived(page);
      const unbound = (await idOf(page, "No section"))!;
      expect((JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string; source: Json }>).find((p) => p.id === unbound)!.source).toEqual({ kind: "imported" });
      await page.getByTestId("nav-compositions").click();
      await expect(page.getByTestId("compositions-unavailable")).toHaveAttribute("data-reason", "source");
      await toProjects(page);
      await expect(page.getByTestId(`project-${unbound}`)).toContainText("Restored copy");
    });
  });
}

test.describe("A6.3b: a copy carries no approval and nothing it must not", () => {
  test("R10, N1: a project with a real approval and planted sentinels; the copy saved through the real dialog carries neither, and restored here it imports no approval", async ({ page }) => {
    test.setTimeout(240_000);
    const ref: Ref = "shadcn";
    const { ordinary } = FIXTURE[ref].ids;
    await start(page, { blocks: true });
    // The Sample's own records, before anything else.
    const sample = `${WORKSPACE}library`;
    const other = await newProject(page, "Another project", ref);
    await seedProject(page, ref, other);
    const id = await newProject(page, "Approved here", ref);
    await seedProject(page, ref, id);

    // A real approval of the finalized version, through the Approval section.
    await openComposition(page, ordinary);
    await chooseVersion(page, 1);
    await openPublish(page);
    await page.getByTestId("approve-protocol").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });

    // Sentinels where a copy must never reach: preferences, the notice dismissal, a journal, sessions and commitments,
    // another project's records, the Sample's.
    const SENTINEL = "N1-SENTINEL";
    await toProjects(page);
    await page.evaluate(
      ([prefix, pid, oid, s, sampleKey]) => {
        for (const kind of ["approvals", "authorization", "withdrawals", "evidence", "sessions", "commitments", "library", "restore-notice", "restoring"]) localStorage.setItem(`${prefix}project.${pid}.${kind}.x`, `${s}-${kind}`);
        localStorage.setItem(`${prefix}project.${oid}.drafts.x`, `${s}-other-project`);
        localStorage.setItem(`composer.project.vocab.${oid}.x`, `${s}-other-vocab`);
        localStorage.setItem(`${sampleKey}.x`, `${s}-sample`);
      },
      [WORKSPACE, id, other, SENTINEL, sample] as const,
    );
    // The authority's own record of the approval: its values must not travel either.
    const authority = await page.evaluate(async (pid) => {
      const name = `composer.experimental.workspace.project.${pid}`;
      const db = await new Promise<IDBDatabase>((ok, ko) => {
        const q = indexedDB.open(name);
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ko(q.error);
      });
      const out: string[] = [];
      for (const store of Array.from(db.objectStoreNames)) {
        const values = await new Promise<unknown[]>((ok, ko) => {
          const q = db.transaction(store).objectStore(store).getAll();
          q.onsuccess = () => ok(q.result);
          q.onerror = () => ko(q.error);
        });
        out.push(JSON.stringify(values));
      }
      db.close();
      return out.join("\n");
    }, id);
    const timestamps = [...new Set(authority.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g) ?? [])];
    expect(timestamps.length).toBeGreaterThan(0);

    await openSave(page, { card: id });
    const { text } = await download(page);
    expect(text).not.toContain(SENTINEL);
    for (const t of timestamps) expect(text, `the authority's ${t}`).not.toContain(t);
    expect(text).not.toMatch(/"(approvals?|authorization|withdrawn|withdrawals)"\s*:/);

    // Restored in this same browser: a new project, its finalized version not approved here.
    const listed = async () => (JSON.parse((await local(page))[PROJECTS_KEY]!) as Array<{ id: string }>).map((p) => p.id);
    const was = await listed();
    await restoreThroughChooser(page, asUpload("Approved here", text));
    await closeArrived(page);
    const added = (await listed()).filter((x) => !was.includes(x));
    expect(added).toHaveLength(1);
    expect(added[0]).not.toBe(id);
    await openComposition(page, ordinary);
    await chooseVersion(page, 1);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here", { timeout: 30_000 });
    await expect(page.getByTestId("version-status")).toContainText(FINAL_NOT_APPROVED);
  });

  test("N1, negative control: a sentinel planted where the copy does read is found in the file, so the check above can see a leak", async ({ page }) => {
    test.setTimeout(120_000);
    const ref: Ref = "shadcn";
    await start(page, { blocks: true });
    const id = await newProject(page, "Control", ref);
    const drafts = structuredClone(FIXTURE[ref].records.drafts);
    drafts.data.drafts[0].summary = "N1-SENTINEL-in-a-draft";
    await seedProject(page, ref, id, { ...FIXTURE[ref].records, drafts });
    await toProjects(page);
    await openSave(page, { card: id });
    const { text } = await download(page);
    expect(text).toContain("N1-SENTINEL-in-a-draft");
  });
});
