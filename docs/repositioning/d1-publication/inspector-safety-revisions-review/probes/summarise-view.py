#!/usr/bin/env python3
"""Inspector Safety revisions review: the view probe's observations (zz-accept2-view.spec.ts).

For each run, by route: places pressed; the least distance from the pressed box to the acting button (the greater of the
sideways and vertical distances); places at 32 px or less; places at which a button is not wholly in view (and by how
much); places at which the question is partly under the tabs; buttons whose text is cut; the acting button's least width
and most lines; least height of a button; sideways scrolling; where focus is; the keyboard's order; what moved after
twelve frames. Then every place that is not as it should be, listed.
Usage: summarise-view.py <observations.jsonl>..."""
import json, sys, collections
def clear(p): return max(p["aside"], p["vertical"])
for f in sys.argv[1:]:
    rows = [json.loads(l) for l in open(f) if l.strip()]
    V = [r for r in rows if r.get("p") == "V"]; K = [r for r in rows if r.get("p") == "VK"]
    print(f"== {f.split('/')[-1].replace('-observations.jsonl','')}: {len(V)} size-and-text cases, {sum(len(r['places']) for r in V)} places; {len(K)} keyboard cases")
    by = collections.defaultdict(list)
    for r in V:
        for p in r["places"]: by[r["route"]].append((r, p))
    bad = []
    for route in sorted(by):
        ps = by[route]
        n = len(ps)
        least = min(clear(p) for _, p in ps)
        near = [(r, p) for r, p in ps if clear(p) <= 32]
        hidden = [(r, p) for r, p in ps if any(b["above"] > 0.5 or b["below"] > 0.5 or b["offside"] > 0.5 or b["onTop"] < 5 for b in p["buttons"])]
        under = [(r, p) for r, p in ps if p["questionUnderTabs"] > 1]
        cut = [(r, p) for r, p in ps if any(b["cut"] for b in p["buttons"])]
        acts = [b for _, p in ps for b in p["buttons"] if b["acts"]]
        narrowed = [(r, p) for r, p in ps if any(b["acts"] and b["maxWidth"] for b in p["buttons"])]
        side = [(r, p) for r, p in ps if p["sideways"]["panel"] > 1 or p["sideways"]["page"] > 1]
        focus = collections.Counter(p["focus"] for _, p in ps)
        focusout = [(r, p) for r, p in ps if p["focusInView"] is False]
        tab = collections.Counter(f'{p["tab"]["from"]} > Tab: {p["tab"]["next"]} > Shift+Tab: {p["tab"]["back"]} > Shift+Tab: {p["tab"]["before"]}' for _, p in ps)
        moved = sum(1 for _, p in ps if p["moved"])
        swapped = sum(1 for _, p in ps if p["swapped"]); padded = sum(1 for _, p in ps if any(p["pad"]))
        order = collections.Counter(" then ".join(p["order"]) for _, p in ps)
        role = collections.Counter(f'{p["role"]}, labelled {p["labelled"]}' for _, p in ps)
        print(f"  {route}: {n} places; least distance {least} px; at 32 px or less: {len(near)}; a button not wholly in view: {len(hidden)}; question partly under the tabs: {len(under)}; text cut: {len(cut)}")
        print(f"      acting button: least width {min(b['w'] for b in acts)} px, most lines {max(b['lines'] for b in acts)}, least height {min(b['h'] for b in acts)} px; least height of the safe button {min(b['h'] for _, p in ps for b in p['buttons'] if not b['acts'])} px, least width {min(b['w'] for _, p in ps for b in p['buttons'] if not b['acts'])} px")
        print(f"      narrowed at {len(narrowed)} places; ends changed at {swapped}; space added at {padded}; still moving after twelve frames at {moved}; scrolls sideways at {len(side)}")
        print(f"      focus on: {dict(focus)}; focus out of view at {len(focusout)}; order in the document: {dict(order)}; role: {dict(role)}")
        for k, v in tab.most_common(4): print(f"      keys: {v} x {k}")
        lines = collections.Counter(b["lines"] for b in acts)
        print(f"      acting button's lines of text: {dict(sorted(lines.items()))}")
        for kind, lst in (("at 32 px or less", near), ("not wholly in view", hidden), ("question under the tabs", under), ("text cut", cut), ("focus out of view", focusout), ("scrolls sideways", side)):
            for r, p in lst:
                bad.append((kind, route, r["size"], r["text"], p["at"], clear(p), [(b["above"], b["below"], b["offside"], b["onTop"]) for b in p["buttons"]], p["questionUnderTabs"], p["room"], p["confirmHeight"]))
    if bad:
        print("  every place that is not as it should be (kind; route; size; text; scroll; distance; each button's px above the room, below it, off the side, points on top of 5; question under the tabs; room; confirmation's height):")
        for b in sorted(bad)[:400]: print("    " + "; ".join(str(x) for x in b))
        if len(bad) > 400: print(f"    ... {len(bad)-400} more")
    for r in sorted(K, key=lambda r: (r["route"], r["size"])):
        print(f'  keyboard {r["route"]:24} {r["size"]:9} {r["v"]}: ends changed {r["swapped"]}; space added {r["pad"]}; acting button narrowed {[b["maxWidth"] for b in r["buttons"] if b["acts"]]}; focus on {r["focus"]}, in view {r["focusInView"]}; panel scrolled to {r["scrollTop"]}; after Escape: open {r["afterEscape"]["open"]}, focus {r["afterEscape"]["focus"]}')
    print()
