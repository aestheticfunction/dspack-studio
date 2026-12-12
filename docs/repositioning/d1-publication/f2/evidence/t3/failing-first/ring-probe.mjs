import { chromium } from "playwright";
const tokens = {
  light: { background: "oklch(1 0 0)", card: "oklch(1 0 0)", foreground: "oklch(0.141 0.005 285.823)", primary: "oklch(0.21 0.006 285.885)", secondary: "oklch(0.967 0.001 286.375)", destructive: "oklch(0.577 0.245 27.325)", ring: "oklch(0.705 0.015 286.067)", mutedfg: "oklch(0.552 0.016 285.938)" },
  dark: { background: "oklch(0.141 0.005 285.823)", card: "oklch(0.21 0.006 285.885)", foreground: "oklch(0.985 0 0)", primary: "oklch(0.92 0.004 286.32)", secondary: "oklch(0.274 0.006 286.033)", destructive: "oklch(0.704 0.191 22.216)", ring: "oklch(0.552 0.016 285.938)", mutedfg: "oklch(0.705 0.015 286.067)" },
};
const b = await chromium.launch(); const p = await b.newPage();
const out = await p.evaluate((tokens) => {
  const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d", { willReadFrequently: true });
  const rgb = (stack) => { x.clearRect(0,0,1,1); for (const s of stack) { x.fillStyle = s; x.fillRect(0,0,1,1); } return [...x.getImageData(0,0,1,1).data].slice(0,3); };
  const lum = ([r,g,b]) => { const f = (v) => { v/=255; return v<=0.04045? v/12.92 : ((v+0.055)/1.055)**2.4; }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); };
  const cr = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((m,n)=>n-m); return +((hi+0.05)/(lo+0.05)).toFixed(2); };
  const res = {};
  for (const [mode, t] of Object.entries(tokens)) {
    const bg = rgb([t.background]), card = rgb([t.card]);
    const destr = mode === "dark" ? rgb([t.background, `color-mix(in oklab, ${t.destructive} 60%, transparent)`]) : rgb([t.destructive]);
    res[mode] = {};
    for (const name of ["ring", "foreground", "mutedfg", "primary"]) {
      const r = rgb([t[name]]);
      res[mode][name] = { vsBackground: cr(r, bg), vsCard: cr(r, card), vsPrimaryFill: cr(r, rgb([t.primary])), vsSecondaryFill: cr(r, rgb([t.secondary])), vsDestructiveFill: cr(r, destr) };
    }
    res[mode].destructiveText = { whiteOnFill: cr(rgb(["oklch(0.985 0 0)"]), destr), whiteOnUnsoftened: cr(rgb(["oklch(0.985 0 0)"]), rgb([t.destructive])) };
    res[mode].linkText = { primaryOnBg: cr(rgb([t.primary]), bg), primaryOnCard: cr(rgb([t.primary]), card) };
  }
  return res;
}, tokens);
console.log(JSON.stringify(out, null, 1));
await b.close();
