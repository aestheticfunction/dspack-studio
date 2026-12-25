"""sum-observations.py <observations.jsonl>...: what the shared spec saw, by control: sequences of presses sent, those after which something consequential had happened,
the acting button's least distance from the pressed box (CSS px, "outside" when it is not in what is seen), and, after an act, which controls the presses that went on reached."""
import json, sys, collections
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
names = list(dict.fromkeys(r["name"] for r in rows if "name" in r))
print(f"{'control':<34}{'Q1 sent':>8}{'did more':>9}{'least px':>9} |{'Q2 sent':>8}{'did more':>9}{'outside':>8} | after the act, presses reached")
T = collections.Counter()
for n in names:
    q = lambda p: [r for r in rows if r.get("name") == n and r["p"] == p]
    a, b = q("Q1"), q("Q2")
    near = [r["nearest"] for r in a if isinstance(r.get("nearest"), (int, float))]
    re = collections.Counter(x for r in rows if r.get("name") == n and r["p"] == "Q4" for x in (r.get("reached") or []))
    v = [sum(r["tried"] for r in a), sum(len(r["wrong"]) for r in a), sum(r["tried"] for r in b), sum(len(r["wrong"]) for r in b), sum(r.get("outside", 0) for r in b)]
    for i, x in enumerate(v): T[i] += x
    print(f"{n:<34}{v[0]:>8}{v[1]:>9}{(min(near) if near else '-'):>9} |{v[2]:>8}{v[3]:>9}{v[4]:>8} | {dict(re) or 'nothing'}")
print(f"{'all':<34}{T[0]:>8}{T[1]:>9}{'':>9} |{T[2]:>8}{T[3]:>9}{T[4]:>8}")
for r in rows:
    if r["p"] == "Q6": print("Q6 F-7", r["size"], json.dumps(r["under"]))
