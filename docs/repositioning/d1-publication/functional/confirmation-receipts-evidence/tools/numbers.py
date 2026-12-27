#!/usr/bin/env python3
"""numbers.py <observations.jsonl>...: the totals the record quotes, over every file given."""
import json, sys, collections
rows = [json.loads(l) for p in sys.argv[1:] for l in open(p) if l.strip()]
R1 = [r for r in rows if r["p"] in ("R1", "R1 wider", "R1 pinched", "R1 slower")]
R2 = [r for r in rows if r["p"] == "R2"]
late = [r for r in rows if r["p"] == "R1 late"]
seq = lambda rs: sum(len(r.get("tried", [])) for r in rs)
presses = lambda rs: sum(t[0] for r in rs for t in r.get("tried", []))
print(f"files {len(sys.argv) - 1}; records {len(rows)}; kinds {dict(collections.Counter(r['p'] for r in rows))}")
print(f"Remove: {seq(R1)} sequences, {presses(R1)} presses; wrong {sum(len(r.get('wrong', [])) for r in R1)}; reached nothing {sum(r.get('missed', 0) for r in R1)}")
print(f"Put back: {seq(R2)} sequences, {presses(R2)} presses; wrong {sum(len(r.get('wrong', [])) for r in R2)}; reached nothing {sum(r.get('missed', 0) for r in R2)}")
print(f"late presses: {len(late)} records; {json.dumps(late[0]) if late else ''}"[:400])
clear = [r["clear"] for r in R1 if r.get("clear") is not None]
print(f"least clearance of Put back from the control pressed: {min(clear)} px, over {len(clear)} records' least values")
for name, rs in (("Remove", R1), ("Put back", R2)):
    for how in ("tap", "mouse"):
        s = {tuple(t) for r in rs if r.get("how", "tap") == how for t in r.get("tried", [])}
        print(f"{name} by {how}: {len(s)} distinct combinations of count x gap x hold (of 90)")
print("sizes:", sorted({r.get("size") for r in rows if r.get("size")}))
