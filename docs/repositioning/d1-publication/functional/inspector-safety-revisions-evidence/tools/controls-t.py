# Negative controls for F-6 (INSPECTOR-SAFETY.md section 46): each one change to the head's source.
# controls-t.py list | controls-t.py <name> (applies it to the working tree; controls-t-build.sh restores from git).
import subprocess, sys
D = "apps/composer/experimental/workspace/"
P, C = D + "playground.tsx", D + "confirm-place.ts"
GAP, BOTH = "export const GAP = 2 * TAP_REACH + 4;", "for (const swapped of [false, true]) {"
CONTROLS = {
    # The distances of the reviewed head.
    "t1-playground-6px": (P, [("column-gap: 36px;", "column-gap: 6px;", 1)]),
    "t2-menu-8px": (C, [(GAP, "export const GAP = 8;", 1)]),
    # The distance that held in the review's trials: more than one reach, so only a tap from outside the edge can tell.
    "t3-playground-18px": (P, [("column-gap: 36px;", "column-gap: 18px;", 1)]),
    "t4-menu-18px": (C, [(GAP, "export const GAP = 18;", 1)]),
    # Each step of the placement.
    "t5-ends-never-changed": (C, [(BOTH, "for (const swapped of [false]) {", 2)]),
    # t5 alone takes nothing away: the order chosen after those two steps still changes them. This one takes all of it.
    "t5b-ends-never-changed-at-all": (C, [(BOTH, "for (const swapped of [false]) {", 2), ("const order = shared && aside(at(), pressed) >= 0;", "const order = false && shared;", 1)]),
    "t6-never-narrower": (C, [("if (width < NARROWEST) continue;", "if (width < Infinity) continue;", 1)]),
    "t7-order-not-kept": (C, [("const order = shared && aside(at(), pressed) >= 0;", "const order = shared && aside(at(), pressed) >= Infinity;", 1)]),
    "t8-no-space-added": (C, [("const moved = [() => {}, ...tried.map((space) => () => set(order, space))];", "const moved = [() => {}];", 1)]),
    "t9-never-raised": (C, [("const raised = [0, tried[0]!.under].map(", "const raised = ([] as number[]).map(", 1)]),
    "t10-view-not-asked": (C, [("() => clear() && inView() && under() <= 0)", "clear)", 1)]),
    "t11-placed-once": (C, [("let left = SETTLES + PLACED;", "let left = 0;", 1)]),
    "t12-buttons-never-shown": (C, [("scroll(beyond() > 0 ? beyond() + REST : 0)", "scroll(beyond() > Infinity ? beyond() + REST : 0)", 1)]),
    "t13-question-not-asked": (C, [("() => clear() && inView() && under() <= 0)", "() => clear() && inView())", 1)]),
    "t14-scrolled-before-it-settles": (C, [("placeClear(row.current, pressed, left <= PLACED);", "placeClear(row.current, pressed, true);", 1)]),
    # This correction's own first two forms, each of which left buttons out of view (section 45).
    "t15-first-form": (C, "0a3bd606"),
    "t16-second-form": (C, "7eb401c1"),
}
if sys.argv[1] == "list":
    print("\n".join(CONTROLS))
else:
    f, edits = CONTROLS[sys.argv[1]]
    if isinstance(edits, str):
        s = subprocess.run(["git", "show", f"{edits}:{f}"], check=True, capture_output=True, text=True).stdout
    else:
        s = open(f, encoding="utf-8").read()
        for a, b, n in edits:
            if s.count(a) != n:
                sys.exit(f"{sys.argv[1]}: expected {n} of {a!r}, found {s.count(a)}")
            s = s.replace(a, b)
    open(f, "w", encoding="utf-8").write(s)
