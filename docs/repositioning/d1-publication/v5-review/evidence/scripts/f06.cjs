const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page; const dump = async (tag, sel = '[data-testid="bw-stage"]') => { const ids = (await s.ids()).filter(i => !/^starter|^bw-example-|^nav-|^skip|^app-bar|^brand|^project-|^scope|^notice|^place-bar/.test(i)); console.log('--', tag, '\n   ids:', ids.join(' ').slice(0, 1800), '\n   text:', (await s.txt(sel, 900))); };
  console.log('reopened on journey?', await s.T('bw-journey').count(), 'list:', await s.txt('[data-testid="bw-list"]', 300));
  if (!(await s.T('bw-journey').count())) { await p.locator('[data-testid^="bw-journey-flow"]').first().click(); await p.waitForTimeout(600); }
  await s.T('bw-journey-name').fill('Bring a teammate on board'); await p.keyboard.press('Tab'); await p.waitForTimeout(400);
  await s.T('bw-add-step').click(); await p.waitForTimeout(900);
  await s.shot('first/07-add-step'); await dump('after add step'); console.log('   INSP:', await s.txt('[data-testid="bw-inspector"]', 1500));
});
