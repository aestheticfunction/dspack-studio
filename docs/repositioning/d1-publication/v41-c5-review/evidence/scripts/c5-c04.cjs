const H = require('./lib.cjs'); const TAG = process.env.TAG;
H.run({ profile: 'form-' + TAG, mock: false, wait: 3000 }, async s => {
  const p = s.page;
  await s.T('project-open-' + (await H.projects(p))[0].id).click().catch(() => {}); await s.T('nav-compositions').click(); await p.waitForTimeout(2500);
  if (await s.T('composition-gallery').count()) { await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(3000); }
  await s.settled(); await p.waitForTimeout(1500);
  const sm = s.T('select-mode'); console.log(TAG, 'select-mode disabled:', await sm.isDisabled(), '|', await sm.getAttribute('title'), '| version', await s.txt('[data-testid="version-select"]', 40), '| status', await s.txt('[data-testid="version-status"]', 60));
  if (!(await sm.isDisabled())) { await sm.click(); await p.waitForTimeout(500); console.log(' stage-line:', await s.txt('[data-testid="stage-line"]', 200)); const c = p.locator('[data-project-canvas="composer"]').first(); const target = (await c.getByRole('switch').count()) ? c.getByRole('switch') : c.getByText('Email me a summary'); await target.click({ force: true }); await p.waitForTimeout(600); console.log(' after click:', await s.txt('[data-testid="stage-line"]', 200), '| note:', (await s.T('action-note').count()) ? await s.txt('[data-testid="action-note"]', 120) : 'none'); await s.shot('c04-select-tool-' + TAG); }
});
