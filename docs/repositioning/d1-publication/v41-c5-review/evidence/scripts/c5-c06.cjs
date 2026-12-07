// Is a Select in the examples view (workspace registry) bound and operable, or shown? Before (#171) and after (#172).
const H = require('./lib.cjs'); const TAG = process.env.TAG;
(async () => {
  await H.run({ profile: 'bound-' + TAG, mock: false, goto: false, init: `if(!localStorage.getItem('composer.experimental.workspace.onboarding')) localStorage.setItem('composer.experimental.workspace.onboarding', JSON.stringify({ schema: 'composer.experimental.workspace/onboarding', version: 1, data: { dismissed: true } }));` }, async s => {
    const p = s.page; await p.goto(H.URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    await s.T('nav-projects').click(); await s.T('nav-library').click(); await p.waitForTimeout(3000); await s.settled();
    if (await s.T('composition-gallery').count()) { await p.locator('[data-testid^="gallery-open-"]').first().click(); await p.waitForTimeout(2500); }
    if ((await s.T('composition-library').getAttribute('data-library')) !== 'open') await s.T('toggle-library').click();
    await s.T('open-corpus').click(); await p.waitForTimeout(800); await s.T('corpus-reference').selectOption('shadcn'); await p.waitForTimeout(800);
    const all = await p.evaluate(() => [...document.querySelector('[data-testid="corpus-surface"]').options].map(o => o.value));
    for (const ex of all) {
      await s.T('corpus-surface').selectOption(ex); await p.waitForTimeout(900);
      const sel = s.T('corpus-canvas').locator('select');
      const n = await sel.count(); if (!n) continue;
      for (let i = 0; i < n; i++) {
        const el = sel.nth(i);
        const before = await el.evaluate(e => ({ v: e.value, ro: e.getAttribute('aria-readonly'), pres: e.getAttribute('data-presentation'), opts: [...e.options].map(o => o.value) }));
        const target = before.opts.find(o => o !== before.v && o !== '');
        let after = null, note = null;
        if (target) { await el.selectOption(target).catch(() => {}); await p.waitForTimeout(400); after = await el.evaluate(e => e.value); note = (await s.T('corpus-shown').count()) ? 'shown-note' : 'no-note'; }
        console.log(TAG, ex, 'select#' + i, JSON.stringify(before).slice(0, 160), '-> chose', target, 'value now', after, note);
      }
    }
  });
})();
