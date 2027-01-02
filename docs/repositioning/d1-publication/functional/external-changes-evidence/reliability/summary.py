import json,sys
from collections import OrderedDict
for name,f in [("This build",sys.argv[1]),("main, ad63f44a",sys.argv[2])]:
    g=OrderedDict()
    for l in open(f):
        r=json.loads(l); g.setdefault((r["mode"],r["v"]),[]).append(r)
    print(f"\n{name}\n{'':12}trials  first tab's saved change replaced  the first tab says so   after ms (median, most)   the second says it replaced it   after ms   nobody says anything")
    for (m,v),rs in sorted(g.items(), key=lambda x:(x[0][0]!="idle",x[0][0]!="busy",x[0][1])):
        lost=[r for r in rs if not r["aStored"]]
        a=[r for r in lost if "not-kept" in r["aSays"] or r["aNotice"]]; b=[r for r in lost if "overwrote" in r.get("bSays",[])]
        ms=lambda k,x: (lambda q: f"{q[len(q)//2]}, {q[-1]}" if q else "-")(sorted(r[k] for r in x if r.get(k) is not None))
        silent=[r for r in lost if r not in a and r not in b]
        false=[r for r in rs if r["aStored"] and ("not-kept" in r["aSays"] or "overwrote" in r.get("bSays",[]))]
        print(f"{m} {v:<7}{len(rs):>6}  {len(lost):>8}{'':27}{len(a):>6}{'':17}{ms('aAfterMs',lost):>12}{'':14}{len(b) if m!='old' else '-':>6}{'':24}{ms('bAfterMs',lost):>10}{'':4}{len(silent):>6}" + (f"   FALSE {len(false)}" if false else ""))
