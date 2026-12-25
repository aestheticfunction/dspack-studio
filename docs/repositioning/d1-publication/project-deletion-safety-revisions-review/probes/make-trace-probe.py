#!/usr/bin/env python3
"""Review: makes rv-pinch-trace.mjs from rv-pinch.mjs. The trace probe is the pinch probe with the state recorded after
every press (where what is seen stands, where Remove stands in it, what is under the finger, where the focus is) and
with the places limited by RV_ONLY ("<across>/<down>|..."). Nothing else differs. Usage: make-trace-probe.py"""
import os
d = os.path.dirname(os.path.abspath(__file__)); s = open(f"{d}/rv-pinch.mjs").read()
def once(a, b):
    global s
    assert s.count(a) == 1, a
    s = s.replace(a, b)
once("// Review probe 2:", "// Review probe 6 (made from probe 2 by make-trace-probe.py; see that file):")
a = "      await press();\n      await page.waitForTimeout(gap ?? 70); await frames(page);\n"
once(a, """      const trace = [];
      const tr = async (after) => { const v = await seenOf(page), r = await rect(page, REMOVE(id)); const f = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), c = e?.closest("button, a, input") ?? e?.closest("p, h3, [role=group]") ?? e; const n = (c) => c ? (c.getAttribute("data-testid") ?? `${c.tagName.toLowerCase()}:${(c.textContent ?? "").trim().slice(0, 20)}`) : null; return { under: n(c), focus: n(document.activeElement), scrollY: Math.round(scrollY * 10) / 10 }; }, [x + v.x, y + v.y]); trace.push({ after, seenPageX: r1(v.pageX), seenPageY: r1(v.pageY), offsetY: r1(v.y), scrollY: f.scrollY, removeTopInSeen: r ? r1(r.top - v.y) : null, removeLeftInSeen: r ? r1(r.left - v.x) : null, under: f.under, focus: f.focus }); };
      await tr(0);
""" + a + "      await tr(1);\n")
b = "      await press();\n      await page.waitForTimeout(90); await frames(page);\n"
once(b, b + "      await tr(2);\n")
once("for (let i = 0; i < 4; i++) { await press(); await page.waitForTimeout(80); }", "for (let i = 0; i < 4; i++) { await press(); await page.waitForTimeout(80); await tr(i + 3); }")
once('for (const [ay, wantTop] of Object.entries(down)) {', 'for (const [ay, wantTop] of Object.entries(down)) { if (process.env.RV_ONLY && !process.env.RV_ONLY.split("|").includes(`${ax}/${ay}`)) continue;')
once("underFinger, panAfterSecond, removedByTwo,", "underFinger, panAfterSecond, trace, removedByTwo,")
open(f"{d}/rv-pinch-trace.mjs", "w").write(s)
