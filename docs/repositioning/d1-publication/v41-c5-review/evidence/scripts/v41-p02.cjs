// K3/K4/K5: create a shadcn project, Build first visit, starter -> result, focus, bridge
const H = require('./lib.cjs');
const DS = process.env.DS || 'shadcn';
(async () => {
  for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
    await H.run({ profile: 'k3-' + DS + '-' + w, w, h, mock: false, wait: 2500 }, async s => {
      const p = s.page;
      if (await s.T('projects-intro').count()) {
        await s.T('start-' + DS).click(); await s.T('new-project-name').fill(DS === 'shadcn' ? 'Benefits enrollment' : 'Leave requests'); await s.T('new-project-create').click();
      }
      await s.T('build-home').waitFor(); await p.waitForTimeout(3500);
      await s.shot(`p02-build-first-${DS}-${w}`);
      if (w !== 820) await s.shot(`p02-build-first-${DS}-${w}-full`, { fullPage: true });
      const m = await p.evaluate(() => {
        const r = id => { const e = document.querySelector(`[data-testid="${id}"]`); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top + scrollY), Math.round(b.height)]; };
        const st = [...document.querySelectorAll('[data-testid^="starter-ex."]')].map(e => { const b = e.getBoundingClientRect(); return e.getAttribute('data-testid').replace('starter-', '') + '@' + Math.round(b.top) + '+' + Math.round(b.height) + ':' + e.innerText.replace(/\n+/g, ' / ').slice(0, 70); });
        const order = [...document.querySelectorAll('[data-testid="build-home"] h1,[data-testid="build-home"] h2')].map(e => e.tagName + ':' + e.innerText.slice(0, 50) + '@' + Math.round(e.getBoundingClientRect().top));
        return { vh: innerHeight, composer: r('build-composer'), avail: r('availability-build'), intro: r('build-intro'), starters: r('build-starters'), journeys: r('journey-starters'), st, order, overflow: document.documentElement.scrollWidth - innerWidth };
      });
      console.log(w, JSON.stringify(m, null, 0));
      if (w === 1440) { console.log('AVAIL', await s.txt('[data-testid="availability-build"]', 700)); console.log('LEAD', await s.txt('[data-testid="build-home"]', 500)); }
      // targets at phone
      if (w === 390) console.log('TARGETS', JSON.stringify(await p.evaluate(() => ['nav-create','nav-surfaces','build-kind-screen','build-kind-flow','build-model','build-settings','build-run','build-tour-start'].map(id => { const e = document.querySelector(`[data-testid="${id}"]`); if (!e) return id + ':none'; const b = (e.closest('label') || e).getBoundingClientRect(); return id + ':' + Math.round(b.width) + 'x' + Math.round(b.height); }))));
      // K5: choose the first starter
      const first = p.locator('[data-testid^="starter-ex."]').first();
      const fid = await first.getAttribute('data-testid'); await first.click();
      await p.waitForTimeout(5000);
      const after = async label => console.log(label, JSON.stringify(await p.evaluate(() => { const a = document.activeElement; const turns = [...document.querySelectorAll('[data-testid^="build-turn-"]')].map(e => e.getAttribute('data-testid') + '@' + Math.round(e.getBoundingClientRect().top)); const canv = [...document.querySelectorAll('[data-testid^="build-canvas-"]')].map(e => { const b = e.getBoundingClientRect(); return e.getAttribute('data-testid') + '@' + Math.round(b.top) + '..' + Math.round(b.bottom); }); const live = [...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')].filter(e => e.innerText.trim()).map(e => (e.getAttribute('role') || e.getAttribute('aria-live')) + ':' + e.innerText.trim().slice(0, 90)); const br = document.querySelector('[data-testid="build-bridge"]') || [...document.querySelectorAll('p')].find(e => /Build is for exploring/.test(e.innerText)); return { scrollY: Math.round(scrollY), vh: innerHeight, active: a && (a.getAttribute('data-testid') || a.tagName), activeLabel: a && (a.getAttribute('aria-label') || a.getAttribute('aria-labelledby')), turns, canv, live, starters: !!document.querySelector('[data-testid="build-starters"]'), bridge: br ? Math.round(br.getBoundingClientRect().top) + ':' + br.innerText.slice(0, 200) : null }; })));
      console.log('first starter', fid); await after('after-starter');
      await s.shot(`p02-result-${DS}-${w}`);
      if (w === 1440) {
        // second via Starting points
        await s.T('build-show-starters').click(); await p.waitForTimeout(600);
        await p.locator('[data-testid^="starter-ex."]').nth(2).click(); await p.waitForTimeout(5000);
        await after('after-second'); await s.shot(`p02-second-result-${DS}-${w}`);
        // Build button with empty prompt: focus stays?
        await s.T('build-run').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
        console.log('build-run attrs', JSON.stringify(await p.evaluate(() => { const e = document.querySelector('[data-testid="build-run"]'); return { disabled: e.disabled, ariaDisabled: e.getAttribute('aria-disabled'), active: document.activeElement.getAttribute('data-testid') || document.activeElement.tagName, describedby: e.getAttribute('aria-describedby'), title: e.title }; })));
        await after('after-empty-build');
        // typed prompt + Build button
        await s.T('build-prompt').fill('a form to enroll in a health plan'); await s.T('build-run').click(); await p.waitForTimeout(5000);
        await after('after-typed-build'); await s.shot(`p02-typed-result-${DS}-${w}`);
        await s.shot(`p02-typed-result-${DS}-${w}-full`, { fullPage: true });
      }
    });
  }
})();
