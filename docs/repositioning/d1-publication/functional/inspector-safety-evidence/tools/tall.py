import json,sys,collections
for f in sys.argv[1:]:
    c=collections.Counter(); n=collections.Counter()
    for l in open(f):
        o=json.loads(l); k=(o['artifact'],o['s'],o['h'],o['room'],o['key'],f"{o['line']+1}/{o['of']}"); n[k]+=1
        if o['fault']: c[k+(o['fault'],)]+=1
    for k in sorted(c): print(*k, f"{c[k]} of {n[k[:6]]}")
    print(f, 'cases', sum(n.values()), 'faults', sum(c.values()))
