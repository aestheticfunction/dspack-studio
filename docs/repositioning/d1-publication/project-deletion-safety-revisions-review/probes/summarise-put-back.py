#!/usr/bin/env python3
"""Second review: probe 9 judged. Usage: summarise-put-back.py <label>=<observations.jsonl>...
For each way of leaving the question, with and without the person having scrolled first:
  put back     Remove stands within 1 px of where it was pressed
  left alone   the cancel itself moved the page by no more than 1 px
  in view      Remove can be seen and pressed where it stands
  focus        on the card's Remove
"""
import json, sys, collections
CANCEL = {"keep", "escape", "enter", "bare"}
for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    R = [json.loads(l) for l in open(path)]
    done = [o for o in R if "closed" in o]
    print(f"== {label}: {len(R)} tried; Remove could not be placed in {sum(1 for o in R if o.get('unplaced'))}; did not ask in {sum(1 for o in R if o.get('notAsked'))}; no bare place or other control in view in {sum(1 for o in R if o.get('noBarePlace') or o.get('noOtherControlInView'))}; left in {len(done)}")
    print(f"   sizes {sorted(set(o['size'] for o in done), key=lambda s: tuple(map(int, s.split('x'))))}; modes {sorted(set(o['mode'] for o in done))}; places {sorted(set(o['place'] for o in done))}")
    print(f"   stored records differed after {sum(1 for o in done if o['changed'])}; question not closed in {sum(1 for o in done if not o['closed'])}; page moved sideways in {sum(1 for o in done if abs(o['sideways']) > 1)}; asking had moved the page in {sum(1 for o in done if abs(o['askingMoved']) > 1)}")
    ways = collections.OrderedDict()
    for o in done: ways.setdefault(o["way"], []).append(o)
    for way, W in ways.items():
        first, last = (way.split("+") + [None])[:2] if "+" in way else (None, way)
        n = len(W); m = [o for o in W if abs(o["askingMoved"]) > 1]
        person = [o for o in W if abs(o["personMoved"]) > 1]
        back = sum(1 for o in W if o["off"] is not None and abs(o["off"]) <= 1)
        alone = sum(1 for o in W if abs(o["cancelMoved"]) <= 1)
        seen = sum(1 for o in W if o["inView"])
        focus = collections.Counter("Remove" if (o["focus"] or "").startswith("project-delete-") else ("the page" if (o["focus"] or "").startswith(("main", "body")) else (o["focus"] or "?").split("-rv-")[0]) for o in W)
        offs = sorted(abs(o["off"]) for o in W if o["off"] is not None)
        how = collections.Counter(o["how"] for o in W if o["how"] != last)
        print(f"   {way:22}: {n:4} (asking had moved the page in {len(m)}; the person's scroll moved it in {len(person)}); put back {back}; left alone by the cancel {alone}; Remove in view {seen}; focus {dict(focus)}; off by at most {offs[-1] if offs else '-'} px" + (f"; {dict(how)}" if how else ""))
        # The judgement the correction makes: no scroll by the person and a cancel -> put back; a scroll by the person -> left alone unless Remove with the focus is out of view.
        if last in CANCEL and not first:
            bad = [o for o in W if o["off"] is None or abs(o["off"]) > 1]
            if bad: print(f"      NOT PUT BACK in {len(bad)}: e.g. {[(o['size'], o['mode'], o['card'], o['place'], o['off'], o['askingMoved'], o['cancelMoved']) for o in bad[:4]]}")
        if first and last in CANCEL:
            moved = [o for o in W if abs(o["personMoved"]) > 1 and abs(o["cancelMoved"]) > 1]
            hidden = [o for o in moved if True]
            if moved: print(f"      after the person's scroll the cancel moved the page in {len(moved)}: by {sorted(set(o['cancelMoved'] for o in moved))[:6]}...; Remove in view after in {sum(1 for o in moved if o['inView'])}; with the focus on Remove in {sum(1 for o in moved if (o['focus'] or '').startswith('project-delete-'))}")
            lost = [o for o in W if abs(o["personMoved"]) > 1 and (o["focus"] or "").startswith("project-delete-") and not o["inView"]]
            if lost: print(f"      FOCUS ON A REMOVE OUT OF VIEW in {len(lost)}: e.g. {[(o['size'], o['mode'], o['card'], o['place'], o['personMoved'], o['cancelMoved']) for o in lost[:4]]}")
