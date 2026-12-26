import json,sys,collections
for f in sys.argv[1:]:
    print('==',f.split('/')[-1]); g=collections.OrderedDict()
    for l in open(f):
        r=json.loads(l); k=(r['size'],r['how']); v=g.setdefault(k,dict(n=0,p=0,side=[],down=[],w=[],bad=0,acted=[],met=collections.Counter()))
        s=r['rest']; v['n']+=1; v['p']+=r['presses']; v['side'].append(s['side']); v['down'].append(max(s['down'],s['side'])); v['w'].append(s['w']); v['bad']+=s['clip'] or s['over']
        for m,c in r['met'].items():
            v['met'][m]+=c
            if 'restore-confirm-button' in m.split('(')[0]: v['acted'].append((r['at'],r['where']))
    for k,v in g.items():
        print(' ',*k,f"opened {v['n']}, second presses {v['p']}; to the side {min(v['side']):.1f}..{max(v['side']):.1f}; clear at least {min(v['down']):.1f}; acting width {min(v['w']):.0f}..{max(v['w']):.0f}; clipped/overflow {v['bad']}; ACTED {len(v['acted'])} {sorted(set(w for _,w in v['acted']))}")
        if '-v' in sys.argv: print('     ',dict(v['met']))
