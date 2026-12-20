#!/usr/bin/env python3
"""Recovery UX review: one Playwright JSON report in a few lines. Usage: pw-summary.py <label>=<report.json> ...
For each report: tests run, passed, failed, flaky, skipped; then every failed test by its short name
(the title up to its colon), the A2UI project, and the first line of its first error with the line of the spec."""
import collections, json, re, sys
ansi = re.compile(r"\x1b\[[0-9;]*m")
def walk(suite, out):
    for s in suite.get("specs", []):
        for t in s.get("tests", []): out.append((s["title"], t, s.get("line")))
    for c in suite.get("suites", []): walk(c, out)
for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    try: rep = json.load(open(path, encoding="utf-8"))
    except Exception as e: print(f"{label}: no report ({e})"); continue
    tests = []
    for s in rep.get("suites", []): walk(s, tests)
    by = collections.Counter(t["status"] for _, t, _ in tests)
    st = rep.get("stats", {})
    print(f"{label}: {len(tests)} tests; expected {by['expected']}, unexpected {by['unexpected']}, flaky {by['flaky']}, skipped {by['skipped']}; stats {st.get('expected')}/{st.get('unexpected')}/{st.get('flaky')}/{st.get('skipped')} in {st.get('duration', 0) / 1000:.0f}s")
    failed = collections.defaultdict(list)
    for title, t, _ in tests:
        if t["status"] not in ("unexpected", "flaky"): continue
        r = next((r for r in t["results"] if r.get("status") != "passed"), t["results"][0])
        err = (r.get("errors") or [{}])[0]
        msg = ansi.sub("", err.get("message", "")).strip().split("\n")
        first = msg[0][:150]
        exp = next((l.strip()[:140] for l in msg if l.strip().startswith(("Expected", "Locator:"))), "")
        exp = re.sub(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", "<id>", exp)
        loc = err.get("location") or {}
        short = re.split(r":", title, maxsplit=1)[0]
        failed[(short, f"line {loc.get('line')}", first, exp, t["status"])].append(t["projectName"].replace("composer-experimental", "0.9.1").replace("0.9.1-a2ui-1.0", "1.0"))
    for (short, line, first, exp, status), projs in sorted(failed.items()):
        print(f"   {status:10} {short:14} [{', '.join(sorted(projs))}] at spec {line}: {first} {('| ' + exp) if exp else ''}")
