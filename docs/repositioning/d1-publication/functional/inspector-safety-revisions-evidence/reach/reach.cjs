// Evidence only: no application code. How far from a button a tap on empty space still clicks it, by contact radius, sideways, above/below and diagonally.
const { chromium } = require("/home/user/dspack-studio/node_modules/@playwright/test");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  const c = await b.newContext({ hasTouch: true, viewport: { width: 640, height: 640 } }); const p = await c.newPage(); const cdp = await c.newCDPSession(p);
  await p.setContent('<body style="margin:0"><button id=b style="position:absolute;left:250px;top:300px;width:140px;height:44px;margin:0">x</button><script>window.n=0;b.onclick=()=>window.n++</script>');
  const tap = async (x, y, r) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: r, radiusY: r, force: 1, id: 1 }] }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const got = async (x, y, r) => { await p.evaluate(() => (window.n = 0)); if (r === "playwright") await p.touchscreen.tap(x, y); else await tap(x, y, r); await p.waitForTimeout(25); return p.evaluate(() => window.n > 0); };
  const at = { right: (d) => [390 + d, 322], left: (d) => [250 - d, 322], below: (d) => [320, 344 + d], above: (d) => [320, 300 - d], "diagonal (both axes)": (d) => [390 + d, 344 + d] };
  console.log("chromium", b.version(), "- furthest whole px at which the button is still clicked");
  for (const r of ["playwright", 1, 5, 8, 10, 12, 16, 20, 24, 32, 48]) { const row = {}; for (const [k, f] of Object.entries(at)) { let far = 0; for (let d = 1; d <= 34; d++) if (await got(...f(d), r)) far = d; row[k] = far; } console.log(String(r).padEnd(11), JSON.stringify(row)); }
  await b.close();
})();
