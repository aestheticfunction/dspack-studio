#!/usr/bin/env python3
"""L-2 review: the two N1 guards of simulation-lifecycle.ts show(), each removed in turn, against the lifecycle's unit
tests at the head. Usage: n1-unit-controls.py <scratch worktree with dependencies>"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(sys.argv[1]); F = ROOT / "apps/composer/experimental/workspace/simulation-lifecycle.ts"
orig = F.read_bytes(); t = orig.decode()
A = "      // before it) is set aside, as an evaluation's own failure sets pending showings aside; a fresh one still decides.\n      this.evaluations++;\n"
B = "      // N1: an evaluation already pending is set aside, so its older answer cannot make it usable again.\n      this.evaluations++;\n"
def run(label):
    rep = ROOT / "apps/composer/zz-n1.json"
    subprocess.run(["npx", "vitest", "run", "experimental/workspace/simulation-lifecycle", "--reporter=json", f"--outputFile={rep}"], cwd=ROOT / "apps/composer", capture_output=True, text=True)
    d = json.loads(rep.read_text()); rep.unlink()
    tests = [a for f in d["testResults"] for a in f["assertionResults"]]
    failed = [a["fullName"] for a in tests if a["status"] != "passed"]
    print(f"{label}: {len(tests)} tests in {len(d['testResults'])} file(s), {len(failed)} failed")
    for n in failed: print("    FAILED: " + n[:230])
try:
    run("head, unchanged")
    for label, old in (("NC-N1a (the failure branch's guard removed)", A), ("NC-N1b (the refusal branch's guard removed)", B)):
        assert t.count(old) == 1
        F.write_text(t.replace(old, old.replace("      this.evaluations++;\n", ""))); run(label); F.write_bytes(orig)
finally:
    F.write_bytes(orig)
assert F.read_bytes() == orig; print("simulation-lifecycle.ts restored byte for byte")
