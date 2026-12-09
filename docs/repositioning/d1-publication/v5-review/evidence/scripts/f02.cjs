const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  await s.T('start-shadcn').click(); await s.T('new-project-name').fill('Benefits enrollment'); await s.T('new-project-create').click();
  await p.waitForTimeout(2500);
  await s.shot('first/03-build-first');
  console.log('ids:', (await s.ids()).join(' ').slice(0, 3000));
  console.log('TEXT:', (await s.txt('body', 3000)));
  console.log(JSON.stringify(await p.evaluate(() => ({ scrollH: document.documentElement.scrollHeight, over: document.documentElement.scrollWidth - innerWidth }))));
});
