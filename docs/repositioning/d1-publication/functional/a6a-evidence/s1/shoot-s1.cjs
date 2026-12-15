/**
 * A6a, S1 (A6a.md section 15): screenshots and viewport measurements of the default build's disclosure on a repeated
 * same-name import, before and after the correction. Run with the session's pre-installed Playwright against a served
 * default artifact:
 *
 *   PORT=3330 COMPOSER_OUT_DIR=out node e2e/serve-composer.mjs &
 *   node shoot-s1.cjs http://localhost:3330 <out-dir> <label>
 *
 * At 1440 x 900, 390 x 844 and 320 x 640, each from a fresh browser context at deviceScaleFactor 2, through the
 * Projects page's own Import button and the browser's file chooser, scrolled to Import first as a person reaches it:
 *
 *   repeat     a file with compositions, then back to Projects and the very same file again (S1);
 *   newer      a file with compositions, then a different one (more compositions) under the same project name;
 *   ordinary   a file with compositions, then an ordinary file (no section);
 *   named      an ordinary file whose project name contains the P4 sentence (review observation O2).
 *
 * For each import it records where the page was at the click, where it is once Build has opened, how far Build can
 * scroll, the notice's box and the share of it on screen, where focus is, and the notice's first words. It saves a
 * screenshot after each import of the repeat case. The records go to <out-dir>/<label>.json and .txt.
 */
const { chromium } = require("playwright");
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");

const [base, outDir, label] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const repo = join(__dirname, "../../../../../..");
const ref = (f) => JSON.parse(readFileSync(join(repo, "apps/composer/shadcn-v3-project", f), "utf8"));
const SENTENCE = "This file has compositions; this build does not keep them.";
const ITEM = { definition: { id: "order-summary", name: "Order summary", version: 2 }, contentHash: "sha256:a6a", finalized: [1] };
const section = (items) => ({ reference: "shadcn", baseSha256: "0".repeat(64), items });

function file(name, extra = {}) {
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
    ...extra,
  };
}
const upload = (label, body) => ({ name: `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.composerproject.json`, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(body, null, 2)) });
const populated = (name) => file(name, { compositions: section([ITEM]) });
const newer = (name) => file(name, { compositions: section([ITEM, { ...ITEM, definition: { ...ITEM.definition, id: "refund-summary" } }]) });

const measure = (page) =>
  page.evaluate(() => {
    const n = document.querySelector('[data-testid="notice"]');
    const r = n && n.getBoundingClientRect();
    const vh = window.innerHeight;
    const seen = r ? Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height : null;
    const a = document.activeElement;
    return {
      scrollY: Math.round(window.scrollY),
      maxScroll: document.documentElement.scrollHeight - vh,
      notice: r ? { top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, onScreen: Math.round(seen * 100) / 100 } : null,
      words: n ? n.textContent.slice(0, 60) : null,
      focusInNotice: !!(a && a.closest('[data-testid="notice"]')),
      focus: a ? a.getAttribute("data-testid") || a.tagName.toLowerCase() : null,
    };
  });

async function toImport(page) {
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("import-project").waitFor();
  await page.getByTestId("import-project").scrollIntoViewIfNeeded();
  return page.evaluate(() => Math.round(window.scrollY));
}

async function importFile(page, name, body) {
  const clickedAt = await toImport(page);
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("import-project").click()]);
  await chooser.setFiles(upload(name, body));
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("project-context").filter({ hasText: body.name.slice(0, 20) }).waitFor();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForTimeout(250);
  return { clickedAt, ...(await measure(page)) };
}

(async () => {
  const browser = await chromium.launch();
  const records = {};
  const lines = [];
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    const run = async (name, steps) => {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(base);
      const out = [];
      for (const [i, [n, body]] of steps.entries()) {
        out.push(await importFile(page, n, body));
        if (name === "repeat") await page.screenshot({ path: join(outDir, `${label}-${w}-${i + 1}-${i === 0 ? "first-import" : "same-file-again"}.png`) });
      }
      await context.close();
      records[`${name}-${w}`] = out;
      for (const [i, m] of out.entries())
        lines.push(`${String(w).padEnd(5)} ${name.padEnd(9)} import ${i + 1}: clicked at ${String(m.clickedAt).padStart(5)}, page at ${String(m.scrollY).padStart(4)} of ${String(m.maxScroll).padStart(4)}, notice ${m.notice ? `${m.notice.top} to ${m.notice.bottom}, on screen ${m.notice.onScreen}` : "none"}, focus in notice ${m.focusInNotice}`);
    };
    await run("repeat", [["Checkout copy", populated("Checkout copy")], ["Checkout copy", populated("Checkout copy")]]);
    await run("newer", [["Checkout copy", populated("Checkout copy")], ["Checkout copy newer", newer("Checkout copy")]]);
    await run("ordinary", [["Checkout copy", populated("Checkout copy")], ["Plain file", file("Plain file")]]);
    await run("named", [["Copy notes", file(`Copy notes: ${SENTENCE}`)]]);
  }
  await browser.close();
  writeFileSync(join(outDir, `${label}.json`), JSON.stringify(records, null, 1) + "\n");
  writeFileSync(join(outDir, `${label}.txt`), lines.join("\n") + "\n");
  console.log(lines.join("\n"));
})();
