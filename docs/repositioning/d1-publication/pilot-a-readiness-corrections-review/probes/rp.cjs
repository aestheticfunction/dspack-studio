// Independent review, RR-N1 with a REAL pointer: a headed Chromium under Xvfb; every press on a field and on a row of its list is made by the X
// server (XTEST, xt.py), never by browser automation. Automation only prepares the page (a draft with an example open) and reads back.
//   node rp.cjs <label> <port> <where: sample|astryx|shadcn> <a2ui: 0.9.1|1.0> <shots dir>
// A row of a native list is not in the page, so its place is found from the screen: the list's rectangle is what differs between a capture before the
// press that opens it and one after. A row is then pressed at a height inside that rectangle. WHICH row a height lands on is not assumed: the browser
// says which was chosen (its change event), and what counts is that the field then shows it and the stored draft holds it.
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const [label, port, where, a2ui, shots] = process.argv.slice(2);
const D = __dirname;
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
(async () => {
  const b = await chromium.launch({ headless: false, args: ["--window-position=0,0", "--window-size=1440,1000"] });
  const page = await (await b.newContext({ viewport: null })).newPage();
  await page.route("**/api/**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
  await page.addInitScript((v) => {
    localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } }));
    if (v !== "0.9.1") sessionStorage.setItem("composer.experimental.workspace.a2uiVersion", v);
  }, a2ui);
  await page.goto(`http://localhost:${port}/`);
  await page.getByTestId("app-bar").and(page.locator('[data-settled="true"]')).waitFor();
  const t = (x) => page.getByTestId(x);
  let key = "composer.experimental.workspace.drafts";
  if (where === "sample") {
    if (!(await t("nav-library").isVisible())) await t("nav-projects").click();
    await t("nav-library").click();
    await page.locator('[data-testid="check-pill"]:not([data-state="loading"])').waitFor();
    await t("version-select").click();
    await t("version-option-1").click();
    // At A2UI 1.0 the Sample's version must first be approved for 1.0 by a person, as the suite's own fixture does (e2e/a2ui-version.ts).
    await page.waitForTimeout(2500); // the version's standing is worked out after it is chosen; the first run pressed before it had settled
    await t("create-draft").or(t("primary-approve-protocol")).first().waitFor();
    if (await t("primary-approve-protocol").isVisible()) {
      await t("primary-approve-protocol").click();
      await t("approve-confirm-button").click();
      await t("approve-confirm").waitFor({ state: "hidden" });
      await page.locator('[data-testid="version-status"][data-standing="device"]').waitFor();
    }
    await t("create-draft").click();
  } else {
    await t("nav-projects").click();
    await t("new-project-open").click();
    await t("new-project-name").fill("Pointer");
    await t(`new-source-${where}`).click();
    await t("new-project-create").click();
    await t("build-frame").waitFor();
    await t("nav-compositions").click();
    await t("composition-gallery").or(t("empty-open-list")).first().waitFor();
    if (!(await t("composition-gallery").isVisible())) await t("empty-open-list").click();
    await t("new-composition-open").click();
    await t("new-composition-name").fill("Pointer");
    const purpose = await t("new-composition-purpose").evaluate((el) => [...el.options].find((x) => x.value && !x.disabled && !/destruct/.test(x.value)).value);
    await t("new-composition-purpose").selectOption(purpose);
    await t("new-composition-create").click();
    key = await page.evaluate(() => Object.keys(localStorage).find((k) => /project\..*\.drafts$/.test(k)));
  }
  await page.locator('[data-testid="version-status"][data-standing="draft"]').waitFor();
  if ((await t("composition-library").getAttribute("data-inspector")) !== "open") await t("toggle-inspector").click();
  await t("tab-examples").click();
  const draft = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data.drafts.at(-1), key);
  const ex = (await draft()).scenarios.find((s) => s.expect === "ok").id;
  await t(`example-${ex}`).click();
  await t("example-editor").waitFor();
  const version = await page.evaluate(() => sessionStorage.getItem("composer.experimental.workspace.a2uiVersion") ?? "0.9.1 (default)");
  const stored = async (f) => (await draft()).scenarios.find((s) => s.id === ex)[f] ?? null;
  const at = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const r = await loc.boundingBox();
    const o = await page.evaluate(() => [screenX + (outerWidth - innerWidth) / 2, screenY + (outerHeight - innerHeight)]);
    return { x: Math.round(o[0] + r.x), y: Math.round(o[1] + r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const xt = (...a) => execFileSync("python3", ["-I", `${D}/xt.py`, ...a.map(String)]);
  const grab = (name) => (sh("import", ["-window", "root", `${shots}/${name}.png`]), `${shots}/${name}.png`);
  // What the page itself saw: trusted presses on a list, and the lists' change events with the value at the event.
  await page.evaluate(() => {
    window.__ev = [];
    document.addEventListener("pointerdown", (e) => e.target.tagName === "SELECT" && window.__ev.push({ type: "pointerdown", trusted: e.isTrusted, pointer: e.pointerType }), true);
    document.addEventListener("change", (e) => e.target.tagName === "SELECT" && window.__ev.push({ type: "change", trusted: e.isTrusted, value: e.target.value }), true);
  });
  let n = 0;
  /** Open `loc`'s list with a real press, optionally turn the wheel `wheel` notches over it, and press a row at `frac` of the list's height. */
  const pick = async (loc, field, frac, wheel = 0, keep = false) => {
    const tag = `${label}-${where}-${a2ui}-${field}-${++n}`;
    const options = await loc.locator("option").evaluateAll((a) => a.map((x) => x.value));
    const was = { shown: await loc.inputValue(), stored: await stored(field) };
    const r = await at(loc);
    xt("move", 5, 995);
    await page.waitForTimeout(250);
    const closed = grab(`${tag}-closed`);
    await page.evaluate(() => void (window.__ev = []));
    xt("click", r.x + r.w / 2, r.y + r.h / 2);
    await page.waitForTimeout(600);
    xt("move", 5, 995);
    await page.waitForTimeout(250);
    const open = grab(`${tag}-open`);
    // The list: what changed on the screen, the field itself left out.
    const box = sh("python3", ["-I", `${D}/diffbox.py`, closed, open, r.x - 3, r.y - 3, r.w + 6, r.h + 6]);
    if (box === "none") {
      await page.keyboard.press("Escape");
      return { field, was, list: "not seen on the screen", events: await page.evaluate(() => window.__ev) };
    }
    const [lx, ly, lw, lh] = box.split(" ").map(Number);
    if (wheel) {
      xt("wheel", lx + lw / 2, ly + lh / 2, wheel);
      await page.waitForTimeout(400);
    }
    const py = Math.round(ly + frac * lh);
    xt("click", lx + lw / 2, py);
    await page.waitForTimeout(1200);
    const events = await page.evaluate(() => window.__ev);
    const chosen = events.filter((e) => e.type === "change").at(-1);
    const out = { field, was, list: { x: lx, y: ly, w: lw, h: lh, opens: ly > r.y ? "below" : "above" }, pressedAt: { x: Math.round(lx + lw / 2), y: py, wheel }, events };
    if (!chosen) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      Object.assign(out, { chosenByPointer: null, note: "the press chose no other row (it fell on the row already chosen, or outside a row)", shownAfter: await loc.inputValue(), storedAfter: await stored(field) });
    } else {
      const shownAfter = await loc.inputValue();
      const storedAfter = await stored(field);
      await page.waitForTimeout(1000);
      const [shownLater, storedLater] = [await loc.inputValue(), await stored(field)];
      Object.assign(out, { chosenByPointer: chosen.value, row: `${options.indexOf(chosen.value) + 1} of ${options.length}`, shownAfter, storedAfter, shownLater, storedLater, kept: shownAfter === chosen.value && storedAfter === (chosen.value || null) && shownLater === chosen.value && storedLater === (chosen.value || null) });
    }
    if (!keep) for (const f of [closed, open]) execFileSync("rm", ["-f", f]);
    return out;
  };
  const out = { build: label, where, a2ui: version, example: ex };
  const state = t("example-state");
  out.stateOptions = await state.locator("option").evaluateAll((a) => a.map((x) => x.value));
  // State: a row low in the list (chosen), a row in its middle (changed, where there are several), its first row (cleared: "Chosen by the data").
  out.state = [await pick(state, "state", 0.92, 0, true)];
  if (out.stateOptions.length > 2) out.state.push(await pick(state, "state", 0.45));
  out.state.push(await pick(state, "state", out.stateOptions.length > 2 ? 0.1 : 0.2));
  // The rule: "It is refused" by a real press, then rows of its list.
  const radio = await at(t("expect-refused"));
  xt("click", radio.x + radio.w / 2, radio.y + radio.h / 2);
  await t("expect-rule").waitFor();
  await page.waitForTimeout(600);
  const rule = t("expect-rule");
  out.ruleOptions = await rule.locator("option").evaluateAll((a) => a.map((x) => x.value));
  out.ruleBefore = await stored("refusedBy");
  out.rule = [await pick(rule, "refusedBy", 0.5, 0, true), await pick(rule, "refusedBy", 0.2), await pick(rule, "refusedBy", 0.97, 40), await pick(rule, "refusedBy", 0.03, -40)];
  // Cleared: "It is shown", by a real press.
  const back = await at(t("expect-shown"));
  xt("click", back.x + back.w / 2, back.y + back.h / 2);
  await page.waitForTimeout(800);
  out.ruleCleared = { stored: await stored("refusedBy"), fieldGone: (await rule.count()) === 0 };
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => {
  console.error(String(e).slice(0, 1500));
  process.exit(1);
});
