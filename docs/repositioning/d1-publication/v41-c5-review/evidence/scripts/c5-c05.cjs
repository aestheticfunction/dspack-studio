// The design system's examples (corpus) at A2UI 0.9.1 and 1.0, before/after
const H = require('./lib.cjs'); const TAG = process.env.TAG;
(async () => { for (const v of ['0.9.1', '1.0']) {
  await H.run({ profile: 'corpus-' + TAG + '-' + v, mock: false, goto: false, init: `if(${JSON.stringify(v)}==='1.0') sessionStorage.setItem('composer.experimental.workspace.a2uiVersion','1.0'); if(!localStorage.getItem('composer.experimental.workspace.onboarding')) localStorage.setItem('composer.experimental.workspace.onboarding', JSON.stringify({ schema: 'composer.experimental.workspace/onboarding', version: 1, data: { dismissed: true } }));` }, async s => {
    const p = s.page; await p.goto(H.URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    await s.T('nav-projects').click(); await s.T('nav-library').click(); await p.waitForTimeout(3000); await s.settled();
    if (await s.T('composition-gallery').count()) { await p.locator('[data-testid^="gallery-open-"]').first().click(); await p.waitForTimeout(2500); }
    if ((await s.T('composition-library').getAttribute('data-library')) !== 'open') await s.T('toggle-library').click();
    await s.T('open-corpus').click(); await p.waitForTimeout(800); await s.T('corpus-reference').selectOption('shadcn'); await p.waitForTimeout(800);
    for (const ex of ['ex.notification-preferences', 'ex.expense-report-form', 'ex.invite-teammates-dialog']) {
      await s.T('corpus-surface').selectOption(ex); await p.waitForTimeout(1500);
      const tag = ex.slice(3) + '-' + v.replace(/\./g, '');
      await s.T('corpus-canvas').screenshot({ path: H.SH + '07-corpus-' + tag + '.jpg', type: 'jpeg', quality: 85 });
      console.log(TAG, v, ex, JSON.stringify(await p.evaluate(() => { const c = document.querySelector('[data-testid="corpus-canvas"]'); const rg = c.querySelector('[role=radiogroup]'); return { switches: [...c.querySelectorAll('[role=switch]')].map(e => e.getAttribute('aria-checked')).join(','), radiogroup: rg ? { ro: rg.getAttribute('aria-readonly'), labelled: !!rg.getAttribute('aria-labelledby'), radios: [...rg.querySelectorAll('[role=radio]')].map(r => r.getAttribute('aria-checked') + '/tab' + r.tabIndex).join(' ') } : null, checkbox: c.querySelectorAll('[role=checkbox]').length, textarea: c.querySelectorAll('textarea').length, select: [...c.querySelectorAll('select')].map(e => e.value + '|ro=' + e.getAttribute('aria-readonly')).join(','), wire: c.querySelectorAll('[data-wireframe],[class*="wf-"]').length }; })));
      if (ex === 'ex.expense-report-form' && TAG === 'after') {
        const c = s.T('corpus-canvas'); const radios = c.getByRole('radio'); await radios.first().focus(); await p.keyboard.press('ArrowDown'); const f1 = await p.evaluate(() => document.activeElement.getAttribute('aria-checked') + ':' + (document.activeElement.nextElementSibling || {}).innerText); await p.keyboard.press('Space'); await p.waitForTimeout(300);
        console.log('  radio ArrowDown -> focus on', f1, '| after Space checked:', await p.evaluate(() => [...document.querySelectorAll('[data-testid="corpus-canvas"] [role=radio]')].map(r => r.getAttribute('aria-checked')).join(',')), '| note:', (await s.T('corpus-shown').count()) ? await s.txt('[data-testid="corpus-shown"]', 200) : 'none');
        await c.getByRole('button', { name: /Submit/ }).click().catch(() => {}); await p.waitForTimeout(500); console.log('  submit ->', (await s.T('corpus-action').count()) ? await s.txt('[data-testid="corpus-action"]', 300) : 'none');
      }
    }
  });
} })();
