// A2UI 1.0 fresh profile: is Create draft reachable for a sample version? Where are Test and the version menu at each width?
const { open, controls } = require('./lib.cjs');
const shot = (p, n) => p.screenshot({ path: __dirname + '/../shots/' + n + '.png' });
const all = async (p) => (await controls(p, 'body')).filter(c => /draft|test|withdraw|restore|approve/i.test(c.name + c.tid));
(async () => {
  for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
    const { b, p, errs } = await open({ w, h });
    await p.getByTestId('nav-library').click(); await p.waitForTimeout(1000);
    console.log(`\n== ${w}x${h} A2UI 0.9.1 (v4)`);
    console.log('status:', (await p.getByTestId('version-status').innerText()).replace(/\n/g, ' '));
    for (const c of await all(p)) console.log('   ', c.y, c.x, c.w + 'x' + c.h, c.tid, '·', c.name);
    const sel = p.getByTestId('a2ui-version-select');
    console.log('a2ui select visible', await sel.isVisible());
    await sel.selectOption({ index: 1 }); await p.waitForTimeout(800);
    console.log(`== ${w}x${h} A2UI 1.0 (v4)`);
    console.log('status:', (await p.getByTestId('version-status').innerText()).replace(/\n/g, ' '));
    for (const c of await all(p)) console.log('   ', c.y, c.x, c.w + 'x' + c.h, c.tid, '·', c.name);
    await shot(p, `q1-lib-1.0-${w}`);
    // open publish panel and list again
    await p.getByTestId('version-status').click(); await p.waitForTimeout(600);
    console.log('-- with Publish panel open');
    for (const c of await all(p)) console.log('   ', c.y, c.x, c.w + 'x' + c.h, c.tid, '·', c.name);
    await shot(p, `q1-lib-1.0-publish-${w}`);
    // version menu
    const vm = p.locator('[data-testid="version-menu"] summary');
    console.log('version-menu summaries', await vm.count(), 'visible', await vm.first().isVisible().catch(() => false));
    console.log('errs', errs.filter(e => !/8787|ERR_CONNECTION_REFUSED/.test(e)));
    await b.close();
  }
})();
