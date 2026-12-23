#!/usr/bin/env python3
"""Interaction-readiness second corrections review: the mutant runs as one table.
Usage: mutant-summary-r3.py <probes dir> <outputs/controls dir>"""
import pathlib, re, subprocess, sys
probes, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
ansi = re.compile(r"\x1b\[[0-9;]*m")
listing = [l.split("\t") for l in subprocess.run([sys.executable, str(probes / "mutants-r3.py"), "list"], capture_output=True, text=True, check=True).stdout.splitlines()]
def read(f):
    t = ansi.sub("", f.read_text()) if f.is_file() else ""
    tally = "; ".join(m.group(0).strip() for m in re.finditer(r"^\s+\d+ (passed|failed|flaky|skipped|did not run)( \([^)]*\))?", t, re.M))
    failed = sorted({(m.group(2).strip(), "1.0" if "a2ui-1.0" in m.group(1) else "0.9.1") for m in re.finditer(r"^\s+✘.*\[(composer-experimental[^\]]*)\].*› ((?:P|K|A|S|U)\d+[a-z]*(?: touch)?(?: \d+x\d+)?)", t, re.M)})
    why = {}
    for m in re.finditer(r"^\s+Error: (.+)$", t, re.M):
        k = re.sub(r" \(trial \d\)", "", m.group(1).strip())
        why[k] = why.get(k, 0) + 1
    return tally, failed, why
print("Mutants of the head's sticky-clearance.ts, each built and run against the candidate's tests at both A2UI versions")
print("=" * 110); print()
caught = survived = 0
for name, _file, grep, removes, expected in listing:
    tally, failed, why = read(out / f"spec-{name}.txt")
    print(f"{name}\n   {removes}\n   {expected}\n   the head's tests run ({grep.strip()}): {tally or 'NOT RUN'}")
    if failed:
        tests = {}
        for t, v in failed: tests.setdefault(t, []).append(v)
        print("   FAILED: " + "; ".join(f"{t} ({' and '.join(sorted(v))})" for t, v in tests.items()))
        for k, n in sorted(why.items()): print(f"        {n:3} x  {k[:150]}")
    old = out / f"old-p11-{name}.txt"
    if old.is_file():
        t2, f2, _ = read(old)
        print(f"   P11 as first written (the spec at 81f3af7): {t2}" + (f"; FAILED {f2}" if f2 else "; passes"))
    if name.startswith("m0"): print("   => control: " + ("passes, as it must" if not failed else "FAILS: the procedure is wrong"))
    elif failed: caught += 1; print("   => CAUGHT")
    else: survived += 1; print("   => SURVIVES")
    print()
print(f"caught {caught}; survived {survived}; of {caught + survived} (m0 apart)")
