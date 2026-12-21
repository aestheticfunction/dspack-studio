#!/usr/bin/env python3
"""Interaction-readiness corrections review: what this review's additional probes observed, as tables.
Usage: tr-summary.py <title> <observations.jsonl> [more.jsonl ...]
Reads the lines written by zz-review-tr.spec.ts (F1, F2, X1, J1, PB, PF, M1, M2), zz-review-tr-pointer.spec.ts
(INV, MP, MT, MC), zz-review-tr-short.spec.ts (J2) and zz-review-tr-label.spec.ts (ML, MF, MS). A block identical at both A2UI versions is printed once."""
import json, sys
from collections import defaultdict
title = sys.argv[1]
rows = [json.loads(l) for f in sys.argv[2:] for l in open(f) if l.strip()]
order = ["320x568", "360x800", "390x844", "768x1024", "568x320", "640x340", "667x375", "800x360", "844x390", "1024x768", "1440x900"]
key = lambda r: (order.index(r["size"]) if r.get("size") in order else 99, r.get("v", ""))
of = lambda p: sorted((r for r in rows if r["p"] == p), key=key)
print(f"{title}\n{'=' * len(title)}\n")

def both(p, fmt):
    """Print fmt(r) per size; say when the two versions differ."""
    by = defaultdict(dict)
    for r in of(p): by[r.get("size", "")][r["v"]] = fmt(r)
    for size, d in by.items():
        vs = sorted(d)
        if len(vs) == 2 and d[vs[0]] == d[vs[1]]: print(f"  {size:9} A2UI 0.9.1 and 1.0, identical:\n{d[vs[0]]}")
        else:
            for v in vs: print(f"  {size:9} A2UI {v}:\n{d[v]}")

if of("F1"):
    print("F1: one Tab into each multi-line field from every whole-pixel panel position at which the control before it can be\n    tapped and the field's foot is within 10 px above the bar's top, or below it. gap = the bar's top less the field's\n    foot after the Tab (negative: the field's foot is under the bar).")
    def f(r):
        out = []
        for name, o in r["out"].items():
            out.append(f"      {name}: positions {o['positions']} ({o['from']} to {o['to']} px); moved by the correction {o['movedCases']}; not clear by this review's measure (more than 0.5 px or a sampled point covered) {o['notClear']}; under the tabs {o['underTabs']}; smallest gap {o['minGap']} px; gap under 8 px at {o['gapUnder8']} positions; guidance not wholly shown at {o['hintNotShown']}")
            if o["gapUnder8List"]: out.append("         gap under 8 px (position: gap before the Tab -> after; moved; guidance shown): " + "; ".join(f"{x['at']}: {x['before']} -> {x['gap']}; {x['moved']}; {x['hint']}" for x in o["gapUnder8List"]))
            if o["hintNotShownList"]: out.append("         GUIDANCE NOT SHOWN (position: gap; fraction shown; fits between the tabs and the bar): " + "; ".join(f"{x['at']}: {x['gap']} px; {x['hint']}; {x['fits']}" for x in o["hintNotShownList"]))
            if o["notClearExamples"]: out.append(f"         not clear: {o['notClearExamples']}")
        return "\n".join(out)
    both("F1", f); print()
if of("F2"):
    print("F2: the same at a device pixel ratio of 3, positions a third of a pixel apart asked for, only where the field's foot is\n    within 2 px of the bar's top. (position: gap before -> after; moved; guidance shown)")
    def f(r):
        out = []
        for name, o in r["out"].items():
            out.append(f"      {name}: {o['positions']} positions: " + "; ".join(f"{a['at']}: {a['before']} -> {a['gap']}; {a['moved']}; {a['hint']}" for a in o["all"]))
        return "\n".join(out)
    both("F2", f); print()
if of("X1"):
    print("X1: state-description-input at 390x844 (device pixel ratio 2), where the browser leaves it less than 8 px above the bar")
    def f(r):
        out = [f"      positions {r['positions']}; left less than 8 px above the bar and clear by this review's measure: {r['tight']}: " + ", ".join(f"{g['at']}: {g['gap']}" for g in r["gaps"]),
               f"      not focused: outline {r['unfocused']['outline']}; bottom border {r['unfocused']['borderBottom']}; box-shadow {r['unfocused']['boxShadow']}"]
        for x in r["rows"]:
            out.append(f"      from {x['at']}: field {x['box'][0]}..{x['box'][1]}, bar from {x['barTop']}, gap {x['gap']} px, moved {x['moved']}; focused: outline {x['focused']['outline']}; bottom border {x['focused']['borderBottom']}; :focus-visible {x['focused']['focusVisible']}")
            out.append(f"         so the outline's lower side is drawn from {round(x['box'][1] + 2, 2)} to {round(x['box'][1] + 4, 2)} px: {'wholly' if x['box'][1] + 2 >= x['barTop'] else 'partly' if x['box'][1] + 4 > x['barTop'] else 'not'} under the bar")
        return "\n".join(out)
    both("X1", f); print()
for p, what in (("PB", "one Shift+Tab"), ("PF", "one Tab")):
    if of(p):
        print(f"{p}: from every wheel position 40 px apart, and from every control shown clear there, {what}: where focus lands")
        both(p, lambda r: f"      pairs {r['pairs']}; not clear {r['notClear']}; under a sticky bar {r['underBar']}; by landing: {r['by']}" + (f"\n         examples under the bar or with guidance not shown: {r['examples'][:4]}" if r["examples"] else "")); print()
if of("J1"):
    print("J1 (IR-RL-8): the Examples tab's JSON field, reached by Tab from the control before it at every twentieth panel position at\n    which that control can be tapped; then Control+End")
    both("J1", lambda r: f"      field {r['geometry']['fieldHeight']} px; room between the tabs and {r['geometry']['bar']} {round(r['geometry']['room'], 2)} px ({round(r['geometry']['roomLess8'], 2)} less the 8 px); described by {r['geometry']['describedby']}; before it: {r['before']}\n      positions {r['positions']}; reached {r['reached']}: clear {r['reachedClear']}, under the bar {r['reachedUnderBar']}, under the tabs {r['reachedUnderTabs']}; least shown {r['minShownReached']}; after Control+End: last line shown {r['atEndLastLineShown']}, under the tabs {r['atEndUnderTabs']}, under the bar {r['atEndUnderBar']}"); print()
if of("J2"):
    print("J2 (IR-RL-8): the JSON field with twelve lines at short viewports, reached by Tab; then Control+End; then a character typed")
    def f(r):
        out = [f"      layout {r['layout']}; bar {r['bar']}; field {r['fieldHeight']} px; room between the tabs and the bar {r['room']} px; before it: {r['before']}",
               f"      positions {r['positions']}; reached {r['reached']}: top not under the tabs {r['reachedTopKept']}, first line shown {r['reachedFirstLineShown']}, foot under the bar {r['reachedUnderBar']} (by {r['reachedUnderBarPx']} px)",
               f"      after Control+End: last line shown {r['atEndLastLineShown']}; field's top under the tabs {r['atEndUnderTabs']}; foot under the bar {r['atEndUnderBar']}. After a character typed: last line shown {r['typedLastLineShown']}"]
        for e in r["examples"][:2]: out.append(f"         from {e['at']}: reached {e['reached']}\n            at the end {e['atEnd']}")
        return "\n".join(out)
    both("J2", f); print()
if of("INV"):
    r = of("INV")[0]
    print(f"INV: the Design tab with the new-field form open: {r['controls']} controls; with guidance (aria-describedby) shown in the panel: {len(r['withGuidance'])}")
    for x in r["withGuidance"]: print(f"      {x['id']:28} {x['tag'].lower():9} {x['type']:9} guidance below it: {x['below']}  \"{x['guidance']}\"")
    print()
def pointer(p, head):
    if not of(p): return
    print(head)
    def f(r):
        out = []
        for x in r["rows"]:
            if "case" in x:
                t = "" if x["toggled"] is None else f"; toggled {x['toggled']}"
                out.append(f"      {x['target']:19} {x['how']:5} {x['case'][:78]:78} delivered {x['delivered']} of {x['placed']}{t}; panel moved {sorted(set(x['panelMoved']))}; click went to {x['deliveredTo']}" + (f"  ({x['note']})" if x.get("note") else ""))
            elif "placed" in x:
                out.append(f"      {x['target'][:44]:44} delivered {x['delivered']} of {x['placed']}; panel moved {sorted(set(x['panelMoved']))}; click went to {x['deliveredTo']}" + (f"  ({x['why']})" if x.get("why") and not x["placed"] else ""))
            else:
                out.append(f"      {x['id']:19} {x.get('how', 'tap'):7} {x['label'][:66]:66} delivered {x['delivered']}; panel moved {x['panelMoved']}; toggled {x.get('toggled')}; click went to {x['clicks']}")
        return "\n".join(out)
    both(p, f); print()
pointer("MP", "MP: a control pressed with the mouse. held = button down, three frames and 80 ms, button up; quick = down, up at once. 'delivered' = a click event reached the control.")
pointer("MT", "MT: the same cases tapped (touch)")
pointer("MC", "MC: a wide layout with withdraw-confirm open: a control 14 px above the confirmation at the foot, pressed 3 px above it, held (clicks recorded and swallowed)")
pointer("M1", "M1 (the first form of the pointer probe; its 'instant' timing has a protocol call between press and release, so a frame may pass: see MP)")
pointer("M2", "M2 (first form): tapped")
if of("ML"):
    print("ML (zz-review-tr-label.spec.ts): the checkbox's LABEL pressed with the mouse, held")
    both("ML", lambda r: "\n".join(f"      {x['case']}: placed {x['placed']} of {x['n']}; click on the label {x['clickOnLabel']}; checkbox toggled {x['toggled']}; panel moved {sorted(set(x['panelMoved']))}; click went to {x['deliveredTo']}" + (f"  ({x['note']})" if x.get("note") else "") for x in r["rows"])); print()
if of("MF"):
    print("MF (zz-review-tr-label.spec.ts): a text field with its hint under the bar pressed with the mouse, held, then one character typed")
    both("MF", lambda r: "\n".join(f"      {x['case']}: placed {x['placed']} of {x['n']}; has focus {x['focused']}; took the character {x['typed']}; click event on the field {x['clickOnField']}; panel moved {sorted(set(x['panelMoved']))}" + (f"  ({x['note']})" if x.get("note") else "") for x in r["rows"])); print()
if of("MS"):
    print("MS (zz-review-tr-label.spec.ts): the select pressed with the mouse, held; 300 ms after the release")
    both("MS", lambda r: "\n".join(f"      {x['case']}: placed {x['placed']} of {x['n']}; list open {x['open'] if x['openKnown'] else 'not readable'}; click event on the select {x['clickOnSelect']}; has focus {x['focused']}; panel moved {sorted(set(x['panelMoved']))}" + (f"  ({x['note']})" if x.get("note") else "") for x in r["rows"])); print()
