/**
 * D1.3a acceptance (docs/repositioning/d1-publication/d13a/DESIGN.md, section 13): compositions that belong to a
 * project, made from scratch or from the project's own accepted Build blocks. Agent-free and local: every request to
 * /api is refused except the model list, which offers only the scripted Build, so no model, authority or server is
 * called.
 *
 * - AC47: Compositions is one of the project's destinations; the sample is Sample; no navigation is added.
 * - AC48: a project's compositions survive a rename and a reload, under its UUID.
 * - AC49: two projects and the sample share nothing, in storage or on screen.
 * - AC50: the sample's records, written before any project is used, stay byte-identical.
 * - AC51 to AC53: a shadcn/ui preference form and an Astryx form, from scratch: an honest incomplete draft, the
 *   project's own insert list with native and wireframe drawing said, an interaction on the canvas, an action shown
 *   and not run, passing checks, a reload.
 * - AC54: From a block offers the active project's accepted Build surface, and never another project's.
 * - AC55, AC56: approval, withdrawal and restoration in a project are this device's, bind that project's version, and
 *   leave another project's composition with the same id unaffected; no Playground, Agents, Send or Publish.
 * - AC57: a project never asks the local runner for anything.
 * - AC58: Delete states the count and removes the records; Duplicate says compositions are not copied; an Example
 *   says why it has none.
 * - AC60: New composition by keyboard, focus returned, no horizontal overflow, 44 px targets on a phone, the canvas
 *   at least 60% at 1280 with one panel open, and no axe finding.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page, Request } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { confirmApproval, createDraft, openFromBlock, openNewProject, openPublish, openSample, projectAction, showBuildOptions } from "./workspace";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const BLOCKS_ON = { enabled: true, references: ["shadcn", "astryx"], blocks: ["records-table", "auth-form", "guide-steps"] };
const PREFIX = "composer.experimental.workspace.";

/** Refuse every API request but the model list, which offers the scripted Build only. Returns every request made. */
async function start(page: Page, options: { blocks?: boolean } = {}): Promise<Request[]> {
  const requests: Request[] = [];
  page.on("request", (r) => requests.push(r));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) }));
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"], ...(options.blocks ? { blocks: BLOCKS_ON } : {}) }) }),
  );
  await page.addInitScript((v) => {
    if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v);
  }, DISMISSED);
  if (options.blocks) await page.addInitScript(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
  await page.goto("/");
  return requests;
}

/** Create a project on a packaged design system; it opens on Build. Returns its id. */
async function newProject(page: Page, name: string, source: "shadcn" | "astryx"): Promise<string> {
  await page.getByTestId("nav-projects").click();
  await openNewProject(page); // V4: the form is in the New project dialog
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  return projectId(page, name);
}

async function projectId(page: Page, name: string): Promise<string> {
  const id = await page.evaluate((n) => {
    const all = JSON.parse(localStorage.getItem("composer.projects.v1") ?? "[]") as Array<{ id: string; name: string }>;
    return all.filter((p) => p.name === n).at(-1)?.id ?? null;
  }, name);
  if (!id) throw new Error(`no project named ${name}`);
  return id;
}

/** Open a project from the hub. */
async function openProject(page: Page, id: string) {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId(`project-open-${id}`).click();
}

const lib = (page: Page) => page.getByTestId("composition-library");
const pill = (page: Page) => page.getByTestId("check-pill");
const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]').first();

async function compositions(page: Page) {
  await page.getByTestId("nav-compositions").click();
  await expect(lib(page)).toBeVisible();
  await expect(page.getByTestId("scope-label")).toHaveAttribute("data-scope", "project");
  // V1: the chip's scope label is the bar's in a project; the workspace says it is the project's, not the Sample's.
  await expect(lib(page)).toHaveAttribute("data-context", "project");
}

async function openList(page: Page) {
  if ((await lib(page).getAttribute("data-library")) === "open") return;
  // V4: a project's Compositions opens on its gallery while it has none (or when the gallery was last shown there); the
  // gallery is then the list, and holds New composition.
  // Wait for whichever the workspace shows once the project's list has loaded: the gallery, or the editor's opener.
  const gallery = page.getByTestId("composition-gallery");
  await expect(gallery.or(page.getByTestId("empty-open-list")).or(page.getByTestId("toggle-library")).first()).toBeVisible({ timeout: 30_000 });
  if (await gallery.isVisible()) return;
  // On a phone the inspector is a modal sheet (a new draft opens it on its checks): close it first.
  if ((await lib(page).getAttribute("data-layout")) === "narrow" && (await lib(page).getAttribute("data-inspector")) === "open") {
    await page.keyboard.press("Escape");
    await expect(lib(page)).toHaveAttribute("data-inspector", "closed");
  }
  // An empty project's canvas has no toolbar: its own button opens the list.
  const opener = page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library"));
  await expect(opener).toBeVisible({ timeout: 30_000 });
  await opener.click();
  await expect(lib(page)).toHaveAttribute("data-library", "open");
}

async function settled(page: Page) {
  await expect(pill(page)).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
}

/** New composition, through the form in the Compositions list. */
async function newComposition(page: Page, name: string, purpose: string) {
  await openList(page);
  await page.getByTestId("new-composition-open").click();
  await page.getByTestId("new-composition-name").fill(name);
  await page.getByTestId("new-composition-purpose").selectOption(purpose);
  await page.getByTestId("new-composition-create").click();
  await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
  await settled(page);
}

/** Insert a component through Structure's Add, at a tree key, inside or after it. */
async function insert(page: Page, at: string, position: "inside" | "after", component: string, label?: string) {
  await openList(page);
  await page.getByTestId("view-structure").click();
  await page.getByTestId(`structure-${at}`).click();
  await page.getByTestId("tt-add").click();
  await page.getByTestId(`tt-pos-${position}`).check();
  await page.getByTestId(`tt-component-${component}`).check();
  if (label !== undefined) await page.getByTestId("tt-label").fill(label);
  await page.getByTestId("tt-add-confirm").click();
  await expect(page.getByTestId("tt-error")).toHaveCount(0);
}

/** Run the draft's checks, through its primary action when it offers them. */
async function runChecks(page: Page) {
  const run = page.getByTestId("draft-run-checks");
  if (await run.count()) await run.first().click();
  await settled(page);
}

/** Every stored key, with its value. */
const storage = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!])));

/** The sample's own records: the unscoped workspace keys, less the two that say which workspace was last open. */
async function sampleRecords(page: Page) {
  const all = await storage(page);
  return Object.fromEntries(
    Object.entries(all).filter(([k]) => k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}project.`) && k !== `${PREFIX}view` && k !== `${PREFIX}context` && k !== `${PREFIX}onboarding`),
  );
}

test.describe("D1.3a: a project's own compositions", () => {
  test("AC47, AC51 to AC53, AC56: a shadcn/ui preference form from scratch, on the project's own catalog", async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Settings", "shadcn");

    // AC47: Compositions is one of the project's destinations, beside Build; the project's chip and Export stay; the
    // sample is Sample. V1: the Sample is reached from its own section on Projects, never from a project's bar (V1.10).
    await expect(page.getByTestId("nav-compositions")).toBeVisible();
    await expect(page.getByTestId("app-bar").getByTestId("nav-library")).toHaveCount(0);
    await page.getByTestId("nav-projects").click();
    await expect(page.getByTestId("projects-library-entry").getByRole("heading", { name: "Sample" })).toBeVisible();
    await expect(page.getByTestId("nav-library")).toHaveText("Open the Sample");
    await compositions(page);
    await expect(page.getByTestId("project-context")).toContainText("Settings");
    // V6a (criterion 18): Export is in the chip's details.
    await page.getByTestId("project-context").click();
    await expect(page.getByTestId("project-details").getByTestId("project-export")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("scope-label")).toHaveText("This device only");
    // AC56: no Playground, Agents, Send or Publish in a project.
    for (const id of ["seg-playground", "seg-agents", "seg-compositions"]) await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.getByTestId("project-empty")).toContainText("No compositions yet");
    // AC56: the project's Export does not carry its compositions, and the workspace says so.
    await expect(page.getByTestId("project-scope-note")).toContainText("The project’s Export does not include compositions or their approvals.");

    // AC60: the form opens with focus on the name, refuses an empty one in words, and Escape returns focus.
    await page.getByTestId("new-composition-open").click();
    await expect(page.getByTestId("new-composition-name")).toBeFocused();
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("new-composition-problem")).toHaveText("Give the composition a name.");
    await expect(page.getByTestId("new-composition-name")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("new-composition-open")).toBeFocused();
    // The purposes are shadcn/ui's own intents.
    await page.getByTestId("new-composition-open").click();
    const purposes = await page.getByTestId("new-composition-purpose").locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    expect(purposes).toContain("preference-settings");
    expect(purposes).not.toContain("data-collection");
    await page.getByTestId("new-composition-cancel").click();

    // AC51: draft v1, open on the canvas, checked.
    await newComposition(page, "Notification settings", "preference-settings");
    await expect(page.getByTestId("library-item-notification-settings")).toBeVisible();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(canvas(page)).toContainText("Notification settings");

    // AC52: the insert list is shadcn/ui's, and says how each is drawn, from the canvas's own registry.
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-start@1").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-inside").check();
    await expect(page.getByTestId("tt-drawn-shadcn-select")).toHaveAttribute("data-native", "true");
    await expect(page.getByTestId("tt-drawn-shadcn-select")).toHaveText("Drawn by shadcn/ui");
    // C5a (docs/repositioning/d1-publication/c5/C5-RECORD.md): the experimental workspace draws the switch natively.
    // Was: "Drawn as a wireframe". The default build's registry is unchanged (app/c5-isolation.test.ts).
    await expect(page.getByTestId("tt-drawn-shadcn-switch")).toHaveAttribute("data-native", "true");
    await expect(page.getByTestId("tt-drawn-shadcn-switch")).toHaveText("Drawn by shadcn/ui");
    for (const astryx of ["text", "text-input", "selectable-card"]) await expect(page.getByTestId(`tt-component-${astryx}`)).toHaveCount(0);
    await page.keyboard.press("Escape");

    // AC53: a select, a switch, and a button whose action is shown and not run. C5b: the select and the switch are
    // shown as designed, because no action carries their value (C5.md, rule 2 as corrected).
    await insert(page, "start@1", "inside", "shadcn-select", "How often");
    await insert(page, "start@1", "inside", "shadcn-switch", "Email me a summary");
    await insert(page, "start@", "inside", "card-footer", "Send a test email");
    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    // shadcn/ui's emitter folds a card's header, content and footer into the card, so the canvas cannot be mapped back
    // to the template: the inspector does not claim the footer, drawn on the canvas, is missing from it, and Select
    // says nothing can be selected.
    await page.getByTestId("structure-start@2").click();
    await expect(page.getByTestId("element-title")).toContainText("Card footer");
    await expect(page.getByTestId("element-unavailable")).toHaveCount(0);
    await expect(page.getByTestId("select-mode")).toBeDisabled();
    const select = canvas(page).getByRole("combobox");
    await expect(select).toBeVisible();
    // Was: choosing "Weekly" changed it. Now it keeps the state the design gives it, and says why
    // (e2e/composer-c5.spec.ts has the full check).
    const before = await select.inputValue();
    await select.selectOption("Weekly");
    await expect(select).toHaveValue(before);
    await expect(select).toHaveAttribute("aria-readonly", "true");
    await canvas(page).getByRole("button", { name: "Send a test email" }).click();
    await expect(page.getByTestId("action-note")).toContainText("Preview only");
    await expect(page.getByTestId("action-note")).toContainText("Send a test email");

    // Every record is the project's.
    const id = await projectId(page, "Settings");
    const keys = Object.keys(await storage(page)).filter((k) => k.includes("notification") || k.startsWith(`${PREFIX}project.`));
    for (const key of keys) expect(key.startsWith(`${PREFIX}project.${id}.`), key).toBe(true);

    // AC51: it survives a reload, and the project reopens on its Compositions.
    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    await expect(canvas(page)).toContainText("Notification settings");
    await expect(canvas(page).getByRole("button", { name: "Send a test email" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("AC51, AC53: an Astryx form starts honestly incomplete, says what it lacks, and works once it has it", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Onboarding", "astryx");
    await compositions(page);
    await newComposition(page, "Newsletter sign-up", "data-collection");
    // The blank data-collection screen is refused by the design system's own rule, which the canvas states.
    await expect(pill(page)).toHaveAttribute("data-state", "refused");
    await expect(page.getByTestId("refusal-rationale")).toContainText("a data-collection surface carries at least one input and an explicit action");
    // What it lacks is in its structure, not its data, and the canvas does not send the designer to the data alone.
    await expect(page.getByTestId("refusal")).toContainText("Not shown: it breaks a design rule");
    await expect(page.getByTestId("refusal")).toContainText("add what the rule asks for in Structure");
    // V4.0 (C3): the toolbar says the draft fails and offers to show what fails, where each failing example says what to
    // do; the Inspector's foot, which said it a fourth time, is gone.
    await expect(page.getByTestId("version-status")).toHaveText("Draft · 1 example fails");
    await expect(page.getByTestId("draft-show-fails")).toHaveAttribute("data-primary", "true");
    await expect(page.locator('[data-testid^="check-why-"]')).toHaveCount(1);

    // The Astryx list: never a shadcn/ui component.
    await page.getByTestId("view-structure").click();
    await page.getByTestId("structure-start@").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-inside").check();
    for (const shadcn of ["shadcn-switch", "shadcn-select", "card-footer", "separator"]) await expect(page.getByTestId(`tt-component-${shadcn}`)).toHaveCount(0);
    await expect(page.getByTestId("tt-drawn-text-input")).toHaveAttribute("data-native", "true");
    await page.keyboard.press("Escape");

    await insert(page, "start@", "inside", "text-input", "Email");
    await insert(page, "start@", "inside", "button", "Subscribe");
    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    const field = canvas(page).getByRole("textbox", { name: "Email" });
    await field.fill("ada@example.com");
    await expect(field).toHaveValue("ada@example.com");
    await canvas(page).getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByTestId("action-note")).toContainText("Preview only");

    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(canvas(page).getByRole("textbox", { name: "Email" })).toBeVisible();
  });

  test("AC48, AC49, AC55: two projects share nothing; approval binds the project's own version; a rename keeps everything", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const a = await newProject(page, "Billing", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    // A second with the same name gets the next id; nothing is overwritten.
    await newComposition(page, "Notification settings", "preference-settings");
    await expect(page.getByTestId("library-item-notification-settings")).toBeVisible();
    await expect(page.getByTestId("library-item-notification-settings-2")).toBeVisible();

    // AC55, AC56: approve v1 of the first, on this device.
    await page.getByTestId("library-item-notification-settings").click();
    await settled(page);
    await page.locator('[data-primary="true"]').click();
    await expect(page.getByTestId("approve-confirm")).toContainText(/this device/i);
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    // AC56: a device approval goes nowhere, and says so. V3.4: a project has no Publish tab; the same note is in the
    // Approval section, in Checks, reached from the status.
    await expect(page.getByTestId("tab-publish")).toHaveCount(0);
    await openPublish(page);
    await expect(page.getByTestId("approval-section").getByTestId("project-approval-note")).toContainText("Nothing sends it to a server or an agent");
    await expect(page.getByTestId("approval-section").getByRole("button", { name: /send for review|publish/i })).toHaveCount(0);

    // AC49: a second project on the same design system starts empty, and a composition with the same id there is its own.
    const b = await newProject(page, "Support", "shadcn");
    await compositions(page);
    await expect(page.getByTestId("project-empty")).toBeVisible();
    await expect(page.getByTestId("library-item-notification-settings")).toHaveCount(0);
    await newComposition(page, "Notification settings", "preference-settings");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    await expect(page.getByTestId("library-item-notification-settings-2")).toHaveCount(0);

    // The sample has none of them.
    await openSample(page);
    await settled(page);
    await openList(page);
    await expect(page.getByTestId("scope-label")).not.toHaveAttribute("data-scope", "project");
    for (const id of ["notification-settings", "notification-settings-2"]) await expect(page.getByTestId(`library-item-${id}`)).toHaveCount(0);

    // Storage: each project's records under its own id, nothing of either in the other's or the sample's.
    const all = await storage(page);
    const ofA = Object.keys(all).filter((k) => k.startsWith(`${PREFIX}project.${a}.`));
    const ofB = Object.keys(all).filter((k) => k.startsWith(`${PREFIX}project.${b}.`));
    expect(ofA.length).toBeGreaterThan(0);
    expect(ofB.length).toBeGreaterThan(0);
    expect(JSON.parse(all[`${PREFIX}project.${a}.versions`]!).data.approved.map((c: { id: string }) => c.id)).toEqual(["notification-settings"]);
    expect(all[`${PREFIX}project.${b}.versions`] === undefined || JSON.parse(all[`${PREFIX}project.${b}.versions`]!).data.approved.length === 0).toBe(true);
    for (const [k, v] of Object.entries(await sampleRecords(page))) expect(v.includes("notification-settings"), k).toBe(false);

    // AC48: rename the first, reload, and everything is there, unchanged.
    const before = Object.fromEntries(ofA.map((k) => [k, all[k]]));
    await page.getByTestId("nav-projects").click();
    await projectAction(page, a, "rename"); // V4: through the card's menu
    await page.getByTestId(`project-rename-input-${a}`).fill("Billing and invoices");
    await page.getByTestId(`project-rename-input-${a}`).press("Enter");
    await expect(page.getByTestId(`project-${a}`)).toContainText("Billing and invoices");
    await page.reload();
    await openProject(page, a);
    await compositions(page);
    await settled(page);
    await openList(page);
    await expect(page.getByTestId("library-item-notification-settings")).toBeVisible();
    await expect(page.getByTestId("library-item-notification-settings-2")).toBeVisible();
    const after = await storage(page);
    // The work: drafts, versions approved on this device, withdrawals and promotions. (The library record is which
    // composition and panel were last on screen, and changes as the designer looks around.)
    for (const [k, v] of Object.entries(before)) if (!k.endsWith(".library")) expect(after[k], k).toBe(v);
    expect(Object.keys(before).some((k) => k.endsWith(".drafts"))).toBe(true);
    expect(Object.keys(before).some((k) => k.endsWith(".versions"))).toBe(true);
    await page.getByTestId("library-item-notification-settings").click();
    await settled(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
  });

  test("AC50, AC58: the sample's records stay byte-identical; Delete states and removes; Duplicate copies none; an Example says why", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    // The sample's own work, as a designer leaves it: a draft of Hotel results.
    await openSample(page);
    await settled(page);
    await createDraft(page);
    const legacy = await sampleRecords(page);
    expect(Object.keys(legacy)).toContain(`${PREFIX}drafts`);

    const id = await newProject(page, "Field notes", "astryx");
    await compositions(page);
    await newComposition(page, "Site visit", "data-collection");
    await newComposition(page, "Visit summary", "data-collection");
    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    expect(await sampleRecords(page)).toEqual(legacy);

    // Duplicate says compositions are not copied, and the copy has none.
    await page.getByTestId("nav-projects").click();
    await projectAction(page, id, "duplicate"); // V4: through the card's menu
    // V6a (criterion 17): a confirmation is a toast.
    await expect(page.getByTestId("toast")).toContainText("the copy starts with none");

    // Delete states how many compositions go, and removes every record after the project.
    await page.getByTestId("nav-projects").click();
    // V4: through the card's menu, then a dialog that says what goes.
    await projectAction(page, id, "delete");
    await expect(page.getByTestId("project-remove-dialog")).toContainText("2 compositions on this device go too.");
    await expect(page.getByTestId(`project-delete-confirm-${id}`)).toHaveAttribute("data-compositions", "2");
    await page.getByTestId(`project-delete-confirm-${id}`).click();
    await expect(page.getByTestId(`project-${id}`)).toHaveCount(0);
    await expect.poll(async () => Object.keys(await storage(page)).filter((k) => k.includes(id))).toEqual([]);
    expect(await sampleRecords(page)).toEqual(legacy);

    // An Example is not kept, so it has no compositions, and says so.
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("example-open-shadcn").click();
    await page.getByTestId("nav-compositions").click();
    await expect(page.getByTestId("compositions-unavailable")).toHaveAttribute("data-reason", "example");
    await expect(page.getByTestId("compositions-duplicate")).toBeVisible();
    expect(await sampleRecords(page)).toEqual(legacy);
  });

  test("AC54: From a block offers the project's own accepted Build surface, and never another project's", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    const id = await newProject(page, "Account", "shadcn");
    await page.getByTestId("build-model").selectOption("scripted");
    await showBuildOptions(page); // V4: Build's settings are behind Options
    await page.getByTestId("build-intent").selectOption("structured-input");
    await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("build-accepted-1")).toBeVisible();

    await compositions(page);
    // V4: the empty gallery says where a composition can start, and From a block is New composition's, a dialog.
    await expect(page.getByTestId("project-empty")).toContainText("or from a block you accepted in Build");
    await openFromBlock(page);
    const list = page.getByTestId("accepted-list");
    await expect(list).toBeVisible({ timeout: 20_000 });
    await expect(list).toContainText(/Made with the .+ block, v1/);
    await list.locator('[data-testid^="promote-accepted-"]').first().click();
    await expect(page.getByTestId("promote-confirm")).toContainText("the first being what you accepted in Build");
    await page.getByTestId("promote-confirm-button").click();
    await settled(page);
    // A draft, not approved, with what was accepted as its first example and the block's actions still to resolve.
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    const all = await storage(page);
    const promotions = JSON.parse(all[`${PREFIX}project.${id}.promotions`]!).data.promoted;
    expect(promotions).toHaveLength(1);
    expect(promotions[0]).toMatchObject({ block: "auth-form", version: 1, reference: "shadcn/ui", source: { surface: expect.any(String), expansionDigest: expect.stringMatching(/^[0-9a-f]{64}$/) } });
    const drafts = JSON.parse(all[`${PREFIX}project.${id}.drafts`]!).data.drafts;
    expect(drafts[0].scenarios[0]).toMatchObject({ id: "as-accepted-in-build", title: "As accepted in Build" });
    expect(all[`${PREFIX}project.${id}.versions`] === undefined || JSON.parse(all[`${PREFIX}project.${id}.versions`]!).data.approved.length === 0).toBe(true);
    expect(all[`${PREFIX}promotions`]).toBeUndefined();

    // Another project on the same design system offers nothing.
    await newProject(page, "Other", "shadcn");
    await compositions(page);
    await expect(page.getByTestId("project-empty")).toBeVisible({ timeout: 20_000 });
    // V4: its From a block has nothing to offer, and says where blocks come from.
    await openFromBlock(page);
    await expect(page.getByTestId("from-block-empty")).toBeVisible();
    await expect(page.getByTestId("accepted-list")).toHaveCount(0);
  });

  test("AC57: a project's compositions ask nothing of the network beyond the page and the model list", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const requests = await start(page);
    await newProject(page, "Quiet", "astryx");
    const from = requests.length;
    await compositions(page);
    await newComposition(page, "Newsletter sign-up", "data-collection");
    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    const origin = new URL(page.url()).origin;
    // The one request the shell makes on every load, in every build (app/agent-client.ts probeAgent): is a local
    // repository agent running? It is not the synthetic runner, which the deployable artifact does not contain.
    const shellProbe = (r: Request) => r.method() === "GET" && r.url() === "http://localhost:8787/";
    const away = requests.slice(from).filter((r) => {
      const u = new URL(r.url());
      return !shellProbe(r) && (u.origin !== origin || (u.pathname.startsWith("/api/") && u.pathname !== "/api/models"));
    });
    expect(away.map((r) => `${r.method()} ${r.url()}`)).toEqual([]);
    // No connected workspace, and no record of one.
    await expect(page.getByTestId("scope-label")).not.toHaveAttribute("data-scope", "local-runner");
    const keys = Object.keys(await storage(page));
    expect(keys.filter((k) => /runner|connected|authority/i.test(k))).toEqual([]);
  });
});

/** The stored draft of a composition in a project. */
async function storedDraft(page: Page, projectId: string, id: string) {
  const raw = await page.evaluate((k) => localStorage.getItem(k), `${PREFIX}project.${projectId}.drafts`);
  return (JSON.parse(raw!).data.drafts as Array<Record<string, any>>).find((d) => d.id === id)!;
}

/** Open the States editor for the composition on the canvas. */
async function states(page: Page) {
  await openList(page);
  await page.getByTestId("view-structure").click();
  if ((await lib(page).getAttribute("data-inspector")) !== "open") await page.getByTestId("toggle-inspector").click();
  await page.getByTestId("edit-states").click();
  await expect(page.getByTestId("states-editor")).toBeVisible();
}

test.describe("D1.3a remediation, condition 1: the first draft is never a dead end", () => {
  test("shadcn/ui: no purpose is preselected, the two it cannot complete say why, and a destructive draft can be re-purposed", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const project = await newProject(page, "Members", "shadcn");
    await compositions(page);
    await openList(page);
    await page.getByTestId("new-composition-open").click();
    const purpose = page.getByTestId("new-composition-purpose");
    // Nothing is chosen for the designer.
    await expect(purpose).toHaveValue("");
    await expect(page.getByTestId("new-composition-purpose-hint")).toHaveText("It decides which design rules check the screen.");
    // The two purposes shadcn/ui's insert list cannot complete are listed, unavailable, with what they need.
    const unavailable = purpose.locator("option:disabled:not([value=''])");
    await expect(unavailable).toHaveText(["Destructive action — needs an alert dialog", "Record collection — needs a table"]);
    await expect(purpose.locator("optgroup")).toHaveAttribute("label", "Can’t be completed here yet");
    // Create, with a name and no purpose, says what is missing, and returns focus to the choice.
    await page.getByTestId("new-composition-name").fill("Remove a member");
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("new-composition-problem")).toHaveText("Choose what its first screen is for.");
    await expect(purpose).toBeFocused();
    // By keyboard: the first purpose that can be completed, then the one after it; the line under it follows.
    await page.keyboard.press("ArrowDown");
    await expect(purpose).toHaveValue("structured-input");
    await expect(page.getByTestId("new-composition-problem")).toHaveCount(0);
    await expect(page.getByTestId("new-composition-purpose-hint")).toHaveText(/^The requested UI collects structured values and commits them on an explicit action/);
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
    await settled(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");

    // A draft made before this correction, judged as Destructive action, is refused and cannot be completed here.
    const stored = await storedDraft(page, project, "remove-a-member");
    expect(stored.states[0].purpose).toBe("structured-input");
    await page.evaluate(
      ([k]) => {
        const r = JSON.parse(localStorage.getItem(k!)!);
        r.data.drafts.find((d: { id: string }) => d.id === "remove-a-member").states[0].purpose = "destructive-action";
        localStorage.setItem(k!, JSON.stringify(r));
      },
      [`${PREFIX}project.${project}.drafts`],
    );
    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    await expect(pill(page)).toHaveAttribute("data-state", "refused");

    // The state's Purpose applies the change: the designer changes course without discarding the draft.
    await states(page);
    const control = page.getByTestId("state-purpose");
    await expect(control).toHaveValue("destructive-action");
    // Its current purpose stays listed; the other it cannot complete is not offered.
    await expect(control.locator('option[value="destructive-action"]')).toBeEnabled();
    await expect(control.locator('option[value="record-collection"]')).toBeDisabled();
    await control.selectOption("structured-input");
    await expect(control).toHaveValue("structured-input");
    await expect(page.getByTestId("state-applied")).toContainText("Now judged as structured input.");
    await expect.poll(async () => (await storedDraft(page, project, "remove-a-member")).states[0].purpose).toBe("structured-input");
    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    // The same draft: nothing was discarded or made again.
    expect((await storedDraft(page, project, "remove-a-member")).name).toBe("Remove a member");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft");
    expect(errors).toEqual([]);
  });

  test("Astryx: a chosen purpose says what it needs, the rule still refuses until it has it, and the purpose can change and change back", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const project = await newProject(page, "Onboarding", "astryx");
    await compositions(page);
    await openList(page);
    await page.getByTestId("new-composition-open").click();
    const purpose = page.getByTestId("new-composition-purpose");
    await expect(purpose).toHaveValue("");
    await expect(purpose.locator("option:disabled:not([value=''])")).toHaveText(["Record collection — needs a table", "Transactional review — needs a list"]);
    // Destructive action is offered, but not chosen; choosing it says what its rule asks for.
    await purpose.selectOption("destructive-action");
    await expect(page.getByTestId("new-composition-purpose-hint")).toContainText("Needs a confirmation dialog.");
    await purpose.selectOption("data-collection");
    await expect(page.getByTestId("new-composition-purpose-hint")).toContainText("Needs a text field and a button.");
    await page.getByTestId("new-composition-name").fill("Newsletter sign-up");
    await page.getByTestId("new-composition-create").click();
    await expect(page.getByTestId("new-composition-form")).toHaveCount(0);
    await settled(page);
    // The rule is not relaxed: the blank data-collection screen is refused.
    await expect(pill(page)).toHaveAttribute("data-state", "refused");

    // Changing course keeps the draft: Scheduling asks for no particular component, so the same draft passes.
    await states(page);
    const control = page.getByTestId("state-purpose");
    await control.focus();
    await control.selectOption({ label: "Scheduling" });
    await expect(control).toHaveValue("scheduling");
    await expect.poll(async () => (await storedDraft(page, project, "newsletter-sign-up")).states[0].purpose).toBe("scheduling");
    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    // And back: the rule judges it again, in its own words.
    await control.selectOption("data-collection");
    await expect.poll(async () => (await storedDraft(page, project, "newsletter-sign-up")).states[0].purpose).toBe("data-collection");
    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "refused");
    await expect(page.getByTestId("refusal-rationale")).toContainText("a data-collection surface carries at least one input and an explicit action");
    expect(errors).toEqual([]);
  });
});

test.describe("D1.3a remediation, conditions 2 and 3: a shadcn/ui promotion", () => {
  test("the report fits with its heading, counts and Promote in view; “Remove them” removes the provider buttons inside their branch", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { blocks: true });
    const project = await newProject(page, "Account", "shadcn");
    await page.getByTestId("build-model").selectOption("scripted");
    await showBuildOptions(page); // V4: Build's settings are behind Options
    await page.getByTestId("build-intent").selectOption("structured-input");
    await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("build-accepted-1")).toBeVisible();
    await compositions(page);
    await openFromBlock(page); // V4: From a block is New composition's, a dialog
    await expect(page.getByTestId("accepted-list")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("accepted-list").locator('[data-testid^="promote-accepted-"]').first().click();

    // Condition 3: the heading, what is to resolve, what is not carried (count and kind) and Promote, all in view.
    const confirm = page.getByTestId("promote-confirm");
    await expect(confirm.locator(".cl-bar__title")).toBeInViewport();
    await expect(page.getByTestId("promote-to-resolve")).toHaveText(/^\d+ things? to resolve before it can be approved\.$/);
    await expect(page.getByTestId("promote-not-carried")).toHaveText("Not carried: 4 checks between fields");
    await expect(page.getByTestId("promote-confirm-button")).toBeInViewport();
    // The detail is one step in, and nothing of it is lost.
    await expect(page.getByTestId("promote-details")).toHaveJSProperty("open", false);
    await expect(page.getByTestId("promote-not-carried-detail")).toBeHidden();
    await page.getByTestId("promote-details").locator("summary").click();
    await expect(page.getByTestId("promote-not-carried-detail")).toContainText("Compositions cannot declare checks between fields yet, so data that breaks them is not refused.");
    await page.getByTestId("promote-confirm-button").click();
    await settled(page);

    // Condition 2: "Remove them" removes the provider buttons, repeated inside the footer's "Shown when" branch.
    // V4.0 (C3): "Review them" was the Inspector foot's; the toolbar's next step opens the same review.
    await page.getByTestId("draft-resolve").click();
    const remove = page.getByTestId("promotion-remove-repeat-providers");
    await expect(remove).toBeVisible();
    await remove.click();
    await expect(page.getByTestId("promotion-status")).toContainText("Removed the part repeated for each item in");
    await expect(page.getByTestId("promotion-status")).toHaveClass(/cl-ok/);
    await expect(remove).toHaveCount(0);
    const draft = await storedDraft(page, project, "auth-form");
    const template = JSON.stringify(draft.states[0].template);
    expect(template).not.toContain('"$each":"providers"');
    expect(template).toContain('"$if":"providers"');
    // Condition 4: once the checks start, "the checks need to run again" is no longer said.
    await expect(page.getByTestId("promotion-status")).toContainText("The checks need to run again.");
    // V4.0 (C3): while parts from the block are left to resolve, that is the toolbar's next step; the checks are in More.
    await expect(page.getByTestId("draft-resolve")).toHaveAttribute("data-primary", "true");
    await page.getByTestId("more-tools").click();
    await page.getByTestId("run-checks-again").click();
    await settled(page);
    await expect(page.getByTestId("promotion-status")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe("D1.3a remediation, condition 4: two statements made true", () => {
  test("an edit's “checks need to run again” goes when a check starts; a project's approval never mentions a Playground", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Settings", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    // An edit says the checks must run again; once they run and pass, that is no longer said beside the pass.
    await insert(page, "start@1", "inside", "separator");
    await expect(page.getByTestId("tt-status")).toContainText("The checks need to run again.");
    await states(page);
    await page.getByTestId("state-title-input").fill("Preferences");
    await page.getByTestId("state-title-apply").click();
    await expect(page.getByTestId("state-applied")).toContainText("The checks need to run again.");
    await page.getByTestId("draft-run-checks").click();
    await settled(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass");
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(page.getByTestId("tt-status")).toHaveCount(0);
    await expect(page.getByTestId("state-applied")).toHaveCount(0);
    await expect(page.getByText("The checks need to run again.")).toHaveCount(0);

    // Approval in a project: on this device, for this project; no Playground is named, because a project has none.
    await page.getByTestId("draft-approve").click();
    const dialog = page.getByTestId("approve-confirm");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Recorded on this device only");
    await expect(dialog).toContainText("It stays in this browser, for this project.");
    await expect(dialog).not.toContainText("Playground");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test.describe("D1.3a remediation, condition 5: shadcn/ui text, edited in place", () => {
  test("a label, an option, an alert's text and a button's label change on the canvas, keep their ids, and survive a reload", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const project = await newProject(page, "Settings", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    await insert(page, "start@1", "inside", "shadcn-select", "How often");
    await insert(page, "start@1", "inside", "shadcn-switch", "Email me a summary");
    await insert(page, "start@1", "inside", "alert", "Saved on this device only");
    await insert(page, "start@", "inside", "card-footer", "Save preferences");
    const before = await storedDraft(page, project, "notification-settings");

    /** Select an element in Structure and set its text through the inspector. */
    async function setText(key: string, label: string, value: string) {
      await page.getByTestId(`structure-${key}`).click();
      const editor = page.getByTestId("content-text");
      await expect(editor.locator("legend")).toHaveText(label);
      await page.getByTestId("content-text-text-0").fill(value);
      await page.getByTestId("content-text-apply").click();
      await expect(page.getByTestId("content-applied")).toBeVisible();
    }
    await setText("start@1.1.0", "Label", "Weekly digest");
    await setText("start@1.0.1.1.2", "Option", "Quarterly");
    // An option shows fixed text only: no field can be added to it.
    await expect(page.getByTestId("content-text-add-field")).toHaveCount(0);
    await setText("start@1.2.1", "Text", "Nothing leaves this browser.");
    await setText("#save-preferences", "Label", "Save my choices");

    // Another option, beside an option.
    await page.getByTestId("structure-start@1.0.1.1.2").click();
    await page.getByTestId("tt-add").click();
    await page.getByTestId("tt-pos-after").check();
    await page.getByTestId("tt-component-select-option").check();
    await expect(page.getByTestId("tt-drawn-select-option")).toHaveText("Drawn by shadcn/ui");
    await page.getByTestId("tt-label").fill("Yearly");
    await page.getByTestId("tt-add-confirm").click();
    await expect(page.getByTestId("tt-error")).toHaveCount(0);

    await runChecks(page);
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    const surface = canvas(page);
    await expect(surface).toContainText("Weekly digest");
    await expect(surface).not.toContainText("Email me a summary");
    await expect(surface).toContainText("Nothing leaves this browser.");
    await expect(surface.getByRole("button", { name: "Save my choices" })).toBeVisible();
    const options = await surface.getByRole("combobox").locator("option").allTextContents();
    expect(options).toEqual(expect.arrayContaining(["Daily", "Weekly", "Quarterly", "Yearly"]));
    expect(options).not.toContain("Monthly");

    // Ids, the button's action and the heading's binding are as they were.
    const after = await storedDraft(page, project, "notification-settings");
    const ids = (d: Record<string, any>) => JSON.stringify(d.states[0].template).match(/"id":"[^"]+"/g);
    expect(ids(after)).toEqual(ids(before));
    expect(after.actions).toEqual(before.actions);
    expect(JSON.stringify(after.states[0].template)).toContain('"text":{"$prop":"title"}');

    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    await expect(canvas(page)).toContainText("Weekly digest");
    await expect(canvas(page).getByRole("button", { name: "Save my choices" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("D1.3a remediation, condition 6: the shadcn/ui canvas legible under either workspace appearance", () => {
  async function contrast(page: Page) {
    const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).include('[data-project-canvas="composer"]').analyze();
    return {
      violations: axe.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")}: ${n.any.map((a) => a.message).join(" ")}`)),
      undetermined: axe.incomplete.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")}: ${n.any.map((a) => a.message).join(" ")}`)),
      checked: axe.passes.flatMap((v) => v.nodes).length,
      /** The lowest ratio measured on a wireframe's own text. */
      lowest: Math.min(
        ...axe.passes
          .flatMap((v) => v.nodes)
          .filter((n) => n.target.join(" ").includes("wire"))
          .map((n) => Number((n.any[0]?.data as { contrastRatio?: number } | undefined)?.contrastRatio)),
      ),
    };
  }

  /** The design system's own colours on the canvas: each native part's text and border colour. */
  const nativeColours = (page: Page) =>
    canvas(page).evaluate((frame) => [...frame.querySelectorAll("[data-slot], [data-slot] *, label")].map((el) => `${el.getAttribute("data-slot") ?? el.tagName}:${getComputedStyle(el).color}:${getComputedStyle(el).borderTopColor}:${getComputedStyle(el).backgroundColor}`));

  // C5a (docs/repositioning/d1-publication/c5/C5-RECORD.md): this condition's form was its wireframes (a text area, a
  // checkbox, a switch and a separator). The experimental workspace now draws all four natively, so the same form is
  // checked as native controls: legible under a dark and a light workspace, in the design system's colours either way.
  // Was: at least 3 [data-wireframe] and the lowest wireframe contrast. The wireframes that remain (catalog groups B
  // and later) keep that check, beside native controls, in e2e/composer-c5.spec.ts.
  test("a form with a text area, checkbox, switch and separator, drawn natively since C5a, has no contrast finding, under a dark and a light workspace alike", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await newProject(page, "Leave", "shadcn");
    await compositions(page);
    await newComposition(page, "Leave request", "preference-settings");
    await insert(page, "start@1", "inside", "shadcn-textarea", "Reason for leave");
    await insert(page, "start@1", "inside", "shadcn-checkbox", "I have told my team");
    await insert(page, "start@1", "inside", "shadcn-switch", "Half day");
    await insert(page, "start@1", "inside", "separator");
    await runChecks(page);
    await expect(canvas(page).locator("[data-wireframe]")).toHaveCount(0);
    const shown = canvas(page).locator('[data-presentation="shown"]');
    expect(await shown.count()).toBeGreaterThanOrEqual(3);
    await expect(canvas(page).locator('[data-slot="separator"]')).toHaveCount(1);
    for (const label of ["Reason for leave", "I have told my team", "Half day"]) await expect(canvas(page)).toContainText(label);

    const dark = await contrast(page);
    expect(dark.violations).toEqual([]);
    expect(dark.undetermined).toEqual([]);
    expect(dark.checked).toBeGreaterThan(0);
    const darkColours = await nativeColours(page);
    expect(darkColours.length).toBeGreaterThan(4);

    // The workspace's appearance is Composer's chrome; the canvas, its controls included, is the design system's.
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("theme-neutral-light").click();
    await expect(page.getByTestId("appearance-status")).toHaveAttribute("data-ok", "true");
    await compositions(page);
    await settled(page);
    await expect(shown.first()).toBeVisible();
    const light = await contrast(page);
    expect(light.violations).toEqual([]);
    expect(light.undetermined).toEqual([]);
    expect(await nativeColours(page)).toEqual(darkColours);
  });
});

test.describe("D1.3a: responsive and accessible (AC60)", () => {
  for (const [w, h] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [390, 844],
  ] as const) {
    test(`${w} px: the header, New composition and the list, without overflow, and axe-clean`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: h });
      await start(page);
      await newProject(page, "Settings", "shadcn");
      await compositions(page);
      await newComposition(page, "Notification settings", "preference-settings");
      await openList(page);
      await page.getByTestId("new-composition-open").click();
      await expect(page.getByTestId("new-composition-name")).toBeFocused();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      if (w === 390) {
        for (const id of ["new-composition-create", "new-composition-cancel", "new-composition-name", "new-composition-purpose"]) {
          const box = (await page.getByTestId(id).boundingBox())!;
          expect(box.height, id).toBeGreaterThanOrEqual(44);
        }
      }
      const axe = await new AxeBuilder({ page }).withTags(TAGS).include('[data-testid="composition-library"]').analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("new-composition-open")).toBeFocused();
      if (w === 1280) {
        // D1.1a's share: the canvas keeps at least 60% with one panel open.
        const share = await page.evaluate(() => document.querySelector(".cl-canvas")!.getBoundingClientRect().width / window.innerWidth);
        expect(share).toBeGreaterThanOrEqual(0.6);
      }
      const header = await page.evaluate(() => document.querySelector(".af-top")!.scrollWidth - document.querySelector(".af-top")!.clientWidth);
      expect(header).toBeLessThanOrEqual(0);
    });
  }

  test("390 px: From a block, without overflow, with 44 px targets, and axe-clean", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, { blocks: true });
    await newProject(page, "Account", "shadcn");
    await page.getByTestId("build-model").selectOption("scripted");
    await showBuildOptions(page); // V4: Build's settings are behind Options
    await page.getByTestId("build-intent").selectOption("structured-input");
    await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
    await page.getByTestId("build-run").click();
    await expect(page.getByTestId("build-gate-summary-1")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("build-accept-1").click();
    await expect(page.getByTestId("build-accepted-1")).toBeVisible();
    await compositions(page);
    // An empty project on a phone: V4: its Compositions is the gallery, whose New composition is one tap away, and
    // closing the dialog returns focus there.
    const show = page.getByTestId("composition-gallery").getByTestId("new-composition-open");
    await expect(show).toBeVisible();
    expect((await show.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await show.click();
    await page.getByTestId("new-composition-tab-block").click();
    await expect(page.getByTestId("accepted-list")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(show).toBeFocused();
    await show.click();
    await page.getByTestId("new-composition-tab-block").click();
    const promote = page.getByTestId("accepted-list").locator('[data-testid^="promote-accepted-"]').first();
    await expect(promote).toBeVisible({ timeout: 20_000 });
    expect((await promote.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await promote.click();
    await expect(page.getByTestId("promote-confirm")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect((await page.getByTestId("promote-confirm-button").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const axe = await new AxeBuilder({ page }).withTags(TAGS).include("dialog[open]").analyze(); // V4: the dialog
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

test.describe("D1.3a: exact version identity in a project (AC55)", () => {
  /** Approve the open composition's v1 on this device. */
  async function approve(page: Page) {
    await page.getByTestId("library-item-notification-settings").click();
    await settled(page);
    await page.locator('[data-primary="true"]').click();
    await confirmApproval(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
  }
  /** Reopen a project's Compositions and its Notification settings. */
  async function reopen(page: Page, id: string) {
    await openProject(page, id);
    await compositions(page);
    await settled(page);
    await openList(page);
    await page.getByTestId("library-item-notification-settings").click();
    await settled(page);
  }

  test("AC55: withdraw and restore bind the project's own version; the same id in another project keeps its approval", async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const a = await newProject(page, "Billing", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    await approve(page);
    const b = await newProject(page, "Support", "shadcn");
    await compositions(page);
    await newComposition(page, "Notification settings", "preference-settings");
    await approve(page);

    // Withdraw in the first project: its v1 is withdrawn there, and nothing is shown from it.
    await reopen(page, a);
    // V3.4: withdrawal is in the Approval section, in Checks, reached from the status.
    await openPublish(page);
    await page.getByTestId("approval-section").getByTestId("withdraw").click();
    await page.getByTestId("withdraw-confirm-button").click();
    await expect(page.getByTestId("approval-withdrawn")).toBeVisible();
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");

    // The second project's composition with the same id and version keeps its approval.
    await reopen(page, b);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await expect(pill(page)).toHaveAttribute("data-state", "pass");

    // Restore in the first: an explicit decision whose checks run now; a reload keeps it.
    await reopen(page, a);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
    await page.getByTestId("refusal-restore").click();
    await page.getByTestId("restore-confirm-button").click();
    await expect(pill(page)).toHaveAttribute("data-state", "pass");
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    await page.reload();
    await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
    await settled(page);
    await openList(page);
    await page.getByTestId("library-item-notification-settings").click();
    await settled(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
    // Nothing of either project's decisions reached the Sample's records.
    for (const [k, v] of Object.entries(await sampleRecords(page))) expect(v.includes("notification-settings"), k).toBe(false);
  });
});
