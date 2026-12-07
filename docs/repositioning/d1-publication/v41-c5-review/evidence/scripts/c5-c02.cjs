const H = require('./lib.cjs');
H.run({ profile: 'form-after', mock: false, wait: 3000 }, async s => {
  const p = s.page;
  await s.T('project-open-' + (await H.projects(p))[0].id).click().catch(() => {}); await s.T('nav-compositions').click(); await p.waitForTimeout(2500);
  if (await s.T('composition-gallery').count()) { await s.T('gallery-open-notification-settings').click(); await p.waitForTimeout(2500); }
  for (const panel of ['inspector', 'library']) if ((await s.T('composition-library').getAttribute('data-' + panel)) === 'open') { await s.T('toggle-' + panel).click(); await p.waitForTimeout(300); }
  const canvas = p.locator('[data-project-canvas="composer"]').first();
  // 1. AX tree of the canvas controls
  const cdp = await p.context().newCDPSession(p); await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const want = new Set(['switch', 'checkbox', 'combobox', 'textbox', 'radio', 'radiogroup', 'button', 'separator', 'ComboBoxSelect', 'MenuListPopup', 'PopUpButton']);
  const ax = nodes.filter(n => !n.ignored && want.has(n.role?.value)).map(n => ({ role: n.role.value, name: n.name?.value, props: Object.fromEntries((n.properties || []).map(x => [x.name, x.value.value])), value: n.value?.value }));
  console.log('AX', JSON.stringify(ax.filter(a => /often|summary|weekends|Anything|test email/.test(a.name || '')), null, 0));
  // 2. DOM facts
  const dom = () => p.evaluate(() => { const c = document.querySelector('[data-project-canvas="composer"]'); const q = s => c.querySelector(s); const sel = q('select'), sw = q('[role=switch]'), cb = q('[role=checkbox]'), ta = q('textarea'); return { select: { value: sel.value, idx: sel.selectedIndex, ro: sel.getAttribute('aria-readonly'), disabled: sel.disabled, tab: sel.tabIndex, pres: sel.getAttribute('data-presentation') }, sw: { checked: sw.getAttribute('aria-checked'), ro: sw.getAttribute('aria-readonly'), disabled: sw.disabled, tab: sw.tabIndex }, cb: { checked: cb.getAttribute('aria-checked'), ro: cb.getAttribute('aria-readonly'), disabled: cb.disabled }, ta: { value: ta.value, readOnly: ta.readOnly, disabled: ta.disabled, name: ta.name }, formNames: [...c.querySelectorAll('[name]')].map(e => e.tagName + ':' + e.getAttribute('name')), inert: !!c.closest('[inert]') }; });
  console.log('DOM0', JSON.stringify(await dom()));
  const note = async () => (await s.T('action-note').count()) ? (await s.T('action-note').innerText()).replace(/\n+/g, ' | ') : '(no note)';
  const live = () => p.evaluate(() => [...document.querySelectorAll('[aria-live],[role=status],[role=alert]')].filter(e => e.innerText.trim() && !e.closest('[inert]')).map(e => (e.getAttribute('data-testid') || e.className || e.tagName) + '[' + (e.getAttribute('role') || '') + '/' + (e.getAttribute('aria-live') || '') + ']: ' + e.innerText.trim().replace(/\n+/g, ' ').slice(0, 120)));
  const active = () => p.evaluate(() => { const a = document.activeElement; return a.tagName + (a.getAttribute('role') ? '[' + a.getAttribute('role') + ']' : '') + ':' + (a.getAttribute('aria-label') || a.id || a.getAttribute('data-testid') || ''); });
  // 3. pointer
  const sw = canvas.getByRole('switch'); await sw.click(); await p.waitForTimeout(400);
  console.log('SWITCH click ->', await note(), '| focus', await active()); console.log('LIVE', JSON.stringify(await live()));
  await s.shot('c02-pressed-switch-1440');
  await canvas.getByText('Include weekends').click(); await p.waitForTimeout(300); console.log('CHECKBOX label click ->', await note(), '| focus', await active());
  const sel = canvas.locator('select'); await sel.click(); await p.waitForTimeout(400); console.log('SELECT click ->', await note(), '| focus', await active(), '| open?', await p.evaluate(() => document.querySelector('[data-project-canvas="composer"] select').matches(':open, :popover-open') ).catch(() => 'n/a'));
  await s.shot('c02-pressed-select-1440');
  // 4. keyboard on select
  const keyTest = async k => { await s.T('action-note').getByRole('button').click().catch(() => {}); await sel.focus(); const pr = p.evaluate(() => new Promise(res => { const el = document.querySelector('[data-project-canvas="composer"] select'); el.addEventListener('keydown', e => setTimeout(() => res(e.defaultPrevented), 0), { once: true }); })); await p.keyboard.press(k); const dp = await pr; await p.waitForTimeout(150); return `${k}: prevented=${dp} value="${await sel.inputValue()}" note=${(await s.T('action-note').count()) ? 'yes' : 'no'}`; };
  for (const k of ['PageDown', 'Escape', 'Home']) console.log('  KEY', await keyTest(k));
  await sel.focus(); await p.keyboard.press('Tab'); console.log('Tab from select ->', await active());
  // 5. programmatic change (as AT may)
  await p.evaluate(() => { const el = document.querySelector('[data-project-canvas="composer"] select'); el.value = 'weekly'; el.selectedIndex = 2; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(200); console.log('after scripted change', JSON.stringify((await dom()).select));
  // 6. textarea typing / paste
  const ta = canvas.locator('textarea'); await ta.click(); await p.keyboard.type('hello'); await p.waitForTimeout(200); console.log('TEXTAREA type ->', JSON.stringify((await dom()).ta), '|', await note());
  // 7. switch via keyboard
  await sw.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(200); console.log('SWITCH Space ->', (await dom()).sw.checked, '|', await note());
  await s.T('action-note').getByRole('button').click().catch(() => {});
  // focus ring screenshot
  await sw.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await canvas.screenshot({ path: H.SH + 'c02-switch-focus-ring.jpg', type: 'jpeg', quality: 85 });
  // 8. tab order through canvas
  await p.evaluate(() => document.querySelector('[data-project-canvas="composer"] select').focus()); const order = []; for (let i = 0; i < 6; i++) { order.push(await active()); await p.keyboard.press('Tab'); } console.log('TAB ORDER', order.join(' -> '));
  // 9. the action button: what it would send
  await canvas.getByRole('button', { name: 'Send a test email' }).click(); await p.waitForTimeout(500); console.log('BUTTON ->', await note());
  console.log('DOM1', JSON.stringify(await dom()));
  console.log('LIVE end', JSON.stringify(await live()));
  // 10. select tool: does selecting an element still work on a shown control?
  if (await s.T('tool-select').count()) { await s.T('tool-select').click(); await p.waitForTimeout(300); await sw.click({ force: true }); await p.waitForTimeout(400); console.log('SELECT TOOL ->', await s.txt('[data-testid="stage-line"]', 200), '|', await note()); await s.T('tool-select').click(); } else console.log('tool ids', (await s.ids()).filter(i => /tool|select/.test(i)).join(' '));
});
