#!/usr/bin/env python3
"""Recovery UX review: the reviewer's own negative controls. One change each to the corrected projects-home.tsx at the head,
the experimental artifact built from it, the artifact copied aside, and the file put back from git (hash compared).
Usage: mutants.py <worktree at the head, deps installed> <directory to copy artifacts to> <log file> [names...]
The candidate's spec and this review's probe are then run against each artifact by mutant-runs.sh."""
import hashlib, pathlib, shutil, subprocess, sys, time

WT, DEST, LOG = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
ONLY = sys.argv[4:]
F = WT / "apps/composer/experimental/shell/projects-home.tsx"
U_SWEEP = "    await sweep(true).catch(() => []);\n    setRestoring(false);\n    focusLater(() => document.querySelector<HTMLElement>(`[data-testid=\"${retry}\"]`) ?? restoreRef.current, { frames: 2 });\n  };"
ACT_CALL = "        await unexpected(RESTORE.unexpectedFinish(a.name), `restore-finish-${a.id}`);\n        return;"
REM_CALL = "          await unexpected(RESTORE.unexpectedRemove(a.name), `restore-remove-${a.id}`);\n          return;"
ACT_START = "    if (!d) return;\n    setFailure(null);\n    setRestoring(true);\n    setStatus({ text: RESTORE.progress"
REM_START = "      if (!d) return;\n      setFailure(null);\n      setRestoring(true);\n      try {"
DROP = "for (const k of Object.keys(window.localStorage)) if (k.includes(a.id)) window.localStorage.removeItem(k);"

# name: (what it is, [(old, new)...])
MUTANTS = {
    "m0-unchanged": ("No change: the head as it is, built the same way in the same worktree (the positive control of these builds)", []),
    "m1-finish-rethrows": ("Finish restoring's catch throws again (the correction undone for Finish restoring only)", [(ACT_CALL, "        throw new Error(\"review mutant\");")]),
    "m2-remove-rethrows": ("Remove what was copied's catch throws again (the correction undone for Remove only)", [(REM_CALL, "          throw new Error(\"review mutant\");")]),
    "m3-sentences-swapped": ("Each action says the other action's sentences", [(ACT_CALL, ACT_CALL.replace("unexpectedFinish", "unexpectedRemove")), (REM_CALL, REM_CALL.replace("unexpectedRemove", "unexpectedFinish"))]),
    "m4-focus-restore-a-copy": ("Focus always to Restore a copy, never the row's own button", [(U_SWEEP, U_SWEEP.replace("document.querySelector<HTMLElement>(`[data-testid=\"${retry}\"]`) ?? restoreRef.current", "restoreRef.current"))]),
    "m5-no-clear-at-finish": ("setFailure(null) removed at the start of Finish restoring only", [(ACT_START, ACT_START.replace("    setFailure(null);\n", ""))]),
    "m6-no-clear-at-remove": ("setFailure(null) removed at the start of Remove what was copied only", [(REM_START, REM_START.replace("      setFailure(null);\n", ""))]),
    "m7-remove-catch-deletes": ("Remove's catch deletes the restore's keys itself (an exception taken as a confirmation)", [(REM_CALL, "          " + DROP + "\n" + REM_CALL)]),
    "m8-finish-catch-deletes": ("Finish restoring's catch deletes the restore's keys itself (uncertain cleanup)", [(ACT_CALL, "        " + DROP + "\n" + ACT_CALL)]),
    "m9-sweep-uncaught": ("The handler's sweep no longer catches its own exception", [(U_SWEEP, U_SWEEP.replace("await sweep(true).catch(() => []);", "await sweep(true);"))]),
    "m10-e6-original-order": ("E-6's first order: no setRestoring(false) before the focus move, and one frame", [(U_SWEEP, U_SWEEP.replace("    setRestoring(false);\n", "").replace("frames: 2", "frames: 1"))]),
    "m11-sweep-without-list": ("The handler's sweep called as sweep(false)", [(U_SWEEP, U_SWEEP.replace("await sweep(true).catch", "await sweep(false).catch"))]),
    "m12-finish-catch-retries": ("Finish restoring's catch runs the recovery action again by itself", [(ACT_CALL, "        await finishRestoring(a.id, d).catch(() => null);\n" + ACT_CALL)]),
}

def sh(cmd, **kw): return subprocess.run(cmd, shell=True, cwd=WT, capture_output=True, text=True, **kw)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def log(s):
    with LOG.open("a", encoding="utf-8") as f: f.write(s + "\n")
    print(s, flush=True)

head = sh("git rev-parse HEAD").stdout.strip()
clean = sh("git status --porcelain -- apps/composer/experimental apps/composer/app apps/composer/scripts").stdout.strip()
original = F.read_text(encoding="utf-8"); h0 = sha(F)
assert sh(f"git hash-object {F}").stdout.strip() == sh("git rev-parse HEAD:apps/composer/experimental/shell/projects-home.tsx").stdout.strip(), "the file is not the head's"
log(f"worktree at {head}; tracked changes under apps/composer before: {clean or 'none'}; projects-home.tsx sha256 {h0}")
DEST.mkdir(parents=True, exist_ok=True)
for name, (what, edits) in MUTANTS.items():
    if ONLY and name not in ONLY: continue
    text = original
    for old, new in edits:
        assert text.count(old) == 1, f"{name}: the text to replace occurs {text.count(old)} times"
        text = text.replace(old, new)
    F.write_text(text, encoding="utf-8")
    diff = (sh("git diff --stat -- apps/composer/experimental/shell/projects-home.tsx").stdout.strip().splitlines() or ["no difference"])[-1].strip()
    (DEST / f"{name}.diff").write_text(sh("git diff -- apps/composer/experimental/shell/projects-home.tsx").stdout, encoding="utf-8")
    t = time.time()
    b = sh("pnpm --filter composer build:experimental 2>&1 | tail -n 25")
    ok = (WT / "apps/composer/out-experimental/index.html").exists() and "Failed to compile" not in b.stdout and "ELIFECYCLE" not in b.stdout
    out = DEST / f"out-{name}"
    if out.exists(): shutil.rmtree(out)
    if ok: shutil.copytree(WT / "apps/composer/out-experimental", out)
    F.write_text(original, encoding="utf-8")
    back = sha(F) == h0 and not sh("git status --porcelain -- apps/composer/experimental/shell/projects-home.tsx").stdout.strip()
    log(f"{name}: {what}\n   diff: {diff}; built: {'yes' if ok else 'NO'} in {time.time() - t:.0f}s; file put back and equal to the head: {back}")
    if not ok: log("   " + b.stdout[-1500:].replace("\n", "\n   "))
log("done")
