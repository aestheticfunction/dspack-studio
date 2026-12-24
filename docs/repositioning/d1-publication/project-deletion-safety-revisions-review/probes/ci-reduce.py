#!/usr/bin/env python3
"""Review: the run and job records of both attempts, reduced to what the review reads. People's and runners' details are left out.
Usage: ci-reduce.py <dir with run-attempt-N.json and jobs-attempt-N.json> > ci-records.json"""
import json, sys
d = sys.argv[1]; out = {}
for n in (1, 2):
    r = json.load(open(f"{d}/run-attempt-{n}.json")); j = json.load(open(f"{d}/jobs-attempt-{n}.json"))
    out[f"attempt {n}"] = {
        "run": {k: r[k] for k in ("id", "name", "event", "head_branch", "head_sha", "run_number", "run_attempt", "status", "conclusion", "created_at", "run_started_at", "updated_at", "html_url")},
        "pull_requests": [{"number": p["number"], "head_sha": p["head"]["sha"], "base_ref": p["base"]["ref"], "base_sha": p["base"]["sha"]} for p in r.get("pull_requests", [])],
        "jobs": [{**{k: x[k] for k in ("id", "name", "run_attempt", "status", "conclusion", "started_at", "completed_at", "head_sha")},
                  "steps": [{k: s[k] for k in ("number", "name", "status", "conclusion", "started_at", "completed_at")} for s in x.get("steps", [])]} for x in j["jobs"]],
    }
json.dump(out, sys.stdout, indent=1)
