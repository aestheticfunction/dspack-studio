// The defect as it stands: delete pressed ONCE, by mouse, tap, Enter and Space, at each size; what is stored before and after, byte for byte; what further presses at the
// same place then reach; and whether an open editor with unsaved changes goes too. Usage: node baseline.mjs [sizes]
import * as L from "./lib.mjs";
const sizes = (process.argv[2] ?? "280x653,390x844,768x1024,844x390,1440x900").split(",");
const b = await L.launch(); let gone = 0, tried = 0;
await Promise.all(sizes.map(async (size) => {
  for (const how of ["mouse", "tap", "Enter", "Space"]) {
    const page = await L.open(b, size, { touch: true, reducedMotion: "reduce" });
    await L.pick(page, "flow.checkout");
    await page.getByTestId("flow-edit-flow.checkout").click(); await page.getByTestId("flow-step-title-0").fill("Typed and not saved");
    const at = page.locator(L.DELETE("flow.checkout")); await at.scrollIntoViewIfNeeded(); await L.frames(page);
    const before = JSON.parse(await L.stored(page)), p = await L.box(page, L.DELETE("flow.checkout"));
    const [x, y] = [(p.left + p.right) / 2, (p.top + p.bottom) / 2];
    await page.evaluate(() => { window.__c = []; document.addEventListener("click", (e) => window.__c.push(e.target.closest("button,a,input,select")?.getAttribute("data-testid") ?? null), true); });
    const press = async () => (how === "mouse" ? page.mouse.click(x, y) : how === "tap" ? L.tap(page, x, y) : page.keyboard.press(how));
    if (how === "Enter" || how === "Space") await at.focus();
    await press(); await page.waitForTimeout(50);
    const one = await L.held(page), after = JSON.parse(await L.stored(page));
    const changed = after.filter(([k, v]) => (before.find(([q]) => q === k) ?? [])[1] !== v).map(([k]) => k), lost = before.filter(([k]) => !after.some(([q]) => q === k)).map(([k]) => k);
    const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? document.activeElement?.tagName), editor = await page.getByTestId("flow-editor").count();
    for (let i = 0; i < 4; i++) { await press(); await page.waitForTimeout(60); }
    tried++; if (!one.includes("flow.checkout")) gone++;
    console.log(JSON.stringify({ size, how, afterOnePress: one, keysChanged: changed, keysLost: lost, editorWithUnsavedChanges: editor ? "still open" : "closed, its changes lost", focus, afterFive: (await L.held(page)).length, reached: await page.evaluate(() => window.__c) }));
    await page.context().close();
  }
}));
console.log(`TOTAL ${L.BASE}: deleted by one press in ${gone} of ${tried}`);
await b.close();
