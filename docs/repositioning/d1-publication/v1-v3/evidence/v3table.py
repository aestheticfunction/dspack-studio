"""V3's measurement tables, before (V2's build) and after (V3's), as Markdown.

    python3 v3table.py shots-v3-before.json shots-v3-after.json rows-v3-before.json rows-v3-after.json
"""
import json
import sys

before, after, rows_before, rows_after = (json.load(open(p)) for p in sys.argv[1:5])
key = lambda r: (r["appearance"], r["size"], r["screen"])
B = {key(r): r for r in before}
A = {key(r): r for r in after}
SCREENS = [("project-composition", "Long-name project, composition"), ("astryx-refused", "Astryx project, refused draft"), ("sample", "The Sample")]
SIZES = ["1440×900", "820×1180", "390×844"]
top = lambda r: r["artboardTop"] if r["artboardTop"] is not None else r["refusalTop"]
print("| Screen | Size | Artboard or refusal top | Toolbar height | Canvas share | Sideways overflow |")
print("|---|---|---|---|---|---|")
for screen, label in SCREENS:
    for size in SIZES:
        b, a = B.get(("default", size, screen)), A.get(("default", size, screen))
        if not a or not b:
            continue
        print(
            f"| {label} | {size.replace('×', ' × ')} | {top(b)} → **{top(a)}** ({top(a) - top(b):+d}) | {b['barHeight']} → {a['barHeight']} |"
            f" {b['canvasShare']}% → {a['canvasShare']}% | {b['overflowX']} → {a['overflowX']} |"
        )
diff = sorted({k[1:] for k in A if k[0] == "neutral-light" and ("default",) + k[1:] in A and top(A[k]) != top(A[("default",) + k[1:]])})
print()
print("Neutral light's artboard top differs from the default appearance's at:", diff or "nowhere")
print()
print("| Width | Panels | Status lines | Name (px; minimum) | Toolbar height | Canvas | Artboard top |")
print("|---|---|---|---|---|---|---|")
RB = {(r["width"], r["case"]): r for r in rows_before}
for a in rows_after:
    b = RB.get((a["width"], a["case"]))
    if not b:
        continue
    kept = "" if a["panels"] == b["panels"] else f" (V3 keeps: {a['panels'].replace('library', 'Compositions').replace('inspector', 'Inspector')})"
    name = lambda r: f"{r['titleWidth']}{', cut' if r['titleCut'] else ''}"
    print(
        f"| {a['width']} | {a['case']}{kept} | {b['statusLines']} → **{a['statusLines']}** | {name(b)} → {name(a)}; {a['titleMinimum']} |"
        f" {b['barHeight']} → **{a['barHeight']}** | {b['canvasWidth']} px, {b['canvasShare']}% → {a['canvasWidth']} px, {a['canvasShare']}% |"
        f" {b['artboardTop']} → {a['artboardTop']} |"
    )
