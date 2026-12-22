#!/usr/bin/env python3
"""Interaction-readiness review: what this review's probe (zz-review-ir.spec.ts) observed, as tables.
Usage: probe-summary.py <label> <observations.jsonl> [more.jsonl ...]"""
import json, re, sys
from collections import Counter, defaultdict
label = sys.argv[1]
rows = [json.loads(l) for f in sys.argv[2:] for l in open(f) if l.strip()]
of = lambda p: sorted((r for r in rows if r["p"] == p), key=lambda r: (r.get("v", ""), str(r.get("size", "")), str(r.get("which", "")), str(r.get("ref", ""))))
order = ["320x568", "360x800", "390x844", "768x1024", "800x360", "844x390", "1024x768", "1440x900"]
bysize = lambda r: (r.get("v", ""), r.get("which", ""), order.index(r["size"]) if r.get("size") in order else 99)
short = lambda s, n=70: (s if len(s) <= n else s[: n - 1] + "…") if isinstance(s, str) else s
print(f"{label}\n{'=' * len(label)}\n")

if of("Q1-a4"):
    print("Q1, the A4 review's path (new field's name, Tab x3 to \"Always supplied\", Space)\n  A2UI  size      reached: verdict, box, sheet-next top, hint ends | after Space: verdict, box, hint ends")
    for r in sorted(of("Q1-a4"), key=bysize):
        a, b = r["reached"], r["spaced"]
        f = lambda x: "focus lost" if not x else f"{x['verdict']}, {round(x['box'][0])}..{round(x['box'][1])}, bar {round(x['bars'][0]['top']) if x['bars'] else '-'}, hint {', '.join(str(round(h['bottom'])) + ('' if h['shown'] >= 0.995 else ' (shown ' + format(h['shown'], '.2f') + ')') for h in x['hints']) or '-'}"
        print(f"  {r['v']:5} {r['size']:9} {f(a)} | {f(b)}")
    print()
if of("Q1"):
    print("Q1, the inspector with the new-field form open: every stop by Tab (70) and by Shift+Tab (90)\n  A2UI  size      layout bars | forwards by verdict | backwards by verdict")
    for r in sorted(of("Q1"), key=bysize):
        print(f"  {r['v']:5} {r['size']:9} {r['layout']} {r['bars']} | {r['forward']['by']} | {r['backward']['by']}")
    print("\n  Stops not clear, distinct (size: direction control verdict shown-fraction box x times), A2UI 0.9.1 and where 1.0 differs:")
    seen = {}
    for r in sorted(of("Q1"), key=bysize):
        for d in ("forward", "backward"):
            c = Counter((x["id"], x["verdict"], x["shown"], tuple(x["box"])) for x in r[d]["not"])
            key = (r["size"], d)
            text = "; ".join(f"{i} {v} {s} {list(b)} x{n}" for (i, v, s, b), n in sorted(c.items()))
            hints = Counter((x["id"], x["hint"], x["shown"]) for x in r[d]["hintsUnder"])
            if hints: text += " | guidance not wholly shown: " + "; ".join(f"{i}'s {h} shown {s} x{n}" for (i, h, s), n in sorted(hints.items()))
            if r["v"] == "0.9.1": seen[key] = text
            if text and (r["v"] == "0.9.1" or seen.get(key) != text): print(f"    {r['v']} {r['size']} {d}: {text}")
    print(f"  horizontal overflow at any size: {any(r['overflow'] for r in of('Q1'))}\n")
if of("Q2"):
    print("Q2, a confirmation open in the Sample: every stop by Tab both ways (80 each), and Tab from every wheel position\n  A2UI  bar      size      sticky/in inspector/height | forwards | backwards | wheel positions, stops, not clear | bar top less tabs bottom with focus in the bar (min)")
    for r in sorted(of("Q2"), key=bysize):
        gaps = [x["barTop"] - x["tabsBottom"] for x in r["inBar"] if x["tabsBottom"] is not None]
        w = r["wheel"]
        print(f"  {r['v']:5} {r['which']:8} {r['size']:9} {r['where']['position']}/{r['where']['inInspector']}/{round(r['where']['height'])} | {r['forward']['by']} | {r['backward']['by']} | {w['positions']}, {w['stops']}, {len(w['notClear'])} | {min(gaps) if gaps else '-'}")
    print("\n  Stops not clear, distinct:")
    for r in sorted(of("Q2"), key=bysize):
        c = Counter((d, x["id"], x["verdict"], x["shown"]) for d in ("forward", "backward") for x in r[d]["not"])
        c2 = Counter(("wheel", x["id"], x["verdict"], "") for x in r["wheel"]["notClear"])
        if c or c2: print(f"    {r['v']} {r['which']} {r['size']}: " + "; ".join(f"{d} {i} {v} {s} x{n}" for (d, i, v, s), n in sorted({**c, **c2}.items())))
    print()
for r in of("Q3"):
    print(f"Q3, promote-confirm (A2UI {r['v']})")
    for o in r["out"]:
        print(f"  {o['size']}: {o['where']}; scroller {o.get('scroller')}")
        print(f"     its own controls, points hit of 9: {[(s['id'], s['self']) for s in o['stops']]}; the dialog by Tab {o.get('forward')}; by Shift+Tab {o.get('backward')}")
    print()
for r in of("Q4"):
    print(f"Q4, layout changes in one page (A2UI {r['v']}): " + "; ".join(f"{s['size']} padding '{s['padding']}' bar {s['bar']}" for s in r["seen"]) + f" | then the A4 path: {r['a4'] and r['a4']['verdict']}")
if of("Q4"): print()
if of("Q5"):
    print("Q5, the pairwise search: from every wheel position (40 px apart) and every control shown clear there, one Tab\n  A2UI  size      pairs  landed not clear, by control, element and verdict")
    for r in sorted(of("Q5"), key=bysize):
        print(f"  {r['v']:5} {r['size']:9} {r['pairs']:5}  {r['notClear']}: {r['by']}")
        for e in r["examples"][:6]: print(f"        e.g. panel at {e['at']}: {e['from']} -> {e['to']} ({e['kind']}) {e['verdict']}, shown {e['shown']}, box {e['box']}, bar top {e['barTop']}, guidance shown {e['hint']}")
    print()
CHECK = "Composer couldn’t check for unfinished restores"
def said(o):
    a = o.get("alert")
    return f"status {short(o['status'], 46)!r} busy={o['busy']} quiet={o.get('quiet')} | alert {('CHECK-STOPPED' if a and a.startswith(CHECK) else short(a, 40))!r} next {short(o.get('next'), 34)!r} | focus {short(re.sub(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f-]{20,}', '<id>', str(o['focus'])), 28)} | rows {len(o['rows'])} disabled {o['disabled']}"
for p, title in (("R1", "R1, Check again under five faults"), ("R2", "R2, the check after a returned outcome fails"), ("R3", "R3, Projects' first showing under a fault")):
    if not of(p): continue
    print(title + "  (a block identical across design systems and A2UI versions is printed once; ids are written <id>)")
    blocks = defaultdict(list)
    for r in of(p):
        lines = []
        for o in r["out"]:
            name = o.get("fault") or o.get("case") or o.get("mode")
            st = o.get("storage", {})
            extra = f" | storage gone {st.get('gone')} outside the chosen {st.get('goneOutsideChosen', '-')} added {st.get('added')} changed {st.get('changed')}"
            if "requests" in o: extra += f" | lock requests {o['requests']} (later {o.get('requestsASecondLater', o.get('requestsLater'))}) locks {o.get('locks')}"
            if "keptStagedJournal" in o: extra += f" | other staged journal kept {o['keptStagedJournal']}"
            if "rowsWas" in o: extra += f" | rows as before {o['rows'] == o['rowsWas']}"
            if "landedOnProjects" in o: extra += f" | reload landed on Projects {o['landedOnProjects']}"
            lines.append(f"    {name}: {said(o)}{extra} | page errors {len(o['errors'])}{(' ' + short(str(o['errors'][0]), 90)) if o['errors'] else ''}")
        if "afterAPlainReload" in r: lines.append(f"    after a plain reload: {r['afterAPlainReload']}")
        text = re.sub(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f…-]*", "<id>", "\n".join(lines))
        blocks[text].append(f"{r['v']} {r['ref']}")
    for text, where in blocks.items(): print(f"  A2UI and design system: {', '.join(where)}\n{text}")
    print()
if of("A2"):
    print("A2, what the designer does while an action is pending: where the act left focus -> where focus is after it settles\n  (identical rows across design systems and A2UI versions are printed once)")
    table = defaultdict(set)
    for r in of("A2"):
        for s in r["seen"]:
            f = lambda x: "project-open-<id>" if str(x).startswith("project-open-") else x
            table[(s["path"], s["how"])].add((f(s["moved"]), f(s["after"]), s.get("inDialog"), tuple(s["scrollY"]) if s.get("scrollY") and s["how"] in ("wheel", "arrow-down") else None))
        if r["errors"]: print(f"  page errors ({r['v']} {r['ref']}): {r['errors'][:2]}")
    for (path, how), v in table.items():
        print(f"    {path:17} {how:18} " + " || ".join(f"{m} -> {a}{' (in a dialog)' if d else ''}{' scrollY ' + str(list(sc)) if sc else ''}" for m, a, d, sc in sorted(v, key=str)))
    print()
for r in of("A3"):
    print(f"A3, Remove from the list with a slow check, Finish restoring on another row pressed meanwhile (A2UI {r['v']}): Finish restoring offered during the check: {r['finishOffered']}")
    for t in r["timeline"]: print(f"    {t['at']}: {said(t)} | Finish restoring disabled {t['finishDisabled']}")
    print(f"    page errors {r['errors']}")
if of("A1"):
    print("\nA1, Finish restoring after a returned refusal: where focus is 300 ms after it settles")
    tot = defaultdict(Counter)
    for r in of("A1"):
        for how, c in r["result"].items():
            for where, n in c.items(): tot[(r["timing"], how)][where] += n
    for (timing, how), c in sorted(tot.items()): print(f"    {timing:30} {how:6} {dict(c)}")
