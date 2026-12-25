"""Recount, from the raw observations, the figures the assessment states. Usage: python3 -I recount.py <observations-dir>"""
import json, sys, os, collections as C
d = sys.argv[1]
def rd(n): return [json.loads(l) for l in open(os.path.join(d, n + '.jsonl')) if l.strip()]
def short(i): return i.split(' ')[0]
print('# Files'); 
for f in sorted(os.listdir(d)): print(f'{f:12} {sum(1 for l in open(os.path.join(d,f)) if l.strip())} cases')
print('\n# inv, near: the earlier probes re-run, unpinched: did a repeated press act?')
for f in ('inv','near'):
    for o in sorted(rd(f), key=lambda o:(o['id'],o['size'],o['how'])): print(f, o['id'], o['size'], o['how'], 'acted' if o['acted'] else 'did not act', '| places', o['places'], 'with the acting button under part of the control', o['sharing'], '| least apart sideways', o['leastAside'])
print('\n# edge: IS-RL-16 at 320x568, 16 px contact')
for o in rd('edge'):
    out=o['out']; op=[x for x in out if x.get('opened')]
    print(o['route'], 'apart', o['apart']['aside'], '| opened', len(op), '| second tap on the acting button', sum(1 for x in op if x.get('onActing')), '| acted for real, nothing stopped:', any(x.get('acted') for x in o['real']))
print('\n# L: connected dialogs, 390x844')
for o in rd('L'): print(o['case'], '|', o['at100ms'])
print('\n# P: pinched to 2, 12 confirmations x 5 places x 2 sizes')
P=rd('P'); rows=[(o,r) for o in P for r in o['rows']]
print('sequences', len(rows), 'skipped', sum('skip' in r for _,r in rows))
rows=[(o,r) for o,r in rows if 'skip' not in r]
second=C.Counter(); anyc=C.Counter()
for o,r in rows:
    if len(r['clicks'])>1 and r['clicks'][1]=='ACTING': second[(short(o['id']),o['size'])]+=1
    if 'ACTING' in r['clicks'][1:]: anyc[(short(o['id']),o['size'])]+=1
print('second tap on the acting button', sum(second.values()), dict(second)); print('any of five further taps', sum(anyc.values()), dict(anyc))
print('opening moved the view: sideways >1 px in', sum(abs(r['open'][0])>1 for _,r in rows), 'most', max(abs(r['open'][0]) for _,r in rows), '| vertically >1 px in', sum(abs(r['open'][1])>1 for _,r in rows), 'most', max(abs(r['open'][1]) for _,r in rows))
cor=('state-remove','withdraw','restore','pg-withdraw')
cr=[(o,r) for o,r in rows if o['id'] in cor]; print('of the four already corrected: sideways most', max(abs(r['open'][0]) for _,r in cr), 'vertically most', max(abs(r['open'][1]) for _,r in cr))
cl=[r['closing'] for _,r in rows if r.get('closing')]; print('closing measured', len(cl), 'moved vertically', sum(abs(c[1])>1 for c in cl), 'sideways', sum(abs(c[0])>1 for c in cl))
print('stored data changed in', sum(r['stored'] for _,r in rows))
oth=C.Counter()
for o,r in rows:
    for c in r['clicks'][1:]:
        if c!='ACTING' and not c.startswith('('): oth[(short(o['id']),c.split('-')[0] if len(c)>40 else c)]+=1
print('other controls the further taps reached:'); [print('  ',k,n) for k,n in oth.most_common()]
print('\n# R: pinched, two taps for real')
R=rd('R'); by=C.defaultdict(list)
for o in R:
    a=any(x.get('acted') for x in o['res']); by[(short(o['id']),o['size'])].append((o['scale'],a))
print('runs', len(R), 'acted', sum(a for v in by.values() for _,a in v)); [print('  ',k,sorted(v)) for k,v in by.items()]
print('\n# N, N2: pinched first, then the menu, then its item twice')
for f in ('N','N2'):
    t=C.Counter(); a=C.Counter()
    for o in rd(f): t[short(o['id'])]+=o['tried']; a[short(o['id'])]+=o['acting']
    print(f, 'tried', dict(t), sum(t.values()), 'second tap on the acting button', dict(a), sum(a.values()))
print('\n# K: keyboard')
K=rd('K'); print('cases', len(K)*3); 
for o in sorted(K,key=lambda o:(o['id'],o['size'])): print('  ',short(o['id']),o['size'],{k:v for k,v in o['out'].items() if k in('Enter twice','Space twice','Enter held','Escape','Escape: focus after','Enter twice: focus after')})
print('\n# M: motion on'); M=rd('M'); print('cases',len(M),'most the acting button moved',max(o['moved'] or 0 for o in M),'reduced motion',set(o['reduced'] for o in M))
print('\n# A: the acting button pressed again'); A=rd('A'); print('runs',len(A),'acted once or more',sum(o['acted'] for o in A))
c=C.defaultdict(list)
for o in A: c[short(o['id'])].append((o['size'],o['at'],o['storedAfterFirstChanged'],o['clicks'][1:]))
for k,v in c.items():
    ch=[x for x in v if x[2]]; 
    if ch or any(not y.startswith('(') for x in v for y in x[3]): print('  ',k,'stored data changed by a further press in',len(ch),'of',len(v)); [print('      ',x) for x in v if x[2] or any(not y.startswith('(') for y in x[3])]
print('\n# W: what the second press on "Remove step" changed')
for o in rd('W'):
    print('  ',o['size'],o['clicks'][1:]); print('      before',json.dumps(o['one'])); print('      after ',json.dumps(o['two']))
print('\n# S: the safe button pressed again'); S=rd('S'); print('runs',len(S),'reached the acting button',sum('ACTING' in o['clicks'] for o in S),'stored data changed',sum(o['stored'] for o in S)); print('  others reached:',dict(C.Counter(x for o in S for x in set(o['clicks'][1:]) if not x.startswith('('))))
print('\n# X, U: removals that never ask'); 
for o in rd('X'): print('  ',o['id'],o['size'],o['how'],o['before'],'->',o['after'])
print('  ',rd('U'))
print('\n# D: default build, a journey\'s delete'); 
for o in rd('D'): print('  ',o['size'],'after each tap',o['after'],'| gap from edit',round(o['del']['l']-o['edit']['r'],1),'| dialogs',o['dialogs'])
print('\n# B: an editor open; two questions open')
for o in rd('B'): print('  ',json.dumps(o)[:420])
