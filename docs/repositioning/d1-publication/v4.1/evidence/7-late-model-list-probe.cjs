// Copilot's finding on #171: a late /api/models answer while someone types in an unstarted Build.
const { chromium } = require("playwright");
(async () => {
  const base = process.argv[2];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let release; const held = new Promise((r) => (release = r));
  await page.route("**/api/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"unavailable"}' }));
  await page.route("**/api/models", async (route) => { await held; await route.fulfill({ status: 200, contentType: "application/json", body: '{"models":["scripted"]}' }); });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto(base);
  await page.getByTestId("nav-projects").click();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Late models");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  const prompt = page.getByTestId("build-prompt");
  await prompt.waitFor();
  await prompt.click();
  await page.keyboard.type("a list of open tickets");
  await page.keyboard.press("Shift+ArrowLeft"); await page.keyboard.press("Shift+ArrowLeft");
  const state = () => page.evaluate(() => {
    const t = document.querySelector('[data-testid="build-prompt"]');
    const a = document.activeElement;
    return { focusedIsPrompt: a === t, active: a ? a.tagName + (a.getAttribute("data-testid") ? "#" + a.getAttribute("data-testid") : "") : null, value: t && t.value, selection: t ? [t.selectionStart, t.selectionEnd] : null, firstInBuild: (document.querySelector(".bs-section h2") || {}).textContent || null };
  });
  const before = await state(); const handle = await prompt.elementHandle();
  release();
  await page.waitForFunction(() => /describe your own/i.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(300);
  const after = await state();
  const sameNode = await handle.evaluate((n) => n.isConnected);
  console.log(JSON.stringify({ before, after, originalTextareaStillInDocument: sameNode }, null, 1));
  await browser.close();
})();
