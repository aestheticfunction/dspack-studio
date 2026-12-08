const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  const pid = (await H.projects(p)).at(-1).id; console.log('project', pid);
  // the profile reopens on Projects or on the project? report
  console.log('at:', (await s.ids()).slice(0, 14).join(' '));
  if (!(await s.T('bw-stage').count())) { await s.T('project-open-' + pid).click(); await p.waitForTimeout(1200); }
  await s.T('starter-ex.expense-report-form').click();
  await p.waitForTimeout(6000);
  await s.shot('first/04-result');
  const ids = await s.ids(); console.log('ids:', ids.filter(i => !/^starter|^bw-example-/.test(i)).join(' ').slice(0, 2500));
  console.log('focus:', await p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + '#' + (a.getAttribute('data-testid') || '') + ' "' + (a.getAttribute('aria-label') || a.innerText || '').slice(0, 80) + '"' : null; }));
  console.log('STAGE:', (await s.txt('[data-testid="bw-stage"]', 1800)));
  console.log('status:', await s.txt('[data-testid="build-status"]', 300));
});
