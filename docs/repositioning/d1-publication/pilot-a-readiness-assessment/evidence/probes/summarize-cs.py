"""One line for each step of the concurrent-save probes (ra-cs.spec.ts), for each build given."""
import json, sys
def short(v): return json.dumps(v, ensure_ascii=False)
for path in sys.argv[1:]:
    rows = [json.loads(l) for l in open(path)]
    print(f"== {rows[0]['build']}  ({len(rows)} rows)")
    for r in sorted(rows, key=lambda r: (r["p"], r["project"])):
        print(f"{r['p']} {r['project']}" + (f" ({r['tabs']} tab{'s' if r['tabs'] > 1 else ''})" if "tabs" in r else ""))
        for st in r.get("steps", []):
            kept = {k: st[k] for k in ("alpha", "beta", "draft", "approved", "names") if k in st}
            said = "; ".join(f"{k}: {short(st[k])}" for k in ("noticeA", "noticeB", "refusalB", "statusB", "shownA", "shownB") if st.get(k))
            print(f"   {st['step']}: stored {short(kept)}" + (f" | {said}" if said else ""))
        rest = {k: v for k, v in r.items() if k not in ("p", "project", "tabs", "steps", "build")}
        if rest: print(f"   then: {short(rest)}")
    print()
