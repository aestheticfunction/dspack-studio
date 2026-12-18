/**
 * A6.3b (docs/repositioning/d1-publication/functional/A6.3b.md, section 7; A6.3-ARCHITECTURE.md section 14): what a
 * restored project's compositions stand for here, through the real Save a copy and Restore a copy. Experimental build
 * only; both A2UI versions of the experimental configuration. Agent-free and local; every value is synthetic.
 *
 * - R6, R7  Checks pass here and a person approves: eligible for that A2UI version only. Agents see nothing usable
 *           before the approval, and the version after. The project the copy came from is not approved by it.
 * - R9      A composition carrying the Sample's own id and version is ineligible in the restored project; the Sample's
 *           records and authority are byte-identical before and after.
 * - R11     A6.2's committed pre-F2 section: the report says the packaged digest differs; checks use this build's;
 *           nothing is refused.
 * - R19     Saved again and restored again: the definition unchanged, the history carried, the first digest still
 *           shown.
 */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents } from "./a5-gate";
import { newProject, start } from "./v5";
import { chooseVersion, confirmApproval, openPublish, openSample } from "./workspace";
import { FIXTURE, PROJECTS_KEY, asUpload, closeArrived, download, listedIds, local, openSave, restoreThroughChooser, seedProject, seededCopy, toProjects } from "./a6-3b";

type Json = Record<string, any>;
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const FINAL_NOT_APPROVED = "Finalized · not approved on this device";
const SIDECAR = JSON.parse(readFileSync(new URL("../apps/composer/experimental/compositions/astryx.compositions.json", import.meta.url), "utf8")) as { compositions: Json[] };
const PRE_F2 = JSON.parse(readFileSync(new URL("../apps/composer/experimental/portability/fixtures/shadcn-pre-f2.compositions-section.json", import.meta.url), "utf8")) as Json;

async function openComposition(page: Page, c: string) {
  await page.getByTestId("nav-compositions").click();
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${c}`)).toBeVisible({ timeout: 30_000 });
  await page.getByTestId(`gallery-open-${c}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}

/** Restore a copy here; returns the new project's id, its What arrived left open. */
async function restore(page: Page, name: string, text: string) {
  await toProjects(page);
  const was = await listedIds(page);
  await restoreThroughChooser(page, asUpload(name, text));
  await expect(page.getByTestId("what-arrived")).toBeVisible({ timeout: 30_000 });
  const added = (await listedIds(page)).filter((x) => !was.includes(x));
  expect(added).toHaveLength(1);
  return added[0]!;
}

/** Every IndexedDB database this origin holds, store by store, as text. */
const indexedState = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, string> = {};
    for (const info of await indexedDB.databases()) {
      if (!info.name) continue;
      const db = await new Promise<IDBDatabase>((ok, ko) => {
        const q = indexedDB.open(info.name!);
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ko(q.error);
      });
      const stores: string[] = [];
      for (const store of Array.from(db.objectStoreNames).sort()) {
        const values = await new Promise<unknown[]>((ok, ko) => {
          const q = db.transaction(store).objectStore(store).getAll();
          q.onsuccess = () => ok(q.result);
          q.onerror = () => ko(q.error);
        });
        const keys = await new Promise<unknown[]>((ok, ko) => {
          const q = db.transaction(store).objectStore(store).getAllKeys();
          q.onsuccess = () => ok(q.result);
          q.onerror = () => ko(q.error);
        });
        stores.push(`${store}: ${JSON.stringify(keys)} ${JSON.stringify(values)}`);
      }
      db.close();
      out[info.name] = stores.join("\n");
    }
    return out;
  });

test.describe("A6.3b: what a restored project's compositions stand for here", () => {
  test("R6, R7: agents see nothing usable before a person approves here; after, the version is eligible for this A2UI version only; the original is not approved by it", async ({ page }) => {
    test.setTimeout(300_000);
    const { ordinary } = FIXTURE.shadcn.ids;
    const pilot = await seededCopy(page, "Pilot copy");
    const id = await restore(page, "Pilot copy", pilot.text);
    await closeArrived(page);
    await page.getByTestId("nav-compositions").click();
    await openAgents(page);
    await expect(page.getByTestId(`discovery-excluded-${ordinary}-1`).locator('[data-kind="protocol"]')).toBeVisible();
    await expect(page.getByTestId(`discovery-eligible-${ordinary}-1`)).toHaveCount(0);

    await openComposition(page, ordinary);
    await chooseVersion(page, 1);
    await expect(page.getByTestId("version-status")).toContainText(FINAL_NOT_APPROVED);
    await openPublish(page);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    await page.getByTestId("approve-protocol").click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    await expect(page.getByTestId("version-status")).toContainText(`Approved on this device for A2UI ${version()}`);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true");
    const other = version() === "1.0" ? "0.9.1" : "1.0";
    await expect(page.getByTestId("approval-by-version").locator(`[data-a2ui="${other}"]`)).toHaveAttribute("data-approval", "none");
    await expect(page.getByTestId("approval-by-version").locator(`[data-a2ui="${version()}"]`)).toHaveAttribute("data-approval", "device");
    await openAgents(page);
    await expect(page.getByTestId(`discovery-eligible-${ordinary}-1`)).toBeVisible();

    // The project the copy came from: its own scope, not approved by the copy's approval.
    await toProjects(page);
    await page.getByTestId(`project-open-${pilot.id}`).click();
    await openComposition(page, ordinary);
    await chooseVersion(page, 1);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "not-here", { timeout: 30_000 });
    expect(id).not.toBe(pilot.id);
  });

  test("R9: the Sample's own Hotel results v1 in a copy is ineligible in the restored project, and the Sample's records and authority are byte-identical before and after", async ({ page }) => {
    test.setTimeout(300_000);
    await start(page, { blocks: true });
    // The Sample, opened first, so that its authority exists to be compared.
    await openSample(page);
    await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
    const sampleOf = async () => {
      const stored = await local(page);
      // The workspace's own records of where the person is (which opening any project rewrites) are not the Sample's.
      const navigation = ["composer.experimental.workspace.view", "composer.experimental.workspace.context"];
      const keys = Object.keys(stored).filter((k) => k.startsWith("composer.experimental.workspace.") && !k.includes(".project.") && !navigation.includes(k));
      return { keys: Object.fromEntries(keys.sort().map((k) => [k, stored[k]])), indexed: await indexedState(page) };
    };
    const sampleVersion = structuredClone(SIDECAR.compositions.find((c) => c.id === "hotel-results" && c.version === 1)!);
    const source = await newProject(page, "Sample twin", "astryx");
    await seedProject(page, "astryx", source, { versions: { schema: "composer.experimental.workspace/versions", version: 1, data: { approved: [sampleVersion], retired: [] } } });
    await toProjects(page);
    const before = await sampleOf();
    await openSave(page, { card: source });
    const { text } = await download(page);
    const id = await restore(page, "Sample twin", text);
    await closeArrived(page);
    await openComposition(page, "hotel-results");
    await expect(page.getByTestId("version-status")).toContainText(FINAL_NOT_APPROVED);
    await expect(page.getByTestId("version-status")).not.toContainText("sample");
    await openPublish(page);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    await openAgents(page);
    await expect(page.getByTestId("discovery-excluded-hotel-results-1").locator('[data-kind="protocol"]')).toBeVisible();
    await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toHaveCount(0);
    const after = await sampleOf();
    expect(after.keys).toEqual(before.keys);
    for (const [name, state] of Object.entries(before.indexed)) expect(after.indexed[name], name).toBe(state);
    expect(Object.keys(after.indexed).filter((n) => !(n in before.indexed)).every((n) => n.includes(id))).toBe(true);
  });

  test("R11, R19: A6.2's pre-F2 section restores with nothing refused and the earlier digest reported; saved and restored again, the definition is unchanged and the first digest is still shown", async ({ page }) => {
    test.setTimeout(300_000);
    const pilot = await seededCopy(page, "Older release");
    const file = JSON.parse(pilot.text) as Json;
    file.compositions = structuredClone(PRE_F2);
    const first = PRE_F2.baseSha256 as string;
    await restore(page, "Older release", JSON.stringify(file, null, 2));
    const arrived = page.getByTestId("what-arrived");
    await expect(arrived.getByTestId("wa-did-not-arrive")).toHaveCount(0);
    await expect(arrived.getByTestId("what-arrived-body")).toHaveAttribute("data-partial", "false");
    const details = arrived.getByTestId("wa-details");
    await details.locator("summary").click();
    await expect(details).toContainText(`Packaged design-system digest when saved, as recorded in the copy: ${first}.`);
    const here = (await details.textContent())!.match(/Packaged design-system digest in this build: ([0-9a-f]{64})\./)?.[1];
    expect(here).toBeTruthy();
    expect(here).not.toBe(first);
    await closeArrived(page);

    // Saved again from the restored project, and restored again.
    await openSave(page, "chip");
    const again = await download(page);
    const second = JSON.parse(again.text) as Json;
    expect(second.compositions.baseSha256).toBe(here);
    expect(second.compositions.items.map((i: Json) => i.versions.map((v: Json) => v.definition))).toEqual(PRE_F2.items.map((i: Json) => i.versions.map((v: Json) => v.definition)));
    expect(again.text).toContain(first);
    await restore(page, "Older release", again.text);
    const details2 = page.getByTestId("what-arrived").getByTestId("wa-details");
    await details2.locator("summary").click();
    await expect(details2).toContainText(`Earlier digests, as recorded in the copy: ${first}`);
    await closeArrived(page);
    expect(JSON.parse((await local(page))[PROJECTS_KEY]!).length).toBe(3);
  });
});
