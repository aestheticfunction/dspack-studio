/**
 * A6.1 (docs/repositioning/d1-publication/functional/A6.1.md): truthful and safe states that exist today, in the page.
 * Experimental build only, at A2UI 0.9.1 and 1.0. Agent-free and local; every value is synthetic.
 *
 * A project's stored records are written as the app writes them (the workspace's own envelopes), then the page is
 * reloaded, so each case starts from a state this build can meet today: a finalized version this device never approved
 * (G1), the Sample's own composition byte for byte inside a project (origin safety, M4), an authority this browser cannot
 * open (G1, failed reads), and a stored draft this build cannot open (G2).
 *
 * - F1  shadcn/ui: a finalized, never-approved version reads "Finalized · not approved on this device" everywhere its
 *       standing is said, offers no approval to withdraw, and is not usable by simulated agents (M2, M3).
 * - F2  Astryx: the Sample's Hotel results v1, the same id, version and content hash, in a project: never "Approved in
 *       the sample", never usable by agents for want of a person's approval here (M4).
 * - F3  A person's approval here, at the A2UI version in use, makes it usable: the legitimate path, unchanged.
 * - F4  Astryx: the Sample's Hotel search v1 in a project (asks for a private value, U6): finalized, not approved, and no
 *       approval is offered.
 * - F5  An authority this browser cannot open: "approvals on this device can't be read", never "not approved".
 * - F6  A stored draft this build cannot open survives "Create draft" (G2), and the load report says it is kept.
 * - F7  The Sample is as it was.
 */
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { openAgents } from "./a5-gate";
import { newProject, start } from "./v5";
import { openPublish, openSample, openVersionMenu } from "./workspace";

type Json = Record<string, any>;
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";

const FINAL_NOT_APPROVED = "Finalized · not approved on this device";
const UNREADABLE = "Finalized · approvals on this device can’t be read";

const SIDECAR = JSON.parse(readFileSync(new URL("../apps/composer/experimental/compositions/astryx.compositions.json", import.meta.url), "utf8")) as { compositions: Json[] };
const sampleVersion = (id: string, v: number) => structuredClone(SIDECAR.compositions.find((c) => c.id === id && c.version === v)!);

/** A shadcn/ui composition whose checks pass, finalized (the legacy status literal), as an approval on an earlier day left it. */
const SHADCN_FINAL: Json = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
/** An Astryx definition: in a shadcn/ui project this build cannot open it. */
const ASTRYX_DRAFT: Json = {
  ...structuredClone(SHADCN_FINAL),
  id: "from-elsewhere",
  status: "draft",
  name: "From elsewhere",
  states: [{ id: "start", purpose: "structured-editing", guard: { always: true }, template: { component: "card", children: [{ component: "text", props: { type: "display-3" }, text: "From elsewhere" }] } }],
};

const envelope = (kind: string, data: Json) => JSON.stringify({ schema: `composer.experimental.workspace/${kind}`, version: 1, data });

/** Write a project's records as the workspace writes them, and reload. */
async function seedRecords(page: Page, projectId: string, records: { approved?: Json[]; drafts?: Json[] }) {
  await page.evaluate(
    ([prefix, id, versions, drafts]) => {
      if (versions) localStorage.setItem(`${prefix}project.${id}.versions`, versions);
      if (drafts) localStorage.setItem(`${prefix}project.${id}.drafts`, drafts);
    },
    [PREFIX, projectId, records.approved ? envelope("versions", { approved: records.approved, retired: [] }) : null, records.drafts ? envelope("drafts", { drafts: records.drafts }) : null] as const,
  );
  await page.reload();
  await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
}

/** Open Compositions, then the composition `id` from the gallery. */
async function openComposition(page: Page, id: string) {
  await page.getByTestId("nav-compositions").click();
  await expect(page.getByTestId("composition-library")).toHaveAttribute("data-context", "project");
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("gallery-open")).first()).toBeVisible({ timeout: 30_000 });
  if (!(await gallery.isVisible())) await page.getByTestId("gallery-open").first().click();
  await expect(page.getByTestId(`gallery-card-${id}`)).toBeVisible({ timeout: 30_000 });
  return page.getByTestId(`gallery-card-${id}`);
}

async function openFromGallery(page: Page, id: string) {
  await page.getByTestId(`gallery-open-${id}`).click();
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
}

/** Every place a finalized, never-approved version's standing is said, in a project. */
async function expectFinalizedNotApproved(page: Page, id: string) {
  const status = page.getByTestId("version-status");
  await expect.soft(status).toHaveAttribute("data-standing", "not-here", { timeout: 30_000 });
  await expect.soft(status).toContainText(FINAL_NOT_APPROVED);
  await expect.soft(status).not.toContainText("Approved");
  // The Approval section: this version, every version, each A2UI version, and simulated agents.
  await openPublish(page);
  const thisVersion = page.getByTestId("publish-this-version");
  await expect.soft(thisVersion).toContainText("v1 is finalized");
  await expect.soft(thisVersion).toContainText("not approved on this device");
  await expect.soft(thisVersion).not.toContainText("was approved");
  await expect.soft(page.getByTestId("versions")).toContainText(`v1 ${FINAL_NOT_APPROVED}`);
  for (const line of ["0.9.1", "1.0"]) await expect.soft(page.getByTestId("approval-by-version").locator(`[data-a2ui="${line}"]`)).toHaveAttribute("data-approval", "none");
  const eligibility = page.getByTestId("agent-eligibility");
  await expect.soft(eligibility).toHaveAttribute("data-eligible", "false");
  await expect.soft(eligibility).toContainText(`A person has not approved it for A2UI ${version()}.`);
  // Nothing was approved here, so there is no approval to withdraw; it stays immutable, and a new draft is offered.
  await expect.soft(page.getByTestId("withdraw")).toHaveCount(0);
  await openVersionMenu(page);
  await expect.soft(page.getByTestId("version-menu")).toContainText(FINAL_NOT_APPROVED);
  await expect.soft(page.getByTestId("version-withdraw")).toHaveCount(0);
  await expect.soft(page.getByTestId("version-create-draft")).toBeVisible();
  await page.keyboard.press("Escape");
  // Technical details say what the content is, not an approval.
  const tech = page.getByTestId("technical-details");
  if (await tech.isVisible()) {
    await tech.locator("summary").click();
    await expect.soft(tech).toContainText("v1 · finalized");
    await expect.soft(tech).not.toContainText("v1 · approved");
  }
  void id;
}

test.describe("A6.1: truthful and safe states that exist today", () => {
  test("F1 (shadcn/ui): a finalized version this device never approved reads “Finalized · not approved on this device”, and agents cannot use it", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F1", "shadcn");
    await seedRecords(page, id, { approved: [SHADCN_FINAL] });
    const card = await openComposition(page, "notification-settings");
    await expect.soft(card).toContainText(FINAL_NOT_APPROVED);
    await openFromGallery(page, "notification-settings");
    await expectFinalizedNotApproved(page, "notification-settings");
    await openAgents(page);
    const excluded = page.getByTestId("discovery-excluded-notification-settings-1");
    await expect.soft(excluded).toContainText(`v1 · ${FINAL_NOT_APPROVED}`);
    await expect(excluded.locator('[data-kind="protocol"]')).toBeVisible();
    // The stored definition is read, never rewritten.
    const stored = await page.evaluate((k) => localStorage.getItem(k), `${PREFIX}project.${id}.versions`);
    expect(JSON.parse(stored!).data.approved).toEqual([SHADCN_FINAL]);
  });

  test("F2 (Astryx): the Sample's own Hotel results v1, byte for byte, in a project is never approved by the sample there, and agents cannot use it", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F2", "astryx");
    await seedRecords(page, id, { approved: [sampleVersion("hotel-results", 1)] });
    const card = await openComposition(page, "hotel-results");
    await expect.soft(card).toContainText(FINAL_NOT_APPROVED);
    await expect.soft(card).not.toContainText("sample");
    await openFromGallery(page, "hotel-results");
    await expectFinalizedNotApproved(page, "hotel-results");
    await openAgents(page);
    await expect(page.getByTestId("discovery-excluded-hotel-results-1").locator('[data-kind="protocol"]')).toBeVisible();
    await expect(page.getByTestId("agents-not-yet")).toBeVisible();
  });

  test("F3: a person's approval here, for the A2UI version in use, makes it usable; the other A2UI version stays unapproved", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F3", "shadcn");
    await seedRecords(page, id, { approved: [SHADCN_FINAL] });
    await openComposition(page, "notification-settings");
    await openFromGallery(page, "notification-settings");
    await openPublish(page);
    await page.getByTestId("approve-protocol").click();
    await page.getByTestId("approve-confirm-button").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
    await expect(page.getByTestId("version-status")).toContainText(`Approved on this device for A2UI ${version()}`);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true");
    const other = version() === "1.0" ? "0.9.1" : "1.0";
    await expect(page.getByTestId("approval-by-version").locator(`[data-a2ui="${other}"]`)).toHaveAttribute("data-approval", "none");
    await expect(page.getByTestId("approval-by-version").locator(`[data-a2ui="${version()}"]`)).toHaveAttribute("data-approval", "device");
  });

  test("F4 (Astryx, U6): a finalized version that asks for a private value is not approved here, and no approval is offered", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F4", "astryx");
    await seedRecords(page, id, { approved: [sampleVersion("hotel-search", 1)] });
    await openComposition(page, "hotel-search");
    await openFromGallery(page, "hotel-search");
    const status = page.getByTestId("version-status");
    await expect.soft(status).toHaveAttribute("data-standing", "private", { timeout: 30_000 });
    await expect.soft(status).toContainText(`${FINAL_NOT_APPROVED} · asks for a private value`);
    await openPublish(page);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    const approve = page.getByTestId("approve-protocol");
    if (await approve.count()) await expect(approve).toBeDisabled();
    await expect(page.getByTestId("withdraw")).toHaveCount(0);
  });

  test("F5: an authority this browser cannot open is not proof that nothing is approved", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F5", "shadcn");
    // The project's authorization store cannot be opened (as a browser that refuses it would), from the next load on.
    await page.addInitScript((prefix) => {
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (this: IDBFactory, name: string, ...rest: any[]) {
        if (name.startsWith(`${prefix}project.`)) throw new DOMException("The operation is not supported.", "NotSupportedError");
        return (open as any).call(this, name, ...rest);
      };
    }, PREFIX);
    await seedRecords(page, id, { approved: [SHADCN_FINAL] });
    await openComposition(page, "notification-settings");
    await openFromGallery(page, "notification-settings");
    const status = page.getByTestId("version-status");
    await expect.soft(status).toHaveAttribute("data-standing", "unknown", { timeout: 30_000 });
    await expect.soft(status).toContainText(UNREADABLE);
    await expect.soft(status).not.toContainText("not approved");
    await openPublish(page);
    for (const line of ["0.9.1", "1.0"]) await expect.soft(page.getByTestId("approval-by-version").locator(`[data-a2ui="${line}"]`)).toHaveAttribute("data-approval", "unknown");
    await expect.soft(page.getByTestId("approval-by-version")).not.toContainText("Not approved");
    await expect.soft(page.getByTestId("approve-protocol")).toHaveCount(0);
    await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
    // Added with the implementation (not part of the failing-first commit): the eligibility words never turn the failed
    // read into "a person has not approved it", or into a withdrawal and restoration.
    await expect.soft(page.getByTestId("agent-eligibility")).toContainText("can’t be told: this device’s approvals can’t be read");
    await expect.soft(page.getByTestId("agent-eligibility")).not.toContainText("A person has not approved");
    await expect.soft(page.getByTestId("agent-eligibility")).not.toContainText("withdrawn and restored");
  });

  test("F6 (G2): a stored draft this build cannot open survives an ordinary write, and the load report says it is kept", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    const id = await newProject(page, "A6.1 F6", "shadcn");
    await seedRecords(page, id, { approved: [SHADCN_FINAL], drafts: [ASTRYX_DRAFT] });
    await openComposition(page, "notification-settings");
    await expect(page.getByTestId("gallery-card-from-elsewhere")).toHaveCount(0);
    await openFromGallery(page, "notification-settings");
    const issues = page.locator(".cl-issues");
    if (!(await issues.isVisible())) await page.getByTestId("toggle-library").click();
    await issues.locator("summary").click();
    await expect.soft(issues).toContainText("draft from-elsewhere@1 on this device was left out of the library and kept as stored");
    // An ordinary write: a new draft of the finalized version, from the version menu.
    await openVersionMenu(page);
    await page.getByTestId("version-create-draft").click();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
    const drafts = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), `${PREFIX}project.${id}.drafts`);
    expect(drafts.data.drafts.map((d: Json) => `${d.id}@${d.version}`).sort()).toEqual(["from-elsewhere@1", "notification-settings@2"]);
    // Its content, exactly: the writer stores a definition as the strict composition parser reads it (keys in its order).
    expect(drafts.data.drafts.find((d: Json) => d.id === "from-elsewhere")).toEqual(ASTRYX_DRAFT);
  });

  test("F7: the Sample is as it was", async ({ page }) => {
    test.setTimeout(180_000);
    await start(page);
    await openSample(page);
    const status = page.getByTestId("version-status");
    await expect(status).toBeVisible({ timeout: 30_000 });
    await expect(status).not.toContainText("Finalized");
    await openVersionMenu(page);
    await expect(page.getByTestId("version-menu")).not.toContainText("Finalized");
    // Its own words, unchanged: the sample's approval at 0.9.1; at 1.0 the fixture's person approved it on this device.
    await expect(page.getByTestId("version-menu")).toContainText(version() === "1.0" ? "Approved on this device" : "Approved in the sample");
  });
});
