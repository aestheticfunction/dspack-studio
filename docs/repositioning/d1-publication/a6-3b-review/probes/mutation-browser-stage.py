#!/usr/bin/env python3
"""REVIEW-ONLY. For unit-level survivors of mutation-campaign.py: rebuild the experimental artifact with the one
mutant, and run A6.3b's browser specs (project composer-experimental) against it.
Usage: mutation-browser-stage.py <scratch-worktree> <head-worktree> <out-dir> <ID>..."""
import importlib.util, pathlib, re, shutil, subprocess, sys
W, H, O = (pathlib.Path(p) for p in sys.argv[1:4]); ids = sys.argv[4:]
src = (pathlib.Path(__file__).parent / "mutation-campaign.py").read_text()
ns = {}; exec(src.split("wide = ")[0].replace("W = pathlib.Path(sys.argv[1]); O = pathlib.Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)", f"W = pathlib.Path('{W}'); O = pathlib.Path('{O}')"), ns)
M = {m[0]: m for m in ns["M"]}
lines = []
for mid in ids:
    _, path, what, old, new = M[mid]; file = W / "apps/composer" / path; text = file.read_text(); assert text.count(old) == 1
    file.write_text(text.replace(old, new))
    try:
        b = subprocess.run("pnpm --filter composer build:experimental", shell=True, cwd=W, capture_output=True, text=True)
    finally:
        file.write_text(text)
    if b.returncode != 0:
        lines.append(f"{mid}  BUILD FAILED  {what}"); (O / f"{mid}-build.txt").write_text((b.stdout + b.stderr)[-3000:]); continue
    out = H / "apps/composer" / f"out-{mid.lower()}"; shutil.rmtree(out, ignore_errors=True); shutil.copytree(W / "apps/composer/out-experimental", out)
    t = subprocess.run(f"REVIEW_OUT_DIR=out-{mid.lower()} REVIEW_PORT=3341 npx playwright test --config zz-review.playwright.config.ts composer-a6-3b composer-a6a-experimental --project composer-experimental --trace off --reporter=list", shell=True, cwd=H, capture_output=True, text=True)
    log = re.sub(r"\x1b\[[0-9;]*m", "", t.stdout + t.stderr); (O / f"{mid}-browser.txt").write_text(log)
    failed = re.findall(r"✘\s+\d+ \[composer-experimental\] › (e2e/\S+) › (.{0,110})", log)
    passed = re.search(r"(\d+) passed", log); nf = re.search(r"(\d+) failed", log)
    lines.append(f"{mid}  {'CAUGHT in the browser' if t.returncode != 0 else 'SURVIVED the browser specs too'}  {what}  [{nf.group(1) if nf else 0} failed, {passed.group(1) if passed else 0} passed]")
    for f in failed: lines.append(f"      failed: {f[0]} › {f[1]}")
    shutil.rmtree(out, ignore_errors=True); print(lines[-1 - len(failed)], flush=True)
assert subprocess.run(["git", "status", "--porcelain", "--", "apps/composer/experimental"], cwd=W, capture_output=True, text=True).stdout.strip() == ""
(O / "browser-stage-summary.txt").write_text("\n".join(lines) + "\n")
