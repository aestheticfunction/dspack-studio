/**
 * A6a's before-and-after screenshots (A6a.md section 8). Run with the session's pre-installed Playwright against a
 * served artifact:
 *
 *   PORT=3330 COMPOSER_OUT_DIR=out node e2e/serve-composer.mjs &
 *   node shoot.cjs default http://localhost:3330 <out-dir> <label>
 *   PORT=3331 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs &
 *   node shoot.cjs experimental http://localhost:3331 <out-dir> <label>
 *
 * Each run imports one composerProjectExport 0.1 file whose compositions section lists one composition, through the
 * Projects page's own Import button and the browser's file chooser, at 1440 x 900 and at 390 x 844, at
 * deviceScaleFactor 2, and saves what the page shows straight after.
 */
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const [build, base, outDir, label] = process.argv.slice(2);
const repo = join(__dirname, "../../../../../..");
const ref = (f) => JSON.parse(readFileSync(join(repo, "apps/composer/shadcn-v3-project", f), "utf8"));

function file(name) {
  const contract = ref("shadcn-ui.dspack.json");
  const kept = contract.examples.find((e) => e.id === "ex.order-detail-summary");
  contract.examples = [...contract.examples, { ...kept, id: "ex.a6a-kept", name: "Order detail, as kept" }];
  return {
    composerProjectExport: "0.1",
    exportedAt: "2026-12-15T00:00:00.000Z",
    name,
    description: "Saved on another device.",
    previewRegistry: "shadcn",
    contract,
    profile: ref("shadcn-v3.profile.json"),
    flows: [{ id: "flow.a6a", name: "Order follow-up", steps: [{ id: "step.review", title: "Review the order", surfaceId: "ex.a6a-kept" }] }],
    compositions: { reference: "shadcn", baseSha256: "0".repeat(64), items: [{ definition: { id: "order-summary", name: "Order summary", version: 2 }, contentHash: "sha256:a6a", finalized: [1] }] },
  };
}

(async () => {
  const browser = await chromium.launch();
  for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "phone"]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    const page = await context.newPage();
    if (build === "experimental") {
      await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
      await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
      await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
    }
    await page.goto(base);
    await page.getByTestId("import-project").waitFor();
    await page.screenshot({ path: join(outDir, `${label}-${build}-${tag}-projects.png`) });
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
    await chooser.setFiles({ name: "checkout-copy.composerproject.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file("Checkout copy"))) });
    await page.getByTestId("project-context").filter({ hasText: "Checkout copy" }).waitFor();
    await page.waitForTimeout(800); // the toast's entrance and the canvas's first drawing settle
    await page.screenshot({ path: join(outDir, `${label}-${build}-${tag}-after-import.png`) });
    await context.close();
  }
  await browser.close();
})();
