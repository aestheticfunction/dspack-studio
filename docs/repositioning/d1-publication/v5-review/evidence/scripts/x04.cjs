// Keep, Discard, leaving with an unkept result, the outlined journey (D4 seeding), with the scripted model. Fresh profile "keep".
const H = require('./lib.cjs');
H.run({ profile: 'keep', init: () => localStorage.setItem('composer.experimental.v1', JSON.stringify({ blocks: true })) }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  await s.T('nav-projects').click().catch(() => {});
  await s.T('new-project-open').click().catch(() => {}); await s.T('new-project-name').fill('Keep and discard'); await s.T('new-source-shadcn').click(); await s.T('new-project-create').click(); await s.T('build-prompt').waitFor(); await p.waitForTimeout(600);
  const PID = (await H.projects(p)).at(-1).id; L('project', PID);
  L('first visit ids', (await s.ids('[data-testid="bw-stage"]')).slice(0, 30).join(' '));
  await s.shot('x/10-connected-first-visit');
  const build = async (n, text) => { await s.T('build-model').selectOption('scripted'); if (!(await s.T('build-intent').isVisible())) await s.T('build-settings').click(); await s.T('build-intent').selectOption('structured-input'); await s.T('build-prompt').fill(text); await s.T('build-run').click(); await s.T('build-gate-summary-' + n).waitFor({ timeout: 40000 }); await p.waitForTimeout(600); };
  await build(1, 'a sign-in form with email and password');
  L('list', await s.txt('[data-testid="bw-list"]', 500)); L('focus', await p.evaluate(() => document.activeElement?.getAttribute('data-testid')));
  L('turn 1', await s.txt('[data-testid="build-turn-1"]', 700));
  await s.shot('x/11-result-not-kept');
  await build(2, 'a sign-in form with email and password');
  L('list 2', await s.txt('[data-testid="bw-unkept"]', 400));
  await s.T('bw-discard-2').click(); await p.waitForTimeout(500); L('after discard', await s.txt('[data-testid="bw-unkept"]', 300));
  await s.T('nav-projects').click(); await p.waitForTimeout(500); L('leave', await s.txt('[data-testid="leave-unkept"]', 300)); await s.shot('x/12-leave-asks'); await s.T('leave-stay').click(); await p.waitForTimeout(400);
  await s.T('bw-keep-1').click(); await p.waitForTimeout(1200);
  L('after keep list', await s.txt('[data-testid="bw-list"]', 500)); L('stage', await s.txt('[data-testid="bw-stage"]', 500)); L('focus', await p.evaluate(() => document.activeElement?.getAttribute('data-testid') || document.activeElement?.tagName));
  L('notice', await p.evaluate(() => [...document.querySelectorAll('[data-testid*="notice"]')].map(e => e.innerText).join(' ; ')));
  await s.shot('x/13-kept');
  const st = await s.storage(); L('keys', Object.keys(st).filter(k => k.includes(PID)).map(k => k.replace(PID, '<id>') + ':' + st[k].length).join(' '));
  // New… > a journey, outlined
  await s.T('bw-new').click(); await p.waitForTimeout(400); L('new menu', (await s.ids()).filter(x => x.startsWith('bw-new')).join(' '));
  await s.T('bw-new-journey').click(); await p.waitForTimeout(800); L('journey start', await s.txt('[data-testid="bw-stage"]', 700)); L('ids', (await s.ids('[data-testid="bw-stage"]')).slice(0, 40).join(' '));
  await s.shot('x/14-new-journey-outlined');
});
