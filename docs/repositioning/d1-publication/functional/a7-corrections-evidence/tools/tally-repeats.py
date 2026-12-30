"""Counts the repeated runs of the unchanged test from Playwright's own JSON reports. usage: python3 -I tally-repeats.py FOLDER  (FOLDER/<idle|busy4>/<after|before>.json)

"after" is the corrected build, "before" the one without the correction. Nothing is read from the exit codes in the log:
in the first set's (outputs/repeats.txt, made by repeat.sh) they are those of `date`. The script of the second set
(outputs/repeats-final.txt) differs from repeat.sh in its folder and in that, so its codes are Playwright's own."""
import json, os, statistics, sys

for half in ("idle", "busy4"):
    for build in ("after", "before"):
        report = json.load(open(os.path.join(sys.argv[1], half, build + ".json")))
        results = []
        def walk(suite):
            for spec in suite.get("specs", []):
                for test in spec["tests"]:
                    assert len(test["results"]) == 1, "a retry"
                    results.append(test["results"][0])
            for inner in suite.get("suites", []):
                walk(inner)
        for suite in report["suites"]:
            walk(suite)
        failed = [r for r in results if r["status"] != "passed"]
        where = [f"{r['errorLocation']['line']}:{r['errorLocation']['column']}" if r.get("errorLocation") else r["status"] for r in failed]
        print(f"{half:6} {build:7} runs {len(results)}  passed {len(results) - len(failed)}  failed {len(failed)}  median {statistics.median(r['duration'] for r in results) / 1000:.1f} s  {where or ''}")
        print(f"       {'':7} Playwright's own count: {report['stats']}  errors: {len(report.get('errors', []))}")
