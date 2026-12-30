"""Unit-test counts read from raw CI job logs: each vitest summary ("Tests  N passed | M skipped") with the package or step it belongs to.
Usage: python3 -I units.py <log>..."""
import re, sys
for path in sys.argv[1:]:
    step, rows = None, []
    for line in open(path, encoding="utf-8", errors="replace"):
        line = re.sub(r"\x1b\[[0-9;]*m", "", re.sub(r"^\S+Z ", "", line.lstrip("\ufeff"))).rstrip()
        m = re.match(r"##\[group\]Run (.*)", line)
        if m: step = m.group(1)[:90]
        m = re.search(r"^(?:(\S+) test(?::\S+)?:)?\s*Tests\s+(.*?)\s*\((\d+)\)\s*$", line)
        if m: rows.append((step, m.group(1) or "-", m.group(2), int(m.group(3)))) 
    print("==", path.split("/scratchpad/")[-1]); by = {}
    for s, p, words, n in rows:
        ok = int((re.search(r"(\d+) passed", words) or [0, 0])[1]); sk = int((re.search(r"(\d+) skipped", words) or [0, 0])[1]); bad = int((re.search(r"(\d+) failed", words) or [0, 0])[1])
        by.setdefault(s, []).append((p, ok, sk, bad))
    for s, r in by.items():
        print(f"  step `{s}`: {len(r)} summaries; {sum(x[1] for x in r)} passed, {sum(x[2] for x in r)} skipped, {sum(x[3] for x in r)} failed")
        for p, ok, sk, bad in sorted(r): print(f"      {p}: {ok}" + (f", {sk} skipped" if sk else "") + (f", {bad} FAILED" if bad else ""))
    print("  all together:", sum(x[1] for r in by.values() for x in r))
