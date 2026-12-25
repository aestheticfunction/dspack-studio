"""summary.py <playwright json>: each test's outcome and the first line of its error; counts"""
import json, re, sys
d = json.load(open(sys.argv[1])); rows = []
def walk(s, name):
    for t in s.get("specs", []):
        for r in t["tests"]:
            errs = [re.sub(r"\x1b\[[0-9;]*m", "", (x.get("error") or {}).get("message", "")).split("\n")[0] for x in r["results"] if x["status"] not in ("passed", "skipped")]
            rows.append((r["status"], t["title"], errs, len(r["results"])))
    for c in s.get("suites", []): walk(c, name)
for s in d["suites"]: walk(s, "")
print(d["stats"]["startTime"], {k: d["stats"][k] for k in ("expected", "unexpected", "flaky", "skipped")}, f'{d["stats"]["duration"]/1000:.0f} s')
quiet = "-q" in sys.argv
for st, t, e, n in rows:
    if quiet and st == "expected": continue
    print({"expected": "passed ", "unexpected": "FAILED ", "flaky": "FLAKY  ", "skipped": "skipped"}[st], t, "| " + e[0] if e else "")
