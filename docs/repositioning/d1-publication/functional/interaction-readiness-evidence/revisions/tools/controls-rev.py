# Targeted revisions (INTERACTION-READINESS.md section 22): negative controls of TR-1, each one change to the revised
# head's sticky-clearance.ts, named for what it takes away, with the tests expected to catch it. Applied to the working
# tree by apply(name); restored with git checkout by the runner (nc-rev.sh). "list" prints name, file and pattern.
import subprocess, sys
SC = "apps/composer/experimental/workspace/sticky-clearance.ts"
C = {
  # TR1-D1 removed: the module as at 143e516 (the overlap step scrolls back by at most `travel`, nothing for a bar at
  # the foot). Written by the runner with git show, not by replacement.
  "nc-t1-no-tr1": (SC, None, None, "P6 |P7 "),
  # TR1-D1 clears the control but not its guidance: in the overlap case the guidance is left out of what must end
  # above the bar.
  "nc-t2-no-guidance-when-overlapping": (SC, ".filter((r) => r.height > 0 && r.top >= box.top)\n", ".filter((r) => r.height > 0 && r.top >= box.top && !overlaps)\n", "P6 "),
  # Added after NC-T2 survived (section 23, E-12). TR1-D1 clears the control, and no guidance is ever revealed (in the
  # overlap case or after it): what P6's hint assertion must catch.
  "nc-t3-no-guidance-at-all": (SC, ".filter((r) => r.height > 0 && r.top >= box.top)\n", ".filter(() => false)\n", "P6 |P1 "),
  # Probes of NC-T2's survival, not controls: the reveal asked for when watched guidance reports a size (which includes
  # the observer's first report, just after focus arrives) taken away, A with TR1-D1 as built, B with NC-T2's change.
  "nc-t2-probe-a-fix-without-size-reveal": (SC, [("    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;\n", "    void entries;\n")], None, "P6 "),
  "nc-t2-probe-b-t2-without-size-reveal": (SC, [("    if (entries.some((e) => watchedGuidance.includes(e.target as HTMLElement))) revealDue = true;\n", "    void entries;\n"), (".filter((r) => r.height > 0 && r.top >= box.top)\n", ".filter((r) => r.height > 0 && r.top >= box.top && !overlaps)\n")], None, "P6 "),
}
def apply(name):
    f, old, new, _ = C[name]
    if old is None and new is None and not isinstance(old, list):
        subprocess.run(f"git show 143e5168:{f} > {f}", shell=True, check=True)
        return
    pairs = old if isinstance(old, list) else [(old, new)]
    s = open(f, encoding="utf-8").read()
    for a, b in pairs:
        if s.count(a) != 1:
            sys.exit(f"{name}: expected one occurrence, found {s.count(a)}")
        s = s.replace(a, b)
    open(f, "w", encoding="utf-8").write(s)
if __name__ == "__main__":
    if sys.argv[1] == "list":
        for k, (f, _, _, pat) in C.items():
            print(f"{k}\t{f}\t{pat}")
    else:
        apply(sys.argv[1])
