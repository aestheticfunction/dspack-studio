"""Read one CI test-job log: Composer unit count, each Playwright step's summary, the V5 budget ratio, check-default-artifact.
Usage: python3 -I ci_row.py <log>"""
import re, sys
t = open(sys.argv[1], encoding='utf-8', errors='replace').read()
t = re.sub(r'\x1b\[[0-9;]*m', '', t)
lines = [re.sub(r'^\S+Z ', '', l) for l in t.splitlines()]
out = []
for l in lines:
    m = re.search(r'apps/composer test:\s+Tests\s+(.*)', l)
    if m: out.append('Composer units: ' + m.group(1).strip())
step = None; summ = {}
for l in lines:
    m = re.match(r'##\[group\]Run (.*)', l)
    if m: step = m.group(1)[:110]; continue
    m = re.match(r'\s+(\d+) (passed|skipped|failed|flaky|did not run)\b', l)
    if m and step and 'playwright test' in step: summ.setdefault(step, []).append(f'{m.group(1)} {m.group(2)}')
for s, v in summ.items(): out.append(f'{s}: {", ".join(v)}')
for l in lines:
    m = re.search(r'"ratio":\{"strip":([\d.]+),"overview":([\d.]+)\}', l)
    if m: out.append(f'V5 budget ratio: strip {float(m.group(1)):.4f}, overview {float(m.group(2)):.4f}')
    if 'check-default-artifact:' in l or 'check-experimental-deploy:' in l: out.append(l.strip())
for l in lines:
    if re.search(r'##\[error\]', l): out.append('ERROR: ' + l.strip()[:200])
print('\n'.join(out))
