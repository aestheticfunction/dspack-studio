#!/usr/bin/env python3
"""Inspector Safety acceptance review: tables from the reviewer's probe, parts D, DT, SC, K, A, AT, T and TP
(zz-accept-is.spec.ts; outputs/accept/<label>-observations.jsonl).

Usage: summarise-parts.py <outputs/accept directory> <label> [label ...]
"""
import json, sys, os, collections

def size_key(s): return [int(x) for x in s.split("x")]

def rows(d, label):
    p = os.path.join(d, f"{label}-observations.jsonl")
    return [json.loads(l) for l in open(p) if l.strip()] if os.path.exists(p) else []

def failed(d, label):
    p = os.path.join(d, f"{label}.txt")
    if not os.path.exists(p): return []
    out = []
    for l in open(p):
        t = l.strip()
        if t.startswith("✘"):
            out.append(t.split("› ")[-1][:150])
    return sorted(set(out))

def delta(before, after):
    if before is None or after is None: return "-"
    b, a = json.dumps(before, sort_keys=True), json.dumps(after, sort_keys=True)
    if b == a: return "unchanged"
    parts = []
    for k in sorted(set(before) | set(after)):
        if before.get(k) != after.get(k):
            bv, av = before.get(k), after.get(k)
            if isinstance(bv, list) and isinstance(av, list): parts.append(f"{k}: {len(bv)} -> {len(av)} entries")
            else: parts.append(f"{k}: {bv} -> {av}")
    return "; ".join(parts)

def main():
    d = sys.argv[1]
    for label in sys.argv[2:]:
        rs = rows(d, label)
        print(f"== {label}: {len(rs)} cases recorded")
        by = collections.defaultdict(list)
        for o in rs: by[o["p"]].append(o)
        for part in ("D", "DT"):
            if part not in by: continue
            print(f"  {part}: the control {'tapped' if part == 'DT' else 'pressed'} again for real at one place (twice at gaps of 0, 60, 150 and 1,000 ms at three points across it; five times at 90 ms; four at 250 ms)")
            g = collections.defaultdict(list)
            for o in by[part]: g[o["route"]].append(o)
            for route in sorted(g):
                os_ = sorted(g[route], key=lambda o: size_key(o["size"]))
                n = sum(o["presses"] for o in os_); acted = sum(len(o["acted"]) for o in os_)
                unchanged = all(o.get("recordUnchanged") in (True, None) for o in os_)
                print(f"    {route:26} {len(os_)} sizes ({', '.join(o['size'] for o in os_)}): {n} repeated presses, ACTED {acted}; the authority's record {'unchanged' if unchanged else 'CHANGED'}; least clearance to the side {min((o['leastAside'] for o in os_ if 'leastAside' in o), default='not reached')} px" + ''.join(f"; THE PAGE CHANGED during the presses at {o['size']} ({json.dumps(o['pageChanged'])[:200]}), the authority's record {'unchanged' if o.get('recordUnchanged') else 'CHANGED'}" for o in os_ if o.get('pageChanged')))
                for o in os_:
                    for a in o["acted"]: print(f"       ACTED at {o['size']}: {json.dumps(a)[:200]}")
        if "SC" in by:
            print("  SC (IS-RL-6): after one press, the scroll positions of what holds the confirmation at which the acting button comes under the pressed box; window heights; then a real wheel or drag and a second press")
            for o in sorted(by["SC"], key=lambda o: (o["route"], size_key(o["size"]))):
                sw = o["sweep"]; pl = o["placed"] or {}
                how = "buttons changed over" if pl.get("swapped") else ("space added" if pl.get("over") or pl.get("under") else "as it stood")
                sc = "; ".join((f"{s['scroller']} scrolled {s['from']:+} to {s['to']:+} px from where it rests (most points {s['most']} of 21; the least scroll that does it {s['nearest']} px)" if s.get("from") is not None else f"{s['scroller']} (scrolls {s['max']} px): at no position") for s in sw["scrollers"]) or "nothing that scrolls it"
                hs = ", ".join(f"{h['dh']:+}: {h['points']}" for h in o["heights"] if h["points"]) or "none"
                real = o.get("real") or {}
                print(f"    {o['route']:22} {o['size']:9} placed: {how:21} under the box by scrolling: {sc}; by the page's scroll: {sw['page']['hits']} positions; by a change of height (px: points): {hs}; the wheel turned by {real.get('wheeledBy', '?') if real else '-'} px and the place pressed again: {(('ACTED' if real.get('acted') else 'nothing acted') + ('' if 'actingUnderThePressAfterTheWheel' not in real else (' (the acting button was under the press)' if real['actingUnderThePressAfterTheWheel'] else ' (the acting button was not under the press)'))) if real else 'not tried (nothing to scroll to)'}")
        if "K" in by:
            print("  K: opened by key; where focus is; the buttons in order; Escape; the safe button by key; the acting button by key")
            g = collections.defaultdict(list)
            for o in by["K"]: g[o["route"]].append(o)
            for route in sorted(g):
                os_ = g[route]
                first = collections.Counter("the acting button" if o["opened"]["focusIsActing"] else (o["opened"]["focus"] if o["opened"]["focusInConfirm"] else f"outside the confirmation ({o['opened']['focus']})") for o in os_)
                names = collections.Counter(" | ".join(o["opened"]["names"]) for o in os_)
                esc = collections.Counter(f"{o['afterEscape']['confirmation']}{', ACTED' if o['afterEscape']['acted'] else ''}" for o in os_)
                safe = collections.Counter("closes, nothing recorded" if o["safe"].get("closed") and not o["safe"].get("acted") and o["safe"].get("recordUnchanged") in (True, None) else json.dumps(o["safe"])[:80] for o in os_)
                steps = collections.Counter(o["toActing"]["steps"] for o in os_)
                acted = sum(1 for o in os_ if o["acted"]); clear = sum(1 for o in os_ if o["toActing"]["clearOfTabs"]); inview = sum(1 for o in os_ if o["opened"]["actingInView"] and o["opened"]["focusInView"])
                print(f"    {route:26} {len(os_)} cases: focus opens on {dict(first)}; order {dict(names)}; Escape leaves it {dict(esc)}; the safe button by key: {dict(safe)}; Tabs to the acting button {dict(steps)}; it acted by key {acted} of {len(os_)}; clear of the tabs {clear}; both buttons in view {inview}")
        for part in ("A", "AT"):
            if part not in by: continue
            print(f"  {part}: the acting button {'tapped' if part == 'AT' else 'pressed'} as soon as it is shown: what the authority then records")
            g = collections.defaultdict(list)
            for o in by[part]: g[o["route"]].append(o)
            for route in sorted(g):
                os_ = sorted(g[route], key=lambda o: size_key(o["size"]))
                ds = collections.Counter(delta(o["before"], o["after"]) for o in os_)
                st = collections.Counter(json.dumps(o["states"]) for o in os_ if o["states"])
                standing = collections.Counter(str(o["standing"]) for o in os_)
                print(f"    {route:26} {len(os_)} sizes ({', '.join(o['size'] for o in os_)}): acted {len(os_)} of {len(os_)}; record {dict(ds)}; standing {dict(standing)}" + (f"; states before and after {dict(st)}" if st else ""))
        if "T" in by:
            print("  T (IR-RL-5): Tab and Shift+Tab through each tab of the inspector; stops by what covers them")
            for o in sorted(by["T"], key=lambda o: (o["where"], size_key(o["size"]))):
                tot = collections.Counter()
                for c in o["tally"].values():
                    for k, n in c.items(): tot[k.split(": ", 1)[1]] += n
                print(f"    {o['where']:6} {o['size']:9} tabs {len(o['tabs'])}: {dict(tot)}" + (f"; e.g. {o['worst'][:2]}" if o["worst"] else ""))
        if "TP" in by:
            print("  TP (IR-RL-5, IS-D6): controls put partly under the tabs and pressed; what moved; reached again by keyboard")
            for o in sorted(by["TP"], key=lambda o: (size_key(o["size"]), o["how"])):
                moved = [(s["id"], s["movedBy"]) for s in o["seen"] if s["movedBy"] != 0]
                back = collections.Counter(str(s["back"]) if s["back"] is None or not str(s["back"]).startswith("focus on") else "focus went elsewhere" for s in o["seen"])
                print(f"    {o['size']:9} {o['how']:5} {len(o['seen'])} controls pressed; the panel moved for {moved or 'none'}; then by keyboard: {dict(back)}")
        f = failed(d, label)
        if f:
            print(f"  did not pass ({len(f)}):")
            for x in f: print("    ", x)
        print()

main()
