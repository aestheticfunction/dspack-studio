#!/usr/bin/env python3
"""L-2 review: build the experimental artifact of one-change mutants, for the browser negative controls.

Usage: build-mutants.py <repo> <build worktree at e588bf1 with dependencies> <artifact dir> <log dir> <label>...

Labels:
  nc-n1a, nc-n1b            head code, with one N1 guard removed from simulation-lifecycle.ts show()
                            (a: the failure branch's `this.evaluations++`; b: the refusal branch's)
  base-nc-n1a, base-nc-n1b  the same on the base's code (59ccf00's discovery.ts in place of the head's)
  V-06, V-07, V-09, ...     this review's mutants of discovery.ts, as defined in mutation-unit.py
Every changed file is restored and compared byte for byte after each build."""
import hashlib, pathlib, shutil, subprocess, sys
REPO, ROOT, ART, LOG = (pathlib.Path(p) for p in sys.argv[1:5])
labels = sys.argv[5:]
W = ROOT / "apps/composer/experimental/workspace"
DISC, LIFE = W / "discovery.ts", W / "simulation-lifecycle.ts"
orig = {DISC: DISC.read_bytes(), LIFE: LIFE.read_bytes()}
base_disc = subprocess.run(["git", "-C", str(REPO), "show", "59ccf00b26e90e3676872ce2b471c270dbc13741:apps/composer/experimental/workspace/discovery.ts"], capture_output=True, check=True).stdout
# the discovery mutants, from mutation-unit.py (its definitions only)
ns = {}
argv = sys.argv; sys.argv = ["mutation-unit.py", str(ROOT), str(LOG)]
exec((pathlib.Path(__file__).parent / "mutation-unit.py").read_text().split("\ndef run(")[0], ns)
sys.argv = argv
MUT = {name.split()[0]: (name, edits) for name, edits in ns["MUTANTS"]}
life = orig[LIFE].decode()
A_OLD = "      // before it) is set aside, as an evaluation's own failure sets pending showings aside; a fresh one still decides.\n      this.evaluations++;\n"
B_OLD = "      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.\n      this.evaluations++;\n"
assert life.count(A_OLD) == 1 and life.count(B_OLD) == 1
def n1(which): return life.replace(A_OLD if which == "a" else B_OLD, (A_OLD if which == "a" else B_OLD).replace("      this.evaluations++;\n", ""))
try:
    for label in labels:
        desc = label
        if label in ("nc-n1a", "nc-n1b"): LIFE.write_text(n1(label[-1]))
        elif label in ("base-nc-n1a", "base-nc-n1b"): LIFE.write_text(n1(label[-1])); DISC.write_bytes(base_disc)
        else:
            desc, edits = MUT[label]; t = orig[DISC].decode()
            for old, new in edits:
                assert t.count(old) == 1; t = t.replace(old, new)
            DISC.write_text(t, encoding="utf-8")
        diff = subprocess.run(["git", "-C", str(ROOT), "diff", "--stat"], capture_output=True, text=True).stdout.strip().splitlines()
        shutil.rmtree(ROOT / "apps/composer/out-experimental", ignore_errors=True); shutil.rmtree(ROOT / "apps/composer/.next", ignore_errors=True)
        p = subprocess.run(["pnpm", "--filter", "composer", "build:experimental"], cwd=ROOT, capture_output=True, text=True)
        (LOG / f"build-{label}.txt").write_text(p.stdout + p.stderr)
        out = ART / f"{label}-experimental"; shutil.rmtree(out, ignore_errors=True)
        if p.returncode == 0: shutil.copytree(ROOT / "apps/composer/out-experimental", out)
        print(f"{label}: {desc}\n    changed: {'; '.join(l.strip() for l in diff[:-1])}\n    build exit {p.returncode}", flush=True)
        for f, b in orig.items(): f.write_bytes(b)
finally:
    for f, b in orig.items(): f.write_bytes(b)
for f, b in orig.items(): assert f.read_bytes() == b
print("restored: " + ", ".join(f"{f.name} sha256 {hashlib.sha256(b).hexdigest()[:16]}" for f, b in orig.items()))
print("git status of the build worktree (tracked files): " + (subprocess.run(["git", "-C", str(ROOT), "status", "--porcelain", "--untracked-files=no"], capture_output=True, text=True).stdout.strip() or "clean"))
