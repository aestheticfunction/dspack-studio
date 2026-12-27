/**
 * Independent acceptance review of CSA-3 (pull request 205): the reviewer's probes of the two receipts, in the built experimental artifact.
 *   P1  Remove and Put back pressed again and again at one place: sizes, mouse and tap, bursts and gaps.
 *   P2  The same by key: Enter and Space twice, Enter held.
 *   P3  A long random sequence of removals, returns, additions, copies, edits and moves, judged by what is drawn and what is kept.
 *   P4  Pinched to 2 and to 3.
 *   P5  What assistive technology is given; axe; nothing wider than the page.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./a2ui-version";
import { EXAMPLES, LISTS, OUTLINE, focusOf, itemsWhen, named, note, part, place, recording, rect, removeAndReturn, same, type Drawn, type Json, type List, type Seq } from "./rv-lib";
import { sizeOf } from "./confirmations";

test.describe.configure({ mode: "parallel" });
test.use({ actionTimeout: 10_000, contextOptions: { reducedMotion: process.env.RV_MOTION === "reduce" ? "reduce" : "no-preference" } });

const SIZES: Array<[string, "mouse" | "tap", number[]]> = JSON.parse(
  process.env.RV_SIZES ??
    '[["360x640","tap",[0.25,0.5,0.75]],["360x600","tap",[0.3,0.7]],["360x680","tap",[0.3,0.7]],["350x640","tap",[0.5]],["370x640","tap",[0.5]],["375x667","tap",[0.3,0.7]],["320x568","tap",[0.3,0.7]],["412x915","tap",[0.5]],["844x390","tap",[0.5]],["640x360","tap",[0.5]],["1024x768","mouse",[0.5]],["1440x900","mouse",[0.3,0.6]]]',
);
const GAPS = [0, 0, 10, 30, 60, 120, 250];
const COUNTS = [2, 3, 6];
const HOLDS = [0, 0, 40];

for (const list of LISTS)
  for (const [size, how, downs] of SIZES)
    test(`P1 ${list.name} ${size} ${how}: Remove and Put back pressed again and again at one place`, async ({ page }, info) => {
      await list.ready(page, size);
      const cdp = await page.context().newCDPSession(page);
      await recording(page);
      const wrong: Json[] = [];
      const clear: number[] = [];
      let made = 0;
      let skipped = 0;
      let k = Number(process.env.RV_TURN ?? 0) + size.length;
      for (const down of downs)
        for (const which of [0, 2, -1, 1]) {
          const key = (await list.drawn(page)).filter((d) => !d.receipt).at(which)!.key;
          const s: Seq = { how, n: COUNTS[k % 3]!, gap: GAPS[k % GAPS.length]!, hold: HOLDS[k % 3]! };
          const b: Seq = { how, n: COUNTS[(k + 1) % 3]!, gap: GAPS[(k + 3) % GAPS.length]!, hold: 0 };
          k++;
          const got = await removeAndReturn(page, cdp, list, key, s, b, down);
          if (got.skipped) skipped++;
          else made++;
          if (got.clear !== null) clear.push(got.clear);
          wrong.push(...got.wrong);
          if (got.wrong.length) break;
        }
      note({ p: "P1", project: info.project.name, list: list.name, size, how, made, skipped, leastClear: clear.length ? Math.min(...clear) : null, wrong });
      expect(wrong).toEqual([]);
      expect(made, "sequences really made").toBeGreaterThanOrEqual(2);
    });

for (const list of LISTS)
  for (const size of ["360x640", "1440x900"])
    test(`P2 ${list.name} ${size}: Enter and Space twice and Enter held, on Remove and on Put back`, async ({ page }, info) => {
      await list.ready(page, size);
      const wrong: Json[] = [];
      const seen: Json[] = [];
      for (const [how, which] of [["Enter once", 1], ["Space once", 0], ["Enter twice", 1], ["Space twice", 0], ["Enter held", -1], ["Space held", 2]] as const) {
        const key = (await list.drawn(page)).filter((d) => !d.receipt).at(which)!.key;
        const [before, whole] = [await list.items(page), await list.whole(page)];
        const keys = async () => {
          if (how === "Enter once") await page.keyboard.press("Enter");
          else if (how === "Space once") await page.keyboard.press("Space");
          else if (how === "Enter twice") for (const _ of [1, 2]) await page.keyboard.press("Enter", { delay: 0 });
          else if (how === "Space twice") for (const _ of [1, 2]) await page.keyboard.press("Space", { delay: 0 });
          else {
            const k = how === "Enter held" ? "Enter" : "Space";
            for (let i = 0; i < 8; i++) await page.keyboard.down(k);
            await page.keyboard.up(k);
          }
        };
        await page.locator(await list.removeSel(page, key)).focus();
        await keys();
        const expected = before.filter((i) => list.keyOf(i) !== key);
        const after = await itemsWhen(page, list, expected);
        if (!same(after, expected)) wrong.push({ how, key, lost: before.length - after.length, left: after.map(list.keyOf) });
        const receipt = await list.receiptSel(page, key);
        if (!receipt) {
          wrong.push({ how, key, receipt: "none" });
          break;
        }
        if ((await focusOf(page)) !== named(part(receipt, "words"))) wrong.push({ how, key, focusAfterRemove: await focusOf(page) });
        await page.keyboard.press("Tab");
        if ((await focusOf(page)) !== named(part(receipt, "back"))) wrong.push({ how, key, afterTab: await focusOf(page) });
        await keys();
        const returned = await itemsWhen(page, list, before);
        if (!same(returned, before) || (await list.whole(page)) !== whole) wrong.push({ how, key, notAsBefore: returned.map(list.keyOf) });
        if (await list.receiptSel(page, key)) wrong.push({ how, key, receiptStillThere: true });
        const f = await focusOf(page);
        if (f !== named(await list.itemSel(page, key))) wrong.push({ how, key, focusAfterBack: f });
        // By key, the item is brought into view.
        const r = (await rect(page, await list.itemSel(page, key)))!;
        const h = sizeOf(size).height;
        // Judged for one deliberate press. A Space repeated after the item has the focus is the browser's own "scroll a page": recorded, not judged.
        if (r.bottom < 0 || r.top > h) (how.endsWith("once") ? wrong : seen).push({ how, key, itemNotInView: [Math.round(r.top), Math.round(r.bottom)] });
        await page.keyboard.press("Shift");
      }
      note({ p: "P2", project: info.project.name, list: list.name, size, wrong, seen });
      expect(wrong).toEqual([]);
    });

/* P3: a random sequence, judged by rules written here from the contract's words. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
for (const list of LISTS)
  for (const seed of JSON.parse(process.env.RV_SEEDS ?? "[11, 29]") as number[])
    test(`P3 ${list.name}, seed ${seed}: removals, returns, additions, copies, edits and moves in a random order`, async ({ page }, info) => {
      test.setTimeout(400_000);
      await list.ready(page, "1440x900");
      const r = rng(seed);
      const pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
      const wrong: Json[] = [];
      /** Each removed item, whole, as it was; and what was drawn before and after it then, nearest first. */
      const kept = new Map<string, { item: Json; before: string[]; after: string[] }>();
      const ops: string[] = [];
      const notWhere: Json[] = [];
      const movedAtRemoval: Json[] = [];
      let added = 0;
      for (let step = 0; step < Number(process.env.RV_STEPS ?? 36) && !wrong.length; step++) {
        const drawn = await list.drawn(page);
        const live = drawn.filter((d) => !d.receipt);
        const gone = drawn.filter((d) => d.receipt);
        const items = await list.items(page);
        // Is each receipt drawn where its item would return now (section 7's rule, from what was drawn at its removal)? Recorded; the sequence goes on.
        for (const g of gone) {
          const k = kept.get(g.key)!;
          const liveKeys = live.map((d) => d.key);
          const earlier = k.before.find((x) => liveKeys.includes(x));
          const later = k.after.find((x) => liveKeys.includes(x));
          const wouldReturnAt = earlier !== undefined ? liveKeys.indexOf(earlier) + 1 : later !== undefined ? liveKeys.indexOf(later) : liveKeys.length;
          const drawnAt = drawn.slice(0, drawn.indexOf(g)).filter((d) => !d.receipt).length;
          if (drawnAt !== wouldReturnAt) notWhere.push({ step, key: g.key, liveItemsDrawnBeforeIt: drawnAt, liveItemsBeforeItIfPutBack: wouldReturnAt, drawn: drawn.map((d) => (d.receipt ? `(${d.key})` : d.key)) });
        }
        const can = [...(live.length > 1 ? ["remove", "remove"] : []), ...(gone.length ? ["back", "back"] : []), ...(live.length + gone.length < 9 ? ["add"] : []), "edit", ...(list === OUTLINE && live.length > 1 ? ["move"] : []), ...(list === EXAMPLES && live.length + gone.length < 9 ? ["copy"] : [])];
        const op = pick(can);
        if (op === "remove") {
          const key = pick(live).key;
          const at = drawn.findIndex((d) => d.key === key && !d.receipt);
          ops.push(`remove ${key}`);
          await page.locator(await list.removeSel(page, key)).click();
          await expect.poll(() => list.receiptSel(page, key), { message: `a receipt for ${key}` }).not.toBeNull();
          kept.set(key, { item: items.find((i) => list.keyOf(i) === key)!, before: drawn.slice(0, at).map((d) => d.key).reverse(), after: drawn.slice(at + 1).map((d) => d.key) });
          const now = await list.drawn(page);
          // The items left keep their order, and the receipts are those there were and this one. (First written as "the receipt stands exactly where the
          // item stood; nothing else moved": too strict, since a receipt that followed the removed item rightly moves to its next neighbour.)
          if (!same(now.filter((d) => !d.receipt), live.filter((d) => d.key !== key)) || !same(now.filter((d) => d.receipt).map((d) => d.key).sort(), [...gone.map((d) => d.key), key].sort())) wrong.push({ step, op: ops.at(-1), drawn: now, was: drawn });
          if (!same(now, drawn.map((d, i) => (i === at ? { key, receipt: true } : d)))) movedAtRemoval.push({ step, op: ops.at(-1), drawn: now.map((d) => (d.receipt ? `(${d.key})` : d.key)), was: drawn.map((d) => (d.receipt ? `(${d.key})` : d.key)) });
          const expected = items.filter((i) => list.keyOf(i) !== key);
          if (!same(await itemsWhen(page, list, expected, 2500, 0), expected)) wrong.push({ step, op: ops.at(-1), items: "others changed" });
        } else if (op === "back") {
          const key = pick(gone).key;
          const k = kept.get(key)!;
          ops.push(`back ${key}`);
          await page.locator(part((await list.receiptSel(page, key))!, "back")).click();
          await expect.poll(() => list.receiptSel(page, key)).toBeNull();
          await page.keyboard.press("Shift");
          // The contract's rule, from what was drawn at the removal: directly after the nearest earlier item still there; else directly before the nearest later one; else last.
          const liveKeys = live.map((d) => d.key);
          const earlier = k.before.find((x) => liveKeys.includes(x));
          const later = k.after.find((x) => liveKeys.includes(x));
          const expectAt = earlier !== undefined ? liveKeys.indexOf(earlier) + 1 : later !== undefined ? liveKeys.indexOf(later) : liveKeys.length;
          const expected = items.slice();
          expected.splice(expectAt, 0, k.item);
          const now = await itemsWhen(page, list, expected, 2500, 0);
          if (!same(now, expected)) wrong.push({ step, op: ops.at(-1), expected: expected.map(list.keyOf), got: now.map(list.keyOf), whole: same(now.find((i) => list.keyOf(i) === key), k.item) });
          // The receipts left are those there were, less this one. Whether it stood where its item returned was judged before the press, above.
          const nowDrawn = await list.drawn(page);
          if (!same(nowDrawn.filter((d) => d.receipt).map((d) => d.key).sort(), gone.map((d) => d.key).filter((x) => x !== key).sort())) wrong.push({ step, op: ops.at(-1), drawn: nowDrawn, was: drawn });
          kept.delete(key);
        } else if (op === "add") {
          const held = gone.map((d) => d.key);
          ops.push("add");
          if (list === EXAMPLES) {
            await page.getByTestId("add-example").click();
            await expect.poll(async () => (await list.items(page)).length).toBe(items.length + 1);
            const now = await list.items(page);
            const fresh = now.filter((i) => !items.some((o) => o.id === i.id));
            if (fresh.length !== 1 || held.includes(fresh[0]!.id) || now.at(-1) !== fresh[0] || !same(now.slice(0, -1), items)) wrong.push({ step, op: "add", fresh: fresh.map((f) => f.id), held });
          } else {
            await page.getByTestId("flow-plan-add").click();
            const at = live.length;
            await page.getByTestId(`flow-plan-title-${at}`).fill(`Added ${++added}`);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            const now = await list.items(page);
            if (now.length !== items.length + 1 || !same(now.slice(0, -1), items)) wrong.push({ step, op: "add", got: now.map(list.keyOf) });
          }
          // Every receipt is still there, and where it was among what was there.
          const nowDrawn = (await list.drawn(page)).filter((d) => drawn.some((o) => o.key === d.key && o.receipt === d.receipt));
          if (!same(nowDrawn, drawn)) wrong.push({ step, op: "add", drawn: nowDrawn, was: drawn });
        } else if (op === "copy") {
          const key = pick(live).key;
          const held = gone.map((d) => d.key);
          ops.push(`copy ${key}`);
          await page.getByTestId(`duplicate-${key}`).click();
          await expect.poll(async () => (await list.items(page)).length).toBe(items.length + 1);
          const now = await list.items(page);
          const fresh = now.filter((i) => !items.some((o) => o.id === i.id));
          if (fresh.length !== 1 || held.includes(fresh[0]!.id) || !same(now.filter((i) => i !== fresh[0]), items)) wrong.push({ step, op: ops.at(-1), fresh: fresh.map((f) => f.id), held });
        } else if (op === "edit") {
          const key = pick(live).key;
          ops.push(`edit ${key}`);
          if (list === EXAMPLES) {
            await page.getByTestId(`example-${key}`).click();
            const title = page.getByTestId("example-title");
            if (await title.count()) {
              await title.fill(`T${step}`);
              await title.blur();
              await expect.poll(async () => (await list.items(page)).find((i) => i.id === key)?.title).toBe(`T${step}`);
            }
          } else {
            const at = live.findIndex((d) => d.key === key);
            await page.getByTestId(`flow-plan-goal-${at}`).fill(`Purpose ${step}`);
            await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          }
          const nowDrawn = await list.drawn(page);
          if (!same(nowDrawn, drawn)) wrong.push({ step, op: ops.at(-1), drawn: nowDrawn, was: drawn });
        } else if (op === "move") {
          const at = Math.floor(r() * (live.length - 1));
          ops.push(`move ${live[at]!.key} down`);
          await page.getByTestId(`flow-plan-down-${at}`).click();
          const now = (await list.items(page)).map(list.keyOf);
          const expected = live.map((d) => d.key);
          [expected[at], expected[at + 1]] = [expected[at + 1]!, expected[at]!];
          if (!same(now, expected)) wrong.push({ step, op: ops.at(-1), got: now, expected });
          if ((await list.drawn(page)).filter((d) => d.receipt).length !== gone.length) wrong.push({ step, op: ops.at(-1), receipts: "changed" });
        }
        // Ids are never shared, and every kept item's receipt is there.
        const ids = (await list.items(page)).map(list.keyOf);
        if (new Set(ids).size !== ids.length) wrong.push({ step, op: ops.at(-1), duplicate: ids });
      }
      // Every receipt left is put back, last removed first; every item then is whole.
      for (const key of [...kept.keys()].reverse()) {
        const k = kept.get(key)!;
        await page.locator(part((await list.receiptSel(page, key))!, "back")).click();
        await expect.poll(() => list.receiptSel(page, key)).toBeNull();
        await page.keyboard.press("Shift");
        await expect.poll(async () => same((await list.items(page)).find((i) => list.keyOf(i) === key), k.item), { message: `${key} is back whole` }).toBe(true);
      }
      note({ p: "P3", project: info.project.name, list: list.name, seed, ops, wrong, notWhere, movedAtRemoval });
      expect(wrong, ops.join(" | ")).toEqual([]);
    });

test.describe("pinched", () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const list of LISTS)
    for (const [size, scale] of [["390x844", 2], ["360x640", 2], ["390x844", 3], ["360x640", 1.5]] as const)
      test(`P4 ${list.name} ${size} pinched to ${scale}: Remove and Put back tapped again and again`, async ({ page }, info) => {
        await list.ready(page, size);
        const cdp = await page.context().newCDPSession(page);
        await recording(page);
        const wrong: Json[] = [];
        let made = 0;
        const skips: string[] = [];
        for (const [which, down, n, gap] of [[1, 0.5, 6, 0], [2, 0.4, 3, 30], [0, 0.5, 2, 0], [-1, 0.6, 6, 60]] as const) {
          const key = (await list.drawn(page)).filter((d) => !d.receipt).at(which)!.key;
          await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
          await place(page, await list.removeSel(page, key), down);
          const p = (await rect(page, await list.removeSel(page, key)))!;
          await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: scale });
          // Pan what is seen so that the control is in its middle.
          await page.evaluate(([x, y]) => {
            const v = visualViewport!;
            window.scrollBy({ left: 0, top: 0 });
            const m = document.createElement("i");
            m.style.cssText = `position:fixed;left:${x! - v.width / 2}px;top:${y! - v.height / 2}px;width:${v.width - 1}px;height:${v.height - 1}px;pointer-events:none`;
            document.body.append(m);
            m.scrollIntoView({ block: "start", inline: "start", behavior: "instant" as ScrollBehavior });
            m.remove();
          }, [p.cx, p.cy]);
          await page.waitForTimeout(100);
          const got = await removeAndReturn(page, cdp, list, key, { how: "tap", n, gap, hold: 0 }, { how: "tap", n: 3, gap: 0, hold: 0 }, down, scale);
          if (got.skipped) skips.push(got.skipped);
          else made++;
          wrong.push(...got.wrong);
          if (got.wrong.length) break;
        }
        note({ p: "P4", project: info.project.name, list: list.name, size, scale, made, skips, wrong });
        expect(wrong).toEqual([]);
        expect(made, `sequences really made (${skips.join("; ")})`).toBeGreaterThanOrEqual(1);
      });
});

for (const list of LISTS)
  for (const size of ["280x653", "320x568", "360x640", "844x390", "1440x900"])
    test(`P5 ${list.name} ${size}: what assistive technology is given, axe, and nothing wider than the page`, async ({ page }, info) => {
      await list.ready(page, size);
      const key = (await list.drawn(page)).filter((d) => !d.receipt).at(1)!.key;
      const scope = list === EXAMPLES ? '[data-testid="examples-list"]' : "ol.bw-plan__steps";
      const axe = async () => (await new AxeBuilder({ page }).include(scope).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      await place(page, await list.removeSel(page, key), 0.5);
      const without = await axe();
      await page.locator(await list.removeSel(page, key)).click();
      await expect.poll(() => list.receiptSel(page, key)).not.toBeNull();
      const receipt = (await list.receiptSel(page, key))!;
      const withReceipt = await axe();
      const got = await page.evaluate((q) => {
        const root = document.querySelector(q)!;
        const [w, k] = [root.querySelector(".cf-rc__words")!, root.querySelector<HTMLButtonElement>(".cf-rc__back")!];
        const b = k.getBoundingClientRect();
        return { role: w.getAttribute("role"), words: w.textContent, focusOnWords: document.activeElement === w, name: k.getAttribute("aria-label"), text: k.textContent, describedBy: document.getElementById(k.getAttribute("aria-describedby") ?? "")?.textContent ?? null, back: [Math.round(b.width), Math.round(b.height)], wider: document.documentElement.scrollWidth - innerWidth, receiptRight: Math.round(root.getBoundingClientRect().right), inner: innerWidth };
      }, receipt);
      const byRole = await page.getByRole("button", { name: got.name ?? "?", exact: true }).count();
      const status = await page.getByRole("status").filter({ hasText: "Removed" }).count();
      note({ p: "P5", project: info.project.name, list: list.name, size, got, byRole, status, axeWithout: without, axeWith: withReceipt, newWithReceipt: withReceipt.filter((v) => !without.includes(v)) });
      expect(got.role).toBe("status");
      expect(got.focusOnWords).toBe(true);
      expect(got.name).toMatch(/^Put back .+/);
      expect(got.describedBy).toBe(got.words);
      expect(byRole).toBe(1);
      expect(got.wider, "nothing wider than the page").toBeLessThanOrEqual(0);
      expect(got.receiptRight).toBeLessThanOrEqual(got.inner);
      if (sizeOf(size).width <= 900) expect(got.back[1], "Put back is 44 px high on a narrow screen").toBeGreaterThanOrEqual(44);
      expect(got.back[1]).toBeGreaterThanOrEqual(24);
      expect(withReceipt.filter((v) => !without.includes(v) && !/target-size/.test(v)), "axe: nothing new with a receipt (target-size apart, RR-N2)").toEqual([]);
    });

/* ---- P6: the processor four times slower, Remove and Put back both (the candidate slowed it for Remove only, at one size) */
for (const list of LISTS)
  for (const [size, how] of [["390x844", "tap"], ["360x640", "tap"], ["1440x900", "mouse"]] as const)
    test(`P6 ${list.name} ${size} ${how}, the processor four times slower: Remove and Put back pressed again and again at one place`, async ({ page }, info) => {
      test.setTimeout(400_000);
      await list.ready(page, size);
      const cdp = await page.context().newCDPSession(page);
      await recording(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const wrong: Json[] = [];
      let made = 0;
      let skipped = 0;
      let k = 0;
      for (const down of [0.3, 0.6])
        for (const which of [0, -1, 1]) {
          const key = (await list.drawn(page)).filter((d) => !d.receipt).at(which)!.key;
          const s: Seq = { how, n: [3, 6, 2][k % 3]!, gap: [0, 60, 150, 300][k % 4]!, hold: 0 };
          const b: Seq = { how, n: [6, 2, 3][k % 3]!, gap: [30, 0, 120, 250][k % 4]!, hold: 0 };
          k++;
          const got = await removeAndReturn(page, cdp, list, key, s, b, down);
          if (got.skipped) skipped++;
          else made++;
          wrong.push(...got.wrong);
        }
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      note({ p: "P6", project: info.project.name, list: list.name, size, how, made, skipped, wrong });
      expect(wrong).toEqual([]);
      expect(made).toBeGreaterThanOrEqual(2);
    });
