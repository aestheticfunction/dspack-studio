"""Collect the six checks' results (five A2UI, one transport) into one baseline, and compare a run with the committed baseline.

    python3 summarize.py WORK baseline.p1b.json                               # summary; changes against the baseline
    python3 summarize.py WORK baseline.p1b.json --history baseline.json --history baseline.p1a.json   # rows changed since each
    python3 summarize.py WORK baseline.p1b.json --write                                              # record the current baseline

Non-blocking by design: it exits 0 whatever the results are, and 1 only when a check could not run or its controls
show it cannot be trusted (then nothing it says counts). A change from the baseline is printed, not failed.
"""
import json, os, sys

work, baseline_path = sys.argv[1], sys.argv[2]
write = "--write" in sys.argv
history_paths = [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--history" and i + 1 < len(sys.argv)]
CHECKS = ["catalog-schema", "spec-runner", "python-a2ui-core", "web-core", "dart-a2ui-lint", "mcp-transport"]


def clean(s):
    return s.replace(work.rstrip("/") + "/", "")


run = {}
broken = []
for c in CHECKS:
    p = os.path.join(work, f"result-{c}.json")
    if not os.path.exists(p):
        broken.append(f"{c}: no result (the check did not run)")
        continue
    d = json.load(open(p))
    if not d["trustworthy"]:
        broken.append(f"{c}: controls failed, so its results do not count")
    run[c] = {
        "trustworthy": d["trustworthy"],
        "controls": [{"name": x["name"], "trustworthy": x["trustworthy"]} for x in d["controls"]],
        "results": [{"subject": x["subject"], "expected": x["expected"], "outcome": x["outcome"], "detail": clean(x["detail"])} for x in d["results"]],
    }

pin = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pin.json")))
doc = {"schema": "composer.protocol-p0-baseline/1", "upstreamCommit": pin["upstream"]["commit"], "checks": run}

# Summary: conformance rows (what Composer emits now) apart from diagnostic rows (what P1 would face).
print(f"A2UI P0 conformance at upstream {pin['upstream']['commit'][:12]}")
for c, d in run.items():
    conf = [x for x in d["results"] if not x["subject"].startswith("diagnostic")]
    diag = [x for x in d["results"] if x["subject"].startswith("diagnostic")]
    counts = lambda rows: ", ".join(f"{k} {sum(1 for x in rows if x['outcome'] == k)}" for k in ("pass", "fail", "error", "n/a") if any(x["outcome"] == k for x in rows))
    print(f"  {c}: controls {'ok' if d['trustworthy'] else 'NOT TRUSTWORTHY'}; conformance: {counts(conf) or 'none'}" + (f"; diagnostic: {counts(diag)}" if diag else ""))

def changed_rows(base):
    rows = []
    for c in CHECKS:
        before = {x["subject"]: x["outcome"] for x in base.get("checks", {}).get(c, {}).get("results", [])}
        now = {x["subject"]: x["outcome"] for x in run.get(c, {}).get("results", [])}
        rows += [f"{c}: {s}: {before.get(s, 'absent')} -> {now.get(s, 'absent')}" for s in sorted(set(before) | set(now)) if before.get(s) != now.get(s)]
    return rows


for history_path in history_paths:
    if os.path.exists(history_path):
        print(f"since the historical baseline {os.path.basename(history_path)}: {len(changed_rows(json.load(open(history_path))))} rows changed")

if write:
    with open(baseline_path, "w") as f:
        json.dump(doc, f, indent=1)
        f.write("\n")
    print(f"baseline written: {baseline_path}")
elif os.path.exists(baseline_path):
    base = json.load(open(baseline_path))
    changes = []
    if base.get("upstreamCommit") != doc["upstreamCommit"]:
        changes.append(f"upstream commit {base.get('upstreamCommit', '')[:12]} -> {doc['upstreamCommit'][:12]}")
    changes += changed_rows(base)
    print("baseline unchanged" if not changes else "BASELINE CHANGED:\n  " + "\n  ".join(changes[:60]))

for b in broken:
    print("CANNOT COUNT:", b)
sys.exit(1 if broken else 0)
