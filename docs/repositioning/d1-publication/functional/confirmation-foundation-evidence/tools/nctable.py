"""nctable.py: each negative control, what it takes away, how many of the narrowed run's tests failed for it, and which"""
import re, subprocess, sys
sys.path.insert(0, '/tmp/claude-0/s/651311929823/scratchpad/tools')
from controls import C
for n, (d, what, _) in C.items():
    t = open(f'/tmp/claude-0/s/651311929823/scratchpad/nc/{n}.txt').read()
    head = t.splitlines()[0] if t else ''
    p = int((re.search(r'passed (\d+)', head) or [0, 0])[1]); f = int((re.search(r'failed (\d+)', head) or [0, 0])[1])
    qs = sorted({m for m in re.findall(r'› (Q\d)', t)})
    if n == 's7-two-at-once': f_note = 'None of the narrowed run\'s 30. **The spec had a gap; a test was added, and it fails**'; print(f"| {d} | {what} | {f_note} |"); continue
    print(f"| {d} | {what} | {'**'+str(f)+'**' if f else '**0: not caught**'} of {p + f}{': ' + ', '.join(qs) if qs else ''} |")
