const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  const st = async () => p.evaluate(() => { const q = t => document.querySelector(`[data-testid="${t}"]`); const sel = [...document.querySelectorAll('[data-testid^="bw-card-"]')].find(c => c.getAttribute('aria-current') || c.getAttribute('aria-selected') === 'true'); return { sel: sel && sel.getAttribute('data-testid'), line: q('bw-step-line') && q('bw-step-line').innerText.replace(/\n+/g, ' / '), walk: q('bw-walk-heading') && q('bw-walk-heading').innerText.replace(/\n+/g, ' ') }; });
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  await s.T('bw-journey-flow.three').click(); await p.waitForTimeout(1200); await s.T('bw-stop-storyboard').click(); await p.waitForTimeout(800);
  for (const c of ['a', 'b', 'c', 'b']) {
    await p.locator(`[data-testid="bw-card-${c}"]`).click(); await p.waitForTimeout(600); const before = await st();
    await s.T('bw-mode-walk').click(); await p.waitForTimeout(900); const w = await st();
    await s.T('bw-mode-edit').click(); await p.waitForTimeout(700); const after = await st();
    L(c, '| edit', before.sel, '| walk', w.walk, '| back', after.sel, after.line);
  }
  // via keyboard selection then walk
  await p.locator('[data-testid="bw-card-a"]').click(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
  await s.T('bw-mode-walk').click(); await p.waitForTimeout(900); L('kbd b | walk', (await st()).walk);
  // press a non-declared button and read the note
  await s.T('bw-walk-start-over').click(); await p.waitForTimeout(600);
  const b = s.T('bw-walk').getByRole('button', { name: 'Save draft' }); L('save draft buttons', await b.count()); if (await b.count()) { await b.first().click(); await p.waitForTimeout(600); }
  L('note', await s.txt('[data-testid="bw-walk-note"]', 300), '| walk', (await st()).walk);
  await s.shot('x/07-walk-not-run-note');
  // type into a field, go next and back: is it kept?
  const inp = s.T('bw-walk').locator('input[type=text], input:not([type])').first(); if (await inp.count()) { await inp.fill('Typed by the reviewer'); await s.T('bw-walk-next').click(); await p.waitForTimeout(600); await s.T('bw-walk-previous').click(); await p.waitForTimeout(600); L('typed kept?', JSON.stringify(await s.T('bw-walk').locator('input[type=text], input:not([type])').first().inputValue())); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(600); L('after esc', JSON.stringify(await st()));
});
