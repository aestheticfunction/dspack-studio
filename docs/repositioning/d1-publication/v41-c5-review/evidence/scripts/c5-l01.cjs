// Layer-order experiment: computed styles of every element before and after declaring a layer order first in <head>.
const H = require('./lib.cjs'); const fs = require('fs');
const VARIANTS = { proposed: '@layer reset, astryx, theme, base, components, utilities;', minimal: '@layer properties, theme, reset, astryx-base, utilities;' };
const snap = p => p.evaluate(() => { const out = []; const els = [...document.body.querySelectorAll('*')]; for (const e of els) { const cs = getComputedStyle(e); const o = {}; for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('--')) continue; o[k] = cs.getPropertyValue(k); } const b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after'); o['::before/border'] = b.borderTopWidth + b.borderTopStyle; o['::after/border'] = a.borderTopWidth + a.borderTopStyle; out.push(o); } return out; });
const meta = p => p.evaluate(() => [...document.body.querySelectorAll('*')].map(e => { const ds = e.closest('[data-design-system]'); const path = []; let n = e; for (let i = 0; n && n !== document.body && i < 4; i++, n = n.parentElement) path.unshift(n.tagName.toLowerCase() + (n.getAttribute('data-testid') ? '#' + n.getAttribute('data-testid') : '') + (n.getAttribute('data-slot') ? '~' + n.getAttribute('data-slot') : '')); return { scope: ds ? ds.getAttribute('data-design-system') : 'chrome', path: path.join('>'), cls: (typeof e.className === 'string' ? e.className : '').slice(0, 80), tag: e.tagName.toLowerCase(), role: e.getAttribute('role') }; }));
const layers = p => p.evaluate(() => { const names = []; const walk = rules => { for (const r of rules) { if (r instanceof CSSLayerStatementRule) for (const n of r.nameList) names.includes(n) || names.push(n); else if (r instanceof CSSLayerBlockRule) { names.includes(r.name) || names.push(r.name); } } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} } return names; });
async function run(s, page, results) {
  const p = s.page; await p.waitForTimeout(800); await p.mouse.move(0, 0);
  const m = await meta(p); const base = await snap(p);
  for (const [name, css] of Object.entries(VARIANTS)) {
    await p.evaluate(css => { const st = document.createElement('style'); st.id = 'layer-fix'; st.textContent = css; document.head.insertBefore(st, document.head.firstChild); }, css);
    await p.waitForTimeout(400);
    const after = await snap(p); const order = await layers(p);
    const by = {}; const samples = {};
    if (after.length !== base.length) { console.log(page, name, 'element count changed', base.length, after.length); }
    else for (let i = 0; i < base.length; i++) { const ch = Object.keys(base[i]).filter(k => base[i][k] !== after[i][k]); if (!ch.length) continue; const sc = m[i].scope; by[sc] = (by[sc] || 0) + 1; (samples[sc] = samples[sc] || []).length < 6 && samples[sc].push({ el: m[i].path, cls: m[i].cls, changed: ch.slice(0, 6).map(k => `${k}: ${String(base[i][k]).slice(0, 40)} -> ${String(after[i][k]).slice(0, 40)}`) }); }
    results.push({ page, variant: name, order, elements: base.length, changedBy: by, samples });
    console.log(page.padEnd(34), name.padEnd(9), 'elements', base.length, 'changed', JSON.stringify(by), '| layer order:', order.join(' < '));
    if (process.env.SHOT && name === 'minimal') await s.shot('l01-' + page + '-after-' + name);
    await p.evaluate(() => document.getElementById('layer-fix').remove()); await p.waitForTimeout(300);
    const back = await snap(p); let drift = 0; for (let i = 0; i < base.length && i < back.length; i++) if (JSON.stringify(base[i]) !== JSON.stringify(back[i])) drift++; if (drift) console.log('   (baseline drift after removing:', drift, ')');
  }
  if (process.env.SHOT) await s.shot('l01-' + page + '-before');
}
module.exports = { run, layers };
if (require.main === module) (async () => {
  const results = [];
  await H.run({ profile: 'form-after', mock: false, wait: 3000 }, async s => {
    const p = s.page; console.log('layers today:', (await layers(p)).join(' < '));
    await s.T('nav-projects').click(); await p.waitForTimeout(3500); await run(s, 'projects-with-project', results);
    await s.T('project-open-' + (await H.projects(p))[0].id).click(); await p.waitForTimeout(3000); await run(s, 'build-first-shadcn', results);
    await s.T('nav-compositions').click(); await p.waitForTimeout(3000); if (await s.T('composition-gallery').count()) { await run(s, 'gallery-shadcn', results); await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(3000); }
    await run(s, 'composition-canvas-shadcn', results);
    await s.T('nav-design-system').click(); await p.waitForTimeout(2500); await run(s, 'design-system-catalog', results);
    await s.T('nav-settings').click(); await p.waitForTimeout(1500); await run(s, 'settings', results);
    await s.T('nav-projects').click(); await s.T('nav-library').click(); await p.waitForTimeout(4000); if (!(await s.T('composition-gallery').count())) { await s.T('gallery-open').click(); await p.waitForTimeout(3500); } await run(s, 'gallery-sample-astryx', results);
    await p.locator('[data-testid^="gallery-open-"]').first().click(); await p.waitForTimeout(3500); await run(s, 'composition-canvas-astryx', results);
    for (const seg of ['seg-playground', 'seg-agents']) if (await s.T(seg).count()) { await s.T(seg).click(); await p.waitForTimeout(3500); await run(s, seg, results); }
  });
  fs.writeFileSync(H.S + '/layer-experiment-exp.json', JSON.stringify(results, null, 1));
})();
