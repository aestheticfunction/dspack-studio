import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

/**
 * Hosted/demo smoke for the Composer product (served from the static export).
 *
 * Exercises the product a first-time visitor actually meets: the Projects hub,
 * creating a named project from a governed design system, the goal-first Build
 * (scripted, deterministic — no model calls in CI), design-system neutrality
 * across shadcn and Astryx, the provider Settings, and client hygiene (no
 * private hosts, local paths, or key material in any response body).
 *
 * Everything runs in-browser against the shipped references; the only network
 * call is the static assets. `/api/*` and the local agent are absent here, so
 * the model list is scripted-only and hosted-ai/agent are exercised live
 * post-deploy.
 */

/** Start a fresh project from a governed reference and land in Build. */
async function newProject(page: Page, source: "shadcn" | "astryx", name: string) {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId(`new-source-${source}`).click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText(name);
}

/** A deterministic scripted build for an intent that has a worked example. */
async function scriptedBuild(page: Page, intent: string, goal: string) {
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-intent").selectOption(intent);
  await page.getByTestId("build-prompt").fill(goal);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
}

/**
 * A scripted edit of turn `turn - 1`. A Demo replay of a sample the project
 * already has is never saved (it would only add a second prompt for the same
 * surface: M0 trust fix a); the scripted edit is a new surface to keep.
 */
async function scriptedEdit(page: Page, turn: number) {
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId(`build-gate-summary-${turn}`)).toContainText("Follows your design-system rules", { timeout: 30_000 });
}

test("first run is the Projects hub, and it loads clean", async ({ page }) => {
  const consoleErrors: string[] = [];
  const failed: string[] = [];
  const expected = (s: string) => /\/api\/models|localhost:8787|ERR_CONNECTION_REFUSED|favicon/.test(s);
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  page.on("requestfailed", (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && failed.push(`${r.url()} ${r.status()}`));

  await page.goto("/");
  // Editorial masthead + the new-project affordance — a welcome, not an error.
  await expect(page.getByTestId("new-project")).toBeVisible();
  await expect(page.getByTestId("new-source-shadcn")).toBeVisible();
  await expect(page.getByTestId("new-source-astryx")).toBeVisible();
  await expect(page.getByTestId("projects-empty")).toBeVisible();

  expect(consoleErrors.filter((e) => !expected(e))).toEqual([]);
  expect(failed.filter((f) => !expected(f))).toEqual([]);
});

test("create a named project from shadcn, then goal-first BUILD renders a governed surface", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Billing settings");

  // The governed context is INFERRED — the front door is a goal, not a taxonomy.
  await expect(page.getByTestId("build-intent")).toHaveValue("");
  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");

  // Governance translated to plain outcomes.
  const summary = page.getByTestId("build-gate-summary-1");
  await expect(summary).toContainText("Uses only approved components");
  // The surface renders natively (shadcn) and the rigorous evidence stays one expander away.
  await expect(page.getByTestId("build-canvas-1")).toContainText(/delete/i);
  await expect(page.getByTestId("build-pipeline-1")).toContainText("outcome: passed");
});

test("every turn states what it cost: scripted makes no model call; a failed hosted turn still shows its tokens", async ({ page }) => {
  // Stand in for the deployed origin: Hosted is offered, the plan call
  // succeeds, and the generation request comes back unusable twice (the
  // Worker's retry), so the turn ends failed-adapter. Before Phase 0.5 that
  // turn reported nothing about the three provider calls it had paid for.
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }),
  );
  await page.route("**/api/propose", (route) => {
    const request = JSON.parse(route.request().postData() ?? "{}") as { jsonSchema?: Record<string, unknown> };
    const generation = !!request.jsonSchema && "$defs" in request.jsonSchema;
    const body = generation
      ? {
          error: "provider-unavailable",
          cause: "unusable-output",
          message: "Hosted generation did not return a usable proposal.",
          usage: { inputTokens: 112000, outputTokens: 60 },
          calls: [
            { inputTokens: 56000, outputTokens: 30, outcome: "unusable-output", durationMs: 900 },
            { inputTokens: 56000, outputTokens: 30, outcome: "unusable-output", durationMs: 800 },
          ],
        }
      : {
          json: { intent: "destructive-action", feasible: true, restated: "Let people permanently delete their account." },
          model: "claude-haiku-4.5",
          usage: { inputTokens: 1900, outputTokens: 45 },
          calls: [{ inputTokens: 1900, outputTokens: 45, outcome: "ok", durationMs: 600 }],
        };
    return route.fulfill({ status: generation ? 502 : 200, contentType: "application/json", body: JSON.stringify(body) });
  });

  await page.goto("/");
  await newProject(page, "shadcn", "Receipts");

  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");
  await expect(page.getByTestId("build-receipt-1")).toContainText("no model calls (scripted)");
  await expect(page.getByTestId("build-receipt-1")).toContainText(/total \d+\.\d s/);

  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-intent").selectOption("");
  await page.getByTestId("build-prompt").fill("let people permanently delete their account");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-failure-2")).toBeVisible({ timeout: 30_000 });
  const receipt = page.getByTestId("build-receipt-2");
  await expect(receipt).toContainText("3 model calls (plan 1, generate 2)");
  await expect(receipt).toContainText("113,900 input + 105 output tokens, provider-reported");
  await expect(receipt).toContainText(/planning \d+\.\d s/);
});

test("a hosted flow plan that falls back to the deterministic outline says so, and never claims no model call", async ({ page }) => {
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }),
  );
  await page.route("**/api/propose", (route) =>
    route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({
        error: "provider-unavailable",
        cause: "provider",
        message: "Hosted generation did not return a usable proposal.",
        usage: null,
        calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 45000 }],
      }),
    }),
  );
  await page.goto("/");
  await newProject(page, "shadcn", "Flow fallback");
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-mode-flow").click();
  await page.getByTestId("build-flow-goal").fill("Show one order in full detail. Let people delete their account.");
  await page.getByTestId("flow-plan-run").click();

  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  await expect(page.getByTestId("flow-plan-source")).toContainText(/deterministic outline/i);
  await expect(page.getByTestId("flow-plan-source")).not.toContainText(/no model call/i);
  await expect(page.getByTestId("flow-plan-receipt")).toHaveText("1 model call (flow-plan 1) · usage not reported");
});

test("the saved project appears on the hub and reopens", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Reopen me");
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("projects-grid")).toContainText("Reopen me");
  // A reload restores the last-opened project straight into Build.
  await page.reload();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText("Reopen me");
});

test("a project exports to a portable file and imports back, ready to keep building", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Portable project");

  // Export the open project — capture the download and confirm it's the
  // dedicated project artifact, not a catalog.
  await page.getByTestId("nav-projects").click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator('[data-testid^="project-export-"]').first().click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.composerproject\.json$/);
  const file = await download.path();

  // Import the same file: a NEW project is created and opens straight into Build.
  await page.getByTestId("import-project-input").setInputFiles(file!);
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("project-context")).toContainText("Portable project");

  // Continue working: a governed build runs on the imported vocabulary.
  await scriptedBuild(page, "destructive-action", "let people delete their account");
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Uses only approved components");

  // The hub now shows the imported project, distinctly labelled from a reference.
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("projects-grid")).toContainText("Imported");
});

test("a built surface becomes first-class project content: accept → Preview default → Surfaces → reload → export", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Ownership");
  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");
  // The unedited replay is a sample the project already has: nothing to save.
  await expect(page.getByTestId("build-already-1")).toContainText("Already in your project");
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  await scriptedEdit(page, 2);

  // Accept in the BROWSER — no agent required to own browser-authored work.
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);

  // Preview opens on the project's OWN surface, with the reference corpus
  // clearly separated — never one anonymous list.
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("surface-ex.chat-1")).toBeVisible();
  await expect(page.getByTestId("surface-ex.chat-1")).toHaveClass(/st-btn--active/); // the default
  await expect(page.getByTestId("preview-reference-surfaces")).toContainText("Reference surfaces");
  await expect(page.getByTestId("preview-no-project-surfaces")).toHaveCount(0);

  // Honest wireframe fallback: a reference surface using Switch/Separator
  // renders through wireframe stand-ins under the native registry — never
  // raw [unimplemented:] text, and never a serialized props dump — and the
  // caption says so plainly.
  await page.getByTestId("registry-shadcn").click();
  await page.getByTestId("surface-ex.notification-preferences").click();
  await expect(page.getByTestId("registry-coverage")).toContainText("render as wireframe");
  await expect(page.locator('[data-project-canvas] [data-wireframe]').first()).toBeVisible();
  await expect(page.locator('[data-project-canvas]')).not.toContainText("[unimplemented:");
  await expect(page.locator("[data-project-canvas]")).not.toContainText('columns=["');

  // Surfaces: project-owned content separate from the reference corpus.
  await page.getByTestId("nav-surfaces").click();
  await expect(page.getByTestId("scenario-ex.chat-1")).toBeVisible();
  await expect(page.getByTestId("scenarios-reference")).toContainText("Reference surfaces");

  // The authored surface SURVIVES a reload (the persisted delta).
  await page.reload();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("surface-ex.chat-1")).toBeVisible();

  // Export without leaving the work — and the export carries the surface.
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("project-export").click()]);
  expect(download.suggestedFilename()).toMatch(/\.composerproject\.json$/);
  const fs = await import("node:fs/promises");
  const exported = await fs.readFile((await download.path())!, "utf8");
  expect(exported).toContain("ex.chat-1");
});

test("a fresh project's Preview is honest: no project surfaces yet, references labeled as references", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Fresh");
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("preview-no-project-surfaces")).toBeVisible();
  await expect(page.getByTestId("preview-reference-surfaces")).toContainText("Reference surfaces");
  // Inspecting a reference surface states what it is.
  await page.getByTestId("surface-ex.delete-account-confirmation").click();
  await expect(page.locator("body")).toContainText("teaching material, not part of your project");
});

/**
 * B5/B7/B8/C9 — the FIRST IMPRESSION, end to end. One scripted build and one
 * accept is the whole journey a newcomer takes; everything asserted here is
 * what they see immediately afterwards.
 */
test("first run: the project previews as ITSELF, the user's work leads with a human label, and Flows is one click away", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "First impression");
  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");
  await scriptedEdit(page, 2);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);

  await page.getByTestId("nav-preview").click();

  // B5 — Preview opens on the project's OWN design system, not the wireframe.
  await expect(page.getByTestId("registry-shadcn")).toHaveClass(/st-btn--active/);
  await expect(page.getByTestId("registry-wireframe")).not.toHaveClass(/st-btn--active/);
  await expect(page.locator('[data-project-canvas][data-design-system="shadcn"]')).toBeVisible();

  // B8 — the user's own surface is the FIRST surface in the picker.
  const own = page.getByTestId("surface-ex.chat-1");
  await expect(page.locator('[data-testid^="surface-ex."]').first()).toHaveAttribute("data-testid", "surface-ex.chat-1");
  await expect(own).toHaveClass(/st-btn--active/);

  // B7 — it reads as what it is; the canonical id stays beside it as
  // metadata, never as the headline. A scripted build is a demo replay of a
  // saved surface, so it is named for that surface, never for the words typed
  // (M0 trust fix: a replay must not read as the answer to a request).
  await expect(own).toContainText("(demo replay)");
  await expect(own).not.toContainText("let people permanently delete their account");
  await expect(own).toContainText("ex.chat-1");
  await expect(page.getByTestId("preview-your-surfaces")).toContainText("Your surfaces");

  // B8 — the three reference surfaces the emitter refuses are DEMOTED, not
  // hidden: one honest disclosure instead of three red rows at first contact.
  await expect(page.getByTestId("preview-reference-refused")).toContainText("3 reference surfaces");
  await expect(page.getByTestId("surface-refused-ex.docs-article-trail")).toBeHidden();
  await page.getByTestId("preview-reference-refused").click();
  await expect(page.getByTestId("surface-refused-ex.docs-article-trail")).toBeVisible();

  // C9 — Flows is in the primary navigation, one click from anywhere.
  await page.getByTestId("nav-flows").click();
  await expect(page.getByTestId("preview-flows")).toBeVisible();
  await expect(page.getByTestId("flows-empty")).toBeVisible();
});

/**
 * M0 trust fix (a): a demo replay is never presented, or saved, as the answer
 * to an unrelated request. The hotel request is the case found in the live
 * audit: scripted mode replays the project's plan-comparison surface for it.
 */
const HOTEL =
  "Create a hotel reservation experience where a user can search for hotels by destination, check-in date, check-out date and number of guests, compare available hotels, select a hotel and room, review the reservation details, and confirm the booking.";

async function exportedExamples(page: Page) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("project-export").click()]);
  return (JSON.parse(readFileSync((await download.path())!, "utf8")) as {
    contract: { examples: Array<{ id: string; name?: string; prompt?: string; description?: string; surface: unknown; "x-source"?: unknown }> };
  }).contract.examples;
}

test("a demo replay names what it replays, adds no duplicate, and a scripted edit of it is saved under that sample", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "astryx", "Replay honesty");
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });

  // Before the result: what it is, and what it is not.
  const notice = page.getByTestId("build-replay-1");
  await expect(notice).toContainText("Demo replay, not generated from your request");
  await expect(notice).toContainText("Plan comparison");
  await expect(notice).toContainText("ex.plan-comparison");
  // The unedited replay IS that sample: saving it would add the same surface
  // under a second prompt (a duplicate few-shot pairing). Nothing is offered.
  await expect(page.getByTestId("build-already-1")).toContainText("Already in your project as “Plan comparison” ex.plan-comparison");
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);

  // A scripted "refinement" never applies the instruction, and says so.
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-gate-summary-2")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-replay-2")).toContainText("Demo replay: your instruction was not applied");
  await expect(page.getByTestId("build-replay-2")).toContainText("this thread started from “Plan comparison”");
  await expect(page.getByTestId("build-accept-2")).toHaveText("Add this sample to project");

  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText("Plan comparison (demo replay)");

  // The saved record: the sample's own prompt, where it came from, and no trace
  // of the typed request or the unapplied instruction. A1 (SP-3): where it came
  // from is a structured `x-source` record, no longer a sentence written into
  // the description, which is the designer's to write.
  const examples = await exportedExamples(page);
  const source = examples.find((e) => e.id === "ex.plan-comparison")!;
  const saved = examples.find((e) => e.id === "ex.chat-1")!;
  expect(saved.name).toBe("Plan comparison (demo replay)");
  expect(saved.prompt).toBe(source.prompt);
  expect(saved.description).toBeUndefined();
  expect(saved["x-source"]).toEqual({ kind: "example-replay", example: { id: "ex.plan-comparison", name: "Plan comparison" }, system: { name: "Astryx", version: "0.1.4" } });
  expect(JSON.stringify(saved)).not.toContain("hotel");
  expect(JSON.stringify(saved)).not.toContain("clearer");
});

/**
 * A model's work is recorded under the words it applied. /api/models and
 * /api/propose are stubbed, so no model is called: planning answers with a
 * fixed purpose, generation answers with a fixed surface.
 */
async function stubHosted(page: Page, intent: string, surface: unknown) {
  const posts: Array<{ kind: "plan" | "generation"; body: Record<string, any> }> = [];
  await page.route("**/api/models", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }));
  await page.route("**/api/propose", (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, any>;
    const kind = "$defs" in (body.jsonSchema ?? {}) ? "generation" : "plan";
    posts.push({ kind, body });
    const out = kind === "plan" ? { intent, feasible: true, restated: "A stubbed restatement.", reason: "stub" } : surface;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ json: out, raw: JSON.stringify(out), model: "stub", usage: { inputTokens: 1, outputTokens: 1 }, calls: [{ inputTokens: 1, outputTokens: 1, outcome: "ok", durationMs: 1 }] }),
    });
  });
  return posts;
}

function astryxExample(id: string) {
  const doc = JSON.parse(readFileSync(new URL("../apps/composer/astryx-project/astryx.dspack.json", import.meta.url), "utf8")) as {
    examples: Array<{ id: string; name: string; prompt: string; surface: unknown }>;
  };
  return doc.examples.find((e) => e.id === id)!;
}

test("a model's refinement of a demo replay keeps the replay ancestry, is not called a replay, and never records the typed request", async ({ page }) => {
  const sample = astryxExample("ex.plan-comparison");
  const refined = JSON.parse(JSON.stringify(sample.surface).replace('"Choose a plan"', '"Choose a yearly plan"'));
  expect(JSON.stringify(refined)).toContain("Choose a yearly plan");
  const posts = await stubHosted(page, "transactional-review", refined);
  await page.goto("/");
  await newProject(page, "astryx", "Replay ancestry");
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });

  // A real model applies the refinement to the replayed sample.
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-prompt").fill("add a yearly price");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-gate-summary-2")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  expect(posts.filter((p) => p.kind === "generation")).toHaveLength(1);
  await expect(page.getByTestId("build-canvas-2")).toContainText("Choose a yearly plan");
  const notice = page.getByTestId("build-replay-2");
  await expect(notice).toContainText("Refined from a demo sample");
  await expect(notice).toContainText("Plan comparison");
  await expect(notice).not.toContainText("Demo replay");
  await expect(page.getByTestId("build-accept-2")).toHaveText("Add to project");
  await expect(page.getByTestId("build-accept-note-2")).toContainText("“Plan comparison (refined)”");

  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText("Plan comparison (refined)");
  const saved = (await exportedExamples(page)).find((e) => e.id === "ex.chat-1")!;
  expect(saved.name).toBe("Plan comparison (refined)");
  expect(saved.prompt).toBe(`${sample.prompt} — refined: add a yearly price`);
  expect(saved.description).toContain("Refined by a model from the demo sample ex.plan-comparison");
  expect(saved.name).not.toContain("demo replay");
  expect(JSON.stringify(saved)).not.toContain("hotel");
});

test("a generated build is titled and saved under the request that produced it", async ({ page }) => {
  const surface = JSON.parse(JSON.stringify(astryxExample("ex.plan-comparison").surface).replace('"Choose a plan"', '"Pick a support plan"'));
  await stubHosted(page, "transactional-review", surface);
  const goal = "let a customer compare our support plans and pick one";
  await page.goto("/");
  await newProject(page, "astryx", "Generated provenance");
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-prompt").fill(goal);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-replay-1")).toHaveCount(0);
  await expect(page.getByTestId("build-accept-1")).toHaveText("Add to project");
  await page.getByTestId("build-accept-1").click();
  await expect(page.getByTestId("build-accepted-1")).toContainText(goal);
  const saved = (await exportedExamples(page)).find((e) => e.id === "ex.chat-1")!;
  expect(saved.name).toBe(goal);
  expect(saved.prompt).toBe(goal);
  expect(saved).not.toHaveProperty("description");
});

/**
 * M0 trust fix (b): passing the design system's rules is not the same as doing
 * what was asked, and whether anything can generate is said before typing.
 */
test("with only the scripted twin, the hub and Build say generation is unavailable before anyone types", async ({ page }) => {
  // /api/models is stubbed to scripted only, as production answers while its
  // kill switch is off, so this holds wherever the spec runs: this spec also
  // runs against production after a deploy, where hosted AI may be on. The
  // answer is delayed: until it arrives nothing is claimed either way.
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/models", async (route) => {
    await answered;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) });
  });
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  await expect(page.getByTestId("availability-hub")).toHaveCount(0);
  answer();
  await expect(page.getByTestId("availability-hub")).toContainText("AI generation is not available here right now");
  await newProject(page, "astryx", "Availability");
  await expect(page.getByTestId("availability-build")).toContainText("do not answer what you type");
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill("a booking for a hotel room");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  // One notice per turn: the replay notice says it does not answer the
  // request, so no second fulfilment line repeats it.
  await expect(page.getByTestId("build-replay-1")).toContainText("Demo replay, not generated from your request");
  await expect(page.getByTestId("build-fulfilment-1")).toHaveCount(0);
  // A scripted edit is no answer either, and says so once.
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-gate-summary-2")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-replay-2")).toContainText("your instruction was not applied");
  await expect(page.getByTestId("build-fulfilment-2")).toHaveCount(0);
});

test("a passing hosted build separates rule checks from doing what was asked, and no availability warning shows", async ({ page }) => {
  const contract = JSON.parse(
    readFileSync(fileURLToPath(new URL("../apps/composer/shadcn-v3-project/shadcn-ui.dspack.json", import.meta.url)), "utf8"),
  ) as { examples: Array<{ intent: string; surface: unknown }> };
  const surface = contract.examples.find((e) => e.intent === "destructive-action")!.surface;
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }),
  );
  await page.route("**/api/propose", (route) => {
    const request = JSON.parse(route.request().postData() ?? "{}") as { jsonSchema?: Record<string, unknown> };
    const generation = !!request.jsonSchema && "$defs" in request.jsonSchema;
    const json = generation ? surface : { intent: "destructive-action", feasible: true, restated: "Let people permanently delete their account." };
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ json, model: "claude-haiku-4.5", usage: { inputTokens: 100, outputTokens: 10 }, calls: [{ inputTokens: 100, outputTokens: 10, outcome: "ok", durationMs: 10 }] }),
    });
  });
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  await expect(page.getByTestId("availability-hub")).toHaveCount(0);
  await newProject(page, "shadcn", "Fulfilment");
  await expect(page.getByTestId("availability-build")).toHaveCount(0);
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-prompt").fill("let people permanently delete their account");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-fulfilment-1")).toContainText("They do not confirm it does what you asked");
});

/**
 * M0 trust fix (c): page structure a screen-reader or keyboard user can rely on.
 * Every working view names itself with one h1; the navigation says which view
 * is current; the first Tab reaches a skip link that lands on the content.
 */
test("every working view has one h1, the navigation marks the current view, and a skip link reaches the content", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("example-open-astryx").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  const views: Array<[string, RegExp]> = [
    ["build", /build/i],
    ["preview", /preview/i],
    ["surfaces", /surfaces/i],
    ["flows", /flows/i],
    ["inventory", /catalog/i],
    ["governance", /governance/i],
    ["validate", /checks/i],
    ["settings", /settings/i],
  ];
  for (const [id, name] of views) {
    await page.getByTestId(`nav-${id}`).click();
    const h1 = page.locator("main h1");
    await expect(h1, `view ${id}`).toHaveCount(1);
    await expect(h1).toHaveText(name);
    await expect(page.getByTestId(`nav-${id}`)).toHaveAttribute("aria-current", "page");
    await expect(page.locator('nav[aria-label="Primary"] [aria-current="page"], [data-testid="nav-settings"][aria-current="page"]')).toHaveCount(1);
  }
  // Views opened from inside a view are named too: a component from the
  // Catalog, and the Surfaces editor for a new and an existing surface.
  await page.getByTestId("nav-inventory").click();
  await page.locator('[data-testid^="inventory-"]').first().click();
  await expect(page.locator("main h1")).toHaveCount(1);
  await page.getByTestId("nav-surfaces").click();
  await page.locator('[data-testid^="edit-ex."], [data-testid^="copy-ex."]').first().click();
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(page.locator("main h1")).toHaveText(/(Edit|New) surface/);

  // From a fresh load, the first Tab stop is the skip link.
  await page.goto("/");
  await expect(page.getByTestId("new-project")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("skip-link")).toBeFocused();
  await expect(page.getByTestId("skip-link")).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
});

/** M0 trust fix (d): Checks reflows at phone width; long findings scroll in their own region. */
test("Checks does not scroll the page sideways at 390 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByTestId("example-open-astryx").click();
  await page.getByTestId("nav-validate").click();
  await expect(page.locator("main table").first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page scrolls sideways by this many pixels").toBeLessThanOrEqual(0);
  await expect(page.getByTestId("findings-scroll").first()).toBeVisible();
});

/**
 * Checks' findings regions: each has its own name; each is a keyboard stop
 * only while it scrolls; and the view passes axe at desktop and phone width.
 */
test("Checks: distinct region names, a tab stop only where it scrolls, and no axe violations", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("example-open-astryx").click();
  await page.getByTestId("nav-validate").click();
  await expect(page.locator("main table").first()).toBeVisible();
  await page.getByTestId("fidelity-notes").locator("summary").click();
  const regions = page.getByTestId("findings-scroll");
  const names = await regions.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(new Set(names).size, `region names: ${names.join(", ")}`).toBe(names.length);
  expect(names).toContain("Fidelity notes");
  const scan = async (label: string) => {
    const result = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`), label).toEqual([]);
  };
  // Desktop: wide enough that nothing scrolls, so nothing is a tab stop.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const region of await regions.all()) {
    const scrolls = await region.evaluate((e) => e.scrollWidth > e.clientWidth + 1);
    expect(await region.getAttribute("tabindex"), "tab stop iff it scrolls").toBe(scrolls ? "0" : null);
  }
  await scan("Checks at 1440 px");
  // Phone: the regions that now scroll become tab stops.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => regions.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).every((e) => e.getAttribute("tabindex") === "0"))).toBe(true);
  await scan("Checks at 390 px");
});

test("Examples are teaching material: separate section, ephemeral read-only workspace, duplicate to keep", async ({ page }) => {
  await page.goto("/");
  // The hub separates Examples from Your projects.
  await expect(page.getByTestId("examples-section")).toBeVisible();
  await expect(page.getByTestId("example-shadcn")).toContainText("read-only");

  // Opening an example is labeled, and never becomes "your" project.
  await page.getByTestId("example-open-shadcn").click();
  await expect(page.getByTestId("example-banner")).toContainText("read-only reference");
  await expect(page.getByTestId("project-context")).toContainText("Example");
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("projects-empty")).toBeVisible(); // not in Your projects

  // A reload does NOT resurrect the example (no lastOpened) — the hub, honestly.
  await page.reload();
  await expect(page.getByTestId("projects-empty")).toBeVisible();
  await expect(page.getByTestId("example-banner")).toHaveCount(0);

  // Duplicate makes it yours, as a normal project.
  await page.getByTestId("example-open-shadcn").click();
  await expect(page.getByTestId("example-banner")).toBeVisible();
  await page.getByTestId("example-duplicate").click();
  await expect(page.getByTestId("project-context")).toContainText("My shadcn/ui project");
  await expect(page.getByTestId("example-banner")).toHaveCount(0);
  await page.getByTestId("nav-projects").click();
  await expect(page.getByTestId("projects-grid")).toContainText("My shadcn/ui project");
});

test("project lifecycle: rename, duplicate, switch, and remove — as first-class objects", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Lifecycle");
  await page.getByTestId("nav-projects").click();
  const grid = page.getByTestId("projects-grid");

  // Target every action by the project's exact id, read from its card.
  const firstCard = grid.locator(".af-card").first();
  await expect(firstCard).toContainText(/shadcn/i); // a user project shows its governed source
  const id = (await firstCard.getAttribute("data-testid"))!.replace("project-", "");

  // Rename
  await page.getByTestId(`project-rename-${id}`).click();
  await page.getByTestId(`project-rename-input-${id}`).fill("Lifecycle renamed");
  await page.getByTestId(`project-rename-input-${id}`).press("Enter");
  await expect(grid).toContainText("Lifecycle renamed");

  // Duplicate
  await page.getByTestId(`project-duplicate-${id}`).click();
  await expect(grid).toContainText("Lifecycle renamed copy");

  // Switch into the original, confirm it's active, return to the hub
  await page.getByTestId(`project-build-${id}`).click();
  await expect(page.getByTestId("project-context")).toContainText("Lifecycle renamed");
  await page.getByTestId("nav-projects").click();

  // Remove the duplicate (two-step confirm), original survives
  const copyId = (await grid.locator(".af-card").filter({ hasText: "Lifecycle renamed copy" }).first().getAttribute("data-testid"))!.replace(
    "project-",
    "",
  );
  await page.getByTestId(`project-delete-${copyId}`).click();
  await page.getByTestId(`project-delete-confirm-${copyId}`).click();
  await expect(grid).not.toContainText("Lifecycle renamed copy");
  await expect(grid).toContainText("Lifecycle renamed");
});

test("design-system neutrality: Astryx traverses the SAME product with its own vocabulary", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "astryx", "Scheduling");
  // Astryx's own governed intents drive the planner, not shadcn's.
  await expect(page.getByTestId("build-intent")).toContainText("scheduling");
  await scriptedBuild(page, "destructive-action", "a confirmation for deleting a project");
  await expect(page.getByTestId("build-canvas-1")).toContainText(/delete/i);
  await expect(page.getByTestId("build-pipeline-1")).toContainText("outcome: passed");

  // Preview offers wireframe + the project's OWN native registry (Astryx).
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("registry-astryx")).toBeVisible();
});

test("Settings states provider options honestly and the appearance control applies", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Settings check");
  await page.getByTestId("nav-settings").click();
  // Provider choice is understandable; onboarding is honest when nothing local is running.
  await expect(page.getByTestId("provider-model-scripted")).toBeVisible();
  await expect(page.getByTestId("agent-status")).toContainText(/not running|connected/i);
  await expect(page.getByTestId("local-onboarding")).toBeVisible();
  // Appearance is a real preference.
  await page.getByTestId("theme-ember").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ember");
  await page.getByTestId("theme-default").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "ember");
});

/**
 * With no agent running, "Local AI" is unreachable — and that is a setup step,
 * not a product failure. This is the agent-ABSENT half of provider
 * configuration; the configured-and-connected half needs a real agent and a
 * real endpoint, and lives in composer-settings.spec.ts (agent config).
 *
 * The agent probe is blocked outright rather than assumed absent, so the
 * assertion means the same thing on a developer machine that happens to have
 * the agent running as it does in CI and on the deployed site.
 */
test("with no agent running, Local AI is honestly unavailable rather than a dead-looking form", async ({ page }) => {
  await page.route((url) => url.hostname === "localhost" && url.port === "8787", (route) => route.abort());
  await page.goto("/");
  await page.getByTestId("nav-settings").click();

  await expect(page.getByTestId("agent-status")).toContainText("Agent not running");

  // Onboarding names the two real steps, in order: a runner, then the bridge.
  const onboarding = page.getByTestId("local-onboarding");
  await expect(onboarding).toContainText("Ollama");
  await expect(onboarding).toContainText("pnpm --filter agent dev");

  // Nothing pretends to be configurable: both provider forms are inert, so a
  // person cannot type an endpoint that could never be reached.
  await expect(page.getByTestId("provider-ollama")).toBeVisible();
  await expect(page.getByTestId("provider-openai")).toBeVisible();
  for (const id of ["ollama-url", "ollama-test", "openai-url", "openai-key", "openai-test"]) {
    await expect(page.getByTestId(id)).toBeDisabled();
  }

  // And the path that DOES work here is offered plainly.
  await expect(page.getByTestId("provider-model-scripted")).toBeEnabled();
  await expect(page.getByTestId("active-provider")).not.toBeEmpty();
});

test("flows: create, walk, advance, persist, and round-trip through export/import", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Flow walkthrough");

  // Two accepted surfaces to compose: a record detail whose buttons carry
  // known emitted actions, then a destructive confirmation.
  await scriptedBuild(page, "record-detail", "show one order in full detail");
  await scriptedEdit(page, 2);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText("ex.chat-1");
  await page.getByTestId("build-intent").selectOption("destructive-action");
  await page.getByTestId("build-prompt").fill("let people permanently delete their account");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-3")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await scriptedEdit(page, 4);
  await page.getByTestId("build-accept-4").click();
  await expect(page.getByTestId("build-accepted-4")).toContainText("ex.chat-2");

  // Author a flow over the two surfaces, in Preview ("Your flows" — a
  // first-class concept, distinct from a single Surface).
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("preview-flows")).toBeVisible();
  await page.getByTestId("new-flow").click();
  await page.getByTestId("flow-name").fill("Order walkthrough");
  await page.getByTestId("flow-step-surface").selectOption("ex.chat-1");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-0").fill("Review the order");
  await page.getByTestId("flow-step-advance-0").fill("download_invoice");
  await page.getByTestId("flow-step-surface").selectOption("ex.chat-2");
  await page.getByTestId("flow-add-step").click();
  await page.getByTestId("flow-step-title-1").fill("Delete the account");
  await page.getByTestId("flow-save").click();

  // Walk it: the navigator shows ordered steps, the CURRENT step's surface
  // renders through the identical single-surface canvas path.
  await page.getByTestId("flow-flow.flow-1").click();
  await expect(page.getByTestId("flow-step-step.review-the-order")).toHaveClass(/st-btn--active/);
  await expect(page.getByTestId("flow-prev")).toBeDisabled();
  await expect(page.locator("[data-project-canvas]")).toContainText(/order/i);
  await page.getByTestId("flow-next").click();
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toHaveClass(/st-btn--active/);
  await expect(page.locator("[data-project-canvas]")).toContainText(/delete/i);
  await expect(page.getByTestId("flow-next")).toBeDisabled();
  await page.getByTestId("flow-prev").click();
  await expect(page.getByTestId("flow-step-step.review-the-order")).toHaveClass(/st-btn--active/);

  // advanceOn (F2): clicking the surface's OWN emitted action advances the
  // step — view-state only — and the action log keeps receiving everything.
  // The record-detail surface's first Button dispatches download_invoice; it
  // carries its label as a CHILD Text node, which the shadcn ButtonRender
  // does not compose into an accessible name yet (an existing renderer-parity
  // gap, not a flows concern), so the click targets the first enabled canvas
  // button and the advance + action log prove which action fired.
  await page.getByTestId("registry-shadcn").click();
  await page.locator("[data-project-canvas] button:not([disabled])").first().click();
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toHaveClass(/st-btn--active/);
  await expect(page.getByTestId("action-log")).toContainText("download_invoice");

  // The flow persists (project data); the walk position does not (view state).
  await page.reload();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("flow-flow.flow-1")).toBeVisible();

  // Checks: the flow gate joins the findings plumbing with a one-line summary.
  await page.getByTestId("nav-validate").click();
  await page.getByTestId("run-validate").click();
  await expect(page.getByTestId("flows-summary")).toContainText("1 flow · 2 steps");
  await expect(page.getByTestId("flows-summary")).toContainText("PASS");

  // Export carries the flows field (version stays 0.1)…
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("project-export").click()]);
  const file = (await download.path())!;
  const fs = await import("node:fs/promises");
  const exported = JSON.parse(await fs.readFile(file, "utf8"));
  expect(exported.composerProjectExport).toBe("0.1");
  expect(exported.flows).toHaveLength(1);
  expect(exported.flows[0].id).toBe("flow.flow-1");
  expect(exported.flows[0].steps.map((s: { surfaceId: string }) => s.surfaceId)).toEqual(["ex.chat-1", "ex.chat-2"]);

  // …and a fresh browser state restores the flow from the file alone.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("projects-empty")).toBeVisible();
  await page.getByTestId("import-project-input").setInputFiles(file);
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("flow-flow.flow-1").click();
  await expect(page.getByTestId("flow-step-step.review-the-order")).toHaveClass(/st-btn--active/);

  // Accept-into-step (Phase B): in the restored project, build once more and
  // target the flow's SECOND step at accept time — the step re-binds to the
  // freshly minted surface, the confirmation says so, and the walk shows it.
  await page.getByTestId("nav-build").click();
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-intent").selectOption("record-detail");
  await page.getByTestId("build-prompt").fill("a refreshed order detail");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await page.getByTestId("build-flow-step").selectOption("flow.flow-1/step.delete-the-account");
  await page.getByTestId("build-accept-1").click();
  await expect(page.getByTestId("build-accepted-1")).toContainText(/ex\.chat-\d+/);
  await expect(page.getByTestId("build-accepted-1")).toContainText("Delete the account"); // the binding, in the confirmation copy
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("flow-flow.flow-1").click();
  await page.getByTestId("flow-next").click();
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toHaveClass(/st-btn--active/);
  await expect(page.locator("[data-project-canvas]")).toContainText(/order/i); // step 2 now renders the re-bound surface
});

test("build a flow: plan deterministically, edit the plan, create the pending flow, build steps, walk it (P4 Phase C)", async ({ page }) => {
  await page.goto("/");
  await newProject(page, "shadcn", "Flow composer");

  // Flow mode is opt-in: the DEFAULT Build render carries no flow-mode
  // elements — the single-surface path is untouched until the toggle.
  await expect(page.getByTestId("build-flow-goal")).toHaveCount(0);
  await expect(page.getByTestId("flow-plan-run")).toHaveCount(0);
  await expect(page.getByTestId("flow-plan-accept")).toHaveCount(0);

  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-mode-flow").click();
  await page
    .getByTestId("build-flow-goal")
    .fill("Show one order in full detail. Let people delete their account. Show a table of the remaining accounts.");
  await page.getByTestId("flow-plan-run").click();

  // Scripted planning is the labeled deterministic outline — and editable.
  await expect(page.getByTestId("flow-plan-editor")).toBeVisible();
  await expect(page.getByTestId("flow-plan-source")).toContainText(/deterministic/i);
  await expect(page.getByTestId("flow-plan-title-2")).toBeVisible(); // 3 sentences → 3 steps
  await page.getByTestId("flow-plan-remove-2").click();
  await expect(page.getByTestId("flow-plan-title-2")).toHaveCount(0);
  await page.getByTestId("flow-plan-title-0").fill("Review the order");
  await page.getByTestId("flow-plan-intent-0").selectOption("record-detail");
  await page.getByTestId("flow-plan-title-1").fill("Delete the account");
  await page.getByTestId("flow-plan-intent-1").selectOption("destructive-action");

  // Create flow & build steps: the flow exists immediately with PENDING
  // steps, then each step runs as an ORDINARY sequential scripted build.
  await page.getByTestId("flow-plan-accept").click();
  await expect(page.getByTestId("build-gate-summary-1")).toContainText("Follows your design-system rules", { timeout: 30_000 });
  await expect(page.getByTestId("build-gate-summary-2")).toContainText("Follows your design-system rules", { timeout: 30_000 });

  // Accept turn 1 — PRE-TARGETED to its step by the driver (Phase B binding).
  // It is a demo replay of a sample the project already has, so nothing new
  // is saved: the step is pointed at that existing surface (M0 trust fix a).
  await expect(page.getByTestId("build-accept-1")).toHaveText("Use it for this flow step");
  await page.getByTestId("build-accept-1").click();
  await expect(page.getByTestId("build-accepted-1")).toContainText("Already in your project");
  await expect(page.getByTestId("build-accepted-1")).toContainText("nothing new was saved");
  await expect(page.getByTestId("build-accepted-1")).toContainText("Review the order");

  // Half-built flow: step 2 is visibly PENDING in Preview — an outline state,
  // never a crash, never a dangling error.
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("flow-flow.flow-1").click();
  await expect(page.getByTestId("flow-step-step.review-the-order")).toHaveClass(/st-btn--active/);
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toBeDisabled();
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toContainText(/pending/i);
  await page.getByTestId("flow-next").click();
  await expect(page.getByTestId("flow-step-pending")).toBeVisible();
  await expect(page.getByTestId("flow-step-pending")).toContainText(/not built yet/i);

  // Back in Build, accept turn 2 into ITS step; the flow completes.
  await page.getByTestId("nav-build").click();
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText("Delete the account");
  await page.getByTestId("nav-preview").click();
  await page.getByTestId("flow-flow.flow-1").click();
  await expect(page.locator("[data-project-canvas]")).toContainText(/order/i);
  await page.getByTestId("flow-next").click();
  await expect(page.getByTestId("flow-step-step.delete-the-account")).toHaveClass(/st-btn--active/);
  await expect(page.locator("[data-project-canvas]")).toContainText(/delete/i);
});

test("client traffic carries no private hosts, local paths, or key material", async ({ page }) => {
  const bodies: string[] = [];
  page.on("response", async (r) => {
    const ct = r.headers()["content-type"] ?? "";
    if (/text|javascript|json|html/.test(ct)) {
      try {
        bodies.push(await r.text());
      } catch {
        /* opaque/streamed body: nothing to scan */
      }
    }
  });
  await page.goto("/");
  await newProject(page, "shadcn", "Hygiene");
  await scriptedBuild(page, "destructive-action", "delete a workspace");

  for (const body of bodies) {
    for (const pattern of [/\/Users\/[a-z]+/i, /sk-[A-Za-z0-9]{20}/, /AKIA[A-Z0-9]{16}/]) {
      expect(body).not.toMatch(pattern);
    }
  }
});

test("a seeded experimental preference changes nothing in the default build: no block row, no Settings section, today's plan request", async ({ page }) => {
  // The flag is folded away at build time, so the preference key is never
  // read. Stubbed routes keep this agent-free and deterministic wherever it
  // runs, the deployed site included.
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }),
  );
  const planBodies: Array<Record<string, any>> = [];
  await page.route("**/api/propose", (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Record<string, any>;
    if (!("$defs" in (body.jsonSchema ?? {}))) planBodies.push(body);
    return route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({ error: "provider-unavailable", cause: "provider", message: "down", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 1 }] }),
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true }));
  });
  await page.goto("/");
  await newProject(page, "shadcn", "Seeded");
  await page.getByTestId("nav-settings").click();
  await expect(page.locator("#experimental-h")).toHaveCount(0);
  await expect(page.getByTestId("experimental-blocks")).toHaveCount(0);

  await page.getByTestId("nav-build").click();
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-prompt").fill("a sign-in form with email and password");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-failure-1")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("build-block-1")).toHaveCount(0);
  await expect(page.getByTestId("build-block-note-1")).toHaveCount(0);
  expect(planBodies).toHaveLength(1);
  expect(planBodies[0]!.jsonSchema.properties).not.toHaveProperty("block");
  expect(planBodies[0]!.jsonSchema.required).not.toContain("block");
  expect(planBodies[0]).not.toHaveProperty("maxCalls");
});

test("the Catalog export is today's: the catalog and each surface's messages, and no action manifest, even with the experimental preference seeded", async ({ page }) => {
  // The action manifest is the beta's alone (docs/blocks/HOST-ACTIONS.md);
  // app/catalog-export.test.ts holds these bytes to the export before it.
  await page.addInitScript(() => {
    localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true }));
  });
  await page.goto("/");
  await newProject(page, "shadcn", "Catalog export");
  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");
  await scriptedEdit(page, 2);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);
  await page.getByTestId("nav-preview").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-catalog").click()]);
  expect(download.suggestedFilename()).toMatch(/-catalog\.json$/);
  const fs = await import("node:fs/promises");
  const text = await fs.readFile((await download.path())!, "utf8");
  const bundle = JSON.parse(text) as Record<string, any>;
  expect(Object.keys(bundle)).toEqual(["a2uiCatalog", "surfaces", "exportedAt"]);
  expect(bundle.surfaces.length).toBeGreaterThan(1);
  for (const surface of bundle.surfaces) expect(Object.keys(surface)).toEqual(["name", "messages"]);
  expect(text).not.toContain("actionManifest");
  expect(text).toBe(JSON.stringify(bundle, null, 2));
});

test("a default build ignores and drops block provenance: an imported file's provenance is never stored, and no Blocks catalog or provenance line appears", async ({ page }) => {
  // A beta export carries blockProvenance; production drops it on import and
  // shows no block UI (docs/blocks/PHASE-2-RELEASE-PLAN.md, §8).
  await page.addInitScript(() => {
    localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true }));
  });
  await page.goto("/");
  await newProject(page, "shadcn", "Beta file");
  await page.getByTestId("nav-projects").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator('[data-testid^="project-export-"]').first().click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as Record<string, any>;
  expect(file).not.toHaveProperty("blockProvenance");
  const id = String(((file.contract?.examples ?? []) as Array<{ id: string }>)[0]?.id ?? "ex.chat-1");
  file.name = "Beta file with provenance";
  file.blockProvenance = { [id]: { v: 1, reference: { name: "shadcn/ui", dspack: "0.4", version: "3.2.0" }, baseSha256: "0".repeat(64), block: "auth-form", version: 1, intent: "structured-input", blockSchemaSha256: "a".repeat(64), encoding: "named", call: {}, expansionDigest: "b".repeat(64) } };
  await page.getByTestId("import-project-input").setInputFiles({ name: "beta.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByTestId("project-context")).toContainText("Beta file with provenance");
  const keys = await page.evaluate(() => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => k.startsWith("composer.project.blocks.")));
  expect(keys).toEqual([]);
  await page.getByTestId("nav-inventory").click();
  await expect(page.getByTestId("catalog-summary")).toBeVisible();
  await expect(page.getByTestId("blocks-catalog")).toHaveCount(0);
  await page.getByTestId("nav-preview").click();
  await expect(page.getByTestId("preview-provenance")).toHaveCount(0);
  await expect(page.getByTestId("preview-host-owned")).toHaveCount(0);
});

/** Step 4's UI and runtime call; the experimental suite's positive control finds each in its artifact. */
const STEP4_MARKERS = ["blocks-catalog", "preview-provenance", "preview-host-owned", "provenanceVerdicts"];
/** Step 5's receipt, diagnostics export and operation header; the positive control finds each in the experimental artifact. */
const STEP5_MARKERS = ["build-beta-receipt", "diagnostics-export", "composer-beta-diagnostics", "x-composer-operation"];

test("the default build has no beta receipt and no diagnostics export, and its hosted requests name no operation", async ({ page }) => {
  // Phase 2 step 5 lives in the experimental build only (docs/blocks/BETA-OPERATIONS.md).
  await page.addInitScript(() => localStorage.setItem("composer.experimental.v1", JSON.stringify({ blocks: true })));
  await page.route("**/api/models", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"] }) }),
  );
  const headers: Array<Record<string, string>> = [];
  await page.route("**/api/propose", (route) => {
    headers.push(route.request().headers());
    return route.fulfill({
      status: 502,
      contentType: "application/json",
      body: JSON.stringify({ error: "provider-unavailable", cause: "provider", message: "down", usage: null, calls: [{ inputTokens: null, outputTokens: null, outcome: "provider-error", durationMs: 1 }] }),
    });
  });
  await page.goto("/");
  await newProject(page, "shadcn", "No beta receipt");
  await scriptedBuild(page, "destructive-action", "let people permanently delete their account");
  await expect(page.getByTestId("build-receipt-1")).toContainText("no model calls (scripted)");
  await expect(page.getByTestId("build-beta-receipt-1")).toHaveCount(0);

  await page.getByTestId("build-model").selectOption("hosted-ai");
  await page.getByTestId("build-prompt").fill("a table of orders");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-receipt-2")).toBeVisible({ timeout: 30_000 });
  expect(headers.length).toBeGreaterThan(0);
  for (const h of headers) expect(Object.keys(h)).not.toContain("x-composer-operation");
  await expect(page.getByTestId("build-beta-receipt-2")).toHaveCount(0);

  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("diagnostics")).toHaveCount(0);
  await expect(page.getByTestId("diagnostics-export")).toHaveCount(0);
});

test("the default build ships no interface-block code (docs/BLOCKS.md: blocks stay out of default builds)", () => {
  // Scans the served artifact on disk, so a lazily loaded chunk cannot hide it.
  const chunks = fileURLToPath(new URL("../apps/composer/out/_next/static/chunks/", import.meta.url));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${dir}${entry.name}/`);
      else if (entry.name.endsWith(".js")) files.push(`${dir}${entry.name}`);
    }
  };
  walk(chunks);
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const body = readFileSync(file, "utf8");
    // actionManifest: the beta's Catalog export key (docs/blocks/HOST-ACTIONS.md).
    // The rest: step 4's Blocks catalog and Preview provenance line, and the runtime call behind them.
    for (const marker of ["blocksSidecar", "disable-actions-until-complete", "records-table", "auth-form", "guide-steps", "blocks-runtime", "reference-not-in-beta", "beta-switch-", "actionManifest", ...STEP4_MARKERS, ...STEP5_MARKERS]) {
      expect(body.includes(marker), `${file} contains ${marker}`).toBe(false);
    }
  }
});

/**
 * Decision 16 (R0 review): a text field whose value is not bound to the data
 * model keeps what the person types for the life of the surface, and sends
 * nothing anywhere. Before the fix the field stayed empty: the upstream
 * binder always supplies a setter, which writes only to a bound path, so the
 * renderers' local-value fallback never ran. Checked in both native design
 * systems, on a packaged sample whose fields are unbound.
 */
for (const [system, sample] of [
  ["astryx", "ex.signup-basic"],
  ["shadcn", "ex.expense-report-form"],
] as const) {
  test(`an unbound ${system} text field keeps what is typed and dispatches nothing`, async ({ page }) => {
    await page.goto("/");
    await page.getByTestId(`example-open-${system}`).click();
    await page.getByTestId("nav-preview").click();
    await page.getByTestId(`registry-${system}`).click();
    await page.getByTestId(`surface-${sample}`).click();
    const field = page.locator('[data-project-canvas] input[type="text"]').first();
    await expect(field).toBeVisible();
    await field.click();
    await field.pressSequentially("Ada Lovelace");
    await expect(field).toHaveValue("Ada Lovelace");
    // Editing in the middle keeps the rest: the value is the field's own.
    await field.press("Home");
    await field.pressSequentially("Dr ");
    await expect(field).toHaveValue("Dr Ada Lovelace");
    // Typing is local: no action is dispatched, so nothing reaches an agent.
    await expect(page.getByTestId("action-log")).toHaveCount(0);
  });
}
