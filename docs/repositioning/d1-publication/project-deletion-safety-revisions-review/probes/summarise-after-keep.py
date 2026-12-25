#!/usr/bin/env python3
"""Review: the trace probe summed: on a pinched page, where what is seen stood after each of six taps at one place, and
what each tap reached. Usage: summarise-after-keep.py <observations.jsonl>..."""
import json, sys, collections, re
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f)]
rows = [o for o in rows if 'unplaced' not in o and o['kind'] == 'tap']
name = lambda x: re.sub(r'^project-(\w+)-.*', r'\1', x).replace('button:', '').replace('div:Remove itKeep it', "the question's row of buttons")
# The card's hidden row of buttons, the card and the page are no controls: a tap that reaches them does nothing.
own = lambda c: c in ('delete', 'Keep it', "the question's row of buttons") or c.startswith(('p:', 'div:', 'span:', 'h3:', 'project-rv', 'projects-grid', 'main', 'html', 'body', 'a:'))
for art in sorted(set(o['artifact'] for o in rows)):
    R = [o for o in rows if o['artifact'] == art]
    print(f"== {art}: {len(R)} sequences of six taps on a pinched page; projects removed {sum(o['removed'] for o in R)}; stored records differed after {sum(bool(o['changed']) for o in R)}")
    for down in ('near the top', 'mid-height'):
        D = [o for o in R if o['down'] == down]
        if not D: continue
        kept = [o for o in D if len(o['clicks']) > 1 and name(o['clicks'][1]) == 'Keep it']
        # how far what is seen moved, up or down, between the state after the first tap and after the second, in px of the screen
        mv = [round((o['trace'][2]['seenPageY'] - o['trace'][1]['seenPageY']) * o['scale'], 1) for o in kept]
        ask = [round((o['trace'][1]['seenPageY'] - o['trace'][0]['seenPageY']) * o['scale'], 1) for o in D]
        other = [o for o in D if any(not own(name(c)) for c in o['clicks'])]
        what = collections.Counter(c for o in other for c in set(name(x) for x in o['clicks']) if not own(c))
        print(f"   Remove {down}: {len(D)} sequences at {', '.join(sorted(set(o['size'] for o in D)))}; on asking what is seen moved up or down by {min(map(abs, ask))} to {max(map(abs, ask))} px of the screen; the second tap reached \"Keep it\" in {len(kept)}; after it, what is seen had moved up or down by a further {min(map(abs, mv), default=0)} to {max(map(abs, mv), default=0)} px of the screen (by 1 px or more in {sum(abs(m) >= 1 for m in mv)}); a later tap reached another control in {len(other)}" + (f" ({', '.join(f'{k} in {v}' for k, v in what.most_common())})" if other else "") + f"; stored records differed after {sum(bool(o['changed']) for o in D)}")
        by = collections.Counter((o['size'], o['scale']) for o in other); allby = collections.Counter((o['size'], o['scale']) for o in D)
        if other: print("      by size and scale (sequences that reached another control of all): " + '; '.join(f"{k[0]} at {k[1]}: {by.get(k, 0)} of {v}" for k, v in sorted(allby.items())))
        seqs = collections.Counter(' > '.join(name(c)[:28] for c in o['clicks']) for o in other)
        for k, v in seqs.most_common(6): print(f"      x{v}: {k}")
