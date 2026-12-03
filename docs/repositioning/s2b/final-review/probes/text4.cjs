const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 900 } });
  for (const f of fs.readdirSync(__dirname).filter((x) => x.endsWith(".html")).sort()) {
    await p.goto("file://" + __dirname + "/" + f);
    const text = await p.evaluate(() => document.body.innerText.replace(/\n+/g, " | "));
    const hidden = await p.evaluate(() => [...document.querySelectorAll("[placeholder],[aria-hidden=true],[hidden]")].map((e) => e.tagName + ":" + (e.getAttribute("placeholder") ?? e.textContent)).join(" || "));
    console.log(f.replace(".html", "") + "\n  VISIBLE: " + text + (hidden ? "\n  NOT IN VISIBLE TEXT: " + hidden : ""));
    
  }
  await b.close();
})();
