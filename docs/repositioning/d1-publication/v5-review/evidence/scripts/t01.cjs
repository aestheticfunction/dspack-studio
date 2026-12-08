// Tour one journey at one width: Overview (cards, outline), Storyboard, Screen. PROJECT, FLOW, W, Hh, TAG env.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/' + (process.env.PROFILE || 'v5') + '.ids.json', 'utf8'));
const PROJECT = process.env.PROJECT || 'Benefits enrollment', FLOW = process.env.FLOW || 'flow.three', Wd = +(process.env.W || 1440), Hh = +(process.env.Hh || 900), TAG = process.env.TAG || 'three', SEL = process.env.SEL;
H.run({ profile: process.env.PROFILE || 'v5', w: Wd, h: Hh }, async (s) => {
  const p = s.page; const pre = `v5/${TAG}-${Wd}`;
  await s.T('nav-projects').click(); await s.T('project-open-' + ids[PROJECT]).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  const frame = s.T('build-frame');
  const attrs = async () => p.evaluate(() => { const f = document.querySelector('[data-testid="build-frame"]'); return Object.fromEntries([...f.attributes].filter(a => a.name.startsWith('data-')).map(a => [a.name, a.value])); });
  console.log('frame', JSON.stringify(await attrs()));
  const openList = async () => { if (!(await s.T('bw-list').isVisible().catch(() => false))) { await s.T('bw-toggle-list').click(); await p.waitForTimeout(300); } };
  await openList(); await s.T('bw-journey-' + FLOW).click(); await p.waitForTimeout(1500);
  if (Wd < 900 && await s.T('bw-list-close').count()) { await s.T('bw-list-close').click().catch(() => {}); await p.waitForTimeout(300); }
  const m = async (tag) => { const r = await p.evaluate(() => {
      const q = (t) => document.querySelector(`[data-testid="${t}"]`); const b = (e) => e ? (({ x, y, width, height }) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(width), h: Math.round(height) }))(e.getBoundingClientRect()) : null;
      const strip = q('bw-strip'); const cards = [...document.querySelectorAll('[data-testid^="bw-card-"]')]; const sb = strip && strip.getBoundingClientRect();
      const whole = strip ? cards.filter(c => { const r = c.getBoundingClientRect(); return r.left >= sb.left - 1 && r.right <= sb.right + 1; }).length : null;
      const sel = cards.find(c => c.getAttribute('aria-selected') === 'true' || c.getAttribute('aria-current')); const sr = sel && sel.getBoundingClientRect();
      const ov = q('bw-overview'); const ob = ov && ov.getBoundingClientRect(); const ovWhole = ov ? cards.filter(c => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }).length : null;
      return { over: document.documentElement.scrollWidth - innerWidth, pageH: document.documentElement.scrollHeight, vh: innerHeight, stage: b(q('bw-stage')), artboard: b(q('bw-artboard')), board: b(q('bw-board')), strip: b(strip), cards: cards.length, stripWhole: whole, selInStrip: sr && sb ? (sr.left >= sb.left - 1 && sr.right <= sb.right + 1) : null, selLabel: sel ? sel.innerText.replace(/\n+/g, ' / ').slice(0, 60) : null, ovWhole, list: b(q('bw-list')), insp: b(q('bw-inspector')), mountedThumbs: document.querySelectorAll('[data-testid^="bw-card-"] [inert], [data-testid^="bw-card-"] [aria-hidden="true"]').length, nodes: document.querySelectorAll('*').length };
    }); console.log(tag, JSON.stringify(r)); };
  for (const stop of ['overview', 'storyboard', 'screen']) {
    await s.T('bw-stop-' + stop).click(); await p.waitForTimeout(1800);
    if (stop === 'storyboard' && SEL) { await p.locator(`[data-testid="bw-card-${SEL}"]`).click().catch(e => console.log('sel fail')); await p.waitForTimeout(1500); }
    await s.shot(`${pre}-${stop}`); await m(stop);
    if (stop === 'overview' && await s.T('bw-overview-outline').count()) { await s.T('bw-overview-outline').click(); await p.waitForTimeout(700); await s.shot(`${pre}-outline`); await s.T('bw-overview-cards').click().catch(() => {}); await p.waitForTimeout(500); }
  }
  console.log('frame end', JSON.stringify(await attrs()));
});
