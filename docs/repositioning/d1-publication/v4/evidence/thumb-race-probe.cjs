/**
 * The starter picture's drawing window (docs/repositioning/d1-publication/v4/V4.md, section 11).
 *
 *   node thumb-race-probe.cjs <base url>    # the V4 experimental build, served by e2e/serve-composer.mjs
 *
 * Builds the Invite teammates dialog starter in a new shadcn/ui project, opens Starting points, and reads the starter's
 * picture in the same task as the click, on the next task, on the next frame and 200 ms later. A canvas draws its
 * messages in an effect after it mounts, so the frame can be on screen before its text is.
 */
const { chromium } = require("playwright");
(async () => {
  const base = process.argv[2] ?? "http://localhost:3315";
  const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }));
  await page.addInitScript((v) => { if (!localStorage.getItem("composer.experimental.workspace.onboarding")) localStorage.setItem("composer.experimental.workspace.onboarding", v); }, DISMISSED);
  await page.goto(base + "/");
  await page.waitForSelector('[data-testid="app-bar"][data-settled="true"]');
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Probe");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-prompt").waitFor();
  await page.getByTestId("starter-ex.invite-teammates-dialog").click();
  await page.getByTestId("build-canvas-1").waitFor({ timeout: 30000 });
  // Open the starters and sample the frame in the same task, then on following frames.
  const samples = await page.evaluate(async () => {
    const out = [];
    document.querySelector('[data-testid="build-show-starters"]').click();
    const read = (when) => {
      const el = document.querySelector('[data-testid="starter-thumb-ex.invite-teammates-dialog"] [data-project-canvas]');
      const b = el ? el.getBoundingClientRect() : null;
      out.push({ when, mounted: !!el, visible: !!(b && b.width > 0 && b.height > 0), textLength: el ? el.innerText.length : -1 });
    };
    read("same task as the click");
    await new Promise((r) => setTimeout(r, 0)); read("next task");
    await new Promise((r) => requestAnimationFrame(() => r())); read("next frame");
    await new Promise((r) => setTimeout(r, 200)); read("200 ms later");
    return out;
  });
  console.log(JSON.stringify(samples, null, 1));
  await browser.close();
})();
