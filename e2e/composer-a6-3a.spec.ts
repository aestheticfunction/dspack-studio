/**
 * A6.3a (docs/repositioning/d1-publication/functional/A6.3a.md): promotion-record safety, in the page. Experimental
 * build only, at A2UI 0.9.1 and 1.0, on Astryx and shadcn/ui. Agent-free and local; every value is synthetic.
 *
 * Each project starts from the records the real writers store (e2e/a6-3a-fixture.json, kept equal to them by
 * experimental/workspace/a6-3a-promotion-safety.test.ts): an ordinary composition finalized at v1 with a draft v2; a
 * block-made Records table draft whose own checks pass but whose block's items are unresolved; and a block-made Guide
 * steps v1, resolved and finalized. Then the project's promotions record (its "block information") is made unreadable
 * by writing what this build cannot read in its place, as a damaged, truncated or newer record would be.
 *
 * - P1  Over an unreadable record, the block-made draft is not offered approval and cannot be approved; nothing stored
 *       changes; the project says why in plain words (D6, N17).
 * - P2  An approved version stops being offered to agents while the record can't be read (suspended, not withdrawn:
 *       its standing still says approved), and Try again restores it through the existing rules once the record can
 *       be read again (D6, N19). The page is not reloaded: what it loaded is not authoritative indefinitely.
 * - P3  A page that loaded while the record was readable approves nothing, neither a draft nor a finalized version
 *       for an A2UI version, once the record can't be read (the freshness boundary).
 * - P4  Discard keeps a record it could not read, byte for byte, from a page that loaded it while it was readable, and
 *       says so (D7, N18). Promotion's writer is exercised in the unit suite.
 * - P5  A project with no promotions record at all (never promoted) and the Sample are as they were.
 */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents } from "./a5-gate";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, openPublish, openSample, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
type Ref = "astryx" | "shadcn";
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const FIXTURE = JSON.parse(readFileSync(new URL("./a6-3a-fixture.json", import.meta.url), "utf8")) as Record<Ref, { ids: { ordinary: string; ordinaryDraft: number; promoted: string; promotedFinal: string }; records: Record<"versions" | "drafts" | "promotions", Json> }>;
const UNREADABLE = "{not json";
const SAID = "Composer couldn’t read this project’s block information. Approval and agent use are unavailable until that information can be read.";
const keyOf = (id: string, kind: string) => `${PREFIX}project.${id}.${kind}`;

async function settled(page: Page) {
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

/** A project on `ref` with the fixture's records (`promotions` replaced when given; null leaves no record), reloaded. */
async function seeded(page: Page, ref: Ref, name: string, promotions?: string | null): Promise<string> {
  await start(page, { blocks: true });
  const id = await newProject(page, name, ref);
  const r = FIXTURE[ref].records;
  await page.evaluate(
    ([entries]) => {
      for (const [k, v] of entries as Array<[string, string | null]>) {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      }
    },
    [
      [
        [keyOf(id, "versions"), JSON.stringify(r.versions)],
        [keyOf(id, "drafts"), JSON.stringify(r.drafts)],
        [keyOf(id, "promotions"), promotions === undefined ? JSON.stringify(r.promotions) : promotions],
      ],
    ] as const,
  );
  await page.reload();
  await settled(page);
  return id;
}

const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);
const put = (page: Page, key: string, value: string) => page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);
/**
 * The project's authoring records as stored: its versions, drafts and block information, and any copy set aside. Not
 * the check evidence or the remembered selection, which opening and checking a draft write (evidence, never approval).
 */
const records = (page: Page, id: string) =>
  page.evaluate(
    (p) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(p) && /\.(versions|drafts|promotions)(\.preserved)?$/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])),
    `${PREFIX}project.${id}.`,
  );

/** Open Compositions, then composition `c` from the gallery (or from the open library, if it is already showing). */
async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}

/** The toolbar's one next step, once the draft's checks have run. */
async function primaryOf(page: Page): Promise<string> {
  const primary = page.locator('.cl-vbar [data-primary="true"]');
  await expect(primary).not.toHaveAttribute("data-testid", "draft-run-checks", { timeout: 30_000 });
  return (await primary.getAttribute("data-testid")) ?? "";
}

/** Approve the draft on screen through the toolbar's primary action and the dialog. */
async function approveDraft(page: Page) {
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
}

async function eligibility(page: Page) {
  await openPublish(page);
  const e = page.getByTestId("agent-eligibility");
  await expect(e).toBeVisible({ timeout: 30_000 });
  return e;
}

for (const ref of ["astryx", "shadcn"] as const) {
  const { ordinary, ordinaryDraft, promoted, promotedFinal } = FIXTURE[ref].ids;

  test.describe(`A6.3a (${ref}): promotion-record safety`, () => {
    test(`P1 (${ref}): over an unreadable block information record, the block-made draft is not offered approval and cannot be approved; nothing stored changes`, async ({ page }) => {
      test.setTimeout(180_000);
      const id = await seeded(page, ref, `A6.3a P1 ${ref}`, UNREADABLE);
      const before = await records(page, id);
      await openComposition(page, promoted);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
      const primary = await primaryOf(page);
      expect.soft(primary, "the block-made draft is offered approval").not.toBe("draft-approve");
      // Whatever is offered, approval must not happen: where the page offers it, take it.
      if (primary === "draft-approve") await approveDraft(page);
      await expect.soft(page.getByTestId("version-status"), "the block-made draft was approved over an unreadable record").toHaveAttribute("data-standing", "draft");
      await showInspector(page);
      const note = page.getByTestId("promotion-storage-note");
      await expect.soft(note).toHaveText(new RegExp(SAID.replace(/[.?]/g, "\\$&")));
      await expect.soft(note).not.toContainText(/delete|clear/i);
      await expect.soft(page.getByTestId("promotion-storage-retry")).toBeVisible();
      expect(await records(page, id), "nothing stored changed").toEqual(before);
    });

    test(`P2 (${ref}): an approved version's use by agents is suspended, not withdrawn, while the record can't be read, and Try again restores it`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await seeded(page, ref, `A6.3a P2 ${ref}`);
      const good = (await stored(page, keyOf(id, "promotions")))!;
      // The legitimate path, unchanged: a person approves the ordinary draft here.
      await openComposition(page, ordinary);
      await chooseVersion(page, ordinaryDraft);
      expect(await primaryOf(page)).toBe("draft-approve");
      await approveDraft(page);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
      await expect(await eligibility(page)).toHaveAttribute("data-eligible", "true", { timeout: 30_000 });
      await openAgents(page);
      await expect(page.getByTestId(`discovery-eligible-${ordinary}-${ordinaryDraft}`)).toBeVisible();

      // The record becomes unreadable in another tab, or on disk: this page is not reloaded.
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      const damaged = await records(page, id);
      await page.getByTestId("nav-compositions").click();
      await openAgents(page);
      const excluded = page.getByTestId(`discovery-excluded-${ordinary}-${ordinaryDraft}`);
      await expect.soft(excluded, "still offered to agents over an unreadable record").toBeVisible();
      await expect.soft(excluded.locator('[data-kind="promotion"]')).toContainText("block information");
      await expect.soft(page.getByTestId(`discovery-eligible-${ordinary}-${ordinaryDraft}`)).toHaveCount(0);

      await openComposition(page, ordinary);
      await chooseVersion(page, ordinaryDraft);
      // Suspended, not withdrawn: its standing still says approved, and nothing offers to restore an approval.
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
      await expect(page.getByTestId("version-status")).not.toContainText(/withdrawn/i);
      const e = await eligibility(page);
      await expect.soft(e, "the approved version is still usable by agents").toHaveAttribute("data-eligible", "false");
      await expect.soft(e.locator('[data-kind="promotion"]')).toContainText("block information");
      await expect.soft(page.getByTestId("approval-by-version").locator(`[data-a2ui="${version()}"]`)).toHaveAttribute("data-approval", "device");
      await showInspector(page);
      await expect.soft(page.getByTestId("promotion-storage-note")).toContainText(SAID);
      expect(await records(page, id), "nothing stored changed").toEqual(damaged);

      // Readable again: Try again, and the existing rules decide.
      await put(page, keyOf(id, "promotions"), good);
      await page.getByTestId("promotion-storage-retry").click();
      await expect(page.getByTestId("promotion-storage-note")).toHaveCount(0);
      await expect(await eligibility(page)).toHaveAttribute("data-eligible", "true", { timeout: 30_000 });
      await openAgents(page);
      await expect(page.getByTestId(`discovery-eligible-${ordinary}-${ordinaryDraft}`)).toBeVisible();
    });

    test(`P3 (${ref}): a page loaded while the record was readable approves nothing once it can't be read`, async ({ page }) => {
      test.setTimeout(240_000);
      const id = await seeded(page, ref, `A6.3a P3 ${ref}`);
      // A draft approval, from a page that offered it while the record was readable.
      await openComposition(page, ordinary);
      await chooseVersion(page, ordinaryDraft);
      expect(await primaryOf(page)).toBe("draft-approve");
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      const damaged = await records(page, id);
      await approveDraft(page);
      await expect.soft(page.getByTestId("version-status"), "a stale page approved a draft over an unreadable record").toHaveAttribute("data-standing", "draft");
      await expect.soft(page.getByTestId("authoring-notice")).toContainText("block information");
      expect.soft(await records(page, id), "nothing stored changed").toEqual(damaged);

      // An approval for an A2UI version of a finalized block-made version, from a page that offered it.
      await put(page, keyOf(id, "promotions"), JSON.stringify(FIXTURE[ref].records.promotions));
      await page.reload();
      await settled(page);
      await openComposition(page, promotedFinal);
      await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here");
      await expect(page.getByTestId("primary-approve-protocol")).toBeVisible({ timeout: 30_000 });
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      await page.getByTestId("primary-approve-protocol").click();
      await confirmApproval(page);
      await expect.soft(page.getByTestId("version-status"), "a stale page approved a block-made version for an A2UI version over an unreadable record").toHaveAttribute("data-standing", "not-here");
      await expect.soft(page.getByTestId("authoring-notice")).toContainText("block information");
    });

    test(`P4 (${ref}): a discard from a page that loaded the record before it became unreadable keeps that record byte for byte, and says so`, async ({ page }) => {
      test.setTimeout(180_000);
      const id = await seeded(page, ref, `A6.3a P4 ${ref}`);
      await openComposition(page, promoted);
      // The page holds the block information as it loaded it; the record then becomes unreadable.
      await put(page, keyOf(id, "promotions"), UNREADABLE);
      await openVersionMenu(page);
      await page.getByTestId("version-discard").click();
      await page.getByTestId("discard-confirm-button").click();
      const drafts = async () => (JSON.parse((await stored(page, keyOf(id, "drafts"))) ?? "{}").data?.drafts ?? []).map((d: Json) => d.id);
      await expect.poll(drafts, { timeout: 30_000 }).not.toContain(promoted);
      expect.soft(await stored(page, keyOf(id, "promotions")), "discard replaced a record it could not read").toBe(UNREADABLE);
      expect.soft(await stored(page, keyOf(id, "promotions.preserved")), "discard set the record aside and replaced it").toBeNull();
      await expect.soft(page.getByTestId("authoring-notice"), "the discard says nothing of the record it kept").toContainText("block information");
    });
  });
}

test.describe("A6.3a: what is unaffected", () => {
  test("P5: a project that never promoted anything (no promotions record) approves as before, and the Sample is as it was", async ({ page }) => {
    test.setTimeout(180_000);
    const id = await seeded(page, "shadcn", "A6.3a P5", null);
    const { ordinary, ordinaryDraft } = FIXTURE.shadcn.ids;
    await openComposition(page, ordinary);
    await chooseVersion(page, ordinaryDraft);
    expect(await primaryOf(page)).toBe("draft-approve");
    await showInspector(page);
    await expect(page.getByTestId("promotion-storage-note")).toHaveCount(0);
    await approveDraft(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    await expect(await eligibility(page)).toHaveAttribute("data-eligible", "true", { timeout: 30_000 });
    expect(await stored(page, keyOf(id, "promotions"))).toBeNull();

    // The Sample: its approved Hotel results v1, as it was.
    await openSample(page);
    const status = page.getByTestId("version-status");
    await expect(status).toBeVisible({ timeout: 30_000 });
    await expect(status).toContainText(version() === "1.0" ? "Approved on this device" : "Approved in the sample");
    await showInspector(page);
    await expect(page.getByTestId("promotion-storage-note")).toHaveCount(0);
  });
});
