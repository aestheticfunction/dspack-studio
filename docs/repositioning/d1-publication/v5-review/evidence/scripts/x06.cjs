const H = require('./lib.cjs');
H.run({ profile: 'keep', init: () => localStorage.setItem('composer.experimental.v1', JSON.stringify({ blocks: true })) }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  const PID = (await H.projects(p)).at(-1).id;
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  const where = async (t) => p.evaluate((t) => { const e = document.querySelector(`[data-testid="${t}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { y: Math.round(r.top), vh: innerHeight, focus: document.activeElement?.getAttribute('data-testid') || document.activeElement?.tagName }; }, t);
  await s.T('bw-new').click(); await p.waitForTimeout(300); await s.T('bw-new-screen').click(); await p.waitForTimeout(900); L('New > screen: composer', JSON.stringify(await where('build-composer')));
  await s.T('bw-new').click(); await p.waitForTimeout(300); await s.T('bw-new-journey').click(); await p.waitForTimeout(900); L('New > journey: composer', JSON.stringify(await where('build-composer')));
  await s.T('build-flow-goal').fill('Invite the teammate by email. Choose how they are notified. Show them the project.');
  await s.T('flow-plan-run').click(); await p.waitForTimeout(2500);
  const n = await p.locator('[data-testid^="flow-plan-title-"]').count(); L('outline steps', n);
  for (let i = 0; i < n; i++) L(' ', i, await s.T('flow-plan-title-' + i).inputValue(), '|', await s.T('flow-plan-goal-' + i).inputValue());
  await s.T('flow-plan-goal-1').fill('   '); // an empty sentence: should be absent
  await s.T('flow-plan-goal-2').fill('x'.repeat(300)).catch(() => {});
  await s.T('flow-plan-accept').click();
  await p.waitForTimeout(12000);
  const flows = await p.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), 'composer.project.flows.' + PID);
  for (const f of flows) L('FLOW', f.id, f.name, '\n  ' + f.steps.map(x => JSON.stringify({ ...x, description: x.description === undefined ? undefined : x.description.length > 60 ? x.description.length + ' chars' : x.description })).join('\n  '));
  L('frame', await p.evaluate(() => { const f = document.querySelector('[data-testid="build-frame"]'); return f.getAttribute('data-mode') + ' ' + [...document.querySelectorAll('[data-testid^="bw-stop-"]')].filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.getAttribute('data-testid')); }));
  L('list', await s.txt('[data-testid="bw-list"]', 600)); L('stage', await s.txt('[data-testid="bw-stage"]', 700));
  await s.shot('x/17-after-outline-accepted');
});
