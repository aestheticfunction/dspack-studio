# q2.py <label=file.jsonl>...: the review's Q2, one line a case: stops walked and those not clear, by Tab, Shift+Tab and from wheel positions.
import json,sys
for a in sys.argv[1:]:
    l,f=a.split("=")
    for x in sorted((x for x in map(json.loads,open(f)) if x.get("p")=="Q2"),key=lambda x:(x["which"],x["size"])):
        print(f"{l:8} {x['v']:6}{x['which']:9}{x['size']:10} height {x['where']['height']:7.1f}  Tab {x['forward']['stops']:3} not clear {len(x['forward']['not'])}  Shift+Tab {x['backward']['stops']:3} not clear {len(x['backward']['not'])}  wheel stops {x['wheel']['stops']:3} not clear {len(x['wheel']['notClear'])}", [(n['id'],n['verdict'],n['at']) for n in x['wheel']['notClear']][:4] or "", x['forward']['not'][:2] or "", x['backward']['not'][:2] or "")
