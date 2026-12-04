// Migration: make user state in the BEFORE build as a user would, then open the review build with that storage.
const { chromium } = require('playwright');
const fs = require('fs');
const B = 'http://127.0.0.1:3316/', A = 'http://127.0.0.1:3315/';
const shot = (p, n) => p.screenshot({ path: __dirname + '/../shots/' + n + '.png' });
const txt = async (p, sel, n = 3000) => (await p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : '(none)'; }, sel)).replace(/\n+/g, ' | ').slice(0, n);
const dump = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
const which = process.argv[2];

const { spawn } = require('child_process');
const PORT = 3317, O = `http://127.0.0.1:${PORT}/`;
const DIR = __dirname + '/../out/profile-' + which + '-' + process.pid;
const serve = (root) => new Promise((res) => { const c = spawn('node', [__dirname + '/serve.mjs'], { env: { ...process.env, ROOT: root, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.once('data', () => res(c)); });
const stop = (c) => new Promise((res) => { c.once('exit', res); c.kill(); });
let CTX, BR;
async function before(fn) { const srv = await serve(__dirname + '/../before/out-experimental'); BR = await chromium.launch(); CTX = await BR.newContext({ viewport: { width: 1440, height: 900 } }); const p = await CTX.newPage(); p.setDefaultTimeout(8000); await p.goto(O, { waitUntil: 'networkidle' }); await p.getByTestId('nav-library').click(); await p.waitForTimeout(900); try { await fn(p); } catch (e) { console.log('BEFORE PHASE ERROR', String(e).slice(0, 400)); console.log('tids', (await p.evaluate(() => [...new Set([...document.querySelectorAll('main [data-testid]')].filter(e => e.getBoundingClientRect().width).map(e => e.getAttribute('data-testid')))].join(', '))).slice(0, 900)); } const ls = await dump(p); await p.close(); await stop(srv); return ls; }
async function after(ls, fn) { const srv = await serve(__dirname + '/../after/out-experimental'); const p = await CTX.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); await p.goto(O, { waitUntil: 'networkidle' }); const now = await dump(p); for (const k of Object.keys(ls)) if (/drafts|versions/.test(k)) console.log('   storage carried to same origin:', k.split('.').pop(), now[k] === ls[k]); console.log('   build is after:', await p.locator('[data-testid="seg-compositions"]').count() > 0 || 'home'); if (!(await p.locator('[data-testid="version-bar"]').count())) await p.getByTestId('nav-library').click(); await p.waitForTimeout(1500); console.log('   segments present', await p.locator('[data-testid="seg-compositions"]').count()); await fn(p); if (errs.length) console.log('PAGE ERRORS', errs); const out = await dump(p); await BR.close(); await stop(srv); return out; }
const list = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid^="library-item-"]')].map(e => e.innerText.replace(/\n+/g, ' | ').replace(/^(.{0,22}).*?(\| v\d.*)$/, '$1 $2')));
const picker = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid="version-select"] optgroup')].map(g => g.label + ': ' + [...g.querySelectorAll('option')].map(o => o.textContent + (o.selected ? '*' : '')).join(', ')));
const skipped = (p) => p.evaluate(() => [...document.querySelectorAll('[data-testid="sample-skipped"]')].map(e => e.innerText.replace(/\n+/g, ' | ') + ' @y' + Math.round(e.getBoundingClientRect().top) + ' in ' + (e.closest('aside,header,main,section')?.id || e.closest('aside,header,main,section')?.className || '?')));
const approveBefore = async (p) => { await p.getByTestId('run-checks').click(); await p.waitForTimeout(3000); console.log('   before bar:', await txt(p, '[data-testid="authoring-bar"]', 200)); await p.getByTestId('approve').first().click(); await p.waitForTimeout(500); await p.getByTestId('approve-confirm-button').click(); await p.waitForTimeout(1500); console.log('   before: after approve list', await list(p)); };
(async () => {
  let ls;
  if (which === 'search-v2') {
    ls = await before(async (p) => {
      await p.getByTestId('library-item-hotel-search').click(); await p.waitForTimeout(800);
      await p.getByTestId('create-draft').click(); await p.waitForTimeout(1200);
      await p.getByTestId('edit-summary').fill('MY EDIT: asks where and when to stay.'); await p.getByTestId('edit-summary').blur(); await p.waitForTimeout(500);
      console.log('   before: blocked text', await txt(p, '[data-testid="approval-blocked"]', 300));
      await p.getByTestId('mask-fix').click(); await p.waitForTimeout(800);
      await approveBefore(p);
      // also: withdraw Hotel results v1, to carry a withdrawal record
      await p.getByTestId('library-item-hotel-results').click(); await p.waitForTimeout(800);
      await p.locator('[data-testid="version-menu"] summary').click(); await p.getByTestId('version-withdraw').click(); await p.waitForTimeout(500);
      await p.locator('[data-testid="withdraw-confirm"] button').first().click(); await p.waitForTimeout(1000);
      console.log('   before: after withdraw list', await list(p));
    });
  } else if (which === 'results-draft') {
    ls = await before(async (p) => {
      await p.getByTestId('library-item-hotel-results').click(); await p.waitForTimeout(800);
      await p.locator('label', { hasText: /v2/ }).first().click(); await p.waitForTimeout(900);
      if (!(await p.getByTestId('inspector').isVisible().catch(() => false))) { await p.getByTestId('toggle-inspector').click(); await p.waitForTimeout(500); } await p.getByTestId('tab-design').click(); await p.waitForTimeout(400);
      await p.getByTestId('edit-summary').fill('MY DRAFT EDIT of hotel results.'); await p.getByTestId('edit-summary').blur(); await p.waitForTimeout(800);
      console.log('   before: list', await list(p));
    });
  } else if (which === 'results-v2-approved') {
    ls = await before(async (p) => {
      await p.getByTestId('library-item-hotel-results').click(); await p.waitForTimeout(800);
      await p.locator('label', { hasText: /v2/ }).first().click(); await p.waitForTimeout(900);
      if (!(await p.getByTestId('inspector').isVisible().catch(() => false))) { await p.getByTestId('toggle-inspector').click(); await p.waitForTimeout(500); } await p.getByTestId('tab-design').click(); await p.waitForTimeout(400);
      await p.getByTestId('edit-summary').fill('MY APPROVED EDIT of hotel results.'); await p.getByTestId('edit-summary').blur(); await p.waitForTimeout(800);
      await approveBefore(p);
      // approve v2 for A2UI 1.0 as well
      await p.getByTestId('a2ui-version-select').selectOption({ index: 1 }); await p.waitForTimeout(900);
      const ap = p.getByTestId('approve-protocol'); console.log('   before: approve-protocol control', await ap.count()); if (await ap.count()) { await ap.first().click(); await p.waitForTimeout(600); const c = p.locator('[data-testid="approve-protocol-confirm"] button, .cl-approve-pop button').first(); if (await c.count()) { await c.click(); await p.waitForTimeout(1000); } }
      await p.getByTestId('a2ui-version-select').selectOption({ index: 0 }); await p.waitForTimeout(600);
    });
  }
  fs.writeFileSync(__dirname + `/../out/ls-before-${which}.json`, JSON.stringify(ls, null, 1));
  console.log('before keys:', Object.keys(ls).map(k => k.replace('composer.experimental.workspace.', '') + ':' + ls[k].length).join(', '));
  const out = await after(ls, async (p) => {
    console.log('AFTER list:', await list(p));
    console.log('AFTER skipped notices:', await skipped(p));
    for (const id of ['hotel-search', 'hotel-results']) {
      await p.getByTestId('library-item-' + id).click(); await p.waitForTimeout(900);
      console.log(`AFTER ${id}: picker`, await picker(p), '| status', await txt(p, '[data-testid="version-status"]'), '| primary', await p.locator('[data-primary="true"]').allInnerTexts());
      const opts = await p.locator('[data-testid="version-select"] option').allTextContents();
      for (const o of opts) { await p.getByTestId('version-select').selectOption({ label: o }); await p.waitForTimeout(700); console.log(`    ${o}:`, await txt(p, '[data-testid="version-status"]'), '| primary', await p.locator('[data-primary="true"]').allInnerTexts()); }
      await p.getByTestId('version-status').click(); await p.waitForTimeout(500);
      console.log(`    PUBLISH (${id}, last option):`, await txt(p, '[data-testid="tabpanel-publish"]', 900));
    }
    if (which === 'search-v2') { await p.getByTestId('library-item-hotel-search').click(); await p.waitForTimeout(700); await p.getByTestId('version-select').selectOption({ label: 'v2' }); await p.waitForTimeout(700); console.log('MASKED v2 PUBLISH:', await txt(p, '[data-testid="tabpanel-publish"]', 2500)); await shot(p, 'g1-masked-v2-publish-1440'); }
    await shot(p, `g1-${which}-library-1440`);
    await p.getByTestId('seg-playground').click(); await p.waitForTimeout(900);
    console.log('AFTER playground:', (await txt(p, '.cl-canvas', 1300)).replace(/^.*?Reserve a hotel/, 'Reserve a hotel'));
    await shot(p, `g1-${which}-playground-1440`);
    if (which === 'search-v2') { await p.getByTestId('seg-agents').click(); await p.waitForTimeout(900); console.log('AGENTS:', (await txt(p, '[data-testid="agents-view"]', 3000)).replace(/^.*?Eligible for local/, 'Eligible for local')); await shot(p, 'g1-masked-agents-1440'); }
  });
  // preservation check: device definitions before vs after
  const names = (ls) => { const o = {}; for (const k of Object.keys(ls)) { if (!/workspace\.(drafts|versions|library)$/.test(k)) continue; try { const d = JSON.parse(ls[k]); const s = JSON.stringify(d); o[k.split('.').pop()] = { len: s.length, mine: (s.match(/MY [A-Z ]*EDIT[^"\\]*/g) || []).slice(0, 3), ids: [...new Set((s.match(/"id":"(hotel-[a-z-]+)","version":\d+|"composition":"(hotel-[a-z-]+)","version":\d+/g) || []))].slice(0, 8) }; } catch (e) { o[k] = 'unparsed'; } } return o; };
  console.log('STORAGE before:', JSON.stringify(names(ls)));
  console.log('STORAGE after :', JSON.stringify(names(out)));
  for (const k of Object.keys(ls)) if (/drafts|versions/.test(k)) console.log('  ', k.split('.').pop(), 'identical after load:', ls[k] === out[k]);
})().catch(e => { console.error(e); process.exit(1); });
