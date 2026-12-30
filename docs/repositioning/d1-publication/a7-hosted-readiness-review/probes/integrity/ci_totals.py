#!/usr/bin/env python3
"""Per-step totals of a GitHub Actions job log (ci.yml's `test` job): each `Run` step, Playwright's closing counts,
vitest's `Tests`/`Test Files` lines summed, errors, and any sign of a retry. Usage: python3 -I ci_totals.py <log>..."""
import re, sys
ts = re.compile(r'^\S+Z ')
ansi = re.compile(r'\x1b\[[0-9;]*m')
for path in sys.argv[1:]:
    print(f"=== {path.split('/')[-1]}")
    step = None; steps = []
    vt = {'tests_passed':0,'tests_failed':0,'tests_skipped':0,'files_passed':0,'files_failed':0,'tests_todo':0}
    retry_hits = []
    for n, raw in enumerate(open(path, encoding='utf-8', errors='replace'), 1):
        line = ansi.sub('', ts.sub('', raw.rstrip('\n').lstrip('\ufeff')))
        m = re.match(r'##\[group\]Run (.*)', line)
        if m:
            step = {'cmd': m.group(1), 'line': n, 'pw': [], 'err': []}; steps.append(step); continue
        if step is None: continue
        m = re.match(r'\s+(\d+) (passed|failed|skipped|flaky|did not run|interrupted)\b', line)
        if m: step['pw'].append(f"{m.group(1)} {m.group(2)}")
        m = re.search(r'\bTests\s+(.*)', line)
        if m and re.search(r'\d+ (passed|failed|skipped|todo)', m.group(1)):
            for c, k in re.findall(r'(\d+) (passed|failed|skipped|todo)', m.group(1)): vt['tests_'+k] += int(c)
        m = re.search(r'\bTest Files\s+(.*)', line)
        if m:
            for c, k in re.findall(r'(\d+) (passed|failed)', m.group(1)): vt['files_'+k] += int(c)
        if line.startswith('##[error]'): step['err'].append(line[:200])
        if re.search(r'\bretry #\d|\bflaky\b|Retry #\d|--retries', line): retry_hits.append((n, line[:160]))
        m = re.match(r'\s+\d+\) \[.*', line)
        if m: step['err'].append(line.strip()[:260])
    for s in steps:
        extra = ('  | ' + ', '.join(s['pw'])) if s['pw'] else ''
        print(f"  L{s['line']:>5} {s['cmd'][:110]}{extra}")
        for e in dict.fromkeys(s['err']): print(f"           ! {e}")
    print(f"  unit tests (all vitest summaries in `pnpm test` and S3 summed): {vt}")
    print(f"  retry/flaky mentions: {len(retry_hits)} {retry_hits[:5]}")
