#!/usr/bin/env python3
"""Interaction-readiness review: one-change mutants of the head's source, chosen by this review (not the candidate's
controls.py, though several take away the same thing), each naming the part of the correction it removes and the
candidate's tests one would expect to fail. Usage:
  mutants.py list                 the names, files and expected tests
  mutants.py apply <name> <tree>  apply one mutant to the tree's source (each replaced text must occur exactly once)
  mutants.py diff <name> <tree>   print the change as a unified diff, without applying it
m0 changes nothing (a control on the procedure: the rebuilt artifact must pass)."""
import difflib, pathlib, subprocess, sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
PH = "apps/composer/experimental/shell/projects-home.tsx"
FL = "apps/composer/experimental/shell/focus-later.ts"
# name: (file, [(old, new)...], grep for the candidate's tests, what it removes, tests expected to fail)
M = {
 "m0-unchanged": (SC, [], "", "nothing (control)", "none"),
 # ---- I4
 "i1-no-padding": (SC, [('const value = bar ? `${Math.ceil(bar.getBoundingClientRect().height) + GAP}px` : "";', 'const value = "";')], "I4:", "I4-D1: the scroll padding", "P1, P2, P4 390"),
 "i2-padding-without-gap": (SC, [("const GAP = 8;", "const GAP = 0;")], "I4:", "the 8 px kept between a control and the bar", "P4 390 (the padding is the bar's height and 8 px)"),
 "i3-no-guidance-reveal": (SC, [("    if (by > 0) panel.scrollTop += by;\n", "    void by;\n")], "I4:", "I4-D2: guidance scrolled above the bar", "P1 390, P2"),
 "i4-no-sticky-tab-rule": (SC, [("""      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), travel);
      if (by > 0) panel.scrollTop -= by;
      return;""", """      return;""")], "I4:", "I4-D2: a bar in the flow scrolled back off a focused sticky tab", "P5"),
 "i5-no-in-bar-rule": (SC, [("""      if (barTop < top - 0.5) {
        const by = Math.min(Math.ceil(top + GAP - barTop), travel);
        if (by > 0) panel.scrollTop -= by;
      }
      return;""", """      return;""")], "I4:", "I4-D2: a confirmation with focus in it scrolled back off the tabs", "P3"),
 "i6-second-build": (SC, "GIT:e7d8ec5", "I4:", "the final build: I4 as committed in e7d8ec5 (the padding chosen at focusin)", "P3"),
 "i7-content-box": (SC, [('sizes.observe(bar, { box: "border-box" });', "sizes.observe(bar);")], "I4:", "the bar measured by its border box", "P4 390"),
 "i8-no-reveal-when-guidance-grows": (SC, [("    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;\n", "")], "I4:", "I4-D2 (section 3.8): the reveal when the focused control's guidance changes size", "P1 (after Space)"),
 "i9-reveal-ignores-the-tabs": (SC, [("const by = Math.min(Math.ceil(Math.max(...ends) - (barTop - GAP)), Math.floor(box.top - top));", "const by = Math.ceil(Math.max(...ends) - (barTop - GAP));")], "I4:", "I4-D2/I4-AC3: the control never moved under the tabs to show its guidance", "P1 or P2, if any guidance is taller than the room"),
 "i10-no-mutation-observer": (SC, [("  changes.observe(panel, { childList: true, subtree: true });\n", "")], "I4:", "I4-D1: measured when bars come or go", "P4 390 (the bar goes), if nothing else measures then"),
 "i11-first-bar-not-sticky-checked": (SC, [("if (shown(el) && sticky(el)) return el;", "if (shown(el)) return el;")], "I4:", "only a bar drawn sticky counts", "P4 1024/1440 only if a static .cl-bar is shown in the inspector there"),
 # ---- RU-RL-1
 "r1-check-uncaught": (PH, [("""      try {
        await sweep(true);
      } catch {
        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;
      }""", "      await sweep(true);")], "RU-RL-1:", "RL1-D2: Check again's catch", "K1"),
 "r2-check-stays-busy": (PH, [("""      } catch {
        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;
      }""", """      } catch {
        setFailure(RESTORE.checkStopped);
        return;
      }""")], "RU-RL-1:", "RL1-D2: the busy line cleared", "K1"),
 "r3-check-keeps-earlier-alert": (PH, [("""      setFailure(null);
      setStatus({ text: "Checking…", busy: true });""", """      setStatus({ text: "Checking…", busy: true });""")], "RU-RL-1:", "RL1-D2: the earlier alert cleared when Check again starts", "K1 (alerted anew; cleared without the fault)"),
 "r4-check-drops-rows": (PH, [("""        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;""", """        setStatus(null);
        setRows([]);
        setFailure(RESTORE.checkStopped);
        return;""")], "RU-RL-1:", "RD-1/RD-2: a failed check keeps the rows shown", "K1"),
 "r5-settle-uncaught": (PH, [("""    try {
      found = await sweep(true);
    } catch {
      setFailure(RESTORE.checkStopped);
    }""", "    found = await sweep(true);")], "RU-RL-1:", "RL1-D3: settle's catch", "K2, K3, K7"),
 "r6-settle-hides-outcome": (PH, [("quiet: !!found && !!id && found.some(", "quiet: !found || (!!id && found.some("), ('"id" in r && r.id === id) });\n  };\n  /**\n   * Where focus was', '"id" in r && r.id === id)) });\n  };\n  /**\n   * Where focus was')], "RU-RL-1:", "RL1-D3: the outcome shown, not only announced, when the check stopped", "K2"),
 "r7-settle-retries": (PH, [("""    } catch {
      setFailure(RESTORE.checkStopped);
    }
    setStatus({ text: sentence""", """    } catch {
      setFailure(RESTORE.checkStopped);
      found = await sweep(true).catch(() => null);
    }
    setStatus({ text: sentence""")], "RU-RL-1:", "\"nothing is retried in place of the sweep\"", "none known: is a retry pinned?"),
 "r8-first-showing-uncaught": (PH, [("sweep().catch(() => setFailure(RESTORE.checkStopped));", "void sweep();")], "RU-RL-1:", "RL1-D6", "K4"),
 "r9-refused-file-uncaught": (PH, [("await sweep(true).catch(() => []);\n      } else await settle(", "await sweep(true);\n      } else await settle(")], "RU-RL-1:", "RL1-D5", "K5"),
 "r10-refused-file-alert-replaced": (PH, [("await sweep(true).catch(() => []);\n      } else await settle(", "await sweep(true).catch(() => setFailure(RESTORE.checkStopped));\n      } else await settle(")], "RU-RL-1:", "RL1-D5: the refusal's own alert stays", "K5"),
 "r11-unlist-keeps-alert": (PH, [("""    // RU-RL-1 (RL1-D4): an earlier alert is cleared when either removal starts, so one raised after it is announced anew.
    setFailure(null);
    if (a.kind === "unlist") {""", """    if (a.kind === "unlist") {"""), ("""      if (!d) return;
      setRestoring(true);
      try {
        let o: Awaited<ReturnType<typeof removeCopied>>;""", """      if (!d) return;
      setFailure(null);
      setRestoring(true);
      try {
        let o: Awaited<ReturnType<typeof removeCopied>>;""")], "RU-RL-1:", "RL1-D4", "K7"),
 "r12-check-says-checked": (PH, [("""        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;
      }""", """        setFailure(RESTORE.checkStopped);
      }""")], "RU-RL-1:", "a stopped check never says \"Checked again.\"", "K1"),
 # ---- RU-RL-1a and focus
 "a1-no-flushsync": (PH, [("flushSync(() => setRestoring(false));", "setRestoring(false);")], "RU-RL-1a:", "RL1a-D1: the controls drawn enabled at once", "A1"),
 "a2-one-frame-no-enable": (PH, [("""    flushSync(() => setRestoring(false));
    focusLater(find, { frames: 2, from: chosenFrom.current });""", """    focusLater(find, { frames: 1, from: chosenFrom.current });""")], "RU-RL-1a:", "RL1a-D1: the baseline's order", "A1"),
 "a3-one-frame-with-flushsync": (PH, [("focusLater(find, { frames: 2, from: chosenFrom.current });", "focusLater(find, { frames: 1, from: chosenFrom.current });")], "RU-RL-1a:", "the second frame only", "none expected: with the controls drawn at once one frame should do"),
 "a4-no-from": (PH, [("focusLater(find, { frames: 2, from: chosenFrom.current });", "focusLater(find, { frames: 2 });")], "RU-RL-1a:", "RL1a-D2: measured from where the action was chosen", "A3"),
 "a5-from-never-moves-lost-focus": (FL, [("if (!lost && !stayed) return;", "if (!stayed) return;")], "RU-RL-1a:", "focus lost on the body is restored", "A1, A2, A3"),
 "a6-a-key-stops-the-move": (PH, [("""  const chose = (...els: Array<Element | null | undefined>) => {
    chosenFrom.current = els.filter((el): el is Element => !!el);
  };""", """  const choseAt = useRef(0);
  const chose = (...els: Array<Element | null | undefined>) => {
    chosenFrom.current = els.filter((el): el is Element => !!el);
    choseAt.current = focusLater.mark();
  };"""), ("""    flushSync(() => setRestoring(false));
    focusLater(find, { frames: 2, from: chosenFrom.current });""", """    flushSync(() => setRestoring(false));
    if (focusLater.actedSince(choseAt.current)) return;
    focusLater(find, { frames: 2, from: chosenFrom.current });""")], "RU-RL-1a:", "RL1a-D3: a key, press or wheel during the action does not by itself stop the move", "A3 (the \"key\" move)"),
 "a7-from-is-the-target-only": (PH, [("    chose(document.activeElement, byTestId(`restore-finish-${a.id}`));", "    chose(byTestId(`restore-finish-${a.id}`));"), ("    if (a) chose(document.activeElement, byTestId(`restore-${a.kind}-${a.id}`));", "    if (a) chose(byTestId(`restore-${a.kind}-${a.id}`));")], "RU-RL-1a:", "`from` holds the element that had focus (the confirmation's button)", "none expected in Chromium: focus returns to the row's button or is lost"),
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
