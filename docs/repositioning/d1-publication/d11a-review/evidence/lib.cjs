const { chromium } = require('playwright');
const AFTER = 'http://127.0.0.1:3315/', BEFORE = 'http://127.0.0.1:3316/';
async function open(opts = {}) {
  const b = await chromium.launch(opts.launch || {});
  const ctx = await b.newContext({ viewport: { width: opts.w || 1440, height: opts.h || 900 }, deviceScaleFactor: opts.dsf || 1, ...(opts.ctx || {}) });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 200)); });
  const ext = [];
  p.on('request', r => { const u = r.url(); if (!u.startsWith(opts.base || AFTER) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u.slice(0, 120)); });
  await p.goto(opts.base || AFTER, { waitUntil: 'networkidle' });
  return { b, ctx, p, errs, ext };
}
// visible interactive elements in reading order
async function controls(p, rootSel) {
  return p.evaluate((rootSel) => {
    const root = rootSel ? document.querySelector(rootSel) : document.body;
    const out = [];
    for (const el of root.querySelectorAll('a[href],button,input,select,textarea,summary,[role="tab"],[role="radio"],[role="button"],[tabindex]')) {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
      const name = (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 70);
      out.push({ tag: el.tagName.toLowerCase(), tid: el.getAttribute('data-testid') || '', name, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), dis: el.disabled || el.getAttribute('aria-disabled') === 'true' });
    }
    return out;
  }, rootSel);
}
module.exports = { open, controls, AFTER, BEFORE };
