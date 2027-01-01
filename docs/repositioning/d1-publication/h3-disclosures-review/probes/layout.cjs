// The draft's button bar on narrow windows, by touch and by keyboard, in the redesigned artifact served locally.
// The hosted model is a stub. For each size: where the bar is, whether its controls can be reached and pressed, whether
// anything that takes focus is hidden, and whether a hurried press on Discard can confirm it.
//   node layout.cjs <composer url>      (from the repository root)
const { readFileSync, mkdirSync } = require("node:fs");
const { chromium } = require(require.resolve("@playwright/test", { paths: [process.cwd()] }));
const surface = JSON.parse(readFileSync("packages/contracts/shadcn-v3.dspack.json", "utf8")).examples.find((e) => e.id === "ex.expense-report-form").surface;
const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const call = { inputTokens: 1, outputTokens: 1, durationMs: 1, outcome: "ok", model: "m" };
let bad = 0;
const say = (ok, what) => { if (!ok) bad++; console.log(`   ${ok ? "ok  " : "FAIL"} ${what}`); };
async function draft(browser, size) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true, reducedMotion: "reduce", baseURL: process.argv[2], deviceScaleFactor: shots ? 2 : 1 });
  const page = await context.newPage();
  page.asked = [];
  await page.route("**/api/**", (r) => r.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
  await page.route("**/api/models", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ models: ["scripted", "hosted-ai"], hosted: { available: true, model: "x", label: "Claude Haiku 4.5", until: Date.now() + 3.6e6 } }) }));
  await page.route("**/api/propose", (r) => {
    const posted = JSON.parse(r.request().postData()); page.asked.push(posted);
    const json = "$defs" in (posted.jsonSchema ?? {}) ? surface : { intent: "structured-input", restated: "An expense report form.", feasible: true, reason: "fits" };
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ json, raw: "", model: "m", usage: null, calls: [call] }) });
  });
  await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  await page.goto("/");
  await page.locator('[data-testid="app-bar"][data-settled="true"]').waitFor();
  await page.getByTestId("new-project-open").click(); await page.getByTestId("new-project-name").fill("P"); await page.getByTestId("new-source-shadcn").click(); await page.getByTestId("new-project-create").click();
  await page.getByTestId("bw-new").click(); await page.getByTestId("build-kind-screen").click(); await page.getByTestId("build-prompt").fill("a form to submit an expense report for approval"); await page.getByTestId("build-run").click();
  await page.locator('[data-testid="build-turn-1"][data-state="passed"]').waitFor();
  await page.setViewportSize(size);
  await page.getByTestId("toast").waitFor({ state: "detached", timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  return { page, context };
}
const top = (page, id) => page.evaluate((id) => { const el = document.querySelector(`[data-testid="${id}"]`); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { inView: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth, onTop: !!hit && el.contains(hit), h: Math.round(r.height), w: Math.round(r.width), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
const position = (page) => page.getByTestId("bw-keep").evaluate((el) => ({ p: getComputedStyle(el).position, h: Math.round(el.getBoundingClientRect().height), share: Math.round((100 * el.getBoundingClientRect().height) / innerHeight) }));
const CONTROLS = ["bw-try-again", "bw-draft-discard", "build-accept-1"];
(async () => {
  const browser = await chromium.launch();
  await Promise.all(JSON.parse(process.env.SIZES ?? "[[390,667],[320,720],[390,844]]").map(async ([width, height]) => {
    const size = { width, height }, lines = [];
    const note = (ok, what) => { if (!ok) bad++; lines.push(`   ${ok ? "ok  " : "FAIL"} ${what}`); };
    const { page, context } = await draft(browser, size);
    const was = await position(page);
    lines.push(`\n${width} x ${height}: the bar is ${was.p}, ${was.h} px tall (${was.share}% of the height)`);
    if (shots) await page.screenshot({ path: `${shots}/${width}x${height}-1-opened.png` });
    note((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, "no sideways scroll");
    // By keyboard: Tab through the whole page. Nothing that takes focus is wholly under the bar, or off the screen.
    await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur?.(); });
    const seen = new Map(); const hidden = [];
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const el = document.activeElement; if (!el || el === document.body) return null;
        const r = el.getBoundingClientRect(); let some = false, bar = false;
        for (let a = 1; a < 8; a++) for (let b = 1; b < 8; b++) { const x = r.left + (r.width * a) / 8, y = r.top + (r.height * b) / 8; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const h = document.elementFromPoint(x, y); if (h && (el.contains(h) || h.contains(el) && !h.closest('[data-testid="bw-keep"]'))) some = true; if (h?.closest('[data-testid="bw-keep"]') && !el.closest('[data-testid="bw-keep"]')) bar = true; }
        el.__n ??= (window.__n = (window.__n ?? 0) + 1);
        return { key: el.__n, name: el.getAttribute("data-testid") || el.getAttribute("aria-label") || el.textContent.trim().slice(0, 30) || el.tagName, some, bar };
      });
      if (!f) continue;
      if (seen.has(f.key)) break;
      seen.set(f.key, f); if (!f.some) hidden.push(f.name + (f.bar ? " (under the bar)" : ""));
    }
    note(hidden.length === 0, `keyboard: ${seen.size} stops, wholly hidden when focused: ${hidden.join(", ") || "none"}`);
    const names = [...seen.values()].map((f) => f.name);
    note(CONTROLS.every((c) => names.includes(c)), `keyboard reaches ${CONTROLS.filter((c) => names.includes(c)).join(", ")}`);
    // By scrolling to the end: every control whole, on top, and a target of 24 px or more; the words with them.
    await page.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur?.(); });
    const atTop = (await Promise.all(CONTROLS.map((c) => top(page, c)))).every((t) => t.inView && t.onTop);
    lines.push(`        without scrolling, the controls are ${atTop ? "on screen" : "below the screen"}`);
    await page.mouse.move(width / 2, height / 2); for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400); await page.waitForTimeout(300);
    for (const c of [...CONTROLS, "follow-sends"]) { const t = await top(page, c); note(t.inView && t.onTop && (c === "follow-sends" || t.h >= 24), `scrolled to the end: ${c} is whole and uncovered (${t.w} x ${t.h})`); }
    if (shots) await page.screenshot({ path: `${shots}/${width}x${height}-2-end.png` });
    // Discard: where the finger is, what the question puts there, and six hurried taps.
    const at = await top(page, "bw-draft-discard");
    const yBefore = await page.getByTestId("bw-keep").evaluate((el) => Math.round(el.getBoundingClientRect().bottom));
    await page.touchscreen.tap(at.x, at.y); await page.getByTestId("bw-draft-discard-question").waitFor();
    await page.waitForTimeout(700);
    const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("data-testid") ?? "no button", [at.x, at.y]);
    const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName);
    note(under !== "bw-draft-discard-confirm", `after one tap, under the finger: ${under}; focus on: ${focus}`);
    const now = await position(page); note(now.p === was.p, `the bar stays ${now.p} while it asks (foot ${yBefore} -> ${await page.getByTestId("bw-keep").evaluate((el) => Math.round(el.getBoundingClientRect().bottom))})`);
    for (const c of ["bw-draft-discard-confirm", "bw-draft-discard-keep"]) { const t = await top(page, c); note(t.inView && t.onTop, `the question's ${c} is whole and uncovered without scrolling (${t.w} x ${t.h})`); }
    if (shots) await page.screenshot({ path: `${shots}/${width}x${height}-3-question.png` });
    await page.keyboard.press("Escape"); await page.getByTestId("follow-sends").waitFor(); await page.waitForTimeout(300);
    note((await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))) === "bw-draft-discard", "Escape cancels, and focus is back on Discard");
    note((await position(page)).p === was.p, "and the bar is as it was");
    const again = await top(page, "bw-draft-discard");
    for (let i = 0; i < 6; i++) await page.touchscreen.tap(again.x, again.y);
    await page.waitForTimeout(600);
    note((await page.getByTestId("build-turn-1").count()) === 1, `six hurried taps on Discard: the draft is still there`);
    const open = await page.getByTestId("bw-draft-discard-question").count(); if (open) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); }
    await page.getByTestId("bw-draft-discard").focus(); for (let i = 0; i < 6; i++) await page.keyboard.press("Enter"); await page.waitForTimeout(600);
    note((await page.getByTestId("build-turn-1").count()) === 1, `six hurried Enters on Discard: the draft is still there`);
    if (await page.getByTestId("bw-draft-discard-question").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); }
    note(page.asked.length === 2, `nothing was sent by any of this (${page.asked.length} requests, both the draft's own)`);
    // A turned or resized window while the question is open, and back.
    await page.getByTestId("bw-draft-discard").click(); await page.setViewportSize({ width, height: height === 667 ? 844 : 667 }); await page.waitForTimeout(200); await page.setViewportSize(size); await page.waitForTimeout(300);
    note((await position(page)).p === was.p, "resized and back with the question open: the bar is as it was"); await page.getByTestId("bw-draft-discard-keep").click();
    // And it works: Keep keeps.
    await page.getByTestId("build-accept-1").scrollIntoViewIfNeeded(); const k = await top(page, "build-accept-1"); await page.touchscreen.tap(k.x, k.y);
    await page.waitForTimeout(1200); note((await page.getByTestId("build-turn-1").count()) === 0, "Keep screen, tapped, keeps the draft");
    await context.close(); console.log(lines.join("\n"));
  }));
  await browser.close(); console.log(`\n${bad} failed`);
})().catch((e) => { console.error(e); process.exit(1); });
