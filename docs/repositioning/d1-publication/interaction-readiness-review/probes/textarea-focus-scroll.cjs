// Interaction-readiness review only. A page of this review's own (no Composer code): a scroller with
// scroll-padding-bottom and a sticky bar at its foot, as the inspector has at the head, and three controls below the
// fold. The panel is placed so that the target's top stands a given distance above the line the padding keeps clear
// (the bar's top less 8 px), focus is put on the control above without scrolling, and Tab is pressed. What does
// Chromium scroll into view when focus arrives: the control's box, or only its caret?
// Usage: node textarea-focus-scroll.cjs   (the container's own Playwright and Chromium)
const { chromium } = require("playwright");

const page_html = (kind, caret) => `<!doctype html><meta charset=utf-8>
<style>
  body { margin: 0 }
  #panel { height: 600px; overflow: auto; position: relative; scroll-padding-bottom: 77px; padding: 16px 16px 14px }
  .fill { height: 520px }
  label { display: block; margin: 12px 0 }
  input, textarea, button { display: block; width: 300px; font: 16px/1.4 sans-serif; padding: 10px; box-sizing: border-box }
  textarea { height: 83px }
  #bar { position: sticky; bottom: -14px; height: 69px; margin: 16px -16px -14px; background: #ddd }
  .tail { height: 900px }
</style>
<div id=panel>
  <div class=fill></div>
  <label>Before <input id=before></label>
  <label>Target ${kind === "textarea" ? `<textarea id=target>one\ntwo\nthree</textarea>` : kind === "input" ? `<input id=target value="one">` : `<button id=target style="height:83px">one</button>`}</label>
  <div class=tail></div>
  <div id=bar>bar</div>
</div>
<script>
  const t = document.getElementById("target");
  if (${JSON.stringify(caret)} !== "default" && t.setSelectionRange) { const at = ${JSON.stringify(caret)} === "start" ? 0 : t.value.length; t.setSelectionRange(at, at); }
</script>`;

(async () => {
  const browser = await chromium.launch();
  console.log(`Chromium ${browser.version()}`);
  console.log("The panel is 600 px high; the bar's top is at 561 and the line kept clear at 523 (padding 77 px). The target is 83 px high");
  console.log("(an input 47 px). 'above' is how far the target's top is above that line when Tab is pressed.\n");
  console.log("kind      caret    above | after Tab: top..bottom | px of the target under the bar | scrolled by");
  for (const [kind, caret] of [["input", "default"], ["button", "default"], ["textarea", "default"], ["textarea", "start"], ["textarea", "end"]])
    for (const above of [60, 30, 10, -10, -30, -60]) {
      const page = await browser.newPage({ viewport: { width: 400, height: 600 } });
      await page.setContent(page_html(kind, caret));
      await page.evaluate((k) => {
        const panel = document.getElementById("panel");
        const t = document.getElementById("target");
        panel.scrollTop = 0;
        panel.scrollTop = Math.round(t.getBoundingClientRect().top - (523 - k));
        document.getElementById("before").focus({ preventScroll: true });
      }, above);
      const read = () => page.evaluate(() => {
        const r = document.getElementById("target").getBoundingClientRect();
        const b = document.getElementById("bar").getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), bar: Math.round(b.top), scrollTop: document.getElementById("panel").scrollTop, active: document.activeElement.id };
      });
      const before = await read();
      await page.keyboard.press("Tab");
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const after = await read();
      if (before.active !== "before" || after.active !== "target" || after.bar !== 561) throw new Error(`set-up: ${JSON.stringify({ before, after })}`);
      const under = Math.max(0, after.bottom - Math.max(after.top, after.bar));
      console.log(`${kind.padEnd(9)} ${caret.padEnd(8)} ${String(523 - before.top).padStart(5)} | ${String(after.top).padStart(4)}..${String(after.bottom).padEnd(4)} | ${String(under).padStart(3)} | ${after.scrollTop - before.scrollTop}`);
      await page.close();
    }
  await browser.close();
})();
