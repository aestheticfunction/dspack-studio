#!/usr/bin/env python3
"""REVIEW-ONLY (second round). Page-level negative controls of my own, different from the candidate's: product changes
applied in a scratch worktree at 14d14c3, the experimental artifact rebuilt with them, copied beside the unmodified
artifact, and the source restored. Each build carries changes that different tests of the round's browser spec must see,
so each change is attributed by the tests and assertions that fail. Nothing here touches PR #196 or a tracked branch.
Usage: mutation-page.py build <mutation-worktree> <artifact-worktree> <out-dir>
       mutation-page.py run <artifact-worktree> <out-dir>      (runs composer-a6-3b-corrections at A2UI 0.9.1)"""
import subprocess, sys, pathlib, shutil, re, os
E = "apps/composer/experimental/"
PH, DLG, SC, WD = E + "shell/projects-home.tsx", E + "shell/save-copy-dialog.tsx", E + "portability/save-copy.ts", E + "portability/words.ts"
CH = {
 "P2": (PH, "F-3: the catch does not clear the busy status line", '        setStatus(null);\n        setFailure(RESTORE.unexpected);', '        setFailure(RESTORE.unexpected);'),
 "P4": (PH, "F-3: the catch does not run the sweep (no rows derived, nothing cleaned)", '        await sweep(true).catch(() => []);\n        return;', '        return;'),
 "P6": (PH, "F-3: the catch's sweep does not read the project list again", 'await sweep(true).catch(() => []);', 'await sweep(false).catch(() => []);'),
 "D2": (DLG, "F-2: the dialog shows no qualification", '{p.qualifications.map((q, i) => (', '{p.qualifications.slice(0, 0).map((q, i) => ('),
 "D4": (DLG, "F-1/F-2: the blocked state does not say the fallback file has no compositions", '            <p className="sc__text">{SAVE.fallback}</p>\n', ''),
 "D5": (DLG, "F-1/F-2: the blocked state does not say nothing was downloaded", '            <p className="sc__text">{SAVE.blockedNothing}</p>\n', ''),
 "D7": (DLG, "F-2: Before you save is not a note region", '<section className="sc__box sc__box--note" role="note" aria-labelledby="sc-before" data-testid="save-before">', '<section className="sc__box sc__box--note" aria-labelledby="sc-before" data-testid="save-before">'),
 "K4": (SC, "F-1: the technical details do not name expected-missing", 'const stops: CopyStop[] = result.stops.map((s) => (expectedMissing && s.code === "promotions-unreadable" ? { code: "promotions-unreadable", status: "expected-missing" } : s));', 'const stops: CopyStop[] = result.stops;'),
 "W1": (WD, "F-3: the sentence no longer says the chosen file is not affected", 'unexpected: { text: "The restore stopped because of a problem Composer didn’t expect. The file you chose is not affected.",', 'unexpected: { text: "The restore stopped because of a problem Composer didn’t expect.",'),
}
SETS = {"rx": ["P2", "D2", "D4"], "ry": ["P4", "D7", "D5"], "rz": ["W1", "K4"], "rv": ["P6"]}
mode = sys.argv[1]
if mode == "build":
    W, H, O = (pathlib.Path(a).resolve() for a in sys.argv[2:5]); O.mkdir(parents=True, exist_ok=True)
    for name, ids in SETS.items():
        try:
            for i in ids:
                path, what, old, new = CH[i]; f = W / path; s = f.read_text(); assert s.count(old) == 1, (i, s.count(old)); f.write_text(s.replace(old, new))
            d = subprocess.run(["git", "diff", "--", "apps/composer/experimental"], cwd=W, capture_output=True, text=True).stdout
            (O / f"page-{name}-diff.txt").write_text("".join(f"{i}: {CH[i][1]}\n" for i in ids) + "\n" + d)
            b = subprocess.run(["pnpm", "--filter", "composer", "build:experimental"], cwd=W, capture_output=True, text=True)
            (O / f"page-{name}-build.txt").write_text((b.stdout + b.stderr)[-3000:] + f"\nexit {b.returncode}\n")
            dest = H / "apps/composer" / f"out-{name}"; shutil.rmtree(dest, ignore_errors=True); shutil.copytree(W / "apps/composer/out-experimental", dest)
            print(name, ids, "build exit", b.returncode, flush=True)
        finally:
            subprocess.run(["git", "checkout", "--", "apps/composer/experimental"], cwd=W, check=True)
    assert subprocess.run(["git", "status", "--porcelain", "--", "apps/composer/experimental"], cwd=W, capture_output=True, text=True).stdout.strip() == ""
else:
    H, O = (pathlib.Path(a).resolve() for a in sys.argv[2:4])
    for n, (name, ids) in enumerate(SETS.items()):
        env = dict(os.environ, REVIEW_PORT=str(3331 + n), REVIEW_OUT_DIR=f"out-{name}", REVIEW_WORKERS="2")
        r = subprocess.run(["npx", "playwright", "test", "-c", "zz-review.playwright.config.ts", "composer-a6-3b-corrections", "--project=composer-experimental", "--trace", "off", "--reporter=list"], cwd=H, env=env, capture_output=True, text=True)
        out = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout + r.stderr)
        (O / f"page-{name}-run.txt").write_text("".join(f"{i}: {CH[i][1]}\n" for i in ids) + "\n" + out + f"\nexit {r.returncode}\n")
        print(name, ids, "exit", r.returncode, "|", " ".join(re.findall(r"^\s+\d+ (?:passed|failed)", out, re.M)).strip(), flush=True)
