"""The corrected usefulness-sheet spec against a sheet broken on purpose, one way at a time. The sheet's component is
restored after the last. From the repository's root, on a clean tree:

    PLAYWRIGHT_BROWSERS_PATH=... python3 -I <this file> > controls.txt
"""
import os
import re
import subprocess
import tempfile

ROOT = os.getcwd()
SHEET = f"{ROOT}/apps/composer/scripts/usefulness-sheet.tsx"
HARNESS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "forced-order.cjs")
good = open(SHEET, encoding="utf-8").read()
DONE = '"Saved. Every screen is rated."'
PART = '`Saved. ${cases.length - rated} screens are not rated yet, so these ratings are not accepted yet.`'
LINE = f'setSaid(rated === cases.length ? {DONE} : {PART});'
CONTROLS = [
    ("no message when half done", LINE, f'setSaid(rated === cases.length ? {DONE} : "");'),
    ("a half-done sheet said to be complete", LINE, f'setSaid({DONE});'),
    ("no message when complete", LINE, f'setSaid(rated === cases.length ? "" : {PART});'),
    ("the wrong message when complete", LINE, f'setSaid(rated === cases.length ? "Saved." : {PART});'),
    ("saving says nothing at all", "    " + LINE + "\n", ""),
    ("the right words, but not as a status", '<p role="status">{said}</p>', "<p>{said}</p>"),
]
print("# The corrected spec against a sheet broken on purpose (then restored). Screens 0, 11 and 23, third and last: 6 tests each; 11 and 23 hold a spinner.")
try:
    for name, old, new in CONTROLS:
        assert good.count(old) == 1, (name, good.count(old))
        open(SHEET, "w", encoding="utf-8").write(good.replace(old, new))
        command = ["node", HARNESS, "e2e/usefulness-sheet.spec.ts", f"--output={tempfile.mkdtemp()}", "-g", r"rater: screen (0|11|23) stands"]
        run = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=500)
        out = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", run.stdout)
        counts = " ".join(line.strip() for line in out.split("\n") if re.match(r"^\s+\d+ (passed|failed|flaky|skipped|did not)", line))
        errors = sorted({line.strip() for line in out.split("\n") if line.strip().startswith(("Error: expect", "Expected", "Received string", "Error: element"))})
        print(f"\n## {name}\nexit {run.returncode}; {counts}", flush=True)
        for error in errors[:6]:
            print("   " + error[:170])
finally:
    open(SHEET, "w", encoding="utf-8").write(good)
