// V2.6: how often each limit statement is said on three representative screens, in the page's visible text
// (`innerText`, so a closed drawer or a hidden element does not count). From the repository root, with an
// experimental artifact served:
//   node docs/repositioning/d1-publication/v1-v3/evidence/limit-counts.cjs http://localhost:3315 <out.json>
// Screens: the Sample as it opens (an approved version), a new shadcn/ui project's empty Compositions, and the same
// project with a new draft, as opened. At 1440 × 900 and 390 × 844. Synthetic: /api is refused except the model list.
// A count is the number of matches of the phrase; the lines that carry them are kept so that each can be read.
const { chromium } = require("playwright");
const fs = require("fs");
const [BASE, OUT] = process.argv.slice(2);
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
const PHRASES = {
  device: /this device|this browser/gi,
  notApproved: /not approved/gi,
  published: /publish/gi,
  runs: /not run|nothing runs|preview only|never run/gi,
  checksPass: /checks pass|passes the design rules/gi,
};
const count = (page) =>
  page.evaluate(
    (P) => {
      const lines = document.body.innerText.split("\n").map((s) => s.trim()).filter(Boolean);
      const counts = {};
      const where = {};
      for (const [k, [src, fl]] of Object.entries(P)) {
        counts[k] = lines.reduce((n, l) => n + (l.match(new RegExp(src, fl)) || []).length, 0);
        where[k] = lines.filter((l) => new RegExp(src, "i").test(l)).map((l) => l.slice(0, 140));
      }
      return { counts, where };
    },
    Object.fromEntries(Object.entries(PHRASES).map(([k, r]) => [k, [r.source, r.flags]])),
  );
const settled = (page) => page.waitForSelector('[data-testid="check-pill"]:not([data-state="loading"])', { timeout: 30000 });

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
    await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted"] }) }));
    await page.addInitScript((v) => localStorage.setItem("composer.experimental.workspace.onboarding", v), DISMISSED);
    await page.goto(BASE + "/");
    const record = async (screen) => {
      await page.waitForTimeout(500);
      rows.push({ size: `${w}×${h}`, screen, ...(await count(page)) });
    };
    await page.getByTestId("nav-library").click();
    await settled(page);
    await record("sample, approved version");
    await page.getByTestId("nav-projects").click();
    await page.getByTestId("new-project-name").fill("Leave");
    await page.getByTestId("new-source-shadcn").click();
    await page.getByTestId("new-project-create").click();
    await page.getByTestId("build-prompt").waitFor();
    await page.getByTestId("nav-compositions").click();
    await page.getByTestId("composition-library").waitFor();
    await record("project, empty");
    // The list is open on a wide screen; on a phone, the empty state opens it.
    if ((await page.getByTestId("composition-library").getAttribute("data-library")) !== "open") await page.getByTestId("empty-open-list").or(page.getByTestId("toggle-library")).click();
    await page.getByTestId("new-composition-open").click();
    await page.getByTestId("new-composition-name").fill("Notification settings");
    await page.getByTestId("new-composition-purpose").selectOption("preference-settings");
    await page.getByTestId("new-composition-create").click();
    await settled(page);
    await record("project, new draft as opened");
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(r.size, r.screen.padEnd(30), JSON.stringify(r.counts));
})();
