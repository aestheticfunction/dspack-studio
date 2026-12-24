#!/usr/bin/env python3
"""Review: the candidate's 22 control runs read again from their raw output and compared with its summary and with the
record's table, read-only. Usage: candidate-controls-check.py <evidence dir> <record .md>"""
import re, sys, os, glob, collections
E, REC = sys.argv[1], open(sys.argv[2]).read()
summ = dict(re.findall(r"^(c\d\d[\w-]*): (\d+) failed, \d+ passed", open(f"{E}/controls/summary.txt").read(), re.M))
table = {}
for m in re.finditer(r"^\| (c\d\d(?:, c\d\d)?) \| [^|]+ \| (\d+)", REC, re.M):
    for c in m.group(1).split(", "): table[c] = int(m.group(2))
bad = 0
for f in sorted(glob.glob(f"{E}/controls/c??-*.txt")):
    n = os.path.basename(f)[:-4]; t = open(f).read()
    failed = int((re.search(r"^\s+(\d+) failed", t, re.M) or [0, 0])[1]); passed = int((re.search(r"^\s+(\d+) passed", t, re.M) or [0, 0])[1])
    ds = collections.Counter(re.findall(r"^\s+\d+\) \[composer-product\] .*? (D\d+) ", t, re.M))
    diff = open(f"{E}/controls/{n}.diff").read(); files = set(re.findall(r"^\+\+\+ b/(.*)$", diff, re.M))
    ok = failed == int(summ.get(n, -1)) == table.get(n[:3], -2) and failed + passed == 59 and files == {"apps/composer/app/views/projects-view.tsx"}
    bad += not ok
    print(f"{'agrees ' if ok else 'DIFFERS'} {n:38} raw: {failed:2} failed, {passed:2} passed; summary {summ.get(n)}; record {table.get(n[:3])}; changes {', '.join(sorted(files))} by {len(re.findall(r'^[-+][^-+]', diff, re.M))} lines; failing: {', '.join(f'{k} x{v}' for k, v in sorted(ds.items(), key=lambda kv: int(kv[0][1:])))}")
print(f"{len(summ)} controls in the summary, {len(table)} in the record's table; {bad} disagree")
