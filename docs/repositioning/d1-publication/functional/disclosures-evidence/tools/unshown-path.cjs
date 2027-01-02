// A gap found while verifying that the sending line stands before the generation action: on the Build page itself, a
// ready-made journey outline opens without New…, and "Create the journey and draft its steps" sends from there. The
// redesigned artifact served locally, `/api/models` as the pilot answers with a session, `/api/propose` stubbed here.
//
//   PORT=3316 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs &
//   node <this file> http://localhost:3316          (from the repository's root; CHROMIUM may name the browser)
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const answer = { models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3600000 } };
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", baseURL: process.argv[2] });
  const page = await context.newPage();
  const posted = [];
  await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
  await page.route("**/api/propose", (r) => {
    posted.push(JSON.parse(r.request().postData() ?? "{}"));
    return r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable", message: "Stub.", calls: [] }) });
  });
  await page.route(/^http:\/\/localhost:8787/, (r) => r.abort());
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Team");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-frame").waitFor();
  const shown = async (when) => console.log(`${when}: New… open: ${await page.getByTestId("build-new-dialog").count()}; sending line: ${await page.getByTestId("new-sends").count()}; the words "is sent" anywhere on the page: ${await page.getByText(/is sent/).count()}`);
  await shown("the Build page of a new project");
  await page.locator('[data-testid^="bw-home-journey-"]').first().click();
  await page.getByTestId("flow-plan-editor").waitFor();
  await shown("its first ready-made outline, opened");
  const create = page.getByRole("button", { name: "Create the journey and draft its steps" });
  console.log(`the button there: ${await create.count()} “Create the journey and draft its steps”; requests posted so far: ${posted.length}`);
  await create.click();
  for (let i = 0; i < 100 && posted.length === 0; i++) await page.waitForTimeout(100);
  console.log(`after pressing it: requests posted: ${posted.length}; the first holds the step's sentence: ${JSON.stringify(posted[0]?.messages?.at(-1)?.content)}`);
  await shown("after the press");
  await browser.close();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
