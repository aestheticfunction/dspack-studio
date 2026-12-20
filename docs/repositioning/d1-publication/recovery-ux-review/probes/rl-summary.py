#!/usr/bin/env python3
"""Recovery UX review: every P5 run in one table. Usage: rl-summary.py <label>=<artifact>=<observations.jsonl> ...
<artifact> is head, base or m10. Rows: the artifact, the path (returned refusal: the existing one-frame move;
exception: that artifact's exception path), the key; presses, and in how many focus was not on Finish restoring
300 ms after the busy line cleared. Then the sums the review quotes."""
import collections, json, sys
runs = []
for arg in sys.argv[1:]:
    label, art, path = arg.split("=", 2)
    for o in (json.loads(l) for l in open(path, encoding="utf-8") if l.strip()):
        if o.get("p") != "P5": continue
        for name, key in (("returned refusal", "existingPathAfterAReturnedRefusal"), ("exception", "correctedPathAfterAnException")):
            for how in ("click", "enter"):
                t = (o.get(key) or {}).get(how)
                if not t: continue
                n = sum(t["where"].values()); lost = n - sum(c for w, c in t["where"].items() if w.startswith("restore-finish"))
                runs.append(dict(label=label, art=art, path=name, how=how, n=n, lost=lost, left=t["pressesInWhichFocusLeftTheButton"], at=t.get("lostAtPress"), where={w: c for w, c in t["where"].items() if not w.startswith("restore-finish")}))
print("run | artifact | path | key | presses | focus not on Finish restoring | where it was | focus left the button during the action")
agg = collections.OrderedDict()
for r in runs:
    k = (r["label"], r["art"], r["path"], r["how"]); a = agg.setdefault(k, dict(n=0, lost=0, left=0, where=collections.Counter(), at=[]))
    a["n"] += r["n"]; a["lost"] += r["lost"]; a["left"] += r["left"]; a["where"].update(r["where"])
    if r["at"] is not None: a["at"].append(r["at"])
for (label, art, path, how), a in agg.items():
    at = f"; at presses {a['at']}" if a["lost"] and a["at"] else ""
    print(f"{label} | {art} | {path} | {how} | {a['n']} | {a['lost']} | {dict(a['where']) or '-'}{at} | {a['left']}")
def total(pred):
    n = sum(r["n"] for r in runs if pred(r)); lost = sum(r["lost"] for r in runs if pred(r)); return f"{lost} of {n}" + (f" ({100 * lost / n:.1f}%)" if n else "")
print()
print("Sums")
print("the returned-refusal path (the existing one-frame move), the head's code (artifacts head and m10: M10 changes the exception path only), Enter:", total(lambda r: r["path"] == "returned refusal" and r["art"] in ("head", "m10") and r["how"] == "enter"))
print("the same, the head's artifact alone, Enter:", total(lambda r: r["path"] == "returned refusal" and r["art"] == "head" and r["how"] == "enter"))
print("the same, main's artifact, Enter:", total(lambda r: r["path"] == "returned refusal" and r["art"] == "base" and r["how"] == "enter"))
print("the returned-refusal path, every artifact, click:", total(lambda r: r["path"] == "returned refusal" and r["how"] == "click"))
print("the exception path as committed (the head's artifact), Enter:", total(lambda r: r["path"] == "exception" and r["art"] == "head" and r["how"] == "enter"))
print("the exception path as committed, click:", total(lambda r: r["path"] == "exception" and r["art"] == "head" and r["how"] == "click"))
print("the exception path with E-6's first order (M10), Enter:", total(lambda r: r["path"] == "exception" and r["art"] == "m10" and r["how"] == "enter"))
print("the exception path with E-6's first order (M10), click:", total(lambda r: r["path"] == "exception" and r["art"] == "m10" and r["how"] == "click"))
print("every click, every path and artifact:", total(lambda r: r["how"] == "click"))
print("every press in which focus was lost was made with:", sorted({r["how"] for r in runs if r["lost"]}), "; where focus was:", sorted({w for r in runs for w in r["where"]}))
