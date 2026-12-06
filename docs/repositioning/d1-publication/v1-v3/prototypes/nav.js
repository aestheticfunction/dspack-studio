// Prototype behaviour only. The bar takes one row when its content fits and two otherwise, decided by measuring the
// content, not by a fixed width (review B6.1). If the identity row still does not fit, it becomes compact: the brand
// word and the utilities' words go, their accessible names stay. The destinations row scrolls sideways only when it
// must, keeps the current destination in view, and fades only the edge that has more beyond it (B6.2). The project
// name comes from ?name= so the long-name fixture can be shown.
(function () {
  const params = new URLSearchParams(location.search);
  const name = params.get("name");
  if (name) document.querySelectorAll("[data-project-name]").forEach((n) => { n.textContent = name; n.closest("[title]").title = name; });
  const bar = document.querySelector(".bar");
  const dest = bar.querySelector(".dest");
  const id = bar.querySelector(".id");
  const util = bar.querySelector(".util");
  const pad = 32, gap = 16;
  const natural = (el) => { const s = el.style.cssText; el.style.cssText += ";width:max-content;flex:none;overflow:visible"; const w = el.getBoundingClientRect().width; el.style.cssText = s; return w; };
  const fades = () => {
    const more = dest.scrollWidth - dest.clientWidth;
    dest.classList.toggle("fade-l", more > 1 && dest.scrollLeft > 1);
    dest.classList.toggle("fade-r", more > 1 && dest.scrollLeft < more - 1);
  };
  const fit = () => {
    bar.classList.remove("bar--two", "bar--compact");
    const width = bar.clientWidth - pad;
    if (natural(id) + natural(dest) + natural(util) + 2 * gap > width) {
      bar.classList.add("bar--two");
      if (natural(id) + natural(util) + gap > width) bar.classList.add("bar--compact");
    }
    const current = dest.querySelector('[aria-current="page"]');
    if (current) current.scrollIntoView({ block: "nearest", inline: "nearest" });
    fades();
  };
  dest.addEventListener("scroll", fades, { passive: true });
  dest.addEventListener("focusin", (e) => { e.target.scrollIntoView({ block: "nearest", inline: "nearest" }); });
  fit();
  addEventListener("resize", fit);
})();
