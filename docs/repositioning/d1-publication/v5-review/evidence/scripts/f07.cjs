const H = require('./lib.cjs');
H.run({ profile: 'first-1440', w: 1440, h: 900 }, async (s) => {
  const p = s.page;
  await p.locator('[data-testid^="bw-journey-flow"]').first().click(); await p.waitForTimeout(800);
  console.log('name kept:', await s.T('bw-journey-name').inputValue(), '| title:', await s.txt('[data-testid="bw-title"]', 100));
  await p.locator('[data-testid^="bw-card-"]').first().click(); await p.waitForTimeout(400);
  await s.T('bw-choose-screen').first().click(); await p.waitForTimeout(900);
  await s.shot('first/08-choose-screen');
  const ids = (await s.ids()).filter(i => /pick|choose|bw-screen|picker|option/.test(i)); console.log('picker ids:', ids.join(' ').slice(0, 1500));
  console.log('dialog:', await p.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter(e => !e.closest('[inert]')).at(-1); return d ? (d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) + ' :: ' + d.innerText.replace(/\n+/g, ' | ').slice(0, 900) : '(none)'; }));
});
