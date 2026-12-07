// C5 before-and-after screens: the same flows on V4.1's experimental build (c4d3ba3, the base) and on C5's, DSF 2.
// Usage: node shots-c5.cjs <outdir> <port>; the record keeps them at one CSS pixel per pixel, JPEG quality 82.
// ONLY=3 (a comma-separated list of step names) retakes only those steps.
const { chromium } = require("playwright");
const OUT = process.argv[2];
const BASE = `http://localhost:${process.argv[3] || 3318}/`;
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const log = (...a) => console.log(...a);

async function open(b, w, h, { a2ui } = {}) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errors = [];
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  p.on("pageerror", (e) => errors.push(String(e)));
  p.errors = errors;
  await p.route("**/api/**", (r) => r.fulfill({ status: 503, body: "{}" }));
  await p.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
  await p.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  if (a2ui) await p.addInitScript((v) => sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v), a2ui);
  await p.goto(BASE);
  await p.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  return p;
}
const lib = (p) => p.getByTestId("composition-library");
const settled = (p) => p.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });
async function openList(p) {
  if ((await lib(p).getAttribute("data-library")) === "open") return;
  if (await p.getByTestId("composition-gallery").isVisible().catch(() => false)) return;
  await p.getByTestId("empty-open-list").or(p.getByTestId("toggle-library")).click();
}
async function insert(p, at, component, label) {
  await openList(p);
  await p.getByTestId("view-structure").click();
  await p.getByTestId(`structure-${at}`).click();
  await p.getByTestId("tt-add").click();
  await p.getByTestId("tt-pos-inside").check();
  await p.getByTestId(`tt-component-${component}`).check();
  if (label !== undefined) await p.getByTestId("tt-label").fill(label);
  await p.getByTestId("tt-add-confirm").click();
}
/** A shadcn/ui project with the D1.3a preference form: every control the insert list offers, and a footer button. */
async function preferenceForm(p, name) {
  await p.getByTestId("nav-projects").click();
  await p.getByTestId("new-project-open").click();
  await p.getByTestId("new-project-name").fill(name);
  await p.getByTestId("new-source-shadcn").click();
  await p.getByTestId("new-project-create").click();
  await p.getByTestId("build-prompt").waitFor();
  await p.getByTestId("nav-compositions").click();
  await p.getByTestId("composition-gallery").or(p.getByTestId("empty-open-list")).or(p.getByTestId("toggle-library")).first().waitFor({ timeout: 30000 });
  await openList(p);
  await p.getByTestId("new-composition-open").click();
  await p.getByTestId("new-composition-name").fill("Notification settings");
  await p.getByTestId("new-composition-purpose").selectOption("preference-settings");
  await p.getByTestId("new-composition-create").click();
  await settled(p);
  await insert(p, "start@1", "shadcn-select", "How often");
  await insert(p, "start@1", "shadcn-switch", "Email me a summary");
  await insert(p, "start@1", "shadcn-checkbox", "Include weekends");
  await insert(p, "start@1", "shadcn-textarea", "Anything else");
  await insert(p, "start@1", "separator");
  await insert(p, "start@", "card-footer", "Send a test email");
  const run = p.getByTestId("draft-run-checks");
  if (await run.count()) await run.first().click();
  await settled(p);
  await p.waitForTimeout(800);
}
const canvas = (p) => p.locator('[data-project-canvas="composer"]').first();
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
async function step(name, fn) {
  if (ONLY && !ONLY.includes(name)) return;
  try { await fn(); } catch (e) { log(`  step ${name} stopped: ${String(e).split("\n")[0]}`); }
}
const shot = async (p, name, full = false) => { await p.mouse.move(0, 0); await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); log("shot", name); };
const shotOf = async (l, name) => { await l.page().mouse.move(0, 0); await l.screenshot({ path: `${OUT}/${name}.png` }); log("shot", name); };

(async () => {
  const b = await chromium.launch();
  let p;
  // 1. The preference form on the canvas, 1440: the workspace, and the canvas alone.
  await step("1", async () => {
    p = await open(b, 1440, 900);
    await preferenceForm(p, "Settings");
    await shot(p, "01-preference-form-1440");
    await shotOf(canvas(p), "02-preference-form-canvas-1440");
    // 2. Pressing the Switch: what the canvas says (after: the shown note; before: the switch is a wireframe).
    const sw = canvas(p).getByRole("switch", { name: "Email me a summary" });
    if (await sw.count()) {
      await sw.click();
      await p.getByTestId("action-note").waitFor();
      await shot(p, "03-pressed-switch-1440");
    } else log("  (no native switch to press)");
    // 3. The insert list, with how each component is drawn.
    await openList(p);
    await p.getByTestId("view-structure").click();
    await p.getByTestId("structure-start@1").click();
    await p.getByTestId("tt-add").click();
    await p.getByTestId("tt-pos-inside").check();
    await p.waitForTimeout(300);
    await shotOf(p.getByTestId("tt-components"), "04-insert-list-1440");
    await p.keyboard.press("Escape");
    // 4. The gallery's thumbnail.
    await p.getByTestId("gallery-open").click();
    await p.waitForSelector('[data-testid="gallery-thumb-notification-settings"][data-state="shown"]', { timeout: 20000 });
    await p.waitForTimeout(800);
    await shot(p, "05-gallery-1440");
    log("errors(1):", p.errors.slice(0, 5));
    await p.close();
  });
  // 5. The same form on a phone: the canvas in view, panels closed.
  await step("2", async () => {
    p = await open(b, 1440, 900);
    await preferenceForm(p, "Phone");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForSelector('[data-testid="composition-library"][data-layout="narrow"]');
    for (const panel of ["data-inspector", "data-library"]) if ((await lib(p).getAttribute(panel)) === "open") await p.keyboard.press("Escape");
    await p.waitForTimeout(600);
    await canvas(p).scrollIntoViewIfNeeded();
    await shot(p, "06-preference-form-390");
    await p.close();
  });
  // 6. The design system's own examples in the reference corpus, at 0.9.1 and 1.0.
  for (const [v, tag] of [["0.9.1", "091"], ["1.0", "10"]]) {
    await step(`3-${tag}`, async () => {
      p = await open(b, 1440, 900, v === "1.0" ? { a2ui: v } : {});
      await p.getByTestId("nav-projects").click();
      await p.getByTestId("nav-library").click();
      await settled(p);
      if ((await p.getByTestId("seg-compositions").getAttribute("aria-current")) !== "page") await p.getByTestId("seg-compositions").click();
      if ((await lib(p).getAttribute("data-library")) !== "open") await p.getByTestId("toggle-library").click();
      await p.getByTestId("open-corpus").click();
      await p.getByTestId("corpus-reference").selectOption("shadcn");
      for (const ex of ["ex.notification-preferences", "ex.expense-report-form"]) {
        await p.getByTestId("corpus-surface").selectOption(ex);
        await p.waitForTimeout(800);
        await shotOf(p.getByTestId("corpus-canvas"), `07-corpus-${ex.slice(3)}-${tag}`);
      }
      await p.close();
    });
  }
  await b.close();
})();
