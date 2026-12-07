const { chromium } = require("playwright");
const dir = "/home/user/dspack-studio/docs/repositioning/d1-publication/v5/prototypes";
const out = "/tmp/claude-0/s/849537705084/scratchpad/c5/shots/v5";
(async () => {
  const b = await chromium.launch();
  const res = [];
  for (const name of ["a-storyboard", "a-walk", "b-map", "c-script"]) {
    for (const [w, h] of [[1440, 900], [1024, 768], [820, 1180], [390, 844]]) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await p.goto(`file://${dir}/${name}.html`);
      const m = await p.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const r = (s) => { const e = q(s); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), display: cs.display }; };
        const strip = q(".strip");
        return { over: document.documentElement.scrollWidth - window.innerWidth, pageH: document.documentElement.scrollHeight,
          list: r(".list"), stage: r(".stage"), insp: r(".insp"), artboard: r(".artboard"), strip: strip ? { client: strip.clientWidth, scroll: strip.scrollWidth, top: Math.round(strip.getBoundingClientRect().top) } : null, tools: r(".tools"), banner: r(".banner") };
      });
      res.push({ name, w, ...m });
      await p.screenshot({ path: `${out}/${name}-${w}.jpg`, type: "jpeg", quality: 80, fullPage: w <= 820 });
      await p.close();
    }
  }
  // Stress: a nine-step journey with long titles, injected at run time (the prototype file is not changed).
  for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.goto(`file://${dir}/a-storyboard.html`);
    const m = await p.evaluate(() => {
      const strip = document.querySelector(".strip");
      const cards = [...strip.querySelectorAll(".card")]; const arrows = [...strip.querySelectorAll(".arrow")]; const add = strip.querySelector(".add");
      const titles = ["Choose a plan and billing period", "Add dependants and beneficiaries", "Review your coverage summary", "Confirm payroll deductions", "Upload supporting documents", "Done"];
      const words = ["Continue to dependants", "Save and review coverage", "Confirm", "Agree and continue", "Submit enrollment", "Finish"];
      titles.forEach((t, i) => {
        const a = arrows[0].cloneNode(true); a.querySelector("span").textContent = "“" + words[i] + "”"; strip.insertBefore(a, add);
        const c = cards[0].cloneNode(true); c.removeAttribute("aria-current"); c.querySelector("b").textContent = (i + 4) + " · " + t; strip.insertBefore(c, add);
      });
      document.querySelector(".pill").textContent = "Journey · 9 steps";
      const cur = strip.querySelector('[aria-current]'); 
      const vis = [...strip.querySelectorAll(".card")].filter((c) => { const b = c.getBoundingClientRect(); const s = strip.getBoundingClientRect(); return b.left >= s.left && b.right <= s.right; }).length;
      return { client: strip.clientWidth, scroll: strip.scrollWidth, cardsFullyVisible: vis, total: strip.querySelectorAll(".card").length, over: document.documentElement.scrollWidth - window.innerWidth, stripTop: Math.round(strip.getBoundingClientRect().top), viewportH: innerHeight };
    });
    res.push({ name: "a-storyboard-9steps", w, ...m });
    await p.screenshot({ path: `${out}/a-storyboard-9steps-${w}.jpg`, type: "jpeg", quality: 80, fullPage: w <= 820 });
    await p.close();
  }
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
