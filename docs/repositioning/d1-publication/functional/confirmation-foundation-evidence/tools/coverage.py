"""coverage.py <project>: every test of the experimental suite but the shared spec, and where it passed: at the last application commit, or only at the one before"""
import re, subprocess, sys, glob, os
S = '/tmp/claude-0/s/651311929823/scratchpad'
proj, runs = sys.argv[1], sys.argv[2:]
norm = lambda s: re.sub(r'\s+\([\d.]+(?:ms|s|m)\)\s*$', '', s).strip()
lst = f'{S}/list-{proj}.txt'  # through a file: a pipe loses the end of a long list
subprocess.run(f'npx playwright test -c playwright.composer-experimental.config.ts --project {proj} --list > {lst} 2>/dev/null', shell=True, cwd='/home/user/dspack-studio')
out = open(lst).read()
want = {re.sub(r'^\[[^\]]+\] › (e2e/)?', '', l.strip()) for l in out.splitlines() if l.strip().startswith('[')}
want = {w for w in want if not w.startswith('composer-confirmations')}
got = {}
for r in runs:
    ok, bad = set(), set()
    for f in glob.glob(f'{S}/logs/{r}-?.txt'):
        for l in open(f):
            m = re.match(r'\s+([✓✘-])\s+\d+ \[[^\]]+\] › (?:e2e/)?(.*)', l)
            if m: (ok if m[1] == '✓' else bad).add(norm(m[2]))
    got[r] = (ok, bad)
print('listed', len(want))
left = set(want)
for r in reversed(runs):
    ok, bad = got[r]; print(f'{r}: passed {len(ok & want)}, not passed {len(bad)}; of those not counted yet {len(ok & left)}'); left -= ok
print('passed nowhere:', len(left)); [print('  ', x) for x in sorted(left)]
