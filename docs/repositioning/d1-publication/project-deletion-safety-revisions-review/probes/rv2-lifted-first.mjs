// Second review, probe 14: the card lifted at the first tap and at rest for the later ones.
//
// Probes 8's runs in the gap above Remove start with the card at rest. The first tap is then made at rest and the later
// ones on a card that has risen under the pointer, which brings Remove towards the tapped place: they show the 2 px and
// reach nothing else. The harm needs the other order. Here the pointer first rests over the card, as an earlier tap or a
// mouse leaves it, so that the card is lifted (where the build lifts it) when the first tap is made at a place measured
// with the card at rest. Six taps by a 16 px contact, 1 to 6 px above Remove's top edge, at its left end and 14 px in,
// with motion as most people have it and with reduced motion.
//
//   node rv2-lifted-first.mjs <sizes|->      RV_BASE, RV_LABEL, RV_OBS, RV_MOTION (no-preference | reduce)
import { appendFileSync } from "node:fs";
import { launch, seed, dims, frames, FIVE, REMOVE, ACTS, rect, touch, watchClicks, clicksSeen, stored, same, differing, r1, args } from "./rv-lib.mjs";
const BASE = process.env.RV_BASE, LABEL = process.env.RV_LABEL ?? "?", OBS = process.env.RV_OBS, MOTION = process.env.RV_MOTION ?? "no-preference";
const b = await launch(); let n = 0, asked = 0, other = 0, changedN = 0, liftedFirst = 0;
for (const size of args(2, ["390x844", "600x960", "768x1024", "1024x768"])) {
  const { width, height } = dims(size);
  const c = await b.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: MOTION, acceptDownloads: true }); const p = await c.newPage();
  await p.goto(BASE + "/"); await seed(p); await watchClicks(p); let clean = await stored(p);
  for (const id of [FIVE[1].id, FIVE[3].id]) for (const across of [0, 14]) for (let up = 1; up <= 6; up++) {
    if (!same(clean, await stored(p))) { await seed(p); await watchClicks(p); clean = await stored(p); }
    await p.keyboard.press("Escape"); await p.mouse.move(1, 1);
    await p.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "center", behavior: "instant" }), REMOVE(id)); await p.waitForTimeout(200);
    const rest = await rect(p, REMOVE(id));
    await p.mouse.move(rest.right - 4, rest.top - 60); await p.waitForTimeout(200);
    const lifted = await rect(p, REMOVE(id)); const x = rest.left + across, y = rest.top - up;
    await clicksSeen(p); const steps = [];
    for (let k = 0; k < 6; k++) {
      const before = await rect(p, REMOVE(id));
      await touch(p, x, y, 16); await p.waitForTimeout(k ? 300 : 80); await frames(p);
      steps.push({ reached: await clicksSeen(p), asking: (await rect(p, ACTS(id))) !== null, removeWas: before ? r1(before.top - rest.top) : null });
    }
    const after = await stored(p), changed = same(clean, after) ? [] : differing(clean, after);
    const o = { artifact: LABEL, motion: MOTION, size, id, across, up, lift: r1(lifted.top - rest.top), asked: steps[0].asking, others: [...new Set(steps.slice(1).flatMap((s) => s.reached).filter((t) => /^project-(open|rename|duplicate|export|build)-/.test(t)).map((t) => t.split("-")[1]))], changed, steps };
    if (OBS) appendFileSync(OBS, JSON.stringify(o) + "\n");
    n++; if (o.lift) liftedFirst++; if (o.asked) { asked++; if (o.others.length) other++; if (changed.length) changedN++; }
    console.log(`${LABEL} ${MOTION} ${size} ${id} ${across} px in, ${up} px above: card ${o.lift ? `lifted ${-o.lift} px` : "not lifted"} at the first tap; ${o.asked ? "asked" : "did not ask"}; ${steps.map((s) => (s.reached.map((t) => t.replace(/^project-(\w+)-.*/, "$1").slice(0, 10)).join("+") || "nothing") + (s.removeWas ? `[${s.removeWas}]` : "")).join(" > ")}${changed.length ? " | stored changed" : ""}`);
  }
  await c.close();
}
await b.close();
console.log(`${LABEL}, ${MOTION}: ${n} sequences of six taps; the card was lifted at the first tap in ${liftedFirst}; the first tap asked in ${asked}; of those, a later tap reached another control in ${other}, and stored records differed after ${changedN}`);
