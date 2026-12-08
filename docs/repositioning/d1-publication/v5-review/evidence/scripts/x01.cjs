// Selection, keyboard, focus stops, reordering, sentence, moves-on, Walk through. Profile v5, flow.three.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
const Wd = +(process.env.W || 1440), Hh = +(process.env.Hh || 900);
H.run({ profile: 'v5', w: Wd, h: Hh }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  const flow = async (id = 'flow.three') => p.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k) || '[]').find(f => f.id === id), ['composer.project.flows.' + PID, id]);
  const steps = async () => (await flow()).steps.map(x => x.id + ':' + x.title + (x.description !== undefined ? ' «' + x.description + '»' : '') + (x.advanceOn ? ' adv=' + x.advanceOn.join(',') : '')).join(' | ');
  const act = async () => p.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('data-testid') || a.tagName + ':' + (a.innerText || '').slice(0, 30)) : null; });
  const st = async () => p.evaluate(() => { const f = document.querySelector('[data-testid="build-frame"]'); const q = t => document.querySelector(`[data-testid="${t}"]`); const sel = [...document.querySelectorAll('[data-testid^="bw-card-"]')].find(c => c.getAttribute('aria-current') || c.getAttribute('aria-selected') === 'true'); return { mode: f.getAttribute('data-mode'), stops: ['overview', 'storyboard', 'screen'].filter(x => q('bw-stop-' + x) && q('bw-stop-' + x).getAttribute('aria-pressed') === 'true'), sel: sel && sel.getAttribute('data-testid'), line: q('bw-step-line') && q('bw-step-line').innerText.replace(/\n+/g, ' / ') }; });
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  if (!(await s.T('bw-list').isVisible().catch(() => false))) await s.T('bw-toggle-list').click();
  await s.T('bw-journey-flow.three').click(); await p.waitForTimeout(1200);
  await s.T('bw-stop-storyboard').click(); await p.waitForTimeout(800);
  L('start', JSON.stringify(await st()), '\n ', await steps());
  // tab stops in the strip
  L('strip tabstops', await p.evaluate(() => { const s = document.querySelector('[data-testid="bw-strip"]'); return { role: s.getAttribute('role'), label: s.getAttribute('aria-label'), focusable: [...s.querySelectorAll('button,[tabindex]')].map(e => (e.getAttribute('data-testid') || e.tagName) + ':' + e.tabIndex + ':' + (e.getAttribute('role') || '')).join(' ') }; }));
  const cards = await p.evaluate(() => [...document.querySelectorAll('[data-testid^="bw-card-"]')].map(c => c.getAttribute('data-testid')));
  await p.locator(`[data-testid="${cards[0]}"]`).click(); await p.waitForTimeout(500); L('click card1', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600); L('ArrowRight', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('End'); await p.waitForTimeout(600); L('End', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('Home'); await p.waitForTimeout(600); L('Home', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
  await p.keyboard.press('1'); await p.waitForTimeout(900); L('key 1', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); L('ov ArrowRight', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('Enter'); await p.waitForTimeout(900); L('ov Enter', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('3'); await p.waitForTimeout(900); L('key 3', JSON.stringify(await st()), 'focus', await act());
  await p.keyboard.press('Escape'); await p.waitForTimeout(900); L('Escape from screen', JSON.stringify(await st()), 'focus', await act());
  // typing digits in a field does not change the stop
  await s.T('bw-step-title').click(); await p.keyboard.type('1'); await p.waitForTimeout(300); L('typed 1 in title', JSON.stringify(await st()), 'value', await s.T('bw-step-title').inputValue());
  await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); await p.waitForTimeout(400);
  // reorder
  if ((await flow()).steps[1].id === 'c') { await p.locator('[data-testid="bw-card-c"]').click(); await p.waitForTimeout(400); await s.T('bw-step-later').click(); await p.waitForTimeout(600); }
  await p.locator('[data-testid="bw-card-b"]').click(); await p.waitForTimeout(500);
  L('before move', await steps());
  await s.T('bw-step-earlier').click(); await p.waitForTimeout(700); L('Move earlier', JSON.stringify(await st()), 'focus', await act(), '\n ', await steps());
  L('announce', await p.evaluate(() => [...document.querySelectorAll('[aria-live],[role="status"]')].map(e => (e.getAttribute('data-testid') || '') + '=' + (e.textContent || '').slice(0, 80)).filter(x => !x.endsWith('=')).join(' ; ')));
  await s.T('bw-step-later').click(); await p.waitForTimeout(700); L('Move later', JSON.stringify(await st()), 'focus', await act(), '\n ', await steps());
  // sentence
  const before = await s.T('bw-step-sentence').inputValue(); await s.T('bw-step-sentence').fill('Reviewer note: a changed sentence.'); await p.keyboard.press('Tab'); await p.waitForTimeout(500); L('sentence', await steps());
  await s.T('bw-step-sentence').fill(before); await p.keyboard.press('Tab'); await p.waitForTimeout(500);
  // moves on
  L('moves-on', await s.txt('[data-testid="bw-moves-on"]', 500));
  const boxes = s.T('bw-moves-on').locator('input[type=checkbox]'); const n = await boxes.count(); L('boxes', n, await boxes.evaluateAll(b => b.map(x => x.checked + ':' + (x.getAttribute('aria-label') || x.closest('label')?.innerText))));
  if (n) { await boxes.first().click(); await p.waitForTimeout(500); L('toggled', await steps()); await boxes.first().click(); await p.waitForTimeout(500); L('restored', await steps()); }
  await s.shot('x/01-storyboard-step2');
  // Walk through
  await p.locator(`[data-testid="${cards[1]}"]`).click(); await p.waitForTimeout(500);
  await s.T('bw-mode-walk').click(); await p.waitForTimeout(1200);
  L('WALK', JSON.stringify(await st()), 'focus', await act());
  L('walk ids', (await s.ids('[data-testid="build-frame"]')).filter(x => /walk|bw-stop|bw-mode|bw-strip|bw-list|bw-insp|bw-toggle/.test(x)).join(' '));
  L('walk text', await s.txt('[data-testid="bw-stage"]', 900));
  await s.shot('x/02-walk-entered');
  const walkTxt = async () => ({ label: await s.txt('[data-testid="bw-walk-label"]', 200), head: await s.txt('[data-testid="bw-walk-heading"]', 200), note: await s.txt('[data-testid="bw-walk-note"]', 300), ann: await s.txt('[data-testid="bw-walk-announce"]', 200) });
  L('walk', JSON.stringify(await walkTxt()));
  // start over then press the declared button on the screen
  if (await s.T('bw-walk-start-over').count()) { await s.T('bw-walk-start-over').click(); await p.waitForTimeout(800); L('start over', JSON.stringify(await walkTxt()), 'focus', await act()); }
  const btn = s.T('bw-artboard').getByRole('button', { name: 'Submit for approval' });
  L('declared button count', await btn.count(), 'outlined?', await btn.first().evaluate(b => { const c = getComputedStyle(b); return c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.boxShadow.slice(0, 60); }).catch(() => 'n/a'));
  await s.shot('x/03-walk-step1');
  await btn.first().click(); await p.waitForTimeout(900); L('pressed declared', JSON.stringify(await walkTxt()), 'focus', await act());
  // a non-declared button
  const other = s.T('bw-artboard').getByRole('button').first(); L('other button', await other.innerText().catch(() => '-')); 
  await s.T('bw-walk-next').click(); await p.waitForTimeout(900); L('Next', JSON.stringify(await walkTxt()), 'focus', await act());
  await s.shot('x/04-walk-last');
  L('next state at last', await s.T('bw-walk-next').evaluate(b => b.disabled + ' ' + b.innerText).catch(() => 'absent'));
  if (await s.T('bw-walk-next').isEnabled().catch(() => false)) { await s.T('bw-walk-next').click(); await p.waitForTimeout(900); }
  L('END?', await s.T('bw-walk-end').count(), await s.txt('[data-testid="bw-stage"]', 600), 'focus', await act());
  await s.shot('x/05-walk-end');
  if (await s.T('bw-walk-again').count()) { await s.T('bw-walk-again').click(); await p.waitForTimeout(800); L('again', JSON.stringify(await walkTxt()), 'focus', await act()); }
  await s.T('bw-walk-next').click(); await p.waitForTimeout(700);
  await p.keyboard.press('Escape'); await p.waitForTimeout(900); L('Escape from walk', JSON.stringify(await st()), 'focus', await act());
  L('storage unchanged', await steps());
});
