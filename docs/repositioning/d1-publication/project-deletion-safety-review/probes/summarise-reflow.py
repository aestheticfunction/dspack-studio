#!/usr/bin/env python3
"""Review: the reflow probe's observations summed. Usage: summarise-reflow.py <observations.jsonl>"""
import json, sys, collections
R = [json.loads(l) for l in open(sys.argv[1])]
came = [o for o in R if o['barBefore'] == 0 and o['barAfter'] > 0]; went = [o for o in R if o['barBefore'] > 0 and o['barAfter'] == 0]
moved = [o for o in R if o['shift']]
print(f"{len(R)} double presses at {len(set(o['width'] for o in R))} widths ({', '.join(str(w) for w in sorted(set(o['width'] for o in R)))}), by {', '.join(sorted(set(o['mode'] for o in R)))}; with {', '.join(sorted(set(o['projects'] for o in R)))} project(s)")
print(f"asked: {sum(o['asked'] for o in R)}; projects removed: {sum(o['removed'] for o in R)}; stored records differed after: {sum(1 for o in R if o['changed'])}")
print(f"a scrollbar came in on asking: {len(came)} (widths {dict(sorted(collections.Counter(o['width'] for o in came).items()))}); one went away: {len(went)}")
print(f"the number of columns changed on asking: {sum(1 for o in R if o['columnsBefore'] != o['columnsAfter'])}")
print(f"the buttons moved sideways on asking: {len(moved)}, by at most {max([abs(o['shift']) for o in moved] or [0])} px")
print(f"the removing button to the side of the pressed point, at least: {min(o['aside'] for o in R if o['asked'])} px over all; {min([o['aside'] for o in came] or [0])} px where a scrollbar came in")
