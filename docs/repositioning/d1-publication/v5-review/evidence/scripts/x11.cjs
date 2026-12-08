const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
H.run({ profile: 'v5', w: 390, h: 844 }, async (s) => {
  const p = s.page;
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  await s.T('bw-toggle-list').click(); await p.waitForTimeout(300); await s.T('bw-journey-flow.twelve').click(); await p.waitForTimeout(1200);
  if (await s.T('bw-list').isVisible().catch(() => false)) await s.T('bw-list-close').click().catch(() => {});
  for (const stop of ['storyboard', 'screen']) { await s.T('bw-stop-' + stop).click(); await p.waitForTimeout(900);
    for (const c of ['s8', 's3', 's4']) { if (stop === 'storyboard') { await p.locator(`[data-testid="bw-card-${c}"]`).scrollIntoViewIfNeeded().catch(() => {}); await p.locator(`[data-testid="bw-card-${c}"]`).click().catch(() => {}); await p.waitForTimeout(900); }
      console.log(stop, c, JSON.stringify(await p.evaluate(() => { const a = document.querySelector('[data-testid="bw-artboard"]'); const chain = []; let e = a; for (let i = 0; e && i < 5; i++, e = e.parentElement) { const cs = getComputedStyle(e); chain.push((e.getAttribute('data-testid') || e.className.toString().split(' ')[0]) + ':' + e.clientWidth + '/' + e.scrollWidth + ':' + cs.overflowX); } const inner = a.querySelector('[data-project-canvas]'); return { pageOver: document.documentElement.scrollWidth - innerWidth, line: document.querySelector('[data-testid="bw-step-line"]').innerText.replace(/\n+/g, ' ').slice(0, 50), chain, canvas: inner && inner.clientWidth + '/' + inner.scrollWidth + ':' + getComputedStyle(inner).overflowX }; })));
      if (stop === 'screen') break; } }
  await s.T('bw-mode-walk').click(); await p.waitForTimeout(900);
  console.log('walk', JSON.stringify(await p.evaluate(() => { const c = document.querySelector('[data-testid="bw-walk"] [data-project-canvas]'); let e = c, chain = []; for (let i = 0; e && i < 5; i++, e = e.parentElement) chain.push((e.getAttribute('data-testid') || e.className.toString().split(' ')[0]) + ':' + e.clientWidth + '/' + e.scrollWidth + ':' + getComputedStyle(e).overflowX); return { pageOver: document.documentElement.scrollWidth - innerWidth, chain }; })));
});
