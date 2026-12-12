/**
 * Build (chat-driven creation) — the Phase 3 slice, end to end against the
 * real static export + real agent + real project files, zero model calls
 * (scripted is the deterministic twin). DOM-first per the #35 lesson: every
 * requirement here is asserted on the rendered app, with the file on disk
 * as the second witness.
 */
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { connect, demoProject, type DemoProject } from "./support/agent-project";

async function ready(page: Page): Promise<DemoProject> {
  const project = demoProject();
  await connect(page, project.root);
  await expect(page.getByTestId("nav-build")).toBeEnabled();
  await page.getByTestId("nav-build").click();
  // Wait for the Build surface itself: readiness is derived from the live
  // browser emit, so the view can briefly render its not-ready panel. If it
  // never opens, report WHY rather than timing out on a missing locator.
  const prompt = page.getByTestId("build-prompt");
  const notReady = page.getByTestId("build-not-ready");
  const needsAgent = page.getByTestId("build-needs-agent");
  await expect
    .poll(async () => {
      if (await prompt.count()) return "ready";
      if (await notReady.count()) return `not ready: ${await notReady.innerText()}`;
      if (await needsAgent.count()) return "needs agent (demo mode)";
      return "no build panel rendered";
    }, { timeout: 20_000 })
    .toBe("ready");
  return project;
}

/**
 * The text of turn `turn`'s rendered surface. The canvas container appears as soon as the turn is emitted, and
 * A2uiCanvas fills it in an effect after that render, so the container alone can still be empty. A rendered
 * component (`data-a2ui-id`) appears only once the surface is committed, all at once: wait for it, then read.
 */
async function surfaceText(page: Page, turn: number): Promise<string> {
  const canvas = page.getByTestId(`build-canvas-${turn}`);
  await expect(canvas.locator("[data-a2ui-id]").first()).toBeVisible({ timeout: 30_000 });
  return canvas.innerText();
}

async function runScripted(page: Page, prompt: string) {
  await page.getByTestId("build-prompt").fill(prompt);
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-status")).toContainText(/latest outcome/, { timeout: 30_000 });
}

/**
 * A scripted edit of the latest turn, producing turn `turn`. A Demo replay of
 * a sample the project already has is never saved (a duplicate few-shot
 * pairing: M0 trust fix a); the scripted edit is a new surface to accept.
 */
async function scriptedEdit(page: Page, turn = 2) {
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId(`build-canvas-${turn}`)).toContainText("(refined", { timeout: 30_000 });
}

test("Build is disabled with the exact setup reason when readiness fails", async ({ page }) => {
  const project = demoProject();
  // Break readiness for real: strip the intents the owner authored.
  const doc = project.contract();
  doc.intents = [];
  doc.examples = [];
  doc.rules = [];
  project.writeContract(doc);
  await connect(page, project.root);

  const nav = page.getByTestId("nav-build");
  await expect(nav).toBeDisabled();
  await expect(nav).toHaveAttribute("aria-label", /no intents authored/);
  await page.getByTestId("nav-repository").click();
  await expect(page.getByTestId("start-building")).toHaveCount(0);
  // Agent-only views name themselves with one h1 too (M0 trust fix c).
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(page.locator("main h1")).toHaveText(/repository/i);
  await page.getByTestId("progress-mapper-mapping").click();
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(page.locator("main h1")).toHaveText("Mapping");
});

test("Build unlocks when readiness passes, becomes the default view, and the home gains Start building", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  // Ready project: Build-first framing auto-opens the Build view.
  await expect(page.getByTestId("nav-build")).toBeEnabled();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await expect(page.getByTestId("build-privacy")).toContainText("nothing leaves this machine");
  await page.getByTestId("nav-repository").click();
  await expect(page.getByTestId("start-building")).toBeVisible();
  await page.getByTestId("start-building").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
});

test("a scripted run streams the pipeline: attempts, gates, a visible repair, emit, outcome, and a rendered surface", async ({ page }) => {
  const project = await ready(page);
  await runScripted(page, "a deployment status screen");

  const pipeline = page.getByTestId("build-pipeline-1");
  await expect(pipeline).toContainText("attempt 1");
  await expect(pipeline).toContainText("S2 FAIL"); // the scripted violation
  await expect(pipeline).toContainText("repair sent"); // the visible repair turn
  await expect(pipeline).toContainText("attempt 2");
  await expect(pipeline).toContainText("S3 PASS");
  await expect(page.getByTestId("build-outcome-1")).toContainText("passed");
  // The surface renders through the trusted registry (wireframe for the demo).
  await expect(page.getByTestId("build-canvas-1")).toContainText("Deployment status");
  expect(project.contract().examples).toHaveLength(1); // nothing saved yet
});

test("Refine sends the prior surface and the refined result visibly differs; unresolved turns persist in the thread", async ({ page }) => {
  await ready(page);
  await runScripted(page, "a deployment status screen");
  await expect(page.getByTestId("build-canvas-1")).toContainText("Deployment status");

  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-status")).toContainText(/latest outcome/, { timeout: 30_000 });

  // The refined surface differs in the deterministic, requested way…
  await expect(page.getByTestId("build-canvas-2")).toContainText("Deployment status (refined)");
  // …and the prior turn remains visible for comparison and audit.
  await expect(page.getByTestId("build-canvas-1")).toBeVisible();
  await expect(page.getByTestId("build-canvas-1")).not.toContainText("(refined)");
  await expect(page.getByTestId("build-turn-2")).toContainText("refine ·");
});

test("Accept persists the worked example, survives reload, and the next run receives it (scripted plays the accepted corpus)", async ({ page }) => {
  const project = await ready(page);
  await runScripted(page, "a deployment status screen");
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await expect(page.getByTestId("build-canvas-2")).toContainText("(refined)", { timeout: 30_000 });

  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);

  // Persisted on disk with the ledger intact.
  const doc = project.contract();
  const saved = doc.examples.find((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(saved.intent).toBe("status-report");
  // Truthful provenance. Scripted mode is a demo replay: the surface is the
  // project's own status-report example (plus a scripted edit), not an answer
  // to the words typed, so it is recorded under that example's prompt and
  // says where it came from (M0 trust fix a). The typed words never become
  // its few-shot pairing. Since A1 (SP-3) it says so in an `x-source` record,
  // written through the agent, not in a sentence in its description.
  const source = doc.examples.filter((e: any) => e.intent === "status-report" && e.id !== saved.id).at(-1);
  expect(saved.prompt).toBe(source.prompt);
  expect(saved.name).toMatch(/\(demo replay\)$/);
  expect(saved.description).toBeUndefined();
  expect(saved["x-source"]).toEqual({
    kind: "example-replay",
    example: { id: source.id, name: source.name?.trim() ? source.name : source.id },
    system: { name: doc.name, ...(doc.version ? { version: doc.version } : {}) },
  });
  expect(JSON.stringify(saved)).not.toContain("a deployment status screen");
  expect(JSON.stringify(saved.surface)).toContain("(refined)");
  expect(doc.metadata["x-bootstrap"]).toBeDefined();

  // Survives a full reload + reconnect.
  await page.reload();
  await connect(page, project.root);
  await page.getByTestId("nav-surfaces").click();
  await expect(page.locator("body")).toContainText(saved.id);

  // Few-shot round-trip, user-visible: a fresh scripted run now converges on
  // the LATEST accepted example — the accepted result feeds the next run.
  await page.getByTestId("nav-build").click();
  await runScripted(page, "the status screen again");
  await expect(page.getByTestId("build-canvas-1")).toContainText("(refined)");
});

/**
 * A1, the mixed-version warning (the A1 review, section 3.4; the owner's correction batch). Composer sends the kept
 * replay's `x-source` record to the agent. A local agent older than A1 writes the entry without it and answers
 * without it. The screen IS saved: Composer says so, and says plainly that the source information was not kept.
 */
const NOT_RETAINED = "Screen saved, but the connected agent did not retain its source information. Update the local agent to preserve provenance on future saves.";

async function keepRefinedReplay(page: Page) {
  await runScripted(page, "a deployment status screen");
  await scriptedEdit(page);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toContainText(/ex\.chat-\d+/);
}

test("A1: an agent that keeps the source record gets the ordinary saved confirmation, and the record it returned is the one on disk", async ({ page }) => {
  const project = await ready(page);
  const answers: Array<Record<string, any>> = [];
  page.on("response", async (response) => {
    if (response.url().endsWith("/project/save-example") && response.request().method() === "POST") answers.push(await response.json());
  });
  await keepRefinedReplay(page);

  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(/Saved “.+\(demo replay\)” \(ex\.chat-\d+\) to your repository/);
  await expect(notice).not.toContainText("did not retain");
  const saved = project.contract().examples.find((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(saved["x-source"]?.kind).toBe("example-replay");
  expect(answers).toHaveLength(1);
  expect(answers[0].example["x-source"]).toEqual(saved["x-source"]);
});

test("A1: an agent that drops the source record still saves the screen, and Composer says the source information was not retained", async ({ page }) => {
  const project = await ready(page);
  const before = project.contract().examples.length;
  // The older agent's behaviour (the A1 review's p6 evidence, an agent of e3160cf): it builds the entry it writes
  // from the fields it knows, so the record never reaches the file and is absent from its answer. Reproduced here
  // against the real agent by removing the record on the way to it; everything after that is the agent's own.
  const sentRecords: unknown[] = [];
  const answers: Array<Record<string, any>> = [];
  await page.route("**/project/save-example", async (route) => {
    const body = route.request().postDataJSON() as Record<string, any>;
    sentRecords.push(body.example?.["x-source"]);
    if (body.example) delete body.example["x-source"];
    await route.continue({ postData: JSON.stringify(body) });
  });
  page.on("response", async (response) => {
    if (response.url().endsWith("/project/save-example") && response.request().method() === "POST") answers.push(await response.json());
  });
  await keepRefinedReplay(page);

  // Composer did send a record.
  expect(sentRecords).toHaveLength(1);
  expect((sentRecords[0] as Record<string, unknown>)?.kind).toBe("example-replay");
  // The agent saved the screen, without the record, and answered without it.
  expect(answers).toHaveLength(1);
  expect(answers[0].ok).toBe(true);
  expect(answers[0].example["x-source"]).toBeUndefined();
  const doc = project.contract();
  expect(doc.examples).toHaveLength(before + 1); // one screen: no retry, no second entry
  const saved = doc.examples.find((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(saved["x-source"]).toBeUndefined(); // nothing reconstructed or fabricated
  expect(saved.description).toBeUndefined();
  expect(saved.name).toMatch(/\(demo replay\)$/);

  // A save, said as a save, then the loss, said as it is.
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(/Saved “.+\(demo replay\)” \(ex\.chat-\d+\) to your repository/);
  await expect(notice).toContainText(NOT_RETAINED);
  await expect(notice).not.toContainText(/not saved|failed|refused/i);
  await expect(page.getByTestId("build-accepted-2")).toContainText(saved.id);

  // The next replay is of an ordinary screen of this project, named as itself (the existing fallback).
  await page.reload();
  await connect(page, project.root);
  await page.getByTestId("nav-build").click();
  await runScripted(page, "the status screen again");
  await expect(page.getByTestId("build-turn-1")).toContainText(saved.name);
});

test("A1: when the dropping agent's answer is lost, reading the project back still finds a saved screen, not a changed project", async ({ page }) => {
  const project = await ready(page);
  const before = project.contract().examples.length;
  // The same older-agent behaviour, and the answer lost after the write: Composer settles by reading the project back.
  await page.route("**/project/save-example", async (route) => {
    const body = route.request().postDataJSON() as Record<string, any>;
    if (body.example) delete body.example["x-source"];
    await route.fetch({ postData: JSON.stringify(body) });
    await route.abort("failed");
  });
  await keepRefinedReplay(page);

  const doc = project.contract();
  expect(doc.examples).toHaveLength(before + 1);
  const saved = doc.examples.find((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(saved["x-source"]).toBeUndefined();
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(/Saved “.+\(demo replay\)” \(ex\.chat-\d+\) to your repository/);
  await expect(notice).toContainText(NOT_RETAINED);
  await expect(notice).not.toContainText(/changed meanwhile|not saved/i);
});

/**
 * C-A1-2 (the targeted review of 0256a79, section 4): the warning must reach a sighted designer where they are. In the
 * default build that is the turn's own "Saved as …" line, which is in view and takes focus when Keep is pressed; the
 * notice at the top of the page may be more than a window above it. Visibility is asserted in the viewport, not by
 * the text being somewhere in the page.
 */
async function dropSourceRecord(page: Page, options: { loseAnswer?: boolean } = {}) {
  await page.route("**/project/save-example", async (route) => {
    const body = route.request().postDataJSON() as Record<string, any>;
    if (body.example) delete body.example["x-source"];
    if (options.loseAnswer) {
      await route.fetch({ postData: JSON.stringify(body) });
      await route.abort("failed");
      return;
    }
    await route.continue({ postData: JSON.stringify(body) });
  });
}

/** No visible control on the page lies under `box`, except those inside `own`. */
async function coversNoControl(page: Page, testId: string) {
  const covered = await page.evaluate((id) => {
    const own = document.querySelector(`[data-testid="${id}"]`);
    if (!own) return ["(the warning is missing)"];
    const a = own.getBoundingClientRect();
    const out: string[] = [];
    for (const el of document.querySelectorAll("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")) {
      if (own.contains(el) || el.contains(own)) continue;
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      if (b.left < a.right && a.left < b.right && b.top < a.bottom && a.top < b.bottom) out.push((el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40));
    }
    return out;
  }, testId);
  expect(covered).toEqual([]);
}

for (const size of [{ width: 1440, height: 900, name: "desktop" }, { width: 390, height: 844, name: "phone" }]) {
  test(`C-A1-2: default build, ${size.name}: the warning is on the turn's own Saved line, in view, with focus on that line`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await ready(page);
    await dropSourceRecord(page);
    await keepRefinedReplay(page);

    const line = page.getByTestId("build-accepted-2");
    await expect(line).toBeFocused();
    await expect(line).toContainText(/Saved as “.+\(demo replay\)”/);
    const warning = page.getByTestId("build-source-not-retained-2");
    await expect(warning).toHaveText(NOT_RETAINED);
    await expect(warning).toBeInViewport({ ratio: 1 });
    // The save and the loss are said apart: the save first, in its own words, then the warning.
    await expect(line).not.toContainText(/not saved|failed|refused/i);
    await coversNoControl(page, "build-source-not-retained-2");
    // The polite notice still carries it, as before, for a screen reader.
    await expect(page.getByTestId("notice")).toContainText(NOT_RETAINED);
  });
}

test("C-A1-2: default build: a compatible agent keeps the record, and no warning is shown on the line or in the notice", async ({ page }) => {
  await ready(page);
  await keepRefinedReplay(page);
  await expect(page.getByTestId("build-accepted-2")).toBeFocused();
  await expect(page.getByTestId("build-source-not-retained-2")).toHaveCount(0);
  await expect(page.getByTestId("build-accepted-2")).not.toContainText("did not retain");
  await expect(page.getByTestId("notice")).not.toContainText("did not retain");
});

test("C-A1-2: default build: each save that genuinely loses the record says so on its own line", async ({ page }) => {
  const project = await ready(page);
  await dropSourceRecord(page);
  await keepRefinedReplay(page);
  await expect(page.getByTestId("build-source-not-retained-2")).toHaveText(NOT_RETAINED);

  await runScripted(page, "another deployment status screen");
  await scriptedEdit(page, 4);
  await page.getByTestId("build-accept-4").click();
  await expect(page.getByTestId("build-accepted-4")).toContainText(/ex\.chat-\d+/);
  await expect(page.getByTestId("build-accepted-4")).toBeFocused();
  const second = page.getByTestId("build-source-not-retained-4");
  await expect(second).toHaveText(NOT_RETAINED);
  await expect(second).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("build-source-not-retained-2")).toHaveText(NOT_RETAINED);
  const kept = project.contract().examples.filter((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(kept).toHaveLength(2);
  expect(kept.every((e: any) => e["x-source"] === undefined)).toBe(true);
});

test("C-A1-2: default build: Check what was saved confirms the save and says the source information was not retained", async ({ page }) => {
  const project = await ready(page);
  await dropSourceRecord(page, { loseAnswer: true });
  // The answer is lost and the project cannot be read back yet: saves pause until Composer checks.
  await page.route("**/project/connect", (route) => route.abort("failed"));
  await runScripted(page, "a deployment status screen");
  await scriptedEdit(page);
  await page.getByTestId("build-accept-2").click();
  const unconfirmed = page.getByTestId("decision-unconfirmed");
  await expect(unconfirmed).toBeVisible();

  await page.unroute("**/project/connect");
  await unconfirmed.getByRole("button", { name: "Check what was saved" }).click();
  await expect(unconfirmed).toHaveCount(0);
  const notice = page.getByTestId("notice");
  await expect(notice).toContainText(/Checked: accepting 'ex\.chat-\d+' was saved\./);
  await expect(notice).toContainText(NOT_RETAINED);
  await expect(notice).not.toContainText(/not saved|changed while saving/i);
  await expect(page.getByTestId("build-source-not-retained-2")).toHaveText(NOT_RETAINED);
  const kept = project.contract().examples.filter((e: any) => /^ex\.chat-\d+$/.test(e.id));
  expect(kept).toHaveLength(1);
  expect(kept[0]["x-source"]).toBeUndefined();
});

test("an ask beyond the approved vocabulary is a named gap, never silently invented", async ({ page }) => {
  const project = await ready(page);
  // Make the scripted violation stand: cut the repair budget by deleting the
  // worked example AFTER connect? No — drive the real thing: a surface with
  // an unapproved component comes from the scripted first attempt; the gap
  // panel appears when the FINAL attempt still fails S2. Force that by
  // asking under an intent whose example we sabotage on disk first.
  const doc = project.contract();
  const example = doc.examples[0];
  example.surface.root.children[0].component = "not-a-component"; // corpus now violates
  project.writeContract(doc);
  await page.getByTestId("nav-repository").click();
  await page.getByTestId("nav-build").click();

  await page.getByTestId("build-prompt").fill("a screen needing something unapproved");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-status")).toContainText(/latest outcome/, { timeout: 30_000 });
  await expect(page.getByTestId("build-outcome-1")).toContainText("failed");
  const gap = page.getByTestId("build-gap-1");
  await expect(gap).toContainText("not-a-component");
  await expect(gap).toContainText(/never invents components/i);
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0); // nothing acceptable
});

test("invalid output cannot be accepted through direct route invocation (server-side fail-closed)", async ({ page }) => {
  const project = await ready(page);
  const bad = structuredClone(project.contract().examples[0].surface);
  bad.root.children[0].component = "not-a-component";
  const status = await page.evaluate(
    async ([root, surface]) => {
      const res = await fetch("http://localhost:8787/project/save-example", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: root, example: { id: "ex.smuggled", intent: "status-report", prompt: "p", surface } }),
      });
      return res.status;
    },
    [project.root, bad] as const,
  );
  expect(status).toBe(422);
  expect(project.contract().examples.some((e: any) => e.id === "ex.smuggled")).toBe(false);
});

test("double submission and double acceptance are locked", async ({ page }) => {
  const project = await ready(page);
  await page.getByTestId("build-prompt").fill("a deployment status screen");
  const run = page.getByTestId("build-run");
  await run.click();
  await expect(run).toBeDisabled(); // streaming locks submission
  await expect(page.getByTestId("build-refine")).toBeDisabled();
  await expect(page.getByTestId("build-status")).toContainText(/latest outcome/, { timeout: 30_000 });
  await expect(page.getByTestId("build-turn-2")).toHaveCount(0); // one turn, not two
  // The unedited replay is already in the project: nothing to accept.
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  await scriptedEdit(page);

  // Accept locks itself while the save round-trips.
  await page.route("**/project/save-example", async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  const accept = page.getByTestId("build-accept-2");
  await accept.dispatchEvent("click");
  await expect(accept).toBeDisabled();
  await accept.dispatchEvent("click").catch(() => undefined);
  await expect(page.getByTestId("build-accepted-2")).toBeVisible();
  const doc = project.contract();
  expect(doc.examples.filter((e: any) => /^ex\.chat-\d+$/.test(e.id))).toHaveLength(1); // exactly once
});


test("an S3 governance failure shows the exact rule and the owner's rationale (#41)", async ({ page }) => {
  const project = demoProject();
  // A governed violation the contract's OWN rule catches: the demo's rule
  // set is authored, so we drive the corpus into violating it.
  const doc = project.contract();
  // A GOVERNANCE-only violation (rule.status-report.info-card-required,
  // severity must, with the owner's authored rationale): a status-report
  // surface whose root is not the required InfoCard. Emit stays clean, so
  // Build remains open — S3 is what rejects it.
  const rule = doc.rules.find((r: any) => r.id === "rule.status-report.info-card-required");
  expect(rule?.rationale, "the demo contract must ship an authored rationale").toBeTruthy();
  doc.examples[0].surface = {
    dspackSurface: "0.1",
    system: doc.name,
    intent: "status-report",
    root: { component: "note-field", id: "notes", props: { label: "Operator notes", resizable: true } },
  };
  project.writeContract(doc);
  await connect(page, project.root);
  await expect(page.getByTestId("nav-build")).toBeEnabled();
  await page.getByTestId("nav-build").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();
  await page.getByTestId("build-prompt").fill("a status screen");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-outcome-1")).toContainText("failed", { timeout: 30_000 });

  const failure = page.getByTestId("build-failure-1");
  await expect(failure).toBeVisible();
  await expect(failure).toContainText("stopped at");
  // The exact rule id, its message, and the OWNER'S rationale, verbatim.
  await expect(failure).toContainText("rule.status-report.info-card-required");
  await expect(page.getByTestId("build-rationale-1")).toContainText(rule.rationale);
  // The full report stays available for inspection.
  await expect(failure.getByText("full audit report")).toBeVisible();
  // Neither action is offered for a turn without a valid surface.
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
  await expect(page.getByTestId("build-refine")).toBeDisabled();
});

test("an emit refusal shows the emitter's verbatim evidence, not a bare failed-gate (#41)", async ({ page }) => {
  const project = await ready(page);
  // The demo's authored casualty: a surface using it is lint-clean but the
  // emitter refuses it with its written reason.
  const doc = project.contract();
  const casualty = JSON.parse(readFileSync(`${project.root}/surfaces/uses-casualty.dsurface.json`, "utf8"));
  doc.examples[0].surface = casualty;
  project.writeContract(doc);
  await page.getByTestId("build-prompt").fill("a screen using the casualty");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-outcome-1")).toContainText("failed-gate", { timeout: 30_000 });

  const failure = page.getByTestId("build-failure-1");
  await expect(failure).toContainText(/declared casualty/i);
  await expect(failure).toContainText(/steps is an array prop/); // the authored reason, verbatim
  await expect(page.getByTestId("build-accept-1")).toHaveCount(0);
});

test("an adapter failure explains itself actionably (#41)", async ({ page }) => {
  const project = demoProject();
  await connect(page, project.root);
  await page.getByTestId("nav-build").click();
  // Select a model ref the agent will try to reach and fail on.
  await page.getByTestId("build-model").selectOption({ index: 0 }).catch(() => undefined);
  await page.evaluate(() => {
    const select = document.querySelector('[data-testid="build-model"]') as HTMLSelectElement;
    const option = document.createElement("option");
    option.value = "ollama:definitely-not-a-model";
    option.textContent = "ollama:definitely-not-a-model";
    select.appendChild(option);
    select.value = "ollama:definitely-not-a-model";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.getByTestId("build-prompt").fill("anything");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-failure-1")).toBeVisible({ timeout: 60_000 });
  const failure = page.getByTestId("build-failure-1");
  await expect(failure).toContainText(/model provider|stream ended/i);
  const text = await failure.innerText();
  expect(text).not.toMatch(/^outcome: failed-adapter$/m);
});

test("a refused Accept renders the agent's findings, not an HTTP status (#41)", async ({ page }) => {
  const project = await ready(page);
  await runScripted(page, "a deployment status screen");
  await scriptedEdit(page);
  // Sabotage the corpus AFTER generating: the accept gate re-lints and refuses.
  const doc = project.contract();
  doc.components["not-approved-anymore"] = undefined;
  delete doc.components["tag-pill"]; // the generated surface now references unknown vocabulary
  project.writeContract(doc);

  await page.getByTestId("build-accept-2").click();
  const findings = page.getByTestId("build-accept-findings-2");
  await expect(findings).toBeVisible();
  await expect(findings).toContainText(/S2|S1|document/);
  await expect(page.getByTestId("notice")).not.toContainText("agent replied");
  await expect(page.getByTestId("notice")).toContainText(/refused/i);
});

test("two accepts across a reload mint distinct ids and preserve both examples (#42)", async ({ page }) => {
  const project = await ready(page);
  const before = project.contract().examples.map((e: any) => e.id);
  await runScripted(page, "a deployment status screen");
  await scriptedEdit(page);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toBeVisible();
  const first = project.contract().examples.at(-1).id;

  // A reload resets every page-local counter — identity must not depend on it.
  // (The replay now plays the surface just saved, so it is edited again.)
  await page.reload();
  await connect(page, project.root);
  await page.getByTestId("nav-build").click();
  await runScripted(page, "another status screen");
  await scriptedEdit(page);
  await page.getByTestId("build-accept-2").click();
  await expect(page.getByTestId("build-accepted-2")).toBeVisible();

  const ids = project.contract().examples.map((e: any) => e.id);
  const second = ids.at(-1);
  expect(second).not.toBe(first);
  expect(ids).toEqual(expect.arrayContaining([...before, first, second]));
  expect(new Set(ids).size).toBe(ids.length); // no duplicates
});

test("an explicit id collision is refused, never an overwrite (#42)", async ({ page }) => {
  const project = await ready(page);
  const existing = project.contract().examples[0];
  const before = JSON.stringify(existing);
  await runScripted(page, "a deployment status screen");
  await scriptedEdit(page);
  await page.getByTestId("build-example-id-2").fill(existing.id);
  await page.getByTestId("build-accept-2").click();

  await expect(page.getByTestId("build-accept-findings-2")).toContainText(existing.id);
  await expect(page.getByTestId("build-accepted-2")).toHaveCount(0);
  expect(JSON.stringify(project.contract().examples[0])).toBe(before); // byte-identical
});

test("an intent with no example cannot borrow another intent's (#43)", async ({ page }) => {
  const project = await ready(page);
  const doc = project.contract();
  doc.intents = [...doc.intents, { id: "onboarding", description: "Welcome a new operator." }];
  project.writeContract(doc);
  // Reconnect so the view sees the new intent, then force it via the advanced
  // governance-context override (goal-first infers by default; catalog authors
  // can pin a context). 'onboarding' has no surface of its own.
  await connect(page, project.root);
  await page.getByTestId("nav-build").click();
  await page.getByTestId("build-intent").selectOption("onboarding");

  await page.getByTestId("build-prompt").fill("an onboarding screen");
  await page.getByTestId("build-run").click();
  await expect(page.getByTestId("build-status")).toContainText(/latest outcome|turn/, { timeout: 30_000 });
  // Honest refusal, and nothing from the other intent was rendered.
  await expect(page.getByTestId("build-canvas-1")).toHaveCount(0);
  await expect(page.locator("body")).toContainText(/own surface/i);
});

test("two consecutive refinements each use the immediately prior surface, non-vacuously (#43)", async ({ page }) => {
  const project = await ready(page);
  await runScripted(page, "a deployment status screen");
  const first = await surfaceText(page, 1);

  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  const second = await surfaceText(page, 2);

  await page.getByTestId("build-prompt").fill("and say it once more");
  await page.getByTestId("build-refine").click();
  const third = await surfaceText(page, 3);

  // Each turn rendered a surface with content: an empty read can never pass for a difference.
  for (const text of [first, second, third]) expect(text.trim()).not.toBe("");
  // Turn 3 built on turn 2 — and is NOT a byte-identical no-op reported as success.
  expect(second).not.toBe(first);
  expect(third, "the second refinement must not be a silent no-op").not.toBe(second);
  await expect(page.getByTestId("build-outcome-3")).toContainText("passed");
  // All three remain in the thread for comparison and audit.
  await expect(page.getByTestId("build-canvas-1")).toBeVisible();
});

test("with the agent up, a chosen Hosted survives and stays selectable alongside a local model (adoption follow-up #1)", async ({ page }) => {
  // Regression: once the agent became reachable, buildModels was set to the
  // AGENT's list ALONE, so "hosted-ai" — advertised only by the deployed ORIGIN
  // via /api/models — dropped out. Settings read "Unavailable", Build's provider
  // switch lost it, and the auto-select effect then clobbered a deliberately
  // chosen Hosted down to scripted. The fix UNIONS the origin's answer with the
  // agent's (regardless of agent state) and refuses to correct against the
  // pre-fetch placeholder. The static export ships no /api/models route, so
  // stand in for a deployed origin that offers hosted; seed a configured local
  // provider so a local model is present without a live Ollama (the "configured
  // local providers" path), with Hosted as the deliberately-active choice.
  await page.route("**/api/models", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ models: ["scripted", "hosted-ai"] }),
    }),
  );
  await page.addInitScript(() => {
    localStorage.setItem(
      "composer.providers.v1",
      JSON.stringify({
        ollama: { baseUrl: "http://localhost:11434", model: "llama3.1" },
        openai: null,
        active: "hosted-ai",
      }),
    );
  });

  // A hosted/reference project (mode = demo) with the local agent genuinely
  // running beside it — the exact "hosted demo, agent detected" situation.
  await page.goto("/");
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("Provider coexistence");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await expect(page.getByTestId("build-prompt")).toBeVisible();

  // Settings: the agent is connected AND Hosted still reads Available, remains
  // the active choice (never clobbered), and its control is live.
  await page.getByTestId("nav-settings").click();
  await expect(page.getByTestId("agent-status")).toContainText("Agent connected");
  await expect(page.getByTestId("hosted-availability")).toHaveText("Available");
  const useHosted = page.getByTestId("provider-use-hosted");
  await expect(useHosted).toBeEnabled();
  await expect(useHosted).toHaveText("In use"); // the deliberate Hosted choice survived the agent coming up
  await expect(page.getByTestId("active-provider")).toContainText("Hosted");

  // Build: both Hosted and the configured local model are offered in the one
  // provider switch, and each actually selects.
  await page.getByTestId("nav-build").click();
  const values = await page
    .locator('[data-testid="build-model"]')
    .evaluate((sel) => Array.from((sel as HTMLSelectElement).options).map((o) => o.value));
  expect(values).toContain("hosted-ai");
  expect(values).toContain("ollama:llama3.1");
  expect(values).toContain("scripted");

  await page.getByTestId("build-model").selectOption("ollama:llama3.1");
  await expect(page.getByTestId("build-model")).toHaveValue("ollama:llama3.1");
  await page.getByTestId("build-model").selectOption("hosted-ai");
  await expect(page.getByTestId("build-model")).toHaveValue("hosted-ai");
});
