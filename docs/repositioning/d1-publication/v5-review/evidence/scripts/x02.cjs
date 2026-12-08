const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page;
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  await s.T('bw-examples').click().catch(() => {}); await p.waitForTimeout(400);
  const ex = await p.evaluate(() => [...document.querySelectorAll('[data-testid^="bw-example-"]')].map(e => e.getAttribute('data-testid')));
  console.log('examples', ex.join(' '));
  for (const id of ['ex.project-workspace-panels', 'ex.docs-article-trail', 'ex.invite-teammates-dialog']) {
    const t = s.T('bw-example-' + id); if (!(await t.count())) { console.log('no', id); continue; }
    await t.click(); await p.waitForTimeout(1500);
    console.log(id, '=>', (await s.txt('[data-testid="bw-stage"]', 500)));
    console.log('  wireframe nodes', await p.evaluate(() => document.querySelectorAll('[data-testid="bw-stage"] [class*="wire"], [data-testid="bw-stage"] [data-wireframe]').length), 'stage ids', (await s.ids('[data-testid="bw-stage"]')).slice(0, 12).join(' '));
    await s.shot('x/06-example-' + id.replace('ex.', ''));
  }
});
