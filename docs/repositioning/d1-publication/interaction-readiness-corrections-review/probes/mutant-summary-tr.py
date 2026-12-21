#!/usr/bin/env python3
"""Interaction-readiness corrections review: one line a mutant, from mutants-tr.py's list and the runs' own outputs.
Usage: mutant-summary-tr.py <probes dir> <controls output dir>"""
import re, subprocess, sys
probes, out = sys.argv[1], sys.argv[2]
rows = [l.split("\t") for l in subprocess.run(["python3", f"{probes}/mutants-tr.py", "list"], capture_output=True, text=True).stdout.splitlines()]
print("Each mutant is one change to the revised head's source (diffs/<name>.diff), built into its own experimental artifact,")
print("and the candidate's tests named run against it at both A2UI versions (m0, the unchanged control: the tests the t mutants run).")
print("Failed tests are given as test (number of sizes failed at 0.9.1 / at 1.0).\n")
caught = survived = 0
for name, _file, grep, removes, exp in rows:
    try: text = open(f"{out}/spec-{name}.txt").read()
    except OSError: print(f"{name}: not run\n"); continue
    counts = {k: int(n) for n, k in re.findall(r"^\s+(\d+) (passed|failed|flaky|skipped|did not run)", text, re.M)}
    failed = set()
    for l in text.splitlines():
        m = re.match(r"^\s+✘\s+\d+ \[(composer-experimental[^\]]*)\].*› ([A-Z]\d+[a-z]?) ([0-9x]+)", l)
        if m: failed.add(("1.0" if m.group(1).endswith("1.0") else "0.9.1", m.group(2), m.group(3)))
    tests = sorted({t for _v, t, _s in failed})
    detail = ", ".join(f"{t} ({sum(1 for v, tt, _ in failed if tt == t and v == '0.9.1')}/{sum(1 for v, tt, _ in failed if tt == t and v == '1.0')})" for t in tests)
    sizes = "; ".join(f"{t}: " + " ".join(sorted({s for _v, tt, s in failed if tt == t})) for t in tests)
    if name.startswith("m0"): verdict = "control: all pass" if not failed else "CONTROL FAILED: " + detail
    elif failed: verdict = "caught: " + detail; caught += 1
    else: verdict = "SURVIVED"; survived += 1
    print(f"{name}\n   {removes}\n   {exp}\n   tests run: {grep.strip() or 'the whole spec'}; {counts.get('failed', 0)} failed, {counts.get('passed', 0)} passed\n   {verdict}" + (f"\n   sizes: {sizes}" if sizes else "") + "\n")
print(f"{caught} caught, {survived} survived, of {caught + survived} mutants; the unchanged control apart.")
