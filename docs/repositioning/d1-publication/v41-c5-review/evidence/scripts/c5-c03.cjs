const H = require('./lib.cjs');
H.run({ profile: 'form-after', mock: false, wait: 3000 }, async s => {
  const p = s.page;
  await s.T('project-open-' + (await H.projects(p))[0].id).click().catch(() => {}); await s.T('nav-compositions').click(); await p.waitForTimeout(2500);
  if (await s.T('composition-gallery').count()) { await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(2500); }
  const canvas = p.locator('[data-project-canvas="composer"]').first();
  // select tool on a shown control
  const sm = s.T('select-mode'); console.log('select-mode disabled:', await sm.isDisabled(), await sm.getAttribute('title'));
  if (!(await sm.isDisabled())) { await sm.click(); await p.waitForTimeout(400); await canvas.getByRole('switch').click({ force: true }); await p.waitForTimeout(500); console.log('SELECT TOOL ->', await s.txt('[data-testid="stage-line"]', 200), '| note:', (await s.T('action-note').count()) ? await s.txt('[data-testid="action-note"]', 160) : 'none'); await s.shot('c03-select-tool-on-switch-1440'); await sm.click(); await p.waitForTimeout(300); }
  // gallery thumbnail
  await s.T('gallery-open').click(); await p.waitForTimeout(3500);
  console.log('THUMB', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('[data-testid="gallery-thumb-notification-settings"]'); const ctrls = [...t.querySelectorAll('select,textarea,button,[role=switch],[role=checkbox],input')]; return { state: t.getAttribute('data-state'), inert: t.hasAttribute('inert'), hidden: t.getAttribute('aria-hidden'), controls: ctrls.length, anyFocusable: ctrls.some(c => { c.focus(); return document.activeElement === c; }), wire: !!document.querySelector('[data-testid="gallery-wireframe-notification-settings"]'), note: !!document.querySelector('[data-testid="action-note"]') }; })));
  // click in the thumbnail: opens the composition (card button), no note
  // Build: do results draw the new controls?
  await s.T('nav-build').click(); await p.waitForTimeout(3000);
  const st = p.locator('[data-testid="starter-thumb-ex.notification-preferences"]');
  console.log('BUILD starter thumb', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('[data-testid="starter-thumb-ex.notification-preferences"]'); return t ? { switches: t.querySelectorAll('[role=switch]').length, sf: t.querySelectorAll('[class*="sf:"]').length, text: t.innerText.replace(/\n+/g, ' ').slice(0, 160) } : null; })));
  await s.shot('c03-build-first-shadcn-1440');
  if (await s.T('build-show-starters').count()) { await s.T('build-show-starters').click(); await p.waitForTimeout(500); }
  await s.T('starter-ex.notification-preferences').click(); await p.waitForTimeout(5000);
  console.log('BUILD result', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('[data-testid^="build-canvas-"]'); const sel = t.querySelector('select'); return { switches: t.querySelectorAll('[role=switch]').length, radios: t.querySelectorAll('[role=radio]').length, selects: t.querySelectorAll('select').length, selectReadonly: sel && sel.getAttribute('aria-readonly'), text: t.innerText.replace(/\n+/g, ' ').slice(0, 220) }; })));
  await s.shot('c03-build-result-notification-preferences-1440');
  // can a person change a Select in a Build result?
  await s.T('build-show-starters').click(); await p.waitForTimeout(500); await s.T('starter-ex.invite-teammates-dialog').click(); await p.waitForTimeout(5000);
  const r = await p.evaluate(() => { const t = document.querySelector('[data-testid^="build-canvas-"]'); const sel = t.querySelector('select'); if (!sel) return null; return { before: sel.value, ro: sel.getAttribute('aria-readonly'), options: [...sel.options].map(o => o.value + '|' + o.text) }; }); console.log('BUILD select', JSON.stringify(r));
  if (r) { const sel = p.locator('[data-testid^="build-canvas-"] select').first(); await sel.selectOption({ index: 2 }).catch(e => console.log('selectOption err', String(e).slice(0, 100))); console.log('BUILD select after choose:', await sel.inputValue(), '| text', await sel.evaluate(e => e.options[e.selectedIndex].text)); }
});
