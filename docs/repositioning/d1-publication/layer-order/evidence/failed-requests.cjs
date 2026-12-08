const { chromium } = require(require("module").createRequire(process.cwd() + "/package.json").resolve("@playwright/test"));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const failed = [];
  p.on("requestfailed", (r) => failed.push(`${r.url().replace(/\?.*/, "")} ${r.failure()?.errorText}`));
  await p.goto("https://composer.aesthetic-function.com/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2000); console.log(failed.join("\n") || "none"); await b.close();
})();
