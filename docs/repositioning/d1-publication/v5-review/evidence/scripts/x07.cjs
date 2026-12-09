// Light appearance and phone sheets. env W, Hh; THEME (testid suffix) default neutral-light.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
const Wd = +(process.env.W || 1440), Hh = +(process.env.Hh || 900), THEME = process.env.THEME || 'neutral-light';
H.run({ profile: 'v5', w: Wd, h: Hh }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a); const pre = `light/${THEME}-${Wd}`;
  await s.T('nav-settings').click(); await p.waitForTimeout(600);
  L('themes', (await s.ids()).filter(x => x.startsWith('theme-')).join(' '));
  await s.T('theme-' + THEME).click(); await p.waitForTimeout(600);
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(900);
  const narrow = Wd < 900;
  const openList = async () => { if (!(await s.T('bw-list').isVisible().catch(() => false))) { await s.T('bw-toggle-list').click(); await p.waitForTimeout(400); } };
  await openList(); if (narrow) await s.shot(`${pre}-list-sheet`);
  await s.T('bw-journey-flow.twelve').click(); await p.waitForTimeout(1500);
  if (narrow && await s.T('bw-list-close').count() && await s.T('bw-list').isVisible().catch(() => false)) { await s.T('bw-list-close').click().catch(() => {}); await p.waitForTimeout(300); }
  await s.T('bw-stop-overview').click(); await p.waitForTimeout(1500); await s.shot(`${pre}-overview-12`);
  await s.T('bw-stop-storyboard').click(); await p.waitForTimeout(1200); await p.locator('[data-testid="bw-card-s3"]').click().catch(() => {}); await p.waitForTimeout(1200); await s.shot(`${pre}-storyboard-12`);
  if (narrow) { await s.T('bw-toggle-inspector').click(); await p.waitForTimeout(600); await s.shot(`${pre}-inspector-sheet`); L('sheet', await p.evaluate(() => { const d = document.querySelector('[data-testid="bw-inspector"]'); return d && { role: d.getAttribute('role'), modal: d.getAttribute('aria-modal'), focusIn: d.contains(document.activeElement) }; })); await p.keyboard.press('Escape'); await p.waitForTimeout(400); L('focus after esc', await p.evaluate(() => document.activeElement?.getAttribute('data-testid'))); }
  await s.T('bw-stop-screen').click(); await p.waitForTimeout(1200); await s.shot(`${pre}-screen-12`);
  await s.T('bw-stop-storyboard').click(); await p.waitForTimeout(600);
  await s.T('bw-mode-walk').click(); await p.waitForTimeout(1200); await s.shot(`${pre}-walk`);
  L('walk over', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await s.T('bw-mode-edit').click(); await p.waitForTimeout(500);
  // contrast spot-check of chrome text
  L('contrast', JSON.stringify(await p.evaluate(() => { const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); }; const bgOf = (e) => { while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; e = e.parentElement; } return 'rgb(255,255,255)'; };
    const out = {}; for (const t of ['bw-step-line', 'bw-mode-walk', 'bw-stop-overview', 'bw-add-step']) { const e = document.querySelector(`[data-testid="${t}"]`); if (!e) continue; const c = getComputedStyle(e).color, b = bgOf(e); if (/oklch|color\(/.test(c + b)) { out[t] = c + ' on ' + b; continue; } const l1 = lum(c), l2 = lum(b); out[t] = ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); } const sm = document.querySelector('[data-testid^="bw-card-"] .bw-card__moves, [data-testid^="bw-card-"] small'); return out; })));
  await s.T('nav-settings').click(); await p.waitForTimeout(500); await s.T('theme-default').click().catch(async () => { console.log('no theme-default'); }); await p.waitForTimeout(400);
});
