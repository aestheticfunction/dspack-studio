# Negative controls: each one change to the head source, named for the decision it takes away, with the tests
# expected to fail. Applied by apply(name) to the working tree; restored with git checkout by the runner.
import sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
PH = "apps/composer/experimental/shell/projects-home.tsx"
C = {
  # I4-D1: no scroll padding at all.
  "nc-i4-no-padding": (SC, 'const value = bar ? `${Math.ceil(bar.getBoundingClientRect().height) + GAP}px` : "";', 'const value = "";', "P1 |P2 |P4 390x844"),
  # I4-D1: the bar observed by its content box (the first draft's).
  "nc-i4-content-box": (SC, 'sizes.observe(bar, { box: "border-box" });', 'sizes.observe(bar);', "P4 390x844"),
  # I4-D2: no guidance reveal.
  "nc-i4-no-guidance": (SC, "    if (by > 0) panel.scrollTop += by;\n", "    void by;\n", "P1 |P2 "),
  # I4-D2: no rule for a bar in the flow over a focused sticky tab.
  "nc-i4-no-tab-rule": (SC, """      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), travel);
      if (by > 0) panel.scrollTop -= by;""", """      const by = Math.min(Math.ceil(box.bottom - barTop + GAP), travel);
      void by;""", "P3 |P5 "),
  # I4-D2: no rule for a confirmation lifted over the tabs while focus is in it.
  "nc-i4-no-inbar-rule": (SC, """        const by = Math.min(Math.ceil(top + GAP - barTop), travel);
        if (by > 0) panel.scrollTop -= by;""", """        const by = Math.min(Math.ceil(top + GAP - barTop), travel);
        void by;""", "P3 |P5 "),
  # RL1-D2: Check again's sweep not caught.
  "nc-rl1-check-uncaught": (PH, """      try {
        await sweep(true);
      } catch {
        setStatus(null);
        setFailure(RESTORE.checkStopped);
        return;
      }""", "      await sweep(true);", "K1 "),
  # RL1-D3: the sweep after an outcome not caught.
  "nc-rl1-settle-uncaught": (PH, """    try {
      found = await sweep(true);
    } catch {
      setFailure(RESTORE.checkStopped);
    }""", "    found = await sweep(true);", "K2 |K3 "),
  # RL1-D3: caught, but said nothing (a silent catch).
  "nc-rl1-settle-silent": (PH, """    } catch {
      setFailure(RESTORE.checkStopped);
    }
    setStatus({ text: sentence""", """    } catch {
      /* nothing said */
    }
    setStatus({ text: sentence""", "K2 |K3 "),
  # RL1-D4: the earlier alert not cleared when Remove from the list starts (setFailure(null) back in the else branch).
  "nc-rl1-unlist-keeps-alert": (PH, [("""    // RU-RL-1 (RL1-D4): an earlier alert is cleared when either removal starts, so one raised after it is announced anew.
    setFailure(null);
    if (a.kind === "unlist") {""", """    if (a.kind === "unlist") {"""), ("""      if (!d) return;
      setRestoring(true);
      try {
        let o: Awaited<ReturnType<typeof removeCopied>>;""", """      if (!d) return;
      setFailure(null);
      setRestoring(true);
      try {
        let o: Awaited<ReturnType<typeof removeCopied>>;""")], None, "K7 "),
  # RL1-D5: the sweep after a refused file not caught.
  "nc-rl1-refused-file-uncaught": (PH, "await sweep(true).catch(() => []);\n      } else await settle(", "await sweep(true);\n      } else await settle(", "K5 "),
  # RL1-D6: the first showing's sweep not caught.
  "nc-rl1-first-showing-uncaught": (PH, "sweep().catch(() => setFailure(RESTORE.checkStopped));", "void sweep();", "K4 "),
  # RL1a-D1: no flushSync: the controls enabled by an ordinary update.
  "nc-rl1a-no-flushsync": (PH, "flushSync(() => setRestoring(false));", "setRestoring(false);", "A1 "),
  # RL1a-D1: the baseline's order for a refusal: one frame, nothing enabled first.
  "nc-rl1a-one-frame": (PH, """    flushSync(() => setRestoring(false));
    focusLater(find, { frames: 2, from: chosenFrom.current });""", """    focusLater(find, { frames: 1, from: chosenFrom.current });""", "A1 "),
  # RL1a-D2: no `from`: measured from when the move is asked for.
  "nc-rl1a-no-from": (PH, "focusLater(find, { frames: 2, from: chosenFrom.current });", "focusLater(find, { frames: 2 });", "A3 "),
}
def pairs(name):
    f, old, new, _ = C[name]
    return f, (old if isinstance(old, list) else [(old, new)])
def apply(name):
    f, ps = pairs(name)
    s = open(f).read()
    for old, new in ps:
        assert s.count(old) == 1, (name, s.count(old))
        s = s.replace(old, new)
    open(f, "w").write(s)
if __name__ == "__main__":
    if sys.argv[1] == "list":
        for k, v in C.items(): print(k, v[0], v[3], sep="\t")
    elif sys.argv[1] == "check":
        for k in C:
            f, ps = pairs(k); txt = open(f).read(); print(k, [txt.count(o) for o, _ in ps])
    else:
        apply(sys.argv[1])
