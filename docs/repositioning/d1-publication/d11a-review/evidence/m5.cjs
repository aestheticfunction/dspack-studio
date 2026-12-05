const { chromium } = require('playwright');
(async () => {
  for (const [name, base] of [['before', 'http://127.0.0.1:3316/'], ['after', 'http://127.0.0.1:3315/']]) for (const full of [false, true]) {
    const b = await chromium.launch(full ? { args: ['--font-render-hinting=full'] } : {});
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
    await p.goto(base, { waitUntil: 'networkidle' }); await p.getByTestId('nav-library').click(); await p.waitForTimeout(900);
    const out = [];
    for (const id of ['estimate-review', 'conversion-review', 'project-setup', 'hotel-search', 'hotel-results']) {
      await p.getByTestId('library-item-' + id).click(); await p.waitForTimeout(1100);
      out.push(id + ' ' + await p.evaluate(() => { const f = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)'); return f ? Math.round(f.getBoundingClientRect().top) : 'none'; }) + (await p.evaluate(() => document.getElementById('cl-library').getBoundingClientRect().width > 0) ? '' : ' (lib closed)'));
    }
    console.log(name, full ? 'full   ' : 'default', '1280x800 Compositions open, default version:', out.join(' | '));
    if (name === 'after' && !full) { await p.getByTestId('library-item-estimate-review').click(); await p.waitForTimeout(1000); await p.screenshot({ path: __dirname + '/../shots/m5-after-estimate-review-1280.png' }); }
    await b.close();
  }
})();
