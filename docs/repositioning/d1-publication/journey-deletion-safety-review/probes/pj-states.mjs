// Review probe 5: what else a person may do while a question is open, and whether a question can ever act on a journey
// other than the one it names. Each scenario is run on a fresh disposable project and written as one line: what was
// done, what was found, and "ok" when every check of that scenario held.
//   node pj-states.mjs <sizes|->      (RV_BASE, RV_LABEL, RV_OBS, RV_SHOTS)
import { ACTS, CLOSE, DELETE, FIVE, FLOWS_KEY, KEEP, REFUND, SIGNUP, ZED, args, asking, cdpOf, clicks, differing, dims, frames, journeysHeld, launch, note, picture, pick, pressTimes, rect, say, seed, stored } from "./pj-lib.mjs";

const sizes = args(2, ["390x844", "1440x900"]);
const shots = process.env.RV_SHOTS;
const browser = await launch();
let bad = 0, run = 0;
const ids = FIVE.map((f) => f.id);
const centre = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
const title = (page) => page.evaluate(() => document.getElementById("flow-deletion-title")?.textContent ?? null);
const words = (page) => page.evaluate(() => document.getElementById("flow-deletion-words")?.textContent ?? null);
const status = (page) => page.evaluate(() => document.querySelector('[data-testid="preview-flows"] [role="status"]')?.textContent ?? null);
const openEditor = async (page, id, typed) => { await page.locator(`[data-testid="flow-edit-${id}"]`).click(); if (typed !== undefined) await page.locator('[data-testid="flow-name"]').fill(typed); await frames(page); };
const ask = async (page, id) => { await page.locator(DELETE(id)).click(); await frames(page, 3); };
const names = (page) => page.evaluate((k) => Object.fromEntries(JSON.parse(localStorage.getItem(k) ?? "[]").map((f) => [f.id, f.name])), FLOWS_KEY);

for (const size of sizes) {
  const scenario = async (name, body) => {
    const context = await browser.newContext({ viewport: dims(size) });
    const page = await context.newPage();
    await seed(page);
    const o = { probe: "states", size, scenario: name, checks: {} };
    try { await body(page, o); } catch (e) { o.error = String(e).slice(0, 300); }
    o.ok = !o.error && Object.values(o.checks).every((v) => v === true);
    run++; bad += o.ok ? 0 : 1;
    note(o);
    say(`${o.ok ? "ok   " : "NOT OK"} ${size} ${name}${o.ok ? "" : ` ${JSON.stringify(o)}`}`);
    await context.close();
  };

  await scenario("its editor open and unchanged: no warning; something typed: warned; the editor's cancel: the warning goes", async (page, o) => {
    await pick(page, SIGNUP.id); await openEditor(page, SIGNUP.id); await ask(page, SIGNUP.id);
    o.checks.noWarningUnchanged = !(await words(page)).includes("not saved");
    await page.locator('[data-testid="flow-name"]').fill("Sign up, typed");
    await frames(page);
    o.checks.warnedOnceTyped = (await words(page)).includes("Its editor is open, and what you have not saved there goes too.");
    o.checks.stillAsking = (await asking(page)).join() === SIGNUP.id;
    await page.locator('[data-testid="flow-name"]').fill(SIGNUP.name);
    await frames(page);
    o.checks.noWarningWhenTypedBack = !(await words(page)).includes("not saved");
  });

  await scenario("its editor open with something typed: Keep it leaves the editor and what was typed; Delete it closes the editor and deletes that journey only", async (page, o) => {
    const before = await stored(page);
    await pick(page, ZED.id); await openEditor(page, ZED.id, "Zed, typed and not saved"); await ask(page, ZED.id);
    await page.locator(KEEP(ZED.id)).click(); await frames(page);
    o.checks.editorKept = (await page.locator('[data-testid="flow-name"]').inputValue()) === "Zed, typed and not saved";
    o.checks.nothingStored = differing(before, await stored(page)).length === 0;
    await ask(page, ZED.id); await page.locator(ACTS(ZED.id)).click(); await frames(page, 3);
    const held = await journeysHeld(page); o.checks.onlyZedGone = ids.filter((id) => !held.includes(id)).join() === ZED.id; o.checks.editorClosed = (await page.locator('[data-testid="flow-editor"]').count()) === 0;
  });

  await scenario("renamed and saved in its editor while it is asked about: the question names it as it is now, and Delete it deletes that journey", async (page, o) => {
    await pick(page, CLOSE.id); await openEditor(page, CLOSE.id); await ask(page, CLOSE.id);
    o.before = await title(page);
    await page.locator('[data-testid="flow-name"]').fill("Shut the account for good");
    await page.locator('[data-testid="flow-save"]').click(); await frames(page, 4);
    o.after = await title(page);
    o.checks.renamedStored = (await names(page))[CLOSE.id] === "Shut the account for good";
    o.checks.questionStillOpenOrClosedSafely = o.after === null || o.after === "Delete “Shut the account for good”?";
    o.checks.namesItAsNow = o.after === null || o.after.includes("Shut the account for good");
    o.questionOpenAfterRename = o.after !== null;
    if (o.after !== null) {
      if (shots) await picture(page, `${shots}/${size}-renamed.png`, `${size}: renamed and saved while asked about`);
      await page.locator(ACTS(CLOSE.id)).click(); await frames(page, 3);
      const held = await journeysHeld(page);
      o.checks.onlyThatOneGone = ids.filter((id) => !held.includes(id)).join() === CLOSE.id;
      o.status = await status(page);
      o.checks.saysNewName = (o.status ?? "").includes("Shut the account for good");
    }
  });

  for (const by of ["mouse", "keyboard"]) await scenario(`another journey chosen (${by}) while a question is open: the question goes, nothing can act on the first, and a new question names the second`, async (page, o) => {
    const before = await stored(page);
    await pick(page, SIGNUP.id); await ask(page, SIGNUP.id);
    const act = centre(await rect(page, ACTS(SIGNUP.id)));
    if (by === "mouse") await pick(page, ZED.id); else { await page.locator(`[data-testid="flow-${ZED.id}"]`).focus(); await page.keyboard.press("Enter"); }
    await frames(page, 3);
    o.checks.noQuestion = (await asking(page)).length === 0;
    o.checks.noButtonForFirst = (await page.locator(ACTS(SIGNUP.id)).count()) === 0 && (await page.locator(KEEP(SIGNUP.id)).count()) === 0;
    await clicks(page);
    await pressTimes(page, "mouse", act[0], act[1], 4, 40);
    o.reachedWhereDeleteItWas = (await clicks(page)).map((c) => c.c);
    o.checks.nothingStored = differing(before, await stored(page)).length === 0;
    if ((await asking(page)).length) { await page.keyboard.press("Escape"); await frames(page); }
    await pick(page, ZED.id); await ask(page, ZED.id);
    o.checks.namesSecond = (await title(page)) === "Delete “Zed”?";
    o.checks.oneQuestion = (await asking(page)).join() === ZED.id;
    await page.locator(ACTS(ZED.id)).click(); await frames(page, 3);
    const held = await journeysHeld(page);
    o.checks.onlySecondGone = ids.filter((id) => !held.includes(id)).join() === ZED.id;
  });

  await scenario("a surface chosen while a question is open: the journey is kept, said in the question's place; then its editor's save brings the journey back and the question does NOT come back", async (page, o) => {
    await pick(page, SIGNUP.id); await openEditor(page, SIGNUP.id, "Sign up again"); await ask(page, SIGNUP.id);
    const act = centre(await rect(page, ACTS(SIGNUP.id)));
    await page.locator('[data-testid="preview-reference-surfaces"] button, [data-testid="preview-your-surfaces"] button').first().click(); await frames(page, 3);
    o.status = await status(page);
    o.checks.saidKept = (o.status ?? "").includes("is kept");
    o.checks.noQuestion = (await asking(page)).length === 0;
    await clicks(page); await pressTimes(page, "mouse", act[0], act[1], 3, 40);
    o.reachedWhereDeleteItWas = (await clicks(page)).map((c) => c.c);
    o.checks.thoseReachedNothing = o.reachedWhereDeleteItWas.every((c) => c === "-");
    o.checks.allHeld = (await journeysHeld(page)).length === ids.length;
    o.editorStillOpen = (await page.locator('[data-testid="flow-editor"]').count()) > 0;
    if (o.editorStillOpen) {
      await page.locator('[data-testid="flow-save"]').click(); await frames(page, 4);
      o.currentAfterSave = await page.evaluate((q) => !!document.querySelector(q), DELETE(SIGNUP.id));
      o.questionCameBack = (await asking(page)).length > 0;
      o.checks.questionDidNotComeBack = !o.questionCameBack;
      o.checks.stillHeld = (await journeysHeld(page)).length === ids.length;
      if (shots) await picture(page, `${shots}/${size}-surface-then-save.png`, `${size}: asked, a surface chosen, then the editor saved`);
    }
  });

  await scenario("another journey's editor saved while a question is open: the question goes with nothing deleted", async (page, o) => {
    await pick(page, REFUND.id); await openEditor(page, REFUND.id, "Refund, renamed"); await pick(page, ZED.id); await ask(page, ZED.id);
    o.checks.asked = (await asking(page)).join() === ZED.id;
    await page.locator('[data-testid="flow-save"]').click(); await frames(page, 4);
    o.asking = await asking(page);
    o.checks.noQuestionAboutZed = !o.asking.includes(ZED.id);
    o.checks.noQuestionAtAll = o.asking.length === 0;
    o.checks.allHeld = (await journeysHeld(page)).length === ids.length;
    o.checks.renameStored = (await names(page))[REFUND.id] === "Refund, renamed";
    o.status = await status(page);
  });

  await scenario("+ new flow while a question is open: the question goes, nothing deleted", async (page, o) => {
    const before = await stored(page);
    await pick(page, SIGNUP.id); await ask(page, SIGNUP.id);
    await page.locator('[data-testid="new-flow"]').click(); await frames(page, 3);
    o.checks.noQuestion = (await asking(page)).length === 0;
    o.checks.nothingStored = differing(before, await stored(page)).length === 0;
  });

  await scenario("Enter twice, Space twice, Enter then Space, and Enter held for a second on \"delete\": nothing deleted", async (page, o) => {
    const before = await stored(page);
    await pick(page, SIGNUP.id);
    for (const keys of [["Enter", "Enter"], ["Space", "Space"], ["Enter", "Space"], ["Space", "Enter"], ["Enter", "Enter", "Enter", "Enter", "Enter", "Enter"]]) {
      if ((await asking(page)).length) { await page.keyboard.press("Escape"); await frames(page); }
      await page.locator(DELETE(SIGNUP.id)).focus();
      for (const k of keys) await page.keyboard.press(k);
      await frames(page, 2);
    }
    if ((await asking(page)).length) { await page.keyboard.press("Escape"); await frames(page); }
    await page.locator(DELETE(SIGNUP.id)).focus();
    const cdp = await cdpOf(page);
    const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" };
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", ...key });
    for (let i = 0; i < 30; i++) { await page.waitForTimeout(33); await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", autoRepeat: true, ...key }); }
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await frames(page, 3);
    o.checks.nothingStored = differing(before, await stored(page)).length === 0;
    o.checks.allHeld = (await journeysHeld(page)).length === ids.length;
  });

  await scenario("one journey deleted on purpose, then another asked about: the second question names the second, and deletes it alone", async (page, o) => {
    await pick(page, SIGNUP.id); await ask(page, SIGNUP.id); await page.locator(ACTS(SIGNUP.id)).click(); await frames(page, 3);
    o.status = await status(page);
    await pick(page, CLOSE.id); await frames(page);
    o.checks.statusGone = (await status(page)) === null;
    await ask(page, CLOSE.id);
    o.checks.namesSecond = (await title(page)) === "Delete “Close the account”?";
    await page.locator(ACTS(CLOSE.id)).click(); await frames(page, 3);
    const held = await journeysHeld(page);
    o.checks.exactlyTwoGone = ids.filter((id) => !held.includes(id)).join() === [SIGNUP.id, CLOSE.id].join();
  });

  await scenario("Escape with the focus moved to \"Delete it\" and with it in the open editor: the first cancels, the second does not delete", async (page, o) => {
    const before = await stored(page);
    await pick(page, SIGNUP.id); await openEditor(page, SIGNUP.id); await ask(page, SIGNUP.id);
    await page.keyboard.press("Tab"); await page.keyboard.press("Escape"); await frames(page);
    o.checks.escapeOnDeleteItCancels = (await asking(page)).length === 0;
    o.focusAfter = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
    o.checks.focusBack = o.focusAfter === `flow-delete-${SIGNUP.id}`;
    await ask(page, SIGNUP.id);
    await page.locator('[data-testid="flow-name"]').focus(); await page.keyboard.press("Escape"); await frames(page);
    o.questionOpenAfterEscapeInEditor = (await asking(page)).length > 0;
    o.checks.nothingStored = differing(before, await stored(page)).length === 0;
  });
}
say(`${process.env.RV_LABEL}: scenarios ${run}, not ok ${bad}`);
await browser.close();
