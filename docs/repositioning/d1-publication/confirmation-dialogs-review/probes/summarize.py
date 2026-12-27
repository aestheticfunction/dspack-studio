#!/usr/bin/env python3
"""Reads the reviewer's JSON lines (rv-dialogs.spec.ts, rv-connected.spec.ts) and prints what they show, with counts. No judgement is hidden in the
probes themselves: every anomaly printed here is drawn from the recorded rows."""
import json, sys, collections

rows = [json.loads(l) for f in sys.argv[1:] for l in open(f) if l.strip()]
by = collections.defaultdict(list)
for r in rows:
    by[r["p"]].append(r)
tag = lambda r: f'{r["build"]} {r["project"]} {r.get("name")} {r.get("size", "")}{" x" + str(r["pinch"]) if "pinch" in r else ""} {r.get("how", "")} [{r["motion"]}, fonts {r["fonts"]}, cpu {r["cpu"]}]'

def r1(rs, pinched=False):
    seq = presses = asked = 0
    seps, anomalies, skipped = [], [], collections.Counter()
    outside = told = 0
    for r in rs:
        for x in r["rows"]:
            if "skipped" in x:
                skipped[x["skipped"]] += 1
                continue
            seq += 1
            presses += x["n"]
            a = []
            if x["acted"] or x["changed"]:
                a.append("ACTED OR STORED CHANGED")
            if not x["asked"]:
                a.append(f'did not ask (clicks {x["clicks"]})')
            else:
                asked += 1
                first, later = x["clicks"][:1], x["clicks"][1:]
                if any(c != "-" for c in later):
                    a.append(f"a later press reached {[c for c in later if c != '-']}")
                if x["sep"] is None:
                    a.append("acting button never measured")
                else:
                    seps.append(x["sep"])
                    if x["sep"] < 36 and x.get("actingSeen"):
                        a.append(f'clearance {x["sep"]} px with the acting button seen')
                if not x.get("safeSeen"):
                    a.append("safe choice not wholly seen")
                if not x.get("actingSeen"):
                    outside += 1
                    if pinched:
                        ok = x.get("where") and x.get("whereSeen") and not x["actingState"]["disabled"] and not x["actingState"]["hidden"] and x.get("tabTo") and x.get("tabBroughtPart")
                        told += bool(ok)
                        if not ok:
                            a.append(f'acting button outside what is seen; where={x.get("where")!r} seen={x.get("whereSeen")} tabTo={x.get("tabTo")} brought={x.get("tabBrought")}/{x.get("tabBroughtPart")}')
                        elif not x.get("tabBrought"):
                            a.append("(note) Tab brought the acting button into view in part, not wholly")
                    else:
                        a.append("acting button not wholly seen")
                if x.get("moved"):
                    a.append(f'opening moved what is seen by {x["moved"]} px')
                if pinched and x.get("afterCancelMoved"):
                    a.append(f'after cancelling, what is seen is {x["afterCancelMoved"]} px from where it was' + (" (the reviewer's Tab moved it)" if "tabTo" in x else ""))
                if not pinched and x.get("back") not in (0, None):
                    a.append(f'after cancelling, the control is {x.get("back")} px from where it stood')
                if x.get("focusBack") in ("BODY", "HTML", None) or str(x.get("focusBack")).startswith("BODY"):
                    a.append(f'focus after cancelling: {x.get("focusBack")}')
            if a:
                anomalies.append((tag(r), {k: x[k] for k in ("down", "label", "across", "n", "gap", "hold") if k in x}, a))
    print(f"  sequences {seq}, presses {presses}, asked {asked}; least clearance {min(seps) if seps else None} px; acting button outside what is seen {outside}" + (f", of which told and reachable {told}" if pinched else ""))
    print(f"  not tried: {dict(skipped)}")
    hard = [a for a in anomalies if not all(s.startswith("(note)") for s in a[2])]
    print(f"  anomalies: {len(hard)}; notes: {len(anomalies) - len(hard)}")
    for t, w, a in anomalies:
        print("   -", t, w, "; ".join(a))

for p, title in (("R1", "R1 repeated presses where it asks"), ("R2", "R2 pinched")):
    if by[p]:
        print(f"\n== {title}: {len(by[p])} cases")
        groups = collections.defaultdict(list)
        for r in by[p]:
            groups[(r["build"], r["project"], r["motion"], r["fonts"], r["cpu"])].append(r)
        for g, rs in sorted(groups.items()):
            print(" ", g, len(rs), "cases", "| ACTED" if any(r.get("ACTED") for r in rs) else "")
            r1(rs, p == "R2")

if by["R3"]:
    print(f'\n== R3 keys: {len(by["R3"])} cases')
    for r in by["R3"]:
        a = []
        if r.get("ACTED"):
            a.append("A KEY REPEATED AT THE OPENER ACTED")
        for k, v in r["tries"].items():
            # A second key on the safe choice cancels: "asked" may be false by then, and that is no fault. Acting or storing is.
            if v["acted"] or v["changed"]:
                a.append(f"{k}: {v}")
            if str(v["focus"]).startswith(("BODY", "HTML")):
                a.append(f"(focus) after {k} the focus is on the page body")
        if "initialOnSafe" in r:
            if not r["initialOnSafe"]:
                a.append("focus did not start on the safe choice")
            if any("OUTSIDE" in s for s in r["tab"] + r["shiftTab"]):
                a.append(f'Tab left the dialog: {r["tab"]} {r["shiftTab"]}')
            if r["tab"][0] != "ACT" and not r["a11y"]["wordsCut"]:
                a.append(f'one Tab from the safe choice is not the acting button: {r["tab"]}')
            y = r["a11y"]
            if y["tag"] != "DIALOG" or not y["modal"] or not y["name"]:
                a.append(f"role or name: {y}")
            if r["size"] != "1440x900" and (y["actH"] < 44 or y["safeH"] < 44):
                a.append(f'target heights {y["actH"]}, {y["safeH"]}')
            if y["cut"]:
                a.append(f'cut: {y["cut"]}')
            b = y["dialogBox"]
            if b[0] < 0 or b[1] < 0 or b[2] > b[4] + 0.5 or b[3] > b[5] + 0.5:
                a.append(f"dialog leaves the window: {b}")
            if r["axe"]:
                a.append(f'axe: {r["axe"]}')
            e = r["escape"]
            if not e["closed"] or e["acted"] or e["changed"] or not e["sheetsSame"]:
                a.append(f"Escape: {e}")
            if e["focusBack"] in ("BODY", "HTML") or str(e["focusBack"]).startswith("BODY"):
                a.append(f"focus after Escape on the page body: {e}")
            if not r.get("tabOnceToAct"):
                a.append("one Tab did not reach the acting button")
            k = r.get("byKey")
            if not k or not k["acted"]:
                a.append(f"aimed at by a key, it did not act: {k}")
        print(f'  {tag(r)}: described={bool(r.get("a11y", {}).get("described"))} wordsCut={r.get("a11y", {}).get("wordsCut")} pageWider={r.get("a11y", {}).get("pageWider")} tab={r.get("tab")} shiftTab={r.get("shiftTab")} escapeTo={r.get("escape", {}).get("focusBack")} (opener {r.get("escape", {}).get("opener")}) afterAct={r.get("byKey", {}).get("focusAfter")}')
        for s in a:
            print("     !", s)

if by["R4"]:
    print(f'\n== R4 the acting button pressed six times, then ten more: {len(by["R4"])} cases')
    for r in by["R4"]:
        a = []
        if not r["acted"]:
            a.append("did not act")
        if not r["sameAfterMore"]:
            a.append("STORED DATA CHANGED DURING THE LATER PRESSES")
        if any(c != "-" for c in r["more"]):
            a.append(f'later presses reached {[c for c in r["more"] if c != "-"]}')
        if r["dialogAgain"]:
            a.append("a dialog is open again")
        if "project" in r["name"] and r["projects"][0] - r["projects"][1] != 1:
            a.append(f'projects {r["projects"]}')
        if r["moved"]:
            a.append(f'what is seen moved by {r["moved"]} px')
        print(f'  {tag(r)} gap {r["gap"]}: six={r["six"]} over={r["over"]!r} focusAfter={r["focusAfter"]} projects={r["projects"]} more={collections.Counter(r["more"]).most_common(3)}')
        for s in a:
            print("     !", s)

if by["R5"]:
    print(f'\n== R5 the safe choice pressed on and on: {len(by["R5"])} cases')
    for r in by["R5"]:
        for x in r["rows"]:
            if "skipped" in x:
                continue
            later = [c for c in x["clicks"][1:] if c != "-"]
            flag = "CHANGED" if x["changed"] else ("reached" if later else "nothing")
            print(f'  {tag(r)} down={x["down"]} n={x["n"]} gap={x["gap"]}: under the safe choice: {x["under"]}; clicks {x["clicks"]}; {flag}; acted={x["acted"]} open={x["openNow"]!r}')

for p in ("C1", "C2", "C3", "C4"):
    if by[p]:
        print(f"\n== {p}: {len(by[p])} cases")
        for r in by[p]:
            print("  ", json.dumps({k: v for k, v in r.items() if k not in ("build", "project")}, ensure_ascii=False)[:1400])
