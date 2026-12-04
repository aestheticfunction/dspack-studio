"""The S3 validators' results, summarized: which transcripts were checked (each file's sha256), each check's controls
and counts, and every result that did not pass. Exits 1 if any check is not trustworthy (a control did not behave as
expected) or any result failed. With a path, records the summary there (validation.json).

    python3 -I summarize.py WORK TRANSCRIPTS [OUT]
"""
import hashlib, json, os, sys

work, transcripts = sys.argv[1], sys.argv[2]
files = sorted(f for f in os.listdir(transcripts) if f.endswith(".json"))
summary = {
    "transcripts": {f: hashlib.sha256(open(os.path.join(transcripts, f), "rb").read()).hexdigest() for f in files},
    "checks": [],
}
bad = False
for name in ("s3-mcp", "s3-a2ui", "s3-agui"):
    d = json.load(open(os.path.join(work, f"result-{name}.json")))
    counts = {}
    for r in d["results"]:
        counts[r["outcome"]] = counts.get(r["outcome"], 0) + 1
    entry = {
        "check": name,
        **({"versions": d["versions"]} if "versions" in d else {}),
        "trustworthy": d["trustworthy"],
        "controls": [{"name": c["name"], "expected": c["expected"], "trustworthy": c["trustworthy"]} for c in d["controls"]],
        "counts": dict(sorted(counts.items())),
        "notPassed": [r for r in d["results"] if r["outcome"] != "pass"],
    }
    summary["checks"].append(entry)
    bad = bad or not d["trustworthy"] or counts.get("fail", 0) > 0 or counts.get("error", 0) > 0
    print(f"{name}: controls {'ok' if d['trustworthy'] else 'NOT TRUSTWORTHY'} ({len(d['controls'])}); " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())))
if len(sys.argv) > 3:
    with open(sys.argv[3], "w") as f:
        json.dump(summary, f, indent=1)
        f.write("\n")
sys.exit(1 if bad else 0)
