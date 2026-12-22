#!/usr/bin/env python3
"""Recovery UX review: P5's tallies. Usage: p5-summary.py <label>=<observations.jsonl> ...
For each file: per A2UI version and design system, where focus was 300 ms after the busy line cleared, press after
press, by click and by Enter, on the existing path (Finish restoring returns a refusal: the one-frame move) and on the
exception path of the artifact under test; then the totals."""
import collections, json, sys
for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    rows = [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]
    rows = [o for o in rows if o.get("p") == "P5"]
    print(f"== {label}: {len(rows)} tests")
    tot = collections.defaultdict(collections.Counter)
    for o in sorted(rows, key=lambda o: (o["project"], o["ref"])):
        v = "1.0" if o["project"].endswith("1.0") else "0.9.1"
        parts = []
        for name, key in (("returned refusal", "existingPathAfterAReturnedRefusal"), ("exception", "correctedPathAfterAnException")):
            for how in ("click", "enter"):
                t = (o.get(key) or {}).get(how)
                if not t: continue
                n = sum(t["where"].values()); lost = n - sum(c for w, c in t["where"].items() if w.startswith("restore-finish"))
                parts.append(f"{name}, {how}: lost {lost} of {n}" + (f" ({ {w: c for w, c in t['where'].items() if not w.startswith('restore-finish')} }" + (f", at press {t['lostAtPress']}" if "lostAtPress" in t else "") + ")" if lost else ""))
                tot[(name, how)]["presses"] += n; tot[(name, how)]["lost"] += lost; tot[(name, how)]["left the button"] += t["pressesInWhichFocusLeftTheButton"]
        print(f"   A2UI {v}, {o['ref']}, {o['pressesEach']} presses each{', ' + o['order'] if 'order' in o else ''}: " + "; ".join(parts) + f"; page errors {len(o['pageErrors'])}")
        if o.get("theRefusalSaid"): said = o["theRefusalSaid"]
    for (name, how), c in tot.items():
        print(f"   total, {name}, by {how}: focus not on Finish restoring in {c['lost']} of {c['presses']} presses (focus left the button during the action in {c['left the button']})")
    for name in ("returned refusal", "exception"):
        p = sum(c["presses"] for (n, _), c in tot.items() if n == name); l = sum(c["lost"] for (n, _), c in tot.items() if n == name)
        if p: print(f"   total, {name}: {l} of {p}")
    if rows and rows[0].get("theRefusalSaid"): print(f"   the returned refusal said: {rows[0]['theRefusalSaid']}")
