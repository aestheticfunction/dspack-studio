#!/usr/bin/env python3
"""Review: what each artifact stored after the same deliberate deletion, compared. Usage: summarise-deliberate.py <label=file>..."""
import json, sys, collections
by = {}
for a in sys.argv[1:]:
    label, path = a.split("=", 1)
    for l in open(path):
        o = json.loads(l); by.setdefault((o["size"], o["how"], o["other"], o["journey"]), {})[label] = o
labels = [a.split("=")[0] for a in sys.argv[1:]]
ref = labels[0]
for lab in labels:
    rows = [v[lab] for v in by.values() if lab in v]
    print(f"{lab}: {len(rows)} deletions; exact {sum(r['exact'] for r in rows)}; focus {dict(collections.Counter(r['focus'].split(':')[0] for r in rows))}")
    if lab != ref:
        both = [(v[ref], v[lab]) for v in by.values() if ref in v and lab in v]
        print(f"  stored journeys byte-identical to {ref} for the same deletion: {sum(a['flowsSha'] == b['flowsSha'] for a, b in both)} of {len(both)}")
    if any("later" in r for r in rows):
        lr = [r for r in rows if "later" in r]
        print(f"  nine more presses at the place of 'Delete it': {len(lr)} sequences, {sum(len(r['later']) for r in lr)} presses arrived; reached a control or changed anything: {sum(r['laterWrong'] for r in lr)}; changed by asking alone: {sum(bool(r['changedByAsking']) for r in rows)}; Tab from 'Keep it' reached 'Delete it': {sum(1 for r in rows if (r.get('tabReached') or '').startswith('flow-delete-confirm-'))} of {sum(1 for r in rows if 'tabReached' in r)}")
