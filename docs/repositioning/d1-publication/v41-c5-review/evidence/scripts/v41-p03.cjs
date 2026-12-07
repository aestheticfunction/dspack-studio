const H = require('./lib.cjs');
H.run({ profile: 'k3-shadcn-1440', mock: false, wait: 2500 }, async s => {
  const p = s.page;
  console.log('IDS', (await s.ids()).slice(0, 40).join(' '));
  // where is the bridge relative to first result on a clean load? (results are session-only, so reload shows first visit)
  await s.T('nav-build').click().catch(() => {}); await p.waitForTimeout(2500);
  // walkthrough
  if (await s.T('build-tour-start').count()) {
    await s.T('build-tour-start').scrollIntoViewIfNeeded(); await s.T('build-tour-start').click(); await p.waitForTimeout(700);
    for (let i = 1; i <= 4; i++) {
      const t = await s.txt('[data-testid="build-tour"]', 700); console.log('TOUR', i, t);
      await s.shot('p03-tour-' + i + '-1440');
      const act = await p.evaluate(() => document.activeElement.getAttribute('data-testid') || document.activeElement.tagName); console.log('  focus', act);
      if (await s.T('build-tour-next').count()) { await s.T('build-tour-next').click(); await p.waitForTimeout(3500); } else break;
    }
    console.log('TOUR ids', (await s.ids('[data-testid="build-tour"]')).join(' '));
  } else console.log('no tour start');
  // Compositions empty
  await s.T('nav-compositions').click(); await p.waitForTimeout(2000);
  await s.shot('p03-compositions-empty-1440');
  console.log('COMP', await s.txt('main', 1500));
  console.log('COMP ids', (await s.ids('main')).join(' '));
  await s.T('new-composition-open').first().click(); await p.waitForTimeout(500);
  await s.T('new-composition-tab-block').click(); await p.waitForTimeout(400);
  console.log('BLOCK', await s.txt('[data-testid="from-block-empty"]', 600));
  await s.shot('p03-from-block-empty-1440'); await p.keyboard.press('Escape');
  // projects with a project
  await s.T('nav-projects').click(); await p.waitForTimeout(3500);
  await s.shot('p03-projects-with-project-1440'); await s.shot('p03-projects-with-project-1440-full', { fullPage: true });
  console.log('PROJ', await s.txt('[data-testid="projects-home"]', 900));
});
