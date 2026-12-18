# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-blocks.spec.ts >> hosted: the planner is asked which block; one block call with maxCalls 1 expands records-table, and nothing else is posted
- Location: e2e/composer-blocks.spec.ts:224:1

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for getByTestId('new-project-create')
    - locator resolved to <button type="submit" aria-disabled="false" class="sh-btn sh-btn--primary" data-testid="new-project-create">Create project</button>
  - attempting click action
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling
    - performing click action

```

# Test source

```ts
  1   | /**
  2   |  * Interface blocks (docs/BLOCKS.md, Phase 1A) in the EXPERIMENTAL composer
  3   |  * artifact (apps/composer/out-experimental), served agent-free. Every spec
  4   |  * stubs /api/models and /api/propose: no model is called, and the block-mode
  5   |  * request shapes are asserted from what the page actually posts.
  6   |  */
  7   | import { readdirSync, readFileSync } from "node:fs";
  8   | import { fileURLToPath } from "node:url";
  9   | import AxeBuilder from "@axe-core/playwright";
  10  | import { expect, test, type Page } from "@playwright/test";
  11  | import { askForChange, askForScreen, buildIsOpen, goToView, keepDraft, keptScreenId, openNewProject } from "./workspace";
  12  | 
  13  | type Json = Record<string, any>;
  14  | const sidecar = JSON.parse(readFileSync(fileURLToPath(new URL("../apps/composer/experimental/blocks/shadcn-v3.blocks.json", import.meta.url)), "utf8")) as Json;
  15  | const exampleCall = (block: string) => (sidecar.blocks as Json[]).find((b) => b.id === block)!.examples[0].call as Json;
  16  | 
  17  | // The scan covers what this phase adds (the Settings section, the Block row,
  18  | // the note, the receipt). The rendered surface canvas is excluded: the
  19  | // wireframe fallback's annotation chips (data-wire="state", 10-11px at low
  20  | // opacity) fail the contrast rule on their own, outside this change.
  21  | const scan = (page: Page) =>
  22  |   new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).disableRules(["region"]).exclude('[data-testid^="build-canvas-"]').analyze();
  23  | 
  24  | async function newProject(page: Page, name: string) {
  25  |   await page.getByTestId("nav-projects").click();
  26  |   await openNewProject(page); // V4: the form is in the New project dialog
  27  |   await page.getByTestId("new-project-name").fill(name);
  28  |   await page.getByTestId("new-source-shadcn").click();
> 29  |   await page.getByTestId("new-project-create").click();
      |                                                ^ Error: locator.click: Target page, context or browser has been closed
  30  |   await buildIsOpen(page); // V6b: Build opens on its workspace; the request box is in New…
  31  | }
  32  | 
  33  | const preferenceOn = (page: Page) =>
  34  |   page.addInitScript(() => {
  35  |     localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true }));
  36  |   });
  37  | 
  38  | /**
  39  |  * The beta switch on, for both packaged references and every block. The beta
  40  |  * Worker reports Astryx only (apps/composer/worker/blocks-beta.mjs); these
  41  |  * specs exercise the client on shadcn/ui v3, which it accepts as a packaged
  42  |  * reference. e2e/composer-beta.spec.ts covers the owner's switch.
  43  |  */
  44  | const SWITCH_ON = { enabled: true, references: ["shadcn", "astryx"], blocks: ["records-table", "auth-form", "guide-steps"] };
  45  | /** Scripted specs: no hosted model, as on a static host, and the switch on. */
  46  | const scriptedSwitchOn = (page: Page) =>
  47  |   page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"], blocks: SWITCH_ON }) }));
  48  | 
  49  | /** The deployed origin offers Hosted; /api/propose answers from `answer` and keeps every body. */
  50  | async function stubGateway(page: Page, answer: (body: Json, kind: "plan" | "block" | "generation", n: number) => { status: number; body: unknown }) {
  51  |   const bodies: Array<{ kind: "plan" | "block" | "generation"; body: Json }> = [];
  52  |   await page.route("**/api/models", (route) =>
  53  |     route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"], blocks: SWITCH_ON }) }),
  54  |   );
  55  |   await page.route("**/api/propose", (route) => {
  56  |     const body = JSON.parse(route.request().postData() ?? "{}") as Json;
  57  |     const schema = (body.jsonSchema ?? {}) as Json;
  58  |     const kind = "$defs" in schema ? "generation" : schema.properties?.block?.const || schema.anyOf ? "block" : "plan";
  59  |     bodies.push({ kind, body });
  60  |     const reply = answer(body, kind, bodies.length - 1);
  61  |     return route.fulfill({ status: reply.status, contentType: "application/json", body: JSON.stringify(reply.body) });
  62  |   });
  63  |   return bodies;
  64  | }
  65  | const ok = (json: unknown) => ({ status: 200, body: { json, raw: JSON.stringify(json), model: "claude-haiku-4.5", usage: { inputTokens: 1000, outputTokens: 50 }, calls: [{ inputTokens: 1000, outputTokens: 50, outcome: "ok", durationMs: 400 }] } });
  66  | const planFor = (intent: string, block: string | null) => ok({ intent, feasible: true, restated: `A ${intent} surface.`, reason: "it fits", block, blockReason: block ? `the goal is a ${block}` : "nothing fits" });
  67  | const providerDown = () => ({ status: 502, body: { error: "provider-unavailable", cause: "provider", message: "The shared generation gateway is busy right now.", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 45000 }] } });
  68  | 
  69  | test("the Settings preference persists across a reload, and each reference reports its blocks and their status", async ({ page }) => {
  70  |   await page.goto("/");
  71  |   await page.getByTestId("nav-settings").click();
  72  |   const toggle = page.getByTestId("experimental-blocks");
  73  |   await expect(toggle).not.toBeChecked();
  74  |   await toggle.check();
  75  |   await expect(page.getByTestId("experimental-blocks-shadcn")).toContainText(/binding ok/);
  76  |   await expect(page.getByTestId("experimental-blocks-shadcn")).toContainText("auth-form (approved)");
  77  |   await expect(page.getByTestId("experimental-blocks-astryx")).toContainText("records-table (approved)");
  78  |   await page.reload();
  79  |   await page.getByTestId("nav-settings").click();
  80  |   await expect(page.getByTestId("experimental-blocks")).toBeChecked();
  81  |   // The workspace appearance choices render after the page: scan once they are there, so the scan never races them.
  82  |   await expect(page.getByTestId("appearance")).toBeVisible();
  83  |   expect((await scan(page)).violations).toEqual([]);
  84  | });
  85  | 
  86  | test("scripted: a sign-in goal on shadcn expands auth-form at attempt 0, passes, costs no model call, and accepts with provenance", async ({ page }) => {
  87  |   await preferenceOn(page);
  88  |   await scriptedSwitchOn(page);
  89  |   await page.goto("/");
  90  |   await newProject(page, "Blocks scripted");
  91  |   // V6b: the request is made in New…
  92  |   await askForScreen(page, "a sign-in form with email and password", { model: "scripted", intent: "structured-input" });
  93  |   await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  94  | 
  95  |   const row = page.getByTestId("build-block-1");
  96  |   await expect(row).toContainText("block auth-form v1");
  97  |   await expect(row).toContainText("expanded");
  98  |   await expect(page.getByTestId("build-block-note-1")).toContainText("Interface block: auth-form");
  99  |   await expect(page.getByTestId("build-pipeline-1")).toContainText("outcome: passed");
  100 |   await expect(page.getByTestId("build-receipt-1")).toContainText("no model calls (scripted)");
  101 |   await expect(page.getByTestId("build-canvas-1")).toContainText(/sign in/i);
  102 |   expect((await scan(page)).violations).toEqual([]);
  103 | 
  104 |   // V6b: the draft, and its block row, leave the stage once kept; the row is read before Keep.
  105 |   const rowText = (await row.textContent()) ?? "";
  106 |   await keepDraft(page);
  107 |   await expect(keptScreenId(page)).toContainText(/ex\.chat-\d+/);
  108 |   const provenance = await page.evaluate(() => {
  109 |     const out: Record<string, unknown> = {};
  110 |     for (let i = 0; i < localStorage.length; i++) {
  111 |       const key = localStorage.key(i)!;
  112 |       if (key.startsWith("composer.project.blocks.")) out[key] = JSON.parse(localStorage.getItem(key)!);
  113 |     }
  114 |     return out;
  115 |   });
  116 |   const maps = Object.values(provenance) as Json[];
  117 |   expect(maps).toHaveLength(1);
  118 |   const entry = Object.values(maps[0]!)[0] as Json;
  119 |   expect(entry).toMatchObject({ v: 1, block: "auth-form", version: 1, intent: "structured-input", encoding: "named" });
  120 |   expect(entry.expansionDigest).toMatch(/^[0-9a-f]{64}$/);
  121 |   expect(Object.keys(entry.call).every((k) => ["block", "version", "mode", "title", "fields", "intro", "providers", "recovery"].includes(k))).toBe(true);
  122 |   expect(rowText).toContain(String(entry.expansionDigest).slice(0, 12));
  123 | });
  124 | 
  125 | test("the beta's Catalog export carries the action manifest: the accepted auth-form surface binds its actions by surface and name, and nothing else binds", async ({ page }) => {
  126 |   await preferenceOn(page);
  127 |   await scriptedSwitchOn(page);
  128 |   await page.goto("/");
  129 |   await newProject(page, "Blocks export");
```