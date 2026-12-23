# routes-sum.py <dir>: the least distance of the acting button from the pressed box, on either axis, for each route over the 13 sizes.
import json,sys,collections
for v in ('0.9.1','1.0'):
    g=collections.defaultdict(list)
    for l in open(f'{sys.argv[1]}/routes-{v}.jsonl'):
        x=json.loads(l)
        if not x.get('closest'): print('no closest',x); continue
        g[(x['route'],x['what'])].append((max(x['closest']['dx'],x['closest']['dy']),x['size'],x['share'],x['places']))
    print(f'A2UI {v}')
    for k,r in sorted(g.items()):
        m=min(r); print(f"  {k[0]:20} {k[1]:9} {len(r):2} sizes, {sum(q[3] for q in r):4} places; places shared: {sum(q[2] for q in r)}; least distance {m[0]:7.2f} px at {m[1]}")
