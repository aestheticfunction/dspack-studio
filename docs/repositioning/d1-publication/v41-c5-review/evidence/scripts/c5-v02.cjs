const H = require('./lib.cjs');
(async () => {
  for (const w of [1440, 1024, 820, 390]) {
    await H.run({ profile: 'form-after', w, h: w === 390 ? 844 : 900 }, async (s) => {
      const projs = await H.projects(s.page);
      const id = projs.find(p => /Benefits/.test(p.name)).id;
      await H.openProject(s, id);
      await H.comps(s);
      const m = await s.page.evaluate(() => {
        const lib = document.querySelector('[data-testid="composition-library"]');
        const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), getComputedStyle(e).display, getComputedStyle(e).position]; };
        return { layout: lib.getAttribute('data-layout'), library: lib.getAttribute('data-library'), inspector: lib.getAttribute('data-inspector'),
          kids: [...lib.children].map(c => (c.getAttribute('data-testid') || c.className || c.tagName) + ':' + Math.round(c.getBoundingClientRect().width) + 'x' + Math.round(c.getBoundingClientRect().height)).slice(0, 8),
          over: document.documentElement.scrollWidth - innerWidth };
      });
      console.log(w, JSON.stringify(m));
      await s.shot('v5/ref-compositions-' + w);
      if (w === 1440) {
        // Build's live thumbnails today: how many, and what they cost
        await s.T('nav-build').click(); await s.page.waitForTimeout(1500);
        const t = await s.page.evaluate(() => { const th = [...document.querySelectorAll('[data-testid^="starter-thumb-"]')]; return { thumbs: th.length, nodesInThumbs: th.reduce((n, e) => n + e.querySelectorAll('*').length, 0), allNodes: document.querySelectorAll('*').length, inert: th.filter(e => e.closest('[inert]') || e.hasAttribute('inert')).length, size: th[0] ? [Math.round(th[0].getBoundingClientRect().width), Math.round(th[0].getBoundingClientRect().height)] : null }; });
        console.log('build thumbs', JSON.stringify(t));
      }
    });
  }
})();
