#!/usr/bin/env python3
"""Inspector Safety acceptance review: one run of the candidate's spec, from Playwright's JSON report.

For each A2UI version: totals; then for each test family (S1, S2, ... C1) how many passed and failed, and for the
failures the first line of each distinct error with the spec line it was raised at, so that "failed on the assertion it
was written for" can be read against the spec and not taken from a count.

Usage: summarise-candidate.py <report.json> [--list]      (--list also names every failed test)
"""
import json, sys, re, collections

def walk(suite, out):
    for s in suite.get("suites", []): walk(s, out)
    for spec in suite.get("specs", []):
        for t in spec.get("tests", []):
            res = t.get("results", [])
            last = res[-1] if res else {}
            err = ""
            where = ""
            if last.get("status") not in ("passed", "skipped"):
                e = (last.get("errors") or [{}])[0]
                msg = re.sub(r"\x1b\[[0-9;]*m", "", e.get("message", ""))
                lines = [l.strip() for l in msg.splitlines() if l.strip()]
                err = lines[0][:150] if lines else ""
                loc = e.get("location") or {}
                where = f"line {loc.get('line')}" if loc else ""
                exp = next((l for l in lines if l.startswith("Expected")), ""); rec = next((l for l in lines if l.startswith("Received")), "")
                err = f"{err} | {exp[:70]} | {rec[:70]}"
            out.append({"project": t.get("projectName"), "title": spec["title"], "status": last.get("status", "none"), "expected": t.get("status"), "err": err, "where": where, "retries": len(res)})

def main():
    rep = json.load(open(sys.argv[1])); listing = "--list" in sys.argv
    tests = []
    for s in rep.get("suites", []): walk(s, tests)
    for project in sorted(set(t["project"] for t in tests)):
        ts = [t for t in tests if t["project"] == project]
        c = collections.Counter(t["status"] for t in ts)
        print(f"== {project}: {len(ts)} tests: {dict(c)}")
        fam = collections.defaultdict(list)
        for t in ts: fam[t["title"].split(" ")[0]].append(t)
        for f in sorted(fam, key=lambda x: (x[0], int(re.sub(r"\D", "", x) or 0))):
            fs = fam[f]; p = sum(1 for t in fs if t["status"] == "passed"); x = [t for t in fs if t["status"] not in ("passed", "skipped")]
            print(f"  {f:3} {len(fs):3} tests: {p:3} passed, {len(x):3} failed" + (f", {sum(1 for t in fs if t['status']=='skipped')} skipped" if any(t['status']=='skipped' for t in fs) else ""))
            errs = collections.Counter((t["where"], re.sub(r"\d+(\.\d+)?", "N", t["err"])) for t in x)
            for (where, e), n in errs.most_common(6): print(f"        {n:3} x {where}: {e[:230]}")
            if listing:
                for t in x: print(f"        failed: {t['title'][:120]}")
    print()

main()
