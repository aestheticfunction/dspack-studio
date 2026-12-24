#!/usr/bin/env python3
"""Review: the repeat probe's observations summed. Usage: summarise-repeat.py <observations.jsonl>..."""
import json, sys, collections
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
by = collections.defaultdict(lambda: collections.Counter())
other = collections.Counter(); least = {}; within = 0
for o in rows:
    k = (o['artifact'], o['mode'])
    c = by[k]; c['sequences'] += 1; c['asked'] += o['asked']; c['removed'] += o['removed']; c['sequences that removed'] += o['removed'] > 0
    c['storage changed'] += bool(o['changed']); c['storage changed after it asked'] += bool(o['changed']) and o['asked']; c['duplicated'] += o.get('added', 0)
    if o['changed']:
        reached = sorted(set(x.rsplit('-rv-', 1)[0] if '-rv-' in x else ('project-duplicate-<a copy>' if x.startswith('project-duplicate-') else x) for x in o['clicks']))
        other[(o['artifact'], o['mode'], 'asked' if o['asked'] else 'did not ask', ' + '.join(reached), 'removed' if o['removed'] else 'removed nothing')] += 1
    if 'aside' in o and o.get('aside') is not None:
        least[k] = min(least.get(k, 1e9), o['aside']); within += o['reach'] < 16 and o['artifact'] == 'head'
sizes = sorted(set(o['size'] for o in rows), key=lambda s: tuple(map(int, s.split('x'))))
print(f"{len(rows)} sequences at {len(sizes)} sizes: {', '.join(sizes)}")
for k in sorted(by):
    c = by[k]
    print(f"{k[0]:5} {k[1]:5}: {c['sequences']:5} sequences, {c['asked']:5} asked; projects removed {c['removed']} in {c['sequences that removed']} sequences; storage changed after {c['storage changed']} ({c['storage changed after it asked']} of them after it had asked; {c['duplicated']} projects duplicated); least distance to the side of the removing button from the pressed point {least.get(k, 'n/a')} px")
print("What every sequence that changed the storage had reached:")
for k, n in sorted(other.items()): print(f"  {n:5}  {k[0]} {k[1]}, {k[2]}: {k[3]} ({k[4]})")
kinds = collections.Counter((o['artifact'], o['mode'], o['kind'], o['removed'] > 0) for o in rows)
print("By kind of sequence (sequences, of which removed a project):")
for (a, m, kd) in sorted(set(k[:3] for k in kinds)): print(f"  {a:5} {m:5} {kd:45} {kinds[(a, m, kd, True)] + kinds[(a, m, kd, False)]:5} {kinds[(a, m, kd, True)]:5}")

# What the presses after the first reached, in the sequences that asked (by mouse and by tap).
import re as _re
def _name(x):
    if x.startswith('project-delete-confirm-'): return 'THE REMOVING BUTTON'
    if x.startswith('project-delete-'): return 'Remove'
    if x == 'button:Keep it': return '"Keep it"'
    m = _re.match(r'^project-(duplicate|export|open|build|rename)-', x)
    if m: return 'ANOTHER CONTROL: ' + m.group(1)
    if x.startswith(('p:', 'div:Remove', 'strong:')): return "the question's words or its row"
    return 'no control (the card, its hidden row, the page)'
for art in sorted(set(o['artifact'] for o in rows)):
    A = [o for o in rows if o['artifact'] == art and o['asked'] and o['mode'] != 'keys']
    second = collections.Counter(_name(o['clicks'][1]) if len(o['clicks']) > 1 else 'nothing was pressed (no click came)' for o in A)
    later = collections.Counter(_name(c) for o in A for c in o['clicks'][2:])
    print(f"{art}: in the {len(A)} sequences by mouse and by tap that asked, the second press reached: " + '; '.join(f"{k} x{v}" for k, v in second.most_common()))
    print(f"{art}: the third and later presses reached: " + ('; '.join(f"{k} x{v}" for k, v in later.most_common()) or 'there were none'))
    by = collections.Counter((o['where'], o['removed'] > 0) for o in rows if o['artifact'] == art)
    print(f"{art}: by place in the window (sequences, of which removed a project): " + '; '.join(f"{w}: {by[(w, False)] + by[(w, True)]}, {by[(w, True)]}" for w in sorted(set(k[0] for k in by))))
