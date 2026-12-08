// What makes a layer-only sheet take effect in Chromium? Bare pages with one extra ingredient each; the probe also
// creates a NEW element after the insertion (styled from scratch) to tell "order not applied" from "elements not invalidated".
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = `@layer a { p { color: rgb(255,0,0) } } @layer b { p { color: rgb(0,0,255) } }`;
  const extras = {
    'nothing extra': '',
    '@property rule': `@property --x { syntax: "*"; inherits: false; }`,
    '@property in a layer': `@layer a { @property --x { syntax: "*"; inherits: false; } }`,
    '@font-face': `@font-face { font-family: zz; src: local("Arial"); }`,
    '@keyframes': `@keyframes k { to { opacity: 0 } }`,
    '@keyframes in a layer': `@layer a { @keyframes k { to { opacity: 0 } } }`,
    '@supports block in layer': `@layer a { @supports (color: red) { i { color: red } } }`,
    'universal rule elsewhere': `* { box-sizing: border-box }`,
  };
  for (const [name, extra] of Object.entries(extras)) {
    for (const where of ['prepend', 'append']) {
      const p = await b.newPage(); await p.setContent(`<style>${base}</style><style>${extra}</style><p id=t>x</p>`);
      const r = await p.evaluate(async (where) => {
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const read = (e) => getComputedStyle(e).color; const t = document.getElementById('t');
        const before = read(t);
        const st = document.createElement('style'); st.textContent = '@layer b, a;';
        if (where === 'prepend') document.head.insertBefore(st, document.head.firstChild); else document.head.appendChild(st);
        await frame(); const existing = read(t);
        const n = document.createElement('p'); document.body.appendChild(n); const fresh = read(n);
        st.remove(); await frame(); const existingAfterRemove = read(t); const n2 = document.createElement('p'); document.body.appendChild(n2); const freshAfterRemove = read(n2);
        return { before, existing, fresh, existingAfterRemove, freshAfterRemove };
      }, where);
      // prepend should flip to red (b,a => a wins); append declares nothing new (a, b already first-declared) so nothing should change.
      console.log(name.padEnd(28), where.padEnd(8), JSON.stringify(r));
      await p.close();
    }
  }
  await b.close();
})();
