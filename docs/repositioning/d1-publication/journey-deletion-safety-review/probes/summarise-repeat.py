#!/usr/bin/env python3
"""Review: the repeated-press observations summed. Usage: summarise-repeat.py <file>...
A sequence counts as "asked" when its first press reached "delete" (aim: delete) or, with "Keep it" aimed at after one
press on "delete" (aim: keep), when the first aimed press reached "Keep it". The others fell outside the button.
"wrong": in an asked sequence, anything stored changed or a press reached a control other than "delete" and "Keep it"."""
import json, sys, collections
for path in sys.argv[1:]:
    rows = [json.loads(l) for l in open(path)]
    rows = [r for r in rows if not r.get("notAsked")]
    if not rows: print(f"{path}: nothing"); continue
    aim = rows[0].get("aim", "delete"); jid = lambda r: r["journey"]
    def asked(r): return r["reached"][:1] == [f"flow-{'keep' if aim == 'keep' else 'delete'}-{jid(r)}"]
    A = [r for r in rows if asked(r)]
    wrong = [r for r in A if r["changed"] or r["other"]]
    changed_any = [r for r in rows if r["changed"]]
    print(f"{rows[0]['artifact']} (aim: {aim}): tried {len(rows)}, asked {len(A)}, wrong {len(wrong)}; anything stored changed in any sequence, asked or not: {len(changed_any)}; journeys gone: {sum(len(r['gone']) for r in rows)}")
    print(f"  presses that arrived in asked sequences: {sum(len(r['reached']) for r in A)}; sizes {sorted(set(r['size'] for r in rows))}; states {sorted(set(r['state'] for r in rows))}; places {sorted(set(r['place'] for r in rows))}; ways {sorted(set(r['how'] for r in rows))}; motion {sorted(set(r['motion'] for r in rows))}")
    for key in ("n", "gap", "hold"):
        c = collections.Counter(r[key] for r in A); print(f"  asked, by {key}: " + ", ".join(f"{k}: {c[k]}" for k in sorted(c)))
    side = [r["sideways"] for r in rows if r.get("sideways") is not None]
    if side: print(f"  'Delete it' from the pressed box, sideways, where the question was left open: least {min(side)} px ({len(side)} measured)")
    km = [r["keepMoved"] for r in rows if r.get("keepMoved") is not None]
    if km and aim == "delete": print(f"  'Keep it' against the box first pressed: most {max(km)} px apart")
    if wrong:
        print("  wrong, by what was reached: " + ", ".join(f"{k}: {v}" for k, v in collections.Counter(tuple(sorted(set(r["other"]))) or ("stored changed",) for r in wrong).most_common()))
        print("  wrong, by size, state, place: " + ", ".join(f"{k}: {v}" for k, v in collections.Counter((r["size"], r["state"], r["place"]) for r in wrong).most_common()))
    out = collections.Counter(tuple(sorted(set(r["other"]))) for r in rows if not asked(r) and r["other"])
    if out: print("  sequences that fell outside the button and reached another control (not counted): " + ", ".join(f"{'/'.join(k)}: {v}" for k, v in out.most_common(8)))
