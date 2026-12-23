# The independent review's own Q1 (unedited), at main and at the head: focus stops under the tabs and under the bar, by the
# review's verdicts (w wholly, p partly). q1.py <dir>
import json,sys
from collections import Counter
def k(by):
    c=Counter()
    for v,n in by.items():
        for part in v.split("+"):
            a,_,h=part.partition(":")
            if a in("bar","tabs"): c[a+h[0]]+=n
    return c
for v in("0.9.1","1.0"):
    d={a:{o["size"]:o for o in map(json.loads,open(f"{sys.argv[1]}/q1-{a}-{v}.jsonl")) if o["p"]=="Q1"} for a in("main","head")}
    print(f"A2UI {v}      by Shift+Tab, tabs | by Tab, tabs | under the bar (w,p), main -> head")
    for s in ["320x568","360x800","390x844","768x1024","800x360","844x390","1024x768","1440x900"]:
        f=lambda a,w,x:(lambda c:f"{c[x+'w']},{c[x+'p']}")(sum((k(d[a][s][y]["by"]) for y in w),Counter()))
        print(f"  {s:9}", " | ".join(f"{f('main',w,x)} -> {f('head',w,x)}" for w,x in((["backward"],"tabs"),(["forward"],"tabs"),(["forward","backward"],"bar"))), "| overflow", d["head"][s]["overflow"])
