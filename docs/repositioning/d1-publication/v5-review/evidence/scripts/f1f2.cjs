// F1 (phone sideways scroll) and F2 (button emphasis) on the default build: main (3520) vs #173 (3540).
const { chromium } = require('playwright');
const S = '/tmp/claude-0/s/849537705084/scratchpad/r13';
(async () => {
  const b = await chromium.launch();
  for (const [label, url] of [['main', 'http://localhost:3520/'], ['173', 'http://localhost:3540/']]) {
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
      await p.route('**/api/**', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
      await p.getByTestId('nav-projects').click().catch(() => {}); await p.getByTestId('new-project-name').fill('F'); await p.getByTestId('new-source-shadcn').click(); await p.getByTestId('new-project-create').click(); await p.getByTestId('build-prompt').waitFor();
      await p.getByTestId('nav-preview').click(); await p.getByTestId('registry-shadcn').click().catch(() => {});
      for (const sf of ['ex.delete-project-confirmation', 'ex.order-detail-summary', 'ex.expense-report-form', 'ex.invite-teammates-dialog']) {
        await p.getByTestId('surface-' + sf).click(); await p.locator('[data-project-canvas]').first().waitFor(); await p.waitForTimeout(900);
        const r = await p.evaluate(() => { const c = document.querySelector('[data-project-canvas]'); const cr = c.getBoundingClientRect(); const btn = [...c.querySelectorAll('button')].map(x => { const s = getComputedStyle(x); return x.innerText.trim().slice(0, 28) + ' {bg ' + s.backgroundColor + ', color ' + s.color + ', border ' + s.borderTopWidth + ' ' + s.borderTopColor + ', pad ' + s.paddingLeft + '}'; }); return { over: document.documentElement.scrollWidth - innerWidth, canvasW: Math.round(cr.width), canvasScrollW: c.scrollWidth, canvasOverflowX: getComputedStyle(c).overflowX, btn }; });
        console.log(label, w, sf.replace('ex.', ''), 'pageOver=' + r.over, 'canvas=' + r.canvasW + '/' + r.canvasScrollW, r.canvasOverflowX); if (w === 1440 && /delete-project|expense|invite/.test(sf)) console.log('   ' + r.btn.join('\n   '));
        if (/delete-project/.test(sf)) await p.screenshot({ path: `${S}/shots/f/${label}-${w}-delete-project.jpg`, type: 'jpeg', quality: 80 });
        if (/invite/.test(sf) && w === 1440) await p.screenshot({ path: `${S}/shots/f/${label}-${w}-invite-dialog.jpg`, type: 'jpeg', quality: 80 });
      }
      await ctx.close();
    }
  }
  await b.close();
})();
