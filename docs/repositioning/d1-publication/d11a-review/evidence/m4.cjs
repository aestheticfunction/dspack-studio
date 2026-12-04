// 1280x800, Compositions open, draft: unchecked vs checked, default vs full hinting; which example chip set; also v4 approved.
const { chromium } = require('playwright');
const top = (p) => p.evaluate(() => { const f = document.querySelector('[data-project-canvas="composer"]:not(.cl-frame--kept)'); const pill = document.querySelector('[data-testid="check-pill"]'); const tb = document.querySelector('.cl-toolbar'); return { top: Math.round(f.getBoundingClientRect().top), pill: pill ? pill.innerText.trim() + ' ' + Math.round(pill.getBoundingClientRect().width) : null, toolbarH: tb ? Math.round(tb.getBoundingClientRect().height) : null, lib: document.getElementById('cl-library').getBoundingClientRect().width > 0 }; });
(async () => {
  for (const full of [false, true]) {
    const b = await chromium.launch(full ? { args: ['--font-render-hinting=full'] } : {});
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:3315/', { waitUntil: 'networkidle' }); await p.getByTestId('nav-library').click(); await p.waitForTimeout(900);
    const tag = full ? 'full   ' : 'default';
    console.log(tag, 'approved v4, lib open', JSON.stringify(await top(p)));
    await p.getByTestId('create-draft').click(); await p.waitForTimeout(1200);
    await p.getByTestId('toggle-library').click(); await p.waitForTimeout(500);
    console.log(tag, 'draft unchecked, lib open', JSON.stringify(await top(p)));
    await p.locator('[data-primary="true"]').click(); await p.waitForTimeout(2500);
    if (!(await p.evaluate(() => document.getElementById('cl-library').getBoundingClientRect().width > 0))) { await p.getByTestId('toggle-library').click(); await p.waitForTimeout(500); }
    console.log(tag, 'draft checked, lib open', JSON.stringify(await top(p)), 'primary', await p.locator('[data-primary="true"]').innerText());
    if (full) await p.screenshot({ path: __dirname + '/../shots/m4-1280-draft-checked-libopen-full@2x.png' });
    // other compositions' drafts with long example names: estimate review v1 (sample draft)
    await p.getByTestId('library-item-estimate-review').click(); await p.waitForTimeout(1200);
    console.log(tag, 'estimate review v1 draft, lib open', JSON.stringify(await top(p)));
    await p.getByTestId('library-item-conversion-review').click(); await p.waitForTimeout(1200);
    console.log(tag, 'conversion review v1 draft, lib open', JSON.stringify(await top(p)));
    await b.close();
  }
})();
