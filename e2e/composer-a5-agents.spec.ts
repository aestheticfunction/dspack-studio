/**
 * A5: an own project's Agents and its governed simulation (docs/repositioning/d1-publication/functional/A5.md;
 * PROJECT-AGENTS.md, option P1, decisions PG-1 to PG-5). Experimental build only, at A2UI 0.9.1 and 1.0. Agent-free and
 * local: every request to /api is refused except the model list and, for the screens kept in Build here, an answer
 * scripted by the test. No model is called, and every value is synthetic.
 *
 * - J1  Astryx, from a screen kept in Build: converted, given text, number and true-or-false fields, its typed fields
 *       sent by its action, checked and approved; then what a simulated agent finds, and "Try it as an agent would":
 *       the description, the designer's choice, the example filled and changed, a value the data checks refuse, and a
 *       press that says what would be sent and sends nothing.
 * - J2  shadcn/ui, from a screen kept in Build: a display composition with a text and a number, and one consequential
 *       action; pressing it says a composition alone cannot commit it. No shadcn/ui typed input, no table text.
 * - J3  A list and an optional value (Astryx), carried from A4: the populated list, the empty list, and a slot without
 *       the optional venue, refused by the expander in A4's words.
 * - J4  What is not usable yet, and changes: a draft, an approval at the other A2UI version, a withdrawal made in
 *       another tab while the simulation is open (refused, and no other version used), Ask again, and two projects
 *       kept apart.
 * - J5  The Sample's Agents is as it was.
 * - J6  Desktop, tablet and phone; light and dark; keyboard and focus; no axe finding.
 * - J7  Two usable compositions in one project, the designer choosing between them; a private (masked) field described
 *       as private, and its typed value never said, only replaced.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, Request } from "@playwright/test";
import { expect, test } from "./a2ui-version";
import { newProject, screen, seed, start, stubModel } from "./v5";
import { askForScreen, confirmApproval, createDraft, keepDraft, openPublish, openSample, openVersionMenu, showInspector } from "./workspace";

type Json = Record<string, any>;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PREFIX = "composer.experimental.workspace.";
const version = () => (test.info().project.metadata as { a2uiVersion?: string }).a2uiVersion ?? "0.9.1";
const other = () => (version() === "1.0" ? "0.9.1" : "1.0");

const BANNER = "Agent simulation · on this device · nothing is sent.";
const YOU_CHOOSE = "In this simulation you choose. An agent would choose from these descriptions.";
const CONSEQUENTIAL = "An agent can’t commit this from a composition alone. A task decides it, after a confirmation step.";
const AGENTS_SENTENCE = "Evaluated from this device’s approvals when asked; nothing is published, and no agent outside this page sees it.";

// Screenshots for the record are taken at twice the size, only when the evidence run asks for them.
test.use({ deviceScaleFactor: process.env.A5_SHOTS_DIR ? 2 : 1 });

/** Photograph a step for the record, when the evidence run asks for it (A2UI 0.9.1 only, so each picture is one file). */
async function shot(page: Page, name: string, target?: Locator) {
  const dir = process.env.A5_SHOTS_DIR;
  if (!dir || version() !== "0.9.1") return;
  if (!target) return void (await page.screenshot({ path: `${dir}/${name}.png` }));
  // The workspace scrolls inside its own region, so a step taller than the window is pictured by making the window tall
  // enough for it (its width, and so its layout, unchanged), then put back.
  const size = page.viewportSize()!;
  const need = Math.ceil(await target.evaluate((e) => e.getBoundingClientRect().height)) + 240;
  const tall = Math.min(2600, Math.max(size.height, need));
  if (tall > size.height) await page.setViewportSize({ width: size.width, height: tall });
  await target.evaluate((e) => e.scrollIntoView({ block: "end" }));
  const box = (await target.boundingBox())!;
  const x = Math.max(0, box.x);
  const y = Math.max(0, box.y);
  await page.screenshot({ path: `${dir}/${name}.png`, animations: "disabled", clip: { x, y, width: Math.min(box.x + box.width, size.width) - x, height: Math.min(box.y + box.height, tall) - y } });
  if (tall > size.height) await page.setViewportSize(size);
}
/** The simulation's steps, pictured one at a time. */
const step = (page: Page, which: "find" | "choose" | "fill" | "show") => page.getByTestId(`sim-step-${which}`);

async function records(page: Page, id: string): Promise<Record<string, Json>> {
  return page.evaluate(
    ([prefix]) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(prefix!)).map((k) => [k.slice(prefix!.length), JSON.parse(localStorage.getItem(k)!)])),
    [`${PREFIX}project.${id}.`],
  );
}
/** What this project keeps that a simulation must never change: its drafts, approved versions and approval evidence. */
const kept = async (page: Page, id: string) => {
  const r = await records(page, id);
  return JSON.stringify({ drafts: r.drafts ?? null, versions: r.versions ?? null, approvals: r.approvals ?? null, conversions: r.conversions ?? null });
};
/**
 * One IndexedDB database's store, read whole as [key, value] pairs, as text. It fails if the database or the store is
 * not there, so a comparison of two readings can never be a comparison of two empty readings (A5 corrections, S5).
 */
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
/** This project's own authority: its database (named for the project) and the store named `authority` in it. */
const authorityOf = (page: Page, id: string) => storeDump(page, `${PREFIX}project.${id}`);
const authorityRecord = (dump: string) => (JSON.parse(dump) as Array<[string, Json]>).find(([k]) => k === "authorization")?.[1] as Json | undefined;
/**
 * The comparison detects a real difference: the same reading of an isolated copy (its own database, never the
 * project's) equals the snapshot, and once the copy's record is changed it does not. No real record is touched.
 */
async function expectComparisonSensitive(page: Page, dump: string) {
  const name = `a5-authority-control-${Date.now()}`;
  const write = (entries: unknown) =>
    page.evaluate(
      async ([n, e]) => {
        const db = await new Promise<IDBDatabase>((ok, ko) => {
          const q = indexedDB.open(n, 1);
          q.onupgradeneeded = () => q.result.createObjectStore("authority");
          q.onsuccess = () => ok(q.result);
          q.onerror = () => ko(q.error);
        });
        await new Promise<void>((ok, ko) => {
          const tx = db.transaction("authority", "readwrite");
          for (const [k, v] of e as Array<[IDBValidKey, unknown]>) tx.objectStore("authority").put(v, k);
          tx.oncomplete = () => ok();
          tx.onerror = () => ko(tx.error);
        });
        db.close();
      },
      [name, entries] as const,
    );
  const entries = JSON.parse(dump) as Array<[string, Json]>;
  await write(entries);
  expect(await storeDump(page, name)).toBe(dump);
  await write(entries.map(([k, v]) => [k, k === "authorization" ? { ...v, generation: v.generation + 1 } : v]));
  expect(await storeDump(page, name)).not.toBe(dump);
  await page.evaluate((n) => new Promise<void>((ok) => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => ok(); }), name);
}

const canvas = (page: Page) => page.locator('[data-project-canvas="composer"]').first();
const surface = (page: Page) => page.getByTestId("sim-surface");
const fields = (page: Page) => page.getByTestId("data-fields");

/** Requests the page makes from now on: what the feature is held to (no API call, nothing to another origin). */
function watchRequests(page: Page) {
  const seen: string[] = [];
  const on = (r: Request) => void seen.push(`${r.method()} ${r.url()}`);
  page.on("request", on);
  return {
    stop: () => page.off("request", on),
    /** Everything but the app's own static files. */
    outside: () => seen.filter((s) => !new URL(s.split(" ")[1]!).pathname.startsWith("/_next/static/") || new URL(s.split(" ")[1]!).origin !== new URL(page.url()).origin),
  };
}

async function convert(page: Page) {
  await page.getByTestId("bw-make-composition").click();
  await expect(page.getByTestId("bw-convert-report")).toHaveAttribute("data-outcome", "made", { timeout: 30_000 });
  await page.getByTestId("bw-convert-make").click();
  await expect(page.getByTestId("nav-compositions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "draft", { timeout: 30_000 });
  await showInspector(page);
  await expect(fields(page)).toBeVisible();
}
async function openScreen(page: Page, id: string) {
  await page.getByTestId(`bw-screen-${id}`).click();
  await expect(page.getByTestId(`bw-screen-${id}`)).toHaveAttribute("aria-current", "true");
}
async function structure(page: Page) {
  if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
  await page.getByTestId("view-structure").click();
  await expect(page.getByTestId("structure-tree")).toBeVisible();
}
async function pick(page: Page, name: RegExp | string, nth = 0) {
  await structure(page);
  await page.getByTestId("structure-tree").getByRole("treeitem", { name, exact: typeof name === "string" }).nth(nth).click();
  await showInspector(page);
  await expect(page.getByTestId("element-inspector")).toBeVisible();
}
async function removeSelected(page: Page) {
  await page.getByTestId("tt-remove").click();
  await page.getByTestId("tt-remove-confirm").click();
  await expect(page.getByTestId("tt-remove-panel")).toHaveCount(0);
}
async function back(page: Page) {
  await page.getByTestId("element-back").click();
  await expect(fields(page)).toBeVisible();
}
async function tab(page: Page, name: "design" | "examples" | "checks") {
  await page.getByTestId(`tab-${name}`).click();
  await expect(page.getByTestId(`tabpanel-${name}`)).toBeVisible();
}
async function runChecks(page: Page, expected: "pass" | "fail") {
  await page.getByTestId("draft-run-checks").click();
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", expected, { timeout: 30_000 });
}
interface NewField {
  name: string;
  kind?: "text" | "number" | "boolean" | "list";
  example?: string | boolean;
  optional?: boolean;
  minimum?: string;
  maximum?: string;
  items?: Array<{ name: string; kind?: "text" | "number"; example?: string }>;
}
async function addField(page: Page, f: NewField, as: string) {
  await page.getByTestId("add-data-field").click();
  await expect(page.getByTestId("add-data-field-form")).toBeVisible();
  await page.getByTestId("new-field-name").fill(f.name);
  if (f.kind && f.kind !== "text") await page.getByTestId("new-field-kind").selectOption(f.kind);
  if (f.minimum) await page.getByTestId("new-field-minimum").fill(f.minimum);
  if (f.maximum) await page.getByTestId("new-field-maximum").fill(f.maximum);
  if (f.optional) await page.getByTestId("new-field-required").uncheck();
  if (f.kind === "list") {
    for (const [k, item] of (f.items ?? []).entries()) {
      if (k > 0) await page.getByTestId("new-field-item-add").click();
      await page.getByTestId(`new-field-item-${k}-name`).fill(item.name);
      if (item.kind === "number") await page.getByTestId(`new-field-item-${k}-kind`).selectOption("number");
      if (item.example !== undefined) await page.getByTestId(`new-field-item-${k}-example`).fill(item.example);
    }
  } else if (typeof f.example === "boolean") {
    if (f.example) await page.getByTestId("new-field-example").check();
  } else if (f.example !== undefined) await page.getByTestId("new-field-example").fill(f.example);
  await page.getByTestId("new-field-add").click();
  await expect(page.getByTestId("add-data-field-form")).toHaveCount(0);
  await expect(page.getByTestId(`data-field-${as}`)).toBeVisible();
}
async function show(page: Page, slot: string, parts: Array<{ text: string } | { field: string }>) {
  const editor = page.getByTestId(`content-${slot}`);
  await expect(editor).toBeVisible();
  while ((await editor.getByRole("button", { name: /^Remove part/ }).count()) > 0) await editor.getByRole("button", { name: /^Remove part/ }).first().click();
  for (const [i, p] of parts.entries()) {
    if ("text" in p) {
      await page.getByTestId(`content-${slot}-add-text`).click();
      await page.getByTestId(`content-${slot}-text-${i}`).fill(p.text);
    } else {
      await page.getByTestId(`content-${slot}-add-field`).click();
      await page.getByTestId(`content-${slot}-field-${i}`).selectOption(p.field);
    }
  }
  await page.getByTestId(`content-${slot}-apply`).click();
  await expect(page.getByTestId("content-applied")).toBeVisible();
}
async function approve(page: Page) {
  await page.getByTestId("version-status").click();
  await page.getByTestId("draft-approve").click();
  await confirmApproval(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "device", { timeout: 30_000 });
}
/** The composition this project is showing: its id, from its stored records. */
async function compositionId(page: Page, id: string): Promise<string> {
  const r = await records(page, id);
  const all = [...((r.versions?.data.approved ?? []) as Json[]), ...((r.drafts?.data.drafts ?? []) as Json[])];
  return String(all.at(-1)!.id);
}

/** Open the project's Agents, from the Compositions panel beside the list (the editor) or the gallery's heading. */
async function openAgents(page: Page) {
  // Wait for the gallery or the editor to be on screen before choosing which way in (a project opens on one of them).
  await expect(page.getByTestId("project-agents-open").or(page.getByTestId("version-status")).first()).toBeVisible();
  if (await page.getByTestId("project-agents-open").isVisible()) await page.getByTestId("project-agents-open").click();
  else {
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("toggle-library").click();
    await page.getByTestId("view-compositions").click();
    await page.getByTestId("project-agents-open-panel").click();
  }
  await expect(page.getByTestId("agents-view")).toBeVisible();
  await expect(page.getByTestId("discovery")).toHaveAttribute("data-generation", /\d+/);
}
/** Tab forward until `target` has focus: the order a keyboard user meets, never a jump. */
async function tabTo(page: Page, target: Locator, most = 40) {
  for (let i = 0; i < most; i++) {
    if (await target.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}
async function tryIt(page: Page, c: string, n: number) {
  await page.getByTestId(`agents-try-${c}-${n}`).click();
  await expect(page.getByTestId("agent-simulation")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Try it as an agent would" })).toBeFocused();
}

/** A sign-up screen kept as A3's own fixture: Astryx, with two typed fields and one action. */
const SIGNUP = () => screen("ex.signup-basic", "ex.kept-signup", "Sign up", "astryx");
/** Astryx: three open slots written one by one (A4's own fixture). */
const SLOTS = (): Json => ({
  id: "ex.kept-slots",
  name: "Open slots",
  intent: "scheduling",
  prompt: "the open slots",
  surface: {
    dspackSurface: "0.1",
    system: "Astryx",
    intent: "scheduling",
    root: {
      component: "card",
      children: [
        { component: "text", id: "title", props: { type: "display-3" }, text: "Open slots" },
        ...[["Tuesday 10:00", "2 left"], ["Wednesday 14:00", "5 left"], ["Friday 09:30", "1 left"]].map(([time, left]) => ({ component: "card", children: [{ component: "text", text: time }, { component: "badge", props: { label: left } }] })),
      ],
    },
  },
});

/** A project with the sign-up screen converted and approved as it was kept (it passes its checks at once). */
async function approvedSignup(page: Page, name: string): Promise<{ id: string; c: string }> {
  await start(page);
  const id = await newProject(page, name, "astryx");
  await seed(page, id, { screens: [SIGNUP()] });
  await openScreen(page, "ex.kept-signup");
  await convert(page);
  await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
  await approve(page);
  return { id, c: await compositionId(page, id) };
}

/* ------------------------------------------- J1: Astryx, end to end ------------------------------------------- */

test.describe("A5: an own project's Agents and its governed simulation", () => {
  test("J1: Astryx, from a screen kept in Build to a simulated agent: discovery, the description, the designer's choice, filling, drawing, a refusal and a press that sends nothing", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.signup-basic", "data-collection", "astryx");
    const id = await newProject(page, "A5 Astryx", "astryx");

    // Kept in Build (its answer is scripted by the test; no model is called), and converted.
    await askForScreen(page, "a signup form asking for name and email");
    await expect(page.getByTestId("bw-draft-outcome")).toHaveText("Passed every check");
    await keepDraft(page);
    await convert(page);
    const c = await compositionId(page, id);

    // Agents, from beside the list: the draft is not usable yet, with its reason and where it is addressed.
    await openAgents(page);
    await expect(page.getByRole("heading", { level: 1, name: "Agents on this device" })).toBeVisible();
    await expect(page.getByTestId("agents-scope")).toHaveText(AGENTS_SENTENCE);
    await expect(page.getByTestId("agents-could")).toContainText("Could use now · 0");
    const draftCard = page.getByTestId(`discovery-excluded-${c}-1`);
    await expect(draftCard).toContainText("Only an approved version can be used by agents; this is a draft.");
    await expect(draftCard.getByTestId("agents-reason-path").first()).toContainText("Checks");
    await expect(page.getByTestId("seg-playground")).toHaveCount(0);
    await shot(page, "j1-01-agents-draft-excluded");
    await page.getByTestId("agents-back").click();
    await expect(page.getByTestId("agents-view")).toHaveCount(0);

    // Data fields: a text bound to the title, a number joined into the line under it, a true-or-false field bound to nothing.
    await addField(page, { name: "Headline", example: "Welcome back, Ada" }, "headline");
    await addField(page, { name: "Places left", kind: "number", example: "12", minimum: "0", maximum: "99" }, "placesLeft");
    await addField(page, { name: "Returning", kind: "boolean", example: true }, "returning");
    await pick(page, /Create your account/);
    await show(page, "text", [{ field: "headline" }]);
    await pick(page, /Name and email is all it takes/);
    await show(page, "text", [{ text: "Only " }, { field: "placesLeft" }, { text: " places left." }]);
    await expect(canvas(page)).toContainText("Only 12 places left.");
    // The action sends what is typed in both fields.
    await page.getByTestId("select-mode").click();
    const box = (await canvas(page).getByRole("button", { name: "Create account", exact: true }).first().boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId("element-inspector")).toBeVisible();
    await page.getByTestId("carries-nameInput").check();
    await page.getByTestId("carries-emailInput").check();
    await back(page);
    await page.getByTestId("select-mode").click();
    await runChecks(page, "pass");
    await approve(page);

    // The composition's own Approval section: each distinction said apart, and the way to Agents.
    await openPublish(page);
    const gate = page.getByTestId("agent-eligibility");
    await expect(gate).toHaveAttribute("data-eligible", "true");
    await expect(gate).toContainText("Simulated agents on this device:");
    const facts = page.getByTestId("agent-distinctions");
    await expect(facts).toContainText("Checks");
    await expect(facts).toContainText("Approved on this device");
    await expect(facts).toContainText("Published");
    await expect(facts).toContainText("Run by an agent");
    await expect(facts).toContainText("Suits every agent task");
    // Each fact is one readable row: its words are never squeezed into a column narrower than a word.
    for (const row of await facts.locator("dd").all()) expect((await row.boundingBox())!.width, "a distinction's words").toBeGreaterThan(160);
    await shot(page, "j1-02-approval-eligibility", page.getByTestId("approval-section"));
    await gate.getByTestId("agent-eligibility-agents").click();

    // Agents: the exact version a simulated agent could use now.
    await expect(page.getByTestId("agents-view")).toBeVisible();
    const card = page.getByTestId(`discovery-eligible-${c}-1`);
    await expect(card).toContainText("Approved on this device");
    await expect(card).toContainText("not published");
    await expect(page.getByTestId(`agents-thumb-${c}-1`)).toBeVisible();
    await shot(page, "j1-03-agents-could-use");

    const before = { records: await kept(page, id), authority: await authorityOf(page, id) };
    // A5 corrections (S5): the snapshot is this project's own authority record, holding the approval just made, and
    // comparing two readings would show a difference if there were one.
    const record = authorityRecord(before.authority);
    // An approval is recorded at the record's current generation (it does not raise it), for one exact definition and
    // one A2UI version.
    expect(record).toMatchObject({ version: 2, generation: expect.any(Number), withdrawn: [] });
    expect(record!.approvals).toContainEqual(expect.objectContaining({ composition: c, version: 1, messageVersion: version(), compositionSha256: expect.stringMatching(/^[0-9a-f]{64}$/) }));
    await expectComparisonSensitive(page, before.authority);
    const requests = watchRequests(page);

    // Try it as an agent would.
    await tryIt(page, c, 1);
    await expect(page.getByTestId("simulation-banner")).toHaveText(BANNER);
    await expect(page.getByTestId("sim-you-choose")).toContainText(YOU_CHOOSE);
    await expect(page.getByTestId("sim-you-choose")).toContainText("No model");
    // 1. What an agent finds: in words, then machine-readable; no example value, no authoring record.
    const described = page.getByTestId("sim-description");
    await expect(described).toContainText("Headline");
    await expect(described).toContainText("Places left");
    await expect(described).toContainText("Returning");
    await expect(described).toContainText("True or false");
    await expect(described).toContainText("Submit");
    await expect(described).not.toContainText("Welcome back, Ada");
    await expect(page.getByTestId("sim-made-from")).toContainText("Made from your screen");
    await expect(page.getByTestId("sim-made-from")).toContainText("agents are not told");
    const json = page.getByTestId("sim-description-json");
    await expect(json).not.toHaveAttribute("open", "");
    await json.locator("summary").click();
    const machine = JSON.parse((await json.locator("pre").textContent())!);
    expect(machine.reference).toMatchObject({ composition: c, version: 1 });
    expect(machine.examples).toBeUndefined();
    expect(JSON.stringify(machine)).not.toContain("Welcome back");
    expect(JSON.stringify(machine)).not.toMatch(/conversion|madeFrom|screen/i);
    await shot(page, "j1-04-what-an-agent-finds", page.getByTestId("sim-step-find"));
    await json.locator("summary").click();
    await expect(json).not.toHaveAttribute("open", "");
    // 2. Choosing: the one eligible version, chosen.
    await expect(page.getByTestId(`sim-choice-${c}-1`)).toBeChecked();
    // 3 and 4. Filled with its own example, and drawn by the governed host. A5 corrections (S6): the form is said to know
    // the whole definition, and its examples to be the designer's own.
    await expect(page.getByTestId("sim-form-knows-more")).toHaveText("This form uses your full composition definition, including item fields and value limits. An agent currently receives a more limited description, shown in step 1.");
    await expect(page.getByTestId("sim-examples-yours")).toContainText("not part of what an agent receives");
    await expect(page.getByTestId("data-sim-headline")).toHaveValue("Welcome back, Ada");
    await expect(surface(page)).toContainText("Welcome back, Ada");
    await expect(surface(page)).toContainText("Only 12 places left.");
    await shot(page, "j1-05-data-entry", step(page, "fill"));
    await shot(page, "j1-06-drawn", step(page, "show"));
    // A change: the earlier surface is said to show the earlier data until it is shown again.
    await page.getByTestId("data-sim-headline").fill("Good morning, Grace");
    await expect(page.getByTestId("sim-stale")).toBeVisible();
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Good morning, Grace");
    await expect(page.getByTestId("sim-stale")).toHaveCount(0);
    // A value the data checks refuse: said before, and refused by the governed host when shown.
    await page.getByTestId("data-sim-placesLeft").fill("100");
    await expect(page.getByTestId("sim-fill-issues")).toContainText("Places left: must be at most 99");
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-refusal")).toHaveAttribute("data-stage", "data");
    await expect(page.getByTestId("sim-refusal")).toContainText("Not shown: this data does not fit the composition");
    await expect(surface(page)).toHaveCount(0);
    await shot(page, "j1-07-data-refused", step(page, "show"));
    await page.getByTestId("data-sim-placesLeft").fill("3");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Only 3 places left.");
    // A press says what would be sent, the typed values included, and nothing is sent.
    await surface(page).getByRole("textbox").first().fill("Ada Lovelace");
    await surface(page).getByRole("textbox").nth(1).fill("ada@example.com");
    await surface(page).getByRole("button", { name: "Create account" }).click();
    const note = page.getByTestId("sim-action-note");
    await expect(note).toContainText("would send “submit”");
    await expect(note).toContainText("Nothing was sent");
    await expect(note).not.toContainText(CONSEQUENTIAL);
    await shot(page, "j1-08-action-explained", step(page, "show"));

    // Nothing the simulation did was sent anywhere, or kept: the project's records and its approvals are as they were.
    requests.stop();
    expect(requests.outside()).toEqual([]);
    expect(await kept(page, id)).toBe(before.records);
    expect(await authorityOf(page, id)).toBe(before.authority);
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId(`agents-try-${c}-1`)).toBeFocused();
  });

  /* --------------------------------------- J2: shadcn/ui, a display composition --------------------------------------- */

  test("J2: shadcn/ui, from a screen kept in Build: text and number fields, a consequential action explained as a composition alone cannot commit it", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, { models: ["scripted", "hosted-ai"] });
    await stubModel(page, "ex.import-run-status", "status-feedback", "shadcn");
    const id = await newProject(page, "A5 shadcn", "shadcn");
    await askForScreen(page, "a panel showing the status of a running customer import");
    await keepDraft(page);
    await convert(page);
    const c = await compositionId(page, id);

    // The buttons it cannot send are removed; the one that stays is given an id and an action, which commits something.
    await pick(page, /Download error report/);
    await removeSelected(page);
    await pick(page, /Pause import/);
    await removeSelected(page);
    await pick(page, /Retry rejected rows/);
    await page.getByTestId("identity-input").fill("retry-rows");
    await page.getByTestId("identity-apply").click();
    await page.getByTestId("action-declare").click();
    await page.getByTestId("action-consequential").check();
    await back(page);
    await addField(page, { name: "Run name", example: "Customer import" }, "runName");
    await addField(page, { name: "Rows rejected", kind: "number", example: "312", minimum: "0", maximum: "100000" }, "rowsRejected");
    await addField(page, { name: "Archived", kind: "boolean" }, "archived");
    await pick(page, /^Card title/);
    await show(page, "text", [{ field: "runName" }]);
    await pick(page, /312 rows were rejected/);
    await show(page, "text", [{ field: "rowsRejected" }, { text: " rows were rejected" }]);
    await back(page);
    await runChecks(page, "pass");
    await approve(page);

    await openAgents(page);
    await tryIt(page, c, 1);
    await expect(page.getByTestId("simulation-banner")).toHaveText(BANNER);
    await expect(page.getByTestId("sim-description")).toContainText("Retry rows");
    // A5 corrections (S3): consequential, without claiming a confirmation or a commitment.
    await expect(page.getByTestId("sim-description")).toContainText("Consequential: an agent cannot commit this from a composition alone.");
    await expect(page.getByTestId("sim-description")).not.toContainText("asks for confirmation");
    await shot(page, "j2-00-what-an-agent-finds", step(page, "find"));
    await expect(surface(page)).toContainText("Customer import");
    await expect(surface(page)).toContainText("312 rows were rejected");
    await page.getByTestId("data-sim-rowsRejected").fill("4");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("4 rows were rejected");
    await surface(page).getByRole("button", { name: "Retry rejected rows" }).click();
    const note = page.getByTestId("sim-action-note");
    await expect(note).toContainText("would send “retry_rows”");
    await expect(page.getByTestId("sim-consequential")).toHaveText(CONSEQUENTIAL);
    await expect(note).toContainText("Nothing was sent");
    await shot(page, "j2-01-consequential-explained", step(page, "show"));
  });

  /* ------------------------------------ J3: a list and an optional value (A4) ------------------------------------ */

  test("J3: Astryx list and optional value, carried from A4: a populated list, an empty list, and a slot without the optional venue refused by the expander", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A5 slots", "astryx");
    await seed(page, id, { screens: [SLOTS()] });
    await openScreen(page, "ex.kept-slots");
    await convert(page);
    await addField(page, { name: "Slots", kind: "list", items: [{ name: "Time", example: "Tuesday 10:00" }] }, "slots");
    await addField(page, { name: "Venue", optional: true }, "venue");
    await pick(page, "Card", 1);
    await page.getByTestId("repeat-apply").click();
    await expect(page.getByTestId("element-repeat")).toContainText("Repeated for each slot");
    await pick(page, /Tuesday 10:00/);
    await show(page, "text", [{ field: "slot.time" }, { text: " at " }, { field: "venue" }]);
    await back(page);
    await tab(page, "examples");
    await page.getByTestId("data-venue").fill("Room 2");
    await expect(canvas(page)).toContainText("Tuesday 10:00 at Room 2");
    await tab(page, "design");
    await runChecks(page, "pass");
    await approve(page);
    const c = await compositionId(page, id);

    await openAgents(page);
    await tryIt(page, c, 1);
    await expect(surface(page)).toContainText("Tuesday 10:00 at Room 2");
    // Populated: two slots.
    await page.getByTestId("data-sim-slots-add").click();
    await page.getByTestId("data-sim-slots-1-time").fill("Friday 09:30");
    await page.getByTestId("sim-show").click();
    await expect(surface(page)).toContainText("Friday 09:30 at Room 2");
    await shot(page, "j3-01-populated-list", step(page, "show"));
    // A slot and no venue: valid data, refused by the expander, in A4's words.
    await page.getByTestId("data-sim-venue").fill("");
    await expect(page.getByTestId("sim-fill-issues")).toHaveCount(0);
    await page.getByTestId("sim-show").click();
    const refusal = page.getByTestId("sim-refusal");
    await expect(refusal).toHaveAttribute("data-stage", "expand");
    await expect(refusal).toContainText("Not shown: this text needs a value the example does not give");
    await expect(refusal).toContainText("“Venue” is optional");
    await shot(page, "j3-02-expander-refusal", step(page, "show"));
    // No slots: the repeat draws nothing, and the composition draws without the venue.
    await page.getByTestId("data-sim-slots-1-remove").click();
    await page.getByTestId("data-sim-slots-0-remove").click();
    await page.getByTestId("sim-show").click();
    await expect(page.getByTestId("sim-refusal")).toHaveCount(0);
    await expect(surface(page)).toContainText("Open slots");
    await expect(surface(page)).not.toContainText(" at ");
    await shot(page, "j3-03-empty-list-drawn", step(page, "show"));
  });

  /* ------------------------------------- J4: what is not usable, and changes ------------------------------------- */

  test("J4: a draft, the other A2UI version, a withdrawal in another tab while the simulation is open, Ask again, and two projects kept apart", async ({ page, context }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { id, c } = await approvedSignup(page, "A5 changes");
    // A draft made from v1: v1 can be used, v2 cannot, and each says so.
    await createDraft(page);
    await openAgents(page);
    await expect(page.getByTestId(`discovery-eligible-${c}-1`)).toBeVisible();
    await expect(page.getByTestId(`discovery-excluded-${c}-2`)).toContainText("this is a draft");
    // At the other A2UI version, v1's approval does not count; its way forward is Checks, where it is approved for it.
    await page.getByTestId("a2ui-version-select").selectOption(other());
    await expect(page.getByTestId("version-switch-announce")).toContainText(`Now showing A2UI ${other()}`);
    await expect(page.getByTestId("agents-view")).toBeVisible();
    const notThere = page.getByTestId(`discovery-excluded-${c}-1`);
    await expect(notThere).toContainText(`A person has not approved it for A2UI ${other()}.`);
    await shot(page, "j4-01-other-version-excluded");
    await notThere.getByTestId(`discovery-open-${c}-1`).click();
    await expect(page.getByTestId("approval-section")).toBeVisible();
    await expect(page.getByTestId("approve-protocol")).toContainText(`Approve v1 for A2UI ${other()}…`);
    await page.getByTestId("a2ui-version-select").first().selectOption(version());
    // The switch remounts the workspace; it is settled once it says what it now shows.
    await expect(page.getByTestId("version-switch-announce")).toContainText(`Now showing A2UI ${version()}`);

    // Simulating v1 while another tab withdraws its approval: refused, said, and no other version used.
    await openAgents(page);
    await tryIt(page, c, 1);
    await expect(surface(page)).toBeVisible();
    const b = await context.newPage();
    await b.setViewportSize({ width: 1280, height: 800 });
    await b.goto("/");
    await expect(b.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
    if (!(await b.getByTestId("version-status").isVisible())) {
      await b.getByTestId("nav-compositions").click();
      if (await b.getByTestId(`gallery-open-${c}`).isVisible()) await b.getByTestId(`gallery-open-${c}`).click();
    }
    await openVersionMenu(b);
    await b.getByTestId("version-option-1").click();
    await openPublish(b);
    await b.getByTestId("withdraw").click();
    await b.getByTestId("withdraw-confirm-button").click();
    const gone = page.getByTestId("sim-unavailable");
    await expect(gone).toBeVisible({ timeout: 20_000 });
    await expect(gone).toContainText("Its approval is withdrawn on this device.");
    await expect(gone).toContainText("No other version is used in its place.");
    await expect(surface(page)).toHaveCount(0);
    await expect(page.getByTestId("sim-show")).toHaveCount(0);
    await shot(page, "j4-02-withdrawn-while-open", page.getByTestId("sim-unavailable"));
    await page.getByTestId("simulation-back").click();
    await expect(page.getByTestId(`discovery-excluded-${c}-1`)).toContainText("Its approval is withdrawn on this device.");
    await page.getByTestId("discovery-refresh").click();
    await expect(page.getByTestId("agents-could")).toContainText("Could use now · 0");
    await b.close();

    // Another project on the same device: none of the first project's compositions, usable or not.
    await page.getByTestId("agents-back").click();
    await newProject(page, "A5 other", "shadcn");
    await page.getByTestId("nav-compositions").click();
    await openAgents(page);
    await expect(page.getByTestId("agents-could")).toContainText("Could use now · 0");
    await expect(page.getByTestId("agents-not-yet")).toContainText("Not yet · 0");
    await expect(page.getByTestId("agents-view")).not.toContainText("Sign up");
    expect(Object.keys(await records(page, id)).length).toBeGreaterThan(0);
  });

  /* --------------------------------------------- J5: the Sample, as it was --------------------------------------------- */

  test("J5: the Sample's Agents is as it was: its segments, Resolve as a local agent and Test in Playground; nothing of a project's", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    await openSample(page);
    await page.getByTestId("seg-agents").click();
    await expect(page.getByTestId("agents-view")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Agents on this device" })).toBeVisible();
    for (const id of ["agents-back", "agent-simulation"]) await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.locator('[data-testid^="agents-try-"]')).toHaveCount(0);
    const more = page.locator('[data-testid^="agents-more-"]').first();
    await more.click();
    await expect(page.getByRole("menuitem", { name: "Resolve as a local agent" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Test in Playground" })).toBeVisible();
  });

  /* ------------------------- J7: several usable compositions, and a private value ------------------------- */

  test("J7: two usable compositions, the designer chooses between them; a private field is described as private and its value is never said", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const id = await newProject(page, "A5 several", "astryx");
    await seed(page, id, { screens: [SIGNUP(), SLOTS()] });
    // The sign-up screen, converted with its email made private (masked on screen), checked and approved.
    await openScreen(page, "ex.kept-signup");
    await convert(page);
    const signup = await compositionId(page, id);
    await page.getByTestId("inspect-input-emailInput").click();
    await expect(page.getByTestId("element-inspector")).toBeVisible();
    await page.getByTestId("input-sensitive").check();
    await back(page);
    await page.getByTestId("select-mode").click();
    const box = (await canvas(page).getByRole("button", { name: "Create account", exact: true }).first().boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId("element-inspector")).toBeVisible();
    await page.getByTestId("carries-nameInput").check();
    await page.getByTestId("carries-emailInput").check();
    await back(page);
    await page.getByTestId("select-mode").click();
    await runChecks(page, "pass");
    await approve(page);
    // The open-slots screen, converted and approved as kept.
    await page.getByTestId("nav-build").click();
    await openScreen(page, "ex.kept-slots");
    await convert(page);
    await expect(page.getByTestId("version-status")).toHaveAttribute("data-checks", "pass", { timeout: 30_000 });
    await approve(page);
    const slots = await compositionId(page, id);
    expect(slots).not.toBe(signup);

    await openAgents(page);
    await expect(page.getByTestId("agents-could")).toContainText("Could use now · 2");
    await expect(page.getByTestId(`discovery-eligible-${signup}-1`)).toBeVisible();
    await expect(page.getByTestId(`discovery-eligible-${slots}-1`)).toBeVisible();
    await tryIt(page, signup, 1);
    // The private field: described as private, and nothing of its example or typed value is said.
    await expect(page.getByTestId("sim-description")).toContainText("private: its value is never shown or kept");
    await expect(surface(page)).toBeVisible();
    const requests = watchRequests(page);
    await surface(page).getByRole("textbox").first().fill("Ada Lovelace");
    await surface(page).getByRole("textbox").nth(1).fill("ada.private@example.com");
    await surface(page).getByRole("button", { name: "Create account" }).click();
    const note = page.getByTestId("sim-action-note");
    await expect(note).toContainText("(private, not shown)");
    await expect(note).toContainText("Nothing was sent");
    await page.getByTestId("sim-technical").locator("summary").click();
    await expect(page.getByTestId("sim-action-raw")).toContainText("[sensitive]");
    for (const where of [note, page.getByTestId("sim-said"), page.getByTestId("sim-technical")]) await expect(where).not.toContainText("ada.private@example.com");
    await shot(page, "j7-01-private-value-not-said", step(page, "show"));
    requests.stop();
    expect(requests.outside()).toEqual([]);
    // Choosing the other: its own description and its own surface, by the designer's choice alone.
    await expect(page.getByTestId(`sim-choice-${signup}-1`)).toBeChecked();
    await page.getByTestId(`sim-choice-${slots}-1`).check();
    await expect(page.getByTestId("sim-step-find")).toContainText("Open slots");
    await expect(surface(page)).toContainText("Tuesday 10:00");
    await expect(page.getByTestId("sim-action-note")).toHaveCount(0);
    await shot(page, "j7-02-chosen-the-other", step(page, "choose"));
    await shot(page, "j7-03-the-other-drawn", step(page, "show"));
  });

  /* ---------------------------------------- J6: layout, keyboard and access ---------------------------------------- */

  test("J6: desktop, tablet and phone, light and dark; by keyboard alone; focus goes where it should; no axe finding", async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { c } = await approvedSignup(page, "A5 layout");
    await openAgents(page);
    // A5 corrections (S7): arriving, focus is on the page's heading; then the keyboard alone, with no wait for a timer.
    await expect(page.locator("#cl-agents-title")).toBeFocused();
    await tabTo(page, page.getByTestId(`agents-try-${c}-1`));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Try it as an agent would" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("simulation-back")).toBeFocused();
    await page.keyboard.press("Enter");
    // Back on Agents, focus returns to the Try button the simulation was opened from.
    await expect(page.getByTestId(`agents-try-${c}-1`)).toBeFocused();
    for (const scheme of ["dark", "light"] as const) {
      // Composer's appearance is its own setting (the system's colour scheme alone leaves it dark), as V6d's spec does.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByTestId("nav-settings").click();
      await page.getByTestId(`theme-neutral-${scheme}`).click();
      await expect(page.getByTestId(`theme-neutral-${scheme}`)).toHaveAttribute("aria-pressed", "true");
      await page.getByTestId("nav-compositions").click();
      await openAgents(page);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain(scheme);
      for (const [w, h] of [[1440, 900], [1024, 768], [820, 1180], [390, 844], [320, 640]] as const) {
        await page.setViewportSize({ width: w, height: h });
        await expect(page.getByTestId("agents-view")).toBeVisible();
        const wide = await page.getByTestId("agents-view").evaluate((e) => e.scrollWidth - e.clientWidth);
        expect(wide, `Agents at ${w} px, ${scheme}`).toBeLessThanOrEqual(0);
        await page.getByTestId(`agents-try-${c}-1`).click();
        await expect(surface(page)).toBeVisible();
        const simWide = await page.getByTestId("agent-simulation").evaluate((e) => e.scrollWidth - e.clientWidth);
        expect(simWide, `Simulation at ${w} px, ${scheme}`).toBeLessThanOrEqual(0);
        const r = await new AxeBuilder({ page }).include('[data-testid="agent-simulation"]').withTags(TAGS).analyze();
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`), `axe, simulation at ${w} px, ${scheme}`).toEqual([]);
        if (w === 390 || w === 1440) await shot(page, `j6-simulation-${w}-${scheme}`);
        await page.getByTestId("simulation-back").click();
        const a = await new AxeBuilder({ page }).include('[data-testid="agents-view"]').withTags(TAGS).analyze();
        expect(a.violations.map((v) => `${v.id}: ${v.nodes.length}`), `axe, Agents at ${w} px, ${scheme}`).toEqual([]);
      }
    }
  });
});
