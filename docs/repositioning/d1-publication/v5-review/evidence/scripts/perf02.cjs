// Alternative measure: main-thread work (CDP Performance metrics: Script + Layout + RecalcStyle), not frame-quantized wall time.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
const REPS = +(process.env.REPS || 4);
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page; const c = await p.context().newCDPSession(p); await c.send('Performance.enable');
  const work = async () => { const m = Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return (m.ScriptDuration + m.LayoutDuration + m.RecalcStyleDuration) * 1000; };
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  const med = (x) => { const y = [...x].sort((a, b) => a - b); return y[Math.floor(y.length / 2)]; }, mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
  for (let rep = 0; rep < REPS; rep++) {
    const row = {};
    for (const f of ['three', 'twelve', 'twenty']) {
      await s.T('bw-journey-flow.' + f).click(); await p.waitForTimeout(700); await s.T('bw-stop-storyboard').click(); await s.T('bw-strip').waitFor(); await p.waitForTimeout(500);
      const w = [];
      for (let i = 0; i < 10; i++) { const a = await work(); await p.keyboard.press('1'); await s.T('bw-overview').waitFor(); await p.waitForTimeout(350); w.push((await work()) - a); await p.keyboard.press('2'); await s.T('bw-strip').waitFor(); await p.waitForTimeout(250); }
      row[f] = { mean: mean(w), med: med(w), w: w.map(x => Math.round(x)) };
    }
    console.log(`rep ${rep}: work ms 3=${row.three.med.toFixed(1)} 12=${row.twelve.med.toFixed(1)} 20=${row.twenty.med.toFixed(1)} | median ratio 12=${(row.twelve.med / row.three.med).toFixed(2)} 20=${(row.twenty.med / row.three.med).toFixed(2)} | mean ratio 20=${(row.twenty.mean / row.three.mean).toFixed(2)} | 3:[${row.three.w}] 20:[${row.twenty.w}]`);
  }
});
