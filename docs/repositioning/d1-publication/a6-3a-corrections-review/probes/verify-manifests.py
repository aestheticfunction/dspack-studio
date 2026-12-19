import hashlib, os, sys
root = sys.argv[1]
tot_ok = tot = 0; rows = []
for d, _, fs in os.walk(root):
    if 'SHA256SUMS' in fs:
        ok = bad = miss = 0; missing = []
        for line in open(os.path.join(d, 'SHA256SUMS'), encoding='utf-8'):
            line = line.rstrip('\n')
            if not line.strip(): continue
            h, name = line.split(None, 1); name = name.lstrip('*').strip()
            p = os.path.join(d, name)
            if not os.path.isfile(p): p = os.path.join(os.path.dirname(d), name)  # some older manifests are written from the parent directory
            if not os.path.isfile(p): miss += 1; missing.append(name); continue
            if hashlib.sha256(open(p, 'rb').read()).hexdigest() == h: ok += 1
            else: bad += 1; missing.append('MISMATCH ' + name)
        rows.append((os.path.relpath(d, root), ok, ok + bad + miss, missing))
        tot_ok += ok; tot += ok + bad + miss
for r in sorted(rows):
    print(f"{'OK  ' if r[1]==r[2] else 'FAIL'} {r[1]}/{r[2]} {r[0]}" + (f"  <- {r[3]}" if r[3] else ''))
print(f"manifests: {len(rows)}; full: {sum(1 for r in rows if r[1]==r[2])}; entries: {tot_ok}/{tot}")
