#!/usr/bin/env python3
"""Review: what each step of the `test` job printed, read from a downloaded job log. Usage: ci-totals.py <log>"""
import re, sys
ansi = re.compile(r'\x1b\[[0-9;]*m')
lines = [ansi.sub('', l.rstrip('\n')) for l in open(sys.argv[1], encoding='utf-8', errors='replace')]
strip = lambda l: re.sub(r'^\ufeff?\d{4}-\d\d-\d\dT[\d:.]+Z ', '', l)
unit = 0
for i, l in enumerate(lines):
    s = strip(l)
    if s.startswith('##[group]Run '): print(f'{i+1}: STEP {s[9:][:150]}')
    m = re.search(r'Tests\s+(\d+) passed(?: \| (\d+) skipped)?', s)
    if m: unit += int(m.group(1)); 
    if re.match(r'\s*\d+ (passed|failed|skipped|flaky|did not run|interrupted)', s) or 'Running ' in s and ' tests using ' in s: print(f'{i+1}:    {s.strip()}')
    if '##[error]' in s or re.search(r'ratio|slowdown', s) and re.search(r'\d\.\d{2,}', s): print(f'{i+1}:    {s.strip()[:260]}')
    if re.match(r'\s+\[.*\] › .*', s) and i > 0 and re.match(r'\s*\d+ (failed|flaky)', strip(lines[i-1])): print(f'{i+1}:    {s.strip()[:260]}')
print('unit tests passed, summed over packages:', unit)
