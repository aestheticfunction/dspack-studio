// Experiment 8: how long preparing a copy, planning a restore and the whole staged restore take, so the interaction
// specification can say what progress a designer needs to see. One machine, headless; indicative only.
import { chromium, serve, tab, recorder } from "./harness.mjs";
const { log, done } = recorder("08-timings");
const browser = await chromium.launch();
log(`Chromium ${browser.version()} (headless, Linux). Times are from this machine and are indicative only.`);
const SHAPES = [
  { label: "fixture", fixture: true },
  { label: "medium", fixture: true, extra: 12, finalized: 3, screens: 12, journeys: 3 },
  { label: "large", fixture: true, extra: 40, finalized: 5, screens: 30, journeys: 7 },
];
for (const reference of ["astryx", "shadcn"]) {
  for (const shape of SHAPES) {
    const a = await browser.newContext(); await serve(a); const pa = await tab(a, log);
    const saved = await pa.evaluate(async ({ reference, shape }) => {
      const { id } = await proto.seed({ reference, name: `${reference} ${shape.label}`, ...shape });
      const t0 = performance.now();
      const prepared = await proto.prepare(id, "2026-12-16T00:00:00.000Z");
      const t1 = performance.now();
      const again = proto.stillCurrent(id, prepared);
      const t2 = performance.now();
      return { text: prepared.text, versions: prepared.summary.versions, bytes: prepared.summary.bytes, prepare: t1 - t0, recheck: t2 - t1, current: again.current };
    }, { reference, shape });
    await a.close();
    const b = await browser.newContext(); await serve(b); const pb = await tab(b, log);
    const r = await pb.evaluate(async (text) => {
      const t0 = performance.now();
      const plan = await real.plan.planRestore(text, real.env.receivingEnv());
      const t1 = performance.now();
      const o = await proto.restore(text, { settleMs: 50 });
      const t2 = performance.now();
      return { planOk: plan.ok, plan: t1 - t0, restore: t2 - t1, outcome: o.outcome };
    }, saved.text);
    await b.close();
    const ms = (n) => `${Math.round(n)} ms`;
    log(`${reference}/${shape.label}: ${saved.versions} versions, ${saved.bytes} bytes; prepare the copy ${ms(saved.prepare)}; re-check its inputs ${ms(saved.recheck)} (current ${saved.current}); plan the restore ${ms(r.plan)} (ok ${r.planOk}); the whole restore, planning again and one 50 ms wait included, ${ms(r.restore)} → ${r.outcome}`);
  }
}
await browser.close();
done();
