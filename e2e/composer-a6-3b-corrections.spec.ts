/**
 * A6.3b targeted corrections (docs/repositioning/d1-publication/functional/A6.3b.md section 22; A6-DECISIONS.md
 * section 16), in the page. Experimental build, at both A2UI versions (the configuration's two projects), for both
 * packaged design systems. Written before the corrections, against the reviewed head 6c9f2fe (failing first).
 *
 * - C2 (F-1)  A restored project that lost its promotions record: held in the project (RD-5); Save a copy is blocked,
 *             says why before anything downloads, offers no Save button, and offers only the screens-and-journeys file,
 *             said to have no compositions; that file, restored, holds nothing to approve. The steps are the review's
 *             (its probe zz-review-rd5-save.spec.ts), asserted.
 * - C3, C6    The controls: with its record, the restored project is saved as before and the restored copy's
 *             block-made draft stays held; the record malformed instead of missing stops the save, as before.
 * - C8 (F-2)  Every qualification and every note the saver can make is visible in "Before you save", before the Save
 *             button, and nothing downloads before the press; the file is as they say.
 * - C9 to C11 (F-3) A restore that throws: before anything is written, after "staged", and while staging. The status
 *             line stops being busy, an alert says what happened and what to do, and only the sweep's own rules decide
 *             what stays: everything after "staged" is kept and offered; only what never reached "staged" is removed.
 *
 * Faults are injected into this page's own browser objects (localStorage, SubtleCrypto, LockManager), never into
 * Composer's code; each is removed before the step that follows it. Agent-free and local; every value is synthetic.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { chooseVersion, confirmApproval } from "./workspace";
import { newProject, start } from "./v5";
import { FIXTURE, WORKSPACE, asUpload, closeArrived, download, listedIds, local, newIds, openSave, restoreThroughChooser, seedProject, seededCopy, storedKeys, toProjects, type Ref } from "./a6-3b";

const REFS: Ref[] = ["astryx", "shadcn"];
const NAME = "Pilot copy";
const UNKNOWN = /block information can’t be read/;
const STOP = "The record of which compositions came from blocks could not be read on this device.";
const NOTHING = "Nothing was downloaded. A copy that left this out would be missing work you made, so Composer does not make one.";
const FALLBACK = "This file will have no compositions at all, not only the one above. It is what Export gave before.";
const UNEXPECTED = "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected.";
const UNEXPECTED_NEXT = "Check your projects below. If the project isn’t there and no unfinished restore is shown, choose the file again.";
const NOT_FINISHED = "A restore of “Pilot copy” did not finish. Everything in the file was copied to this browser, but the project was not added to your list.";
const QUALIFICATIONS = {
  conversions: "Which screen each composition was made from could not be read on this device, so this copy does not say. The compositions themselves are included.",
  history: "The list of earlier design-system releases this project has passed through is incomplete in this copy.",
};

/* ------------------------------------------------------------------ helpers */

/** Every download this page starts, from now on. */
function downloads(page: Page) {
  const seen: string[] = [];
  page.on("download", (d) => seen.push(d.suggestedFilename()));
  return seen;
}
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}
/** The open version's primary action, once its checks have run. */
async function primaryOf(page: Page): Promise<string> {
  const primary = page.locator('.cl-vbar [data-primary="true"]');
  await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
  return (await primary.getAttribute("data-testid")) ?? "";
}
/** Restore a file through the page's own button; What arrived opens and is closed; the new project's id. */
async function restore(page: Page, body: unknown) {
  await toProjects(page);
  const was = await listedIds(page);
  await restoreThroughChooser(page, asUpload(NAME, body));
  await closeArrived(page);
  const added = (await listedIds(page)).filter((x) => !was.includes(x));
  expect(added).toHaveLength(1);
  return added[0]!;
}
async function openProject(page: Page, id: string) {
  await toProjects(page);
  await page.getByTestId(`project-open-${id}`).click();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}
const record = async (page: Page, id: string, kind: string) => {
  const text = (await local(page))[`${WORKSPACE}project.${id}.${kind}`];
  return text === undefined ? undefined : (JSON.parse(text) as { schema: string; version: number; data: any });
};
const put = (page: Page, key: string, value: string | null) => page.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k!) : localStorage.setItem(k!, v)), [key, value] as const);
/** Every key and its text, without the view state a page writes when it is shown. */
const stored = async (page: Page) => Object.fromEntries(Object.entries(await local(page)).filter(([k]) => !/\.(view|library|context)$/.test(k)));
/** The status line is not busy, and does not say it is reading. */
async function notBusy(page: Page) {
  const status = page.getByTestId("restore-status");
  await expect(status).toHaveAttribute("aria-busy", "false");
  await expect(status).not.toHaveText("Reading the copy…");
  await expect(status).not.toHaveText(/^Restoring /);
  await expect(page.getByTestId("import-project")).toBeEnabled();
}
async function saidUnexpected(page: Page) {
  const alert = page.getByTestId("import-error");
  await expect(alert).toHaveText(UNEXPECTED, { timeout: 30_000 });
  await expect(alert).toHaveAttribute("role", "alert");
  await expect(page.locator(".ph__next")).toHaveText(UNEXPECTED_NEXT);
  await notBusy(page);
  await expect(page.getByTestId("what-arrived")).toHaveCount(0);
}

/** Faults in this page's own browser objects. */
async function fault(page: Page, kind: "digest-rejects" | "digest-rejects-while-staging" | "registry-lock-rejects") {
  await page.evaluate((k) => {
    const w = window as unknown as Record<string, any>;
    w.__faults ??= { digest: SubtleCrypto.prototype.digest, request: LockManager.prototype.request };
    const orig = w.__faults;
    if (k === "digest-rejects") SubtleCrypto.prototype.digest = () => Promise.reject(new TypeError("injected: digest"));
    if (k === "digest-rejects-while-staging")
      // Only the restore's own digests of what it stored (workspace record envelopes); the planner's run as usual.
      SubtleCrypto.prototype.digest = function (this: SubtleCrypto, algorithm: AlgorithmIdentifier, data: BufferSource) {
        const text = new TextDecoder().decode(data as ArrayBuffer);
        if (text.startsWith('{"schema":"composer.experimental.workspace/')) return Promise.reject(new TypeError("injected: digest while staging"));
        return orig.digest.call(this, algorithm, data);
      } as SubtleCrypto["digest"];
    if (k === "registry-lock-rejects")
      LockManager.prototype.request = function (this: LockManager, name: string, ...rest: unknown[]) {
        if (name === "composer.projects.v1") return Promise.reject(new TypeError("injected: registry lock"));
        return (orig.request as (...a: unknown[]) => Promise<unknown>).call(this, name, ...rest);
      } as LockManager["request"];
  }, kind);
}
async function unfault(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, any>;
    if (!w.__faults) return;
    SubtleCrypto.prototype.digest = w.__faults.digest;
    LockManager.prototype.request = w.__faults.request;
  });
}

/* ------------------------------------------------------------------ F-1 */

test.describe("C2 (F-1): a restored project that lost its promotions record cannot be saved as if it had none", () => {
  for (const ref of REFS) {
    test(`${ref}: held in the project; Save a copy blocked before any download; only the screens-and-journeys file is offered, and it holds nothing to approve`, async ({ page }) => {
      test.setTimeout(300_000);
      const { promoted } = FIXTURE[ref].ids;
      const pilot = await seededCopy(page, NAME, ref);
      const id = await restore(page, pilot.text);

      // Control: with its record, the restored project's block-made draft is not offered approval (R12).
      await openProject(page, id);
      await openComposition(page, promoted);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      expect(await primaryOf(page)).not.toBe("draft-approve");

      // The promotions record is lost, outside the product. RD-5: held.
      const key = `${WORKSPACE}project.${id}.promotions`;
      expect((await local(page))[key]).toBeTruthy();
      await put(page, key, null);
      await page.reload();
      await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      await openComposition(page, promoted);
      expect(await primaryOf(page)).not.toBe("draft-approve");
      await expect.poll(() => page.getByText(UNKNOWN).count()).toBeGreaterThan(0);

      // Save a copy: blocked, said before anything downloads, no Save button.
      const seen = downloads(page);
      const dialog = await openSave(page, "chip");
      await expect(dialog.getByTestId("save-blocked")).toBeVisible();
      await expect(dialog.getByTestId("save-ready")).toHaveCount(0);
      await expect(dialog.getByTestId("save-confirm")).toHaveCount(0);
      const alert = dialog.getByTestId("save-blocked-alert");
      await expect(alert).toHaveAttribute("role", "alert");
      await expect(alert.locator('[data-code="promotions-unreadable"]')).toHaveText(STOP);
      await expect(alert).toContainText(NOTHING);
      await expect(dialog.getByTestId("save-fallback")).toContainText(FALLBACK);
      await dialog.getByTestId("save-details").locator("summary").click();
      await expect(dialog.getByTestId("save-details")).toContainText("promotions-unreadable: expected-missing");
      expect(seen, "nothing downloads before a choice").toEqual([]);
      expect((await local(page))[key], "Save a copy writes no record").toBeUndefined();

      // The one file offered: screens and journeys, no compositions.
      const file = await download(page, "save-fallback-confirm");
      expect(file.name).toMatch(/-screens-and-journeys\.composerproject\.json$/);
      expect("compositions" in JSON.parse(file.text)).toBe(false);

      // Restored, it is a project with no compositions: nothing to approve.
      const again = await restore(page, file.text);
      const entry = (JSON.parse((await local(page))["composer.projects.v1"]!) as Array<{ id: string; source: { compositions?: unknown } }>).find((e) => e.id === again)!;
      expect(entry.source.compositions).toBeUndefined();
      expect((await record(page, again, "drafts"))?.data.drafts ?? []).toEqual([]);
      expect((await record(page, again, "versions"))?.data.approved ?? []).toEqual([]);
    });
  }
});

test.describe("C3, C6: the controls in the page, unchanged", () => {
  for (const ref of REFS) {
    test(`${ref}: with its record a restored project is saved as before and its copy's block-made draft stays held; the record malformed stops the save, as before`, async ({ page }) => {
      test.setTimeout(300_000);
      const { promoted } = FIXTURE[ref].ids;
      const pilot = await seededCopy(page, NAME, ref);
      const id = await restore(page, pilot.text);
      await toProjects(page);
      const dialog = await openSave(page, { card: id });
      await expect(dialog.getByTestId("save-ready")).toBeVisible();
      await expect(dialog.getByTestId("save-before")).toHaveCount(0);
      const saved = await download(page);
      const item = (JSON.parse(saved.text).compositions.items as Array<{ composition: string; promotedFrom?: unknown }>).find((i) => i.composition === promoted);
      expect(item?.promotedFrom).toBeTruthy();
      const again = await restore(page, saved.text);
      await openProject(page, again);
      await openComposition(page, promoted);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      expect(await primaryOf(page)).not.toBe("draft-approve");

      await put(page, `${WORKSPACE}project.${id}.promotions`, "{not json");
      await toProjects(page);
      const stopped = await openSave(page, { card: id });
      await expect(stopped.getByTestId("save-blocked-alert").locator('[data-code="promotions-unreadable"]')).toHaveText(STOP);
      await stopped.getByTestId("save-details").locator("summary").click();
      await expect(stopped.getByTestId("save-details")).toContainText("promotions-unreadable: malformed");
    });
  }

  test("a person approves a restored project's ordinary draft as before (the approval boundary is unchanged)", async ({ page }) => {
    test.setTimeout(300_000);
    const { ordinary, ordinaryDraft } = FIXTURE.shadcn.ids;
    const pilot = await seededCopy(page, NAME, "shadcn");
    const id = await restore(page, pilot.text);
    await openProject(page, id);
    await openComposition(page, ordinary);
    await chooseVersion(page, ordinaryDraft);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    expect(await primaryOf(page)).toBe("draft-approve");
    await page.getByTestId("draft-approve").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).not.toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  });
});

/* ------------------------------------------------------------------ F-2 */

/** "Before you save" is shown, open, before the Save button, and nothing has downloaded. */
async function before(page: Page, seen: string[]) {
  const dialog = page.getByTestId("save-copy-dialog");
  const box = dialog.getByTestId("save-before");
  await expect(box).toBeVisible();
  await expect(box).toHaveAttribute("role", "note");
  await expect(dialog.getByTestId("save-details")).toHaveAttribute("open", "");
  const first = await page.evaluate(() => !!(document.querySelector('[data-testid="save-before"]')!.compareDocumentPosition(document.querySelector('[data-testid="save-confirm"]')!) & Node.DOCUMENT_POSITION_FOLLOWING));
  expect(first, "Before you save comes before the Save button").toBe(true);
  expect(seen, "nothing downloads before the press").toEqual([]);
  return box;
}

test.describe("C8 (F-2): every qualification and every note is visible before the download", () => {
  for (const ref of REFS) {
    test(`${ref}: every note (an identical duplicate, a leftover draft copy, provenance without a composition for promotions and for conversions), above the button; the file is as they say`, async ({ page }) => {
      test.setTimeout(240_000);
      await start(page, { blocks: true });
      const id = await newProject(page, NAME, ref);
      await seedProject(page, ref, id);
      await toProjects(page);
      const versions = (await record(page, id, "versions"))!;
      const drafts = (await record(page, id, "drafts"))!;
      const promotions = (await record(page, id, "promotions"))!;
      const finalized = versions.data.approved[0] as { id: string; version: number };
      versions.data.approved.push(structuredClone(finalized));
      drafts.data.drafts.push({ ...structuredClone(finalized), status: "draft" });
      promotions.data.promoted.push({ ...promotions.data.promoted[0], composition: "ghost-promoted" });
      const conversions = { schema: "composer.experimental.workspace/conversions", version: 1, data: { converted: [{ composition: "ghost-converted", screen: { id: "ex.gone", name: "A screen that was converted" }, project: id, at: "2026-12-19T09:00:00.000Z", surface: { form: "sha256:loader-json/1", sha256: "ab".repeat(32) } }] } };
      for (const [kind, value] of [["versions", versions], ["drafts", drafts], ["promotions", promotions], ["conversions", conversions]] as const) await put(page, `${WORKSPACE}project.${id}.${kind}`, JSON.stringify(value));

      const seen = downloads(page);
      await openSave(page, { card: id });
      const box = await before(page, seen);
      await expect(box.locator("li")).toHaveCount(4);
      await expect(box).toContainText(`v${finalized.version} is stored twice on this device in the same form. This copy has it once.`);
      await expect(box).toContainText(`v${finalized.version} is finalized, and a draft of it was also left on this device. This copy has the finalized version only.`);
      await expect(box).toContainText("This device records that a composition “ghost-promoted” came from a block, but that composition is no longer here. This copy leaves the record out.");
      await expect(box).toContainText("This device records which screen a composition “ghost-converted” was made from, but that composition is no longer here. This copy leaves the record out.");

      const file = await download(page);
      expect(seen).toHaveLength(1);
      expect(file.text).not.toContain("ghost-promoted");
      expect(file.text).not.toContain("ghost-converted");
      const item = (JSON.parse(file.text).compositions.items as Array<{ composition: string; versions: Array<{ definition: { version: number } }>; finalized: number[] }>).find((i) => i.composition === finalized.id)!;
      expect(item.versions.filter((v) => v.definition.version === finalized.version)).toHaveLength(1);
      expect(item.finalized).toContain(finalized.version);
    });

    test(`${ref}: every qualification (conversions not included; history incomplete), above the button; the file is as they say`, async ({ page }) => {
      test.setTimeout(240_000);
      const pilot = await seededCopy(page, NAME, ref);
      const id = await restore(page, pilot.text);
      await toProjects(page);
      const restoreRecord = (await record(page, id, "restore"))!;
      restoreRecord.data.base.incomplete = true;
      await put(page, `${WORKSPACE}project.${id}.restore`, JSON.stringify(restoreRecord));
      await put(page, `${WORKSPACE}project.${id}.conversions`, "{cut");

      const seen = downloads(page);
      await openSave(page, { card: id });
      const box = await before(page, seen);
      await expect(box.locator("li")).toHaveCount(2);
      await expect(box).toContainText(QUALIFICATIONS.conversions);
      await expect(box).toContainText(QUALIFICATIONS.history);

      const file = await download(page);
      const section = JSON.parse(file.text).compositions as { previousBasesIncomplete?: boolean; items: Array<{ convertedFrom?: unknown }> };
      expect(section.previousBasesIncomplete).toBe(true);
      expect(section.items.some((i) => i.convertedFrom)).toBe(false);
    });
  }
});

/* ------------------------------------------------------------------ F-3 */

test.describe("C9 to C11 (F-3): a restore that throws says so, stops being busy, and keeps everything it is not certain of", () => {
  for (const ref of REFS) {
    test(`C9 ${ref}: before anything is written (the digest rejects): an alert and what to do; not busy; nothing listed or stored; without the fault, the same file restores`, async ({ page }) => {
      test.setTimeout(240_000);
      const { text } = await seededCopy(page, NAME, ref);
      const was = await stored(page);
      await fault(page, "digest-rejects");
      await restoreThroughChooser(page, asUpload(NAME, text));
      await saidUnexpected(page);
      await expect(page.getByTestId("restore-rows")).toHaveCount(0);
      await unfault(page);
      expect(await stored(page)).toEqual(was);

      await page.getByTestId("import-error-dismiss").click();
      await restoreThroughChooser(page, asUpload(NAME, text));
      await closeArrived(page);
      expect((await listedIds(page)).length).toBe((JSON.parse(was["composer.projects.v1"]!) as unknown[]).length + 1);
    });

    test(`C10 ${ref}: after "staged" (the registry lock cannot be requested): an alert; the "did not finish" row; every copied key kept; Finish restoring lists it`, async ({ page }) => {
      test.setTimeout(240_000);
      const { text } = await seededCopy(page, NAME, ref);
      const keysBefore = await storedKeys(page);
      const was = await stored(page);
      await fault(page, "registry-lock-rejects");
      await restoreThroughChooser(page, asUpload(NAME, text));
      await saidUnexpected(page);
      await unfault(page);
      const [id] = newIds(keysBefore, await storedKeys(page));
      expect(id).toBeTruthy();
      const row = page.getByTestId("restore-row-did-not-finish");
      await expect(row).toBeVisible();
      await expect(row).toContainText(NOT_FINISHED);
      expect(await listedIds(page)).not.toContain(id);
      const content = Object.keys(await stored(page)).filter((k) => k.includes(id!)).sort();
      expect(content).toEqual([`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...["promotions", "versions", "drafts", "conversions", "restore", "restoring"].map((k) => `${WORKSPACE}project.${id}.${k}`)].sort());
      expect((await record(page, id!, "restoring"))?.data.stage).toBe("staged");
      const after = await stored(page);
      for (const k of Object.keys(was)) expect(after[k], k).toBe(was[k]);

      await page.getByTestId(`restore-finish-${id}`).click();
      await closeArrived(page);
      expect(await listedIds(page)).toContain(id);
      const finished = await stored(page);
      for (const k of content.filter((x) => !x.endsWith(".restoring"))) expect(finished[k], k).toBe(after[k]);
    });

    test(`C11 ${ref}: while staging (the digest of what was stored rejects): an alert; only what never reached "staged" is removed; nothing listed; other projects unchanged`, async ({ page }) => {
      test.setTimeout(240_000);
      const { text } = await seededCopy(page, NAME, ref);
      const was = await stored(page);
      await fault(page, "digest-rejects-while-staging");
      await restoreThroughChooser(page, asUpload(NAME, text));
      await saidUnexpected(page);
      await unfault(page);
      await expect(page.getByTestId("restore-rows")).toHaveCount(0);
      expect(await stored(page)).toEqual(was);
    });
  }
});
