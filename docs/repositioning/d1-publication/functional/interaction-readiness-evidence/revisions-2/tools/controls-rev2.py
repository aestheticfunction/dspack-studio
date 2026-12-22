# Second targeted revisions (INTERACTION-READINESS.md section 24): negative controls of TR-3 and TR-4, each one change
# to the candidate's sticky-clearance.ts, named for what it takes away, with the tests expected to catch it (TR3-AC6,
# TR4-AC2). Applied to the working tree by apply(name); restored with git checkout by the runner (nc-rev2.sh). "list"
# prints name, file and pattern.
import sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
C = {
  # NC-P1: no press tracked. Every move is made a frame after focus arrives, as at a520dda.
  "nc-p1-no-press": (SC, [("    if (event.button === 0 && event.isPrimary) pressing = true;\n", "    void event;\n")], "P9 "),
  # NC-P2: only TR1-D1's step waits: a control overlapping the bar at the foot is held until the press ends; a control
  # wholly above the bar whose guidance is under it (I4-D2's step) is moved during the press. F-3's case is to fail,
  # F-2's to pass.
  "nc-p2-only-overlap-waits": (SC, [
      ("    if (revealDue && !pressing) {\n", "    if (revealDue) {\n"),
      ("    if (!ends.length) return;\n", "    if (!ends.length) return;\n    if (pressing && overlaps) {\n      revealDue = true;\n      return;\n    }\n"),
    ], "P9 "),
  # NC-P3: nothing asked for when the press ends: the reveal stays due until something else asks for a frame.
  "nc-p3-nothing-at-release": (SC, [("    pressing = false;\n    soon();\n", "    pressing = false;\n")], "P9 |P10 "),
  # NC-P4: TR3-D2 removed: only a pointer's release ends a press; the window's blur and a key press do not.
  "nc-p4-no-blur-or-key": (SC, [
      ("    if (event.key !== \"Shift\" && event.key !== \"Control\" && event.key !== \"Alt\" && event.key !== \"Meta\") onPressEnd();\n", "    void event;\n"),
      ("  view.addEventListener(\"blur\", onPressEnd);\n", ""),
    ], "P11 |P1 |P2 "),
  # NC-P5: the wait ends at the next frame, whether or not the press has.
  "nc-p5-one-frame": (SC, [("    if (revealDue && !pressing) {\n", "    if (pressing) {\n      pressing = false;\n      soon();\n      return;\n    }\n    if (revealDue) {\n")], "P9 "),
  # NC-F4: TR4-D1 removed: step 3 as at a520dda, with no tolerance.
  "nc-f4-old-step-3": (SC, [("    if (!overlaps && edge.bottom <= box.top + 0.5) return;\n", "    if (!overlaps && barTop < box.bottom) return;\n")], "P8 |P6 "),
}
def apply(name):
    f, pairs, _ = C[name]
    s = open(f, encoding="utf-8").read()
    for a, b in pairs:
        if s.count(a) != 1:
            sys.exit(f"{name}: expected one occurrence, found {s.count(a)}")
        s = s.replace(a, b)
    open(f, "w", encoding="utf-8").write(s)
if __name__ == "__main__":
    if sys.argv[1] == "list":
        for k, (f, _, pat) in C.items():
            print(f"{k}\t{f}\t{pat}")
    else:
        apply(sys.argv[1])
