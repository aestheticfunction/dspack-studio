const { chromium } = require('playwright');
const S = '/tmp/claude-0/s/849537705084/scratchpad/r13';
const SH = process.env.SHOTS || (S + '/shots/');
const URL = process.env.URL || 'http://localhost:3530/';
// persistent profile so one-shot scripts continue the same browser state
async function open(o = {}) {
  const profile = S + '/profiles/' + (o.profile || 'fresh');
  const ctx = await chromium.launchPersistentContext(profile, { viewport: { width: o.w || 1440, height: o.h || 900 }, deviceScaleFactor: o.dsf || +(process.env.DSF || 1) });
  const page = ctx.pages()[0] || await ctx.newPage();
  const log = [], net = [];
  page.on('console', m => { if (m.type() === 'error') log.push('console ' + m.text().slice(0, 300)); });
  page.on('pageerror', e => log.push('pageerror ' + e.message.slice(0, 300)));
  page.on('request', r => { const u = r.url(); if (/\/api\/|\/runner\/|harness/.test(u) || r.method() !== 'GET') net.push(r.method() + ' ' + u); });
  if (o.mock !== false) {
    await page.route('**/api/**', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"offline"}' }));
    await page.route('**/api/models', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: ['scripted'], blocks: { enabled: true, references: ['shadcn', 'astryx'], blocks: ['records-table', 'auth-form', 'guide-steps'] } }) }));
  }
  if (o.init) await page.addInitScript(o.init);
  if (o.goto !== false) { await page.goto(o.url || URL, { waitUntil: 'networkidle' }); await page.waitForTimeout(o.wait || 1200); }
  const T = id => page.getByTestId(id);
  const shot = async (name, a = {}) => { const jpg = !!process.env.DSF; await page.screenshot({ path: SH + name + (jpg ? '.jpg' : '.png'), ...(jpg ? { type: 'jpeg', quality: 80 } : {}), ...a }); };
  const txt = async (sel, n = 1500) => (await page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : '(none)'; }, sel)).replace(/\n+/g, ' | ').slice(0, n);
  const ids = async (root = 'body') => page.evaluate(r => [...document.querySelector(r).querySelectorAll('[data-testid]')].filter(e => e.offsetParent !== null || e.getClientRects().length).map(e => e.getAttribute('data-testid')), root);
  const storage = async () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
  const settled = async () => { await page.waitForFunction(() => { const p = document.querySelector('[data-testid="check-pill"]'); return p && !['checking', 'running'].includes(p.getAttribute('data-state')); }, null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(400); };
  return { ctx, page, T, shot, txt, ids, storage, settled, log, net, close: () => ctx.close() };
}
module.exports = { open, S, SH, URL };
// run(opts, fn): always closes the context
module.exports.run = async (o, fn) => { const s = await open(o); try { await fn(s); } catch (e) { console.log('ERR', String(e).slice(0, 600)); try { await s.shot('error-' + Date.now()); } catch {} } finally { if (s.log.length) console.log('LOG', s.log.slice(0, 6)); await s.close(); } };
module.exports.panel = async (s, which, want = true) => { const a = await s.T('composition-library').getAttribute('data-' + which); if ((a === 'open') !== want) { await s.T('toggle-' + which).click(); await s.page.waitForTimeout(300); } };
module.exports.tree = async s => s.page.evaluate(() => [...document.querySelectorAll('[data-testid^="structure-start"], [data-testid="structure-tree"] [data-testid^="structure-"]')].filter((e, i, a) => a.indexOf(e) === i && !e.getAttribute('data-testid').includes('toggle')).map(e => e.getAttribute('data-testid').replace('structure-', '') + '=' + e.innerText.replace(/\n+/g, ' ')).join(' ; '));
module.exports.insert = async (s, key, pos, component, label) => {
  await s.T('structure-' + key).click(); await s.T('tt-add').click(); await s.T('tt-pos-' + pos).check({ force: true }); await s.T('tt-component-' + component).check({ force: true });
  if (label != null) await s.T('tt-label').fill(label);
  await s.T('tt-add-confirm').click(); await s.page.waitForTimeout(700);
  const err = (await s.T('tt-error').count()) ? await s.T('tt-error').innerText() : null; if (err) { console.log('  insert error:', err); await s.page.keyboard.press('Escape'); }
  return err;
};
const H = module.exports;
H.idbDump = page => page.evaluate(async () => { const dbs = await indexedDB.databases(); const out = {}; for (const d of dbs) { out[d.name] = await new Promise(res => { const r = indexedDB.open(d.name); r.onsuccess = () => { const db = r.result; const names = [...db.objectStoreNames]; if (!names.length) { db.close(); return res({}); } const tx = db.transaction(names, 'readonly'); const o = {}; let n = names.length; names.forEach(s => { const g = tx.objectStore(s).getAll(); g.onsuccess = () => { const k = tx.objectStore(s).getAllKeys(); k.onsuccess = () => { o[s] = Object.fromEntries(k.result.map((key, i) => [key, g.result[i]])); if (!--n) { db.close(); res(o); } }; }; }); }; r.onerror = () => res('err'); }); } return out; });
H.projects = page => page.evaluate(() => JSON.parse(localStorage.getItem('composer.projects.v1') ?? '[]').map(p => ({ id: p.id, name: p.name, source: p.source })));
H.newProject = async (s, name, source) => { await s.T('nav-projects').click(); await s.T('new-project-name').fill(name); await s.T('new-source-' + source).click(); await s.T('new-project-create').click(); await s.T('build-prompt').waitFor(); return (await H.projects(s.page)).filter(p => p.name === name).at(-1).id; };
H.openProject = async (s, id) => { await s.T('nav-projects').click(); await s.T('project-open-' + id).click(); await s.page.waitForTimeout(500); };
H.comps = async s => { await s.T('nav-compositions').click(); await s.T('composition-library').waitFor(); await s.page.waitForTimeout(700); await s.settled(); };
H.openList = async s => { const lib = s.T('composition-library'); if ((await lib.getAttribute('data-library')) === 'open') return; if ((await lib.getAttribute('data-layout')) === 'narrow' && (await lib.getAttribute('data-inspector')) === 'open') await s.page.keyboard.press('Escape'); const o = s.T('empty-open-list').or(s.T('toggle-library')); await o.first().click(); await s.page.waitForTimeout(300); };
H.newComp = async (s, name, purpose) => { await H.openList(s); if (await s.T('view-compositions').isVisible()) await s.T('view-compositions').click(); await s.T('new-composition-open').click(); await s.T('new-composition-name').fill(name); await s.T('new-composition-purpose').selectOption(purpose); await s.T('new-composition-create').click(); await s.T('new-composition-form').waitFor({ state: 'detached' }); await s.page.waitForTimeout(600); await s.settled(); };
H.ins = async (s, key, pos, component, label) => { await H.openList(s); await s.T('view-structure').click(); return H.insert(s, key, pos, component, label); };
H.approve = async s => { await H.panel(s, 'inspector'); if (!(await s.T('approve').count())) { await s.T('run-checks').click(); await s.page.waitForTimeout(300); await s.settled(); } await s.T('approve').click(); await s.T('approve-confirm-button').click(); await s.page.waitForTimeout(1000); };
H.summary = async s => { const st = await s.storage(); const out = {}; for (const [k, v] of Object.entries(st)) { let d = v.length + 'b'; try { const j = JSON.parse(v); if (k.endsWith('.drafts')) d = 'drafts:' + j.data.drafts.map(x => x.id + ' v' + x.version + ' "' + x.name + '" [' + JSON.stringify(x.states[0].template).length + ']').join(','); else if (k.endsWith('.versions')) d = 'approved:' + j.data.approved.map(x => x.id + ' v' + x.version + ' "' + x.name + '"').join(','); else if (k.endsWith('.context')) d = JSON.stringify(j.data); else if (k.endsWith('.promotions')) d = JSON.stringify(j.data).slice(0, 200); } catch {} out[k.replace('composer.experimental.workspace.', 'W.')] = d; } return out; };
H.menu = page => page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('[role="menu"] [role^="menuitem"]')) out.push(e.getAttribute('role') + ':' + e.innerText.replace(/\n+/g, ' ') + ' checked=' + e.getAttribute('aria-checked') + ' id=' + e.getAttribute('data-testid')); return out.join(' | '); });
