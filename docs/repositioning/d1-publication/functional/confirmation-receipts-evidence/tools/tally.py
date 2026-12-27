#!/usr/bin/env python3
"""tally.py <observations.jsonl>...: what the receipts' spec observed (CSA_OBS), summed. One line per kind of test: how many sequences of repeated
presses were made, how many presses, at which gaps and holds, the least clearance of Put back from the control pressed, and anything wrong."""
import json, sys, collections
if "--combinations" in sys.argv:
    # Which of section 6's combinations were made, over all the files: count x gap x hold, by tap and by mouse.
    seen = collections.defaultdict(set)
    for path in [a for a in sys.argv[1:] if a != "--combinations"]:
        for l in open(path):
            if not l.strip(): continue
            r = json.loads(l)
            if r["p"] not in ("R1", "R2", "R1 wider", "R1 pinched", "R1 slower"): continue
            for t in r.get("tried", []): seen[(r["p"][:2], r.get("how", "tap"))].add(tuple(t))
    for (p, how), s in sorted(seen.items()):
        counts, gaps, holds = sorted({t[0] for t in s}), sorted({t[1] for t in s}), sorted({t[2] for t in s})
        print(f"{'Remove' if p == 'R1' else 'Put back'} by {how}: {len(s)} of {len(counts) * len(gaps) * len(holds)} combinations of count {counts} x gap {gaps} ms x hold {holds} ms")
        for n in counts:
            print(f"  pressed {n} times: " + "; ".join(f"hold {h}: gaps {sorted(t[1] for t in s if t[0] == n and t[2] == h)}" for h in holds))
    sys.exit(0)
for path in sys.argv[1:]:
    rows = [json.loads(l) for l in open(path) if l.strip()]
    print(f"{path.split('/')[-1]}: {len(rows)} records")
    by = collections.defaultdict(list)
    for r in rows: by[(r.get("project", "?"), r["p"])].append(r)
    total = [0, 0, 0]
    for (project, p), rs in sorted(by.items()):
        tried = [t for r in rs for t in r.get("tried", [])]
        presses = sum(t[0] for t in tried)
        gaps = sorted({t[1] for t in tried}); holds = sorted({t[2] for t in tried})
        clear = [r["clear"] for r in rs if r.get("clear") is not None]
        wrong = sum(len(r.get("wrong", [])) for r in rs)
        missed = sum(r.get("missed", 0) for r in rs)
        total[0] += len(tried); total[1] += presses; total[2] += wrong
        print(f"  {project} {p}: {len(rs)} tests, {len(tried)} sequences, {presses} presses; gaps {gaps} ms; holds {holds} ms; "
              f"reached nothing (outside the control's edge) {missed}; least clearance {min(clear) if clear else '-'} px; wrong {wrong}")
    print(f"  in all: {total[0]} sequences, {total[1]} presses, wrong {total[2]}")
