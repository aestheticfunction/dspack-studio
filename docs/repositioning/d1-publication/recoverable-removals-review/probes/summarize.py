#!/usr/bin/env python3
"""Reads the probes' JSONL rows and prints what they hold, one line for each probe. Usage: summarize.py <outputs folder>"""
import json, sys, os, collections

D = sys.argv[1]
def rows(name):
    p = os.path.join(D, name)
    return [json.loads(l) for l in open(p)] if os.path.exists(p) else []

def receipts(name):
    rs = rows(name)
    if not rs: return
    print(f"## {name}: {len(rs)} rows")
    for kind in ["P1", "P4"]:
        for lst in ["example", "outline step"]:
            sel = [r for r in rs if r["p"] == kind and r["list"] == lst]
            if not sel: continue
            made = sum(r["made"] for r in sel); wrong = sum(len(r["wrong"]) for r in sel)
            where = ", ".join(sorted({r["size"] + (f"@{r['scale']}" if "scale" in r else "") for r in sel}))
            clear = min((r["leastClear"] for r in sel if r.get("leastClear") is not None), default=None)
            print(f"{kind} {lst}: {len(sel)} tests, {made} sequences of Remove and Put back, wrong {wrong}" + (f", least clearance of Put back {clear} px" if clear is not None else "") + f" [{where}]")
    for r in rs:
        if r["p"] == "P2": print(f"P2 {r['list']} {r['size']}: wrong {len(r['wrong'])}; recorded, not judged: {json.dumps(r['seen'])[:300]}")
        if r["p"] == "P3" and "notWhere" in r:
            print(f"P3 {r['list']} seed {r['seed']}: {len(r['ops'])} steps, wrong (what is kept, ids, whole items, where each returned) {len(r['wrong'])}; steps at which some receipt was not drawn where its item would return: {len({n['step'] for n in r['notWhere']})}; removals at which another receipt moved: {len(r['movedAtRemoval'])}")
        elif r["p"] == "P3": print(f"P3 {r['list']} seed {r['seed']}: {len(r['ops'])} steps, wrong {len(r['wrong'])}" + (f" at step {r['wrong'][0].get('step')} ({r['wrong'][0].get('op')}): {', '.join(k for k in r['wrong'][0] if k not in ('step','op'))}" if r["wrong"] else ""))
        if r["p"] == "P6": print(f"P6 {r['list']} {r['size']} {r['how']}, the processor four times slower: {r['made']} sequences, {r['skipped']} not made, wrong {len(r['wrong'])}")
        if r["p"] == "P5":
            g = r["got"]
            print(f"P5 {r['list']} {r['size']}: role {g['role']}, focus on the words {g['focusOnWords']}, name “{g['name']}”, described by “{g['describedBy']}”, Put back {g['back'][0]}x{g['back'][1]} px, wider than the page by {g['wider']}, axe without a receipt {r['axeWithout']}, with {r['axeWith']}, new with the receipt {r['newWithReceipt']}")

def contract(name):
    rs = rows(name)
    if not rs: return
    print(f"## {name}: {len(rs)} rows")
    for r in rs:
        p = r["p"]
        if p == "G1a": print(f"G1a {r['n']} presses {r['gap']} ms apart, the edit applied late (all presses before it: {r['arrivedBefore']}): {r['before']} -> {r['after']}; while waiting: receipts {sorted({s['receipt'] for s in r['seen']})}, Put back enabled {sorted({s['put'] for s in r['seen']})}")
        elif p in ("G1b", "G1c"): print(f"{p}: {r['before']} -> {r['after']}" + (f"; receipts {r['receipts']}; the last one's Remove {r['last']}" if p == "G1c" else ""))
        elif p == "G2": print(f"G2 example, via {r['via']}: kept while within the project {r['keptWithin']}; receipts after coming back {r['receiptsAfter']}; still removed {r['stillRemoved']}")
        elif p == "G2 outline": print(f"G2 outline, via {r['via']}: outline still open {r['outlineStillOpen']}; receipts after {r['receiptsAfter']}")
        elif p == "G3": print("G3: " + json.dumps({k: (v if not str(k).startswith("refused") else v[:60] + "…") for k, v in r.items() if k not in ("p", "project", "differs")}, ensure_ascii=False))
        elif p == "G7": print(f"G7 {r['size']}{' anchoring forced on (control)' if r['forced'] else ''}: {r['made']} sequences, {r['skipped']} not made, wrong {r['wrongCount']}")
        elif p == "G9": print(f"G9 {r['list']} {r['size']} {r['how']}, {r['n']} presses {r['gap']} ms apart: {r['liveBefore']} -> after Remove and Put back {r['liveAfter']}; not made: {r['skipped']}; kinds of wrong: {r['kinds']}")
        elif p == "G8": print(f"G8 {r['list']}: drawn after the last removal {[('(' + d['key'] + ')') if d['receipt'] else d['key'] for d in r['afterLast']]}; after Put back {[('(' + d['key'] + ')') if d['receipt'] else d['key'] for d in r['afterBack']]}; drawn where it returned: {r['drawnWhereItReturned']}")
        else: print(f"{p}: " + json.dumps({k: v for k, v in r.items() if k not in ("p", "project", "ruleOptions")}, ensure_ascii=False)[:900])

for n in ["receipts-0.9.1.jsonl", "receipts-1.0.jsonl", "p3-five-seeds-0.9.1.jsonl", "p3-five-seeds-1.0.jsonl", "p6-slow-processor-0.9.1.jsonl", "p6-slow-processor-1.0.jsonl"]: receipts(n)
for n in ["contract-0.9.1.jsonl", "contract-1.0.jsonl", "contract-corrected-0.9.1.jsonl", "contract-corrected-1.0.jsonl", "contract-main.jsonl", "g6b-candidate.jsonl", "g6b-main.jsonl", "control-i-guard-out.jsonl", "local-only-artifact.jsonl", "g9-0.9.1.jsonl", "g9-1.0.jsonl", "g2-how-soon-left-0.9.1.jsonl"]: contract(n)
