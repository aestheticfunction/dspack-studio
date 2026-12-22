#!/usr/bin/env python3
"""Interaction-readiness review: one line a mutant, from mutants.py's list and the runs' own outputs.
Usage: mutant-summary.py <probes dir> <controls output dir>"""
import re, subprocess, sys
probes, out = sys.argv[1], sys.argv[2]
rows = [l.split("\t") for l in subprocess.run(["python3", f"{probes}/mutants.py", "list"], capture_output=True, text=True).stdout.splitlines()]
print("Each mutant is one change to the head's source (diffs/<name>.diff), built into its own experimental artifact, and the")
print("candidate's tests of its area run against it at A2UI 0.9.1 (m0, the unchanged control: the whole spec, both versions).\n")
print(f"{'mutant':38} {'tests':>14}  caught by (the candidate's tests that failed)  |  what it removes")
caught = survived = 0
for name, _file, _grep, removes, _exp in rows:
    try: text = open(f"{out}/spec-{name}.txt").read()
    except OSError: print(f"{name:38} not run"); continue
    counts = {k: int(n) for n, k in re.findall(r"^\s+(\d+) (passed|failed|flaky|skipped|did not run)", text, re.M)}
    failed = sorted({re.sub(r".*› ([A-Z]\d+ [^ (:]+).*", r"\1", l) for l in text.splitlines() if re.match(r"^\s+✘", l)})
    by = sorted({f.split()[0] for f in failed})
    detail = ", ".join(f"{t} ({sum(1 for f in failed if f.split()[0] == t)})" for t in by)
    if name.startswith("m0"): verdict = "control: all pass" if not failed else "CONTROL FAILED"
    elif failed: verdict = "caught: " + detail; caught += 1
    else: verdict = "SURVIVED"; survived += 1
    print(f"{name:38} {counts.get('failed', 0):3} f {counts.get('passed', 0):3} p    {verdict:44} |  {removes.replace('removes: ', '')}")
print(f"\n{caught} caught, {survived} survived, of {caught + survived} mutants; the unchanged control apart.")
