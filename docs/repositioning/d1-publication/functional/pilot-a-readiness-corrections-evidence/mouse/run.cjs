// One-off evidence, not a suite: the two fields operated by a real pointer in a headed browser under Xvfb. node run.cjs <label> <port> <system: sample|shadcn>
const { chromium } = require("playwright"); const { execFileSync } = require("node:child_process");
const [label, port, where] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ headless: false, args: ["--window-position=0,0", "--window-size=1440,1000"] });
  const page = await (await b.newContext({ viewport: null })).newPage();
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto(`http://localhost:${port}/`);
  await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
  const t = (x) => page.getByTestId(x);
  let key = "composer.experimental.workspace.drafts";
  if (where === "sample") {
    if (!(await t("nav-library").isVisible())) await t("nav-projects").click();
    await t("nav-library").click();
    await page.locator('[data-testid="check-pill"]:not([data-state="loading"])').waitFor();
    await t("version-select").click(); await t("version-option-1").click();
    await t("create-draft").click();
  } else {
    await t("nav-projects").click(); await t("new-project-open").click(); await t("new-project-name").fill("Mouse"); await t(`new-source-${where}`).click(); await t("new-project-create").click();
    await t("build-frame").waitFor(); await t("nav-compositions").click();
    await t("composition-gallery").or(t("empty-open-list")).first().waitFor(); if (!(await t("composition-gallery").isVisible())) await t("empty-open-list").click();
    await t("new-composition-open").click(); await t("new-composition-name").fill("Mouse");
    await t("new-composition-purpose").selectOption({ index: 2 }); await t("new-composition-create").click();
    key = await page.evaluate(() => Object.keys(localStorage).find((k) => /project\..*\.drafts$/.test(k)));
  }
  await page.locator('[data-testid="version-status"][data-standing="draft"]').waitFor();
  if ((await t("composition-library").getAttribute("data-inspector")) !== "open") await t("toggle-inspector").click();
  await t("tab-examples").click();
  const draft = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data.drafts.at(-1), key);
  const ex = (await draft()).scenarios.find((s) => s.expect === "ok").id;
  await t(`example-${ex}`).click();
  const stored = async (f) => (await draft()).scenarios.find((s) => s.id === ex)[f] ?? null;
  const at = async (loc) => { await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox(); const o = await page.evaluate(() => [screenX + (outerWidth - innerWidth) / 2, screenY + (outerHeight - innerHeight)]); return { x: o[0] + r.x, y: o[1] + r.y, w: r.width, h: r.height }; };
  const press = (x, y) => execFileSync("python3", [`${__dirname}/xt.py`, "click", x, y]);
  await page.evaluate(() => { window.__c = []; document.addEventListener("change", (e) => e.target.tagName === "SELECT" && window.__c.push(e.target.value), true); });
  // Open the list with the pointer and press the row of `want`. A row's height is not known to the page, so heights are tried until the browser itself reports that the row
  // for `want` was chosen (its change event); a press that chose nothing or another row is counted, and what counts is what the field and the draft hold after the one that did.
  const pick = async (loc, field, want) => {
    const all = await loc.locator("option").evaluateAll((a) => a.map((x) => x.value)); const i = all.indexOf(want);
    let tries = 0;
    for (const below of [true, false]) for (const h of [17, 18, 19, 20, 21, 22, 23, 24, 25, 26]) {
      const r = await at(loc); await page.evaluate(() => void (window.__c = []));
      const y = below ? r.y + r.h + 4 + (i + 0.5) * h : r.y - 4 - (all.length - i - 0.5) * h;
      if (y < 4 || y > 990) continue;
      tries++;
      press(r.x + r.w / 2, r.y + r.h / 2); await page.waitForTimeout(350);
      press(r.x + r.w / 2, y); await page.waitForTimeout(700);
      const chosen = (await page.evaluate(() => window.__c)).at(-1);
      if (chosen === want) return { chosenByPointer: want, shownAfter: await loc.inputValue(), storedAfter: await stored(field), kept: (await stored(field)) === (want || null) && (await loc.inputValue()) === want, tries };
      await page.keyboard.press("Escape");
    }
    return { chosenByPointer: want, notReached: true, tries };
  };
  const out = { build: label, where, a2ui: "0.9.1" };
  const options = await t("example-state").locator("option").evaluateAll((a) => a.map((x) => x.value));
  out.states = options;
  out.state = [await pick(t("example-state"), "state", options[1]), ...(options.length > 2 ? [await pick(t("example-state"), "state", options[2])] : []), ...((await stored("state")) ? [await pick(t("example-state"), "state", "")] : [])];
  const radio = await at(t("expect-refused")); press(radio.x + radio.w / 2, radio.y + radio.h / 2); await t("expect-rule").waitFor(); await page.waitForTimeout(500);
  out.ruleBefore = await stored("refusedBy"); const rules = await t("expect-rule").locator("option").evaluateAll((a) => a.map((x) => x.value));
  out.rule = [await pick(t("expect-rule"), "refusedBy", where === "sample" ? rules[2] : rules.at(-1)), await pick(t("expect-rule"), "refusedBy", where === "sample" ? rules[1] : rules.at(-2))];
  const back = await at(t("expect-shown")); press(back.x + back.w / 2, back.y + back.h / 2); await page.waitForTimeout(600);
  out.ruleCleared = await stored("refusedBy");
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error(String(e).slice(0, 1200)); process.exit(1); });
