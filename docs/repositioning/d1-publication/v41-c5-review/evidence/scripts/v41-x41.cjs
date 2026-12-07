const H = require('./lib.cjs'); const fs = require('fs');
const AXE = '/home/user/dspack-studio/node_modules/.pnpm/axe-core@4.12.1/node_modules/axe-core/axe.min.js';
const AP = process.env.AP || 'default'; const out = [];
const scan = async (s, name) => { await s.page.addScriptTag({ path: AXE }); const r = await s.page.evaluate(async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }); return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, first: v.nodes.slice(0, 3).map(n => n.target.join(' ').slice(0, 90) + ' :: ' + (n.failureSummary || '').replace(/\s+/g, ' ').slice(0, 160)) })); }); out.push({ ap: AP, name, w: s.page.viewportSize().width, v: r }); console.log(AP, name, s.page.viewportSize().width, r.length ? JSON.stringify(r) : 'clean'); };
const heads = s => s.page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4')].filter(e => e.getClientRects().length && !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')).map(e => e.tagName + ':' + e.innerText.slice(0, 30)).join(' | '));
(async () => {
  // fresh profile: Projects first visit
  await H.run({ profile: 'axe-fresh-' + AP, mock: false, wait: 3000 }, async s => {
    const p = s.page;
    await s.T('nav-settings').click(); await s.T('theme-' + AP).click(); await p.waitForTimeout(600); await s.T('nav-projects').click(); await p.waitForTimeout(3000);
    for (const [w, h] of [[1440, 900], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(800); await scan(s, 'projects-first'); if (w === 1440) console.log('HEADS', await heads(s)); await s.shot(`x41-projects-first-${AP}-${w}`); }
    await p.setViewportSize({ width: 1440, height: 900 });
    await s.T('start-shadcn').click(); await s.T('new-project-name').fill('Benefits enrollment'); await s.T('new-project-create').click(); await s.T('build-home').waitFor(); await p.waitForTimeout(3500);
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(800);
      await s.T('nav-build').click(); await p.waitForTimeout(600);
      if (await s.T('build-show-starters').count()) { /* active */ } else { await scan(s, 'build-first'); if (w === 1440) { console.log('HEADS build', await heads(s)); console.log('THUMB', JSON.stringify(await p.evaluate(() => { const e = document.querySelector('[data-testid^="starter-thumb-"]'); return { inert: e.hasAttribute('inert') || !!e.closest('[inert]'), hidden: e.getAttribute('aria-hidden') || (e.closest('[aria-hidden]') || {}).ariaHidden }; }))); } await s.shot(`x41-build-first-${AP}-${w}`); }
      if (w === 1440) { await p.locator('[data-testid^="starter-ex."]').first().click(); await p.waitForTimeout(4500); }
      await scan(s, 'build-result'); await s.shot(`x41-build-result-${AP}-${w}`);
      await s.T('nav-compositions').click(); await p.waitForTimeout(2000); await scan(s, 'compositions-empty'); await s.shot(`x41-compositions-empty-${AP}-${w}`);
      await s.T('nav-projects').click(); await p.waitForTimeout(3000); await scan(s, 'projects-with-project'); await s.shot(`x41-projects-with-project-${AP}-${w}`);
      await s.T('project-open-' + (await H.projects(p))[0].id).click(); await p.waitForTimeout(1500);
    }
  });
  fs.writeFileSync(H.S + '/grid/axe-' + AP + '.json', JSON.stringify(out, null, 1));
})();
