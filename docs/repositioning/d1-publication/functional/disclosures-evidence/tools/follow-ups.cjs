// Where a draft's "Try again" and "Change it" send, after the draft is reopened and after the provider is switched, and
// what the page says at that moment. The redesigned artifact served locally; `/api/models` as the pilot answers with a
// session; the model and the local agent are stubbed here, and nothing real is called.
//
//   PORT=3316 COMPOSER_OUT_DIR=out-experimental node e2e/serve-composer.mjs &
//   node <this file> http://localhost:3316          (from the repository's root; CHROMIUM may name the browser)
const { readFileSync } = require("node:fs");
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const answer = { models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3600000 } };
const surface = JSON.parse(readFileSync("packages/contracts/shadcn-v3.dspack.json", "utf8")).examples.find((e) => e.id === "ex.expense-report-form").surface;
const call = { inputTokens: 1000, outputTokens: 500, durationMs: 5, outcome: "ok", model: "claude-haiku-4-5" };

async function start(browser, { agent = false, providers } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", baseURL: process.argv[2] });
  const page = await context.newPage();
  const sent = [];
  await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(answer) }));
  await page.route("**/api/propose", (r) => {
    const posted = JSON.parse(r.request().postData() ?? "{}");
    sent.push({ to: "the hosted model", last: posted.messages?.at(-1)?.content });
    const json = "$defs" in (posted.jsonSchema ?? {}) ? surface : { intent: "structured-input", restated: "An expense report form.", feasible: true, reason: "it fits" };
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ json, raw: "", model: "claude-haiku-4-5", usage: null, calls: [call] }) });
  });
  await page.route(/^http:\/\/localhost:8787/, (r) => {
    if (!agent) return r.abort();
    const path = new URL(r.request().url()).pathname;
    const reply = (status, body) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    if (path === "/generate") {
      const posted = JSON.parse(r.request().postData() ?? "{}");
      const asked = posted.forwardedProps ?? {};
      sent.push({ to: asked.provider ? `the local provider, model ${asked.provider.model}` : `the local agent, ${asked.modelRef}, no settings` });
      return reply(500, { error: "stub" });
    }
    if (path === "/provider/test") return reply(200, { ok: true, models: ["model-a", "model-b"] });
    return reply(200, path === "/models" ? { models: ["scripted"] } : { ok: true });
  });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  if (providers) await page.addInitScript((p) => { if (!localStorage.getItem("composer.providers.v1")) localStorage.setItem("composer.providers.v1", JSON.stringify(p)); }, providers);
  await page.goto("/");
  await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
  await page.getByTestId("new-project-open").click();
  await page.getByTestId("new-project-name").fill("Team");
  await page.getByTestId("new-source-shadcn").click();
  await page.getByTestId("new-project-create").click();
  await page.getByTestId("build-frame").waitFor();
  return { page, context, sent };
}
const openNew = async (page) => {
  await page.getByTestId("bw-new").click();
  await page.getByTestId("build-new-dialog").waitFor();
  await page.getByTestId("build-kind-screen").click();
};
const draft = async (page, words) => {
  await openNew(page);
  await page.getByTestId("build-prompt").fill(words);
  await page.getByTestId("build-run").click();
  await page.getByTestId("bw-try-again").waitFor();
};
/** Choose a model in New…, and say what New… then says about it, before cancelling. */
const pickInNew = async (page, model) => {
  await openNew(page);
  await page.getByTestId("build-model").selectOption(model);
  let said;
  if (await page.getByTestId("new-sends").count()) said = (await page.getByTestId("new-sends").innerText()).slice(0, 70) + "…";
  else {
    await page.getByTestId("build-settings").click();
    said = await page.getByTestId("build-privacy").innerText();
  }
  await page.getByTestId("build-new-cancel").click();
  return said;
};
/** Leave Build for Settings and come back, and open the draft again from the list. */
const reopen = async (page) => {
  await page.getByTestId("nav-settings").click();
  await page.getByTestId("page-visits").waitFor();
  await page.getByTestId("nav-build").click();
  await page.getByTestId("bw-unkept-1").click();
  await page.getByTestId("bw-try-again").waitFor();
};
const press = async (page, sent, which) => {
  const was = sent.length;
  const beside = (await page.getByTestId("follow-sends").count()) ? (await page.getByTestId("follow-sends").first().innerText()).slice(0, 70) + "…" : "nothing about where it sends";
  if (which === "Change it") {
    await page.getByTestId("bw-change-prompt").fill("CHANGE a shorter title");
    await page.getByTestId("build-refine").click();
  } else await page.getByTestId("bw-try-again").click();
  for (let i = 0; i < 60 && sent.length === was; i++) await page.waitForTimeout(100);
  await page.waitForTimeout(800);
  const went = [...new Set(sent.slice(was).map((s) => s.to))];
  console.log(`   ${which}: beside the control: ${beside} | sent to: ${went.length ? went.join(", ") : "nothing"}`);
};

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  for (const which of ["Change it", "Try again"]) {
    console.log(`\n# ${which}`);
    for (const [name, to] of [["reopened, nothing switched", null], ["then Example replay chosen", "scripted"], ["then a local model chosen", "ollama:qwen3:30b"]]) {
      const { page, context, sent } = await start(browser, { providers: { ollama: { baseUrl: "http://localhost:11434", model: "qwen3:30b" }, openai: null, active: "hosted-ai" } });
      await draft(page, "an expense report form");
      console.log(` A draft made with the hosted model, ${name}.`);
      if (to) console.log(`   New… now says: ${await pickInNew(page, to)}`);
      await reopen(page);
      await press(page, sent, which);
      await context.close();
    }
  }
  // The draft's own model is no longer offered: a local provider configured anew, then hosted chosen.
  const { page, context, sent } = await start(browser, { agent: true });
  const useLocal = async (model) => {
    await page.getByTestId("nav-settings").click();
    await page.getByTestId("openai-test").click();
    await page.getByTestId(`openai-model-${model}`).click();
    await page.getByTestId("nav-build").click();
  };
  await useLocal("model-a");
  await draft(page, "an expense report form");
  console.log(`\n A draft asked of the local model-a (the stub fails it, so it offers Try again), then model-b configured and Hosted chosen in Settings.`);
  await useLocal("model-b");
  await page.getByTestId("nav-settings").click();
  await page.getByTestId("provider-use-hosted").click();
  console.log(`   Settings now says: ${(await page.getByTestId("hosted-sends").innerText()).slice(0, 70)}…`);
  await reopen(page);
  await press(page, sent, "Try again");
  await context.close();
  await browser.close();
})().catch((e) => { console.error(String(e).slice(0, 900)); process.exit(1); });
