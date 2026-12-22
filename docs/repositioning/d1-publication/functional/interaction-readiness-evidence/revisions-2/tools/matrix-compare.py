# Second targeted revisions (TR3-AC7): reads the interaction matrix's observations (zz-ir-matrix.spec.ts) for one build,
# or for two builds and compares them row by row. A row's outcome: what the input was meant to do, done or not.
#   held, quick, tap, keyboard: the control receives its activation (a checkbox changes; Cancel closes the form; a text
#     control has focus and takes the row's typed text; the select has focus, and with the mouse or a tap its list opens).
#   double: two clicks reach the control (a checkbox ends as it began; a text control takes the typed text; Cancel: the
#     first click reaches it and closes the form).
#   drag-off: a checkbox or Cancel is not activated; a text control or the select (dragged within) has focus.
# And after the input, where the control is still shown: whether it ends clear of the bar, and its guidance above it.
# Usage: matrix-compare.py <a.jsonl> [<b.jsonl>]
import json, sys
from collections import defaultdict

def load(path):
    out = {}
    for line in open(path):
        o = json.loads(line)
        for r in o["rows"]:
            if not r.get("applies"):
                continue
            out[(o["size"], r["target"], r["placement"], r["input"])] = r
    return out

def outcome(r):
    t, i = r["target"], r["input"]
    clicks = r.get("clicks", [])
    ident = {"checkbox box": "new-field-required", "checkbox label": "new-field-required", "Cancel": "new-field-cancel", "example value field": "new-field-example", "kind select": "new-field-kind", "Summary": "edit-summary"}[t]
    n = clicks.count(ident)
    if i == "drag-off":
        # A checkbox or Cancel: pressed, dragged off and released elsewhere, it is not activated. A text control or the
        # select: dragged within, as a selection is made; it has focus.
        if t in ("checkbox box", "checkbox label", "Cancel"):
            return ("as meant" if n == 0 and not r.get("changed") and not r.get("acted") else "activated"), n
        return ("as meant" if r.get("focused") else "lost"), n
    if i == "double":
        # Two clicks reach the control. Cancel: the first closes the form (the second then lands on what replaced it).
        if t == "Cancel":
            return ("as meant" if n >= 1 else "lost"), n
        ok = n == 2 and (r.get("changed") is False if "changed" in r else True)
        if "typed" in r: ok = ok and r["typed"]
        return ("as meant" if ok else "lost"), n
    if t == "Cancel":
        return ("as meant" if r.get("acted") else "lost"), n
    if "changed" in r:
        return ("as meant" if r["changed"] and r.get("focused") else "lost"), n
    if "typed" in r:
        return ("as meant" if r["typed"] and r.get("focused") else "lost"), n
    if t == "kind select":
        ok = r.get("focused") and (r.get("open") if i in ("held", "quick", "tap") else True)
        return ("as meant" if ok else "lost"), n
    return "?", n

def after(r):
    if r.get("clearAfter") is None:
        return ""
    s = "clear" if r["clearAfter"] else "UNDER BAR"
    if r.get("hintShownAfter") is not None:
        s += ", guidance " + ("shown" if r["hintShownAfter"] else "UNDER BAR")
    return s

a = load(sys.argv[1])
b = load(sys.argv[2]) if len(sys.argv) > 2 else None
keys = sorted(set(a) | set(b or {}))
tally = defaultdict(int)
print("size | target | placement | input | " + ("outcome | after" if b is None else "A outcome | A after | B outcome | B after | change"))
for k in keys:
    ra, rb = a.get(k), (b or {}).get(k)
    oa = outcome(ra)[0] if ra else "n/a"
    if b is None:
        tally[oa] += 1
        print(" | ".join(k) + f" | {oa} | {after(ra) if ra else ''}")
        continue
    ob = outcome(rb)[0] if rb else "n/a"
    aa, ab = (after(ra) if ra else ""), (after(rb) if rb else "")
    if oa == ob and aa == ab:
        ch = "same"
    elif oa in ("lost", "activated") and ob == "as meant" and "UNDER" not in ab:
        ch = "delivered"
    elif ob in ("lost", "activated") and oa == "as meant":
        ch = "LOST AT B"
    elif "UNDER" in ab and "UNDER" not in aa:
        ch = "WORSE AFTER AT B"
    elif "UNDER" in aa and "UNDER" not in ab:
        ch = "better after at B"
    else:
        ch = "differs"
    tally[ch] += 1
    tally[f"A {oa}"] += 1
    tally[f"B {ob}"] += 1
    print(" | ".join(k) + f" | {oa} | {aa} | {ob} | {ab} | {ch}")
print()
for k, v in sorted(tally.items()):
    print(f"{k}: {v}")
