const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("http://localhost:3311/");
  await page.getByTestId("scenario-project-deletion").click();
  const order = () => page.evaluate(() => {
    const names = [];
    const add = (n) => names.includes(n) || names.push(n);
    for (const sheet of [...document.styleSheets]) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const r of [...rules]) {
        if (r instanceof CSSLayerStatementRule) r.nameList.forEach(add);
        else if (r instanceof CSSLayerBlockRule && r.name) add(r.name);
      }
    }
    return names;
  });
  console.log("apps/web layer order (first declaration):", JSON.stringify(await order()));
  const statement = await page.evaluate(() => [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r instanceof CSSLayerStatementRule && r.nameList.join(",") === "properties,theme,reset,astryx-base,utilities"); } catch { return false; } }));
  console.log("apps/web carries Composer's layer statement:", statement);
  await page.getByTestId("view-canvas").click();
  await page.getByTestId("design-system-shadcn").click();
  await page.getByTestId("view-replay").click();
  const scoped = page.locator("section[data-canvas][data-design-system=shadcn]");
  await scoped.waitFor();
  await page.getByTestId("scrubber").focus();
  await page.keyboard.press("End");
  await scoped.locator("button").first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  const read = (sel, props) => page.locator(sel).first().evaluate((e, props) => { const cs = getComputedStyle(e); return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])); }, props);
  const btns = await scoped.locator("button").evaluateAll((els) => els.map((e) => `${(e.textContent || "").trim().slice(0, 30)} | ${e.className.slice(0, 80)}`));
  console.log("shadcn canvas buttons:", JSON.stringify(btns, null, 1));
  console.log("first button:", JSON.stringify(await read("section[data-canvas][data-design-system=shadcn] button", ["padding-top", "padding-left", "font-size", "line-height", "font-weight", "border-top-width", "background-color", "height"])));
  const inputs = await scoped.locator("input").count();
  if (inputs) console.log("first input:", JSON.stringify(await read("section[data-canvas][data-design-system=shadcn] input", ["padding-top", "padding-left", "font-size", "line-height", "border-top-width", "border-top-style", "height"])));
  // Which layer wins for the button's padding: compare against Composer's previous order declared first.
  const diff = await page.evaluate(async () => {
    const snap = () => [...document.querySelectorAll('[data-design-system="shadcn"] *')].map((e) => { const cs = getComputedStyle(e); const o = []; for (let i = 0; i < cs.length; i++) if (!cs[i].startsWith("--")) o.push(cs[i] + ":" + cs.getPropertyValue(cs[i])); return o.join(";"); });
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const a = snap();
    const st = document.createElement("style");
    st.textContent = "@layer properties, theme, reset, astryx-base, utilities;";
    document.head.insertBefore(st, document.head.firstChild);
    await frame();
    const b = snap();
    st.remove();
    return { elements: a.length, changedUnderComposersStatement: a.filter((x, i) => x !== b[i]).length };
  });
  console.log("apps/web shadcn canvas under Composer's corrected statement declared first:", JSON.stringify(diff));
  await scoped.screenshot({ path: process.argv[2] });
  await browser.close();
})();
