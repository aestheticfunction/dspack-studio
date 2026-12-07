const H = require('./lib.cjs');
const DERIVED = /^(block-size|inline-size|height|width|perspective-origin|transform-origin|grid-template|inset|top|left|right|bottom|min-|max-|column-rule|outline-color|text-decoration-color|text-emphasis-color|caret-color|-webkit-text|border-.*-color$|column-|scroll|x$|y$|r$|cx|cy)/;
const snap = p => p.evaluate(() => [...document.querySelectorAll('[data-design-system="shadcn"] *')].map(e => { const cs = getComputedStyle(e); const o = { __tag: e.tagName.toLowerCase(), __cls: typeof e.className === 'string' ? e.className : '' }; for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (!k.startsWith('--')) o[k] = cs.getPropertyValue(k); } return o; }));
const agg = (a, b) => { const by = {}; for (let i = 0; i < a.length; i++) for (const k of Object.keys(a[i])) { if (k.startsWith('__') || a[i][k] === b[i][k] || DERIVED.test(k)) continue; const key = a[i].__tag + ' ' + k; (by[key] = by[key] || { n: 0, ex: `${a[i][k].slice(0, 34)} -> ${b[i][k].slice(0, 34)}`, cls: a[i].__cls.slice(0, 50) }).n++; } return by; };
H.run({ profile: 'form-after', mock: false, wait: 3000 }, async s => {
  const p = s.page;
  await s.T('project-open-' + (await H.projects(p))[0].id).click().catch(() => {}); await s.T('nav-build').click(); await p.waitForTimeout(3000);
  if (await s.T('build-show-starters').count()) { await s.T('build-show-starters').click(); await p.waitForTimeout(500); }
  await s.T('starter-ex.expense-report-form').click(); await p.waitForTimeout(5000);
  const canvas = p.locator('[data-testid^="build-canvas-"]').first(); await canvas.scrollIntoViewIfNeeded(); await p.mouse.move(0, 0);
  // restrict to the newest result's canvas
  const a = await snap(p);
  await canvas.screenshot({ path: H.SH + 'l02-expense-report-before.jpg', type: 'jpeg', quality: 85 });
  await p.evaluate(() => { const st = document.createElement('style'); st.id = 'layer-fix'; st.textContent = '@layer properties, theme, reset, astryx-base, utilities;'; document.head.insertBefore(st, document.head.firstChild); }); await p.waitForTimeout(500);
  const b = await snap(p);
  await canvas.screenshot({ path: H.SH + 'l02-expense-report-after-layer-order.jpg', type: 'jpeg', quality: 85 });
  const by = agg(a, b); const rows = Object.entries(by).sort((x, y) => y[1].n - x[1].n);
  console.log('shadcn elements', a.length, '| distinct (tag, property) changes', rows.length);
  for (const [k, v] of rows.slice(0, 60)) console.log(String(v.n).padStart(4), k.padEnd(36), v.ex, '|', v.cls);
  // any change to sf: (new package) elements?
  let sf = 0; for (let i = 0; i < a.length; i++) if (/sf:/.test(a[i].__cls)) for (const k of Object.keys(a[i])) if (!k.startsWith('__') && a[i][k] !== b[i][k] && !DERIVED.test(k)) { sf++; break; } console.log('sf-prefixed elements changed on this page:', sf);
});
