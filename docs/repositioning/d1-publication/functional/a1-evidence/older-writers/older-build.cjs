// A1: a project file written by the A1 build, opened and edited in the pre-A1 build (e3160cf), then read back by A1.
// Scratch exercise against two locally served default builds; no model is called.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const [NEW, OLD, OUT] = [process.argv[2], process.argv[3], process.argv[4]];
const HOTEL = "Create a hotel reservation experience where a user can search for hotels by destination, check-in date, check-out date and number of guests, compare available hotels, select a hotel and room, review the reservation details, and confirm the booking.";
const log = {};
async function exportFile(page, name) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("project-export").click()]);
  const file = path.join(OUT, name);
  await download.saveAs(file);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
const brief = (examples) => examples.filter((e) => /^ex\.chat-/.test(e.id)).map((e) => ({ id: e.id, name: e.name, description: e.description, "x-source": e["x-source"] }));
(async () => {
  const browser = await chromium.launch();
  // 1. The A1 build: keep a demo replay, export.
  let page = await (await browser.newContext({ acceptDownloads: true })).newPage();
  await page.goto(NEW);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-name").fill("A1 older writer");
  await page.getByTestId("new-source-astryx").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await page.getByTestId("build-gate-summary-1").filter({ hasText: "Follows your design-system rules" }).waitFor({ timeout: 30000 });
  await page.getByTestId("build-prompt").fill("make the title clearer");
  await page.getByTestId("build-refine").click();
  await page.getByTestId("build-gate-summary-2").filter({ hasText: "Follows your design-system rules" }).waitFor({ timeout: 30000 });
  await page.getByTestId("build-accept-2").click();
  await page.getByTestId("build-accepted-2").waitFor();
  const written = await exportFile(page, "1-written-by-a1.composerproject.json");
  log.writtenByA1 = brief(written.contract.examples);

  // A second kept screen, as Make it my screen writes it (the experimental build's writer; the default build has no
  // Make it my screen), so the file holds both kinds. Added with the same record shape exampleCopyEntry writes.
  const sample = written.contract.examples.find((e) => e.id === "ex.plan-comparison");
  written.contract.examples.push({ id: "ex.chat-2", intent: sample.intent, name: "Plan comparison 2", prompt: sample.prompt, surface: sample.surface, "x-source": { kind: "example-copy", example: { id: sample.id, name: sample.name }, system: { name: "Astryx", version: "0.1.4" } } });
  fs.writeFileSync(path.join(OUT, "2-with-a-copy.composerproject.json"), JSON.stringify(written, null, 2));

  // 2. The pre-A1 build: import it, edit the kept replay in Surfaces, save, export.
  page = await (await browser.newContext({ acceptDownloads: true })).newPage();
  await page.goto(OLD);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles(path.join(OUT, "2-with-a-copy.composerproject.json"));
  await page.getByTestId("build-prompt").waitFor();
  log.olderImported = true;
  // The older build's replay naming, with the newer file's copy in the corpus.
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await page.getByTestId("build-gate-summary-1").filter({ hasText: "Follows your design-system rules" }).waitFor({ timeout: 30000 });
  log.olderReplayNote = (await page.getByTestId("build-replay-1").innerText()).replace(/\s+/g, " ").slice(0, 300);
  await page.getByTestId("nav-surfaces").click();
  await page.getByTestId("edit-ex.chat-1").click();
  const texts = page.locator('[data-testid^="node-text-"]');
  for (let i = 0, n = await texts.count(); i < n; i++) {
    if ((await texts.nth(i).inputValue()).startsWith("Choose a plan")) { await texts.nth(i).fill("Choose your own plan"); break; }
  }
  await page.getByTestId("save-scenario").click();
  await page.getByTestId("scenario-ex.chat-1").waitFor();
  const afterOlder = await exportFile(page, "3-edited-in-older-build.composerproject.json");
  log.afterOlderEdit = brief(afterOlder.contract.examples);

  // 3. Back in the A1 build: import what the older build wrote; how is the edited entry read?
  page = await (await browser.newContext({ acceptDownloads: true })).newPage();
  await page.goto(NEW);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project-input").setInputFiles(path.join(OUT, "3-edited-in-older-build.composerproject.json"));
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("build-model").selectOption("scripted");
  await page.getByTestId("build-prompt").fill(HOTEL);
  await page.getByTestId("build-run").click();
  await page.getByTestId("build-gate-summary-1").filter({ hasText: "Follows your design-system rules" }).waitFor({ timeout: 30000 });
  log.a1ReplayNoteAfter = (await page.getByTestId("build-replay-1").innerText()).replace(/\s+/g, " ").slice(0, 300);
  const back = await exportFile(page, "4-read-back-by-a1.composerproject.json");
  log.readBackByA1 = brief(back.contract.examples);
  await browser.close();
  fs.writeFileSync(path.join(OUT, "older-build.json"), JSON.stringify(log, null, 2));
  console.log(JSON.stringify(log, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
