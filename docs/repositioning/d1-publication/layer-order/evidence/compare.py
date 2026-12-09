import json,sys
d=json.load(open(sys.argv[1]))
def thumbs(sec, b, a):
    for k in b:
        x,y=b[k],a.get(k)
        if not isinstance(x,dict) or 'box' not in x: print(f"  {k}: {x} -> {y}"); continue
        flag = '' if (x['box']==y['box']) else ' BOX CHANGED'
        print(f"  {k:40s} box {x['box']}->{y['box']}{flag} | content h {x['contentHeight']}->{y['contentHeight']} | shown {x['shownFraction']}->{y['shownFraction']} | controls whole {x['controlsWhole']}/{x['controls']}->{y['controlsWhole']}/{y['controls']} | right-overflow {x['overflowsRight']}->{y['overflowsRight']}")
def canv(k,x,y):
    if not isinstance(x,dict) or not isinstance(y,dict): print(f"  {k}: {x} -> {y}"); return
    print(f"  {k:40s} size {x['size']}->{y['size']} | clipped {x['clipped']}->{y['clipped']} | sideways {x['scrollsSideways']}->{y['scrollsSideways']}" + (f" | after-examples {y['examples']}" if y['clipped'] else ''))
for w in (1440,390):
  for build in ('default','exp'):
    b=d[f'before.{build}.{w}']; a=d[f'after.{build}.{w}']
    print(f"\n== {build} {w}px ==")
    for sec in b:
      if sec in ('starters','gallery','projectsShowcase'):
        print(f" [{sec}]")
        if sec=='projectsShowcase': thumbs(sec, {str(i):v for i,v in enumerate(b[sec])}, {str(i):v for i,v in enumerate(a[sec])})
        else: thumbs(sec,b[sec],a[sec])
      elif sec in ('preview','corpus'):
        print(f" [{sec}]")
        for k in b[sec]: canv(k,b[sec][k],a[sec].get(k))
      elif sec in ('buildCanvas','compositionCanvas'):
        print(f" [{sec}]"); canv(sec,b[sec],a[sec])
      else: print(f" [{sec}] {b[sec]} -> {a[sec]}")
