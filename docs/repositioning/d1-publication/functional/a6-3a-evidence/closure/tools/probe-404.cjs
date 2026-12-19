// Read-only: load production's first page in a fresh context, as the smoke spec does, and list every response >= 400,
// every failed request and every console error with its location.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (let i = 0; i < 2; i++) {
    const ctx = await b.newContext({ reducedMotion: "reduce" }); const p = await ctx.newPage();
    p.on("response", (r) => r.status() >= 400 && console.log("response", r.status(), r.request().resourceType(), r.url()));
    p.on("requestfailed", (r) => console.log("requestfailed", r.url(), r.failure()?.errorText));
    p.on("console", (m) => m.type() === "error" && console.log("console", m.text(), JSON.stringify(m.location())));
    await p.goto("https://composer.aesthetic-function.com/"); await p.getByTestId("projects-empty").waitFor(); await p.waitForTimeout(2000);
    console.log("-- load", i + 1, "done"); await ctx.close();
  }
  await b.close();
})();
