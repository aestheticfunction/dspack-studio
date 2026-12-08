// First impression: fresh profile, no knowledge of V5's ids. Projects -> new shadcn/ui project -> Build.
const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  await s.shot('first/01-projects');
  console.log('projects ids:', (await s.ids()).slice(0, 60).join(' '));
  await s.T('start-shadcn').click().catch(async () => { console.log('no start-shadcn'); });
  await p.waitForTimeout(1500);
  console.log('after start ids:', (await s.ids()).join(' ').slice(0, 2500));
  await s.shot('first/02-after-start');
  console.log('TEXT:', (await s.txt('body', 2500)));
});
