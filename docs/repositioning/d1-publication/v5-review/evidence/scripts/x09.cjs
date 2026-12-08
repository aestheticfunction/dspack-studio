// Thumbnails: what is inside them (live regions, dialogs, focusables) and what the accessibility tree exposes. Build vs Compositions.
const fs = require('fs'); const H = require('./lib.cjs');
const ids = JSON.parse(fs.readFileSync(H.S + '/profiles/v5.ids.json', 'utf8')); const PID = ids['Benefits enrollment'];
const probe = (sel) => { const out = { thumbs: 0, live: 0, liveRaw: [], dialogs: 0, focusable: 0, inert: 0, hidden: 0, silenced: 0 };
  for (const t of document.querySelectorAll(sel)) { out.thumbs++; if (t.closest('[inert]')) out.inert++; if (t.closest('[aria-hidden="true"]')) out.hidden++;
    for (const e of t.querySelectorAll('[role="alert"],[role="status"],[role="log"],[aria-live]:not([aria-live="off"])')) { out.live++; if (out.liveRaw.length < 3) out.liveRaw.push(e.tagName + ' role=' + e.getAttribute('role') + ' live=' + e.getAttribute('aria-live')); }
    out.silenced += t.querySelectorAll('[aria-live="off"],[data-live-silenced],[role="presentation"],[role="none"]').length; out.dialogs += t.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog').length;
    out.focusable += [...t.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(e => e.tabIndex >= 0 && !e.closest('[inert]')).length; }
  return out; };
H.run({ profile: 'v5' }, async (s) => {
  const p = s.page; const L = (...a) => console.log(...a);
  await s.T('nav-projects').click(); await s.T('project-open-' + PID).click(); await s.T('build-frame').waitFor(); await p.waitForTimeout(800);
  await s.T('bw-journey-flow.nine').click(); await p.waitForTimeout(1500); await s.T('bw-stop-overview').click(); await p.waitForTimeout(2000);
  L('Build overview thumbs', JSON.stringify(await p.evaluate(probe, '.bw-thumb')));
  const snap = await s.T('bw-overview').ariaSnapshot(); L('Build overview aria snapshot (first lines):\n' + snap.split('\n').slice(0, 14).join('\n')); L('snapshot mentions alert/status/dialog:', /alert|status|dialog/.test(snap));
  // Compositions gallery: the Sample
  await s.T('nav-projects').click(); await p.waitForTimeout(400); await s.T('nav-library').click(); await p.waitForTimeout(2500);
  const gal = await p.evaluate(() => [...new Set([...document.querySelectorAll('[class*="cg-"]')].map(e => e.className.split(' ')[0]))].join(' ')); L('gallery classes', gal);
  L('ids', (await s.ids()).filter(x => /gallery|view-/.test(x)).slice(0, 12).join(' '));
  if (await s.T('view-gallery').count()) { await s.T('view-gallery').click(); await p.waitForTimeout(2500); }
  L('gallery classes after', await p.evaluate(() => [...new Set([...document.querySelectorAll('[class*="cg-"]')].map(e => e.className.split(' ')[0]))].join(' ')));
  for (const sel of ['.cg-thumb', '.cg-card [inert]', '[data-testid^="gallery-thumb"]']) L('Compositions', sel, JSON.stringify(await p.evaluate(probe, sel)));
  await s.shot('x/20-compositions-gallery');
});
