#!/usr/bin/env python3
"""Inspector Safety acceptance review: the reviewer's one-change controls.

Each control is ONE change to the head's source in a second worktree, built as the experimental artifact and copied to
<artifact dir>/c-<name>; the source is restored after each build. The candidate's tests are then run against each
artifact (controls-runs.sh): a control that no test fails on is a gap in the tests.

Some repeat the candidate's own controls from this review's hands (so their claim "caught" is not taken on trust);
those marked "reviewer's" are changes the candidate did not try.

Usage: controls.py <second worktree at the head, dependencies installed> <artifact dir> [name ...]
"""
import subprocess, sys, shutil, pathlib, datetime

W = "apps/composer/experimental/workspace/"
CONTROLS = {
    # name: (file, old, new, what is taken away, whose)
    "f2": (W + "library.tsx", ".cl-states__remove { margin-inline-start: auto; }", ".cl-states__remove { }", "F-5: Remove… at the end of its row", "candidate's f2"),
    "f3": (W + "library.tsx", ".cl-states__confirm { display: grid; grid-template-columns: minmax(0, 1fr) minmax(6.5em, auto);", ".cl-states__confirm { display: grid; grid-template-columns: minmax(0, 1fr) auto;", "F-5: the last column's least width", "candidate's f3"),
    "w3": (W + "library.tsx", ".cl-withdraw__confirm { display: grid; grid-template-columns: minmax(0, 1fr) minmax(12em, auto);", ".cl-withdraw__confirm { display: grid; grid-template-columns: minmax(0, 1fr) auto;", "IS-RL-1/7: the last column's least width", "candidate's w3"),
    "x1": (W + "library.tsx", '<button className="cl-tool cl-withdraw" onClick={() => setOpen("restore")} data-testid="restore">', '<button className="cl-tool" onClick={() => setOpen("restore")} data-testid="restore">', "IS-RL-7: Restore approval… at the end of its row", "candidate's x1"),
    "p1": (W + "playground.tsx", ".pg-halves { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);", ".pg-halves { display: flex; flex-wrap: wrap;", "IS-RL-8: the Playground confirmation's halves", "candidate's p1"),
    "noswap": (W + "confirm-place.ts", "  set(true);\n  if (beside(at(), pressed)) return;\n", "", "IS-RL-6: the two buttons changing ends", "candidate's m3"),
    "settle0": (W + "confirm-place.ts", "const SETTLES = 6;", "const SETTLES = 0;", "IS-RL-6: placed again while the page settles", "candidate's m5"),
    "gap0": (W + "confirm-place.ts", "export const GAP = 8;", "export const GAP = 0;", "IS-RL-6: the 8 px kept between the pressed box and the acting button", "reviewer's"),
    "nopad": (W + "confirm-place.ts", "  for (const { over, under } of spaces(at(), pressed)) {\n    set(false, over, under);\n    if (aboveOrBelow(at(), pressed)) return;\n  }\n", "", "IS-RL-6: space added over or under the row", "candidate's m4"),
    "kbd": (W + "version-menu.tsx", "(e.detail > 0 ? e.currentTarget.getBoundingClientRect() : null)", "(e.currentTarget.getBoundingClientRect())", "IS-RL-6: nothing is placed for a keyboard's click", "reviewer's"),
    "r3": (W + "sticky-clearance.ts", "  const onPointer = () => {\n    keyed = false;\n  };", "  const onPointer = () => {\n    keyed = true;\n  };", "IR-RL-5: the keyboard-only rule", "candidate's r3"),
    "r1": (W + "sticky-clearance.ts", "    if (arriving && !bar?.contains(el)) clearTabs(el);\n", "", "IR-RL-5: the step", "candidate's r1"),
    "tabgap0": (W + "sticky-clearance.ts", "    const by = Math.ceil(over.bottom + GAP - box.top);", "    const by = Math.ceil(over.bottom - box.top);", "IR-RL-5: the 8 px below the tabs (the focus indicator's room)", "reviewer's"),
    "lifted": (W + "sticky-clearance.ts", "    lifted = panel.scrollTop < scrolled;", "    lifted = false;", "IR-RL-5: IS-D7, a tall control the browser scrolled back to", "reviewer's"),
}

def main():
    wt, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    names = sys.argv[3:] or list(CONTROLS)
    out.mkdir(parents=True, exist_ok=True)
    head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=wt, capture_output=True, text=True).stdout.strip()
    print(f"worktree at {head}")
    for name in names:
        path, old, new, what, whose = CONTROLS[name]
        f = wt / path
        src = f.read_text()
        assert src.count(old) == 1, f"{name}: the text to change occurs {src.count(old)} times"
        f.write_text(src.replace(old, new))
        try:
            shutil.rmtree(wt / "apps/composer/.next", ignore_errors=True)
            shutil.rmtree(wt / "apps/composer/out-experimental", ignore_errors=True)
            b = subprocess.run(["pnpm", "--filter", "composer", "build:experimental"], cwd=wt, capture_output=True, text=True)
            diff = subprocess.run(["git", "diff", "--shortstat"], cwd=wt, capture_output=True, text=True).stdout.strip()
            dest = out / f"c-{name}"
            shutil.rmtree(dest, ignore_errors=True)
            if b.returncode == 0: shutil.copytree(wt / "apps/composer/out-experimental", dest)
            print(f"{datetime.datetime.utcnow():%H:%M:%S} UTC  c-{name}  [{whose}]  {what}: build exit {b.returncode}; {diff}; {sum(1 for p in dest.rglob('*') if p.is_file()) if dest.exists() else 0} files", flush=True)
        finally:
            f.write_text(src)
    left = subprocess.run(["git", "status", "--short"], cwd=wt, capture_output=True, text=True).stdout
    print("tracked files left changed:", len([l for l in left.splitlines() if not l.startswith("??")]))

main()
