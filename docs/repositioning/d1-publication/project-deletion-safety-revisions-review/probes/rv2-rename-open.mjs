// Second review, probe 12: a Rename field left open, and Remove then pressed six times at one place.
//
// Probe 8 found that a tap in the gap above Remove can reach Duplicate after a cancel when a Rename field was open at the
// first press, because closing the field moves the cards. Its five seeded projects move Remove by 5 px at most in the
// direction that matters. This probe asks what a larger movement does: the projects here have names of graded length, so
// that a name which is one line in its field is one, two, three or more lines on its card, and the card grows by that
// much when the field closes. The field is on the card whose Remove is pressed (someone starts to rename a project, then
// removes it instead) or on the card before it. Remove is pressed in its middle and 3 px inside its top and bottom edges:
// never outside it.
//
//   node rv2-rename-open.mjs <sizes|-> <modes|-> <places|->      RV_BASE, RV_LABEL, RV_OBS as in the other probes
//
// Disposable projects in a local artifact on loopback only. A Rename field that closes saves the name it holds, which
// rewrites the project list's record at every build; so the projects are seeded afresh before every sequence, and what is
// counted is copies made (a new project's records), files downloaded, projects removed and a project opened.
import { appendFileSync } from "node:fs";
import { launch, seed, dims, frames, REMOVE, ACTS, rect, touch, watchClicks, clicksSeen, stored, differing, same, r1, args } from "./rv-lib.mjs";
const BASE = process.env.RV_BASE, LABEL = process.env.RV_LABEL ?? "?", OBS = process.env.RV_OBS;
const WORDS = "A project named at some length by someone who writes names out in full and does not stop when the line does but carries on".split(" ");
const named = (n) => { let s = ""; for (const w of WORDS) { if ((s + " " + w).length > n) break; s = s ? s + " " + w : w; } return s; };
const P = [
  { id: "rn-a", name: "Alpha", description: "" },
  { id: "rn-b", name: named(36), description: "" },
  { id: "rn-c", name: named(58), description: "Short." },
  { id: "rn-d", name: named(84), description: "" },
  { id: "rn-e", name: named(122), description: "Last." },
];
const RENAME = (id) => `[data-testid="project-rename-${id}"]`;
const sizes = args(2, ["320x568", "390x844", "768x1024"]), modes = args(3, ["touch16", "mouse"]), places = args(4, ["mid", "bottom"]);
const say = (o) => { if (OBS) appendFileSync(OBS, JSON.stringify(o) + "\n"); };
const b = await launch(); let n = 0, bad = 0;
for (const size of sizes) for (const mode of modes) {
  const { width, height } = dims(size);
  const c = await b.newContext({ viewport: { width, height }, hasTouch: mode !== "mouse", acceptDownloads: true }); const p = await c.newPage();
  let downloads = 0; p.on("download", () => downloads++);
  await p.goto(BASE + "/");
  for (let i = 0; i < P.length; i++) for (const on of ["same", "before"]) for (const place of places) for (const aim of ["middle", "3 px inside the top edge", "3 px inside the bottom edge"]) {
    if (on === "before" && i === 0) continue;
    const card = P[i].id, field = P[on === "same" ? i : i - 1].id;
    await seed(p, P); await watchClicks(p); const clean = await stored(p); downloads = 0;
    if (mode === "mouse") await p.locator(RENAME(field)).click(); else await p.locator(RENAME(field)).tap();
    await frames(p);
    const fieldOpen = await p.evaluate(() => document.activeElement?.tagName === "INPUT");
    await p.evaluate(([q, place, h]) => { const r = document.querySelector(q).getBoundingClientRect(); scrollBy({ top: place === "mid" ? (r.top + r.bottom) / 2 - h / 2 : r.bottom - h + 12, behavior: "instant" }); }, [REMOVE(card), place, height]);
    await frames(p);
    const r0 = await rect(p, REMOVE(card)), stillOpen = await p.evaluate(() => document.activeElement?.tagName === "INPUT");
    if (!r0 || !fieldOpen || !stillOpen || r0.top < 0 || r0.bottom > height) { say({ artifact: LABEL, size, mode, card, on, place, aim, unplaced: true, fieldOpen, stillOpen }); continue; }
    const x = (r0.left + r0.right) / 2, y = aim === "middle" ? (r0.top + r0.bottom) / 2 : aim.includes("top") ? r0.top + 3 : r0.bottom - 3;
    await clicksSeen(p); const steps = []; let shift = null;
    for (let k = 0; k < 6; k++) {
      if (mode === "mouse") await p.mouse.click(x, y); else await touch(p, x, y, 16);
      await p.waitForTimeout(80); await frames(p);
      const reached = await clicksSeen(p), asking = (await rect(p, ACTS(card))) !== null, now = await rect(p, REMOVE(card)), onProjects = (await p.getByTestId("projects-grid").count()) > 0;
      const off = now ? r1(now.top - r0.top) : null; if (shift === null && off !== null && !(LABEL === "main" && asking)) shift = off;
      steps.push({ reached, asking, off, onProjects });
    }
    const after = await stored(p), changed = same(clean, after) ? [] : differing(clean, after);
    const copies = changed.filter((s) => s.includes(".flows.") && s.endsWith("added")).length, removed = changed.filter((s) => s.includes(".flows.") && s.endsWith("gone")).length; // the published runs were made with "removed" here, which the library never writes: their `removed` is always 0, and the summariser counts a removal from the press that reached the removing button
    const opened = steps.some((s) => !s.onProjects), asked = steps[0].asking, others = [...new Set(steps.flatMap((s) => s.reached).filter((t) => /^project-(open|rename|duplicate|export|build)-/.test(t)).map((t) => t.split("-")[1]))];
    const o = { artifact: LABEL, size, mode, card, on, place, aim, asked, shift, copies, removed, downloads, opened, others, steps };
    say(o); n++; if (copies || removed || downloads || opened) bad++;
    console.log(`${LABEL} ${size} ${mode} field on the ${on === "same" ? "same card" : "card before"}, Remove of ${card} at ${place}, pressed at its ${aim}: ${asked ? "asked" : "did not ask"}; Remove ${shift === null ? "not shown again" : `moved ${shift} px`}; ${steps.map((s) => (s.reached.map((t) => t.replace(/^project-(\w+)-.*/, "$1").slice(0, 12)).join("+") || "nothing") + (s.asking ? "?" : "")).join(" > ")} | copies ${copies}, removed ${removed}, downloaded ${downloads}${opened ? ", a project opened" : ""}`);
    if (mode === "mouse") await p.mouse.move(2, height - 2);
  }
  await c.close();
}
await b.close();
console.log(`${LABEL}: ${n} sequences; something copied, removed, downloaded or opened in ${bad}`);
