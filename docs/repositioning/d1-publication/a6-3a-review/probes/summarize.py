#!/usr/bin/env python3
"""A6.3a independent review: one line per test from a vitest or Playwright JSON report (status, title, first line of
the failure), with the totals. Usage: summarize.py <report.json> [label]"""
import json, re, sys
d = json.load(open(sys.argv[1]))
label = sys.argv[2] if len(sys.argv) > 2 else sys.argv[1].split("/")[-1]
ansi = re.compile(r"\x1b\[[0-9;]*m")
rows = []
if "testResults" in d:  # vitest
    for f in d["testResults"]:
        for t in f["assertionResults"]:
            m = ansi.sub("", (t["failureMessages"][0] if t.get("failureMessages") else "")).split("\n")[0]
            rows.append((t["status"], t["fullName"], m))
    print(f"# {label}: vitest; {d['numTotalTests']} tests, {d['numPassedTests']} passed, {d['numFailedTests']} failed")
else:  # playwright
    def walk(s, path):
        for spec in s.get("specs", []):
            for t in spec.get("tests", []):
                res = t["results"][-1] if t.get("results") else {}
                err = ansi.sub("", ((res.get("errors") or [{}])[0].get("message") or "")).split("\n")
                first = next((x.strip() for x in err if x.strip()), "")
                rows.append((res.get("status", "?"), f"[{t.get('projectName')}] " + " › ".join(path + [spec["title"]]), first))
        for c in s.get("suites", []):
            walk(c, path + ([c["title"]] if c.get("title") and not c["title"].endswith(".ts") else []))
    for s in d["suites"]:
        walk(s, [])
    st = d.get("stats", {})
    print(f"# {label}: playwright; expected {st.get('expected')}, unexpected {st.get('unexpected')}, flaky {st.get('flaky')}, skipped {st.get('skipped')}")
kinds = {}
for st, name, m in rows:
    kinds[st] = kinds.get(st, 0) + 1
print(f"# by status: {kinds}")
fail = [r for r in rows if r[0] not in ("passed", "skipped")]
print(f"# failures whose first line is an assertion (AssertionError / Error: expect / a named expectation): {sum(1 for r in fail if re.match(r'(AssertionError|Error: )', r[2]))} of {len(fail)}")
for st, name, m in rows:
    print(f"{st.upper():8} {name}" + (f"\n         {m[:300]}" if m else ""))
