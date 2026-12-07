const H = require('./lib.cjs'); const L = require('./l01.cjs');
H.run({ profile: 'default-build', mock: false, wait: 3000, url: 'http://localhost:3518/' }, async s => {
  const p = s.page; const results = [];
  console.log('default build layers today:', (await L.layers(p)).join(' < ')); console.log('IDS', (await s.ids()).slice(0, 30).join(' '));
  await L.run(s, 'default-home', results);
  for (const id of ['nav-library', 'example-open-astryx', 'example-astryx', 'open-example-astryx']) if (await s.T(id).count()) { await s.T(id).first().click(); await p.waitForTimeout(3500); console.log('opened', id, '| ids', (await s.ids()).slice(0, 24).join(' ')); await L.run(s, 'default-after-' + id, results); break; }
  for (const id of ['nav-preview', 'nav-surfaces', 'nav-inventory']) if (await s.T(id).count()) { await s.T(id).first().click(); await p.waitForTimeout(3500); await L.run(s, 'default-' + id, results); }
  for (const r of results) if (r.variant === 'minimal') for (const [sc, ss] of Object.entries(r.samples)) if (sc !== 'shadcn') console.log('  non-shadcn change', r.page, sc, JSON.stringify(ss.slice(0, 2)).slice(0, 400));
});
