// K2: Projects first visit, fresh profile, three widths, both appearances
const H = require('./lib.cjs');
(async () => {
  for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) {
    await H.run({ profile: 'fresh-' + w, w, h, mock: false, wait: 3500 }, async s => {
      const p = s.page;
      await s.shot('p01-projects-first-' + w);
      await s.shot('p01-projects-first-' + w + '-full', { fullPage: true });
      const m = await p.evaluate(() => {
        const r = e => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top + scrollY), Math.round(b.height), Math.round(b.width)]; };
        const q = s => document.querySelector(s);
        const hs = [...document.querySelectorAll('h1,h2,h3')].filter(e => !e.closest('[inert]')).map(e => e.tagName + ':' + e.innerText.trim().slice(0, 70) + '@' + Math.round(e.getBoundingClientRect().top + scrollY));
        const inert = [...document.querySelectorAll('[inert]')].map(e => ({ tid: e.getAttribute('data-testid'), hidden: e.getAttribute('aria-hidden'), box: r(e), focusables: e.querySelectorAll('a,button,input,select,textarea,[tabindex]').length }));
        return { hs, inert, overflow: document.documentElement.scrollWidth - innerWidth, docH: document.documentElement.scrollHeight, title: document.title };
      });
      console.log(w, JSON.stringify(m));
      if (w === 1440) { console.log('TEXT', await s.txt('main', 3000)); console.log('IDS', (await s.ids()).join(' ')); }
    });
  }
})();
