const H = require('./lib.cjs');
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  await s.T('nav-projects').click(); await p.waitForTimeout(400); await s.T('nav-library').click(); await p.waitForTimeout(2000);
  await s.T('gallery-open').click(); await p.waitForTimeout(4000);
  const r = await p.evaluate(() => { const roots = [...document.querySelectorAll('[inert]')].filter(e => e.closest('[data-testid*="gallery"]') || e.className.toString().includes('cg-')); const out = { inertRoots: roots.length, hidden: 0, live: [], dialogs: 0, classes: [...new Set(roots.map(e => e.className.toString().split(' ')[0]))] };
    for (const t of roots) { if (t.closest('[aria-hidden="true"]')) out.hidden++; for (const e of t.querySelectorAll('[role="alert"],[role="status"],[role="log"],[aria-live]:not([aria-live="off"])')) out.live.push(e.tagName + ' role=' + e.getAttribute('role') + ' live=' + e.getAttribute('aria-live') + ' "' + (e.textContent || '').slice(0, 40) + '"'); out.dialogs += t.querySelectorAll('[role="dialog"],[role="alertdialog"]').length; }
    out.liveCount = out.live.length; out.live = out.live.slice(0, 4); return out; });
  L('Compositions gallery', JSON.stringify(r));
  const g = p.locator('[data-testid*="gallery"]').first(); const snap = await g.ariaSnapshot().catch(() => ''); L('snapshot mentions alert/status:', /- alert|- status/.test(snap), 'lines', snap.split('\n').length);
  await s.shot('x/20-compositions-gallery');
});
