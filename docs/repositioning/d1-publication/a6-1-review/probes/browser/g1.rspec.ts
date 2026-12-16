/**
 * A6.1 independent review: what the page says about finalization and approval, harvested (not asserted against the
 * implementer's own expectations) at both A2UI versions, in both design systems. Every case writes what it saw to
 * out/<target>/<project>/<case>.json; the review reads those files. Hard assertions are only the ones the governing
 * records require (no device-approval claim from the status literal; no eligibility without a person's approval).
 */
import { expect, test } from "../wt-cand/e2e/a2ui-version";
import { newProject, start } from "../wt-cand/e2e/v5";
import { SHADCN_FINAL, a2ui, agents, approveHere, harvest, menu, openApproval, openComposition, other, projectDb, readAuthority, reload, sampleVersion, save, seedRecords, shot, stored, writeAuthority, PREFIX, type Json } from "./lib";

const select = (page: any) => page.getByTestId("a2ui-version-select");
async function switchTo(page: any, v: string) {
  if (!(await select(page).isVisible())) {
    // The selector sits with the preview: show the composition's preview segment if it is not on screen.
    const seg = page.getByTestId("segment-preview");
    if (await seg.count()) await seg.click();
  }
  await select(page).selectOption(v);
  await expect(select(page)).toHaveValue(v);
  await expect(page.getByTestId("version-status")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(800);
}
// A claim that a person approved this version: the status and list words, and the sentences that state it. (Generic
// sentences such as "each A2UI version is approved separately" are not claims about this version.)
const CLAIM = /Approved on this device|Approved in the sample|v\d+ was approved|v\d+ is approved on this device|It is approved for A2UI|Yes, for A2UI/;
/** The harvest with the label/answer rows taken out: "Approved on this device" is a row label there, answered beside it. */
const claims = (x: unknown) => JSON.stringify(x, (k, v) => (k === "facts" ? undefined : Array.isArray(v) ? v.filter((s) => s !== "Approved on this device") : v));
const approvalFact = (h: Json) => (h.facts as string[]).find((f) => f.startsWith("Approved on this device")) ?? "";

for (const system of ["shadcn", "astryx"] as const) {
  const DEF = () => (system === "shadcn" ? structuredClone(SHADCN_FINAL) : sampleVersion("hotel-results", 1));
  const cid = system === "shadcn" ? "review-settings" : "hotel-results";

  test(`R-G1-1 (${system}): finalized, never approved here — every site`, async ({ page }, info) => {
    const v = a2ui(info);
    const out: Json = { system, a2ui: v };
    await start(page);
    const id = await newProject(page, `R G1-1 ${system}`, system);
    await seedRecords(page, id, { approved: [DEF()] });
    out.galleryCard = await openComposition(page, cid);
    await shot(page, info, `g1-1-${system}-open`);
    out.opened = await harvest(page);
    out.versionMenu = await menu(page);
    await openApproval(page);
    out.approval = await harvest(page);
    await shot(page, info, `g1-1-${system}-approval`);
    const tech = page.getByTestId("technical-details");
    if (await tech.count() && await tech.first().isVisible()) { await tech.first().locator("summary").click(); out.technical = (await tech.first().innerText()).replace(/\s+/g, " ").trim().slice(0, 600); }
    // The approve dialog's words, then cancel: nothing is approved.
    if (out.approval.offered.approveProtocol === "enabled") {
      await page.getByTestId("approve-protocol").click();
      await expect(page.getByTestId("approve-confirm")).toBeVisible();
      out.approveDialog = (await page.getByTestId("approve-confirm").innerText()).replace(/\s+/g, " ").trim();
      await shot(page, info, `g1-1-${system}-approve-dialog`);
      await page.keyboard.press("Escape");
      if (await page.getByTestId("approve-confirm").isVisible()) await page.getByTestId("approve-confirm").getByRole("button", { name: /cancel|keep|not now/i }).first().click();
    }
    // The inspector's read-only words.
    if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
    await page.waitForTimeout(300);
    out.withInspector = (await harvest(page)).lines;
    out.authority = await readAuthority(page, projectDb(id));
    out.agents = await agents(page);
    await shot(page, info, `g1-1-${system}-agents`);
    out.versionsRecordUnchanged = JSON.stringify(JSON.parse((await stored(page, `${PREFIX}project.${id}.versions`))!).data.approved) === JSON.stringify([DEF()]);
    save(info, `g1-1-${system}`, out);
    // Governing: the status literal alone never produces a device-approval claim, and no agent may use it.
    const said = claims([out.galleryCard, out.opened, out.versionMenu, out.approval, out.technical, out.agents]);
    expect.soft(said).not.toMatch(CLAIM);
    expect.soft(approvalFact(out.approval)).not.toMatch(/=> Yes/);
    expect.soft(out.approval.eligible).toBe("false");
    expect.soft(out.agents.eligible).toEqual([]);
    expect.soft(out.approval.offered.withdraw).toBe(false);
    expect.soft(out.authority?.approvals ?? []).toEqual([]);
  });

  test(`R-G1-2 (${system}): approve for the A2UI version in use; the other version; withdraw; restore`, async ({ page }, info) => {
    const v = a2ui(info);
    const o = other(v);
    const out: Json = { system, a2ui: v, other: o };
    await start(page);
    const id = await newProject(page, `R G1-2 ${system}`, system);
    await seedRecords(page, id, { approved: [DEF()] });
    await openComposition(page, cid);
    out.approveDialog = await approveHere(page);
    out.afterApprove = await harvest(page);
    out.afterApproveMenu = await menu(page);
    await shot(page, info, `g1-2-${system}-approved`);
    out.authorityAfterApprove = await readAuthority(page, projectDb(id));
    out.agentsAfterApprove = await agents(page);
    // Agent simulation, where reachable.
    const tryIt = page.getByTestId(`agents-try-${cid}-1`);
    if (await tryIt.count()) { await tryIt.click(); await expect(page.getByTestId("agent-simulation")).toBeVisible(); await page.waitForTimeout(1500); out.simulation = (await page.getByTestId("agent-simulation").innerText()).replace(/\s+/g, " ").trim().slice(0, 500); }
    // The other A2UI version: approval for one protocol must not grant the other.
    await page.getByTestId("nav-compositions").click();
    await openComposition(page, cid);
    await switchTo(page, o);
    await openApproval(page);
    out.atOther = await harvest(page);
    out.atOtherMenu = await menu(page);
    await shot(page, info, `g1-2-${system}-other-version`);
    out.agentsAtOther = await agents(page);
    await page.getByTestId("nav-compositions").click();
    await openComposition(page, cid);
    await switchTo(page, v);
    // Withdraw the recorded approval.
    await openApproval(page);
    await page.getByTestId("withdraw").click();
    out.withdrawDialog = (await page.getByTestId("withdraw-confirm").innerText()).replace(/\s+/g, " ").trim();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible({ timeout: 20_000 });
    out.afterWithdraw = await harvest(page);
    out.afterWithdrawMenu = await menu(page);
    await shot(page, info, `g1-2-${system}-withdrawn`);
    out.authorityAfterWithdraw = await readAuthority(page, projectDb(id));
    await openApproval(page);
    await page.getByTestId("approval-withdrawn").getByTestId("restore").click();
    out.restoreDialog = (await page.getByTestId("restore-confirm").innerText()).replace(/\s+/g, " ").trim();
    await page.getByTestId("restore-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toHaveCount(0, { timeout: 30_000 });
    out.afterRestore = await harvest(page);
    out.authorityAfterRestore = await readAuthority(page, projectDb(id));
    save(info, `g1-2-${system}`, out);
    expect.soft(out.afterApprove.eligible).toBe("true");
    expect.soft(out.atOther.eligible).toBe("false");
    expect.soft(out.agentsAtOther.eligible).toEqual([]);
    expect.soft(out.afterWithdraw.eligible).toBe("false");
    expect.soft((out.authorityAfterApprove.approvals ?? []).map((a: Json) => a.protocol ?? a.messageVersion ?? a.a2ui)).toHaveLength(1);
  });

  test(`R-G1-3 (${system}): a withdrawal of a version that never held an approval entry (as main could record), then “Restore approval…”`, async ({ page }, info) => {
    const v = a2ui(info);
    const out: Json = { system, a2ui: v };
    await start(page);
    const id = await newProject(page, `R G1-3 ${system}`, system);
    await seedRecords(page, id, { approved: [DEF()] });
    await openComposition(page, cid);
    // The exact content hash, taken from a real approval; then the record is replaced by the one main's "Withdraw
    // approval…" wrote for a finalized version nobody had approved: one withdrawal at generation 1, no approvals.
    await approveHere(page);
    const real = await readAuthority(page, projectDb(id));
    const sha = real.approvals[0].compositionSha256;
    const historical = { version: 2, generation: 1, withdrawn: [{ composition: cid, version: 1, compositionSha256: sha, origin: "device", generation: 1, withdrawnAt: "2026-11-01T10:00:00.000Z" }], history: [] };
    await writeAuthority(page, projectDb(id), historical);
    out.seeded = historical;
    await reload(page);
    out.galleryCard = await openComposition(page, cid);
    out.opened = await harvest(page);
    out.menu = await menu(page);
    await openApproval(page);
    out.approval = await harvest(page);
    await shot(page, info, `g1-3-${system}-historical-withdrawal`);
    out.agents = await agents(page);
    await page.getByTestId("nav-compositions").click();
    await openComposition(page, cid);
    await openApproval(page);
    const restore = page.getByTestId("approval-withdrawn").getByTestId("restore");
    out.restoreOffered = (await restore.count()) > 0;
    if (out.restoreOffered) {
      out.restoreButton = (await restore.innerText()).trim();
      await restore.click();
      out.restoreDialog = (await page.getByTestId("restore-confirm").innerText()).replace(/\s+/g, " ").trim();
      await shot(page, info, `g1-3-${system}-restore-dialog`);
      await page.getByTestId("restore-confirm-button").click();
      await expect(page.getByTestId("approval-withdrawn")).toHaveCount(0, { timeout: 30_000 });
      out.afterRestore = await harvest(page);
      out.authorityAfterRestore = await readAuthority(page, projectDb(id));
      await switchTo(page, other(v));
      await openApproval(page);
      out.afterRestoreAtOther = await harvest(page);
    }
    save(info, `g1-3-${system}`, out);
    expect.soft(out.approval.eligible).toBe("false");
    expect.soft(out.agents.eligible).toEqual([]);
  });

  test(`R-G1-4 (${system}): authority that cannot be opened, and evidence that cannot be read — with a recorded withdrawal behind it`, async ({ page, context }, info) => {
    const v = a2ui(info);
    const out: Json = { system, a2ui: v };
    await start(page);
    const id = await newProject(page, `R G1-4 ${system}`, system);
    await seedRecords(page, id, { approved: [DEF()] });
    await openComposition(page, cid);
    await approveHere(page);
    await openApproval(page);
    await page.getByTestId("withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible({ timeout: 20_000 });
    const good = await readAuthority(page, projectDb(id));
    out.recordBehind = { approvals: (good.approvals ?? []).length, withdrawn: good.withdrawn.length, generation: good.generation };
    // (a) Unreadable evidence: the stored record is not in the expected form (blockAll).
    await writeAuthority(page, projectDb(id), { version: 3, note: "not a record this build understands" });
    await reload(page);
    out.unreadableGallery = await openComposition(page, cid);
    out.unreadable = await harvest(page);
    out.unreadableMenu = await menu(page);
    await openApproval(page);
    out.unreadableApproval = await harvest(page);
    await shot(page, info, `g1-4-${system}-unreadable-evidence`);
    out.unreadableAgents = await agents(page);
    out.unreadableRecordKept = await readAuthority(page, projectDb(id));
    // (b) Unavailable: the store cannot be opened at all, with the good record (a withdrawal) behind it.
    await writeAuthority(page, projectDb(id), good);
    await context.addInitScript((prefix) => {
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (this: IDBFactory, name: string, ...rest: any[]) {
        if (name.startsWith(`${prefix}project.`)) throw new DOMException("The operation is not supported.", "NotSupportedError");
        return (open as any).call(this, name, ...rest);
      };
    }, PREFIX);
    await reload(page);
    out.unavailableGallery = await openComposition(page, cid);
    out.unavailable = await harvest(page);
    out.unavailableMenu = await menu(page);
    await openApproval(page);
    out.unavailableApproval = await harvest(page);
    await shot(page, info, `g1-4-${system}-unavailable`);
    out.unavailableAgents = await agents(page);
    save(info, `g1-4-${system}`, out);
    for (const k of ["unreadableApproval", "unavailableApproval"]) {
      expect.soft(out[k].eligible, k).toBe("false");
      expect.soft(claims(out[k]), k).not.toMatch(CLAIM);
      expect.soft(approvalFact(out[k]), k).not.toMatch(/=> (Yes|Not for|Withdrawn)/);
      // A failed read is not proof of no approval, and not a person's withdrawal decision.
      expect.soft(out[k].status, k).not.toMatch(/not approved|withdrawn/i);
      expect.soft(out[k].offered.withdraw, k).toBe(false);
      expect.soft(out[k].offered.restore, k).toBe(false);
    }
    expect.soft(out.unreadableAgents.eligible).toEqual([]);
    expect.soft(out.unavailableAgents.eligible).toEqual([]);
  });
}

test("R-G1-5 (astryx): a finalized version that asks for a private value; then a new draft from finalized content", async ({ page }, info) => {
  const v = a2ui(info);
  const out: Json = { a2ui: v };
  await start(page);
  const id = await newProject(page, "R G1-5", "astryx");
  const defs = [sampleVersion("hotel-search", 1), sampleVersion("hotel-results", 1)];
  await seedRecords(page, id, { approved: defs });
  out.galleryCard = await openComposition(page, "hotel-search");
  out.opened = await harvest(page);
  out.menu = await menu(page);
  await openApproval(page);
  out.approval = await harvest(page);
  await shot(page, info, "g1-5-private-value");
  out.agents = await agents(page);
  // A new draft from the finalized content: the finalized version is unchanged, the draft is v2.
  await page.getByTestId("nav-compositions").click();
  await openComposition(page, "hotel-search");
  const before = await stored(page, `${PREFIX}project.${id}.versions`);
  const button = page.getByTestId("version-select");
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await page.getByTestId("version-create-draft").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  out.draft = await harvest(page);
  out.draftMenu = await menu(page);
  out.versionsRecordUnchangedByDraft = (await stored(page, `${PREFIX}project.${id}.versions`)) === before;
  out.draftsStored = JSON.parse((await stored(page, `${PREFIX}project.${id}.drafts`))!).data.drafts.map((d: Json) => `${d.id}@${d.version}:${d.status}`);
  if ((await page.getByTestId("composition-library").getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await shot(page, info, "g1-5-draft-from-finalized");
  save(info, "g1-5-private-and-draft", out);
  expect.soft(out.approval.eligible).toBe("false");
  expect.soft(out.approval.offered.approveProtocol).not.toBe("enabled");
  expect.soft(out.approval.offered.withdraw).toBe(false);
  expect.soft(out.versionsRecordUnchangedByDraft).toBe(true);
  expect.soft(out.draftsStored).toEqual(["hotel-search@2:draft"]);
});

test("R-G1-6 (astryx): an approval in one project is not an approval in another holding the same id, version and content", async ({ page }, info) => {
  const v = a2ui(info);
  const out: Json = { a2ui: v };
  await start(page);
  const a = await newProject(page, "R G1-6 A", "astryx");
  await seedRecords(page, a, { approved: [sampleVersion("hotel-results", 1)] });
  await openComposition(page, "hotel-results");
  await approveHere(page);
  out.projectA = { status: (await harvest(page)).status, authority: await readAuthority(page, projectDb(a)) };
  const b = await newProject(page, "R G1-6 B", "astryx");
  await seedRecords(page, b, { approved: [sampleVersion("hotel-results", 1)] });
  out.galleryCardB = await openComposition(page, "hotel-results");
  await openApproval(page);
  out.projectB = await harvest(page);
  out.projectBAuthority = await readAuthority(page, projectDb(b));
  out.projectBAgents = await agents(page);
  out.sampleAuthority = await readAuthority(page, "composer.experimental.workspace");
  save(info, "g1-6-two-projects", out);
  expect.soft(out.projectB.eligible).toBe("false");
  expect.soft(out.projectBAgents.eligible).toEqual([]);
  expect.soft(claims(out.projectB)).not.toMatch(CLAIM);
});
