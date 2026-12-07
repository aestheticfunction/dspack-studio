const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent(`<style>.c::before{content:"!";content:"!" / "";}.d::before{content:"!";}</style><p><span class="c">v1 · Asks for a private value</span></p><p><span class="d">v1 · Asks for a private value</span></p>`);
  for (const sel of [".c", ".d"]) {
    console.log(sel, JSON.stringify(await p.locator(sel).ariaSnapshot()), JSON.stringify(await p.locator(sel).locator("..").ariaSnapshot()));
  }
  const cdp = await p.context().newCDPSession(p);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  console.log(nodes.filter(n => n.role?.value === "StaticText" || n.role?.value==="paragraph").map(n => `${n.role.value}:${n.name?.value}`).join(" | "));
  await b.close();
})();
