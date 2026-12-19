#!/usr/bin/env python3
"""REVIEW-ONLY. Extracts from the exact-head CI run's metadata and job logs (downloaded with `gh api`, read-only):
identifiers, the head commit, conclusions, each job's steps, and the lines carrying totals, checks and the
performance ratios. Actor and repository-owner fields are not written.  Usage: ci-extract.py <dir with downloads>"""
import json, re, sys, pathlib
D = pathlib.Path(sys.argv[1]); run = json.loads((D / "run-50399262317.json").read_text()); jobs = json.loads((D / "run-50399262317-jobs.json").read_text())
out = [f"run {run['id']}  workflow \"{run['name']}\"  event {run['event']}  attempt {run['run_attempt']}", f"head_sha {run['head_sha']}  head_branch {run['head_branch']}", f"status {run['status']}  conclusion {run['conclusion']}  created {run['created_at']}  updated {run['updated_at']}", f"pull requests: {[p['number'] for p in run.get('pull_requests', [])]}", ""]
for j in jobs["jobs"]:
    out.append(f"job {j['id']}  {j['name']}  conclusion {j['conclusion']}  {j['started_at']} to {j['completed_at']}")
    for s in j["steps"]: out.append(f"    {s['number']:>2} {s['conclusion'] or s['status']:9} {s['name']}")
out.append("")
strip = lambda l: re.sub(r"^\S+Z ", "", re.sub(r"\x1b\[[0-9;]*m", "", l)).rstrip()
pats = [r"Test Files\s+\d+", r" Tests\s+\d+ ", r"^\s*\d+ (passed|skipped|failed|flaky|did not run)\b", r"^check-default-artifact", r"^check-experimental-deploy", r"[Rr]atio\b.*\d\.\d", r"baseline unchanged", r"##\[error\]", r"Running \d+ tests", r"controls ok", r"V5 budget", r"A2UI P0 conformance"]
for name in ["job-155497148781.txt", "job-155497148363.txt"]:
    out.append(f"--- {name}: lines carrying totals, checks, ratios or errors")
    for l in (D / name).read_text(errors="replace").splitlines():
        s = strip(l)
        if any(re.search(p, s) for p in pats) and len(s) < 1200: out.append("  " + s)
    out.append("")
print("\n".join(out))
