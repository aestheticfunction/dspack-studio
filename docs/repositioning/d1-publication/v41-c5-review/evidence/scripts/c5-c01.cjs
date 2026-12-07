// Before/after: the preference form on V4.1 (URL=:3516, TAG=before) and C5 (URL=:3517, TAG=after)
const H = require('./lib.cjs'); const TAG = process.env.TAG;
const openList = async s => { const lib = s.T('composition-library'); if ((await lib.getAttribute('data-library')) === 'open') return; if (await s.T('composition-gallery').isVisible().catch(() => false)) return; await s.T('empty-open-list').or(s.T('toggle-library')).first().click(); await s.page.waitForTimeout(300); };
const insert = async (s, at, component, label) => { await openList(s); await s.T('view-structure').click(); await s.T('structure-' + at).click(); await s.T('tt-add').click(); await s.T('tt-pos-inside').check({ force: true }); await s.T('tt-component-' + component).check({ force: true }); if (label !== undefined) await s.T('tt-label').fill(label); await s.T('tt-add-confirm').click(); await s.page.waitForTimeout(700); };
H.run({ profile: 'form-' + TAG, mock: false, wait: 3000 }, async s => {
  const p = s.page;
  if (!(await H.projects(p)).length) {
    await s.T('start-shadcn').click(); await s.T('new-project-name').fill('Benefits enrollment'); await s.T('new-project-create').click(); await s.T('build-home').waitFor();
    await s.T('nav-compositions').click(); await p.waitForTimeout(2000);
    await s.T('new-composition-open').first().click(); await s.T('new-composition-name').fill('Notification settings'); await s.T('new-composition-purpose').selectOption('preference-settings'); await s.T('new-composition-create').click(); await p.waitForTimeout(1500); await s.settled();
    await insert(s, 'start@1', 'shadcn-select', 'How often should we write');
    await insert(s, 'start@1', 'shadcn-switch', 'Email me a summary');
    await insert(s, 'start@1', 'shadcn-checkbox', 'Include weekends');
    await insert(s, 'start@1', 'shadcn-textarea', 'Anything else');
    await insert(s, 'start@1', 'separator');
    await insert(s, 'start@', 'card-footer', 'Send a test email');
    if (await s.T('draft-run-checks').count()) await s.T('draft-run-checks').first().click();
    await p.waitForTimeout(2500); await s.settled(); await p.waitForTimeout(1500);
  } else { await s.T('project-open-' + (await H.projects(p))[0].id).click().catch(() => {}); await s.T('nav-compositions').click(); await p.waitForTimeout(2500); if (await s.T('composition-gallery').count()) { await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(2500); } }
  await p.mouse.move(0, 0);
  await s.shot('01-form-workspace-1440');
  const canvas = p.locator('[data-project-canvas="composer"]').first();
  await canvas.screenshot({ path: H.SH + '02-form-canvas-1440.jpg', type: 'jpeg', quality: 85 });
  console.log('STATUS', await s.txt('[data-testid="version-status"]', 100), '| pill', await s.txt('[data-testid="check-pill"]', 100));
  // insert list
  await openList(s); await s.T('view-structure').click(); await s.T('structure-start@1').click(); await s.T('tt-add').click(); await s.T('tt-pos-inside').check({ force: true }); await p.waitForTimeout(300);
  console.log('INSERT', (await s.txt('[data-testid="tt-components"]', 2500)));
  await s.T('tt-components').screenshot({ path: H.SH + '03-insert-list-1440.jpg', type: 'jpeg', quality: 85 }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // gallery
  await s.T('gallery-open').click(); await p.waitForTimeout(3500); await s.shot('04-gallery-1440');
  console.log('GALLERY', await s.txt('[data-testid="composition-gallery"]', 600));
  // phone
  await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(2000);
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1200);
  for (const panel of ['data-inspector', 'data-library']) if ((await s.T('composition-library').getAttribute(panel)) === 'open') { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  await canvas.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await s.shot('05-form-390');
  console.log('overflow390', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
});
