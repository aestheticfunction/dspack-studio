const H = require('./lib.cjs');
H.run({ profile: 'k3-shadcn-1440', mock: false, wait: 2500 }, async s => {
  const p = s.page;
  await s.T('nav-build').click().catch(() => {}); await p.waitForTimeout(2500);
  await s.T('build-tour-start').scrollIntoViewIfNeeded(); await s.T('build-tour-start').click(); await p.waitForTimeout(900);
  const say = async i => { console.log('TOUR', i, await s.txt('[data-testid="build-tour"]', 900)); console.log('  ids', (await s.ids('[data-testid="build-tour"]')).join(' '), '| focus', await p.evaluate(() => document.activeElement.getAttribute('data-testid') || document.activeElement.tagName), '| scrollY', await p.evaluate(() => Math.round(scrollY)), '| tour top', await p.evaluate(() => Math.round(document.querySelector('[data-testid="build-tour"]').getBoundingClientRect().top))); await s.shot('p04-tour-' + i + '-1440'); };
  await say(1);
  await s.T('build-run').click(); await p.waitForTimeout(5000); await say(2);
  if (await s.T('build-tour-next').count()) { await s.T('build-tour-next').click(); await p.waitForTimeout(1200); await say(3); }
  const bridgeVisible = await p.evaluate(() => [...document.querySelectorAll('p')].filter(e => /Build is for exploring/.test(e.innerText) && e.offsetParent).length); console.log('bridge sentence shown during tour:', bridgeVisible);
});
