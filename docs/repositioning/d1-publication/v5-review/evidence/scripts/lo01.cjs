// Chromium: does inserting or removing a stylesheet that holds only @layer statements restyle anything?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); console.log('chromium', b.version());
  const variants = {
    'inline rules, same <style>': `<style>@layer a, b; @layer a { p { color: rgb(255,0,0) } } @layer b { p { color: rgb(0,0,255) } }</style><p id=t>x</p>`,
    'no pre-declared order (first-use order)': `<style>@layer a { p { color: rgb(255,0,0) } } @layer b { p { color: rgb(0,0,255) } }</style><p id=t>x</p>`,
    'two <style> sheets': `<style>@layer a { p { color: rgb(255,0,0) } }</style><style>@layer b { p { color: rgb(0,0,255) } }</style><p id=t>x</p>`,
    'many elements + :where reset': `<style>@layer u { .k { border: 1px solid; padding: 4px } }</style><style>@layer r { :where(*) { border: 0 solid; padding: 0 } }</style>` + '<div>'.repeat(5) + '<p id=t class=k>x</p>' + '</div>'.repeat(5),
  };
  const inserts = { 'layer-only': (o) => `@layer ${o};`, 'with empty * {}': (o) => `@layer ${o}; * {}`, 'with * {--lo:1}': (o) => `@layer ${o}; * { --lo-probe: 1 }`, 'with unrelated rule': (o) => `@layer ${o}; #nothing-here { color: red }` };
  for (const [vn, html] of Object.entries(variants)) {
    for (const [iname, mk] of Object.entries(inserts)) {
      const p = await b.newPage(); await p.setContent(html);
      const order = vn.includes('reset') ? 'r, u' : 'b, a';
      const prop = vn.includes('reset') ? 'padding-top' : 'color';
      const r = await p.evaluate(async ({ css, prop }) => {
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const t = document.getElementById('t'); const read = () => getComputedStyle(t).getPropertyValue(prop);
        const before = read();
        const st = document.createElement('style'); st.textContent = css; document.head.insertBefore(st, document.head.firstChild);
        const sync = read(); await frame(); const afterInsert = read();
        // force a recalc of the element only, to learn what the "true" value is now
        t.classList.add('zz'); const forced = read(); t.classList.remove('zz');
        st.remove(); const syncRm = read(); await frame(); const afterRemove = read();
        t.classList.add('zz'); const forcedRm = read(); t.classList.remove('zz');
        return { before, sync, afterInsert, forced, syncRm, afterRemove, forcedRm };
      }, { css: mk(order), prop });
      const ok = r.afterInsert !== r.before && r.afterRemove === r.before;
      console.log((ok ? 'RESTYLES ' : 'STALE    ') + vn.padEnd(40) + ' | ' + iname.padEnd(20) + ' | ' + JSON.stringify(r));
      await p.close();
    }
  }
  await b.close();
})();
