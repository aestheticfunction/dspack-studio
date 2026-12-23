#!/usr/bin/env python3
"""Inspector Safety revisions review: negative controls, rebuilt by the reviewer.

The candidate's seventeen controls are each one recorded change (controls/*.diff in the revision's evidence). Each is
applied here, unedited, with `git apply` to a second worktree at the revised head, built as the experimental artifact and
copied to <artifact dir>/t-<name>; the source is restored after each build. That a diff applies cleanly at the head is
itself a check of the evidence. Three more are the reviewer's, each one replacement in the source:

  narrow24  the acting button may be made as narrow as 24 px (NARROWEST 96 -> 24)
  nofit     the acting button may be narrowed until its words no longer fit (the scrollWidth test removed)
  kbd       a keyboard's click is placed like a pointer's (the first review's control, still one line)

Usage: controls.py <second worktree at the head, dependencies installed> <artifact dir> <evidence controls dir> [name ...]
"""
import subprocess, sys, shutil, pathlib, datetime, glob, os

W = "apps/composer/experimental/workspace/"
MINE = {
    "narrow24": (W + "confirm-place.ts", "const NARROWEST = 96;", "const NARROWEST = 24;", "the acting button's least width"),
    "nofit": (W + "confirm-place.ts", "if (beside(at(), pressed) && acting.scrollWidth <= acting.clientWidth) return show();", "if (beside(at(), pressed)) return show();", "that the narrowed button's words still fit"),
    "kbd": (W + "version-menu.tsx", "(e.detail > 0 ? e.currentTarget.getBoundingClientRect() : null)", "(e.currentTarget.getBoundingClientRect())", "nothing is placed for a keyboard's click"),
}

def sh(cmd, cwd, **kw):
    return subprocess.run(cmd, cwd=cwd, shell=True, text=True, capture_output=True, **kw)

def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%H:%M:%S UTC")

def build(wt, art, name, what):
    r = sh("rm -rf apps/composer/.next apps/composer/out-experimental && pnpm --filter composer build:experimental 2>&1 | grep -E 'rror|Compiled' | head -3", wt)
    ok = os.path.isdir(f"{wt}/apps/composer/out-experimental")
    if ok:
        shutil.rmtree(f"{art}/t-{name}", ignore_errors=True)
        shutil.copytree(f"{wt}/apps/composer/out-experimental", f"{art}/t-{name}")
    stat = sh("git diff --shortstat", wt).stdout.strip()
    print(f"{now()} t-{name}: {what}; change: {stat}; build: {r.stdout.strip() or 'no output'}; artifact {'copied' if ok else 'MISSING'}", flush=True)
    sh("git checkout -- .", wt)

def main():
    wt, art, ev = sys.argv[1], sys.argv[2], sys.argv[3]
    only = sys.argv[4:]
    head = sh("git rev-parse HEAD", wt).stdout.strip()
    print(f"controls at {head}", flush=True)
    assert sh("git status --short | grep -v '^??' | wc -l", wt).stdout.strip() == "0"
    for d in sorted(glob.glob(f"{ev}/*.diff")):
        name = pathlib.Path(d).stem.split("-")[0]
        if only and name not in only: continue
        a = sh(f"git apply --check '{d}' && git apply '{d}'", wt)
        if a.returncode:
            print(f"{now()} t-{name}: the recorded diff does NOT apply at the head: {a.stderr.strip()[:200]}", flush=True)
            sh("git checkout -- .", wt); continue
        build(wt, art, name, f"candidate's {pathlib.Path(d).name}, applied unedited")
    for name, (f, old, new, what) in MINE.items():
        if only and name not in only: continue
        p = pathlib.Path(wt) / f
        s = p.read_text()
        if s.count(old) != 1:
            print(f"{now()} t-{name}: the text to replace occurs {s.count(old)} times; skipped", flush=True); continue
        p.write_text(s.replace(old, new))
        build(wt, art, name, f"reviewer's: {what}")
    print(f"{now()} done; tracked files changed: {sh('git status --short | grep -v ^?? | wc -l', wt).stdout.strip()}", flush=True)

main()
