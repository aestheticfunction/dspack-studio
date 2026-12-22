#!/usr/bin/env python3
"""Interaction-readiness second corrections review: one-change mutants of the head's (eebbb07) sticky-clearance.ts,
chosen by this review. p1 to p5 and f4 make the changes the record's NC-P1 to NC-P5 and NC-F4 describe (to check its
section 25.5 and E-15 independently, with this review's own builds); p4a, p4b, x1 and x2 are this review's own.
Usage (as the earlier reviews' mutants.py):
  mutants-r3.py list | check <tree> | apply <name> <tree> | diff <name> <tree>
m0 changes nothing (a control on the procedure: the rebuilt artifact must pass)."""
import difflib, pathlib, subprocess, sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
PRESS = ("    if (event.button === 0 && event.isPrimary) pressing = true;\n", "    void event;\n")
BLUR = ('  view.addEventListener("blur", onPressEnd);\n', "")
KEY = ('  view.addEventListener("keydown", onKey, true);\n', "")
FRAME = """    if (revealDue && !pressing) {
      revealDue = false;
      reveal();
    }
"""
# name: (file, changes, grep for the candidate's tests, what it removes, what one would expect)
M = {
 "m0-unchanged": (SC, [], "P8 |P9 |P10 |P11 ", "nothing (control)", "none"),
 "p1-no-press-tracked": (SC, [PRESS], "P9 |P10 |P11 ", "the record's NC-P1: TR3-D1, no press is tracked", "P9, on every F-2 and F-3 case"),
 "p2-only-the-overlap-step-waits": (SC, [
     ("  const reveal = () => {\n", "  const reveal = (held = false): boolean => {\n"),
     ("    if (!bar || !el || el !== watched || !panel.contains(el)) return;\n", "    if (!bar || !el || el !== watched || !panel.contains(el)) return true;\n"),
     ("    const overlaps = barTop < box.bottom - 0.5 && edge.bottom > box.top + 0.5;\n", "    const overlaps = barTop < box.bottom - 0.5 && edge.bottom > box.top + 0.5;\n    if (held && overlaps) return false;\n"),
     ("      return;\n    }\n    const box = el.getBoundingClientRect();", "      return true;\n    }\n    const box = el.getBoundingClientRect();"),
     ("      if (by > 0) panel.scrollTop -= by;\n      return;\n    }\n    // The bar stands wholly above", "      if (by > 0) panel.scrollTop -= by;\n      return true;\n    }\n    // The bar stands wholly above"),
     ("    if (!overlaps && edge.bottom <= box.top + 0.5) return;\n    if (box.top < top) return;\n", "    if (!overlaps && edge.bottom <= box.top + 0.5) return true;\n    if (box.top < top) return true;\n"),
     ("    if (!ends.length) return;\n", "    if (!ends.length) return true;\n"),
     ("    if (by > 0) panel.scrollTop += by;\n  };\n", "    if (by > 0) panel.scrollTop += by;\n    return true;\n  };\n"),
     (FRAME, "    if (revealDue && reveal(pressing)) revealDue = false;\n"),
   ], "P9 |P10 ", "the record's NC-P2: only the step for a control overlapping the bar waits for the press to end; the guidance of a control wholly above the bar is still shown at once", "P9 on the F-3 case alone"),
 "p3-nothing-asked-when-the-press-ends": (SC, [("    pressing = false;\n    soon();\n", "    pressing = false;\n")], "P9 |P10 |P11 ", "the record's NC-P3: no frame is asked for when the press ends", "P10's after-the-press assertions (the record: P9 passes)"),
 "p4-no-blur-no-key": (SC, [BLUR, KEY], "P11 |P1 |P2 |P9 |P10 ", "the record's NC-P4: TR3-D2, neither the window's blur nor a key press ends a press", "P11 as corrected (the record: survived P11 as first written)"),
 "p4a-no-key": (SC, [KEY], "P11 |P9 |P10 ", "this review's: a key press does not end a press (the window's blur still does)", "P11"),
 "p4b-no-blur": (SC, [BLUR], "P11 |P9 |P10 ", "this review's: the window's blur does not end a press (a key press still does)", "nothing: no test loses the window during a press"),
 "p5-wait-ends-at-the-next-frame": (SC, [(FRAME, """    if (revealDue) {
      if (pressing) {
        pressing = false;
        soon();
      } else {
        revealDue = false;
        reveal();
      }
    }
""")], "P9 |P10 |P11 ", "the record's NC-P5: the wait ends a frame later, whether or not the press has", "P9, on every case"),
 "f4-step-3-as-at-a520dda": (SC, [("    if (!overlaps && edge.bottom <= box.top + 0.5) return;\n", "    if (!overlaps && barTop < box.bottom) return;\n")], "P8 |P6 |P7 ", "the record's NC-F4: TR4-D1, step 3 as at a520dda", "P8 at both sizes"),
 "x1-no-pointercancel": (SC, [('  view.addEventListener("pointercancel", onPressEnd, true);\n', "")], "P9 |P10 |P11 ", "this review's: a cancelled press (a finger that goes on to scroll) does not end the press", "nothing: no test pans the panel"),
 "x2-touch-and-pen-not-tracked": (SC, [("    if (event.button === 0 && event.isPrimary) pressing = true;\n", '    if (event.button === 0 && event.isPrimary && event.pointerType === "mouse") pressing = true;\n')], "P9 |P10 |P11 ", "this review's: only a mouse's press is tracked", "nothing in Chromium, where a tap focuses after its release (TR3-D3)"),
}
def new_text(name, tree):
    f, changes, *_ = M[name]
    p = pathlib.Path(tree) / f
    s = p.read_text()
    t = s
    for old, new in changes:
        assert t.count(old) == 1, (name, old[:60], t.count(old))
        t = t.replace(old, new)
    return f, s, t
if __name__ == "__main__":
    if sys.argv[1] == "list":
        for k, v in M.items(): print(f"{k}\t{v[0].split('/')[-1]}\t{v[2]}\tremoves: {v[3]}\texpected: {v[4]}")
    elif sys.argv[1] == "check":
        for k in M: new_text(k, sys.argv[2])
        print(f"{len(M)} mutants apply")
    else:
        f, s, t = new_text(sys.argv[2], sys.argv[3])
        if sys.argv[1] == "apply": (pathlib.Path(sys.argv[3]) / f).write_text(t)
        else: sys.stdout.writelines(difflib.unified_diff(s.splitlines(True), t.splitlines(True), f"a/{f}", f"b/{f}", n=2))
