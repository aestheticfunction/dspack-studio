#!/usr/bin/env python3
"""Interaction-readiness second corrections review: a summary of zz-review-tr3.spec.ts's observations.
Usage: tr3-summary.py <title> <observations.jsonl> [more.jsonl ...]"""
import collections, re, json, sys
title, files = sys.argv[1], sys.argv[2:]
obs = [json.loads(l) for f in files for l in open(f) if l.strip()]
print(title); print("=" * len(title)); print()
C = collections.Counter
def short(plan): return plan.split(";")[0] if not plan.startswith("b") else plan.replace(" of it above the bar; pressed", ",").replace("above the bar", "above")
# ---------------------------------------------------------------------------------------------------- S
S = [o for o in obs if o["p"] == "S"]
if S:
    print("S. The inventory: one held press of the mouse on each control placed against the bar, the click swallowed")
    print("-" * 100)
    for o in sorted(S, key=lambda o: (o["v"], o["size"])):
        rows = [r for r in o["rows"] if r.get("placed")]
        if not rows and all((r.get("why") or "").startswith("the control or the bar is gone") or r["plan"].startswith("not pressed") for r in o["rows"]):
            print(f'\nA2UI {o["v"]}, {o["size"]}: NO BAR at the inspector\'s foot at this size ({len({(r["tab"], r["control"]) for r in o["rows"]})} controls listed, none can be placed against one)')
            continue
        made = o.get("fuller")
        print(f'\nA2UI {o["v"]}, {o["size"]}: composition {"as converted" if not made else "made fuller: " + json.dumps(made["counts"]) + (" ERRORS " + "; ".join(made["errors"]) if made["errors"] else "")}')
        print("  tabs: " + ", ".join(f'{t["tab"]} {"%d controls" % t["controls"] if t["shown"] else "not shown"}' for t in o["tabs"]))
        ctl = {(r["tab"], r["control"]) for r in o["rows"]}
        print(f'  controls listed {len(ctl)}; placements pressed {len(rows)}, on {len({(r["tab"], r["control"]) for r in rows})} controls')
        down = [r for r in rows if abs(r["movedWhileDown"]) > 0.5]
        print(f'  the panel moved WHILE THE BUTTON WAS DOWN in {len(down)} of {len(rows)}' + ("".join(f'\n     {r["tab"]} {r["control"]} ({r["plan"]}): {r["movedWhileDown"]} px' for r in down)))
        notto = [r for r in rows if not r["clickOnPressed"]]
        print(f'  the click went to something other than the pressed control in {len(notto)} of {len(rows)}' + ("".join(f'\n     {r["tab"]} {r["control"]} ({r["plan"]}): {r["clickTo"]}' for r in notto)))
        moved = [r for r in rows if abs(r["movedAfter"]) > 0.5]
        print(f'  the panel moved after the release in {len(moved)} of {len(rows)}: {min([r["movedAfter"] for r in moved], default=0)} to {max([r["movedAfter"] for r in moved], default=0)} px')
        print("  what then stands under the pointer (what a second press at the same place would land on), by placement:")
        for k, n in sorted(C(r["then"] for r in rows).items(), key=lambda kv: -kv[1]): print(f'     {n:4}  {k}')
        print("  every placement after which the pointer is over ANOTHER control or another control's label:")
        seen = collections.OrderedDict()
        for r in rows:
            if r["then"].startswith("another"):
                seen.setdefault((r["tab"], r["control"], r["then"], r["thenControl"]), []).append(r)
        for (tab, c, then, tc), rs in seen.items():
            print(f'     {tab:8} {c:38} -> {then}: {tc}   [{len(rs)} placement(s); moved {min(r["movedAfter"] for r in rs)} to {max(r["movedAfter"] for r in rs)} px]')
        if not seen: print("     none")
        np = collections.OrderedDict()
        for r in o["rows"]:
            if not r.get("placed"):
                why = r["plan"] if r["plan"].startswith("not pressed") else "not placeable there"
                np.setdefault(why, set()).add(f'{r["tab"]}:{r["control"]}')
        print("  not pressed:")
        for why, cs in np.items(): print(f'     {why}: {", ".join(sorted(cs))}')
    print()
# ---------------------------------------------------------------------------------------------------- K
K = [o for o in obs if o["p"] == "K"]
if K:
    print("K. A select partly under the bar, pressed once with the mouse: who moves the panel, and when")
    print("-" * 100)
    for o in sorted(K, key=lambda o: (o["v"], o["size"], o["select"], o["visible"])):
        if not o["placed"]: print(f'A2UI {o["v"]} {o["size"]} {o["select"]} {o["visible"]} px above: not placed'); continue
        d, u = o["whileDown"], o["afterUp"]
        print(f'A2UI {o["v"]} {o["size"]} {o["select"]}, {o["visible"]} px above the bar:')
        print(f'     while the button is down: panel moved {d["moved"]} px; writes of scrollTop by script: {d["scriptWrites"] or "none"}; events: {", ".join(d["order"])}')
        print(f'     after the release: moved {u["moved"]} px in all; writes by script: {u["scriptWrites"] or "none"}; events: {", ".join(u["order"])}; the select ends {round(u["barTop"] - u["bottom"], 2)} px above the bar, focused {u["focused"]}')
    print()
# ---------------------------------------------------------------------------------------------------- W
W = [o for o in obs if o["p"] == "W"]
if W:
    print("W. The band: a control partly under the bar pressed N px above the bar's top (click swallowed); what the pointer is over once the panel has moved")
    print("-" * 100)
    for o in sorted(W, key=lambda o: (o["v"], o["size"])):
        print(f'\nA2UI {o["v"]}, {o["size"]}')
        by = collections.OrderedDict()
        for r in o["rows"]:
            if r.get("placed"): by.setdefault((r["control"], r["visible"], r["height"]), []).append(r)
        for (c, vis, h), rs in by.items():
            print(f'  {c} ({h} px high, {vis} px of it above the bar): moved while down {max(abs(r["movedWhileDown"]) for r in rs)} px at most; after the release {min(r["movedAfter"] for r in rs)} to {max(r["movedAfter"] for r in rs)} px')
            run, last = [], None
            for r in rs:
                what = r["then"] + (f' ({r["thenControl"]})' if r["thenControl"] else "")
                if what != last: run.append([what, [r["above"]]]); last = what
                else: run[-1][1].append(r["above"])
            for what, ab in run: print(f'       pressed {ab[0]}{" to %d" % ab[-1] if len(ab) > 1 else ""} px above the bar -> {what}')
    print()
# ------------------------------------------------------------------------------------------------ D, DT
def outcome(r):
    out = outcome_(r)
    f, s, b = r["first"], r["second"], r["before"]
    # Whatever else happened: is a state or a data field gone at the end of the trial (before the probe tidies up)?
    # (Not read where the first click replaced the panel with an element's own inspector: the lists are then not shown.)
    if f.get("elementInspector"): return out
    if len((s.get("stateOrder") or "").split(",")) < len((b.get("stateOrder") or "").split(",")) and "REMOVED" not in out: out += "; A STATE IS REMOVED"
    if s.get("fields") is not None and b.get("fields") is not None and s["fields"] < b["fields"] and "REMOVED" not in out: out += "; A DATA FIELD IS REMOVED"
    return out
def outcome_(r):
    f, s = r["first"], r["second"]
    t = r["target"].replace("label of ", "")
    c2 = [c for c in s["clicks"]]
    first_ok = t in f["clicks"]
    if not first_ok and r["target"] == "state-later" and (r["before"].get("stateOrder") or "").split(",")[-1] == (r["before"].get("stateOn") or "").replace("state-row-", ""):
        return "not a trial: Later was disabled (an earlier trial had already moved the state to the last place)"
    if not first_ok: return "FIRST CLICK NOT DELIVERED to the control"
    if f.get("elementInspector"): return "the first click opened the element's own inspector (the panel is replaced); second: " + (", ".join(c2) or "no click")
    land = r["secondLandsOn"]
    if land in ("the same control", "the same control's label"):
        return "second delivered to the same control" if t in c2 else f"second on the same control but delivered to {c2}"
    if land == "the control is gone": return "the first click took the control away (as it is meant to); second on what replaced it: " + (", ".join(c2) or "no click")
    if land == "nothing that acts": return "second LOST: lands on nothing that acts" + (f" (the first click opened {f.get('open')}; still open: {s.get('open') or 'nothing'})" if f.get("open") else "")
    if land in ("the same control", "the same control's label") and f.get("open"): return f"the first click opened {f.get('open')}; second delivered to the same control: " + (f"now open: {s.get('open') or 'nothing'}")
    if land == "another control's label" and f.get("open"): return f"the first click opened {f.get('open')}, which took focus and the panel moved {f.get('moved')} px; second on another control's label ({r['secondControl']}): focus to {s['focusOn']}; still open: {s.get('open') or 'nothing'}"
    if land == "another control's label": return f"second on ANOTHER CONTROL'S LABEL ({r['secondControl']}): focus to {s['focusOn']}"
    if land == "another control" and ("confirm" in (r["secondControl"] or "") or "Remove it" in (r["secondControl"] or "") or "Keep" in (r["secondControl"] or "") or "keep" in (r["secondControl"] or "")):
        lost = []
        if len((s.get("stateOrder") or "").split(",")) < len((r["before"].get("stateOrder") or "").split(",")): lost.append("A STATE IS REMOVED")
        if s.get("fields") is not None and r["before"].get("fields") is not None and s["fields"] < r["before"]["fields"]: lost.append("A DATA FIELD IS REMOVED")
        return f"second lands in the confirmation the first click opened, on {r['secondControl']}: clicks {c2}" + ("; " + "; ".join(lost) if lost else "; nothing removed")
    if land == "another control" and f.get("open"): return f"the first click opened {f.get('open')}, which took focus and the panel moved {f.get('moved')} px; second on another control ({r['secondControl']}): focus to {s['focusOn']}; still open: {s.get('open') or 'nothing'}"
    if land == "another control": return f"second ACTIVATES ANOTHER CONTROL ({r['secondControl']})" + (f"; state shown {(f.get('stateOn') or '').replace('state-row-', '')} -> {(s.get('stateOn') or '').replace('state-row-', '')}" if "state-row" in (r['secondControl'] or "") else "") + (f"; pending edit applied: {s.get('applyOff')}; said: {s.get('notice')!r}" if "apply" in (r['secondControl'] or "") else "")
    return f"second on {land} ({r['secondControl']})"
for part, label in (("D", "D. Real repeated presses with the mouse"), ("DT", "DT. Real repeated taps (touch context)")):
    P = [o for o in obs if o["p"] == part]
    if not P: continue
    print(label + ": the same point pressed twice; what the second press did"); print("-" * 100)
    table = collections.OrderedDict()
    for o in P:
        for r in o["trials"]:
            key = (r["target"], short(r["plan"]), r["gap"])
            cell = table.setdefault(key, C())
            cell[(o["v"], o["size"], outcome(r) if r["placed"] else "not placed: " + r["why"][:70])] += 1
    sizes = sorted({(o["v"], o["size"]) for o in P})
    print("runs: " + "; ".join(f'A2UI {v} {s} (n={[o["n"] for o in P if o["v"] == v and o["size"] == s][0]})' for v, s in sizes)); print()
    last = None
    for (target, plan, gap), cell in table.items():
        if (target, plan) != last: print(f'\n{target} | {plan}'); last = (target, plan)
        by = collections.OrderedDict()
        for (v, s, out), n in cell.items(): by.setdefault(out, []).append(f'{v} {s} x{n}')
        for out, where in by.items(): print(f'   {gap:5} ms: {out}   [{len(where)} of {len(sizes)} runs: {", ".join(where) if len(where) < len(sizes) else "all"}]')
    # the moves during the first press are not in D (the press is real); the first click's delivery is
    tot = sum(1 for o in P for r in o["trials"] if r["placed"]); fd = sum(1 for o in P for r in o["trials"] if r["placed"] and r["target"].replace("label of ", "") in r["first"]["clicks"])
    print(f'\nfirst clicks delivered to the pressed control: {fd} of {tot} placed trials')
    oc = C(re.sub(r"moved [-0-9.]+ px", "moved", outcome(r)).split(" (")[0].split(":")[0] for o in P for r in o["trials"] if r["placed"])
    gone = sum(1 for o in P for r in o["trials"] if r["placed"] and "REMOVED" in outcome(r))
    print(f'trials at whose end a state or a data field was removed: {gone} of {tot}')
    print(f'trials after which the probe had to bring a state or a data field back with Undo: {sum(1 for o in P for r in o["trials"] if r["placed"] and (r.get("tidied") or {}).get("undone"))} of {tot}')
    for k, n in oc.most_common(): print(f'   {n:5}  {k}')
    print()
# ---------------------------------------------------------------------------------------------------- C
for part, label in (("C", "the mouse"), ("CT", "a tap")):
    Cc = [o for o in obs if o["p"] == part]
    if not Cc: continue
    print(f"{part}. The confirmations: Remove pressed once with {label} at every place it can stand against the bar; where the removing button then stands"); print("-" * 100)
    print("   'apart' is the distance between the box that was pressed (as it stood, the part a pointer can reach) and the removing button's")
    print("   box once the panel has settled; the two SHARE area only where both distances are 0, and only there can a second press at the")
    print("   same point reach the removing button. No second press is made in this part.\n")
    total = shared = 0
    for o in sorted(Cc, key=lambda o: (o["v"], [int(x) for x in o["size"].split("x")][::-1])):
        print(f'A2UI {o["v"]}, {o["size"]}   (states at the end {o.get("statesAtTheEnd")}; data fields {o.get("fieldsAtTheEnd")})')
        for c in o["out"]:
            rows = [r for r in c["rows"] if r.get("placed")]
            notp = [r.get("why") for r in c["rows"] if not r.get("placed")]
            if not rows: print(f'  {c["case"]}: not placed ({", ".join(map(str, notp)) or "never pressable"})'); continue
            op = [r for r in rows if r["opened"]]
            if not op: print(f'  {c["case"]}: pressed at {len(rows)} places; no confirmation opened'); continue
            total += len(op)
            sh = [r for r in op if r["shares"]]
            shared += len(sh)
            mv = [r["moved"] for r in op]
            texts = sorted({r["dangerText"] for r in op if r["dangerText"]})
            print(f'  {c["case"]}: pressed at {len(rows)} places; the confirmation opened in {len(op)}; focus then on {sorted({str(r["focusOn"]) for r in op})}; scroll padding {sorted({str(r.get("padding")) for r in op})}; the panel then moved {min(mv)} to {max(mv)} px (0 px in {sum(1 for m in mv if abs(m) < 0.5)})')
            print(f'       the removing button {texts}: in reach of a pointer in {sum(1 for r in op if r["dangerShown"])} of {len(op)}; apart sideways {min(r["apartX"] for r in op)} to {max(r["apartX"] for r in op)} px, apart up-and-down {min(r["apartY"] for r in op)} to {max(r["apartY"] for r in op)} px')
            under = C((r["underThePoint"] + (f' ({r["underControl"]})' if r["underControl"] else "")) for r in op)
            print("       under the middle of the pressed box, afterwards: " + "; ".join(f"{k} x{n}" for k, n in under.most_common()))
            if sh:
                cl = [r["pos"]["clear"] if r["pos"]["visible"] is None else -r["pos"]["visible"] for r in sh]
                w = [r["shares"][2] - r["shares"][0] for r in sh]; h = [r["shares"][3] - r["shares"][1] for r in sh]
                print(f'       THE REMOVING BUTTON SHARES AREA with the pressed box at {len(sh)} of {len(op)} places: Remove standing {min(cl)} to {max(cl)} px clear above the bar; the shared area {min(w):.0f} to {max(w):.0f} px wide, {min(h):.0f} to {max(h):.0f} px high; the panel moved {min(r["moved"] for r in sh)} to {max(r["moved"] for r in sh)} px')
            else: print(f'       places where the removing button shares area with the pressed box: 0 of {len(op)}')
        print()
    print(f'in all: {total} presses that opened a confirmation; the removing button shared area with the pressed box in {shared}\n')
for part, label in (("CX", "the mouse"), ("CXT", "taps")):
    X = [o for o in obs if o["p"] == part]
    if not X: continue
    print(f"{part}. The double press for real, with {label}: Remove… pressed twice at one point where the removing button comes under it"); print("-" * 100)
    for o in sorted(X, key=lambda o: (o["v"], [int(x) for x in o["size"].split("x")][::-1], o["gap"])):
        if not o["found"]: print(f'A2UI {o["v"]}, {o["size"]}, {o["gap"]} ms: no place found where the removing button shares area with Remove…: nothing pressed twice'); continue
        print(f'A2UI {o["v"]}, {o["size"]}, {o["gap"]} ms: state {o["state"]}, Remove… {o["pos"]["clear"]} px clear of the bar, pressed twice at {o["at"]}: clicks delivered to {o["clicks"]}; ' + (f'THE STATE IS REMOVED ({o["statesBefore"]} -> {o["statesAfter"]}); said {o["said"]!r}; Undo afterwards: {"not available" if o["undo"].get("unavailable") else "available"} ({o["undo"].get("title")})' if o["removed"] else f'nothing removed ({o["statesAfter"]})'))
    print(f'\ntrials {len(X)}; with a place to press {sum(1 for o in X if o["found"])}; a state removed in {sum(1 for o in X if o.get("removed"))}\n')
# ---------------------------------------------------------------------------------------------------- R
R = [o for o in obs if o["p"] == "R"]
if R:
    print("R. Ordinary repeated use: the first press as placed, then four more aimed at the control's centre where it now stands"); print("-" * 100)
    table = collections.OrderedDict()
    for o in R:
        for r in o["rows"]:
            key = (r["control"], short(r["plan"]))
            if not r["placed"]: out = "not placed"
            else:
                ps = [p for p in r["presses"] if "delivered" in p]
                out = "; ".join(f'press {p["press"]}: {"delivered" if p["delivered"] else "NOT delivered " + str(p["clicks"])}, panel then moved {p["panelMovedAfter"]} px' for p in ps) + "".join(f'; {p["note"]}' for p in r["presses"] if "note" in p)
            table.setdefault(key, C())[(o["v"], o["size"], out)] += 1
    sizes = sorted({(o["v"], o["size"]) for o in R})
    print("runs: " + "; ".join(f'A2UI {v} {s}' for v, s in sizes))
    for (control, plan), cell in table.items():
        print(f'\n{control} | {plan}')
        by = collections.OrderedDict()
        for (v, s, out), n in cell.items(): by.setdefault(out, []).append(f'{v} {s} x{n}')
        for out, where in by.items(): print(f'   {out}   [{", ".join(where) if len(where) < len(sizes) else "all runs"}]')
    print()
# ---------------------------------------------------------------------------------------------------- T
T = [o for o in obs if o["p"] == "T"]
if T:
    print("T. Text selection: a double click, a triple click and a dragged press at the same point of the field's first line"); print("-" * 100)
    table = collections.OrderedDict()
    for o in T:
        for r in o["rows"]:
            key = (r["field"], r["plan"], r["gesture"])
            if not r["placed"]: out = "not placed: " + r["why"][:60]
            else: out = f'selected {r["selected"]!r} in the field; focus {"in the field" if r["focused"] else "on " + str(r["focusOn"])}; panel moved {r["moved"]} px' + (f' ({r["movedAfterFirst"]} after the first click; second lands on {r["secondLandsOn"]})' if r.get("movedAfterFirst") is not None else "") + (f'; page selection {r["pageSelection"]!r}' if r.get("pageSelection") and not r["selected"] else "")
            table.setdefault(key, C())[(o["v"], o["size"], out)] += 1
    sizes = sorted({(o["v"], o["size"]) for o in T})
    print("runs: " + "; ".join(f'A2UI {v} {s}' for v, s in sizes))
    last = None
    for (field, plan, gesture), cell in table.items():
        if (field, plan) != last: print(f'\n{field} | {plan}'); last = (field, plan)
        by = collections.OrderedDict()
        for (v, s, out), n in cell.items(): by.setdefault(out, []).append(f'{v} {s} x{n}')
        for out, where in by.items(): print(f'   {gesture:7}: {out}   [{", ".join(where) if len(where) < len(sizes) else "all runs"}]')
    print()
# ---------------------------------------------------------------------------------------------------- TD
TD = [o for o in obs if o["p"] == "TD"]
if TD:
    print("TD. A dragged press along a field's first line (120 px), read at each stage"); print("-" * 100)
    table = collections.OrderedDict()
    def st(d): return f'{d["selected"]!r}{"" if d["focused"] else " (focus on " + str(d["focusOn"]) + ")"}, panel moved {d["moved"]} px'
    for o in TD:
        for r in o["rows"]:
            key = (r["field"], r["plan"])
            if not r["placed"]: out = "not placed: " + r["why"][:60]
            else: out = f'while down: {st(r["down"])} | end of the drag: {st(r["dragged"])} | at the release: {st(r["up"])} | six frames later: {st(r["after"])}'
            table.setdefault(key, C())[(o["v"], o["size"], out)] += 1
    sizes = sorted({(o["v"], o["size"]) for o in TD})
    print("runs: " + "; ".join(f'A2UI {v} {s}' for v, s in sizes))
    for (field, plan), cell in table.items():
        print(f'\n{field} | {plan}')
        by = collections.OrderedDict()
        for (v, s2, out), n in cell.items(): by.setdefault(out, []).append(f'{v} {s2} x{n}')
        for out, where in by.items(): print(f'   {out}   [{", ".join(where) if len(where) < len(sizes) else "all runs"}]')
    print()
# ---------------------------------------------------------------------------------------------------- U
U = [o for o in obs if o["p"].startswith("U")]
if U:
    print("U. The press's bookkeeping"); print("-" * 100)
    for o in sorted(U, key=lambda o: (o["p"], o["v"])):
        print(json.dumps(o, sort_keys=True))
