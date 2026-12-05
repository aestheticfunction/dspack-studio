/**
 * R16: the corrected walkthrough sequence for Part C's C4 and C5, driven in the product against the evidence runner
 * (4417/4418). Part C's starting state comes from the runner's allowlisted routes (as Ana would in the product);
 * C4, the facilitator's setup and C5 are driven through the page, as written in WALKTHROUGH.md.
 */
const { chromium, request: pwRequest } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const PRODUCT = "http://127.0.0.1:4417";
const HARNESS = "http://127.0.0.1:4418";
const OUT = path.resolve(process.argv[2]);
const DISMISSED = JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } });
let api;
const log = (...a) => console.log(...a);
async function harness(p, body = {}) {
  const r = await api.post(`${HARNESS}/harness/v1/${p}`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: body });
  if (r.status() !== 200) throw new Error(`harness ${p}: ${r.status()}`);
}
async function read(name) {
  const r = await api.get(`${PRODUCT}/runner/v1/${name}`, { headers: { "X-Composer-Runner": "1" } });
  return (await r.json()).result;
}
async function write(method, p, body) {
  const s = await read("session");
  const r = await api.fetch(`${PRODUCT}/runner/v1/${p}`, { method, headers: { "X-Composer-Runner": "1", Origin: PRODUCT, "X-Runner-Instance": s.instance, "X-Runner-Person": String(s.personGeneration), "content-type": "application/json" }, data: body });
  const json = await r.json();
  if (r.status() !== 200) throw new Error(`${method} ${p}: ${JSON.stringify(json).slice(0, 200)}`);
  return json.result;
}
async function livePubs() {
  const pubs = await read("publications");
  const slug = Object.fromEntries(pubs.audiences.map((a) => [a.audienceId, a.slug]));
  return pubs.publications.filter((x) => x.state === "live").map((x) => ({ id: x.publicationId, what: `${x.composition} v${x.version}`, group: slug[x.audienceId], protocol: x.protocolVersion }));
}
async function partCStart() {
  const v4 = (await read("definitions")).definitions.find((d) => d.composition === "hotel-results" && d.version === 4);
  await write("POST", "candidates", { definition: { ...v4.definition, version: 5, summary: "Hotel results v5: a changed short description." } });
  const sha = (await read("definitions")).definitions.find((d) => d.composition === "hotel-results" && d.version === 5).definitionSha256;
  const v = await write("POST", "definitions/hotel-results/5/validations", { definitionSha256: sha, protocolVersion: "0.9.1" });
  await write("POST", "definitions/hotel-results/5/approvals", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.validationId, expectedGeneration: (await read("authority")).generation });
  const s = (await read("authority")).definitions.find((d) => d.composition === "hotel-results" && d.version === 5).protocols["0.9.1"];
  const audienceId = (await read("publications")).audiences.find((a) => a.slug === "concierge-test").audienceId;
  await write("POST", "publications", { composition: "hotel-results", version: 5, definitionSha256: sha, protocolVersion: "0.9.1", approvalId: s.approvalId, approvalGeneration: s.generation, audienceId });
}
async function settle(page) {
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-testid="version-status"]');
    if (!s || s.getAttribute("data-standing") === "loading" || s.textContent?.includes("Asking")) return false;
    return !document.querySelector('[data-primary="true"][disabled]') && !document.querySelector('[data-testid="connected-confirm"][disabled]:not([data-ready="false"])');
  }, null, { timeout: 60_000 });
}
const fresh = (page, want) => page.waitForFunction((w) => document.querySelector('[data-testid="agents-connected"]')?.getAttribute("data-freshness") === w, want, { timeout: 60_000 });
const step = (page, t, s) => page.getByTestId("agents-answer").locator(`[data-task="${t}"]`).locator(`[data-step="${s}"]`);
async function ask(page) {
  await page.getByTestId("agents-ask").click();
  await fresh(page, "current");
  await page.getByTestId("agents-answer").waitFor();
}
const text = async (loc) => ((await loc.innerText()) ?? "").replace(/\s+/g, " ").trim();
async function choose(page, composition, version) {
  const item = page.getByTestId(`library-item-${composition}`);
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  await item.click();
  await settle(page);
  await page.getByTestId("version-select").selectOption(String(version));
  await settle(page);
}
async function openPanel(page) {
  if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
  await page.getByTestId("connected-panel").waitFor();
}
async function confirm(page) {
  await page.getByTestId("connected-dialog").waitFor();
  const t = await text(page.getByTestId("connected-dialog"));
  await page.getByTestId("connected-confirm").click();
  await page.getByTestId("connected-dialog").waitFor({ state: "hidden", timeout: 60_000 });
  await settle(page);
  return t;
}
async function publishFromPanel(page, slug) {
  await openPanel(page);
  await page.getByTestId("authority-publish").click();
  await page.getByTestId("connected-dialog").waitFor();
  await page.getByTestId("publish-group").selectOption(slug);
  await settle(page).catch(() => {});
  const elsewhere = await page.getByTestId("publish-observed-elsewhere").isVisible() ? await text(page.getByTestId("publish-observed-elsewhere")) : null;
  return { elsewhere, dialog: await confirm(page) };
}
function check(cond, what) { if (!cond) throw new Error(`FAILED: ${what}`); log(`  ok: ${what}`); }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  api = await pwRequest.newContext();
  const browser = await chromium.launch();
  await harness("reset");
  await partCStart();
  log("Part C start:", JSON.stringify(await livePubs()));

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && log("  console:", m.text().slice(0, 160)));
  await page.addInitScript((d) => localStorage.setItem("composer.experimental.workspace.onboarding", d), DISMISSED);
  await page.goto(PRODUCT + "/");
  await page.getByTestId("nav-library").click();
  await page.getByTestId("version-status").waitFor();
  await settle(page);

  // C4: from the answer, open v5, stop publishing it, ask again.
  await page.getByTestId("seg-agents").click();
  await page.getByTestId("agents-connected").waitFor();
  await ask(page);
  await step(page, "reserve-hotel", "results").getByTestId("agents-open-hotel-results-5").click();
  await page.getByTestId("authoring-notice").waitFor();
  await settle(page);
  check((await page.getByTestId("version-select").inputValue()) === "5", "C4 opens exactly v5");
  await page.getByTestId("stop-concierge-test-0.9.1").click();
  log("  C4 stop dialog:", (await confirm(page)).slice(0, 160));
  await page.getByTestId("open-agents").click();
  await fresh(page, "current");
  const c4 = await text(page.getByTestId("agents-answer").locator('[data-task="reserve-hotel"]'));
  log("  C4 answer:", c4.slice(0, 260));
  check(/v4/.test(c4) && /eligible to run/i.test(c4) && !/not eligible/i.test(c4), "C4: v4 selected, eligible to run");
  const afterC4 = await livePubs();
  log("after C4:", JSON.stringify(afterC4));
  const v4TestBefore = afterC4.find((p) => p.what === "hotel-results v4" && p.group === "concierge-test");
  check(!!v4TestBefore, "after C4, v4 is live in concierge-test (the state the review found)");

  // Facilitator setup between C4 and C5, as Ana in the product.
  await page.getByTestId("seg-compositions").click().catch(() => {});
  await choose(page, "hotel-search", 2);
  const s1 = await publishFromPanel(page, "concierge-staging");
  log("  setup 1 (publish Hotel search v2 to concierge-staging):", s1.dialog.slice(0, 160));
  await choose(page, "hotel-results", 4);
  await openPanel(page);
  await page.getByTestId("stop-concierge-test-0.9.1").click();
  log("  setup 2 (stop v4 to concierge-test):", (await confirm(page)).slice(0, 160));
  const setup = await livePubs();
  log("after setup:", JSON.stringify(setup));
  check(setup.some((p) => p.what === "hotel-search v2" && p.group === "concierge-staging"), "setup: Hotel search v2 live in concierge-staging");
  check(!setup.some((p) => p.what === "hotel-results v4" && p.group === "concierge-test"), "setup: no live Hotel results v4 publication to concierge-test");
  check(!setup.some((p) => p.what.startsWith("hotel-results") && p.group === "concierge-staging"), "setup: no Hotel results in concierge-staging");
  await page.reload();
  await page.getByTestId("nav-library").click();
  await page.getByTestId("version-status").waitFor();
  await settle(page);
  await page.screenshot({ path: path.join(OUT, "c5-0-start-1280.png") });

  // C5, as the participant would: publish v4 to staging, ask staging, open v4 from the answer, publish to test, ask test.
  await choose(page, "hotel-results", 4);
  const p1 = await publishFromPanel(page, "concierge-staging");
  log("  C5 publish v4 to staging:", p1.dialog.slice(0, 200));
  check(!/already was/.test(p1.dialog), "C5: staging publication is new");
  await page.getByTestId("seg-agents").click();
  await page.getByTestId("agents-group").selectOption("concierge-staging");
  await ask(page);
  const staging = await text(page.getByTestId("agents-answer").locator('[data-task="reserve-hotel"]'));
  log("  C5 staging answer:", staging.slice(0, 260));
  check(/eligible to run/i.test(staging) && !/not eligible/i.test(staging) && !/missing a screen/i.test(staging), "C5: staging answers eligible to run, screens in place");
  await page.screenshot({ path: path.join(OUT, "c5-1-staging-answer-1280.png") });
  await step(page, "reserve-hotel", "results").getByTestId("agents-open-hotel-results-4").click();
  await page.getByTestId("authoring-notice").waitFor();
  await settle(page);
  check((await page.getByTestId("version-select").inputValue()) === "4", "C5 opens exactly v4 from staging's answer");
  await openPanel(page);
  await page.getByTestId("authority-publish").click();
  await page.getByTestId("connected-dialog").waitFor();
  await page.getByTestId("publish-group").selectOption("concierge-test");
  const elsewhere = await text(page.getByTestId("publish-observed-elsewhere"));
  log("  C5 observed elsewhere:", elsewhere.slice(0, 300));
  check(/concierge-staging/.test(elsewhere) && !/missing a screen/i.test(elsewhere), "C5: Observed elsewhere names staging's answer, not a missing screen");
  await page.getByTestId("publish-observed-elsewhere").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, "c5-2-observed-elsewhere-1280.png") });
  const p2 = await confirm(page);
  log("  C5 publish v4 to test:", p2.slice(0, 200));
  const sentence = await text(page.getByTestId("version-status"));
  log("  status after publishing:", sentence.slice(0, 200));
  check(!/already was/.test(sentence), "C5: no 'it already was'");
  const end = await livePubs();
  log("after C5:", JSON.stringify(end));
  const st = end.find((p) => p.what === "hotel-results v4" && p.group === "concierge-staging");
  const te = end.find((p) => p.what === "hotel-results v4" && p.group === "concierge-test");
  check(st && te && st.id !== te.id, "C5: two live v4 publications, staging and test, separate records");
  check(te.id !== v4TestBefore.id, "C5: concierge-test's v4 record is new, not the one stopped in setup");
  await page.getByTestId("observe-group").selectOption("concierge-test");
  await page.getByTestId("open-agents").click();
  await fresh(page, "current");
  const testAnswer = await text(page.getByTestId("agents-answer").locator('[data-task="reserve-hotel"]'));
  log("  C5 concierge-test answer:", testAnswer.slice(0, 260));
  check(/eligible to run/i.test(testAnswer) && !/not eligible/i.test(testAnswer), "C5: concierge-test answers eligible to run");
  await page.screenshot({ path: path.join(OUT, "c5-3-test-answer-1280.png") });
  await browser.close();
  await api.dispose();
  log("C5 verification: PASS");
})().catch((e) => { console.error(e.message); process.exit(1); });
