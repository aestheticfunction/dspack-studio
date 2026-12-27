"""summary.py <file.jsonl>...: what the shared dialog spec's cases measured: for each kind of test, cases, sequences of presses, the least clearance, and what was wrong"""
import collections, json, os, sys
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f)]
    print(f"{os.path.basename(f)}: {len(rows)} cases")
    by = collections.defaultdict(list)
    for r in rows: by[r["p"]].append(r)
    for p, rs in sorted(by.items()):
        near = [r["nearest"] for r in rs if r.get("nearest") is not None]
        out = [f"  {p}: {len(rs)} cases"]
        if any("tried" in r for r in rs): out.append(f"{sum(r.get('tried') or 0 for r in rs)} sequences of presses")
        if near: out.append(f"the acting button {min(near)} px away at the nearest")
        if any("outside" in r for r in rs): out.append(f"{sum(r.get('outside') or 0 for r in rs)} openings with it outside what is seen, and said so")
        bad = [r for r in rs if r.get("wrong")]
        out.append(f"{len(bad)} cases wrong" if any("wrong" in r for r in rs) else f"{sum(1 for r in rs if r.get('reached') and r.get('how') != 'Enter held')} cases where a press that went on reached a control")
        print("; ".join(out))
        for r in bad: print("     ", r["name"], r.get("size", ""), r.get("pinch", ""), json.dumps(r["wrong"][0])[:260])
