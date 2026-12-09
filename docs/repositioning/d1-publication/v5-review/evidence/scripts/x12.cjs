// The dialog screen: what the Inspector offers as moving on, and what Walk through draws.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  await s.T('bw-journey-flow.states').click(); await p.waitForTimeout(1200); await s.T('bw-stop-storyboard').click(); await p.waitForTimeout(700);
  await p.locator('[data-testid="bw-card-ok"]').click(); await p.waitForTimeout(900);
  L('moves-on', await s.txt('[data-testid="bw-moves-on"]', 500));
  const box = s.T('bw-moves-on').locator('input[type=checkbox]').first(); await box.check(); await p.waitForTimeout(500);
  L('ticked', await s.txt('[data-testid="bw-moves-on"]', 300)); L('card', await s.txt('[data-testid="bw-card-ok"]', 200));
  L('artboard buttons (edit)', await s.T('bw-artboard').getByRole('button').evaluateAll(b => b.map(x => x.innerText.trim())));
  L('artboard text', await s.txt('[data-testid="bw-artboard"]', 500));
  await s.shot('x/21-dialog-step-edit');
  await s.T('bw-mode-walk').click(); await p.waitForTimeout(1000);
  L('walk buttons', await s.T('bw-walk').locator('.bw-artboard, [data-testid="bw-artboard"]').first().getByRole('button').evaluateAll(b => b.map(x => x.innerText.trim())).catch(() => 'n/a'));
  L('walk all text', await s.txt('[data-testid="bw-walk"]', 600));
  L('send invitations present?', await p.getByText('Send invitations').count());
  await s.shot('x/22-dialog-step-walk');
  await s.T('bw-mode-edit').click(); await p.waitForTimeout(500); await s.T('bw-moves-on').locator('input[type=checkbox]').first().uncheck(); await p.waitForTimeout(400);
});
