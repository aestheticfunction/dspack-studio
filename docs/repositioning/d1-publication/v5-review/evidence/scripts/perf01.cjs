// Independent repeat of V5's Overview timing (e2e/v5.ts timeOverview), on my fixture: 3, 12 and 20 steps (shadcn), 1440 x 900.
// Reports per-sample times, so the ratio's spread can be read. REPS env = repetitions of the whole measurement in one page.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
const REPS = +(process.env.REPS || 5), THROTTLE = +(process.env.THROTTLE || 0);
const timeOverview = () => new Promise(async (res) => {
  const t0 = performance.now();
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true }));
  const drawn = () => { const grid = document.querySelector('[data-testid="bw-overview"]'); const board = grid && grid.closest('.bw-journey__main'); if (!grid || !board) return false; const b = board.getBoundingClientRect();
    return [...grid.querySelectorAll('[role="option"][data-state="ready"]')].every((card) => { const r = card.getBoundingClientRect(); if (r.bottom <= b.top || r.top >= b.bottom) return true; return !!(card.querySelector('.bw-thumb[data-mounted="true"] .bw-thumb__scale')?.textContent || '').trim(); }); };
  let frames = 0; const tick = () => { if (drawn()) { const g = document.querySelector('[data-testid="bw-overview"]'); res({ ms: performance.now() - t0, frames, mounted: g.querySelectorAll('.bw-thumb[data-mounted="true"]').length, stage: document.querySelector('[data-testid="bw-stage"]').querySelectorAll('*').length }); } else { frames++; requestAnimationFrame(tick); } }; tick();
});
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page;
  if (THROTTLE) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); }
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length, med = (x) => { const y = [...x].sort((a, b) => a - b); return y[Math.floor(y.length / 2)]; };
  const out = [];
  for (let rep = 0; rep < REPS; rep++) {
    const row = {};
    for (const f of ['three', 'twelve', 'twenty']) {
      await s.T('bw-journey-flow.' + f).click(); await p.waitForTimeout(700); await s.T('bw-stop-storyboard').click(); await s.T('bw-strip').waitFor(); await p.waitForTimeout(500);
      const ms = []; let last;
      for (let i = 0; i < 10; i++) { last = await p.evaluate(timeOverview); ms.push(last.ms); await p.keyboard.press('2'); await s.T('bw-strip').waitFor(); await p.waitForTimeout(120); }
      row[f] = { mean: mean(ms), med: med(ms), min: Math.min(...ms), max: Math.max(...ms), mounted: last.mounted, stage: last.stage, ms: ms.map(x => Math.round(x)) };
    }
    out.push(row);
    console.log(`rep ${rep}: 3=${row.three.mean.toFixed(1)} [${row.three.ms}] 12=${row.twelve.mean.toFixed(1)} 20=${row.twenty.mean.toFixed(1)} [${row.twenty.ms}] | mean ratio 12=${(row.twelve.mean / row.three.mean).toFixed(2)} 20=${(row.twenty.mean / row.three.mean).toFixed(2)} | median ratio 20=${(row.twenty.med / row.three.med).toFixed(2)} | counts 20: mounted ${row.twenty.mounted} stage ${row.twenty.stage}`);
  }
  fs.writeFileSync(H.S + '/logs/perf-' + (process.env.TAG || 'quiet') + '.json', JSON.stringify(out, null, 1));
});
