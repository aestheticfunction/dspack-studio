#!/usr/bin/env python3
"""Interaction-readiness corrections review: one-change mutants of the REVISED head's sticky-clearance.ts, chosen by
this review. t2, t2a, t2b and t3 make the same changes as the candidate's NC-T2, its probes A and B, and NC-T3 (to
check section 23's E-12 independently); t1 is 143e516's module; t4 to t8 are this review's own; the i-mutants are the
original review's, where their text still occurs once. Usage (as the original review's mutants.py):
  mutants-tr.py list | check <tree> | apply <name> <tree> | diff <name> <tree>
m0 changes nothing (a control on the procedure: the rebuilt artifact must pass)."""
import difflib, pathlib, subprocess, sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
TR = "P6 |P7 |P1 |P2 "
RO = ("    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;\n", "    void entries;\n")
GF = (".filter((r) => r.height > 0 && r.top >= box.top)", ".filter((r) => r.height > 0 && r.top >= box.top && !overlaps)")
# name: (file, changes, grep for the candidate's tests ("" = the whole spec), what it removes, what one would expect)
M = {
 "m0-unchanged": (SC, [], "", "nothing (control)", "none"),
 "t1-module-as-at-143e516": (SC, "GIT:143e516", TR, "TR1-D1 (the module as first reviewed)", "P6 at five sizes, P7 at two"),
 "t2-control-only-when-overlapping": (SC, [GF], TR, "the candidate's NC-T2: in the overlap case only the control is cleared, not its guidance", "the record says: passes, because a second reveal shows the guidance (E-12)"),
 "t2a-no-reveal-on-guidance-resize": (SC, [RO], TR, "the candidate's probe A: no reveal when the watched guidance reports a size", "P6 passes (TR1-D1 does it in one step); P1 after Space fails"),
 "t2b-t2-and-t2a-together": (SC, [GF, RO], TR, "the candidate's probe B: both", "P6 fails on Summary's hint"),
 "t3-no-guidance-revealed": (SC, [(".filter((r) => r.height > 0 && r.top >= box.top)", ".filter(() => false)")], TR, "the candidate's NC-T3: no guidance is ever revealed; TR1-D1's move of the control kept", "P6 (Summary's hint), P1, P2"),
 "t4-reveal-ignores-the-tabs": (SC, [("const by = Math.min(Math.ceil(Math.max(...ends) - (barTop - GAP)), Math.floor(box.top - top));", "const by = Math.ceil(Math.max(...ends) - (barTop - GAP));")], TR, "the cap that keeps a control's top below the tabs (the original review's i9, T-2), now also on TR1-D1's move", "P6 or P7 at a short size, if a field and its hint are taller than the room"),
 "t5-control-cleared-with-no-gap": (SC, [("if (overlaps) ends.push(box.bottom);", "if (overlaps) ends.push(box.bottom - GAP);")], TR, "the 8 px kept between a cleared control and the bar (the control ends exactly at the bar's top)", "nothing, if the tests ask only that it does not overlap"),
 "t6-control-not-moved-guidance-only": (SC, [("    if (overlaps) ends.push(box.bottom);\n", "")], TR, "TR1-D1's move of the control itself (guidance below an overlapping control is still revealed)", "P6 on state-description-input, which has no guidance"),
 "t7-overlap-needs-4px": (SC, [("const overlaps = barTop < box.bottom - 0.5 && edge.bottom > box.top + 0.5;", "const overlaps = barTop < box.bottom - 4 && edge.bottom > box.top + 0.5;")], TR, "a field up to 4 px under the bar is left there (and guidance below it is not revealed)", "P6, only if one of its positions, 20 px apart, leaves a field 0.5 to 4 px under the bar"),
 "t8-no-reveal-at-all-a-frame-after-focus": (SC, [("    revealDue = true;\n    soon();\n  };\n  panel.addEventListener", "    soon();\n  };\n  panel.addEventListener")], TR, "the reveal a frame after focus arrives (only a guidance size report triggers one)", "P6 on state-description-input (no guidance, so no report)"),
 # ---- the original review's I4 mutants, against the revised module
 "i1-no-padding": (SC, [('const value = bar ? `${Math.ceil(bar.getBoundingClientRect().height) + GAP}px` : "";', 'const value = "";')], "I4:", "I4-D1: the scroll padding", "at 143e516: P1, P2, P4 390. The record says: now P4 alone, TR1-D1 clearing the control a frame later"),
 "i3-no-guidance-reveal": (SC, [("    if (by > 0) panel.scrollTop += by;\n", "    void by;\n")], "I4:", "I4-D2 and TR1-D1: nothing is scrolled on", "P1, P2, P6, P7"),
 "i4-no-sticky-tab-rule": (SC, [("""      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), travel);
      if (by > 0) panel.scrollTop -= by;
      return;""", """      return;""")], "I4:", "I4-D2: a bar in the flow scrolled back off a focused sticky tab", "P5"),
 "i5-no-in-bar-rule": (SC, [("""      if (barTop < top - 0.5) {
        const by = Math.min(Math.ceil(top + GAP - barTop), travel);
        if (by > 0) panel.scrollTop -= by;
      }
      return;""", """      return;""")], "I4:", "I4-D2: a confirmation with focus in it scrolled back off the tabs", "P3"),
 "i7-content-box": (SC, [('sizes.observe(bar, { box: "border-box" });', "sizes.observe(bar);")], "I4:", "the bar measured by its border box", "P4 390"),
}
def new_text(name, tree):
    f, changes, *_ = M[name]
    p = pathlib.Path(tree) / f
    s = p.read_text()
    if isinstance(changes, str) and changes.startswith("GIT:"):
        return f, s, subprocess.run(["git", "-C", tree, "show", f"{changes[4:]}:{f}"], check=True, capture_output=True, text=True).stdout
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
