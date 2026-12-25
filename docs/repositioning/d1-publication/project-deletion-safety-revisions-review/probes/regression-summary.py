#!/usr/bin/env python3
"""Review: a Playwright list report counted per spec file. Usage: regression-summary.py <report.txt>"""
import re, sys, collections
ok = collections.Counter(); bad = collections.Counter(); msgs = collections.Counter()
for l in open(sys.argv[1], encoding='utf-8', errors='replace'):
    m = re.match(r'^\s+(✓|✘|-)\s+\d+\s.*?› e2e/([\w.-]+\.spec\.ts)', l)
    if m: (ok if m.group(1) == '✓' else bad)[m.group(2)] += 1
    m = re.match(r'^\s+Error: (.*)', l)
    if m: msgs[re.sub(r'\s+', ' ', m.group(1))[:110]] += 1
for f in sorted(set(ok) | set(bad)): print(f"{f:44} passed {ok[f]:3}   failed or skipped {bad[f]:3}")
mine = [f for f in set(ok) | set(bad) if f.startswith('zz-')]
print(f"the repository's own specs: {sum(v for f, v in ok.items() if f not in mine)} passed, {sum(v for f, v in bad.items() if f not in mine)} failed")
for f in mine: print(f"{f} (placed there by the review: the spec as first committed, against the head's artifact): {ok[f]} passed, {bad[f]} failed")
for k, v in msgs.most_common(): print(f"   x{v}: {k}")
