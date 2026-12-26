#!/usr/bin/env python3
# Reads the observations of pj-pinch.mjs and says, per file: how many places were tried and asked, whether anything
# went wrong, whether asking moved what is seen, whether the words said where "Delete it" is when it is outside what
# is seen, what one Tab from "Keep it" did, and whether the page drawn the way the words say led to a deliberate
# deletion. Usage: summarise-pinch.py label=file.jsonl ...
import json, sys

def part(r):
    return r.get("tabShownPart", 1.0 if r.get("tabShowsIt") else None)

for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    rows = [json.loads(l) for l in open(path) if l.strip()]
    unplaced = [r for r in rows if r.get("unplaced")]
    placed = [r for r in rows if not r.get("unplaced")]
    # The pinch does not always hold: a case whose page stood at a scale of 1 when pressed is not a pinched page, and
    # is counted apart and left out of every figure below.
    unpinched = [r for r in placed if r["scale"] < 1.05]
    tried = [r for r in placed if r["scale"] >= 1.05]
    asked = [r for r in tried if r.get("asked")]
    wrong = [r for r in tried if r.get("wrong") or r.get("changed")]
    measured = [r for r in asked if "seenMoved" in r]
    moved = [r for r in measured if abs(r["seenMoved"][0]) > 0.5]
    outside = [r for r in measured if r.get("actSeen") is False]
    said = [r for r in outside if r.get("hint")]
    saidwrong = [r for r in measured if r.get("hint") and r.get("truly") and r["truly"] not in r["hint"]]
    scales = sorted(r["scale"] for r in tried)
    print(f"{label}: on a pinched page (scale {scales[0]} to {scales[-1]}): tried {len(tried)}; asked {len(asked)}; "
          f"anything stored changed, or a control other than the question's reached: {len(wrong)}")
    print(f"  left out: {len(unplaced)} places the page could not be drawn to; {len(unpinched)} cases where the pinch did not hold "
          f"(scale 1), of which asked {sum(1 for r in unpinched if r.get('asked'))}, wrong {sum(1 for r in unpinched if r.get('wrong') or r.get('changed'))}")
    print(f"  asking moved what is seen sideways in {len(moved)} of {len(measured)} measured; "
          f"'Delete it' outside what is seen in {len(outside)}, the words said where in {len(said)}, said wrongly in {len(saidwrong)}")
    tab = [r for r in asked if r.get("mode") == "tab" and "tabFocus" in r]
    if tab:
        focus = [r for r in tab if str(r["tabFocus"]).startswith("flow-delete-confirm-")]
        whole = [r for r in tab if r.get("tabShowsIt")]
        withdel = [r for r in tab if "deletedOnPurpose" in r]
        exact = [r for r in withdel if r["deletedOnPurpose"] == [r["journey"]]]
        print(f"  one Tab from 'Keep it': {len(tab)} cases; the focus went to 'Delete it' in {len(focus)}; "
              f"wholly in what is seen after the Tab in {len(whole)}, not wholly in {len(tab) - len(whole)}"
              + (f"; Enter then deleted exactly that journey in {len(exact)} of {len(withdel)}" if withdel else ""))
        for r in tab:
            if not r.get("tabShowsIt"):
                p = part(r)
                print(f"    not wholly shown: {r['size']} x{r['scale']} across {r['across']} down {r['down']}; "
                      f"{r.get('hint')!s}; part that shows {'%d%%' % round(p * 100) if p is not None else 'not measured'}; "
                      f"what is seen moved {r.get('tabMovedSeen', 'not measured')}")
    reach = [r for r in asked if r.get("mode") == "reach" and "reached" in r]
    if reach:
        got = [r for r in reach if r.get("reached")]
        exact = [r for r in got if r.get("deletedOnPurpose") == [r["journey"]]]
        print(f"  the page drawn the way the words say: 'Delete it' brought into view in {len(got)} of {len(reach)} "
              f"where it was outside or the draw was made; one tap then deleted exactly that journey in {len(exact)}")
