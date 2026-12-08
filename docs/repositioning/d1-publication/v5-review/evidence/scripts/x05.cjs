// New… with a result on the stage; the outlined journey (D4 seeding); journey from kept screens. Continues profile "keep".
const H = require('./lib.cjs');
H.run({ profile: 'keep', init: () => localStorage.setItem('composer.experimental.v1', JSON.stringify({ blocks: true })) }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  const PID = (await H.projects(p)).at(-1).id;
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  const where = async (t) => p.evaluate((t) => { const e = document.querySelector(`[data-testid="${t}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { y: Math.round(r.top), b: Math.round(r.bottom), vh: innerHeight, focus: document.activeElement?.getAttribute('data-testid') || document.activeElement?.tagName }; }, t);
  L('reopen stage', (await s.txt('[data-testid="bw-stage"]', 300)));
  await s.T('bw-new').click(); await p.waitForTimeout(300); await s.T('bw-new-journey').click(); await p.waitForTimeout(900);
  L('composer after New > journey', JSON.stringify(await where('build-composer')), 'goal', JSON.stringify(await where('build-flow-goal')));
  await s.shot('x/15-new-journey-from-list');
  await s.T('build-model').selectOption('scripted').catch(() => {});
  await s.T('build-flow-goal').fill('Bring a new teammate on board, from invitation to their first project');
  await s.T('flow-plan-run').click(); await p.waitForTimeout(4000);
  L('after outline', (await s.txt('[data-testid="bw-stage"]', 1200)));
  L('ids', (await s.ids('[data-testid="bw-stage"]')).filter(x => /flow|plan|outline|step/.test(x)).slice(0, 40).join(' '));
  await s.shot('x/16-outline-editor');
});
