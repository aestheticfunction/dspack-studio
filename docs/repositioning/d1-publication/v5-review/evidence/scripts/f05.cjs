const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  await s.T('bw-new').click(); await p.waitForTimeout(400);
  console.log('new options:', await p.evaluate(() => ['bw-new-screen','bw-new-journey','bw-new-empty'].map(i => document.querySelector(`[data-testid="${i}"]`)?.innerText.replace(/\n+/g,' / ')).join(' || ')));
  await s.T('bw-new-empty').click(); await p.waitForTimeout(1500);
  await s.shot('first/06-empty-journey');
  const ids = await s.ids(); console.log('ids:', ids.filter(i => !/^starter|^bw-example-/.test(i)).join(' ').slice(0, 2500));
  console.log('STAGE:', (await s.txt('[data-testid="bw-stage"]', 1500)));
  console.log('LIST:', (await s.txt('[data-testid="bw-list"]', 800)));
  console.log('INSP:', (await s.txt('[data-testid="bw-inspector"]', 1200)));
});
