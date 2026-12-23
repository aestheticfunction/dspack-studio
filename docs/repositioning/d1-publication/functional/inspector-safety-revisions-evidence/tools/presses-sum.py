# presses-sum.py <directory> <label>...: the review's repeated presses (its parts D and DT), counted. Its own summarise-parts.py stops at a case
# in which a press left the editor, so these are counted here.
import json, sys
for label in sys.argv[2:]:
    c = {}
    for line in open(f"{sys.argv[1]}/{label}.jsonl"):
        x = json.loads(line)
        k = ("tap" if x["p"] == "DT" else "mouse", x["route"], x["size"])
        n = c.setdefault(k, [0, 0, 0, 0, set()])
        n[0] += 1; n[1] += x["presses"]; n[2] += len(x["acted"]); n[3] += len(x.get("leftTheEditor") or [])
        n[4] |= {a["gap"] for a in x["acted"]}
    print(f"== {label}")
    for k, n in sorted(c.items()):
        print(f"  {k[0]:5} {k[1]:22} {k[2]:8} {n[0]} runs, {n[1]:3} repeated presses: acted {n[2]}" + (f" (ms between the two: {sorted(n[4])})" if n[4] else "") + (f"; opened the Playground {n[3]}, nothing withdrawn" if n[3] else ""))
