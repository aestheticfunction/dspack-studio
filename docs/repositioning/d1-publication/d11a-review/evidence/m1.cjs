// Independent measurements. Usage: node m1.cjs [full] [before]
const { chromium } = require('playwright');
const fs = require('fs');
const FULL = process.argv.includes('full'), BEFORE = process.argv.includes('before');
const BASE = BEFORE ? 'http://127.0.0.1:3316/' : 'http://127.0.0.1:3315/';
const SIZES = [[1440, 900], [1280, 800], [820, 1180], [390, 844]];
const rows = [];
async function measure(p, label) {
  const m = await p.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const f = q('[data-project-canvas="composer"]:not(.cl-frame--kept)');
    const fr = f ? f.getBoundingClientRect() : null;
    const cv = q('.cl-canvas'); const cr = cv ? cv.getBoundingClientRect() : null;
    const st = q('[data-testid="version-status"]'); const sr = st ? st.getBoundingClientRect() : null;
    const pri = q('[data-testid="version-bar"] [data-primary="true"]') || q('[data-primary="true"]'); const pr = pri ? pri.getBoundingClientRect() : null;
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const small = [];
    for (const el of document.querySelectorAll('header a[href], header button, header select, main button, main select, main summary, main [role="tab"], main a[href], main input')) {
      if (el.closest('[data-project-canvas]')) continue;
      if (el.closest('details:not([open])') && el.tagName !== 'SUMMARY') continue;
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) small.push((el.getAttribute('data-testid') || el.textContent.trim().slice(0, 18) || el.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    }
    const open = (id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' && !e.hidden; };
    return {
      frameTop: fr ? Math.round(fr.top) : null, frameW: fr ? Math.round(fr.width) : null,
      canvasW: cr ? Math.round(cr.width) : null, canvasShare: cr ? +(cr.width / innerWidth * 100).toFixed(1) : null,
      overflowX: document.documentElement.scrollWidth - innerWidth,
      status: st ? st.innerText.replace(/\s+/g, ' ').trim() : null, statusBox: sr ? Math.round(sr.width) + 'x' + Math.round(sr.height) + '@' + Math.round(sr.left) + ',' + Math.round(sr.top) : null,
      primary: pri ? pri.innerText.trim() : null, primaryBox: pr ? Math.round(pr.width) + 'x' + Math.round(pr.height) + '@' + Math.round(pr.left) + ',' + Math.round(pr.top) : null,
      primaryInView: pr ? pr.top >= 0 && pr.bottom <= innerHeight && pr.left >= 0 && pr.right <= innerWidth : null,
      nPrimary: document.querySelectorAll('[data-primary="true"]').length,
      lib: open('cl-library'), insp: open('cl-inspector'), guide: !!q('[data-testid="first-run"]') || !!q('[data-testid="first-run-strip"]'),
      small,
    };
  });
  // Tab sequence from the focused skip link
  const skip = p.locator('a[href^="#"]').first();
  await skip.focus();
  const seq = []; let at = {};
  for (let i = 1; i <= 16; i++) {
    await p.keyboard.press('Tab');
    const id = await p.evaluate(() => { const a = document.activeElement; return a.getAttribute('data-testid') || (a.getAttribute('data-primary') ? 'primary' : '') || a.textContent.trim().slice(0, 16) || a.tagName; });
    const isPri = await p.evaluate(() => document.activeElement.getAttribute('data-primary') === 'true');
    seq.push(id);
    if (id === 'version-select' && !at.picker) at.picker = i;
    if (id === 'version-status' && !at.status) at.status = i;
    if (isPri && !at.primary) at.primary = i;
  }
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  rows.push({ label, ...m, tab: at, seq: seq.slice(0, 13).join(' > ') });
}
async function ensureLibrary(p) {
  if (!(await p.locator('[data-testid="version-bar"]').count())) { await p.getByTestId('nav-library').click(); }
  await p.locator('[data-project-canvas="composer"]:not(.cl-frame--kept)').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(700);
}
async function setA2ui(p, idx) { const s = p.getByTestId('a2ui-version-select'); if (await s.count()) { await s.selectOption({ index: idx }); await p.waitForTimeout(700); } const d = p.getByRole('button', { name: 'Dismiss' }); if (await d.count()) await d.first().click().catch(() => {}); await p.waitForTimeout(200); }
(async () => {
  const b = await chromium.launch(FULL ? { args: ['--font-render-hinting=full'] } : {});
  for (const profile of ['fresh', 'returning']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await ensureLibrary(p);
    if (profile === 'returning') { const d = p.getByTestId('guide-dismiss'); await d.scrollIntoViewIfNeeded(); await d.click(); await p.waitForTimeout(300); }
    for (const state of BEFORE ? ['approved'] : ['approved', 'draft']) {
      if (state === 'draft') { await p.setViewportSize({ width: 1440, height: 900 }); await p.reload({ waitUntil: 'networkidle' }); await ensureLibrary(p); await setA2ui(p, 0); await p.getByTestId('create-draft').click(); await p.waitForTimeout(1200); }
      for (const [w, h] of SIZES) {
        await p.setViewportSize({ width: w, height: h });
        await p.reload({ waitUntil: 'networkidle' }); await ensureLibrary(p);
        for (const [ai, an] of [[0, '0.9.1'], [1, '1.0']]) {
          await setA2ui(p, ai);
          await measure(p, `${profile} ${state} ${w}x${h} A2UI ${an} default-panels`);
          if (w >= 1280 && !BEFORE) {
            // inspector open (status opens the Publish panel)
            await p.getByTestId('version-status').click(); await p.waitForTimeout(500);
            await measure(p, `${profile} ${state} ${w}x${h} A2UI ${an} after-status-click`);
            if (w === 1440) { if (!(await p.evaluate(() => { const e = document.getElementById('cl-library'); return e && e.getBoundingClientRect().width > 0; }))) { await p.getByTestId('toggle-library').click(); await p.waitForTimeout(400); } await measure(p, `${profile} ${state} ${w}x${h} A2UI ${an} both-open`); }
            // both closed
            for (const t of ['library', 'inspector']) { if (await p.evaluate((t) => { const e = document.getElementById('cl-' + t); return !!e && e.getBoundingClientRect().width > 0 && !e.hidden; }, t)) { await p.getByTestId('toggle-' + t).click(); await p.waitForTimeout(300); } }
            await measure(p, `${profile} ${state} ${w}x${h} A2UI ${an} both-closed`);
            await p.reload({ waitUntil: 'networkidle' }); await ensureLibrary(p);
          }
        }
        await setA2ui(p, 0);
      }
    }
    await ctx.close();
  }
  await b.close();
  const out = __dirname + `/../out/measure-${BEFORE ? 'before' : 'after'}-${FULL ? 'full' : 'default'}.json`;
  fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log([r.label.padEnd(58), 'top', r.frameTop, 'fw', r.frameW, 'cv', r.canvasW, r.canvasShare + '%', 'ovf', r.overflowX, '| tab', JSON.stringify(r.tab), '| pri', JSON.stringify(r.primary), r.primaryInView, 'n' + r.nPrimary, '| st', r.statusBox, '| small', r.small.length, '| lib', r.lib, 'insp', r.insp, 'guide', r.guide].join(' '));
})().catch(e => { console.error(e); process.exit(1); });
